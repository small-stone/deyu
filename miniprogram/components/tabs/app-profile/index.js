const app = getApp();
const ROLE_LABEL = { parent: '家长', teacher: '班主任', admin: '管理员' };

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    role: { type: String, value: 'parent' },
    active: { type: Boolean, value: false },
  },
  data: { roleLabel: '家长', username: '', savingUsername: false },
  observers: {
    role(role) {
      this.setData({ roleLabel: ROLE_LABEL[role] || role });
    },
    active(active) {
      if (active) this.refreshUsername();
    },
  },
  lifetimes: {
    attached() {
      this.setData({ roleLabel: ROLE_LABEL[this.data.role] || this.data.role });
      this.refreshUsername();
    },
  },
  pageLifetimes: {
    show() {
      if (this.data.active) this.refreshUsername();
    },
  },
  methods: {
    refreshUsername() {
      const identity = app.globalData.identity;
      this.setData({ username: (identity && identity.username) || '' });
    },
    onUsernameSaved(event) {
      this.setData({ username: event.detail.username });
    },
    onUsernameSavingChange(event) {
      this.setData({ savingUsername: event.detail.saving });
    },
    switchRole() {
      if (!this.data.savingUsername) app.switchRole();
    },
  },
});
