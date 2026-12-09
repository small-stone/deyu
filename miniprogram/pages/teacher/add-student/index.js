const app = getApp();

Page({
  data: { authorized: false, name: '', idNumber: '', submitting: false },

  onLoad() {
    if (!app.requireRole('teacher')) return;
    this.setData({ authorized: true });
  },

  onUnload() {
    this.unloaded = true;
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  onIdNumber(e) {
    this.setData({ idNumber: e.detail.value });
  },

  async submit() {
    const { authorized, name, idNumber, submitting } = this.data;
    if (!authorized || submitting) return;
    const normalizedId = idNumber.trim().toUpperCase();
    if (normalizedId && !/^(?:\d{15}|\d{17}[\dX])$/.test(normalizedId)) {
      wx.showToast({ title: '请输入有效的身份证号', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    const result = await app.writeBusiness('addStudent', name, normalizedId);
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
