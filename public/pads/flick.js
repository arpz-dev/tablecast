// Shared controller for the flicking games (marbles, carrom): the table drawn from above on a canvas.
// Touch: put your finger on your piece and pull back like a slingshot; the line shows where it goes; let go.
// Motion: touch the table to aim (a line from your piece), then hold the button and flick the phone forward.
import { hint } from './common.js';
import { holdSwing, dual } from './motion.js';

// cfg: { w, h, draw(g, P, sc, st), origin(st) -> {x, z}, send(ctx, angle, power, st), info(st, t), hintKey, moHint, maxLen, flipped(st) }
export function flickPad(cfg) {
  const setup = (area, extra = '') => { area.innerHTML = `<div class="flinfo"></div><canvas class="flcv"></canvas>${extra}<div class="flhint"></div>`; return area.querySelector('canvas'); };
  const geom = cv => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    const sc = Math.min(cv.width / cfg.w, cv.height / cfg.h), ox = (cv.width - cfg.w * sc) / 2, oy = (cv.height - cfg.h * sc) / 2;
    return { sc, ox, oy, dpr, r };
  };
  // the far end of the table is at the top of the phone; z grows upwards
  const toPx = (G, x, z) => [G.ox + x * G.sc, G.oy + (cfg.h - z) * G.sc];
  const toWorld = (G, px, py) => [(px * G.dpr - G.ox) / G.sc, cfg.h - (py * G.dpr - G.oy) / G.sc];
  function paint(cv, st, aim) {
    const G = geom(cv), g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    cfg.draw(g, (x, z) => toPx(G, x, z), G.sc, st);
    if (aim && st) {
      const o = cfg.origin(st), len = (cfg.maxLen || 1.2) * aim.p;
      g.strokeStyle = '#fff'; g.lineWidth = 3 * G.dpr; g.setLineDash([6 * G.dpr, 6 * G.dpr]);
      g.beginPath(); g.moveTo(...toPx(G, o.x, o.z)); g.lineTo(...toPx(G, o.x + Math.sin(aim.a) * len, o.z + Math.cos(aim.a) * len)); g.stroke(); g.setLineDash([]);
    }
  }
  const info = (area, ctx) => { area.querySelector('.flinfo').innerHTML = cfg.info(ctx.st, ctx.t); };

  const touch = {
    mount(area, ctx) {
      const cv = setup(area);
      cv.addEventListener('pointerdown', e => {
        if (!this.st?.myTurn) return;
        cfg.pick?.(this.st, toWorld(geom(cv), e.offsetX, e.offsetY), ctx);
        cv.setPointerCapture?.(e.pointerId); this.drag = [e.offsetX, e.offsetY];
      });
      cv.addEventListener('pointermove', e => {
        if (!this.drag) return;
        const G = geom(cv), [x0, z0] = toWorld(G, ...this.drag), [x1, z1] = toWorld(G, e.offsetX, e.offsetY);
        const dx = x0 - x1, dz = z0 - z1, d = Math.hypot(dx, dz);
        this.aim = d < 0.02 * cfg.h ? null : { a: Math.atan2(dx, dz), p: Math.min(1, d / (cfg.pull || cfg.h * 0.45)) };
        paint(cv, this.st, this.aim);
      });
      const up = () => {
        const a = this.aim; this.drag = null; this.aim = null;
        if (a && this.st?.myTurn) { ctx.vibrate(30); cfg.send(ctx, a.a, a.p, this.st); }
        paint(cv, this.st, null);
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { this.drag = null; this.aim = null; paint(cv, this.st, null); });
    },
    update(area, ctx) {
      const st = this.st = ctx.st; info(area, ctx);
      requestAnimationFrame(() => paint(area.querySelector('canvas'), st, this.aim));
      area.querySelector('.flhint').innerHTML = hint(st.myTurn ? ctx.t(cfg.hintKey) : ctx.t('waitTurn'));
    },
  };
  const moving = {
    mount(area, ctx) {
      const cv = setup(area, `<div class="mo-pad"><button class="mo-hold small">👉<br>${ctx.t('mo.holdFlick')}</button></div>`);
      this.aim = { a: 0, p: 0.6 };
      const aimAt = e => {
        if (!this.st?.myTurn) return;
        const [x, z] = toWorld(geom(cv), e.offsetX, e.offsetY), o = cfg.origin(this.st);
        if (cfg.pick?.(this.st, [x, z], ctx)) return paint(cv, this.st, this.aim);
        this.aim = { a: Math.atan2(x - o.x, z - o.z), p: 0.6 }; paint(cv, this.st, this.aim);
      };
      cv.addEventListener('pointerdown', aimAt); cv.addEventListener('pointermove', e => e.buttons && aimAt(e));
      holdSwing(area.querySelector('.mo-hold'), {
        threshold: 6, canStart: () => !!this.st?.myTurn,
        onFire: h => { const p = Math.max(0.05, Math.min(1, (h.peak - 6) / 26)); ctx.vibrate(30); cfg.send(ctx, this.aim.a, p, this.st); },
        onCancel: () => ctx.toast(ctx.t('mo.harder')),
      });
    },
    update(area, ctx) {
      const st = this.st = ctx.st; info(area, ctx);
      requestAnimationFrame(() => paint(area.querySelector('canvas'), st, st.myTurn ? this.aim : null));
      area.querySelector('.mo-hold').classList.toggle('off', !st.myTurn);
      area.querySelector('.flhint').innerHTML = hint(st.myTurn ? ctx.t(cfg.moHint) : ctx.t('waitTurn'));
    },
  };
  return dual(touch, moving);
}
