const store = require('../../../data/demo-store');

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
      const state = store.getState();
      this.setData({
        school: state.school,
        lowAttention: state.school.lowAttention,
        classes: state.classes.slice(0, 5),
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
