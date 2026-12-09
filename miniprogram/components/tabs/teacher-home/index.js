const store = require('../../../data/store');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: {
    className: '', studentCount: 0,
    stats: [], attention: [],
  },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const info = store.getTeacherHomeStats();
      if (!info) return;
      const cls = info.class;
      const hasStudents = cls.studentCount > 0;
      this.setData({
        className: cls.name,
        studentCount: cls.studentCount,
        stats: [
          { k: '平均分', v: hasStudents ? cls.avg : '—', s: '全班' },
          { k: '今日变动', v: cls.todayChanges, s: '次' },
          { k: '最高分', v: hasStudents ? cls.high : '—', s: cls.highName, tone: 'hi' },
          { k: '最低分', v: hasStudents ? cls.low : '—', s: cls.lowName, tone: 'lo' },
        ],
        attention: info.attention,
      });
    },
    goRoster() { this.triggerEvent('switchtab', { key: 'students' }); },
    goBoard() { this.triggerEvent('switchtab', { key: 'board' }); },
    goStudent(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
    },
  },
});
