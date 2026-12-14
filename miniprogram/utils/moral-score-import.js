const { localDate, normalizeDigits } = require('./format');

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_HEADERS = ['月份', '日期', '记录日期', '时间'];
const REASON_HEADERS = ['考核项目', '事由', '加减分事由'];
const DELTA_HEADERS = ['加减分', '分值'];
const TOTAL_HEADERS = ['总分', '累计分', '积分总分', '当前分数'];
const RULE_SHEETS = ['考核办法', '考核项目', '加减分细则'];
const DAILY_SHEETS = ['违纪日记录', '违纪记录', '日记录'];

function isDailyRecordSheet(name) {
  return DAILY_SHEETS.includes(name.replace(/\s/g, ''));
}

function cellText(cell) {
  return cell && cell.v != null ? String(cell.v).trim() : '';
}

function headerText(cell) {
  return cellText(cell).replace(/\s/g, '');
}

function findHeaderRow(sheet) {
  for (let row = 1; row <= 16; row += 1) {
    if (DATE_HEADERS.includes(headerText(sheet[`A${row}`]))
      && REASON_HEADERS.includes(headerText(sheet[`B${row}`]))
      && DELTA_HEADERS.includes(headerText(sheet[`G${row}`]))
      && TOTAL_HEADERS.includes(headerText(sheet[`H${row}`]))) return row;
  }
  return 0;
}

function getMetadata(sheet, headerRow, sheetName) {
  const labels = { 姓名: 'name', 学生姓名: 'name', 班级: 'className' };
  const fields = {};
  const inline = /(学生姓名|姓名|班级)\s*[:：]\s*([^。；\n]*?)(?=(?:学生姓名|学生学号|姓名|学号|班级|年级)\s*[:：]|[。；\n]|$)/g;
  const metadataLabel = /^(?:学生姓名|学生学号|姓名|学号|班级|年级)\s*(?:[:：]|$)/;

  for (let row = 1; row < headerRow; row += 1) {
    const cells = 'ABCDEFGHIJ'.split('').map((column) => sheet[`${column}${row}`]);
    cells.forEach((cell, index) => {
      const text = cellText(cell);
      let match = inline.exec(text);
      while (match) {
        const value = match[2].trim();
        if (value) fields[labels[match[1]]] = value;
        match = inline.exec(text);
      }
      const label = text.replace(/[\s:：]/g, '');
      const next = cells[index + 1];
      if (Object.prototype.hasOwnProperty.call(labels, label) && cellText(next)) {
        const value = String(next.w || next.v).trim();
        if (!metadataLabel.test(value)) fields[labels[label]] = value;
      }
    });
  }

  const classCode = normalizeDigits(fields.className || '').match(/^(\d+)\s*班?$/);
  return {
    name: fields.name || sheetName.trim(),
    className: classCode ? classCode[1] : '',
  };
}

function classFromFilename(filename) {
  const name = normalizeDigits(String(filename || '')).replace(/\.xlsx$/i, '');
  const labeledClass = name.match(/(\d{1,8})\s*班/);
  if (labeledClass) return labeledClass[1];
  const match = name.match(/[（(]\s*(\d{2,6})\s*[）)]\s*$/);
  return match && (Number(match[1]) < 1900 || Number(match[1]) > 2100) ? match[1] : '';
}

function isSummaryRow(sheet, row) {
  return ['A', 'B'].some((column) => /德育积分总分|积分汇总|^(合计|总计|汇总|小计|总分)(?:[:：]|$)/
    .test(headerText(sheet[`${column}${row}`])));
}

function readDelta(cell) {
  const normalized = normalizeDigits(cellText(cell))
    .replace(/[＋]/g, '+')
    .replace(/[－−]/g, '-')
    .replace(/．/g, '.');
  const parts = normalized.match(/^[+-]?(?:\d+(?:\.(\d+))?|\.(\d+))\s*分?$/);
  if (!parts || /[1-9]/.test((parts[1] || parts[2] || '').slice(2))) return null;
  const delta = Number(normalized.replace(/\s*分$/, ''));
  if (!delta || !Number.isSafeInteger(Math.round(delta * 100))) return null;
  return delta;
}

function textDate(year, month, day) {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return { dateAt: date.getTime(), dateText: localDate(date) };
}

function readDateWithoutYear(text, year, original) {
  const parts = text.match(/^(\d{1,2})\s*(?:[-/.]|月)\s*(\d{1,2})\s*日?$/)
    || text.match(/^(\d{1,2})\s*月?$/);
  if (!parts) return null;

  const month = Number(parts[1]);
  const day = Number(parts[2] || 1);
  // A leap year validates the source month/day independently of the year of import.
  const reference = textDate(2000, month, day);
  if (!reference) return null;
  const date = textDate(year, month, day) || { dateAt: null, dateText: original };
  return Object.assign(date, { sourceDate: ['month-day', reference.dateText.slice(5)] });
}

