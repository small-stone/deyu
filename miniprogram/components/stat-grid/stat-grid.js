Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    items: { type: Array, value: [] },
  },
  methods: {
    openStudent(e) {
      const { studentId } = e.currentTarget.dataset;
      if (!studentId) return;
      wx.navigateTo({ url: `/pages/common/student-detail/index?id=${studentId}` });
    },
  },
});
