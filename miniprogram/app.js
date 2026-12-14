const store = require('./data/store');
const { createDemoBusiness } = require('./data/demo');
const { requestIdentity, requestBusiness } = require('./services/identity');

const autoLoginKey = 'deyu.autoLogin';
const welcomeUrl = '/pages/welcome/index';
const roleHomes = {
  teacher: '/pages/teacher/main/index',
  admin: '/pages/admin/main/index',
};
const teacherWrites = ['addStudent', 'applyClassImport', 'adjustScore', 'applyMonthlyBonus', 'setSemesterComment'];
const savedBusinessKeys = ['classes', 'students', 'logs'];

function unpackBusiness(result, role) {
  if (result.role !== role || !result.business || !savedBusinessKeys.every((key) => Array.isArray(result.business[key]))) {
    throw new Error('班级数据格式异常，请重试');
  }
  return result.business;
}

function applyTeacherWrite(action, args, username) {
  if (action === 'adjustScore' || action === 'applyMonthlyBonus') return store[action](...args, username);
  return store[action](...args);
}

function prepareTeacherWrite(action, args, username) {
  const before = store.snapshotBusiness();
  try {
    const result = applyTeacherWrite(action, args, username);
    return { result, after: result.ok ? store.snapshotBusiness() : null };
  } finally {
    store.replaceBusiness(before);
  }
}

function teacherEntry() {
  return store.getCurrentTeacherClass() ? roleHomes.teacher : '/pages/teacher/setup-class/index';
}

