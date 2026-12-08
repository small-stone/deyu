const app = getApp();

const TITLES = {
  home: '本班',
  students: '花名册',
  board: '本班看板',
  profile: '我的',
};

Page({
  data: {
    authorized: false,
    tab: 'home',
    visited: { home: true, students: false, board: false, profile: false },
  },

  onLoad(query) {
    if (!app.requireRole('teacher')) return;
    this.setData({ authorized: true });
    this.switchTab(query.tab || 'home', true);
  },

  onShow() {
    if (!this.data.authorized) return;
    if (!app.requireRole('teacher')) {
      this.setData({ authorized: false });
      return;
    }
    if (wx.hideHomeButton) wx.hideHomeButton();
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
