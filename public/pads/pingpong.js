import { hint } from './common.js';
import { motion, Swing, power, dual } from './motion.js';

// Touch: slide a finger left and right to move your paddle. Positions go out about 20 times a second.
const touch = {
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

// Motion: hold the phone like a paddle. Tilt it left and right to move along the table, and swing it
// to hit the ball when it reaches you (and to serve).
const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="ppinfo"></div><div class="mo-pad"><div class="mo-big">🏓</div><div class="mo-tilt"><i></i></div><div class="mo-meter"><i></i></div>
      <div class="mo-howto">${ctx.t('pp.moHow')}</div></div><div class="pphint"></div>`;
    const dot = area.querySelector('.mo-tilt i'), meter = area.querySelector('.mo-meter i');
    let last = 99;
    this.timer = setInterval(() => {
      if (!dot.isConnected) return this.stop();
      // tilting 30 degrees reaches the edge of the table
      let x = Math.max(-1, Math.min(1, motion.tilt.gamma / 30));
      dot.style.left = (50 + x * 50) + '%';
      if (this.st?.side === 'b') x = -x;
      if (Math.abs(x - last) > 0.015 && this.st?.active) { last = x; ctx.send({ t: 'act', a: 'move', x: Math.round(x * 1000) / 1000 }); }
    }, 50);
    this.swing?.stop();
    this.swing = new Swing({ threshold: 9, cooldown: 300, onSwing: sw => {
      if (!meter.isConnected) return this.stop();
      if (!this.st?.active) return;
      const p = power(sw.peak);
      meter.style.width = Math.max(8, p * 100) + '%'; setTimeout(() => { meter.style.width = '0'; }, 400);
      ctx.vibrate(25 + Math.round(p * 40));
      ctx.send({ t: 'act', a: 'swing', p: Math.round(p * 100) / 100 });
    } });
  },
  stop() { clearInterval(this.timer); this.swing?.stop(); },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.ppinfo').innerHTML = `<div class="ppbig"><b>${st.me}</b><span>–</span><b>${st.them}</b></div><div class="score">${st.serving ? '🎾 ' + t('pp.youServeMo') : ''}</div>`;
    area.querySelector('.pphint').innerHTML = hint(st.active ? t('pp.moSwing') : t('pp.mate', { name: ctx.esc(st.turnName) }));
  },
};

export default dual(touch, moving, { mode: true });
