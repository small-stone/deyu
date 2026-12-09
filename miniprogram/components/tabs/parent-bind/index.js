const app = getApp();

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    active: { type: Boolean, value: false },
  },
  data: { name: '', idNumber: '', submitting: false },
  lifetimes: {
    detached() { this.bindingDetached = true; },
  },
  methods: {
    onName(e) { this.setData({ name: e.detail.value }); },
    onId(e) { this.setData({ idNumber: e.detail.value }); },
    async submit() {
      const { name, idNumber, submitting } = this.data;
      if (submitting) return;
      const studentName = name.trim();
      const normalizedId = idNumber.trim().toUpperCase();
      if (!studentName || !normalizedId) {
        wx.showToast({ title: '请填写姓名和证件号', icon: 'none' });
        return;
      }
      if (!/^(?:\d{15}|\d{17}[\dX])$/.test(normalizedId)) {
        wx.showToast({ title: '请输入有效的身份证号', icon: 'none' });
        return;
      }
      this.setData({ submitting: true });
      const res = await app.writeBusiness('bindChild', studentName, normalizedId);
      if (this.bindingDetached) return;
      if (!res.ok) {
        this.setData({ submitting: false });
        wx.showToast({ title: res.message || '绑定失败', icon: 'none' });
        return;
      }
      wx.showToast({ title: '绑定成功', icon: 'success' });
      this.setData({ name: '', idNumber: '', submitting: false });
      if (this.data.active) this.triggerEvent('switchtab', { key: 'home' });
    },
  },
});
