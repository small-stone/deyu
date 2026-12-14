const test = require('node:test');
const assert = require('node:assert/strict');
const { setImmediate: settle } = require('node:timers/promises');
const { pages } = require('../miniprogram/app.json');

const teacher = { ok: true, username: '测试老师', roles: ['teacher'], role: 'teacher' };
const cls = { id: 'online', name: '云端班', teacherName: teacher.username, revision: 1 };
const home = '/pages/teacher/main/index';

// 模拟冷启动。仅保留微信本地存储，重新初始化应用和页面模块。
function launch(storage = new Map()) {
  let app, page, profile;
  const calls = [];
  const replies = {
    login: teacher,
    setRole: teacher,
    saveClass: { ok: true, class: { ...cls, revision: 2 } },
    loadBusiness: {
      ok: true, role: 'teacher',
      business: { currentClassId: cls.id, classes: [{ ...cls }], students: [], logs: [] },
    },
  };
  function setData(data) { Object.assign(this.data, data); }
  global.App = (options) => { app = options; };
  global.getApp = () => app;
  global.Page = (options) => { page = { ...options, setData }; };
  global.Component = ({ data, methods }) => { profile = { data, ...methods, setData }; };
  function open({ url }) {
    const [route, query] = url.slice(1).split('?');
    assert.ok(pages.includes(route));
    delete require.cache[require.resolve(`../miniprogram/${route}`)];
    require(`../miniprogram/${route}`);
    const current = page;
    current.onLoad?.(Object.fromEntries(new URLSearchParams(query)));
    if (page === current) current.onShow?.();
  }
  global.wx = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    removeStorageSync: (key) => storage.delete(key),
    setNavigationBarTitle() {},
    showToast() {},
    navigateTo: open,
    reLaunch(options) { page.onUnload?.(); open(options); },
    navigateBack: () => page.onUnload(),
    cloud: {
      init() {},
      async callFunction({ data }) {
        calls.push(data.action);
        return { result: await replies[data.action] };
      },
    },
  };
  for (const file of ['app', 'data/store', 'services/identity', 'components/tabs/app-profile/index']) {
    delete require.cache[require.resolve(`../miniprogram/${file}`)];
  }
  require('../miniprogram/app');
  require('../miniprogram/components/tabs/app-profile/index');
  app.onLaunch();
  open({ url: `/${pages[0]}` });
  return {
    app, calls, replies, storage,
    get page() { return page; },
    get profile() { profile.refreshProfile(); return profile; },
  };
}

test('首次进入班主任首页，体验记分只在本次启动有效', async () => {
  const { app, page, calls, storage } = launch();
  assert.equal(`/${pages[0]}`, home);
  assert.ok(page.data.authorized && page.data.demo);
  const { id, score } = app.store.getState().students[0];
  const result = await app.writeBusiness('adjustScore', id, 1.5, '协助同学');
  assert.ok(result.ok);
  assert.equal(app.store.getStudent(id).score, score + 1.5);
  assert.ok(app.store.getLogsForStudent(id).some(log => log.reason === '协助同学' && log.delta === 1.5));
  assert.ok((await app.writeBusiness('setSemesterComment', id, '课堂表现良好', 0)).ok);
  assert.equal(app.store.getStudent(id).semesterComment, '课堂表现良好');
  assert.ok((await app.writeBusiness('applyClassImport', { students: [{ name: '导入学生', records: [] }] })).ok);
  assert.equal((await app.writeBusiness('createClass', '新班级')).ok, false);
  assert.equal(await app.refreshBusiness(), false);
  assert.deepEqual(calls, []);
  assert.equal(storage.size, 0);
  assert.equal(launch(storage).app.store.getStudent(id).score, score);
});

test('体验班月度奖励先确认人数，取消不计分，连续点击只弹一次', async () => {
  const { app, calls } = launch();
  let panel;
  global.Component = ({ data, methods }) => {
    panel = { data: { ...data, active: true }, ...methods, setData(patch) { Object.assign(this.data, patch); } };
  };
  delete require.cache[require.resolve('../miniprogram/components/tabs/teacher-home/index')];
  require('../miniprogram/components/tabs/teacher-home/index');
  panel.refresh();
  const todayChanges = panel.data.stats.find(({ k }) => k === '今日变动').v;
  const modals = [];
  let confirm = false;
  wx.showModal = async (options) => { modals.push(options); return { confirm }; };
  wx.showToast = () => {};
  const tap = (kind) => panel.awardBonus({ currentTarget: { dataset: { kind } } });
  const before = app.store.snapshotBusiness();
  const attendance = app.store.previewMonthlyBonus('attendance');
  await Promise.all([tap('attendance'), tap('attendance')]);
  assert.equal(modals.length, 1);
  assert.ok(modals[0].content.includes(`${attendance.studentIds.length} 名上月未迟到早退`));
  assert.deepEqual(app.store.snapshotBusiness(), before);

  confirm = true;
  const discipline = app.store.previewMonthlyBonus('discipline');
  await tap('discipline');
  assert.ok(modals[1].content.includes(`${discipline.studentIds.length} 名上月无违纪`));
  for (const student of before.students) {
    const bonus = discipline.studentIds.includes(student.id) ? 2 : 0;
    assert.equal(app.store.getStudent(student.id).score, student.score + bonus);
  }
  assert.equal(panel.data.stats.find(({ k }) => k === '今日变动').v, todayChanges + discipline.studentIds.length);
  await tap('discipline');
  assert.equal(modals.length, 2);
  assert.equal(panel.data.pendingBonus, '');
  assert.deepEqual(calls, []);
});

