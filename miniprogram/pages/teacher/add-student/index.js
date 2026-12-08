const app = getApp();
const store = require('../../../data/demo-store');

Page({
  data: { authorized: false, name: '', studentNo: '', submitted: false },

  onLoad(query) {
    if (!app.requireRole('teacher')) return;
    this.fromSetup = query.fromSetup === '1';
    this.setData({ authorized: true });
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  onStudentNo(e) {
    this.setData({ studentNo: e.detail.value });
  },

  submit() {
    const { authorized, name, studentNo, submitted } = this.data;
    if (!authorized || submitted) return;
    const result = store.addStudent(name, studentNo);
    if (!result.ok) {
      wx.showToast({ title: result.message, icon: 'none' });
      return;
    }

    this.setData({ submitted: true });
    if (this.fromSetup) {
      app.openRoot('/pages/teacher/main/index');
      return;
    }
    wx.navigateBack({
      fail: () => app.openRoot('/pages/teacher/main/index?tab=students'),
    });
  },
});
