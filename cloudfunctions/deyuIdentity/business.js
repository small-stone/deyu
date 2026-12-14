const crypto = require('crypto');

const CLASSES = 'deyu_classes';
const USERS = 'deyu_users';
const BUSINESS_ACTIONS = ['loadBusiness', 'createClass', 'saveClass'];
const CLASS_BATCH_SIZE = 3;
const USER_BATCH_SIZE = 100;
// Leave room for the cloud function request envelope and database representation.
const MAX_SNAPSHOT_BYTES = 4 * 1024 * 1024;
const POINT_SCALE = 100;
const INITIAL_SCORE_UNITS = 60 * POINT_SCALE;

function failure(code, message) {
  return { ok: false, code, message };
}

function invalidData(message = '班级数据格式有误，请刷新后重试') {
  return failure('INVALID_BUSINESS_DATA', message);
}

function roleMismatch() {
  return failure('ROLE_FORBIDDEN', '当前身份无权执行此操作，请重新选择身份');
}

function saveConflict() {
  return failure('BUSINESS_CONFLICT', '班级数据或归属已变更，请刷新后重试');
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validText(value, max) {
  return typeof value === 'string' && value.length <= max;
}

function validClassId(id) {
  return typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
}

function validItemId(id) {
  return validText(id, 128) && /^[a-zA-Z0-9_-]+$/.test(id);
}

function validPoints(value) {
  if (typeof value !== 'number') return false;
  const rounded = Math.round(value * POINT_SCALE);
  return Number.isSafeInteger(rounded) && rounded / POINT_SCALE === value;
}

function validLogDate(createdAt, recordedAt) {
  if (createdAt === '' && recordedAt == null) return true;
  if (typeof createdAt !== 'string'
    || !/^\d{4}-\d{2}-\d{2}(?: (?:[01]\d|2[0-3]):[0-5]\d)?$/.test(createdAt)
    || !Number.isSafeInteger(recordedAt) || !Number.isFinite(new Date(recordedAt).getTime())) return false;

  const date = createdAt.slice(0, 10);
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function classNameKey(name) {
  return name.replace(/\s+/g, '')
    .replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10))
    .replace(/班$/, '');
}

function classIdFor(appid, name) {
  return crypto.createHash('sha256').update(JSON.stringify([appid, classNameKey(name)]))
    .digest('hex').slice(0, 32);
}

function classSummary(cls, teacherName) {
  return { id: cls._id, name: cls.name, teacherName, revision: cls.revision };
}

function classResponse(cls, account) {
  return { ok: true, class: classSummary(cls, clean(account?.username)) };
}

function getOwnedClass(db, { appid, _id }) {
  return findClass(db, { appid, ownerId: _id });
}

function coManagerFilter(db, { appid, _id }) {
  return { appid, coManagerIds: db.command.all([_id]) };
}

async function getTeacherClass(db, identity) {
  const owned = await getOwnedClass(db, identity);
  return owned || findClass(db, coManagerFilter(db, identity));
}

function teacherClassFilter(db, identity, conditions) {
  return db.command.or(
    { ...conditions, appid: identity.appid, ownerId: identity._id },
    { ...conditions, ...coManagerFilter(db, identity) },
  );
}

async function findClass(db, conditions) {
  const { data } = await db.collection(CLASSES).where(conditions).limit(1).get();
  return data[0];
}

async function createClass({ db, identity, account, allowedRoles }, event) {
  const name = clean(event.name);
  if (!name || !validText(name, 80) || !classNameKey(name)) return invalidData('请输入有效的班级编号');

  const { appid, _id: ownerId } = identity;
  const _id = classIdFor(appid, name);
  const existing = await getTeacherClass(db, identity);
  if (existing) {
    if (existing._id === _id && existing.ownerId === ownerId) return classResponse(existing, account);
    return failure('CLASS_ALREADY_OWNED', '此班主任账号已关联班级');
  }

  const now = new Date();
  const cls = { _id, appid, ownerId, name, revision: 0, students: [], logs: [], createdAt: now, updatedAt: now };
  try {
    const result = await db.runTransaction(async (transaction) => {
      const accountDoc = transaction.collection(USERS).doc(ownerId);
      const { data: latest } = await accountDoc.get();
      if (!latest || latest.appid !== appid || latest.activeRole !== 'teacher'
        || !allowedRoles(latest).includes('teacher')) return roleMismatch();

      const classes = transaction.collection(CLASSES);
      // Writing the same account in each transaction serializes concurrent class creation.
      // A class reassigned by an operator is always scoped using its ownerId.
      if (latest.lastCreatedClassId) {
        const { data: previous } = await classes.doc(latest.lastCreatedClassId).get();
        if (previous && previous.ownerId === ownerId && previous.appid === appid) {
          if (previous._id === _id) return classResponse(previous, latest);
          return failure('CLASS_ALREADY_OWNED', '此班主任账号已关联班级');
        }
      }
      await classes.add({ data: cls });
      await accountDoc.update({ data: { lastCreatedClassId: _id } });
      return classResponse(cls, latest);
    });
    return result.result ?? result;
  } catch (error) {
    // A retry after an interrupted response can find the committed insert.
    const matched = await findClass(db, { appid, _id });
    if (matched) {
      if (matched.ownerId === ownerId) return classResponse(matched, account);
      return failure('CLASS_EXISTS', '该班级已存在，请联系学校管理员核对归属');
    }
    if (await getTeacherClass(db, identity)) return failure('CLASS_ALREADY_OWNED', '此班主任账号已关联班级');
    throw error;
  }
}

