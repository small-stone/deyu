const store = require('../../../data/store');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: { active: { type: Boolean, value: false } },
  data: { school: {}, lowAttention: [], classes: [] },
  observers: { active(v) { if (v) this.refresh(); } },
  lifetimes: { attached() { if (this.data.active) this.refresh(); } },
  pageLifetimes: { show() { if (this.data.active) this.refresh(); } },
  methods: {
    refresh() {
      const { school, classes } = store.getState();
      const { avg, classCount, studentCount, high, low, todayChanges, lowAttention } = school;
      this.setData({
        school: { avg, classCount, studentCount, high, low, todayChanges },
        lowAttention,
        classes: classes.slice(0, 5),
      });
    },
    openStudent(e) {
      const id = e.currentTarget.dataset.id;
      if (!id) return;
      wx.navigateTo({ url: `/pages/common/student-detail/index?id=${id}` });
    },
    openClass(e) {
      const id = e.currentTarget.dataset.id;
      if (!id) return;
      wx.navigateTo({ url: `/pages/teacher/board/index?preview=1&classId=${id}` });
    },
    goClasses() { this.triggerEvent('switchtab', { key: 'classes' }); },
  },
});
