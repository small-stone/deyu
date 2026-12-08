const app = getApp();
const store = require('../../../data/demo-store');

Page({
  data: {
    authorized: false,
    className: '',
  },

  onShow() {
    if (!app.requireRole('teacher')) {
      this.setData({ authorized: false });
      return;
    }
    const cls = store.getCurrentTeacherClass();
    if (!cls) {
      wx.navigateBack({
        fail: () => wx.redirectTo({ url: '/pages/teacher/setup-class/index' }),
      });
      return;
    }
    this.setData({ authorized: true, className: cls.name });
  },

  importDemo() {
    if (!this.data.authorized) return;
    store.seedRosterForCurrentClass();
    wx.showToast({ title: '导入成功', icon: 'success' });
    app.openRoot('/pages/teacher/main/index');
  },

  openAddStudent() {
    wx.navigateTo({ url: '/pages/teacher/add-student/index?fromSetup=1' });
  },

  skip() {
    if (!this.data.authorized) return;
    store.skipRoster();
    app.openRoot('/pages/teacher/main/index');
  },
});
