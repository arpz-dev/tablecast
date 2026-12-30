import { swipeArea, hint } from './common.js';
import { holdSwing, power, dual, motion } from './motion.js';
import { ideal } from '../games/hoops.js';

const info = (area, ctx) => {
  const st = ctx.st, t = ctx.t, m = st.mine;
  area.querySelector('.hpinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">🏀 ${st.made}/${st.shots} · ${t('hp.spot', { d: st.spot.d })}${st.streak >= 2 ? ' · 🔥' : ''}</div>`;
  // after your shot: how far off you were (power and aim), so the next one can be better
  area.querySelector('.hpfeed').innerHTML = m ? `<div class="hpbar"><i style="left:${Math.min(100, m.power * 100)}%"></i><b style="left:${Math.min(100, ideal(m.spot.d) * 100)}%"></b></div><div class="score">${Math.abs(m.long) < 1 ? '👌' : m.long < 0 ? t('hp.short') : t('hp.long')}${Math.abs(m.side) >= 1 ? ' · ' + (m.side < 0 ? t('hp.left') : t('hp.right')) : ''}</div>` : '';
};
const ready = st => st.myTurn && !(st.readyIn > 0);

// Touch: flick up on the court; the speed is the power and the angle the aim.
const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="hpinfo"></div><div class="swipe hpcourt"><div class="hpball">🏀</div><div class="trail"></div></div><div class="hpfeed"></div><div class="hphint"></div>';
    swipeArea(area.querySelector('.hpcourt'), sw => {
      if (!ready(this.st) || this.wait > Date.now()) return;
      const p = Math.max(0, Math.min(1, (sw.speed - 1) / 7)), aim = Math.max(-1, Math.min(1, sw.dx / Math.max(0.2, sw.dy) * 0.8));
      ctx.vibrate(30); ctx.send({ t: 'act', a: 'shoot', aim: +aim.toFixed(3), power: +p.toFixed(3) }); this.wait = Date.now() + 1500;
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st; info(area, ctx);
    clearTimeout(this.timer); if (st.readyIn > 0) this.timer = setTimeout(() => ctx.rerender(), st.readyIn + 50);
    area.querySelector('.hpcourt').classList.toggle('ready', ready(st));
    area.querySelector('.hphint').innerHTML = hint(!st.myTurn ? ctx.t('waitTurn') : st.readyIn > 0 ? ctx.t('e.wait') : ctx.t('hp.swipe'));
  },
};

// Motion: hold the button, bring the phone up like a ball and push it up and forward; let go to release.
// Lean the phone left or right to aim.
const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="hpinfo"></div><div class="mo-pad"><button class="mo-hold">🏀<br>${ctx.t('mo.holdSwing')}</button><div class="mo-meter"><i></i></div></div><div class="hpfeed"></div><div class="hphint"></div>`;
    const btn = area.querySelector('.mo-hold'), meter = area.querySelector('.mo-meter i');
    holdSwing(btn, {
      threshold: 8,
      canStart: () => ready(this.st),
      onFire: h => {
        const p = power(h.peak), aim = Math.max(-1, Math.min(1, (h.tilt1.gamma || motion.tilt.gamma) / 35));
        meter.style.width = p * 100 + '%';
        ctx.vibrate(35); ctx.send({ t: 'act', a: 'shoot', aim: +aim.toFixed(3), power: +p.toFixed(3) });
      },
      onCancel: () => ctx.toast(ctx.t('mo.harder')),
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st; info(area, ctx);
    clearTimeout(this.timer); if (st.readyIn > 0) this.timer = setTimeout(() => ctx.rerender(), st.readyIn + 50);
    area.querySelector('.mo-hold').classList.toggle('off', !ready(st));
    area.querySelector('.hphint').innerHTML = hint(!st.myTurn ? ctx.t('waitTurn') : st.readyIn > 0 ? ctx.t('e.wait') : ctx.t('hp.moShoot'));
  },
};

export default dual(touch, moving);