function cleanStudent(student, classId) {
  if (!student || !validItemId(student.id) || student.classId !== classId || !validPoints(student.score)
    || !validText(student.name, 160) || !clean(student.name)
    || !validText(student.semesterComment ?? '', 8192)
    || (student.semesterCommentVariant != null
      && (!Number.isSafeInteger(student.semesterCommentVariant) || student.semesterCommentVariant < 0))) return null;

  return studentFields(student, true);
}

// Use the same field list for snapshots and responses, including older class records.
function studentFields(student, includeVariant) {
  const stored = {
    id: student.id,
    classId: student.classId,
    name: clean(student.name),
    score: student.score,
  };
  if (student.semesterComment) {
    stored.semesterComment = student.semesterComment;
    if (includeVariant) stored.semesterCommentVariant = student.semesterCommentVariant ?? 0;
  }
  return stored;
}

function cleanLog(log, classId, studentIds) {
  if (!log || !validItemId(log.id) || log.classId !== classId || !studentIds.has(log.studentId)
    || !validPoints(log.delta) || !log.delta || !validText(log.reason, 8192) || !clean(log.reason)
    || !validText(log.when ?? '', 160) || !validText(log.operatorName ?? '', 160)
    || !validText(log.importSourceKey ?? '', 16384) || !validLogDate(log.createdAt, log.recordedAt)) return null;

  const stored = {
    id: log.id,
    classId,
    studentId: log.studentId,
    delta: log.delta,
    reason: clean(log.reason),
    when: log.when ?? log.createdAt,
    operatorName: clean(log.operatorName),
    createdAt: log.createdAt,
    recordedAt: log.recordedAt ?? null,
  };
  if (log.importSourceKey) stored.importSourceKey = log.importSourceKey;
  return stored;
}

function prepareSnapshot(event, cls) {
  const studentIds = new Set();
  const totals = new Map();
  const students = [];
  for (const raw of event.students) {
    const student = cleanStudent(raw, cls._id);
    if (!student || studentIds.has(student.id)) return invalidData();
    studentIds.add(student.id);
    totals.set(student.id, INITIAL_SCORE_UNITS);
    students.push(student);
  }

  const logIds = new Set();
  const oldLogs = new Map(cls.logs.map((log) => [log.id, cleanLog(log, cls._id, studentIds)]));
  const logs = [];
  for (const raw of event.logs) {
    const log = cleanLog(raw, cls._id, studentIds);
    if (!log || logIds.has(log.id)) return invalidData();
    if (oldLogs.has(log.id) && JSON.stringify(oldLogs.get(log.id)) !== JSON.stringify(log)) {
      return invalidData('已经保存的记分记录不能修改');
    }
    const total = totals.get(log.studentId) + Math.round(log.delta * POINT_SCALE);
    if (!Number.isSafeInteger(total)) return invalidData('学生累计积分超出范围');
    totals.set(log.studentId, total);
    logIds.add(log.id);
    logs.push(log);
  }
  if (cls.students.some((student) => !studentIds.has(student.id))
    || cls.logs.some((log) => !logIds.has(log.id))) {
    return invalidData('原有学生及记分记录不能移除');
  }
  if (students.some((student) => Math.round(student.score * POINT_SCALE) !== totals.get(student.id))) {
    return invalidData('学生分数与记分记录不一致');
  }

  const snapshot = { students, logs };
  if (Buffer.byteLength(JSON.stringify(snapshot), 'utf8') > MAX_SNAPSHOT_BYTES) {
    return failure('BUSINESS_DATA_TOO_LARGE', '班级数据超出单次保存上限');
  }
  return { ok: true, snapshot };
}

