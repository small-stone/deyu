const app = getApp();
const store = require('../../../data/store');
const { gradeOf } = require('../../../utils/score-bar');
const { generateSemesterComment } = require('../../../utils/semester-comment');

function findVisibleStudent(role, id) {
  const student = id ? store.getStudent(id) : null;
  if (role === 'teacher') {
    const cls = store.getCurrentTeacherClass();
    if (!cls || !student || student.classId !== cls.id) return null;
  }
  return student;
}

function timeline(logs, filter) {
  const filtered = filter === 'add' ? logs.filter((log) => log.delta > 0)
    : filter === 'deduct' ? logs.filter((log) => log.delta < 0) : logs;
  return {
    filter,
    filterLabel: filter === 'add' ? '加分' : filter === 'deduct' ? '减分' : '',
    logs: filtered.map(({ id, delta, reason, when, operatorName }) => ({ id, delta, reason, when, operatorName })),
  };
}

Page({
  data: {
    student: null,
    className: '',
    score: '',
    grade: '',
    tone: '',
    logs: [],
    missing: false,
    comment: '',
    savingComment: false,
    isTeacher: false,
    showCommentBlock: false,
    filter: 'all',
    filterLabel: '',
  },

  onLoad(query) {
    this.studentId = query.id || '';
  },

  onShow() {
    this.refresh();
    app.refreshBusiness().then((updated) => {
      if (updated && !this.unloaded) this.refresh();
    });
  },

  onUnload() {
    this.unloaded = true;
  },

  refresh() {
    this.allLogs = [];
    if (!app.requireRole(['teacher', 'admin'])) {
      this.setData({ student: null, missing: false, logs: [], comment: '' });
      return;
    }
    const role = app.getRole();
    const isTeacher = role === 'teacher';
    const student = findVisibleStudent(role, this.studentId);
    if (!student) {
      this.setData({
        student: null,
        missing: true,
        logs: [],
        className: '',
        score: '',
        grade: '',
        tone: '',
        comment: '',
        isTeacher,
        showCommentBlock: false,
      });
      return;
    }

    const cls = store.getClass(student.classId);
    const grade = gradeOf(student.score);
    const comment = student.semesterComment || '';
    this.allLogs = store.getLogsForStudent(student.id);
    const showCommentBlock = isTeacher || !!comment;

    this.setData({
      missing: false,
      student: { id: student.id, name: student.name },
      className: (cls && cls.name) || '',
      score: student.score,
      grade: grade.label,
      tone: grade.tone,
      ...timeline(this.allLogs, this.data.filter),
      comment,
      isTeacher,
      showCommentBlock,
    });
  },

  setFilter(e) {
    const filter = e.currentTarget.dataset.filter || 'all';
    if (filter !== this.data.filter) this.setData(timeline(this.allLogs, filter));
  },

  generateComment() {
    return this.applyGeneratedComment(false);
  },

  regenerateComment() {
    return this.applyGeneratedComment(true);
  },

  async applyGeneratedComment(isRegenerate) {
    if (app.getRole() !== 'teacher' || this.data.savingComment) return;
    const student = findVisibleStudent('teacher', this.studentId);
    if (!student) return;
    const allLogs = store.getLogsForStudent(student.id);
    const comment = student.semesterComment || '';
    const result = generateSemesterComment(student, allLogs, {
      excludeText: isRegenerate ? comment : '',
      variantIndex: isRegenerate ? undefined : 0,
    });
    this.setData({ savingComment: true });
    const saved = await app.writeBusiness('setSemesterComment', student.id, result.text, result.variantIndex);
    if (this.unloaded) return;
    this.setData({ savingComment: false });
    if (!saved.ok) {
      wx.showToast({ title: saved.message || '保存评语失败', icon: 'none' });
      return;
    }
    this.setData({
      comment: result.text,
      showCommentBlock: true,
    });
    wx.showToast({
      title: isRegenerate ? '已重新生成' : '已生成',
      icon: 'success',
    });
  },

  copyComment() {
    const { comment } = this.data;
    if (!comment) return;
    wx.setClipboardData({
      data: comment,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' });
      },
    });
  },
});
