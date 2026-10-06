Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    role: { type: String, value: 'parent' },
    active: { type: String, value: 'home' },
  },
  methods: {
    onTap(e) {
      const key = e.currentTarget.dataset.key;
      if (!key || key === this.data.active) return;
      // Tabs stay on the current page. Only detail routes navigate.
      this.triggerEvent('change', { key });
    },
  },
});
