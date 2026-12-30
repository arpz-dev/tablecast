import { hint } from './common.js';
import { motion, dual } from './motion.js';

const send20 = (ctx) => {
  let last = 0, pending = null, timer = null;
  const flush = () => { timer = null; if (!pending) return; last = performance.now(); ctx.send({ t: 'act', a: 'move', ...pending }); pending = null; };
  return v => { pending = v; const gap = performance.now() - last; if (gap >= 45) flush(); else if (!timer) timer = setTimeout(flush, 45 - gap); };
};
const info = (area, ctx) => { const st = ctx.st; area.querySelector('.ahinfo').innerHTML = `<div class="ppbig"><b>${st.me}</b><span>–</span><b>${st.them}</b></div>`; };

// Touch: your half of the table; drag your finger and the mallet follows.
const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="ahinfo"></div><div class="ahhalf"><div class="ahgoal"></div><div class="ahmallet"></div></div><div class="ahhint"></div>';
    const half = area.querySelector('.ahhalf'), mal = area.querySelector('.ahmallet'), send = send20(ctx);
    const move = e => {
      const r = half.getBoundingClientRect(), u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), v = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      mal.style.left = u * 100 + '%'; mal.style.top = v * 100 + '%';
      let x = (u - 0.5) * 2; if (this.st?.side === 'b') x = -x;
      send({ x: +x.toFixed(3), z: +v.toFixed(3) });
    };
    half.addEventListener('pointerdown', e => { try { half.setPointerCapture(e.pointerId); } catch {} half.classList.add('touch'); move(e); });
    half.addEventListener('pointermove', e => { if (half.classList.contains('touch')) move(e); });
    half.addEventListener('pointerup', () => half.classList.remove('touch'));
  },
  update(area, ctx) {
    this.st = ctx.st; info(area, ctx);
    area.querySelector('.ahhalf').classList.toggle('off', !ctx.st.active);
    area.querySelector('.ahhint').innerHTML = hint(ctx.st.active ? ctx.t('ah.drag') : ctx.t('pp.mate', { name: ctx.esc(ctx.st.turnName) }));
  },
};

// Motion: hold the phone flat like the mallet's handle. Tilt it left/right to slide across, and tip it forward
// to attack or back to defend. "Centre" resets the resting position.
const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="ahinfo"></div><div class="ahhalf"><div class="ahgoal"></div><div class="ahmallet"></div></div><button class="btn ghost" data-a="zero">🎯 ${ctx.t('ah.center')}</button><div class="ahhint"></div>`;
    const mal = area.querySelector('.ahmallet'), send = send20(ctx);
    let zero = { ...motion.tilt };
    area.querySelector('[data-a="zero"]').onclick = () => { zero = { ...motion.tilt }; ctx.vibrate(20); };
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (!mal.isConnected) return clearInterval(this.timer);
      const u = Math.max(-1, Math.min(1, (motion.tilt.gamma - zero.gamma) / 22));
      const v = Math.max(0, Math.min(1, 0.65 + (motion.tilt.beta - zero.beta) / 30));
      mal.style.left = (50 + u * 50) + '%'; mal.style.top = v * 100 + '%';
      if (!this.st?.active) return;
      send({ x: +(this.st.side === 'b' ? -u : u).toFixed(3), z: +v.toFixed(3) });
    }, 40);
  },
  stop() { clearInterval(this.timer); },
  update(area, ctx) {
    this.st = ctx.st; info(area, ctx);
    area.querySelector('.ahhint').innerHTML = hint(ctx.st.active ? ctx.t('ah.tilt') : ctx.t('pp.mate', { name: ctx.esc(ctx.st.turnName) }));
  },
};

export default dual(touch, moving);
