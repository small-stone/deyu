const app = getApp();
const ROLE_LABEL = { teacher: '班主任', admin: '管理员' };

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    role: { type: String, value: '' },
    active: { type: Boolean, value: false },
  },
  data: { demo: true, roleLabel: '', username: '', savingUsername: false },
  observers: {
    role(role) {
      this.setData({ roleLabel: ROLE_LABEL[role] || role });
    },
    active(active) {
      if (active) this.refreshProfile();
    },
  },
  lifetimes: {
    attached() {
      this.setData({ roleLabel: ROLE_LABEL[this.data.role] || this.data.role });
      this.refreshProfile();
    },
  },
  pageLifetimes: {
    show() {
      if (this.data.active) this.refreshProfile();
    },
  },
  methods: {
    refreshProfile() {
      const demo = app.isDemo();
      this.setData({ demo, username: demo ? '' : app.globalData.identity?.username || '' });
    },
    login() {
      if (this.data.demo) app.startLogin();
    },
    logout() {
      if (!this.data.demo && !this.data.savingUsername) app.logout();
    },
    onUsernameSaved(event) {
      this.setData({ username: event.detail.username });
    },
    onUsernameSavingChange(event) {
      this.setData({ savingUsername: event.detail.saving });
    },
    switchRole() {
      if (!this.data.demo && !this.data.savingUsername) app.switchRole();
    },
  },
});
