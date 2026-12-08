const app = getApp();
const store = require('../../../data/demo-store');

Page({
  data: {
    authorized: false,
    className: '352',
    submitting: false,
  },

  onShow() {
    this.setData({ authorized: app.requireRole('teacher') });
  },

  onInput(e) {
    this.setData({ className: e.detail.value });
  },

  submit() {
    if (!this.data.authorized || this.data.submitting) return;
    const name = (this.data.className || '').trim();
    if (!name) {
      wx.showToast({ title: '请填写班级编号', icon: 'none' });
      return;
    }
    if (!store.createClass(name)) {
      wx.showToast({ title: '该班级编号已存在', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    wx.redirectTo({
      url: '/pages/teacher/setup-roster/index',
      fail: () => this.setData({ submitting: false }),
    });
  },
});
