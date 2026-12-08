const store = require('./data/demo-store');
const { requestIdentity } = require('./services/identity');

const welcomeUrl = '/pages/welcome/index';
const roleHomes = {
  parent: '/pages/parent/main/index',
  teacher: '/pages/teacher/main/index',
  admin: '/pages/admin/main/index',
};

function teacherEntry() {
  const { teacherMode, currentClassId } = store.getState();
  if (teacherMode === 'empty') {
    if (!currentClassId) return '/pages/teacher/setup-class/index';
    if (!store.getStudentsByClass(currentClassId).length) return '/pages/teacher/setup-roster/index';
  }
  return roleHomes.teacher;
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
    return requestIdentity('setRole', role).then((identity) => this.rememberIdentity(identity));
  },

  rememberIdentity(identity) {
    this.globalData.identity = identity;
    if (!identity.roles.includes(this.getRole())) this.globalData.currentRole = null;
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

  enterRole(role) {
    const { identity } = this.globalData;
    if (!identity || identity.role !== role || !identity.roles.includes(role)) return false;
    this.globalData.currentRole = role;
    this.openRoot(role === 'teacher' ? teacherEntry() : roleHomes[role]);
    return true;
  },

  switchRole() {
    if (this.getRole()) this.openPage(`${welcomeUrl}?chooseRole=1`);
    else this.openRoot(welcomeUrl);
  },

  resetTeacherEmptyDemo() {
    if (!this.requireRole('teacher')) return;
    store.resetTeacherEmpty();
    this.enterRole('teacher');
  },

  reseedDemo() {
    store.reseedReady();
    wx.showToast({ title: '已重置演示数据', icon: 'none' });
  },

  store,
});
