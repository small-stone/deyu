const MAX_USERNAME_LENGTH = 40;

Component({
  properties: {
    username: { type: String, value: '' },
    disabled: { type: Boolean, value: false },
    login: { type: Boolean, value: false },
  },
  data: {
    inputType: 'nickname',
    inputValue: '',
    inputFocused: false,
    saving: false,
    feedback: '',
    error: false,
  },
  observers: {
    username(username) {
      if (!this.hasEdits) {
        this.hasInput = Boolean(username);
        this.setData({ inputValue: username });
      }
    },
  },
  lifetimes: {
    attached() {
      this.mounted = true;
      this.hasInput = Boolean(this.data.username);
      this.setData({
        inputType: wx.canIUse('input.type.nickname') ? 'nickname' : 'text',
        inputValue: this.data.username,
      });
    },
    detached() {
      this.mounted = false;
    },
  },
  methods: {
    onInput(event) {
      const { value } = event.detail;
      this.hasEdits = true;
      this.hasInput = typeof value === 'string' && Boolean(value.trim());
      if (this.data.feedback) this.setData({ feedback: '', error: false });
    },

    onBlur() {
      if (this.data.inputFocused) this.setData({ inputFocused: false });
    },

    onSubmitTap() {
      if (!this.data.login || this.data.disabled || this.data.saving || this.hasInput) return;
      this.promptForNickname();
    },

    promptForNickname() {
      this.setData({
        feedback: this.data.inputType === 'nickname' ? '请先选择或填写微信昵称' : '请输入微信昵称',
        error: true,
        inputFocused: this.data.login,
      });
    },

    async submit(event) {
      if (this.data.disabled || this.data.saving) return;
      // The native form supplies the nickname after WeChat's input checks.
      const { username: value } = event.detail.value || {};
      const username = typeof value === 'string' ? value.trim() : '';
      if (!username) {
        this.promptForNickname();
        return;
      }
      if (Array.from(username).length > MAX_USERNAME_LENGTH) {
        this.setData({
          feedback: '微信昵称最多 40 个字',
          error: true,
        });
        return;
      }
      if (username === this.data.username) {
        this.hasEdits = false;
        this.setData({ inputValue: username, feedback: '昵称已保存', error: false });
        if (this.data.login) this.triggerEvent('saved', { username });
        return;
      }

      this.setData({ saving: true, feedback: '', error: false });
      this.triggerEvent('savingchange', { saving: true });
      try {
        const identity = await getApp().saveUsername(username);
        if (!this.mounted) return;
        this.hasEdits = false;
        this.setData({ inputValue: identity.username, feedback: '昵称已保存' });
        this.triggerEvent('saved', { username: identity.username });
      } catch (error) {
        if (this.mounted) {
          this.setData({ feedback: (error && error.message) || '昵称暂未保存，请重试', error: true });
        }
      } finally {
        if (this.mounted) {
          this.setData({ saving: false });
          this.triggerEvent('savingchange', { saving: false });
        }
      }
    },
  },
});