function readDate(cell, use1904, currentYear) {
  if (!cell || cell.v == null) return { dateAt: null, dateText: '' };
  const original = String(cell.w || cell.v).trim();
  if (cell.v instanceof Date) {
    const date = cell.v;
    return textDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
      || { dateAt: null, dateText: original };
  }

  const raw = cellText(cell);
  const dateParts = raw.match(/^(\d{4})\s*(?:[-/.]|年)\s*(\d{1,2})\s*(?:[-/.]|月)\s*(\d{1,2})\s*日?$/);
  if (dateParts) {
    const [, year, month, day] = dateParts;
    return textDate(Number(year), Number(month), Number(day)) || { dateAt: null, dateText: original };
  }

  // This form stores some full dates as Excel serials even in General cells.
  if (typeof cell.v === 'number' && cell.v >= 35000 && cell.v < 75000) {
    const epoch = use1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    const date = new Date(epoch + Math.floor(cell.v) * DAY_MS);
    return textDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
      || { dateAt: null, dateText: original };
  }

  // Use decimal formatting to preserve dates such as 9.30 without mistaking
  // a short number formatted as an Excel serial for a month and day.
  const hasFormattedDecimal = typeof cell.v === 'number' && !Number.isInteger(cell.v)
    && /^\d{1,2}\.\d{1,2}$/.test(original) && Number(original) === cell.v;
  const partial = hasFormattedDecimal ? original : raw;
  return readDateWithoutYear(partial, currentYear, original) || { dateAt: null, dateText: original };
}

function readRecords(sheet, sheetName, headerRow, use1904, currentYear, warnings) {
  const occurrences = new Map();
  function nextKey(sourceDate, reason, delta) {
    const signature = JSON.stringify([sourceDate, reason, delta]);
    const occurrence = (occurrences.get(signature) || 0) + 1;
    occurrences.set(signature, occurrence);
    return `${signature}#${occurrence}`;
  }

  const records = [];
  const rows = [...new Set(Object.keys(sheet)
    .filter((key) => /^[BG][1-9]\d*$/.test(key))
    .map((key) => Number(key.slice(1))))]
    .filter((row) => row > headerRow)
    .sort((a, b) => a - b);

  rows.forEach((row) => {
    const cell = sheet[`G${row}`];
    const reason = cellText(sheet[`B${row}`]);
    const hasAmount = Boolean(cellText(cell) || (cell && cell.f));
    if ((!hasAmount && !reason) || isSummaryRow(sheet, row)) return;
    const delta = readDelta(cell);
    if (delta === null || !reason) {
      const problem = reason ? '缺少有效分值（最多两位小数）' : '缺少考核事由';
      warnings.push({ sheetName, row, message: `「${sheetName}」第 ${row} 行${problem}，未纳入导入。` });
      return;
    }
    const { dateAt, dateText, sourceDate = dateText } = readDate(sheet[`A${row}`], use1904, currentYear);
    records.push({ delta, reason, dateText, dateAt, sourceDate });
  });

  // Leading blanks use the first known date. Later blanks use the preceding known date.
  let nearbyDate = records.find((record) => record.dateAt !== null);
  return records.map((record) => {
    const { delta, reason, sourceDate, dateAt, dateText } = record;
    if (record.dateAt !== null) {
      nearbyDate = record;
    } else if (!record.dateText && nearbyDate) {
      return {
        delta, reason, dateAt: nearbyDate.dateAt, dateText: nearbyDate.dateText,
        sourceKey: nextKey(['inherited', nearbyDate.sourceDate], reason, delta),
        inherited: true,
      };
    }
    return { delta, reason, dateAt, dateText, sourceKey: nextKey(sourceDate, reason, delta) };
  });
}

function parseMoralScoreWorkbook(workbook, filename) {
  const students = [];
  const warnings = [];
  const sourceSheets = { rules: 0 };
  const classes = new Set();
  const options = (workbook.Workbook && workbook.Workbook.WBProps) || {};
  const currentYear = new Date().getFullYear();

  (workbook.SheetNames || []).forEach((sheetName) => {
    if (isDailyRecordSheet(sheetName)) return;
    const sheet = (workbook.Sheets || {})[sheetName];
    if (!sheet) return;
    const normalized = sheetName.replace(/\s/g, '');
    if (RULE_SHEETS.includes(normalized)) {
      sourceSheets.rules += 1;
      return;
    }
    const headerRow = findHeaderRow(sheet);
    if (!headerRow) {
      warnings.push({ sheetName, message: `未识别「${sheetName}」的个人考核表格式，未纳入导入。` });
      return;
    }
    const { name, className } = getMetadata(sheet, headerRow, sheetName);
    if (className) classes.add(className);
    const records = readRecords(sheet, sheetName, headerRow, options.date1904, currentYear, warnings);
    students.push({ name, records });
  });

  if (!students.length) throw new Error('没有找到个人考核表。请确认表头包含月份、考核项目、加减分和总分。');
  if (classes.size > 1) throw new Error('文件中有多个班级，请按班级拆分后导入。');

  const detectedClass = classes.values().next().value;
  const namedClass = classFromFilename(filename);
  if (detectedClass && namedClass && detectedClass !== namedClass) {
    throw new Error('文件名与表内的班级编号不一致，请核对后导入。');
  }
  return { className: detectedClass || namedClass, students, sourceSheets, warnings };
}

module.exports = { isDailyRecordSheet, parseMoralScoreWorkbook };
