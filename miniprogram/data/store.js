const { gradeOf } = require('../utils/score-bar');

const INITIAL_SCORE = 60;
const POINT_SCALE = 100;
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

const GRADES = [
  { label: '极差', range: '(<0)', tone: 'rose' },
  { label: '不及格', range: '(0-60)', tone: 'coral' },
  { label: '及格', range: '(60-75)', tone: 'sky' },
  { label: '良好', range: '(75-90)', tone: 'brand' },
  { label: '优秀', range: '(≥90)', tone: 'violet' },
];

const state = {
  currentClassId: null,
  classes: [],
  students: [],
  logs: [],
  school: {},
  scorePresets: {
    add: [
      { name: '月内无迟到早退', points: 2 },
      { name: '月内跑操全勤', points: 2 },
      { name: '积极劳动', points: 0.1 },
      { name: '文明宿舍', points: 1 },
    ],
    deduct: [
      { name: '跑操课间操缺勤', points: 2 },
      { name: '迟到早退', points: 1 },
      { name: '旷课', points: 2 },
      { name: '集体活动缺席', points: 2 },
      { name: '上课睡觉', points: 1 },
      { name: '乱扔垃圾', points: 2 },
      { name: '卫生不合格', points: 1 },
    ],
  },
};

let recordSequence = 0;

function newRecordId(kind, classId) {
  const suffix = `${Date.now().toString(36)}-${(++recordSequence).toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${kind}-${classId}-${suffix}`;
}

function cleanText(value) {
  return value == null ? '' : String(value).trim();
}

function dateLabel(date) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function summarizeStudents(students, todayChanges) {
  const counts = {};
  let scoreTotal = 0;
  let highest = null;
  let lowest = null;

  students.forEach((student) => {
    const label = gradeOf(student.score).label;
    counts[label] = (counts[label] || 0) + 1;
    scoreTotal += Math.round(student.score * POINT_SCALE);
    if (!highest || student.score > highest.score) highest = student;
    if (!lowest || student.score < lowest.score) lowest = student;
  });

  const max = Math.max(1, ...Object.values(counts));
  const distribution = GRADES.map((grade) => {
    const count = counts[grade.label] || 0;
    const height = count ? Math.max(8, Math.round((count / max) * 52)) : 0;
    return Object.assign({}, grade, { count, height });
  });

  return {
    studentCount: students.length,
    avg: students.length ? Math.round(scoreTotal / students.length / (POINT_SCALE / 10)) / 10 : null,
    todayChanges,
    high: highest ? highest.score : null,
    highName: highest ? highest.name : '',
    highStudentId: highest ? highest.id : '',
    low: lowest ? lowest.score : null,
    lowName: lowest ? lowest.name : '',
    lowStudentId: lowest ? lowest.id : '',
    distribution,
  };
}

function attentionRow(student, className) {
  const delta = `${student.recentDelta > 0 ? '+' : ''}${student.recentDelta}`;
  const recent = `近 7 日 ${delta} 分`;
  return {
    id: student.id,
    studentId: student.id,
    classId: student.classId,
    name: student.name,
    score: student.score,
    tone: gradeOf(student.score).tone,
    meta: className ? `${className} · ${recent}` : recent,
  };
}

function refreshStatistics() {
  const now = new Date();
  const today = dateLabel(now).slice(0, 10);
  const weekStart = now.getTime() - WEEK_IN_MS;
  const changesByClass = {};
  const recentPoints = {};
  let todayChanges = 0;

  state.logs.forEach((log) => {
    if (log.createdAt.slice(0, 10) === today) {
      todayChanges += 1;
      changesByClass[log.classId] = (changesByClass[log.classId] || 0) + 1;
    }
    if (Number.isFinite(log.recordedAt) && log.recordedAt >= weekStart && log.recordedAt <= now.getTime()) {
      recentPoints[log.studentId] = (recentPoints[log.studentId] || 0) + Math.round(log.delta * POINT_SCALE);
    }
  });

  state.students.forEach((student) => {
    student.recentDelta = (recentPoints[student.id] || 0) / POINT_SCALE;
  });

  const classNames = {};
  state.classes.forEach((cls) => {
    classNames[cls.id] = cls.name;
    Object.assign(cls, summarizeStudents(getStudentsByClass(cls.id), changesByClass[cls.id] || 0));
  });

  const highStudents = state.students.slice().sort((a, b) => b.score - a.score);
  const lowStudents = state.students.slice().sort((a, b) => a.score - b.score);
  const rankedStudent = (student) => ({
    studentId: student.id,
    classId: student.classId,
    name: `${student.name} · ${classNames[student.classId]}`,
    score: student.score,
  });

  state.school = Object.assign(summarizeStudents(state.students, todayChanges), {
    classCount: state.classes.length,
    classRank: state.classes
      .filter((cls) => cls.studentCount)
      .sort((a, b) => b.avg - a.avg)
      .map((cls) => ({ id: cls.id, name: cls.name, score: cls.avg })),
    personHigh: highStudents.slice(0, 8).map(rankedStudent),
    personLow: lowStudents.slice(0, 8).map(rankedStudent),
    lowAttention: lowStudents.slice(0, 8).map((student) => attentionRow(student, classNames[student.classId])),
  });
}

