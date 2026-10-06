const app = getApp();
const store = require('../../../data/demo-store');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: {
    className: '', teacherName: '', studentCount: 0,
    stats: [], attention: [], emptyStudents: false,
  },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const state = store.getState();
      if (state.teacherMode === 'empty' && !state.currentClassId) {
        app.openPage('/pages/teacher/setup-class/index');
        return;
      }
      const info = store.getTeacherHomeStats();
      if (!info) {
        app.openPage('/pages/teacher/setup-class/index');
        return;
      }
      const cls = info.class;
      const liveCount = store.getStudentsByClass(cls.id).length;
      this.setData({
        className: cls.name,
        teacherName: cls.teacherName,
        studentCount: liveCount || cls.studentCount,
        emptyStudents: liveCount === 0,
        stats: [
          { k: '平均分', v: cls.avg, s: '全班' },
          { k: '今日变动', v: cls.todayChanges, s: '次' },
          { k: '最高分', v: cls.high, s: cls.highName, tone: 'hi' },
          { k: '最低分', v: cls.low, s: cls.lowName, tone: 'lo' },
        ],
        attention: info.attention,
      });
    },
    goRoster() { this.triggerEvent('switchtab', { key: 'students' }); },
    goBoard() { this.triggerEvent('switchtab', { key: 'board' }); },
    // Demo-only: toast success without writing score logs.
    toastBulkAdd() {
      if (this.data.emptyStudents) {
        wx.showToast({ title: '请先添加学生', icon: 'none' });
        return;
      }
      const n = this.data.studentCount || 0;
      wx.showToast({
        title: `加分成功，共计 ${n} 名学生 +2 分`,
        icon: 'none',
      });
    },
    goBulkOnTime() { this.toastBulkAdd(); },
    goBulkRun() { this.toastBulkAdd(); },
    goScore() {
      if (this.data.emptyStudents) {
        wx.showToast({ title: '请先添加学生', icon: 'none' });
        return;
      }
      wx.navigateTo({ url: '/pages/teacher/score/index' });
    },
    goStudent(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
    },
  },
});
