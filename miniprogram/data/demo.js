// 距今天数、分值、事由、参与学生。每次体验都从同一份记分记录重新计算。
const events = [
  [0, 2, '协助布置班级读书角', '林知夏 周予安 陈乐'],
  [0, -1, '卫生不合格', '王思远'],
  [1, 1, '文明宿舍', '林知夏 张梓谦 魏时安 郭宁 贺小满'],
  [2, -2, '集体活动缺席', '孙航 王思远 唐宇'],
  [3, 3, '参加校园开放日志愿服务', '林知夏 沈明轩 许晨曦 苏晴 方晓雨 徐一诺'],
  [4, -1, '迟到早退', '周予安 唐宇 王思远 魏时安'],
  [5, 2, '帮助同学补习功课', '周予安 张梓谦 沈明轩 陆星遥 陈乐 苏晴 魏时安 方晓雨'],
  [6, 0.5, '主动整理体育器材', '林知夏 许晨曦 贺小满 孙航 唐宇'],
  [8, 5, '校运会接力赛获奖', '周予安 沈明轩 徐一诺 许晨曦'],
  [9, -2, '跑操课间操缺勤', '王思远 孙航 张梓谦 方晓雨'],
  [10, 3, '参与班级黑板报设计', '林知夏 陈乐 郭宁 陆星遥 魏时安'],
  [12, 2, '月内跑操全勤', '林知夏 沈明轩 许晨曦 周予安 苏晴 徐一诺'],
  [13, -1, '卫生不合格', '林知夏 陈乐 贺小满 王思远 孙航'],
  [15, 5, '校读书节征文获奖', '林知夏 许晨曦 沈明轩 魏时安'],
  [17, 2, '协助筹备主题班会', '周予安 张梓谦 郭宁 苏晴 王思远 唐宇'],
  [18, -1, '迟到早退', '许晨曦 徐一诺 陆星遥 苏晴 孙航'],
  [20, 3, '参加社区志愿服务', '林知夏 许晨曦 沈明轩 周予安 陆星遥 方晓雨 魏时安'],
  [22, -2, '乱扔垃圾', '沈明轩 郭宁 王思远 唐宇'],
  [24, 4, '组织班级图书义卖', '林知夏 许晨曦 周予安 陈乐 魏时安'],
  [26, 2, '主动承担值日工作', '林知夏 许晨曦 沈明轩 徐一诺 张梓谦 贺小满 孙航'],
  [28, 5, '校科技节小组作品获奖', '林知夏 许晨曦 陆星遥'],
  [30, 3, '担任新生校园向导', '林知夏 沈明轩 许晨曦 周予安 徐一诺 苏晴'],
];

function dateLabel(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createDemoBusiness() {
  const cls = { id: 'demo-class', name: '体验班', teacherName: '体验老师', revision: 0 };
  const now = new Date();
  const roster = new Map();
  const logs = [];
  for (const [daysAgo, delta, reason, names] of events) {
    const date = new Date(now);
    date.setDate(now.getDate() - daysAgo);
    if (daysAgo) date.setHours(16, 30, 0, 0);
    const createdAt = dateLabel(date);
    for (const name of names.split(' ')) {
      if (!roster.has(name)) {
        roster.set(name, { id: `demo-s-${roster.size + 1}`, classId: cls.id, name, score: 60 });
      }
      const student = roster.get(name);
      student.score += delta;
      logs.push({
        id: `demo-l-${logs.length + 1}`, classId: cls.id, studentId: student.id,
        delta, reason, operatorName: cls.teacherName, createdAt, when: createdAt, recordedAt: date.getTime(),
      });
    }
  }
  return { currentClassId: cls.id, classes: [cls], students: Array.from(roster.values()), logs };
}

module.exports = { createDemoBusiness };
