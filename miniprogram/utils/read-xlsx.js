const XLSX = require('../vendor/sheetjs/xlsx.mini.min');

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 64 * 1024 * 1024;
const ZIP_END = 0x06054b50;
const ZIP_ENTRY = 0x02014b50;
const ZIP_END_BYTES = 22;
const ZIP_ENTRY_BYTES = 46;

function invalidWorkbook() {
  return new Error('无法读取 Excel，请确认文件为有效的 .xlsx 工作簿');
}

// Excel workbooks are ZIP archives. Limit their expanded size before loading worksheets.
function checkArchive(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const last = bytes.byteLength - ZIP_END_BYTES;
  let end = last;
  for (; end >= Math.max(0, last - 0xffff); end -= 1) {
    if (view.getUint32(end, true) === ZIP_END && end + ZIP_END_BYTES + view.getUint16(end + 20, true) === bytes.byteLength) {
      break;
    }
  }
  if (end < Math.max(0, last - 0xffff)) throw invalidWorkbook();

  const entryCount = view.getUint16(end + 10, true);
  const directorySize = view.getUint32(end + 12, true);
  let offset = view.getUint32(end + 16, true);
  if (!entryCount || offset + directorySize !== end) throw invalidWorkbook();

  let expandedSize = 0;
  for (let entry = 0; entry < entryCount; entry += 1) {
    if (offset + ZIP_ENTRY_BYTES > end || view.getUint32(offset, true) !== ZIP_ENTRY) {
      throw invalidWorkbook();
    }
    expandedSize += view.getUint32(offset + 24, true);
    if (expandedSize > MAX_EXPANDED_BYTES) throw new Error('Excel 解压后超过 64 MB，请拆分文件后重试');
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    offset += ZIP_ENTRY_BYTES + nameLength + extraLength + commentLength;
  }
  if (offset !== end) throw invalidWorkbook();
}

function readXlsx(buffer, skipSheet) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength > MAX_FILE_BYTES) throw new Error('请选择不超过 8 MB 的 Excel 文件');
  checkArchive(bytes);

  let workbook;
  try {
    const options = { type: 'array', cellDates: false, cellNF: true, cellFormula: false, cellHTML: false };
    if (skipSheet) {
      const { SheetNames } = XLSX.read(bytes, { type: 'array', bookSheets: true });
      options.sheets = SheetNames.filter((name) => !skipSheet(name));
    }
    workbook = XLSX.read(bytes, options);
  } catch (_) {
    throw invalidWorkbook();
  }
  if (!workbook.SheetNames.length) throw invalidWorkbook();
  return workbook;
}

module.exports = { readXlsx, MAX_FILE_BYTES };
