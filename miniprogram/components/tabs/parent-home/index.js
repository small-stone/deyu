const store = require('../../../data/demo-store');

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    active: { type: Boolean, value: false },
  },
  data: {
    children: [],
    selectedId: '',
    child: null,
    className: '',
    termDelta: 0,
    rank: '—',
    recent: [],
  },
  observers: {
    active(v) {
      if (v) this.refresh();
    },
  },
  lifetimes: {
    attached() {
      if (this.data.active) this.refresh();
    },
  },
  pageLifetimes: {
    show() {
      if (this.data.active) this.refresh();
    },
  },
  methods: {
    refresh() {
      const children = store.getParentChildren();
      const selected = store.getSelectedChild();
      const child = (selected && children.find((item) => item.id === selected.id)) || children[0];
      if (!child) {
        this.setData({ children: [], selectedId: '', child: null, recent: [] });
        return;
      }
      store.setSelectedChild(child.id);
      const cls = store.getClass(child.classId);
      const logs = store.getLogsForStudent(child.id).slice(0, 3);
      const termDelta = Math.round((child.score - 60) * 10) / 10;
      const rank = cls
        ? 1 + store.getStudentsByClass(cls.id).filter((student) => student.score > child.score).length
        : null;
      this.setData({
        children,
        selectedId: child.id,
        child,
        className: (cls && cls.name) || '',
        termDelta: termDelta > 0 ? `+${termDelta}` : `${termDelta}`,
        rank: rank === null ? '—' : `#${rank}`,
        recent: logs,
      });
    },
    selectChild(e) {
      const id = e.currentTarget.dataset.id;
      if (id === 'bind') {
        this.triggerEvent('switchtab', { key: 'bind' });
        return;
      }
      store.setSelectedChild(id);
      this.refresh();
    },
    openTimeline() {
      const { child } = this.data;
      if (!child) return;
      wx.navigateTo({ url: `/pages/common/student-detail/index?id=${child.id}` });
    },
  },
});
