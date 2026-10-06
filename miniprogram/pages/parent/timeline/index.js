const store = require('../../../data/demo-store');

// Legacy route: redirect to the shared student-detail page.
Page({
  onLoad() {
    const child = store.getSelectedChild();
    if (!child) {
      wx.navigateBack({
        fail: () => wx.reLaunch({ url: '/pages/parent/main/index?tab=home' }),
      });
      return;
    }
    wx.redirectTo({
      url: `/pages/common/student-detail/index?id=${child.id}`,
      fail: () => wx.reLaunch({ url: `/pages/common/student-detail/index?id=${child.id}` }),
    });
  },
});
