const app = getApp();

const ROLE_CARDS = [
  { id: 'parent', style: 'r1', name: '家长', description: '绑定孩子，查看分数与记录' },
  { id: 'teacher', style: 'r2', name: '班主任', description: '花名册、加减分和本班看板' },
  { id: 'admin', style: 'r3', name: '管理员', description: '全校数据与排名总览' },
];

Page({
  data: {
    roleCards: ROLE_CARDS,
    status: 'loading',
    switching: false,
    currentRole: '',
    savedRole: '',
    roleAccess: {},
    pendingRole: '',
    message: '',
  },

  onLoad(options) {
    const currentRole = app.getRole();
    this.setData({
      switching: options.chooseRole === '1' && !!currentRole,
      currentRole: currentRole || '',
    });
    this.loadIdentity();
  },

  onUnload() {
    this.unloaded = true;
  },

  retryLogin() {
    if (this.data.status === 'error') this.loadIdentity();
  },

  loadIdentity() {
    this.setData({ status: 'loading', message: '' });
    app.loadIdentity().then((identity) => {
      if (this.unloaded) return;
      const roleAccess = {};
      identity.roles.forEach((role) => { roleAccess[role] = true; });
      const currentRole = app.getRole();
      const switching = this.data.switching && !!currentRole;
      if (!switching && identity.role && roleAccess[identity.role]) {
        if (app.enterRole(identity.role)) return;
        throw new Error('暂时无法进入，请重试');
      }
      this.setData({
        status: 'choose',
        switching,
        currentRole: currentRole || '',
        roleAccess,
        savedRole: identity.role || '',
      });
    }).catch((error) => {
      if (this.unloaded) return;
      this.setData({ status: 'error', message: error.message || '微信登录失败，请重试' });
    });
  },

  selectRole(event) {
    const role = event.currentTarget.dataset.role;
    const { status, switching, currentRole, savedRole, roleAccess, pendingRole } = this.data;
    if (status !== 'choose' || pendingRole || !roleAccess[role]) return;
    if (switching && role === currentRole && role === savedRole) {
      this.cancelSwitch();
      return;
    }

    this.setData({ pendingRole: role, message: '' });
    app.chooseRole(role).then((identity) => {
      if (this.unloaded) return;
      if (!app.enterRole(identity.role)) throw new Error('暂时无法进入，请重试');
    }).catch((error) => {
      if (this.unloaded) return;
      this.setData({ pendingRole: '', message: error.message || '身份保存失败，请重试' });
    });
  },

  cancelSwitch() {
    if (!this.data.switching || this.data.pendingRole) return;
    wx.navigateBack({
      fail: () => {
        this.setData({ switching: false });
        this.loadIdentity();
      },
    });
  },
});
