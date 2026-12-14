function isLowScore(score) {
  return Number(score) < 40;
}

function personalBarWidth(score) {
  const value = Number(score);
  if (!Number.isFinite(value) || value <= 0) return 8;
  return Math.min(100, Math.max(8, Math.round(value)));
}

function classScoreCards(cls) {
  return [
    { k: '最高分', v: cls.high ?? '—', s: cls.highName, tone: 'hi', studentId: cls.highStudentId },
    { k: '最低分', v: cls.low ?? '—', s: cls.lowName, tone: 'lo', studentId: cls.lowStudentId },
  ];
}

// Semester grade. Boundaries belong to the higher band. Do not round first.
function gradeOf(score) {
  const value = Number(score);
  if (!Number.isFinite(value)) {
    return { key: 'fail', label: '不及格', tone: 'coral' };
  }
  if (value < 0) return { key: 'poor', label: '极差', tone: 'rose' };
  if (value < 60) return { key: 'fail', label: '不及格', tone: 'coral' };
  if (value < 75) return { key: 'pass', label: '及格', tone: 'sky' };
  if (value < 90) return { key: 'good', label: '良好', tone: 'brand' };
  return { key: 'excellent', label: '优秀', tone: 'violet' };
}

module.exports = {
  isLowScore,
  personalBarWidth,
  classScoreCards,
  gradeOf,
};
