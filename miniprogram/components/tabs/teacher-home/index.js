const store = require('../../../data/store');
const { classScoreCards } = require('../../../utils/score-bar');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: {
    className: '', studentCount: 0,
    stats: [], attention: [],
    pendingBonus: '',
  },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: {
    attached() { if (this.data.active) this.refresh(); },
    detached() { this.unloaded = true; },
  },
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
          ...classScoreCards(cls),
        ],
        attention: info.attention,
      });
    },
    goRoster() { this.triggerEvent('switchtab', { key: 'students' }); },
    goBoard() { this.triggerEvent('switchtab', { key: 'board' }); },
    async awardBonus(e) {
      if (this.data.pendingBonus) return;
      const app = getApp();
      const classId = store.getCurrentTeacherClass()?.id;
      const { kind } = e.currentTarget.dataset;
      this.setData({ pendingBonus: kind });
      try {
        const updated = await app.refreshBusiness();
        if (this.unloaded || !this.data.active || app.getRole() !== 'teacher'
          || classId !== store.getCurrentTeacherClass()?.id) return;
        if (updated) this.refresh();
        const plan = store.previewMonthlyBonus(kind);
        if (!plan.ok) {
          wx.showToast({ title: plan.message, icon: 'none' });
          return;
        }
        const { confirm } = await wx.showModal({
          title: `${plan.monthLabel} · 批量加分`,
          content: `是否给 ${plan.studentIds.length} 名上月${plan.label}的学生每人加 2 分？`,
          confirmText: '确认加分',
          confirmColor: '#0E8F7A',
        });
        if (!confirm || this.unloaded || !this.data.active || app.getRole() !== 'teacher') return;
        const result = await app.writeBusiness('applyMonthlyBonus', plan);
        if (this.unloaded) return;
        this.refresh();
        wx.showToast({
          title: result.ok ? `已为 ${result.count} 人各加 2 分` : result.message,
          icon: result.ok ? 'success' : 'none',
        });
      } catch (_) {
        if (!this.unloaded) wx.showToast({ title: '批量加分失败，请重试', icon: 'none' });
      } finally {
        if (!this.unloaded) this.setData({ pendingBonus: '' });
      }
    },
    goStudent(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: `/pages/teacher/score/index?id=${id}` });
    },
  },
});
