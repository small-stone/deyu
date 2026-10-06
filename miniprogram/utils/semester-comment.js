/**
 * Build a demo semester comment from student score + recent logs.
 * Returns { text, variantIndex } so regenerate can pick another template.
 */
function pickReasons(logs, limit) {
  return (logs || [])
    .slice(0, limit)
    .map((item) => (item.reason || '').trim())
    .filter(Boolean);
}

function summarizeReasons(reasons, fallback) {
  if (!reasons.length) return fallback;
  if (reasons.length === 1) return reasons[0];
  if (reasons.length === 2) return `${reasons[0]}、${reasons[1]}`;
  return `${reasons[0]}、${reasons[1]}等`;
}

function generateSemesterComment(student, logs, options) {
  const opts = options || {};
  const name = (student && student.name) || '该生';
  const score = student && student.score != null ? student.score : '--';
  const list = logs || [];
  const adds = list.filter((item) => Number(item.delta) > 0);
  const deducts = list.filter((item) => Number(item.delta) < 0);
  const addHint = summarizeReasons(pickReasons(adds, 3), '日常表现积极');
  const deductHint = summarizeReasons(pickReasons(deducts, 2), '偶有需提醒之处');

  const variants = [
    `本学期${name}德育分为 ${score} 分。加分事由以${addHint}为主，${deducts.length ? `同时有「${deductHint}」等提醒，` : ''}整体积极向上，建议继续保持互助与规则意识。`,
    `${name}本学期德育分 ${score}。从记录看，亮点集中在${addHint}${deducts.length ? `；需关注的方面包括${deductHint}` : ''}。希望下阶段再巩固优点、减少反复提醒。`,
    `综合本学期加减分记录，${name}当前德育分为 ${score} 分。${adds.length ? `正向表现体现在${addHint}。` : ''}${deducts.length ? `扣分相关事由主要是${deductHint}。` : '扣分较少。'}教师评语：继续鼓励点滴进步，引导自律与责任。`,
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
