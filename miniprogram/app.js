const store = require('./data/store');
const { requestIdentity, requestBusiness } = require('./services/identity');

const welcomeUrl = '/pages/welcome/index';
const roleHomes = {
  parent: '/pages/parent/main/index',
  teacher: '/pages/teacher/main/index',
  admin: '/pages/admin/main/index',
};
const teacherWrites = ['addStudent', 'applyClassImport', 'adjustScore', 'setSemesterComment', 'setStudentIdNumber'];
const savedBusinessKeys = ['classes', 'students', 'logs', 'parentBindings'];

function unpackBusiness(result, role) {
  if (result.role !== role || !result.business || !savedBusinessKeys.every((key) => Array.isArray(result.business[key]))) {
    throw new Error('班级数据格式异常，请重试');
  }
  return result.business;
}

async function submitBusiness(action, role, payload) {
  try {
    return await requestBusiness(action, role, payload);
  } catch (error) {
    if (error.code !== 'BUSINESS_TRANSPORT_ERROR') throw error;
    return requestBusiness(action, role, payload);
  }
}

function prepareTeacherWrite(action, args, username) {
  const before = store.snapshotBusiness();
  try {
    const result = action === 'adjustScore' ? store.adjustScore(...args, username) : store[action](...args);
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
    identity: null,
    currentRole: null,
  },

  loadIdentity() {
    if (!this.identityRequest) {
      this.identityRequest = requestIdentity('login').then(
        (identity) => {
          this.identityRequest = null;
          const previousRole = this.getRole();
          this.rememberIdentity(identity);
          if (previousRole && !this.getRole()) this.openRoot(welcomeUrl);
          return identity;
        },
        (error) => {
          this.identityRequest = null;
          throw error;
        }
      );
    }
    return this.identityRequest;
  },

  chooseRole(role) {
    if (this.businessWriting) return Promise.reject(new Error('正在保存，请稍后切换身份'));
    return requestIdentity('setRole', { role }).then((identity) => this.rememberIdentity(identity));
  },

  saveUsername(username) {
    return requestIdentity('setUsername', { username }).then((identity) => {
      const previousRole = this.getRole();
      this.rememberIdentity(identity);
      if (previousRole && !this.getRole()) this.openRoot(welcomeUrl);
      return identity;
    });
  },

  rememberIdentity(identity) {
    this.globalData.identity = identity;
    const role = this.getRole();
    if (role && (identity.role !== role || !identity.roles.includes(role))) {
      this.globalData.currentRole = null;
      store.replaceBusiness(null);
    } else if (role === 'teacher') {
      const cls = store.getCurrentTeacherClass();
      if (cls) cls.teacherName = identity.username;
    }
    return identity;
  },

  getRole() {
    return this.globalData.currentRole;
  },

  requireRole(allowed) {
    const role = this.getRole();
    const { identity } = this.globalData;
    const roles = Array.isArray(allowed) ? allowed : [allowed];
    if (role && roles.includes(role) && identity && identity.roles.includes(role)) return true;
    this.openRoot(welcomeUrl);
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
    if (this.globalData.identity.role !== role) return false;
    store.replaceBusiness(business);
    this.businessLoadedAt = Date.now();
    this.globalData.currentRole = role;
    this.openRoot(role === 'teacher' ? teacherEntry() : roleHomes[role]);
    return true;
  },

  refreshBusiness() {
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
    const role = this.getRole();
    const { identity } = this.globalData;
    if (!role || identity?.role !== role) return { ok: false, message: '请重新登录后再试' };
    if (this.businessWriting) return { ok: false, message: '正在保存，请稍后重试' };
    this.businessWriting = true;
    this.businessRefresh = null;
    try {
      if (role === 'parent' && action === 'bindChild') {
        const [name, idNumber] = args;
        const response = await submitBusiness('bindStudent', role, { name, idNumber });
        store.replaceBusiness(unpackBusiness(response, role));
        if (response.studentId) store.setSelectedChild(response.studentId);
        return { ok: true };
      }
      if (role !== 'teacher') return { ok: false, message: '当前身份无法修改班级数据' };
      if (action === 'createClass') {
        const response = await submitBusiness(action, role, { name: args[0] });
        const cls = response.class;
        const business = cls.revision === 0
          ? { currentClassId: cls.id, classes: [cls], students: [], logs: [], parentBindings: [] }
          : unpackBusiness(await requestBusiness('loadBusiness', role), role);
        store.replaceBusiness(business);
        return { ok: true, class: cls };
      }
      if (!teacherWrites.includes(action)) return { ok: false, message: '无效的班级操作' };
      const cls = store.getCurrentTeacherClass();
      if (!cls) return { ok: false, message: '请先创建班级' };
      const { result, after } = prepareTeacherWrite(action, args, identity.username);
      if (!result.ok) return result;

      const mutationId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      const response = await submitBusiness('saveClass', role, {
        classId: cls.id,
        revision: cls.revision,
        students: after.students,
        logs: after.logs,
        mutationId,
      });
      after.classes = [response.class];
      for (const student of after.students) {
        if (!student.idNumber) continue;
        delete student.idNumber;
        student.hasIdNumber = true;
      }
      if (result.student?.idNumber) {
        delete result.student.idNumber;
        result.student.hasIdNumber = true;
      }
      store.replaceBusiness(after);
      return result;
    } catch (error) {
      if (error.code === 'ROLE_FORBIDDEN') {
        this.globalData.currentRole = null;
        store.replaceBusiness(null);
        this.openRoot(welcomeUrl);
      } else if (error.code === 'BUSINESS_CONFLICT') {
        try {
          const business = unpackBusiness(await requestBusiness('loadBusiness', role), role);
          store.replaceBusiness(business);
          if (role === 'teacher' && !business.currentClassId) this.openRoot('/pages/teacher/setup-class/index');
        } catch (_) {
          // Keep the last visible copy if the latest version cannot be loaded.
        }
      }
      return { ok: false, message: error.message || '保存失败，请重试' };
    } finally {
      this.businessWriting = false;
    }
  },

  switchRole() {
    if (this.getRole()) this.openPage(`${welcomeUrl}?chooseRole=1`);
    else this.openRoot(welcomeUrl);
  },

  store,
});
