import { flickPad } from './flick.js';
import { BOARD, COIN, STRIKER, BASE, BASE_X, POCKETS } from '../games/carrom.js';

// Carrom: the board from your baseline. Tap the baseline to slide the striker, then pull back from it to shoot.
let sx = BOARD / 2;
export default flickPad({
  w: BOARD, h: BOARD, maxLen: 1.4, pull: BOARD * 0.4, hintKey: 'cr.hint', moHint: 'cr.moHint',
  origin: () => ({ x: sx, z: BASE }),
  pick(st, [x, z]) { if (z < BASE + 0.16) { sx = Math.max(BASE_X[0], Math.min(BASE_X[1], x)); return true; } },
  draw(g, P, sc, st) {
    const [x0, y0] = P(0, BOARD), [x1, y1] = P(BOARD, 0);
    g.fillStyle = '#5a3318'; g.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
    g.fillStyle = '#f0d9a6'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = '#7a3b1b'; g.lineWidth = 2; g.strokeRect(...P(BASE_X[0], BASE + 0.05), (BASE_X[1] - BASE_X[0]) * sc, 0.1 * sc);
    g.beginPath(); g.arc(...P(BOARD / 2, BOARD / 2), 0.3 * sc, 0, 7); g.stroke();
    g.fillStyle = '#1b1b1b'; for (const H of POCKETS) { g.beginPath(); g.arc(...P(H.x, H.z), H.r * sc, 0, 7); g.fill(); }
    if (!st) return;
    for (const c of st.coins) { g.fillStyle = c.kind === 'q' ? '#d11' : c.kind === 'w' ? '#fff8e8' : '#2a2a2a'; g.beginPath(); g.arc(...P(c.x, c.z), COIN * sc, 0, 7); g.fill(); g.strokeStyle = '#0006'; g.lineWidth = 1; g.stroke(); }
    if (st.myTurn) { g.fillStyle = '#4aa3ff'; g.beginPath(); g.arc(...P(sx, BASE), STRIKER * sc, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  },
  info: (st, t) => `<div class="score">${st.side === 'w' ? '⚪' : '⚫'} ${t('cr.' + st.side)} · ⚪ ${st.points.w} – ${st.points.b} ⚫</div>`,
  send: (ctx, a, p) => ctx.send({ t: 'act', a: 'strike', x: +sx.toFixed(3), angle: +Math.max(-1.45, Math.min(1.45, a)).toFixed(4), power: +p.toFixed(3) }),
});
