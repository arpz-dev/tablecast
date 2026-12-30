import { hint } from './common.js';
import { holdSwing, dual, motion } from './motion.js';
import { COURT } from '../games/bocce.js';

// The court seen from above, the jack and every ball on it.
// Touch: drag down from the bottom like a slingshot; sideways aims, the length is the strength; let go to throw.
// Motion: hold the button, swing your arm forward underarm like a real throw and let go; lean the phone to aim.
function draw(cv, st, aim) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'), sc = Math.min(cv.width / COURT.w, cv.height / COURT.l), ox = cv.width / 2;
  const P = (x, z) => [ox + x * sc, cv.height - z * sc];
  g.fillStyle = '#5d8f3e'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#cdb38a'; g.fillRect(ox - COURT.w / 2 * sc, cv.height - COURT.l * sc, COURT.w * sc, COURT.l * sc);
  for (const o of st.balls) { g.fillStyle = o.jack ? '#ffd400' : o.side === 'a' ? '#d04a4a' : '#4a72d0'; g.beginPath(); g.arc(...P(o.x, o.z), (o.jack ? 0.09 : 0.16) * sc, 0, 7); g.fill(); }
  if (aim) {
    const d = 2 + aim.p * 13;
    g.strokeStyle = '#fff'; g.setLineDash([6 * dpr, 6 * dpr]); g.lineWidth = 3 * dpr;
    g.beginPath(); g.moveTo(...P(0, 0.3)); g.lineTo(...P(Math.sin(aim.a) * d, 0.3 + Math.cos(aim.a) * d)); g.stroke(); g.setLineDash([]);
  }
}
const info = (area, st, t) => { area.querySelector('.bcinfo').innerHTML = `<div class="score">${st.side === 'a' ? '🔴 ' + t('bc.red') : '🔵 ' + t('bc.blue')} · ● ${st.left[st.side]} · 🔴 ${st.points.a} – ${st.points.b} 🔵</div>`; };

const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="bcinfo"></div><canvas class="bccourt"></canvas><div class="bchint"></div>';
    const cv = area.querySelector('canvas');
    cv.addEventListener('pointerdown', e => { if (!this.st?.myTurn) return; cv.setPointerCapture?.(e.pointerId); this.drag = [e.clientX, e.clientY]; });
    cv.addEventListener('pointermove', e => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag[0], dy = e.clientY - this.drag[1];
      this.aim = dy < 8 ? null : { a: Math.max(-0.3, Math.min(0.3, -dx / 600)), p: Math.min(1, dy / (cv.clientHeight * 0.6)) };
      draw(cv, this.st, this.aim);
    });
    cv.addEventListener('pointerup', () => {
      const a = this.aim; this.drag = null; this.aim = null;
      if (a && this.st?.myTurn) { ctx.vibrate(35); ctx.send({ t: 'act', a: 'throw', angle: +a.a.toFixed(4), power: +a.p.toFixed(3) }); } else if (this.st) draw(cv, this.st, null);
    });
  },
  update(area, ctx) { const st = this.st = ctx.st; info(area, st, ctx.t); requestAnimationFrame(() => draw(area.querySelector('canvas'), st, this.aim)); area.querySelector('.bchint').innerHTML = hint(st.myTurn ? ctx.t('bc.drag') : ctx.t('waitTurn')); },
};

const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="bcinfo"></div><canvas class="bccourt"></canvas><div class="mo-pad"><button class="mo-hold">🟤<br>${ctx.t('mo.holdSwing')}</button></div><div class="bchint"></div>`;
    holdSwing(area.querySelector('.mo-hold'), {
      threshold: 6,
      canStart: () => !!this.st?.myTurn,
      onHold: h => { this.g0 = motion.tilt.gamma; },
      onFire: h => {
        const p = Math.max(0.05, Math.min(1, (h.peak - 6) / 28)), a = Math.max(-0.3, Math.min(0.3, ((h.tilt1.gamma ?? 0) - (this.g0 ?? 0)) / 90));
        ctx.vibrate(35); ctx.send({ t: 'act', a: 'throw', angle: +a.toFixed(4), power: +p.toFixed(3) });
      },
      onCancel: () => ctx.toast(ctx.t('mo.harder')),
    });
  },
  update(area, ctx) { const st = this.st = ctx.st; info(area, st, ctx.t); requestAnimationFrame(() => draw(area.querySelector('canvas'), st, null)); area.querySelector('.mo-hold').classList.toggle('off', !st.myTurn); area.querySelector('.bchint').innerHTML = hint(st.myTurn ? ctx.t('bc.moHint') : ctx.t('waitTurn')); },
};

export default dual(touch, moving);