test('登录后月度奖励整班保存一次，失败不改分，重试成功后记录操作老师', async () => {
  const session = launch();
  const { app, replies, calls } = session;
  replies.loadBusiness.business.students = ['甲', '乙'].map((name) => ({
    id: name, name, classId: cls.id, score: 60,
  }));
  session.profile.login();
  await settle();
  const plan = app.store.previewMonthlyBonus('attendance');
  const before = app.store.snapshotBusiness();
  const success = replies.saveClass;
  replies.saveClass = { ok: false, message: '保存失败' };
  assert.equal((await app.writeBusiness('applyMonthlyBonus', plan)).ok, false);
  assert.deepEqual(app.store.snapshotBusiness(), before);
  replies.saveClass = success;
  assert.deepEqual(await app.writeBusiness('applyMonthlyBonus', plan), { ok: true, count: 2 });
  assert.deepEqual(calls, ['login', 'loadBusiness', 'saveClass', 'saveClass']);
  const { students, logs } = app.store.snapshotBusiness();
  assert.deepEqual(students.map(student => student.score), [62, 62]);
  assert.deepEqual(logs.map(log => log.operatorName), [teacher.username, teacher.username]);
});

test('新账号保存昵称后直接进入建班，建班成功后进入空花名册', async () => {
  const session = launch();
  const { app, replies, calls } = session;
  replies.login = { ...teacher, username: '' };
  replies.setUsername = teacher;
  replies.loadBusiness.business = { currentClassId: null, classes: [], students: [], logs: [] };
  replies.createClass = { ok: true, class: { ...cls, revision: 0 } };
  session.profile.login();
  await settle();
  assert.equal(session.page.data.status, 'username');
  await app.saveUsername(teacher.username);
  session.page.onUsernameSaved();
  await settle();
  assert.ok(session.page.data.authorized && !session.page.data.demo);
  assert.equal(app.getRole(), 'teacher');
  assert.equal(app.store.getCurrentTeacherClass(), null);
  session.page.onInput({ detail: { value: cls.name } });
  await session.page.submit();
  assert.equal(session.page.data.tab, 'students');
  assert.equal(app.store.getCurrentTeacherClass().id, cls.id);
  assert.equal(app.store.getState().students.length, 0);
  assert.deepEqual(calls, ['login', 'setUsername', 'loadBusiness', 'createClass']);
});

test('未登录直接进入建班页可选择体验或登录，不会自动建班或获取真实数据', async () => {
  const session = launch();
  const setup = '/pages/teacher/setup-class/index';
  wx.reLaunch({ url: setup });
  assert.ok(session.page.data.demo && !session.page.data.authorized);
  await session.page.submit();
  session.page.openHome();
  assert.equal(session.page.data.tab, 'home');
  assert.deepEqual(session.calls, []);
  wx.reLaunch({ url: setup });
  session.replies.login = { ...teacher, username: '' };
  session.page.login();
  await settle();
  assert.equal(session.page.data.status, 'username');
  assert.deepEqual(session.calls, ['login']);
});

test('没有获授权的身份时可返回体验，不记住登录', async () => {
  const session = launch();
  session.replies.login = { ...teacher, roles: [], role: null };
  session.profile.login();
  await settle();
  assert.equal(session.page.data.status, 'choose');
  assert.deepEqual(session.page.data.roleAccess, {});
  session.page.leaveLogin();
  assert.deepEqual(session.calls, ['login']);
  assert.equal(session.storage.size, 0);
  assert.ok(session.app.isDemo());
  assert.equal(session.app.globalData.identity, null);
});

