const app = getApp();

Page({
  data: { authorized: false, classId: '' },

  onLoad(query) {
    if (query.preview !== '1') {
      if (app.requireRole('teacher')) app.openRoot('/pages/teacher/main/index?tab=board');
      return;
    }
    if (!app.requireRole('admin')) return;
    this.setData({ authorized: true, classId: query.classId || '' });
  },

  onShow() {
    if (!this.data.authorized || !this.data.classId) return;
    app.refreshBusiness().then((updated) => {
      if (updated) this.selectComponent('#board')?.refresh();
    });
  },
});