function getState() {
  refreshStatistics();
  return state;
}

function snapshotBusiness() {
  return {
    currentClassId: state.currentClassId,
    classes: state.classes.map((cls) => ({ ...cls })),
    students: state.students.map(copyStudent),
    logs: state.logs.slice(),
  };
}

function copyStudent({ id, classId, name, score, recentDelta = 0, semesterComment, semesterCommentVariant }) {
  const student = { id, classId, name, score, recentDelta };
  if (semesterComment) student.semesterComment = semesterComment;
  if (semesterCommentVariant != null) student.semesterCommentVariant = semesterCommentVariant;
  return student;
}

function replaceBusiness(business) {
  state.currentClassId = business?.currentClassId || null;
  state.classes = business?.classes || [];
  state.students = (business?.students || []).map(copyStudent);
  state.logs = business?.logs || [];
  state.school = {};
}

function getClass(classId) {
  return state.classes.find((cls) => cls.id === classId) || null;
}

function getCurrentTeacherClass() {
  return getClass(state.currentClassId);
}

function getStudentsByClass(classId) {
  return state.students.filter((student) => student.classId === classId);
}

function getStudent(id) {
  return state.students.find((student) => student.id === id) || null;
}

function getLogsForStudent(studentId) {
  const timestamp = (log) => Number.isFinite(log.recordedAt) ? log.recordedAt : Number.MIN_SAFE_INTEGER;
  return state.logs.filter((log) => log.studentId === studentId)
    .sort((a, b) => timestamp(b) - timestamp(a));
}

function getSemesterComment(studentId) {
  const student = getStudent(studentId);
  return (student && student.semesterComment) || null;
}

function setSemesterComment(studentId, text, variantIndex) {
  const student = getStudent(studentId);
  if (!student || student.classId !== state.currentClassId) return { ok: false, message: '未找到本班学生' };
  student.semesterComment = text ? String(text) : null;
  student.semesterCommentVariant = text
    ? (typeof variantIndex === 'number' ? variantIndex : student.semesterCommentVariant || 0)
    : null;
  return { ok: true, student };
}

function createStudentRecord(classId, name) {
  return {
    id: newRecordId('s', classId),
    name,
    score: INITIAL_SCORE,
    classId,
    recentDelta: 0,
  };
}

function addStudent(name) {
  const cls = getCurrentTeacherClass();
  if (!cls) return { ok: false, message: '请先创建班级' };

  const studentName = cleanText(name);
  if (!studentName) return { ok: false, message: '请输入学生姓名' };

  const student = createStudentRecord(cls.id, studentName);
  state.students.push(student);
  refreshStatistics();
  return { ok: true, student };
}

function normalizeClassName(name) {
  return cleanText(name).replace(/\s+/g, '')
    .replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10)).replace(/班$/, '');
}

function findImportStudent(roster, name) {
  const matches = roster.filter((student) => cleanText(student.name) === name);
  if (matches.length > 1) throw new Error(`本班有多位名为「${name}」的学生，无法按姓名导入`);
  return matches[0] || null;
}

function planImportRecords(records, student, name) {
  if (!Array.isArray(records)) throw new Error(`「${name}」的记分记录无效`);
  const existing = new Set();
  if (student) {
    state.logs.forEach((log) => {
      if (log.studentId === student.id && log.importSourceKey) existing.add(log.importSourceKey);
    });
  }
  const keys = new Set();
  const newRecords = [];
  let scoreUnits = Math.round((student ? student.score : INITIAL_SCORE) * POINT_SCALE);
  let duplicateCount = 0;

  records.forEach((record) => {
    if (!record) throw new Error(`「${name}」的记分记录无效`);
    const { delta, dateAt } = record;
    const reason = cleanText(record.reason);
    const sourceKey = cleanText(record.sourceKey);
    const scaled = delta * POINT_SCALE;
    const units = Math.round(scaled);
    if (typeof delta !== 'number' || !Number.isSafeInteger(units) || !units || Math.abs(scaled - units) > 1e-8 || !reason || !sourceKey) {
      throw new Error(`「${name}」的记分记录缺少事由、分值无效或超过两位小数`);
    }
    if (dateAt != null && (!Number.isFinite(dateAt) || !Number.isFinite(new Date(dateAt).getTime()))) {
      throw new Error(`「${name}」有无效的记分日期`);
    }
    if (keys.has(sourceKey) || existing.has(sourceKey)) {
      duplicateCount += 1;
      return;
    }
    keys.add(sourceKey);
    scoreUnits += units;
    if (!Number.isSafeInteger(scoreUnits)) throw new Error(`「${name}」的累计积分超出范围`);
    newRecords.push({ delta: units / POINT_SCALE, reason, dateAt, dateText: cleanText(record.dateText), sourceKey });
  });
  return { score: scoreUnits / POINT_SCALE, newRecords, duplicateCount };
}

