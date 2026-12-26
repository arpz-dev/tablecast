import { hint } from './common.js';

// Slide a finger left and right to move your paddle. Positions go out about 20 times a second.
export default {
  mount(area, ctx) {
    area.innerHTML = `<div class="ppinfo"></div><div class="ppstrip"><div class="ppknob"></div><div class="ppline"></div></div><div class="pphint"></div>`;
    const strip = area.querySelector('.ppstrip'), knob = area.querySelector('.ppknob');
    let last = 0, pending = null, timer = null;
    const flush = () => { timer = null; if (pending == null) return; last = performance.now(); ctx.send({ t: 'act', a: 'move', x: pending }); pending = null; };
    const move = e => {
      const r = strip.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      knob.style.left = u * 100 + '%';
      // seen from the far end, left and right swap
      let x = (u - 0.5) * 2; if (this.st?.side === 'b') x = -x;
      pending = Math.round(x * 1000) / 1000;
      const gap = performance.now() - last;
      if (gap >= 50) flush(); else if (!timer) timer = setTimeout(flush, 50 - gap);
    };
    strip.addEventListener('pointerdown', e => { strip.setPointerCapture(e.pointerId); strip.classList.add('touch'); move(e); });
    strip.addEventListener('pointermove', e => { if (strip.classList.contains('touch')) move(e); });
    const up = () => strip.classList.remove('touch');
    strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.ppinfo').innerHTML = `<div class="ppbig"><b>${st.me}</b><span>–</span><b>${st.them}</b></div><div class="score">${st.serving ? '🎾 ' + t('pp.youServe') : ''}</div>`;
    area.querySelector('.ppstrip').classList.toggle('off', !st.active);
    area.querySelector('.pphint').innerHTML = hint(st.active ? t('pp.slide') : t('pp.mate', { name: ctx.esc(st.turnName) }));
  },
};
