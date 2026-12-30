import { hint } from './common.js';
import { holdSwing, dual, motion } from './motion.js';
import { HOLES } from '../games/frog.js';

// Frog toss: the table from above with every hole and its points, and where your coins landed.
// Touch: drag down from the bottom like a slingshot; sideways aims, the length is the strength; let go to toss.
// Motion: hold the button, swing your arm underarm like a real toss and let go; lean the phone to aim.
function draw(cv, st, aim) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'), s = Math.min(cv.width, cv.height * 0.8) * 0.8, ox = cv.width / 2, oy = cv.height * 0.08;
  const P = (x, z) => [ox + x * s, oy + (1 - z) * s];
  g.fillStyle = '#7a4a22'; g.fillRect(ox - s / 2, oy, s, s);
  g.font = `bold ${14 * dpr}px system-ui`; g.textAlign = 'center';
  for (const H of HOLES) {
    g.fillStyle = H.frog ? '#2f9e44' : '#20130a'; g.beginPath(); g.arc(...P(H.x, H.z), H.r * s, 0, 7); g.fill();
    g.fillStyle = '#ffd34d'; const [x, y] = P(H.x, H.z); g.fillText(H.v, x, y + H.r * s + 14 * dpr);
  }
  for (const c of st?.coins || []) { g.fillStyle = c.v ? '#ffd34d' : '#bbb'; g.beginPath(); g.arc(...P(c.x, c.z), 0.025 * s, 0, 7); g.fill(); }
  if (aim) {
    const x = Math.max(-0.6, Math.min(0.6, aim.a)) * 1.25, z = -0.15 + aim.p * 1.35;
    g.strokeStyle = '#fff'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(...P(x, z), 0.06 * s, 0, 7); g.stroke();
  }
}
const info = (area, st, t) => { area.querySelector('.frinfo').innerHTML = `<div class="score">⭐ <b>${st.score}</b> · 🪙 ${st.left}</div>`; };

const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="frinfo"></div><canvas class="frcv"></canvas><div class="frhint"></div>';
    const cv = area.querySelector('canvas');
    cv.addEventListener('pointerdown', e => { if (!this.st?.myTurn) return; cv.setPointerCapture?.(e.pointerId); this.drag = [e.clientX, e.clientY]; });
    cv.addEventListener('pointermove', e => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag[0], dy = e.clientY - this.drag[1];
      this.aim = dy < 8 ? null : { a: Math.max(-0.6, Math.min(0.6, -dx / 250)), p: Math.min(1, dy / (cv.clientHeight * 0.7)) };
      draw(cv, this.st, this.aim);
    });
    cv.addEventListener('pointerup', () => {
      const a = this.aim; this.drag = null; this.aim = null;
      if (a && this.st?.myTurn) { ctx.vibrate(30); ctx.send({ t: 'act', a: 'toss', angle: +a.a.toFixed(4), power: +a.p.toFixed(3) }); } else if (this.st) draw(cv, this.st, null);
    });
  },
  update(area, ctx) { const st = this.st = ctx.st; info(area, st, ctx.t); requestAnimationFrame(() => draw(area.querySelector('canvas'), st, this.aim)); area.querySelector('.frhint').innerHTML = hint(st.myTurn ? ctx.t('fr.drag') : ctx.t('waitTurn')); },
};
const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="frinfo"></div><canvas class="frcv"></canvas><div class="mo-pad"><button class="mo-hold small">🪙<br>${ctx.t('mo.holdSwing')}</button></div><div class="frhint"></div>`;
    holdSwing(area.querySelector('.mo-hold'), {
      threshold: 6, canStart: () => !!this.st?.myTurn,
      onHold: () => { this.g0 = motion.tilt.gamma; },
      onFire: h => {
        const p = Math.max(0.05, Math.min(1, (h.peak - 6) / 24)), a = Math.max(-0.6, Math.min(0.6, ((h.tilt1.gamma ?? 0) - (this.g0 ?? 0)) / 60));
        ctx.vibrate(30); ctx.send({ t: 'act', a: 'toss', angle: +a.toFixed(4), power: +p.toFixed(3) });
      },
      onCancel: () => ctx.toast(ctx.t('mo.harder')),
    });
  },
  update(area, ctx) { const st = this.st = ctx.st; info(area, st, ctx.t); requestAnimationFrame(() => draw(area.querySelector('canvas'), st, null)); area.querySelector('.mo-hold').classList.toggle('off', !st.myTurn); area.querySelector('.frhint').innerHTML = hint(st.myTurn ? ctx.t('fr.moHint') : ctx.t('waitTurn')); },
};
export default dual(touch, moving);
