const app = getApp();
const store = require('../../../data/store');
const { classScoreCards, gradeOf, personalBarWidth } = require('../../../utils/score-bar');

Page({
  data: {
    authorized: false,
    className: '',
    stats: [],
    distribution: [],
    listMode: 'high',
    list: [],
    preview: false,
    classId: '',
    missing: false,
  },

  onLoad(query) {
    const preview = query.preview === '1';
    if (!app.requireRole(preview ? 'admin' : 'teacher')) return;
    this.setData({
      authorized: true,
      preview,
      classId: preview ? query.classId || '' : '',
    });
  },

  onShow() {
    if (!this.data.authorized) return;
    this.refresh();
    app.refreshBusiness().then((updated) => {
      if (updated) this.refresh();
    });
  },

  refresh() {
    const { preview, classId, listMode } = this.data;
    const board = preview && !classId ? null : store.getClassBoard(classId || undefined);
    if (!board) {
      this.setData({ missing: true, className: '', stats: [], distribution: [], list: [] });
      return;
    }
    const cls = board.class;
    const list = listMode === 'high' ? board.highList : board.lowList;
    this.setData({
      missing: false,
      className: cls.name,
      stats: classScoreCards(cls),
      distribution: cls.distribution || [],
      list: list.map((s, i) => Object.assign({}, s, {
        rank: i + 1,
        width: personalBarWidth(s.score),
        tone: gradeOf(s.score).tone,
      })),
    });
  },

  setListMode(e) {
    this.setData({ listMode: e.currentTarget.dataset.mode }, () => this.refresh());
  },

  openStudent(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    // Admin preview stays read-only; teacher board opens score adjust.
    if (this.data.preview) {
      wx.navigateTo({ url: `/pages/common/student-detail/index?id=${id}` });
      return;
    }
    wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
  },
});
