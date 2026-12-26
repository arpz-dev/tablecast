import { hint } from './common.js';
import { drawBoard } from './dartboard.js';

// Put your finger on the board and aim: the crosshair sits a little above the finger so you can see it,
// and it sways like a real hand. Lift the finger to throw.
export default {
  mount(area, ctx) {
    area.innerHTML = `<div class="dtinfo"></div><div class="dtboard"><canvas width="600" height="600"></canvas><div class="cross"></div></div><div class="dthint"></div>`;
    const board = area.querySelector('.dtboard'), cross = area.querySelector('.cross');
    drawBoard(area.querySelector('canvas').getContext('2d'), 600);
    let aim = null, t0 = 0, raf = 0;
    const pos = () => {
      // sway grows a little the longer you hold, like a tired arm
      const t = (performance.now() - t0) / 1000, amp = 0.025 + Math.min(0.05, t * 0.012);
      return { x: aim.x + Math.sin(t * 2.1) * amp + Math.sin(t * 5.3) * amp * 0.4, y: aim.y + Math.cos(t * 1.7) * amp + Math.sin(t * 4.1) * amp * 0.4 };
    };
    const draw = () => {
      if (!aim) return;
      const p = pos(), r = board.getBoundingClientRect(), s = r.width / 2 / 1.32;
      cross.style.transform = `translate(${r.width / 2 + p.x * s}px, ${r.width / 2 - p.y * s}px)`;
      raf = requestAnimationFrame(draw);
    };
    const set = e => {
      const r = board.getBoundingClientRect(), s = r.width / 2 / 1.32;
      aim = { x: (e.clientX - r.left - r.width / 2) / s, y: -(e.clientY - 60 - r.top - r.width / 2) / s };
    };
    board.addEventListener('pointerdown', e => {
      if (!this.st?.myTurn || this.waitUntil > Date.now()) return;
      board.setPointerCapture(e.pointerId); set(e); t0 = performance.now(); board.classList.add('aiming'); cancelAnimationFrame(raf); draw();
    });
    board.addEventListener('pointermove', e => { if (aim) set(e); });
    const release = cancel => {
      if (!aim) return;
      const p = pos(); aim = null; cancelAnimationFrame(raf); board.classList.remove('aiming');
      if (cancel) return;
      ctx.vibrate(35); ctx.send({ t: 'act', a: 'throw', x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000 });
    };
    board.addEventListener('pointerup', () => release(false));
    board.addEventListener('pointercancel', () => release(true));
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    this.waitUntil = Date.now() + (st.waitMs || 0);
    if (st.waitMs > 0) { clearTimeout(this.timer); this.timer = setTimeout(() => ctx.rerender(), st.waitMs + 50); }
    area.querySelector('.dtinfo').innerHTML = `<div class="ppbig"><b>${st.left}</b></div><div class="dtturn">${[0, 1, 2].map(k => `<span class="${st.darts[k]?.bust ? 'bust' : ''}">${st.darts[k] ? st.darts[k].label : k + 1 === st.dartNo && st.myTurn ? '🎯' : '·'}</span>`).join('')}</div>`;
    area.querySelector('.dtboard').classList.toggle('off', !st.myTurn);
    area.querySelector('.dthint').innerHTML = hint(st.myTurn ? (st.waitMs > 0 ? t('e.wait') : t('dt.hint')) : t('waitTurn'));
  },
};
