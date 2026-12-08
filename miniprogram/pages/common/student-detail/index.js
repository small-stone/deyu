const app = getApp();
const store = require('../../../data/demo-store');
const { gradeOf } = require('../../../utils/score-bar');
const { generateSemesterComment } = require('../../../utils/semester-comment');

function findVisibleStudent(role, id) {
  if (role === 'parent') {
    const children = store.getParentChildren();
    if (id) return children.find((child) => child.id === id) || null;
    const selected = store.getSelectedChild();
    return (selected && children.find((child) => child.id === selected.id)) || children[0] || null;
  }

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
    if (!app.requireRole(['parent', 'teacher', 'admin'])) {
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
    if (app.getRole() !== 'teacher') return;
    const student = findVisibleStudent('teacher', this.studentId);
    if (!student) return;
    const { allLogs, comment } = this.data;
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