function planClassImport(workbook, expectedClassId) {
  const cls = getCurrentTeacherClass();
  if (!cls) throw new Error('请先创建班级');
  if (expectedClassId && cls.id !== expectedClassId) throw new Error('当前班级已变更，请重新选择文件');
  if (!workbook || !Array.isArray(workbook.students) || !workbook.students.length) {
    throw new Error('文件中没有可导入的学生');
  }
  const workbookClass = normalizeClassName(workbook.className);
  if (workbookClass && workbookClass !== normalizeClassName(cls.name)) {
    throw new Error(`文件中的班级是「${workbook.className}」，请切换到该班级再导入`);
  }

  const roster = getStudentsByClass(cls.id);
  const names = new Set();
  const counts = { newStudents: 0, existingStudents: 0, newRecords: 0, duplicateRecords: 0 };
  const students = workbook.students.map((entry) => {
    const name = entry && cleanText(entry.name);
    if (!name) throw new Error('文件中有学生缺少姓名');
    if (names.has(name)) throw new Error(`文件中有多位名为「${name}」的学生，无法按姓名导入`);
    names.add(name);

    const student = findImportStudent(roster, name);
    const records = planImportRecords(entry.records, student, name);
    counts[student ? 'existingStudents' : 'newStudents'] += 1;
    counts.newRecords += records.newRecords.length;
    counts.duplicateRecords += records.duplicateCount;
    return Object.assign({
      student,
      name,
      recordCount: entry.records.length,
    }, records);
  });
  return { cls, students, counts };
}

function classImportResult(plan) {
  return {
    ok: true,
    classId: plan.cls.id,
    className: plan.cls.name,
    hasChanges: plan.counts.newStudents > 0 || plan.counts.newRecords > 0,
    students: plan.students.map(({ student, name, recordCount, duplicateCount }) => ({
      name, state: student ? 'existing' : 'new', recordCount, duplicateCount,
    })),
    counts: plan.counts,
  };
}