test('管理员进入全校视图时替换模拟数据，退出后清除真实班级', async () => {
  const session = launch();
  const { app, replies } = session;
  replies.login = { ...teacher, roles: ['admin'], role: 'admin' };
  replies.loadBusiness.role = 'admin';
  replies.loadBusiness.business.currentClassId = null;
  session.profile.login();
  await settle();
  assert.equal(app.getRole(), 'admin');
  assert.equal(session.page.data.tab, 'overview');
  assert.equal(app.store.getState().students.length, 0);
  assert.equal(app.store.getState().school.classCount, 1);
  assert.equal((await app.writeBusiness('addStudent', '只读')).ok, false);
  session.profile.logout();
  assert.equal(app.store.getClass(cls.id), null);
  assert.ok(app.isDemo());
  assert.ok(app.store.getState().students.length > 0);
  assert.deepEqual(session.calls, ['login', 'loadBusiness']);
});

test('从我的登录，选择已授权身份后下次自动登录，退出后恢复体验', async () => {
  const first = launch();
  first.replies.login = { ...teacher, role: null };
  first.profile.login();
  await settle();
  assert.deepEqual(first.calls, ['login']);
  assert.equal(first.storage.size, 0);
  first.page.selectRole({ currentTarget: { dataset: { role: 'teacher' } } });
  await settle();
  assert.deepEqual(first.calls, ['login', 'setRole', 'loadBusiness']);
  assert.equal(first.app.store.getCurrentTeacherClass().id, cls.id);
  assert.equal(first.app.isDemo(), false);

  const next = launch(first.storage);
  await settle();
  assert.deepEqual(next.calls, ['login', 'loadBusiness']);
  assert.equal(next.app.store.getCurrentTeacherClass().id, cls.id);
  const saving = next.app.writeBusiness('addStudent', '云端学生');
  assert.ok(next.calls.includes('saveClass'));
  next.profile.logout();
  assert.equal((await saving).ok, false);
  assert.ok(next.app.isDemo());
  assert.equal(next.app.globalData.identity, null);
  assert.equal(next.app.store.getClass(cls.id), null);
  assert.equal(next.storage.size, 0);
  const last = launch(next.storage);
  await settle();
  assert.ok(last.app.isDemo());
  assert.deepEqual(last.calls, []);
});

test('班级交接后关闭旧表单，跳转完成前重试也不会把学生加到新班', async () => {
  const session = launch();
  session.profile.login();
  await settle();
  wx.navigateTo({ url: '/pages/teacher/add-student/index' });
  const form = session.page;
  form.onName({ detail: { value: '原班学生' } });
  const redirects = [];
  wx.reLaunch = ({ url }) => redirects.push(url);
  session.replies.saveClass = { ok: false, code: 'BUSINESS_CONFLICT' };
  session.replies.loadBusiness.business = {
    currentClassId: 'new', classes: [{ ...cls, id: 'new' }], students: [], logs: [],
  };
  await form.submit();
  assert.equal(session.app.store.getCurrentTeacherClass().id, 'new');
  assert.deepEqual(redirects, [home]);
  await form.submit();
  assert.deepEqual(session.calls, ['login', 'loadBusiness', 'saveClass', 'loadBusiness']);
});

test('保存冲突后重新加载遇到撤权，清除原班级并返回身份选择', async () => {
  const session = launch();
  const { app, replies } = session;
  session.profile.login();
  await settle();
  replies.saveClass = { ok: false, code: 'BUSINESS_CONFLICT' };
  replies.loadBusiness = { ok: false, code: 'ROLE_FORBIDDEN' };
  replies.login = { ...teacher, role: null, roles: [] };
  assert.equal((await app.writeBusiness('addStudent', '临时学生')).ok, false);
  await settle();
  assert.equal(app.getRole(), null);
  assert.equal(app.store.getCurrentTeacherClass(), null);
  assert.equal(session.page.data.status, 'choose');
  assert.deepEqual(session.page.data.roleAccess, {});
});

test('协管老师更新昵称不覆盖云端班主任姓名', async () => {
  const { app, replies, profile } = launch();
  replies.login = { ...teacher, username: '协管老师' };
  replies.setUsername = { ...teacher, username: '新昵称' };
  profile.login();
  await settle();
  await app.saveUsername('新昵称');
  assert.equal(app.globalData.identity.username, '新昵称');
  assert.equal(app.store.getCurrentTeacherClass().teacherName, cls.teacherName);
});

for (const action of ['login', 'loadBusiness']) {
  test(`取消登录后忽略迟到的 ${action} 响应，保留体验数据`, async () => {
    const session = launch();
    const { app, replies } = session;
    await app.writeBusiness('addStudent', '临时学生');
    const before = app.store.snapshotBusiness();
    const reply = replies[action];
    let finish;
    replies[action] = new Promise((resolve) => { finish = resolve; });
    session.profile.login();
    await settle();
    assert.ok(session.calls.includes(action));
    session.page.leaveLogin();
    finish(reply);
    await settle();
    assert.ok(app.isDemo());
    assert.equal(app.globalData.identity, null);
    assert.equal(session.storage.size, 0);
    assert.deepEqual(app.store.snapshotBusiness(), before);
  });
}
