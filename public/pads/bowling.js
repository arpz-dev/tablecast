import { swipeArea, hint } from './common.js';

// Swipe up on the lane to bowl: where you start sets the release spot, the direction aims,
// the speed of the flick is the ball speed and a curved swipe adds hook.
export default {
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
    area.querySelector('.bwlane').classList.toggle('ready', ready);
    area.querySelector('.bwhint').innerHTML = hint(st.over ? '' : !st.myTurn ? t('bw.waitLane', { name: ctx.esc(st.turnName) }) : st.readyIn > 0 ? t('e.wait') : t('bw.swipe'))
      + (res && st.last.pid === ctx.me?.id ? `<div class="bwres ${res}">${res === 'strike' ? 'STRIKE!' : res === 'spare' ? 'SPARE!' : t('bw.knocked', { n: st.last.knocked })}</div>` : '');
  },
};
