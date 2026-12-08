const store = require('../../../data/demo-store');
const { gradeOf } = require('../../../utils/score-bar');
const { generateSemesterComment } = require('../../../utils/semester-comment');

Page({
  data: {
    student: null,
    className: '',
    studentNo: '',
    score: '',
    grade: '',
    tone: '',
    allLogs: [],
    logs: [],
    missing: false,
    comment: '',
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
  },

  refresh() {
    const app = getApp();
    const role = app.getRole ? app.getRole() : null;
    const isTeacher = role === 'teacher';

    // Parent may open without id — use selected bound child
    if (!this.studentId && role === 'parent') {
      const selected = store.getSelectedChild();
      if (selected) this.studentId = selected.id;
    }

    const student = this.studentId ? store.getStudent(this.studentId) : null;
    if (!student) {
      this.setData({
        student: null,
        missing: true,
        allLogs: [],
        logs: [],
        className: '',
        studentNo: '',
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
    // Teacher always sees comment block; parent/admin only when comment exists
    const showCommentBlock = isTeacher || !!comment;

    this.setData({
      missing: false,
      student,
      className: (cls && cls.name) || '',
      studentNo: student.studentNo,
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
    this.applyGeneratedComment(false);
  },

  regenerateComment() {
    this.applyGeneratedComment(true);
  },

  applyGeneratedComment(isRegenerate) {
    const { student, allLogs, comment } = this.data;
    if (!student) return;
    const result = generateSemesterComment(student, allLogs, {
      excludeText: isRegenerate ? comment : '',
      variantIndex: isRegenerate ? undefined : 0,
    });
    store.setSemesterComment(student.id, result.text, result.variantIndex);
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
