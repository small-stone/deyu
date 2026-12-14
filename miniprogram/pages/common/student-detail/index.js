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

Page({
  data: {
    student: null,
    className: '',
    score: '',
    grade: '',
    tone: '',
    allLogs: [],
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
    if (!app.requireRole(['teacher', 'admin'])) {
      this.setData({ student: null, missing: false });
      return;
    }
    const role = app.getRole();
    const isTeacher = role === 'teacher';
    const student = findVisibleStudent(role, this.studentId);
    if (!student) {
      this.setData({
        student: null,
        missing: true,
        allLogs: [],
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
    const comment = store.getSemesterComment(student.id) || '';
    const allLogs = store.getLogsForStudent(student.id);
    const showCommentBlock = isTeacher || !!comment;

    this.setData({
      missing: false,
      student: { id: student.id, name: student.name },
      className: (cls && cls.name) || '',
      score: student.score,
      grade: grade.label,
      tone: grade.tone,
      allLogs,
      comment,
      isTeacher,
      showCommentBlock,
    });
    this.applyFilter(this.data.filter, allLogs);
  },

  setFilter(e) {
    const filter = e.currentTarget.dataset.filter || 'all';
    this.applyFilter(filter, this.data.allLogs);
  },

  applyFilter(filter, allLogs) {
    const source = allLogs || [];
    let logs = source;
    let filterLabel = '';
    if (filter === 'add') {
      logs = source.filter((item) => Number(item.delta) > 0);
      filterLabel = '加分';
    } else if (filter === 'deduct') {
      logs = source.filter((item) => Number(item.delta) < 0);
      filterLabel = '减分';
    }
    this.setData({ filter, logs, filterLabel });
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
    const comment = store.getSemesterComment(student.id) || '';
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
