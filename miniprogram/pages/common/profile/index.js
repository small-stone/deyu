const app = getApp();
const store = require('../../../data/demo-store');

const ROLE_LABEL = {
  parent: '家长',
  teacher: '班主任',
  admin: '管理员',
};

Page({
  data: {
    role: 'parent',
    roleLabel: '家长',
    tabActive: 'profile',
  },

  onLoad() {
    if (!app.requireRole(['parent', 'teacher', 'admin'])) return;
    const role = app.getRole();
    this.setData({
      role,
      roleLabel: ROLE_LABEL[role] || role,
    });
  },

  switchRole() {
    app.switchRole();
  },

  resetEmpty() {
    app.resetTeacherEmptyDemo();
  },

  reseed() {
    store.reseedReady();
    wx.showToast({ title: '已恢复就绪数据', icon: 'none' });
  },
});