async function saveClass({ db, identity, account }, event) {
  const { classId, revision, mutationId, students, logs } = event;
  if (!validClassId(classId) || !Number.isSafeInteger(revision) || revision < 0
    || revision === Number.MAX_SAFE_INTEGER || (mutationId != null && !validItemId(mutationId))
    || !Array.isArray(students) || !Array.isArray(logs)) return invalidData();

  const conditions = teacherClassFilter(db, identity, { _id: classId });
  const cls = await findClass(db, conditions);
  if (!cls) return saveConflict();
  const owner = cls.ownerId === identity._id ? account
    : (await queryByIds(db, USERS, identity.appid, [cls.ownerId], USER_BATCH_SIZE, { username: true }))[0];
  if (mutationId && cls.lastMutationId === mutationId && cls.revision === revision + 1) {
    return classResponse(cls, owner);
  }
  if (cls.revision !== revision) return saveConflict();

  const result = prepareSnapshot(event, cls);
  if (!result.ok) return result;

  const updateConditions = teacherClassFilter(db, identity, { _id: classId, revision });
  const { stats } = await db.collection(CLASSES).where(updateConditions).update({
    data: {
      students: db.command.set(result.snapshot.students),
      logs: db.command.set(result.snapshot.logs),
      revision: revision + 1,
      lastMutationId: mutationId || '',
      updatedAt: db.serverDate(),
    },
  });
  if (!stats.updated) {
    const latest = mutationId && await findClass(db, conditions);
    if (latest && latest.lastMutationId === mutationId && latest.revision === revision + 1) {
      return classResponse(latest, owner);
    }
    return saveConflict();
  }
  return classResponse({ ...cls, revision: revision + 1 }, owner);
}

async function queryAllClasses(db, appid) {
  const classes = [];
  let cursor = '';
  while (true) {
    const filter = cursor ? { appid, _id: db.command.gt(cursor) } : { appid };
    const { data } = await db.collection(CLASSES).where(filter).orderBy('_id', 'asc').limit(CLASS_BATCH_SIZE).get();
    classes.push(...data);
    if (data.length < CLASS_BATCH_SIZE) return classes;
    cursor = data[data.length - 1]._id;
  }
}

async function queryByIds(db, collection, appid, ids, batchSize, fields) {
  const records = [];
  for (let offset = 0; offset < ids.length; offset += batchSize) {
    const batch = ids.slice(offset, offset + batchSize);
    let query = db.collection(collection).where({ appid, _id: db.command.in(batch) }).limit(batch.length);
    if (fields) query = query.field(fields);
    const { data } = await query.get();
    records.push(...data);
  }
  return records;
}

function visibleLog(log, role) {
  if (role === 'teacher') return log;
  const { importSourceKey, ...result } = log;
  return result;
}

async function loadBusiness({ db, identity, account }) {
  const { appid } = identity;
  const role = account.activeRole;

  let classes = [];
  if (role === 'teacher') {
    const cls = await getTeacherClass(db, identity);
    if (cls) classes.push(cls);
  } else if (role === 'admin') {
    classes = await queryAllClasses(db, appid);
  } else {
    return roleMismatch();
  }

  const ownerIds = [...new Set(classes.map((cls) => cls.ownerId))];
  const owners = role === 'teacher' && classes[0]?.ownerId === account._id ? [account]
    : await queryByIds(db, USERS, appid, ownerIds, USER_BATCH_SIZE, { _id: true, username: true });
  const names = new Map(owners.map((owner) => [owner._id, clean(owner.username)]));
  const business = {
    classes: [],
    students: [],
    logs: [],
    currentClassId: role === 'teacher' && classes.length ? classes[0]._id : null,
  };

  for (const cls of classes) {
    business.classes.push(classSummary(cls, names.get(cls.ownerId) || ''));
    for (const student of cls.students) business.students.push(studentFields(student, role === 'teacher'));
    for (const log of cls.logs) business.logs.push(visibleLog(log, role));
  }

  return { ok: true, role, business };
}

function handleBusiness(scope, event) {
  const { account, allowedRoles } = scope;
  const { action, role } = event;
  if (role !== account.activeRole || !allowedRoles(account).includes(role)) return roleMismatch();

  if (action === 'loadBusiness') return loadBusiness(scope);
  if (action === 'createClass' && role === 'teacher') return createClass(scope, event);
  if (action === 'saveClass' && role === 'teacher') return saveClass(scope, event);
  return roleMismatch();
}

module.exports = { BUSINESS_ACTIONS, handleBusiness };
