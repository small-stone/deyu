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
    distribution: [], list: [], listTitle: '',
  },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const school = store.getState().school;
      const dim = this.data.dim;
      let stats = [];
      let list = [];
      let listTitle = '';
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
          kind: 'class',
          name: r.name,
          score: r.score,
          rank: i + 1,
          width: Math.max(8, Math.round((r.score / top) * 100)),
          low: isLowScore(r.score),
        }));
        listTitle = '班级均分排行';
      } else {
        const highest = school.personHigh[0];
        const lowest = school.personLow[0];
        if (highest && lowest) {
          stats = [
            { k: '最高分', v: highest.score, s: highest.name, tone: 'hi', studentId: highest.studentId },
            { k: '最低分', v: lowest.score, s: lowest.name, tone: 'lo', studentId: lowest.studentId },
          ];
        }
        const src = this.data.listMode === 'high' ? school.personHigh : school.personLow;
        list = src.map((r, i) => ({
          id: r.studentId,
          kind: 'person',
          name: r.name,
          score: r.score,
          rank: i + 1,
          width: personalBarWidth(r.score),
          tone: gradeOf(r.score).tone,
        }));
        listTitle = this.data.listMode === 'high' ? '个人高分榜' : '低分关注';
      }
      this.setData({ school, stats, distribution: school.distribution, list, listTitle });
    },
    setDim(e) { this.setData({ dim: e.currentTarget.dataset.dim }, () => this.refresh()); },
    setListMode(e) { this.setData({ listMode: e.currentTarget.dataset.mode }, () => this.refresh()); },
    openRow(e) {
      const id = e.currentTarget.dataset.id;
      const kind = e.currentTarget.dataset.kind;
      if (!id) return;
      if (kind === 'class') {
        wx.navigateTo({ url: `/pages/teacher/board/index?preview=1&classId=${id}` });
        return;
      }
      wx.navigateTo({ url: `/pages/common/student-detail/index?id=${id}` });
    },
  },
});
