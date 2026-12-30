import { flickPad } from './flick.js';
import { TABLE, R, POCKETS, groupOf } from '../games/pool.js';

const COL = ['#ffffff', '#f7c600', '#1d4ed8', '#e11d2a', '#6b21a8', '#f97316', '#15803d', '#7f1d1d', '#111111'];

// Pool: the table from above, the far end at the top; pull back from the white ball to shoot.
export default flickPad({
  w: TABLE.w, h: TABLE.h, maxLen: 1.3, pull: 1.1, hintKey: 'pl.hint', moHint: 'pl.moHint',
  origin: st => st.balls[0],
  draw(g, P, sc, st) {
    const [x0, y0] = P(0, TABLE.h), [x1, y1] = P(TABLE.w, 0);
    g.fillStyle = '#5a2d12'; g.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
    g.fillStyle = '#0f7a4a'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = '#050505'; for (const p of POCKETS) { g.beginPath(); g.arc(...P(p.x, p.z), p.r * sc, 0, 7); g.fill(); }
    if (!st) return;
    for (const b of st.balls) {
      if (b.in) continue;
      const [x, y] = P(b.x, b.z), r = R * sc * 1.25, c = COL[b.n > 8 ? b.n - 8 : b.n];
      g.fillStyle = b.n > 8 ? '#fbfaf2' : c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (b.n > 8) { g.fillStyle = c; g.fillRect(x - r, y - r * 0.45, r * 2, r * 0.9); }
      const mine = st.group && (st.cleared ? b.n === 8 : groupOf(b.n) === st.group);
      if (b.n === 0 || mine) { g.strokeStyle = b.n === 0 ? '#ffe14d' : '#fff'; g.lineWidth = b.n === 0 ? 4 : 2; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.stroke(); }
    }
  },
  info: (st, t) => `<div class="score">🎱 ${st.group ? t('pl.' + (st.cleared ? 'eight' : st.group)) : t('pl.open')}</div>`,
  send: (ctx, a, p) => ctx.send({ t: 'act', a: 'shoot', angle: +a.toFixed(4), power: +p.toFixed(3) }),
});
