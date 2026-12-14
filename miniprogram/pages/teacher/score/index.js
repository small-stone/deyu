const app = getApp();
const store = require('../../../data/store');
const { gradeOf } = require('../../../utils/score-bar');

function goBack() {
  wx.navigateBack({
    fail: () => wx.reLaunch({ url: '/pages/teacher/main/index?tab=home' }),
  });
}

function presetsFor(mode) {
  const sign = mode === 'deduct' ? '-' : '+';
  return store.getScorePresets(mode).map(({ name, points }) => ({
    name, points, label: `${name} ${sign}${points}`,
  }));
}

Page({
  data: {
    authorized: false,
    student: null,
    className: '',
    tone: '',
    mode: 'add',
    amount: '',
    reason: '',
    presets: [],
    activeTag: '',
    submitting: false,
    submitted: false,
  },

  onLoad(query) {
    if (!app.requireRole('teacher')) return;
    this.studentId = query.id;
    this.setData({ authorized: true, presets: presetsFor('add') });
  },

  onShow() {
    if (this.data.authorized) this.refreshStudent();
  },

  refreshStudent() {
    const cls = store.getCurrentTeacherClass();
    const student = this.studentId && store.getStudent(this.studentId);
    if (!student || !cls || student.classId !== cls.id) {
      this.setData({ student: null });
      return;
    }
    this.setData({
      student: { id: student.id, name: student.name, score: student.score },
      className: cls.name,
      tone: gradeOf(student.score).tone,
    });
  },

  onUnload() {
    this.unloaded = true;
    clearTimeout(this.returnTimer);
  },

  setMode(e) {
    const mode = e.currentTarget.dataset.mode;
    if (this.data.submitting || this.data.submitted || (mode !== 'add' && mode !== 'deduct') || mode === this.data.mode) return;
    this.setData({
      mode,
      presets: presetsFor(mode),
      activeTag: '',
      amount: '',
      reason: '',
    });
  },

  // Allow digits + at most one decimal place (e.g. 1.5)
  onAmount(e) {
    let raw = String(e.detail.value || '');
    raw = raw.replace(/[^\d.]/g, '');
    const firstDot = raw.indexOf('.');
    if (firstDot !== -1) {
      const intPart = raw.slice(0, firstDot);
      const fracPart = raw.slice(firstDot + 1).replace(/\./g, '').slice(0, 1);
      raw = `${intPart}.${fracPart}`;
    }
    this.setData({ amount: raw });
    return raw;
  },

  onReason(e) {
    this.setData({ reason: e.detail.value });
  },

  pickTag(e) {
    if (this.data.submitting || this.data.submitted) return;
    const name = e.currentTarget.dataset.name;
    const points = e.currentTarget.dataset.points;
    this.setData({
      activeTag: name,
      reason: name,
      amount: String(points),
    });
  },

  cancel() {
    if (!this.data.submitting && !this.data.submitted) goBack();
  },

  openDetail() {
    const { student, submitting, submitted } = this.data;
    if (!student || submitting || submitted) return;
    wx.navigateTo({ url: `/pages/common/student-detail/index?id=${student.id}` });
  },

  async submit() {
    const { student, mode, amount, reason, submitting, submitted } = this.data;
    if (!student || submitting || submitted) return;
    const value = Math.round(Number(amount) * 10) / 10;
    if (!Number.isFinite(value) || value <= 0) {
      wx.showToast({ title: '请输入分值', icon: 'none' });
      return;
    }
    const delta = mode === 'add' ? value : -value;
    this.setData({ submitting: true });
    const res = await app.writeBusiness('adjustScore', student.id, delta, reason);
    if (this.unloaded) return;
    if (!res.ok) {
      this.setData({ submitting: false });
      this.refreshStudent();
      wx.showToast({ title: res.message || '提交失败', icon: 'none' });
      return;
    }
    wx.showToast({ title: mode === 'add' ? '加分成功' : '减分成功', icon: 'success' });
    this.setData({
      submitting: false,
      submitted: true,
      student: Object.assign({}, student, { score: res.student.score }),
      tone: gradeOf(res.student.score).tone,
    });
    this.returnTimer = setTimeout(goBack, 500);
  },
});
