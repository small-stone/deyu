/**
 * Summarize a student's score and recorded reasons for this semester.
 * Returns { text, variantIndex } so regenerate can pick another template.
 */
function pickReasons(logs, limit) {
  return (logs || [])
    .slice(0, limit)
    .map((item) => (item.reason || '').trim())
    .filter(Boolean);
}

function summarizeReasons(reasons) {
  if (!reasons.length) return '';
  if (reasons.length === 1) return reasons[0];
  if (reasons.length === 2) return `${reasons[0]}、${reasons[1]}`;
  return `${reasons[0]}、${reasons[1]}等`;
}

function summarizeRecords(label, records) {
  if (!records.length) return `暂无${label}记录`;
  const reasons = summarizeReasons(pickReasons(records, 3));
  const count = `${label}记录 ${records.length} 条`;
  return reasons ? `${count}，事由包括${reasons}` : count;
}

function generateSemesterComment(student, logs, options) {
  const opts = options || {};
  const name = (student && student.name) || '该生';
  const score = student && student.score != null ? student.score : '--';
  const list = logs || [];
  const adds = list.filter((item) => Number(item.delta) > 0);
  const deducts = list.filter((item) => Number(item.delta) < 0);
  const addSummary = summarizeRecords('加分', adds);
  const deductSummary = summarizeRecords('减分', deducts);

  const variants = [
    `本学期${name}德育分为 ${score} 分。${addSummary}。${deductSummary}。`,
    `${name}目前德育分为 ${score} 分，本学期${deductSummary}。${addSummary}。`,
    `${name}本学期当前 ${score} 分，共 ${list.length} 条变动记录。${addSummary}。${deductSummary}。`,
  ];

  let variantIndex = typeof opts.variantIndex === 'number' ? opts.variantIndex : 0;
  if (opts.excludeText) {
    const current = variants.indexOf(opts.excludeText);
    if (current >= 0) {
      variantIndex = (current + 1) % variants.length;
    } else {
      variantIndex = (variantIndex + 1) % variants.length;
    }
  } else if (typeof opts.variantIndex !== 'number') {
    variantIndex = Math.floor(Math.random() * variants.length);
  }
  variantIndex = ((variantIndex % variants.length) + variants.length) % variants.length;

  return {
    text: variants[variantIndex],
    variantIndex,
  };
}

module.exports = {
  generateSemesterComment,
};
