const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

const users = new Map();
const db = {
  serverDate: () => new Date(),
  collection(name) {
    assert.equal(name, 'deyu_users');
    return {
      add({ data }) { users.set(data.openid, { ...data }); },
      where({ openid }) {
        const user = users.get(openid);
        return {
          limit() { return this; },
          get() { return { data: user ? [{ ...user }] : [] }; },
          update({ data }) { Object.assign(user, data); },
        };
      },
    };
  },
};

// 仅在加载云函数入口时替换 SDK，身份、授权和业务分发均执行真实代码。
const originalRequire = Module.prototype.require;
const sdk = mock.method(Module.prototype, 'require', function load(name) {
  if (name === 'wx-server-sdk') return { init() {}, database: () => db };
  if (name === '@cloudbase/node-sdk') return { parseContext: (context) => context };
  return originalRequire.call(this, name);
});
const { main } = require('../cloudfunctions/deyuIdentity');
sdk.mock.restore();

function call(openid, action, payload = {}) {
  return main({ action, ...payload }, {
    environment: { WX_APPID: 'test', WX_OPENID: openid, TCB_SOURCE: 'wx_client' },
  });
}

test('直接调用业务接口不会注册账号或获得班主任权限', async () => {
  for (const action of ['setRole', 'loadBusiness', 'createClass']) {
    const result = await call('visitor', action, { role: 'teacher', name: '一班' });
    assert.equal(result.code, 'ROLE_FORBIDDEN');
  }
  assert.equal(users.has('visitor'), false);
});

test('新微信账号默认仅开通并选中班主任，保存昵称和再次登录后仍然有效', async () => {
  const teacher = { ok: true, roles: ['teacher'], role: 'teacher', username: '' };
  assert.deepEqual(await call('new', 'login'), teacher);
  assert.deepEqual(users.get('new').roles, ['teacher']);
  assert.equal(users.get('new').activeRole, 'teacher');
  const saved = await call('new', 'setUsername', { username: '测试老师' });
  assert.deepEqual(saved, { ...teacher, username: '测试老师' });
  for (const action of ['setRole', 'loadBusiness']) {
    assert.equal((await call('new', action, { role: 'admin' })).code, 'ROLE_FORBIDDEN');
  }
  assert.deepEqual(await call('new', 'login'), saved);
});

for (const [label, roles, activeRole] of [
  ['未授权', [], null], ['已撤销班主任权限', [], 'teacher'], ['仅有管理员权限', ['admin'], 'admin'],
]) {
  test(`${label}的已有账号登录和改昵称不会自动获得班主任权限`, async () => {
    users.set(label, { roles: [...roles], activeRole });
    const role = roles.includes(activeRole) ? activeRole : null;
    assert.deepEqual(await call(label, 'login'), { ok: true, roles, role, username: '' });
    const saved = await call(label, 'setUsername', { username: '新昵称' });
    assert.deepEqual(saved, { ok: true, roles, role, username: '新昵称' });
    assert.equal((await call(label, 'setRole', { role: 'teacher' })).code, 'ROLE_FORBIDDEN');
    assert.deepEqual(users.get(label).roles, roles);
  });
}
