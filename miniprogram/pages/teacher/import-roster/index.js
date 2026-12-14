const app = getApp();
const store = require('../../../data/store');
const { readXlsx, MAX_FILE_BYTES } = require('../../../utils/read-xlsx');
const { isDailyRecordSheet, parseMoralScoreWorkbook } = require('../../../utils/moral-score-import');

Page({
  data: {
    authorized: false,
    className: '',
    fileName: '',
    reading: false,
    importing: false,
    error: '',
    preview: null,
    expandedIndex: -1,
    expandedRecords: [],
  },

  onLoad() {
    if (!app.requireRole('teacher')) return;
    const activeClass = store.getCurrentTeacherClass();
    if (!activeClass) {
      app.openRoot('/pages/teacher/setup-class/index');
      return;
    }
    this.activeClassId = activeClass.id;
    this.setData({ authorized: true, className: activeClass.name });
  },

  onUnload() {
    this.unloaded = true;
    this.workbookData = null;
  },

  checkClass() {
    if (!this.data.authorized || !app.requireRole('teacher')) return false;
    const activeClass = store.getCurrentTeacherClass();
    if (activeClass && activeClass.id === this.activeClassId) return true;

    this.workbookData = null;
    this.setData({ preview: null, error: '当前班级已变更，请返回花名册重新导入' });
    return false;
  },

  chooseFile() {
    if (this.data.reading || this.data.importing || !this.checkClass()) return;
    if (typeof wx.chooseMessageFile !== 'function' || typeof wx.getFileSystemManager !== 'function') {
      this.setData({ error: '当前微信版本无法读取 Excel，请更新微信后重试' });
      return;
    }

    this.setData({ reading: true, error: '' });
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['xlsx'],
      success: ({ tempFiles }) => {
        if (this.unloaded) return;
        this.readFile((tempFiles || [])[0]);
      },
      fail: ({ errMsg }) => {
        if (this.unloaded) return;
        this.setData({ reading: false, error: /cancel/i.test(errMsg) ? '' : '无法选择文件，请重试' });
      },
    });
  },

  readFile(file) {
    this.workbookData = null;
    this.setData({ fileName: '', preview: null, expandedIndex: -1, expandedRecords: [] });
    if (!file || typeof file.name !== 'string' || !/\.xlsx$/i.test(file.name)) {
      this.setData({ reading: false, error: '请选择 .xlsx 格式的 Excel 文件' });
      return;
    }
    this.setData({ fileName: file.name });
    if (file.size > MAX_FILE_BYTES) {
      this.setData({ reading: false, error: '请选择不超过 8 MB 的 Excel 文件' });
      return;
    }

    wx.getFileSystemManager().readFile({
      filePath: file.path,
      success: ({ data }) => {
        if (this.unloaded) return;
        this.previewFile(data, file.name);
      },
      fail: () => {
        if (this.unloaded) return;
        this.setData({ reading: false, error: '无法读取文件，请重新选择' });
      },
    });
  },

  previewFile(buffer, fileName) {
    let workbook;
    try {
      workbook = readXlsx(buffer, isDailyRecordSheet);
    } catch (error) {
      this.setData({ reading: false, error: error.message });
      return;
    }

    try {
      if (!this.checkClass()) return;
      const parsed = parseMoralScoreWorkbook(workbook, fileName);
      const result = store.previewClassImport(parsed);
      if (!result.ok) {
        this.setData({ error: result.message });
        return;
      }

      const { counts, students, hasChanges } = result;
      this.workbookData = parsed;
      this.setData({
        preview: {
          classId: result.classId,
          students: students.map((student, index) => Object.assign({ index }, student)),
          counts,
          sourceSheets: parsed.sourceSheets,
          warnings: parsed.warnings.map((warning, index) => Object.assign({ index }, warning)),
          hasChanges,
        },
      });
    } catch (error) {
      this.setData({ error: (error && error.message) || '无法识别这份 Excel 的学生考核表' });
    } finally {
      this.setData({ reading: false });
    }
  },

  toggleRecords(event) {
    if (!this.workbookData) return;
    const { index } = event.currentTarget.dataset;
    const student = this.workbookData.students[index];
    if (!student || this.data.expandedIndex === index) {
      this.setData({ expandedIndex: -1, expandedRecords: [] });
      return;
    }
    this.setData({
      expandedIndex: index,
      expandedRecords: student.records.map(({ reason, dateText, dateAt, delta }, key) => ({
        key, reason, dateText: dateAt == null ? '' : dateText, delta,
      })),
    });
  },

  async confirmImport() {
    const { preview, reading, importing } = this.data;
    if (!preview || !preview.hasChanges || !this.workbookData || reading || importing || !this.checkClass()) return;

    this.setData({ importing: true, error: '' });
    const result = await app.writeBusiness('applyClassImport', this.workbookData, preview.classId);
    if (this.unloaded) return;
    if (!result.ok) {
      this.setData({ importing: false, error: result.message });
      return;
    }

    this.workbookData = null;
    wx.showToast({ title: '导入成功', icon: 'success' });
    wx.navigateBack({ fail: () => app.openRoot('/pages/teacher/main/index?tab=students') });
  },
});
