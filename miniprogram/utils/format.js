function pad(value) {
  return String(value).padStart(2, '0');
}

// 记分和导入都按本地日历日期统计，不能用 UTC 日期截取。
function localDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localDateTime(date) {
  return `${localDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeDigits(text) {
  return text.replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10));
}

module.exports = { localDate, localDateTime, normalizeDigits };