App({
  globalData: {
    demo: false,
    identity: null,
    currentRole: null,
  },
  session: 0,

  onLaunch() {
    // Only remember the user's choice. Roles and class data always come from the cloud.
    try {
      if (wx.getStorageSync(autoLoginKey) === true) return;
    } catch (_) {
      // Storage may be unavailable. The local demo still works.
    }
    this.resetToDemo();
  },

  isDemo() {
    return this.globalData.demo;
  },

  resetToDemo() {
    this.session += 1;
    this.loginPending = false;
    this.identityRequest = null;
    this.businessRefresh = null;
    this.businessWriting = false;
    this.globalData.identity = null;
    this.globalData.currentRole = null;
    this.globalData.demo = true;
    store.replaceBusiness(createDemoBusiness());
  },

  startLogin() {
    if (!this.isDemo() || this.loginPending) return;
    this.loginPending = true;
    wx.navigateTo({
      url: welcomeUrl,
      fail: () => {
        this.loginPending = false;
        wx.showToast({ title: '暂时无法打开登录页', icon: 'none' });
      },
    });
  },

  cancelLogin() {
    if (!this.loginPending) return;
    this.session += 1;
    this.loginPending = false;
    this.identityRequest = null;
    this.globalData.identity = null;
  },

  logout() {
    try {
      wx.removeStorageSync(autoLoginKey);
    } catch (_) {
      try {
        wx.setStorageSync(autoLoginKey, false);
      } catch (_) {
        wx.showToast({ title: '本机存储异常，下次可能自动登录', icon: 'none' });
      }
    }
    this.resetToDemo();
    this.openRoot(roleHomes.teacher);
  },

  async updateIdentity(action, payload) {
    if (this.isDemo() && !this.loginPending) throw new Error('请先登录');
    const session = this.session;
    const identity = await requestIdentity(action, payload);
    if (session !== this.session) throw new Error('登录已取消');
    this.globalData.identity = identity;
    const role = this.globalData.currentRole;
    if (role && (identity.role !== role || !identity.roles.includes(role))) {
      this.globalData.currentRole = null;
      this.businessRefresh = null;
      store.replaceBusiness(null);
      if (action !== 'setRole') this.openRoot(welcomeUrl);
    } else if (role === 'teacher') {
      const cls = store.getCurrentTeacherClass();
      if (cls) cls.teacherName = identity.username;
    }
    return identity;
  },

  loadIdentity() {
    if (!this.identityRequest) {
      const login = this.updateIdentity('login').finally(() => {
        if (this.identityRequest === login) this.identityRequest = null;
      });
      this.identityRequest = login;
    }
    return this.identityRequest;
  },

  chooseRole(role) {
    if (this.businessWriting) return Promise.reject(new Error('正在保存，请稍后切换身份'));
    return this.updateIdentity('setRole', { role });
  },

  saveUsername(username) {
    return this.updateIdentity('setUsername', { username });
  },

  getRole() {
    return this.isDemo() ? 'teacher' : this.globalData.currentRole;
  },

  requireRole(allowed) {
    const role = this.getRole();
    const { identity } = this.globalData;
    const roles = Array.isArray(allowed) ? allowed : [allowed];
    if (role && roles.includes(role) && (this.isDemo() || identity?.roles.includes(role))) return true;
    this.openRoot(this.isDemo() ? roleHomes.teacher : welcomeUrl);
    return false;
  },

  // Role homes are stack roots (no back button). Secondary pages use navigateTo.
  openRoot(url) {
    const full = url.startsWith('/') ? url : `/${url}`;
    wx.reLaunch({ url: full });
  },

  openPage(url) {
    const route = url.replace(/^\//, '').split('?')[0];
    const pages = getCurrentPages();
    const index = pages.findIndex((page) => page.route === route);
    if (index >= 0) {
      const delta = pages.length - 1 - index;
      if (delta > 0) wx.navigateBack({ delta });
      return;
    }
    wx.navigateTo({
      url,
      fail: () => wx.redirectTo({ url }),
    });
  },

  async enterRole(role) {
    const { identity } = this.globalData;
    if (!identity || identity.role !== role || !identity.roles.includes(role)) return false;
    this.businessRefresh = null;
    const business = unpackBusiness(await requestBusiness('loadBusiness', role), role);
    if (this.globalData.identity !== identity) return false;
    store.replaceBusiness(business);
    this.businessLoadedAt = Date.now();
    this.loginPending = false;
    this.globalData.demo = false;
    this.globalData.currentRole = role;
    try {
      wx.setStorageSync(autoLoginKey, true);
    } catch (_) {
      wx.showToast({ title: '下次打开需重新登录', icon: 'none' });
    }
    this.openRoot(role === 'teacher' ? teacherEntry() : roleHomes[role]);
    return true;
  },

  refreshBusiness() {
    if (this.isDemo()) return Promise.resolve(false);
    const role = this.getRole();
    if (!role || this.businessWriting || Date.now() - this.businessLoadedAt < 1000) return Promise.resolve(false);
    if (this.businessRefresh?.role === role) return this.businessRefresh.promise;

    const refresh = { role };
    refresh.promise = requestBusiness('loadBusiness', role).then((response) => {
      if (this.businessRefresh !== refresh || this.getRole() !== role) return false;
      const business = unpackBusiness(response, role);
      store.replaceBusiness(business);
      this.businessLoadedAt = Date.now();
      if (role === 'teacher' && !business.currentClassId) {
        const pages = getCurrentPages();
        if (pages[pages.length - 1]?.route !== 'pages/teacher/setup-class/index') {
          this.openRoot('/pages/teacher/setup-class/index');
        }
      }
      return true;
    }).catch((error) => {
      if (this.businessRefresh === refresh && this.getRole() === role && error.code === 'ROLE_FORBIDDEN') {
        this.globalData.currentRole = null;
        store.replaceBusiness(null);
        this.openRoot(welcomeUrl);
      }
      return false;
    }).finally(() => {
      if (this.businessRefresh === refresh) this.businessRefresh = null;
    });
    this.businessRefresh = refresh;
    return refresh.promise;
  },

  async writeBusiness(action, ...args) {
    if (this.isDemo()) {
      const cls = store.getCurrentTeacherClass();
      if (!cls || !teacherWrites.includes(action)) return { ok: false, message: '请登录后操作' };
      return applyTeacherWrite(action, args, cls.teacherName);
    }
    const role = this.getRole();
    const { identity } = this.globalData;
    if (!role || identity?.role !== role) return { ok: false, message: '请重新登录后再试' };
    if (this.businessWriting) return { ok: false, message: '正在保存，请稍后重试' };
    const session = this.session;
    const submit = async (operation, payload) => {
      try {
        return await requestBusiness(operation, role, payload);
      } catch (error) {
        if (session !== this.session || error.code !== 'BUSINESS_TRANSPORT_ERROR') throw error;
        return requestBusiness(operation, role, payload);
      }
    };
    const expired = { ok: false, message: '已退出登录' };
    this.businessWriting = true;
    this.businessRefresh = null;
    try {
      if (role !== 'teacher') return { ok: false, message: '当前身份无法修改班级数据' };
      if (action === 'createClass') {
        const response = await submit(action, { name: args[0] });
        if (session !== this.session) return expired;
        const cls = response.class;
        const business = cls.revision === 0
          ? { currentClassId: cls.id, classes: [cls], students: [], logs: [] }
          : unpackBusiness(await requestBusiness('loadBusiness', role), role);
        if (session !== this.session) return expired;
        store.replaceBusiness(business);
        return { ok: true, class: cls };
      }
      if (!teacherWrites.includes(action)) return { ok: false, message: '无效的班级操作' };
      const cls = store.getCurrentTeacherClass();
      if (!cls) return { ok: false, message: '请先创建班级' };
      const { result, after } = prepareTeacherWrite(action, args, identity.username);
      if (!result.ok) return result;

      const mutationId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      const response = await submit('saveClass', {
        classId: cls.id,
        revision: cls.revision,
        students: after.students,
        logs: after.logs,
        mutationId,
      });
      if (session !== this.session) return expired;
      after.classes = [response.class];
      store.replaceBusiness(after);
      return result;
    } catch (error) {
      if (session !== this.session) return expired;
      if (error.code === 'ROLE_FORBIDDEN') {
        this.globalData.currentRole = null;
        store.replaceBusiness(null);
        this.openRoot(welcomeUrl);
      } else if (error.code === 'BUSINESS_CONFLICT') {
        try {
          const business = unpackBusiness(await requestBusiness('loadBusiness', role), role);
          if (session !== this.session) return expired;
          store.replaceBusiness(business);
          if (role === 'teacher' && !business.currentClassId) this.openRoot('/pages/teacher/setup-class/index');
        } catch (_) {
          // Keep the last visible copy if the latest version cannot be loaded.
        }
      }
      return { ok: false, message: error.message || '保存失败，请重试' };
    } finally {
      if (session === this.session) this.businessWriting = false;
    }
  },

  switchRole() {
    if (this.isDemo()) return this.startLogin();
    if (this.getRole()) this.openPage(`${welcomeUrl}?chooseRole=1`);
    else this.openRoot(welcomeUrl);
  },

  store,
});
