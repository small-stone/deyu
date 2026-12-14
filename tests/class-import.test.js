const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMoralScoreWorkbook } = require('../miniprogram/utils/moral-score-import');
const store = require('../miniprogram/data/store');

test.beforeEach(() => {
  store.replaceBusiness({ currentClassId: 'c', classes: [{ id: 'c', name: '352' }] });
});

function parse(rows, className = '', filename = '考核表.xlsx') {
  const sheet = {
    A2: { v: '月份' }, B2: { v: '考核项目' }, G2: { v: '加减分' }, H2: { v: '总分' },
  };
  if (className) sheet.A1 = { v: `班级：${className}` };
  rows.forEach(([date, reason, delta], i) => {
    if (date) sheet[`A${i + 3}`] = { v: date };
    sheet[`B${i + 3}`] = { v: reason };
    sheet[`G${i + 3}`] = { v: delta };
  });
  return parseMoralScoreWorkbook({ SheetNames: ['陈乐'], Sheets: { 陈乐: sheet } }, filename);
}

function apply(workbook, newRecords, duplicateRecords = 0) {
  const preview = store.previewClassImport(workbook);
  assert.ok(preview.ok, preview.message);
  assert.equal(preview.counts.newRecords, newRecords);
  assert.equal(preview.counts.duplicateRecords, duplicateRecords);
  const result = store.applyClassImport(workbook, preview.classId);
  assert.ok(result.ok, result.message);
}

function reject(workbook, problem) {
  const before = store.snapshotBusiness();
  for (const result of [store.previewClassImport(workbook), store.applyClassImport(workbook, 'c')]) {
    assert.equal(result.ok, false);
    assert.match(result.message, problem);
  }
  assert.deepEqual(store.snapshotBusiness(), before);
}

test('首行空日期向后补，其余向前补，跨月的同事由同分值记录分别计分', () => {
  const year = new Date().getFullYear();
  for (const date of ['9月30日', '10月']) {
    apply(parse([['', '值日', 1], [date, '参加活动', 2], ['', '迟到', -1]]), 3);
  }
  const { students, logs } = store.snapshotBusiness();
  assert.deepEqual(students.map((student) => student.score), [64]);
  assert.deepEqual(logs.map((log) => log.createdAt).sort(), [
    ...Array(3).fill(`${year}-09-30`), ...Array(3).fill(`${year}-10-01`),
  ]);
});

test('同日相同记录按出现次数计分，重复导入只增加新增次数', () => {
  const rows = [['2026-09-01', '值日', 1], ['', '值日', 1]];
  apply(parse(rows), 2);
  apply(parse(rows), 0, 2);
  apply(parse([...rows, ['', '值日', 1]]), 1, 2);
  assert.equal(store.getStudentsByClass('c')[0].score, 63);
});

test('旧版空日期键仅在补齐后的实际日期相同时去重', () => {
  const monthly = (date) => parse([[date, '参加活动', 2], ['', '迟到', -1]]);
  apply(monthly('2026-09-01'), 2);
  const saved = store.snapshotBusiness();
  saved.logs = saved.logs.map((log) => log.reason === '迟到'
    ? { ...log, importSourceKey: '["","迟到",-1]#1' } : log);
  store.replaceBusiness(saved);
  apply(monthly('2026-09-01'), 0, 2);
  apply(monthly('2026-10-01'), 2);
  assert.equal(store.getStudentsByClass('c')[0].score, 62);
});

test('旧表按月拆分后仍能识别补齐日期的次数，新增同日扣分才计入', () => {
  const month = (date) => [[date, '班级活动', 2], ['', '迟到', -1]];
  const october = month('2026-10-01');
  apply(parse([...month('2026-09-01'), ...october]), 4);
  const saved = store.snapshotBusiness();
  let order = 0;
  saved.logs = saved.logs.map((log) => log.reason === '迟到'
    ? { ...log, importSourceKey: `["","迟到",-1]#${++order}` } : log);
  store.replaceBusiness(saved);
  apply(parse(october), 0, 2);
  const expanded = parse([...october, ['', '迟到', -1]]);
  apply(expanded, 1, 2);
  apply(expanded, 0, 3);
  assert.equal(store.getStudentsByClass('c')[0].score, 61);
});

test('表内和文件名中的全角班级号都参与班级核对', () => {
  const rows = [['9.30', '值日', 1]];
  reject(parse(rows, '３５３班'), /班级/);
  reject(parse(rows, '', '３５３班考核表.xlsx'), /班级/);
  reject(parse(rows, '', '考核表（３５３）.xlsx'), /班级/);
  assert.throws(() => parse(rows, '３５２班', '考核表（353）.xlsx'), /班级/);
  apply(parse(rows, '３５２班', '考核表（352）.xlsx'), 1);
});

test('本班有重名学生时拒绝导入，不改变任何学生的分数或记录', () => {
  store.addStudent('陈乐');
  store.addStudent('陈乐');
  reject(parse([['9.30', '值日', 1]]), /陈乐/);
});
