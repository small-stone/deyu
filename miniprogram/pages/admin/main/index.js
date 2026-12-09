const app = getApp();

const TITLES = {
  overview: '全校总览',
  rank: '全校排名',
  classes: '班级列表',
  profile: '设置',
};

Page({
  data: {
    authorized: false,
    tab: 'overview',
    visited: { overview: true, rank: false, classes: false, profile: false },
  },

  onLoad(query) {
    if (!app.requireRole('admin')) return;
    this.setData({ authorized: true });
    this.switchTab(query.tab || 'overview', true);
  },

  onShow() {
    if (!this.data.authorized) return;
    if (!app.requireRole('admin')) {
      this.setData({ authorized: false });
      return;
    }
    if (wx.hideHomeButton) wx.hideHomeButton();
    app.refreshBusiness().then((updated) => {
      const { tab } = this.data;
      if (updated && tab !== 'profile') this.selectComponent(`#admin-${tab}`)?.refresh();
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
