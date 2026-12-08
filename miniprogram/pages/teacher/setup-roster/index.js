const app = getApp();
const store = require('../../../data/demo-store');

Page({
  data: {
    className: '',
  },

  onShow() {
    app.setRole('teacher');
    const cls = store.getCurrentTeacherClass();
    if (!cls) {
      wx.navigateBack({
        fail: () => wx.redirectTo({ url: '/pages/teacher/setup-class/index' }),
      });
      return;
    }
    this.setData({ className: cls.name });
  },

  importDemo() {
    store.seedRosterForCurrentClass();
    wx.showToast({ title: '导入成功', icon: 'success' });
    app.openRoot('/pages/teacher/main/index');
  },

  openAddStudent() {
    wx.navigateTo({ url: '/pages/teacher/add-student/index?fromSetup=1' });
  },

  skip() {
    store.skipRoster();
    app.openRoot('/pages/teacher/main/index');
  },
});
