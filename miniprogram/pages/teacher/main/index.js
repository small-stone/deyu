const app = getApp();
const store = require('../../../data/store');

const TITLES = {
  home: '本班',
  students: '花名册',
  board: '本班看板',
  profile: '我的',
};
const TAB_COMPONENTS = { home: '#teacher-home', students: '#teacher-roster', board: '#teacher-board' };

Page({
  data: {
    authorized: false,
    demo: false,
    tab: 'home',
    visited: { home: true, students: false, board: false, profile: false },
  },

  onLoad(query) {
    if (!app.requireRole('teacher')) return;
    if (!store.getCurrentTeacherClass()) {
      app.openRoot('/pages/teacher/setup-class/index');
      return;
    }
    this.setData({ authorized: true, demo: app.isDemo() });
    this.switchTab(query.tab || 'home', true);
  },

  onShow() {
    if (!this.data.authorized) return;
    if (!app.requireRole('teacher')) {
      this.setData({ authorized: false });
      return;
    }
    if (wx.hideHomeButton) wx.hideHomeButton();
    app.refreshBusiness().then((updated) => {
      const selector = TAB_COMPONENTS[this.data.tab];
      if (updated && selector && store.getCurrentTeacherClass()) this.selectComponent(selector)?.refresh();
    });
  },

  onTabChange(e) {
    this.switchTab(e.detail.key);
  },

  onSwitchTab(e) {
    this.switchTab(e.detail.key);
  },

  switchTab(key, isLoad) {
    if (!key || !TITLES[key]) return;
    if (!isLoad && key === this.data.tab) return;
    const visited = Object.assign({}, this.data.visited);
    visited[key] = true;
    this.setData({ tab: key, visited });
    wx.setNavigationBarTitle({ title: TITLES[key] });
  },
});