function previewClassImport(workbook) {
  try {
    return classImportResult(planClassImport(workbook));
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

function applyClassImport(workbook, expectedClassId) {
  let plan;
  try {
    plan = planClassImport(workbook, expectedClassId);
  } catch (error) {
    return { ok: false, message: error.message };
  }

  plan.students.forEach((entry) => {
    const student = entry.student || createStudentRecord(plan.cls.id, entry.name);
    if (!entry.student) state.students.push(student);
    student.score = entry.score;
    entry.newRecords.forEach((record) => {
      const createdAt = record.dateAt == null ? '' : dateLabel(new Date(record.dateAt)).slice(0, 10);
      state.logs.push({
        id: newRecordId('l', plan.cls.id),
        studentId: student.id,
        classId: plan.cls.id,
        delta: record.delta,
        reason: record.reason,
        when: createdAt && (record.dateText || createdAt),
        operatorName: '',
        createdAt,
        recordedAt: record.dateAt == null ? null : record.dateAt,
        importSourceKey: record.sourceKey,
      });
    });
  });
  refreshStatistics();
  return classImportResult(plan);
}

function isPresetReason(reason) {
  return state.scorePresets.add.concat(state.scorePresets.deduct)
    .some((item) => item.name === reason);
}

function scoreLog(student, delta, reason, operatorName, now, kind = 'l') {
  const createdAt = dateLabel(now);
  return {
    id: newRecordId(kind, student.classId),
    studentId: student.id,
    classId: student.classId,
    delta,
    reason,
    when: createdAt,
    operatorName: cleanText(operatorName),
    createdAt,
    recordedAt: now.getTime(),
  };
}

function adjustScore(studentId, delta, reason, operatorName) {
  const student = getStudent(studentId);
  if (!student || student.classId !== state.currentClassId) return { ok: false, message: '未找到本班学生' };

  const points = Math.round(Number(delta) * 10) * (POINT_SCALE / 10);
  const score = Math.round(student.score * POINT_SCALE) + points;
  if (!points || !Number.isSafeInteger(points) || !Number.isSafeInteger(score)) {
    return { ok: false, message: '请输入有效分值' };
  }

  const text = cleanText(reason);
  if (!text || (text.length < 4 && !isPresetReason(text))) {
    return { ok: false, message: '事由至少 4 个字' };
  }

  student.score = score / POINT_SCALE;
  state.logs.unshift(scoreLog(student, points / POINT_SCALE, text, operatorName, new Date()));
  refreshStatistics();
  return { ok: true, student };
}

function previewMonthlyBonus(kind, now = new Date()) {
  if (kind !== 'attendance' && kind !== 'discipline') return { ok: false, message: '无效的奖励类型' };
  const cls = getCurrentTeacherClass();
  if (!cls) return { ok: false, message: '请先创建班级' };
  const roster = getStudentsByClass(cls.id);
  if (!roster.length) return { ok: false, message: '本班暂无学生' };

  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const month = dateLabel(previous).slice(0, 7);
  const monthLabel = `${previous.getFullYear()}年${previous.getMonth() + 1}月`;
  const label = kind === 'attendance' ? '未迟到早退' : '无违纪';
  // The log ID survives cloud saves, so a later batch can skip prior recipients.
  const logKind = `bonus-${kind}-${month}`;
  const excluded = new Set();
  const awarded = new Set();
  for (const log of state.logs) {
    if (log.classId !== cls.id) continue;
    if (log.id.startsWith(`${logKind}-`)) awarded.add(log.studentId);
    if (log.delta >= 0 || !log.createdAt.startsWith(`${month}-`)) continue;
    const attendance = /迟到|早退/.test(log.reason.replace(/\s/g, ''));
    if (attendance === (kind === 'attendance')) excluded.add(log.studentId);
  }

  const eligible = roster.filter((student) => !excluded.has(student.id));
  if (!eligible.length) return { ok: false, message: '上月没有符合条件的学生' };
  const studentIds = eligible.map((student) => student.id).filter((id) => !awarded.has(id));
  if (!studentIds.length) return { ok: false, message: '符合条件的学生均已加分' };
  return { ok: true, classId: cls.id, kind, month, monthLabel, label, logKind, studentIds };
}

function applyMonthlyBonus(preview, operatorName, now = new Date()) {
  const plan = previewMonthlyBonus(preview?.kind, now);
  if (!plan.ok) return plan;
  if (plan.classId !== preview.classId || plan.month !== preview.month
    || plan.studentIds.length !== preview.studentIds?.length
    || plan.studentIds.some((id, index) => id !== preview.studentIds[index])) {
    return { ok: false, message: '月份或学生名单已变更，请重新确认' };
  }

  const ids = new Set(plan.studentIds);
  const students = getStudentsByClass(plan.classId).filter((student) => ids.has(student.id));
  const scores = students.map((student) => Math.round(student.score * POINT_SCALE) + 2 * POINT_SCALE);
  if (!scores.every(Number.isSafeInteger)) return { ok: false, message: '学生累计积分超出范围' };

  const reason = plan.monthLabel + plan.label;
  const logs = students.map((student) => scoreLog(student, 2, reason, operatorName, now, plan.logKind));
  students.forEach((student, index) => { student.score = scores[index] / POINT_SCALE; });
  state.logs = logs.concat(state.logs);
  refreshStatistics();
  return { ok: true, count: students.length };
}

function getTeacherHomeStats() {
  const cls = getCurrentTeacherClass();
  if (!cls) return null;
  refreshStatistics();
  const attention = getStudentsByClass(cls.id)
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((student) => attentionRow(student));
  return {
    class: cls,
    attention,
    studentCount: cls.studentCount,
  };
}

function getClassBoard(classId) {
  const cls = classId ? getClass(classId) : getCurrentTeacherClass();
  if (!cls) return null;
  refreshStatistics();
  const students = getStudentsByClass(cls.id);
  const high = students.slice().sort((a, b) => b.score - a.score);
  const low = students.sort((a, b) => a.score - b.score);
  return {
    class: cls,
    highList: high.slice(0, 8),
    lowList: low.slice(0, 8),
    distribution: cls.distribution,
  };
}

module.exports = {
  getState,
  snapshotBusiness,
  replaceBusiness,
  getClass,
  getCurrentTeacherClass,
  getStudentsByClass,
  getStudent,
  getLogsForStudent,
  getSemesterComment,
  setSemesterComment,
  addStudent,
  previewClassImport,
  applyClassImport,
  adjustScore,
  previewMonthlyBonus,
  applyMonthlyBonus,
  getTeacherHomeStats,
  getClassBoard,
};
