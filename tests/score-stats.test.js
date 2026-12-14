const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../miniprogram/data/store');

function component(path) {
  let instance;
  global.Component = ({ data, methods }) => {
    instance = { data, ...methods, setData(patch) { Object.assign(this.data, patch); } };
  };
  require(`../miniprogram/components/${path}`);
  return instance;
}

const grid = component('stat-grid/stat-grid');
function tap({ studentId }) {
  grid.openStudent({ currentTarget: { dataset: { studentId } } });
}

const students = [
  { id: 'other', name: '陈乐', score: 68 },
  { id: 'first-high', name: '陈乐', score: 95 },
  { id: 'first-low', name: '林安', score: 0 },
  { id: 'second-high', name: '陈乐', score: 95 },
  { id: 'second-low', name: '林安', score: 0 },
].map((student) => ({ ...student, classId: 'c' }));

for (const [tab, label] of [['teacher-home', '班主任首页'], ['teacher-board', '班级看板']]) {
  const panel = component(`tabs/${tab}/index`);
  function refresh(roster) {
    store.replaceBusiness({ currentClassId: 'c', classes: [{ id: 'c' }], students: roster });
    panel.refresh();
    return panel.data.stats;
  }

  test(`${label}按卡片展示的学生进入详情，重名同分时保留首位`, () => {
    const urls = [];
    global.wx = { navigateTo: ({ url }) => urls.push(url) };
    const cards = refresh(students);
    for (const [key, student] of [['最高分', students[1]], ['最低分', students[2]]]) {
      const card = cards.find((item) => item.k === key);
      assert.deepEqual([card.s, card.v, card.studentId], [student.name, student.score, student.id]);
      tap(card);
    }
    assert.deepEqual(urls, [
      '/pages/common/student-detail/index?id=first-high',
      '/pages/common/student-detail/index?id=first-low',
    ]);
  });

  test(`${label}空班及非学生统计不跳转`, () => {
    global.wx = { navigateTo: () => assert.fail('不应打开学生详情') };
    const other = refresh(students).filter((item) => !['最高分', '最低分'].includes(item.k));
    const empty = refresh([]);
    assert.ok(empty.length >= 2);
    [...other, ...empty].forEach(tap);
  });
}
