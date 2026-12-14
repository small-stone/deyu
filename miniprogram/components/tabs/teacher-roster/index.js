const store = require('../../../data/store');
const { gradeOf } = require('../../../utils/score-bar');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: { keyword: '', students: [] },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: {
    attached() { if (this.data.active) this.refresh(); },
    detached() { clearTimeout(this._searchTimer); },
  },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const cls = store.getCurrentTeacherClass();
      if (!cls) return;
      let list = store.getStudentsByClass(cls.id);
      const kw = (this.data.keyword || '').trim();
      if (kw) list = list.filter((student) => student.name.includes(kw));
      list.sort((a, b) => b.score - a.score);
      this.setData({
        students: list.map(({ id, name, score }) => ({ id, name, score, tone: gradeOf(score).tone })),
      });
    },
    onSearch(e) {
      this.setData({ keyword: e.detail.value });
      if (this._searchTimer) clearTimeout(this._searchTimer);
      this._searchTimer = setTimeout(() => this.refresh(), 200);
    },
    openAddStudent() {
      wx.navigateTo({ url: '/pages/teacher/add-student/index' });
    },
    openImport() {
      wx.navigateTo({ url: '/pages/teacher/import-roster/index' });
    },
    openScore(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
    },
  },
});
