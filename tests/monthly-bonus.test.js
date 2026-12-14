const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../miniprogram/data/store');

const now = new Date(2026, 0, 1, 0, 5);
const next = new Date(2026, 1, 1);
const preview = (kind, date = now) => store.previewMonthlyBonus(kind, date);
const apply = (plan, date = now) => store.applyMonthlyBonus(plan, '测试老师', date);

test.beforeEach(() => {
  store.replaceBusiness({
    currentClassId: 'c', classes: [{ id: 'c', name: '一班' }, { id: 'd', name: '二班' }],
    students: [{ id: 'other', classId: 'd', name: '陈乐', score: 60 }], logs: [],
  });
});

test('跨年按本地上月统计导入记录，考勤与其他扣分独立，重名按学生区分', () => {
  const first = new Date(2025, 11, 1).getTime();
  const last = new Date(2025, 11, 31, 23, 59).getTime();
  const record = (reason, dateAt, delta = -1) => ({ reason, dateAt, delta, sourceKey: reason });
  assert.ok(store.applyClassImport({ students: [
    { name: '陈乐', records: [record('晨读迟到五分钟', first)] },
    { name: '林安', records: [record('晚自习早退', last)] },
    { name: '沈宁', records: [record('卫生不合格', first)] },
    { name: '周文', records: [
      record('无迟到早退', first, 2), record('缺勤', null),
      record('上课迟到', first - 1), record('旷课', last + 60000),
    ] },
  ] }).ok);
  const twin = store.addStudent('陈乐').student;
  const [late, early, other, clear] = store.getStudentsByClass('c');
  const before = store.snapshotBusiness();
  for (const [kind, eligible] of [
    ['attendance', [other, clear, twin]], ['discipline', [late, early, clear, twin]],
  ]) {
    const plan = preview(kind);
    assert.deepEqual([plan.ok, plan.kind, plan.month, plan.classId], [true, kind, '2025-12', 'c']);
    assert.deepEqual([...plan.studentIds].sort(), eligible.map((s) => s.id).sort());
  }
  assert.deepEqual(store.snapshotBusiness(), before);
});

test('两项可叠加，每人每项每月只记一次，累计分与日志一致', () => {
  const { id } = store.addStudent('陈乐').student;
  for (const kind of ['attendance', 'discipline']) {
    const plan = preview(kind);
    const result = apply(plan);
    assert.ok(result.ok && result.count === 1);
    store.replaceBusiness(store.snapshotBusiness());
    assert.equal(apply(plan).ok, false);
    assert.equal(preview(kind).ok, false);
    assert.deepEqual(preview(kind, next).studentIds, [id]);
  }
  const logs = store.getLogsForStudent(id);
  assert.equal(logs.length, 2);
  assert.ok(logs.every((log) => log.delta === 2 && log.operatorName === '测试老师'));
  assert.equal(store.getStudent(id).score, 64);
  assert.equal(store.getStudent('other').score, 60);
  const added = store.addStudent('林安').student;
  assert.deepEqual(preview('attendance').studentIds, [added.id]);
});

test('空班无奖励，确认时月份或名单已变则整批不写入', () => {
  assert.equal(preview('attendance').ok, false);
  store.addStudent('陈乐');
  const plan = preview('attendance');
  const before = store.snapshotBusiness();
  assert.equal(apply(plan, next).ok, false);
  assert.deepEqual(store.snapshotBusiness(), before);
  store.addStudent('林安');
  const changed = store.snapshotBusiness();
  assert.equal(apply(plan).ok, false);
  assert.deepEqual(store.snapshotBusiness(), changed);
});
