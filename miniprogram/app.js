const store = require('./data/demo-store');

App({
  onLaunch() {
    this.globalData = {
      currentRole: null,
      env: '',
    };
  },

  setRole(role) {
    this.globalData.currentRole = role;
  },

  clearRole() {
    this.globalData.currentRole = null;
  },

  getRole() {
    return this.globalData.currentRole;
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

  enterParent() {
    this.setRole('parent');
    this.openRoot('/pages/parent/main/index');
  },

  enterTeacher() {
    this.setRole('teacher');
    const state = store.getState();
    let setupUrl = '';
    if (state.teacherMode === 'empty' && !state.currentClassId) {
      setupUrl = '/pages/teacher/setup-class/index';
    } else if (state.teacherMode === 'empty' && state.currentClassId) {
      const count = store.getStudentsByClass(state.currentClassId).length;
      if (count === 0) setupUrl = '/pages/teacher/setup-roster/index';
    }
    if (setupUrl) {
      const pages = getCurrentPages();
      const current = pages[pages.length - 1];
      // From the role picker this is a secondary flow and keeps a back button.
      if (current && current.route === 'pages/welcome/index') this.openPage(setupUrl);
      else this.openRoot(setupUrl);
      return;
    }
    this.openRoot('/pages/teacher/main/index');
  },

  enterAdmin() {
    this.setRole('admin');
    this.openRoot('/pages/admin/main/index');
  },

  switchRole() {
    this.clearRole();
    this.openRoot('/pages/welcome/index');
  },

  resetTeacherEmptyDemo() {
    store.resetTeacherEmpty();
    this.enterTeacher();
  },

  reseedDemo() {
    store.reseedReady();
    wx.showToast({ title: '已重置演示数据', icon: 'none' });
  },

  store,
});
