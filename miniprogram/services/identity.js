const { cloudEnvId } = require('../envList');

const roles = ['parent', 'teacher', 'admin'];
let initialized = false;

function initCloud() {
  if (initialized) return;
  if (!wx.cloud) throw new Error('当前微信版本无法登录，请更新微信后重试');
  wx.cloud.init(cloudEnvId ? { env: cloudEnvId } : {});
  initialized = true;
}

function callIdentityFunction(data) {
  initCloud();
  return wx.cloud.callFunction({ name: 'deyuIdentity', data });
}

function requestIdentity(action, payload = {}) {
  const data = Object.assign({}, payload, { action });

  return Promise.resolve().then(() => {
    return callIdentityFunction(data).catch((error) => {
      const message = String(error && (error.errMsg || error.message));
      if (/FUNCTION_NOT_FOUND|FUNCTION_NOT_EXIST|function(?:name parameter could)? not be found|function not exists/i.test(message)) {
        throw new Error('微信登录服务尚未部署，请联系管理员');
      }
      throw new Error('微信登录暂时不可用，请重试');
    });
  }).then(({ result }) => {
    if (!result || !result.ok || !Array.isArray(result.roles)) {
      const error = new Error((result && result.message) || '微信登录结果异常，请重试');
      if (result) error.code = result.code;
      throw error;
    }

    const availableRoles = roles.filter((item) => result.roles.includes(item));
    return {
      role: availableRoles.includes(result.role) ? result.role : null,
      roles: availableRoles,
      username: typeof result.username === 'string' ? result.username : '',
    };
  });
}

async function requestBusiness(action, role, payload = {}) {
  let result;
  try {
    ({ result } = await callIdentityFunction({ ...payload, action, role }));
  } catch (_) {
    const error = new Error('班级数据服务暂时不可用，请重试');
    error.code = 'BUSINESS_TRANSPORT_ERROR';
    throw error;
  }
  if (!result?.ok) {
    const error = new Error(result?.message || '班级数据服务返回异常，请重试');
    error.code = result?.code;
    throw error;
  }
  return result;
}

module.exports = { requestIdentity, requestBusiness };
