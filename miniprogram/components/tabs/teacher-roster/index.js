const store = require('../../../data/demo-store');
const { gradeOf } = require('../../../utils/score-bar');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: { keyword: '', students: [] },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const cls = store.getCurrentTeacherClass();
      if (!cls) return;
      let list = store.getStudentsByClass(cls.id).slice().sort((a, b) => b.score - a.score);
      const kw = (this.data.keyword || '').trim();
      if (kw) list = list.filter((s) => s.name.includes(kw) || String(s.studentNo).includes(kw));
      this.setData({
        students: list.map((student) => Object.assign({}, student, {
          tone: gradeOf(student.score).tone,
        })),
      });
    },
    onSearch(e) {
      this.setData({ keyword: e.detail.value });
      if (this._searchTimer) clearTimeout(this._searchTimer);
      this._searchTimer = setTimeout(() => this.refresh(), 200);
    },
    importDemo() {
      store.seedRosterForCurrentClass();
      wx.showToast({ title: '示例花名册已就绪', icon: 'none' });
      this.refresh();
    },
    openAddStudent() {
      wx.navigateTo({ url: '/pages/teacher/add-student/index' });
    },
    openScore(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
    },
  },
});
