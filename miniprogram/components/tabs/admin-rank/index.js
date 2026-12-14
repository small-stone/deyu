const store = require('../../../data/store');
const { gradeOf, isLowScore, personalBarWidth } = require('../../../utils/score-bar');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: {
    dim: 'class', listMode: 'high', school: {}, stats: [],
    distribution: [], list: [],
  },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh(dim = this.data.dim, listMode = this.data.listMode) {
      const school = store.getState().school;
      let stats = [];
      let list = [];
      if (dim === 'class') {
        const highest = school.classRank[0];
        const lowest = school.classRank[school.classRank.length - 1];
        if (highest && lowest) {
          stats = [
            { k: '最高均分', v: highest.score, s: highest.name, tone: 'hi' },
            { k: '最低均分', v: lowest.score, s: lowest.name, tone: 'lo' },
          ];
        }
        const top = highest ? Math.max(highest.score, 1) : 1;
        list = school.classRank.map((r, i) => ({
          id: r.id,
          name: r.name,
          score: r.score,
          rank: i + 1,
          width: Math.max(8, Math.round((r.score / top) * 100)),
          low: isLowScore(r.score),
        }));
      } else {
        const highest = school.personHigh[0];
        const lowest = school.personLow[0];
        if (highest && lowest) {
          stats = [
            { k: '最高分', v: highest.score, s: highest.name, tone: 'hi', studentId: highest.studentId },
            { k: '最低分', v: lowest.score, s: lowest.name, tone: 'lo', studentId: lowest.studentId },
          ];
        }
        const src = listMode === 'high' ? school.personHigh : school.personLow;
        list = src.map((r, i) => ({
          id: r.studentId,
          name: r.name,
          score: r.score,
          rank: i + 1,
          width: personalBarWidth(r.score),
          tone: gradeOf(r.score).tone,
        }));
      }
      const { classCount, studentCount, distribution } = school;
      this.setData({ dim, listMode, school: { classCount, studentCount }, stats, distribution, list });
    },
    setDim(e) { this.refresh(e.currentTarget.dataset.dim); },
    setListMode(e) { this.refresh(this.data.dim, e.currentTarget.dataset.mode); },
    openRow(e) {
      const id = e.currentTarget.dataset.id;
      if (!id) return;
      if (this.data.dim === 'class') {
        wx.navigateTo({ url: `/pages/teacher/board/index?preview=1&classId=${id}` });
        return;
      }
      wx.navigateTo({ url: `/pages/common/student-detail/index?id=${id}` });
    },
  },
});
