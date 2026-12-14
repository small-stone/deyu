const app = getApp();

const ROLE_CARDS = [
  { id: 'teacher', style: 'r2', name: '班主任', description: '花名册、加减分和本班看板' },
  { id: 'admin', style: 'r3', name: '管理员', description: '全校数据与排名总览' },
];

Page({
  data: {
    roleCards: ROLE_CARDS,
    status: 'loading',
    fromDemo: false,
    switching: false,
    currentRole: '',
    savedRole: '',
    username: '',
    savingUsername: false,
    roleAccess: {},
    pendingRole: '',
    message: '',
  },

  onLoad(options = {}) {
    const fromDemo = app.isDemo();
    if (fromDemo && !app.loginPending) {
      app.openRoot('/pages/teacher/main/index');
      return;
    }
    const currentRole = app.globalData.currentRole;
    this.setData({
      fromDemo,
      switching: options.chooseRole === '1' && !!currentRole,
      currentRole: currentRole || '',
    });
    this.loadIdentity();
  },

  onUnload() {
    this.unloaded = true;
    if (this.data.fromDemo) app.cancelLogin();
  },

  leaveLogin() {
    if (this.data.savingUsername || this.data.pendingRole) return;
    if (!this.data.fromDemo) {
      app.logout();
      return;
    }
    app.cancelLogin();
    wx.navigateBack({ fail: () => app.openRoot('/pages/teacher/main/index') });
  },

  retryLogin() {
    if (this.data.status === 'error') this.loadIdentity();
  },

  loadIdentity() {
    this.setData({ status: 'loading', message: '' });
    app.loadIdentity().then((identity) => {
      if (!this.unloaded) return this.showIdentity(identity);
    }).catch((error) => {
      if (this.unloaded) return;
      this.setData({ status: 'error', message: error.message || '微信登录失败，请重试' });
    });
  },

  async showIdentity(identity) {
    const roleAccess = {};
    identity.roles.forEach((role) => { roleAccess[role] = true; });
    const currentRole = app.globalData.currentRole;
    const switching = this.data.switching && !!currentRole;
    if (identity.username && !switching && identity.role) {
      this.setData({ status: 'loading', message: '' });
      if (await app.enterRole(identity.role)) return;
    }
    if (this.unloaded) return;
    this.setData({
      status: identity.username ? 'choose' : 'username',
      switching,
      currentRole: currentRole || '',
      roleAccess,
      savedRole: identity.role || '',
      username: identity.username,
      savingUsername: false,
    });
  },

  onUsernameSaved() {
    const identity = app.globalData.identity;
    if (!identity?.username) return;
    this.showIdentity(identity).catch((error) => {
      if (!this.unloaded) this.setData({ status: 'error', message: error.message || '班级数据加载失败，请重试' });
    });
  },

  onUsernameSavingChange(event) {
    this.setData({ savingUsername: event.detail.saving });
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
    app.chooseRole(role).then(async (identity) => {
      if (this.unloaded) {
        if (!app.getRole()) app.openRoot('/pages/welcome/index');
        return;
      }
      if (!await app.enterRole(identity.role)) throw new Error('暂时无法进入，请重试');
    }).catch((error) => {
      if (this.unloaded) return;
      const currentRole = app.globalData.currentRole || '';
      this.setData({
        pendingRole: '',
        currentRole,
        switching: this.data.switching && !!currentRole,
        message: error.message || '身份保存失败，请重试',
      });
    });
  },

  cancelSwitch() {
    if (!this.data.switching || this.data.pendingRole || this.data.savingUsername) return;
    wx.navigateBack({
      fail: () => {
        this.setData({ switching: false });
        this.loadIdentity();
      },
    });
  },
});
