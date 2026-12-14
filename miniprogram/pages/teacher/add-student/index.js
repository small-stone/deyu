const app = getApp();

Page({
  data: { authorized: false, name: '', submitting: false },

  onLoad() {
    if (!app.requireRole('teacher')) return;
    this.classId = app.store.getCurrentTeacherClass()?.id;
    if (!this.classId) {
      app.openRoot('/pages/teacher/setup-class/index');
      return;
    }
    this.setData({ authorized: true });
  },

  onUnload() {
    this.unloaded = true;
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  async submit() {
    const { authorized, name, submitting } = this.data;
    if (!authorized || submitting || this.unloaded) return;
    if (this.classId !== app.store.getCurrentTeacherClass()?.id) {
      wx.showToast({ title: '班级已变更，请重新添加', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    const result = await app.writeBusiness('addStudent', name);
    if (this.unloaded) return;
    if (!result.ok) {
      this.setData({ submitting: false });
      wx.showToast({ title: result.message || '保存学生失败', icon: 'none' });
      return;
    }

    wx.navigateBack({
      fail: () => app.openRoot('/pages/teacher/main/index?tab=students'),
    });
  },
});
