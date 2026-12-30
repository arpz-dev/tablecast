import { hint } from './common.js';
import { motion, turn, dual } from './motion.js';
import { FACE } from '../games/archery.js';

// The target on the phone with a sight that sways like a held bow.
// Touch: drag to aim (the sight follows your finger, with a little sway), lift to loose.
// Motion: hold the phone up like a bow; tilting it moves the sight. Hold the button to draw, let go to loose.
const RINGS = ['#f5f5f5', '#f5f5f5', '#1d1d1f', '#1d1d1f', '#2f7bff', '#2f7bff', '#e0262f', '#e0262f', '#ffd400', '#ffd400'];
const VIEW = 1.25; // the sight can wander a bit off the face

function draw(cv, st, sight) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.width * dpr;
  const g = cv.getContext('2d'), c = cv.width / 2, R = c / VIEW;
  g.fillStyle = '#4c9a3c'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#d8b46a'; g.beginPath(); g.arc(c, c, R * 1.1, 0, 7); g.fill();
  for (let k = 0; k < 10; k++) { g.fillStyle = RINGS[k]; g.beginPath(); g.arc(c, c, R * (1 - k / 10), 0, 7); g.fill(); }
  for (const a of (st.arrows || []).slice(-3)) { g.fillStyle = '#111'; g.beginPath(); g.arc(c + a.x / FACE * R, c - a.y / FACE * R, 4 * dpr, 0, 7); g.fill(); }
  if (sight) { const x = c + sight.x / FACE * R, y = c - sight.y / FACE * R; g.strokeStyle = '#00e5ff'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(x, y, 14 * dpr, 0, 7); g.moveTo(x - 24 * dpr, y); g.lineTo(x + 24 * dpr, y); g.moveTo(x, y - 24 * dpr); g.lineTo(x, y + 24 * dpr); g.stroke(); }
  return { toFace: (px, py) => ({ x: (px * dpr - c) / R * FACE, y: -(py * dpr - c) / R * FACE }) };
}
const info = (area, st, t) => {
  area.querySelector('.arinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">🏹 ${st.arrows.length}/${st.of} · 💨 ${st.wind.x > 0 ? '→' : st.wind.x < 0 ? '←' : ''} ${Math.abs(st.wind.x)} m/s</div>`;
};
const sway = tm => ({ x: Math.sin(tm * 1.3) * 0.07 + Math.sin(tm * 3.7) * 0.03, y: Math.cos(tm * 1.1) * 0.06 + Math.sin(tm * 2.9) * 0.025 });

const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="arinfo"></div><canvas class="artarget"></canvas><div class="arhint"></div>';
    const cv = area.querySelector('canvas');
    const loop = () => { if (!this.aim) return; const tm = performance.now() / 1000, s = sway(tm); this.sight = { x: this.aim.x + s.x, y: this.aim.y + s.y }; draw(cv, this.st, this.sight); requestAnimationFrame(loop); };
    const at = e => { const r = cv.getBoundingClientRect(); return draw(cv, this.st, null).toFace(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', e => { if (!this.st?.myTurn) return; cv.setPointerCapture?.(e.pointerId); this.aim = at(e); loop(); });
    cv.addEventListener('pointermove', e => { if (this.aim) this.aim = at(e); });
    cv.addEventListener('pointerup', () => {
      const s = this.sight; this.aim = null;
      if (s && this.st?.myTurn) { ctx.vibrate(40); ctx.send({ t: 'act', a: 'shoot', x: +s.x.toFixed(4), y: +s.y.toFixed(4) }); }
      this.sight = null;
    });
  },
  update(area, ctx) { const st = this.st = ctx.st; info(area, st, ctx.t); if (!this.aim) requestAnimationFrame(() => draw(area.querySelector('canvas'), st, null)); area.querySelector('.arhint').innerHTML = hint(st.myTurn ? ctx.t('ar.drag') : ctx.t('waitTurn')); },
};

const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="arinfo"></div><canvas class="artarget"></canvas><div class="mo-pad"><button class="mo-hold">🏹<br>${ctx.t('ar.moHold')}</button></div><div class="arhint"></div>`;
    const cv = area.querySelector('canvas'), btn = area.querySelector('.mo-hold');
    const loop = () => {
      if (!this.drawing) return;
      // the sight follows the phone's tilt against where it was when you started drawing
      const tl = motion.tilt, d = this.drawing;
      this.sight = { x: turn(d.alpha, tl.alpha) / 30 * FACE + (tl.gamma - d.gamma) / 40 * FACE, y: (tl.beta - d.beta) / 30 * FACE };
      draw(cv, this.st, this.sight); requestAnimationFrame(loop);
    };
    btn.addEventListener('pointerdown', e => { if (!this.st?.myTurn) return; e.preventDefault(); btn.setPointerCapture?.(e.pointerId); btn.classList.add('held'); this.drawing = { ...motion.tilt }; ctx.vibrate(15); loop(); });
    const loose = () => {
      if (!this.drawing) return; this.drawing = null; btn.classList.remove('held');
      const s = this.sight; this.sight = null;
      if (s && this.st?.myTurn) { ctx.vibrate(40); ctx.send({ t: 'act', a: 'shoot', x: +s.x.toFixed(4), y: +s.y.toFixed(4) }); }
    };
    btn.addEventListener('pointerup', loose); btn.addEventListener('pointercancel', loose);
  },
  update(area, ctx) { const st = this.st = ctx.st; info(area, st, ctx.t); if (!this.drawing) requestAnimationFrame(() => draw(area.querySelector('canvas'), st, null)); area.querySelector('.mo-hold').classList.toggle('off', !st.myTurn); area.querySelector('.arhint').innerHTML = hint(st.myTurn ? ctx.t('ar.moHint') : ctx.t('waitTurn')); },
};

export default dual(touch, moving);
