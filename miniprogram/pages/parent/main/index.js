const app = getApp();

const TITLES = {
  home: '我的孩子',
  bind: '绑定孩子',
  profile: '我的',
};

Page({
  data: {
    tab: 'home',
    visited: { home: true, bind: false, profile: false },
  },

  onLoad(query) {
    app.setRole('parent');
    this.switchTab(query.tab || 'home', true);
  },

  onShow() {
    app.setRole('parent');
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
