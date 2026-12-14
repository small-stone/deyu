const app = getApp();

Page({
  data: {
    authorized: false,
    className: '',
    submitting: false,
  },

  onShow() {
    const authorized = app.requireRole('teacher');
    if (authorized && app.isDemo()) {
      this.setData({ authorized: false });
      app.openRoot('/pages/teacher/main/index');
      return;
    }
    this.setData({ authorized });
    if (!authorized) return;
    app.refreshBusiness().then((updated) => {
      if (updated && !this.unloaded && app.store.getCurrentTeacherClass()) app.openRoot('/pages/teacher/main/index');
    });
  },

  onUnload() {
    this.unloaded = true;
  },

  onInput(e) {
    this.setData({ className: e.detail.value });
  },

  switchRole() {
    if (this.data.authorized && !this.data.submitting) app.switchRole();
  },

  logout() {
    if (this.data.authorized && !this.data.submitting) app.logout();
  },

  async submit() {
    if (!this.data.authorized || this.data.submitting) return;
    const name = (this.data.className || '').trim();
    if (!name) {
      wx.showToast({ title: '请填写班级编号', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    const result = await app.writeBusiness('createClass', name);
    if (this.unloaded) return;
    if (!result.ok) {
      this.setData({ submitting: false });
      wx.showToast({ title: result.message || '创建班级失败', icon: 'none' });
      return;
    }
    wx.reLaunch({
      url: '/pages/teacher/main/index?tab=students',
      fail: () => this.setData({ submitting: false }),
    });
  },
});
