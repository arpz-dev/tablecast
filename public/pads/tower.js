import { hint } from './common.js';
import { motion } from './motion.js';

// Pick a block on the side view of the tower (colour = how risky it looks), then pull it out:
// touch: hold the button and let go when the wobbling needle is in the middle;
// motion: hold the button and keep the phone as still as you can for a moment, like a real steady hand.
export default {
  motion: true,
  mount(area, ctx) {
    this.ctx = ctx; this.sel = null;
    area.innerHTML = '<div class="twinfo"></div><div class="twstack"></div><div class="twpull"></div><div class="twhint"></div>';
    area.querySelector('.twstack').addEventListener('click', e => {
      const b = e.target.closest('button[data-l]'); if (!b || b.disabled || !this.st?.myTurn) return;
      this.sel = { l: +b.dataset.l, i: +b.dataset.i }; ctx.vibrate(15); this.draw();
    });
    const pull = area.querySelector('.twpull');
    pull.addEventListener('pointerdown', e => {
      const b = e.target.closest('.twbtn'); if (!b || !this.sel || !this.st?.myTurn) return;
      e.preventDefault(); b.setPointerCapture?.(e.pointerId);
      this.hold = { t0: performance.now(), jitter: 0, n: 0 };
      b.classList.add('held');
      if (ctx.useMotion) this.off = motion.on(s => { this.hold.jitter += s.mag; this.hold.n++; });
      const tick = () => {
        if (!this.hold) return;
        const tt = (performance.now() - this.hold.t0) / 1000, needle = pull.querySelector('.twneedle');
        if (!ctx.useMotion) { this.hold.x = Math.sin(tt * 4.2) * (0.6 + tt * 0.25); if (needle) needle.style.left = 50 + Math.max(-1, Math.min(1, this.hold.x)) * 48 + '%'; }
        else if (needle) { const j = this.hold.n ? this.hold.jitter / this.hold.n : 0; needle.style.left = 50 + Math.min(1, j / 3) * 48 * (tt % 0.4 < 0.2 ? 1 : -1) + '%'; }
        if (ctx.useMotion && tt > 1.4) return release();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const release = () => {
      const h = this.hold; if (!h) return;
      this.hold = null; this.off?.(); this.off = null;
      pull.querySelector('.twbtn')?.classList.remove('held');
      if (ctx.useMotion && (performance.now() - h.t0) < 1200) return ctx.toast(ctx.t('tw.holdLonger'));
      const steady = ctx.useMotion ? Math.max(0, 1 - (h.n ? h.jitter / h.n : 0) / 3) : Math.max(0, 1 - Math.abs(h.x || 0));
      ctx.vibrate(steady > 0.7 ? 20 : [30, 40, 60]);
      ctx.send({ t: 'act', a: 'pull', l: this.sel.l, i: this.sel.i, steady: +steady.toFixed(2) });
      this.sel = null;
    };
    pull.addEventListener('pointerup', () => { if (!ctx.useMotion) release(); });
    pull.addEventListener('pointercancel', () => { this.hold = null; this.off?.(); });
  },
  draw() {
    const st = this.st, t = this.ctx.t, area = this.area;
    if (!st || !area) return;
    if (this.sel && !(st.risks[this.sel.l]?.[this.sel.i] != null)) this.sel = null;
    let h = '';
    for (let l = st.levels.length - 1; l >= 0; l--) {
      const row = st.levels[l], cross = l % 2;
      h += `<div class="twrow ${cross ? 'x' : ''}">` + row.map((b, i) => {
        if (!b) return '<i></i>';
        const r = st.risks[l][i], c = r == null ? 'lock' : r < 4 ? 'ok' : r < 12 ? 'mid' : 'bad';
        const on = this.sel && this.sel.l === l && this.sel.i === i;
        return `<button data-l="${l}" data-i="${i}" class="${c} ${on ? 'sel' : ''}" ${r == null || !st.myTurn ? 'disabled' : ''}></button>`;
      }).join('') + '</div>';
    }
    area.querySelector('.twstack').innerHTML = h;
    area.querySelector('.twpull').innerHTML = st.myTurn && this.sel
      ? `<div class="twgauge"><i class="twneedle"></i></div><button class="btn primary big twbtn">✋ ${this.ctx.useMotion ? t('tw.holdStill') : t('tw.holdPull')}</button>` : '';
    area.querySelector('.twhint').innerHTML = hint(!st.myTurn ? t('waitTurn') : !this.sel ? t('tw.pick') : this.ctx.useMotion ? t('tw.moHint') : t('tw.touchHint'));
  },
  update(area, ctx) {
    this.st = ctx.st; this.ctx = ctx; this.area = area;
    area.querySelector('.twinfo').innerHTML = `<div class="ppbig"><b>${ctx.st.pulls}</b><span>🧱</span></div><div class="score">${ctx.t('tw.levels')}: ${ctx.st.levels.length}</div>`;
    if (!this.hold) this.draw();
  },
};
