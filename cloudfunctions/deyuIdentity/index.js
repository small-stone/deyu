const crypto = require('crypto');
const cloud = require('wx-server-sdk');
const { parseContext } = require('@cloudbase/node-sdk');
const { BUSINESS_ACTIONS, handleBusiness } = require('./business');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database({ throwOnNotFound: false });
const COLLECTION = 'deyu_users';
const ROLES = ['teacher', 'admin'];
const WECHAT_SOURCES = ['wx_client', 'wx_devtools'];
const MAX_USERNAME_LENGTH = 40;

function getWechatIdentity(context) {
  try {
    const { environment, environ } = parseContext(context);
    const request = environment || environ || {};
    const { WX_APPID, WX_OPENID } = request;
    const source = request.TCB_SOURCE || request.WX_SOURCE;
    const isWechatRequest = WECHAT_SOURCES.includes(source);
    if (source && !isWechatRequest) return {};
    if (WX_APPID && WX_OPENID) return { appid: WX_APPID, openid: WX_OPENID };
    if (!isWechatRequest) return {};

    // The SDK can read a reused process environment. A request-scoped source is required here.
    const { APPID, OPENID } = cloud.getWXContext();
    if ((WX_APPID && WX_APPID !== APPID) || (WX_OPENID && WX_OPENID !== OPENID)) return {};
    return { appid: APPID, openid: OPENID };
  } catch (error) {
    return {};
  }
}

function allowedRoles(account) {
  const grants = Array.isArray(account.roles) ? account.roles : [];
  return ROLES.filter((role) => grants.includes(role));
}

function publicIdentity(account) {
  const roles = allowedRoles(account);
  const role = roles.includes(account.activeRole) ? account.activeRole : null;
  const username = typeof account.username === 'string' ? account.username.trim() : '';
  return { ok: true, role, roles, username };
}

function deniedRole() {
  return { ok: false, code: 'ROLE_FORBIDDEN', message: '此身份尚未开通，请联系学校管理员' };
}

async function getAccount(accounts, identity) {
  const { data } = await accounts.where(identity).limit(1).get();
  return data[0];
}

async function loginAccount(accounts, identity) {
  const account = await getAccount(accounts, identity);
  // Only a new account receives the default grant. Never restore a revoked role on login.
  if (account) return account;

  const profile = Object.assign({}, identity, {
    roles: ['teacher'],
    activeRole: 'teacher',
    username: '',
    createdAt: db.serverDate(),
  });
  try {
    await accounts.add({ data: profile });
    return profile;
  } catch (error) {
    // A concurrent login can create the account before this insert completes.
    const created = await getAccount(accounts, identity);
    if (created) return created;
    throw error;
  }
}

exports.main = async (event, context) => {
  const { appid, openid } = getWechatIdentity(context);
  if (typeof openid !== 'string' || !openid || typeof appid !== 'string' || !appid) {
    return { ok: false, code: 'LOGIN_REQUIRED', message: '无法识别微信账号，请重新进入小程序' };
  }

  const { action, role, username: requestedUsername } = event || {};
  const businessAction = BUSINESS_ACTIONS.includes(action);
  if (!businessAction && action !== 'login' && action !== 'setRole' && action !== 'setUsername') {
    return { ok: false, code: 'INVALID_ACTION', message: '无效的身份请求' };
  }
  if (action === 'setRole' && (typeof role !== 'string' || !ROLES.includes(role))) {
    return { ok: false, code: 'INVALID_ROLE', message: '请选择有效身份' };
  }
  const username = typeof requestedUsername === 'string' ? requestedUsername.trim() : '';
  if (action === 'setUsername' && (!username || Array.from(username).length > MAX_USERNAME_LENGTH)) {
    return { ok: false, code: 'INVALID_USERNAME', message: '请输入 1 至 40 个字符的微信昵称' };
  }

  const _id = crypto.createHash('sha256').update(JSON.stringify([appid, openid])).digest('hex').slice(0, 32);
  const identity = { _id, appid, openid };

  try {
    const accounts = db.collection(COLLECTION);
    if (action === 'login') return publicIdentity(await loginAccount(accounts, identity));
    const account = await getAccount(accounts, identity);
    if (!account) return { ok: false, code: 'ROLE_FORBIDDEN', message: '请先使用微信登录' };
    if (businessAction) return await handleBusiness({ db, identity, account, allowedRoles }, event);
    if (action === 'setUsername') {
      await accounts.where(identity).update({ data: { username, updatedAt: db.serverDate() } });
      const saved = await getAccount(accounts, identity);
      if (!saved || saved.username !== username) {
        return { ok: false, code: 'USERNAME_SAVE_ERROR', message: '暂时无法保存昵称，请稍后重试' };
      }
      return publicIdentity(saved);
    }
    if (!allowedRoles(account).includes(role)) return deniedRole();

    // Check grants in the write query in case an operator revoked this role concurrently.
    const conditions = { ...identity, roles: db.command.all([role]) };
    const result = await accounts.where(conditions).update({
      data: { activeRole: role, updatedAt: db.serverDate() },
    });
    if (!result.stats.updated) {
      const latest = await getAccount(accounts, conditions);
      if (!latest || latest.activeRole !== role) return deniedRole();
      return publicIdentity(latest);
    }
    return publicIdentity(Object.assign({}, account, { activeRole: role }));
  } catch (error) {
    console.error('deyuIdentity database error', error.errCode || error.code || 'UNKNOWN');
    if (businessAction) {
      return { ok: false, code: 'BUSINESS_STORAGE_ERROR', message: '暂时无法读取或保存班级数据，请稍后重试' };
    }
    return { ok: false, code: 'IDENTITY_STORAGE_ERROR', message: '暂时无法读取或保存身份，请稍后重试' };
  }
};
