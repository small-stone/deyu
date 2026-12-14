const store = require('../../../data/store');
const { classScoreCards, gradeOf, personalBarWidth } = require('../../../utils/score-bar');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    active: { type: Boolean, value: false },
    previewClassId: { type: String, value: '' },
  },
  data: { className: '', stats: [], distribution: [], listMode: 'high', list: [], missing: false },
  observers: { 'active, previewClassId'(active) { if (active) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const board = store.getClassBoard(this.data.previewClassId);
      if (!board) {
        this.setData({ missing: true, className: '', stats: [], distribution: [], list: [] });
        return;
      }
      const cls = board.class;
      const list = this.data.listMode === 'high' ? board.highList : board.lowList;
      this.setData({
        missing: false,
        className: cls.name,
        stats: classScoreCards(cls),
        distribution: cls.distribution || [],
        list: list.map(({ id, name, score }, i) => ({
          id, name, score,
          rank: i + 1,
          width: personalBarWidth(score),
          tone: gradeOf(score).tone,
        })),
      });
    },
    setListMode(e) {
      this.setData({ listMode: e.currentTarget.dataset.mode }, () => this.refresh());
    },
    openStudent(e) {
      const id = e.currentTarget.dataset.id;
      if (!id) return;
      const page = this.data.previewClassId ? 'common/student-detail' : 'teacher/score';
      wx.navigateTo({ url: `/pages/${page}/index?id=${id}` });
    },
  },
});
