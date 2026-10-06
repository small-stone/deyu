const { gradeOf } = require('../../utils/score-bar');

const SIZE = 108;
const RADIUS = 46;
const LINE = 8;

Component({
  options: {
    styleIsolation: 'shared',
    addGlobalClass: true,
  },
  properties: {
    score: { type: Number, value: 60 },
  },
  data: {
    grade: '及格',
    displayScore: 60,
  },
  observers: {
    score(value) {
      this.applyScore(value);
    },
  },
  lifetimes: {
    ready() {
      this.applyScore(this.properties.score);
    },
  },
  methods: {
    applyScore(value) {
      const score = Number(value);
      const safe = Number.isFinite(score) ? score : 60;
      this.setData({
        displayScore: safe,
        grade: gradeOf(safe).label,
      });
      this.drawRing(safe);
    },

    drawRing(score) {
      const query = this.createSelectorQuery();
      query
        .select('#scoreRing')
        .fields({ node: true, size: true })
        .exec((res) => {
          const entry = res && res[0];
          if (!entry || !entry.node) return;
          const canvas = entry.node;
          const width = entry.width || SIZE;
          const height = entry.height || SIZE;
          const dpr = wx.getSystemInfoSync().pixelRatio || 2;
          canvas.width = width * dpr;
          canvas.height = height * dpr;
          const ctx = canvas.getContext('2d');
          ctx.scale(dpr, dpr);

          const cx = width / 2;
          const cy = height / 2;
          const scale = width / SIZE;
          const radius = RADIUS * scale;
          const line = LINE * scale;

          ctx.clearRect(0, 0, width, height);

          // Track
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.lineWidth = line;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Progress arc (0–100 scale; negative = empty)
          const pct = Math.max(0, Math.min(100, score)) / 100;
          if (pct <= 0) return;
          const start = -Math.PI / 2;
          const end = start + pct * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, start, end);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = line;
          ctx.lineCap = 'round';
          ctx.stroke();
        });
    },
  },
});
