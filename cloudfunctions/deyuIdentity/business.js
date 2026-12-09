const crypto = require('crypto');

const CLASSES = 'deyu_classes';
const USERS = 'deyu_users';
const BUSINESS_ACTIONS = ['loadBusiness', 'createClass', 'saveClass', 'bindStudent'];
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

function validIdNumber(idNumber) {
  return /^(?:\d{15}|\d{17}[\dX])$/i.test(idNumber);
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

function studentIdHash(appid, idNumber, secret) {
  return crypto.createHmac('sha256', secret).update(JSON.stringify([appid, idNumber.toUpperCase()]))
    .digest('hex');
}

async function getStudentIdSecret(db, appid) {
  const kind = 'student-id-secret';
  const _id = crypto.createHash('sha256').update(JSON.stringify([kind, appid])).digest('hex').slice(0, 32);
  const settings = db.collection(USERS);
  const conditions = { _id, appid, kind };
  const getSecret = async () => {
    const { data } = await settings.where(conditions).field({ secret: true }).limit(1).get();
    return data[0] && data[0].secret;
  };
  const existing = await getSecret();
  if (existing) return existing;

  const secret = crypto.randomBytes(32).toString('hex');
  try {
    await settings.add({ data: { ...conditions, secret, createdAt: db.serverDate() } });
    return secret;
  } catch (error) {
    const created = await getSecret();
    if (created) return created;
    throw error;
  }
}

function classSummary(cls, teacherName) {
  return { id: cls._id, name: cls.name, teacherName, revision: cls.revision };
}

function classResponse(cls, account) {
  return { ok: true, class: classSummary(cls, clean(account.username)) };
}

function getOwnedClass(db, { appid, _id }) {
  return findClass(db, { appid, ownerId: _id });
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
  const existing = await getOwnedClass(db, identity);
  if (existing) {
    if (existing._id === _id) return classResponse(existing, account);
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
    if (await getOwnedClass(db, identity)) return failure('CLASS_ALREADY_OWNED', '此班主任账号已关联班级');
    throw error;
  }
}

function cleanStudent(student, classId) {
  if (!student || !validItemId(student.id) || student.classId !== classId || !validPoints(student.score)
    || !validText(student.name, 160) || !clean(student.name)
    || !validText(student.idNumber ?? '', 64)
    || !validText(student.semesterComment ?? '', 8192)
    || (student.semesterCommentVariant != null
      && (!Number.isSafeInteger(student.semesterCommentVariant) || student.semesterCommentVariant < 0))) return null;

  const stored = {
    id: student.id,
    classId,
    name: clean(student.name),
    score: student.score,
  };
  if (student.semesterComment) {
    stored.semesterComment = student.semesterComment;
    stored.semesterCommentVariant = student.semesterCommentVariant ?? 0;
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

async function prepareSnapshot(db, event, cls) {
  const studentIds = new Set();
  const studentHashes = new Set();
  const totals = new Map();
  const hashes = new Map(cls.students.map((student) => [student.id, student.idHash]));
  const students = [];
  let secret;
  for (const raw of event.students) {
    const student = cleanStudent(raw, cls._id);
    if (!student || studentIds.has(student.id)) {
      return invalidData();
    }
    const idNumber = clean(raw.idNumber);
    if (idNumber && !validIdNumber(idNumber)) return invalidData('请输入有效的身份证号');
    if (idNumber && !secret) secret = await getStudentIdSecret(db, cls.appid);
    const previousHash = hashes.get(student.id);
    const idHash = idNumber ? studentIdHash(cls.appid, idNumber, secret) : previousHash;
    if (previousHash && idHash !== previousHash) {
      return invalidData('此学生已设置家长绑定证件号');
    }
    if (idHash && studentHashes.has(idHash)) return invalidData('本班已使用该身份证号');
    if (idHash) student.idHash = idHash;
    if (idHash) studentHashes.add(idHash);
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

  const conditions = { _id: classId, appid: identity.appid, ownerId: identity._id };
  const cls = await findClass(db, conditions);
  if (!cls) return saveConflict();
  if (mutationId && cls.lastMutationId === mutationId && cls.revision === revision + 1) {
    return classResponse(cls, account);
  }
  if (cls.revision !== revision) return saveConflict();

  const result = await prepareSnapshot(db, event, cls);
  if (!result.ok) return result;

  const { stats } = await db.collection(CLASSES).where({ ...conditions, revision }).update({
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
      return classResponse(latest, account);
    }
    return saveConflict();
  }
  return classResponse({ ...cls, revision: revision + 1 }, account);
}

async function queryAllClasses(db, conditions, fields) {
  const classes = [];
  let cursor = '';
  while (true) {
    const filter = cursor ? { ...conditions, _id: db.command.gt(cursor) } : conditions;
    let query = db.collection(CLASSES).where(filter).orderBy('_id', 'asc').limit(CLASS_BATCH_SIZE);
    if (fields) query = query.field(fields);
    const { data } = await query.get();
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

function getBindings(account) {
  return Array.isArray(account.parentBindings) ? account.parentBindings : [];
}

function bindingKey({ classId, studentId }) {
  return `${classId}:${studentId}`;
}

function visibleStudent(student, role) {
  const { idHash, idNumber, studentNo, ...result } = student;
  if (role === 'teacher') result.hasIdNumber = Boolean(idHash);
  else delete result.semesterCommentVariant;
  return result;
}

function visibleLog(log, role) {
  if (role === 'teacher') return log;
  const { importSourceKey, ...result } = log;
  return result;
}

async function loadBusiness({ db, identity, account }) {
  const { appid } = identity;
  const role = account.activeRole;
  const bindings = role === 'parent' ? getBindings(account) : [];
  const bindingKeys = new Set(bindings.map(bindingKey));

  let classes = [];
  if (role === 'teacher') {
    const owned = await getOwnedClass(db, identity);
    if (owned) classes.push(owned);
  } else if (role === 'admin') {
    classes = await queryAllClasses(db, { appid });
  } else {
    const classIds = [...new Set(bindings.map((binding) => binding.classId))];
    classes = await queryByIds(db, CLASSES, appid, classIds, CLASS_BATCH_SIZE);
  }

  const ownerIds = [...new Set(classes.map((cls) => cls.ownerId))];
  const owners = role === 'teacher' ? [account]
    : await queryByIds(db, USERS, appid, ownerIds, USER_BATCH_SIZE, { _id: true, username: true });
  const names = new Map(owners.map((owner) => [owner._id, clean(owner.username)]));
  const business = {
    classes: [],
    students: [],
    logs: [],
    currentClassId: role === 'teacher' && classes.length ? classes[0]._id : null,
    parentBindings: [],
  };
  const visibleBindings = new Set();

  for (const cls of classes) {
    const classStudents = role === 'parent'
      ? cls.students.filter((student) => bindingKeys.has(bindingKey({ classId: cls._id, studentId: student.id })))
      : cls.students;
    if (role === 'parent' && !classStudents.length) continue;
    business.classes.push(classSummary(cls, names.get(cls.ownerId) || ''));
    const classStudentIds = new Set(classStudents.map((student) => student.id));
    for (const student of classStudents) {
      const result = visibleStudent(student, role);
      if (role === 'parent') {
        result.classRank = 1 + cls.students.filter((other) => other.score > student.score).length;
        visibleBindings.add(bindingKey({ classId: cls._id, studentId: student.id }));
      }
      business.students.push(result);
    }
    for (const log of cls.logs) {
      if (role !== 'parent' || classStudentIds.has(log.studentId)) business.logs.push(visibleLog(log, role));
    }
  }

  business.parentBindings = bindings.filter((binding) => visibleBindings.has(bindingKey(binding)))
    .map((binding) => binding.studentId);
  return { ok: true, role, business };
}

async function bindStudent(scope, event) {
  const { db, account, identity } = scope;
  const name = clean(event.name);
  const idNumber = clean(event.idNumber);
  if (!name || !validText(name, 160) || !validIdNumber(idNumber)) {
    return invalidData('请填写有效的学生姓名和身份证号');
  }

  const { appid } = identity;
  const secret = await getStudentIdSecret(db, appid);
  const idHash = studentIdHash(appid, idNumber, secret);
  const classes = await queryAllClasses(db, { appid, 'students.idHash': idHash }, { _id: true, students: true });
  const matches = classes.flatMap((cls) => cls.students
    .filter((student) => student.name === name && student.idHash === idHash)
    .map((student) => ({ classId: cls._id, studentId: student.id })));
  if (matches.length !== 1) return failure('STUDENT_NOT_FOUND', '未找到唯一匹配的学生，请核对信息或联系班主任');

  const [binding] = matches;
  if (!getBindings(account).some((item) => bindingKey(item) === bindingKey(binding))) {
    await db.collection(USERS).where({ ...identity, activeRole: 'parent' }).update({
      data: { parentBindings: db.command.addToSet(binding), updatedAt: db.serverDate() },
    });
  }
  const { data: latest } = await db.collection(USERS).where(identity).limit(1).get();
  if (!latest[0] || latest[0].activeRole !== 'parent') return roleMismatch();
  const result = await loadBusiness({ ...scope, account: latest[0] });
  if (!result.business.parentBindings.includes(binding.studentId)) {
    return failure('STUDENT_NOT_FOUND', '学生信息已更新，请重新核对后绑定');
  }
  return { ...result, studentId: binding.studentId };
}

function handleBusiness(scope, event) {
  const { account, allowedRoles } = scope;
  const { action, role } = event;
  if (role !== account.activeRole || !allowedRoles(account).includes(role)) return roleMismatch();

  if (action === 'loadBusiness') return loadBusiness(scope);
  if (action === 'createClass' && role === 'teacher') return createClass(scope, event);
  if (action === 'saveClass' && role === 'teacher') return saveClass(scope, event);
  if (action === 'bindStudent' && role === 'parent') return bindStudent(scope, event);
  return roleMismatch();
}

module.exports = { BUSINESS_ACTIONS, handleBusiness };
