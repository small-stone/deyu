const app = getApp();
const store = require('../../../data/demo-store');

// Legacy route: redirect to the shared student-detail page.
Page({
  onLoad() {
    if (!app.requireRole('parent')) return;
    if (!store.getParentChildren().length) {
      wx.navigateBack({
        fail: () => wx.reLaunch({ url: '/pages/parent/main/index?tab=home' }),
      });
      return;
    }
    wx.redirectTo({
      url: '/pages/common/student-detail/index',
      fail: () => wx.reLaunch({ url: '/pages/common/student-detail/index' }),
    });
  },
});
