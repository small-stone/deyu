const app = getApp();
const store = require('../../../data/store');
const { gradeOf } = require('../../../utils/score-bar');

function goBack() {
  wx.navigateBack({
    fail: () => wx.reLaunch({ url: '/pages/teacher/main/index?tab=home' }),
  });
}

// Show at most one decimal, and keep whole numbers free of a trailing .0.
function formatPoints(points) {
  const n = Math.round(Number(points) * 10) / 10;
  if (!Number.isFinite(n)) return '';
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function presetsFor(mode) {
  const lists = store.getState().scorePresets || { add: [], deduct: [] };
  const list = mode === 'deduct' ? lists.deduct : lists.add;
  const sign = mode === 'deduct' ? '-' : '+';
  return list.map((item) => {
    const pointText = formatPoints(item.points);
    return {
      name: item.name,
      points: item.points,
      pointText,
      label: `${item.name} ${sign}${pointText}`,
    };
  });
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
    const cls = store.getCurrentTeacherClass();
    const students = cls ? store.getStudentsByClass(cls.id) : [];
    const student = (query.id ? students.find((person) => person.id === query.id) : students[0]) || null;
    this.setData({
      authorized: true,
      student: student ? { id: student.id, name: student.name, score: student.score } : null,
      className: (cls && cls.name) || '',
      tone: student ? gradeOf(student.score).tone : '',
      presets: presetsFor('add'),
      amount: '',
      reason: '',
      activeTag: '',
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
      const intPart = raw.slice(0, firstDot).replace(/\./g, '');
      const fracPart = raw.slice(firstDot + 1).replace(/\./g, '').slice(0, 1);
      raw = `${intPart}.${fracPart}`;
    } else {
      raw = raw.replace(/\./g, '');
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
      amount: formatPoints(points),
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
