import { swipeArea, hint } from './common.js';
import { motion, holdSwing, power, dual } from './motion.js';

// Swipe up on the lane to bowl: where you start sets the release spot, the direction aims,
// the speed of the flick is the ball speed and a curved swipe adds hook.
const touch = {
  mount(area, ctx) {
    area.innerHTML = `<div class="bwinfo"></div>
      <div class="swipe bwlane"><div class="bwpins">${[0, 1, 2, 3].map(r => `<div>${'<i></i>'.repeat(4 - r)}</div>`).join('')}</div><div class="bwball"></div><div class="trail"></div></div>
      <div class="bwhint"></div>`;
    const lane = area.querySelector('.bwlane');
    swipeArea(lane, sw => {
      const st = this.st; if (!st?.myTurn || this.waitUntil > Date.now()) return;
      const x = (Math.min(0.95, Math.max(0.05, sw.x0)) - 0.5) * 0.85;
      const angle = Math.max(-0.07, Math.min(0.07, sw.dx / Math.max(0.2, sw.dy) * 0.05));
      const speed = 4 + Math.max(0, Math.min(6, sw.speed)) * 1.1;
      const hook = Math.max(-1, Math.min(1, -sw.curve * 6));
      ctx.vibrate([20, 30, 60]);
      ctx.send({ t: 'act', a: 'throw', x, angle, speed, hook });
      this.waitUntil = Date.now() + 1500;
      lane.classList.add('thrown'); setTimeout(() => lane.classList.remove('thrown'), 700);
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    this.waitUntil = Date.now() + (st.readyIn || 0);
    clearTimeout(this.timer);
    if (st.readyIn > 0) this.timer = setTimeout(() => ctx.rerender(), st.readyIn + 50);
    const res = st.last && st.last.result;
    area.querySelector('.bwinfo').innerHTML = `<div class="score">🎳 ${t('bw.lane', { n: st.lane + 1 })} · ${t('bw.frame', { n: st.frame })} · ${t('bw.ball', { n: st.ball })} · <b>${st.total}</b></div>`;
    area.querySelectorAll('.bwpins i').forEach((el, k) => {
      // rows drawn back to front: 7-10, 4-6, 2-3, 1
      const idx = [6, 7, 8, 9, 3, 4, 5, 1, 2, 0][k];
      el.classList.toggle('down', !st.pins[idx]);
    });
    const ready = st.myTurn && !(st.readyIn > 0);
    area.querySelector('.bwlane')?.classList.toggle('ready', ready);
    area.querySelector('.bwhint').innerHTML = hint(st.over ? '' : !st.myTurn ? t('bw.waitLane', { name: ctx.esc(st.turnName) }) : st.readyIn > 0 ? t('e.wait') : t(area.querySelector('.mo-hold') ? 'bw.moSwing' : 'bw.swipe'))
      + (res && st.last.pid === ctx.me?.id ? `<div class="bwres ${res}">${res === 'strike' ? 'STRIKE!' : res === 'spare' ? 'SPARE!' : t('bw.knocked', { n: st.last.knocked })}</div>` : '');
  },
};

// Motion: hold the button with your thumb, swing your arm like a real bowl and let go at the bottom of the swing.
// Lean the phone left or right before you start to choose where you stand; turning the wrist as you let go adds hook.
const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="bwinfo"></div><div class="mo-pad"><div class="mo-tilt"><i></i></div><button class="mo-hold">🎳<br>${ctx.t('mo.holdSwing')}</button><div class="mo-meter"><i></i></div>
      <div class="mo-howto">${ctx.t('bw.moHow')}</div></div><div class="bwhint"></div>`;
    const btn = area.querySelector('.mo-hold'), dot = area.querySelector('.mo-tilt i'), meter = area.querySelector('.mo-meter i');
    this.tiltTimer = setInterval(() => { if (!dot.isConnected) return clearInterval(this.tiltTimer); dot.style.left = (50 + Math.max(-1, Math.min(1, motion.tilt.gamma / 35)) * 50) + '%'; }, 60);
    holdSwing(btn, {
      threshold: 9,
      canStart: () => this.st?.myTurn && !(this.waitUntil > Date.now()),
      onFire: h => {
        const p = power(h.peak);
        const x = Math.max(-0.4, Math.min(0.4, h.tilt0.gamma / 35 * 0.4));
        // a change of lean during the swing aims a little across the lane
        const angle = Math.max(-0.07, Math.min(0.07, (h.tilt1.gamma - h.tilt0.gamma) * 0.0025 - x * 0.06));
        const speed = 4 + p * 6.5;
        const hook = Math.max(-1, Math.min(1, (h.rot.gamma || 0) / 400));
        meter.style.width = p * 100 + '%';
        ctx.vibrate([20, 30, 60]);
        ctx.send({ t: 'act', a: 'throw', x, angle, speed, hook });
        this.waitUntil = Date.now() + 1500;
      },
      onCancel: () => ctx.toast(ctx.t('mo.harder')),
    });
  },
  stop() { clearInterval(this.tiltTimer); },
  update(area, ctx) { touch.update.call(this, area, ctx, true); area.querySelector('.mo-hold').classList.toggle('off', !(ctx.st.myTurn && !(ctx.st.readyIn > 0))); },
};

export default dual(touch, moving);
