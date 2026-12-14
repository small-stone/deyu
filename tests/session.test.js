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
    const route = url.slice(1);
    assert.ok(pages.includes(route));
    delete require.cache[require.resolve(`../miniprogram/${route}`)];
    require(`../miniprogram/${route}`);
    const current = page;
    current.onLoad({});
    if (page === current) current.onShow?.();
  }
  global.wx = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    removeStorageSync: (key) => storage.delete(key),
    setNavigationBarTitle() {},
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
  assert.equal(app.store.getSemesterComment(id), '课堂表现良好');
  assert.ok((await app.writeBusiness('applyClassImport', { students: [{ name: '导入学生', records: [] }] })).ok);
  assert.equal((await app.writeBusiness('createClass', '新班级')).ok, false);
  assert.equal(await app.refreshBusiness(), false);
  assert.deepEqual(calls, []);
  assert.equal(storage.size, 0);
  assert.equal(launch(storage).app.store.getStudent(id).score, score);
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
