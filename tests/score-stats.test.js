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
const board = component('tabs/teacher-board/index');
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
  const panel = tab === 'teacher-board' ? board : component('tabs/teacher-home/index');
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

test('管理员预览只读且不改变当前班级，空班和失效班级不显示旧排名', () => {
  const urls = [];
  global.wx = { navigateTo: ({ url }) => urls.push(url) };
  store.replaceBusiness({
    currentClassId: null, classes: [{ id: 'c' }, { id: 'd' }, { id: 'empty' }],
    students: [...students, { id: 'a', classId: 'd', score: 45, name: '同学甲', semesterComment: '评语' }],
  });
  board.data.previewClassId = 'd';
  board.refresh();
  assert.equal(board.data.list.length, 1);
  assert.equal(board.data.list[0].semesterComment, undefined);
  assert.deepEqual(board.data.distribution.map(item => item.count), [0, 1, 0, 0, 0]);
  board.openStudent({ currentTarget: { dataset: { id: 'a' } } });
  assert.deepEqual(urls, ['/pages/common/student-detail/index?id=a']);
  assert.equal(store.getCurrentTeacherClass(), null);
  for (const id of ['empty', 'missing']) {
    board.data.previewClassId = id;
    board.refresh();
    assert.equal(board.data.missing, id === 'missing');
    assert.deepEqual(board.data.list, []);
  }
});

test('全校统计按班级汇总，记分后读取最新排名，查看统计不改动保存的数据', () => {
  store.replaceBusiness({
    currentClassId: 'd', classes: [{ id: 'c', name: '甲班' }, { id: 'd', name: '乙班' }, { id: 'empty' }],
    students: [...students, { id: 'target', classId: 'd', score: 90, name: '乙' }],
  });
  assert.equal(store.getState().school.high, 95);
  store.adjustScore('target', 6, '参加志愿服务', '老师');
  const snapshot = store.snapshotBusiness();
  const { classes, school } = store.getState();
  assert.deepEqual(classes.map(cls => cls.studentCount), [5, 1, 0]);
  assert.deepEqual(school.classRank.map(cls => cls.id), ['d', 'c']);
  assert.equal(school.personHigh[0].studentId, 'target');
  assert.equal(school.personLow[0].studentId, 'first-low');
  assert.equal(store.getTeacherHomeStats().attention[0].meta, '近 7 日 +6 分');
  assert.deepEqual(store.snapshotBusiness(), snapshot);
});

test('记分页缺少学生编号时不选中首位学生，返回页面时同步分数并保留输入', () => {
  const app = { requireRole: () => true };
  global.getApp = () => app;
  let page;
  global.Page = options => {
    page = { ...options, setData(patch) { Object.assign(this.data, patch); } };
  };
  require('../miniprogram/pages/teacher/score/index');
  store.replaceBusiness({ currentClassId: 'c', classes: [{ id: 'c' }], students });
  page.onLoad({});
  page.onShow();
  assert.equal(page.data.student, null);
  page.onLoad({ id: 'other' });
  page.onShow();
  assert.equal(page.data.student.score, 68);
  page.onAmount({ detail: { value: '1.5' } });
  store.adjustScore('other', -1, '迟到早退', '老师');
  page.onShow();
  assert.equal(page.data.student.score, 67);
  assert.equal(page.data.amount, '1.5');
});
