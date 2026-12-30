import { flickPad } from './flick.js';
import { FIELD, R, GUA } from '../games/marbles.js';

// Marbles: the dirt patch from above with the gua; pull back from your marble to flick it.
export default flickPad({
  w: FIELD.w, h: FIELD.h, maxLen: 2.4, hintKey: 'mb.hint', moHint: 'mb.moHint',
  origin: st => st.marbles[st.me],
  draw(g, P, sc, st) {
    const [x0, y0] = P(0, FIELD.h), [x1, y1] = P(FIELD.w, 0);
    g.fillStyle = '#a7784c'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(...P(0, 0.45)); g.lineTo(...P(FIELD.w, 0.45)); g.stroke();
    g.fillStyle = '#3b2412'; g.beginPath(); g.arc(...P(GUA.x, GUA.z), GUA.r * sc, 0, 7); g.fill();
    if (!st) return;
    st.marbles.forEach((m, i) => {
      g.fillStyle = st.colors[i]; g.beginPath(); g.arc(...P(m.x, m.z), R * sc * 1.4, 0, 7); g.fill();
      if (i === st.me) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    });
  },
  info: (st, t) => `<div class="score">⭐ <b>${st.score}</b> / ${st.win}</div>`,
  send: (ctx, a, p) => ctx.send({ t: 'act', a: 'flick', angle: +a.toFixed(4), power: +p.toFixed(3) }),
});
