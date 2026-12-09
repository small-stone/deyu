const store = require('../../../data/store');
const { gradeOf, personalBarWidth } = require('../../../utils/score-bar');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: { className: '', stats: [], distribution: [], listMode: 'high', list: [] },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const board = store.getClassBoard();
      if (!board) return;
      const cls = board.class;
      const list = this.data.listMode === 'high' ? board.highList : board.lowList;
      const hasStudents = cls.studentCount > 0;
      this.setData({
        className: cls.name,
        stats: [
          { k: '最高分', v: hasStudents ? cls.high : '—', s: cls.highName, tone: 'hi' },
          { k: '最低分', v: hasStudents ? cls.low : '—', s: cls.lowName, tone: 'lo' },
        ],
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
      wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
    },
  },
});
