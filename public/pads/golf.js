import { hint } from './common.js';
import { holdSwing, dual } from './motion.js';
import { HOLES, allWalls } from '../games/golf.js';

// A top-down map of the hole on the phone.
// Touch: drag back from your ball like a slingshot; the arrow shows direction and strength; let go to putt.
// Motion: drag on the map to aim, then hold the button and swing the phone like a putter; the swing's force is the power.
function drawMap(cv, st, aim) {
  const h = HOLES[st.hole], r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'), sc = Math.min(cv.width / (h.w + 0.6), cv.height / (h.l + 0.6));
  const P = (x, z) => [cv.width / 2 + x * sc, cv.height - (z + 0.3) * sc];
  g.fillStyle = '#1f7a3c'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#2fa84f'; const [x0, y0] = P(-h.w / 2, h.l); g.fillRect(x0, y0, h.w * sc, h.l * sc);
  g.strokeStyle = '#f1e3c2'; g.lineWidth = 5 * dpr; g.lineCap = 'round';
  for (const [a, b, c, d] of allWalls(h)) { g.beginPath(); g.moveTo(...P(a, b)); g.lineTo(...P(c, d)); g.stroke(); }
  g.fillStyle = '#111'; g.beginPath(); g.arc(...P(...h.cup), 0.12 * sc, 0, 7); g.fill();
  g.fillStyle = '#ff3b4e'; const [fx, fy] = P(...h.cup); g.fillRect(fx, fy - 0.5 * sc, 2 * dpr, 0.5 * sc); g.fillRect(fx, fy - 0.5 * sc, 0.25 * sc, 0.15 * sc);
  for (const o of st.others || []) { g.fillStyle = o.color; g.beginPath(); g.arc(...P(o.x, o.z), 0.07 * sc, 0, 7); g.fill(); }
  const [bx, by] = P(st.x, st.z);
  if (aim) {
    const len = 0.6 + aim.p * 2.6;
    g.strokeStyle = `hsl(${120 - aim.p * 120}, 90%, 60%)`; g.lineWidth = 4 * dpr; g.setLineDash([8 * dpr, 6 * dpr]);
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.sin(aim.a) * len * sc, by - Math.cos(aim.a) * len * sc); g.stroke(); g.setLineDash([]);
  }
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(bx, by, 0.08 * sc, 0, 7); g.fill(); g.stroke();
  return { sc, P, toCourse: (px, py) => [(px * dpr - cv.width / 2) / sc, (cv.height - py * dpr) / sc - 0.3] };
}
const info = (area, st, t) => { area.querySelector('.gfinfo').innerHTML = `<div class="ppbig"><b>${st.total}</b><span>${t('gf.strokes')}</span></div><div class="score">${t('gf.holeN')} ${st.hole + 1}/${st.holes} · ${t('gf.par')} ${st.par} · ${t('gf.shotN', { n: st.strokes + 1 })}</div>`; };

const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="gfinfo"></div><canvas class="gfmap"></canvas><div class="gfhint"></div>';
    const cv = area.querySelector('canvas');
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { if (!this.st?.myTurn) return; cv.setPointerCapture?.(e.pointerId); this.drag = { s: at(e) }; });
    cv.addEventListener('pointermove', e => {
      if (!this.drag) return;
      const [x, y] = at(e), dx = x - this.drag.s[0], dy = y - this.drag.s[1], d = Math.hypot(dx, dy);
      // slingshot: the ball goes the opposite way to the drag
      this.aim = d < 10 ? null : { a: Math.atan2(-dx, dy), p: Math.min(1, d / (cv.clientHeight * 0.55)) };
      this.map = drawMap(cv, this.st, this.aim);
    });
    cv.addEventListener('pointerup', () => {
      const a = this.aim; this.drag = null; this.aim = null;
      if (a && this.st?.myTurn) { ctx.vibrate(30); ctx.send({ t: 'act', a: 'putt', angle: +a.a.toFixed(4), power: +a.p.toFixed(3) }); }
      else if (this.st) drawMap(cv, this.st, null);
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st; info(area, st, ctx.t);
    requestAnimationFrame(() => drawMap(area.querySelector('canvas'), st, this.aim));
    area.querySelector('.gfhint').innerHTML = hint(st.myTurn ? ctx.t('gf.drag') : st.done ? ctx.t('gf.done') : ctx.t('waitTurn'));
  },
};

const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="gfinfo"></div><canvas class="gfmap"></canvas><div class="mo-pad"><button class="mo-hold">⛳<br>${ctx.t('gf.moHold')}</button></div><div class="gfhint"></div>`;
    const cv = area.querySelector('canvas');
    const setAim = e => {
      if (!this.st?.myTurn) return;
      const r = cv.getBoundingClientRect(), m = drawMap(cv, this.st, null), [x, z] = m.toCourse(e.clientX - r.left, e.clientY - r.top);
      this.dir = Math.atan2(x - this.st.x, z - this.st.z); drawMap(cv, this.st, { a: this.dir, p: 0.5 });
    };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture?.(e.pointerId); setAim(e); });
    cv.addEventListener('pointermove', e => { if (e.buttons) setAim(e); });
    holdSwing(area.querySelector('.mo-hold'), {
      threshold: 5, fireOnSwing: true,
      canStart: () => this.st?.myTurn && this.dir != null,
      onFire: h => { const p = Math.max(0.05, Math.min(1, (h.peak - 5) / 26)); ctx.vibrate(30); ctx.send({ t: 'act', a: 'putt', angle: +this.dir.toFixed(4), power: +p.toFixed(3) }); },
      onCancel: () => ctx.toast(ctx.t('mo.harder')),
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st; info(area, st, ctx.t);
    if (this.shotId !== st.shotId) { this.shotId = st.shotId; const h = HOLES[st.hole]; this.dir = Math.atan2(h.cup[0] - st.x, h.cup[1] - st.z); }
    requestAnimationFrame(() => drawMap(area.querySelector('canvas'), st, this.dir != null && st.myTurn ? { a: this.dir, p: 0.5 } : null));
    area.querySelector('.mo-hold').classList.toggle('off', !st.myTurn);
    area.querySelector('.gfhint').innerHTML = hint(st.myTurn ? ctx.t('gf.moHint') : st.done ? ctx.t('gf.done') : ctx.t('waitTurn'));
  },
};

export default dual(touch, moving);
