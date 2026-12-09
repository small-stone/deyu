const app = getApp();

const TITLES = {
  home: '我的孩子',
  bind: '绑定孩子',
  profile: '我的',
};

Page({
  data: {
    authorized: false,
    tab: 'home',
    visited: { home: true, bind: false, profile: false },
  },

  onLoad(query) {
    if (!app.requireRole('parent')) return;
    this.setData({ authorized: true });
    this.switchTab(query.tab || 'home', true);
  },

  onShow() {
    if (!this.data.authorized) return;
    if (!app.requireRole('parent')) {
      this.setData({ authorized: false });
      return;
    }
    if (wx.hideHomeButton) wx.hideHomeButton();
    app.refreshBusiness().then((updated) => {
      if (updated && this.data.tab === 'home') this.selectComponent('#parent-home')?.refresh();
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
