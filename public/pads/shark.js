import { hint } from './common.js';
import { TEETH } from '../games/shark.js';

// Snappy Shark: the twelve teeth in a curve; on your turn tap one down and hope.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="sktop"></div><div class="skjaw"></div><div class="skhint"></div>';
    area.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled || !this.st?.myTurn) return;
      e.preventDefault(); ctx.vibrate(30); ctx.send({ t: 'act', a: 'press', i: +b.dataset.i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.sktop').innerHTML = `<div class="score">${st.out ? '💀' : '❤️'.repeat(st.lives) + '🤍'.repeat(st.maxLives - st.lives)}</div>`;
    area.querySelector('.skjaw').innerHTML = Array.from({ length: TEETH }, (_, i) => {
      const a = (i / (TEETH - 1) - 0.5) * 2.4, x = 50 + Math.sin(a) * 42, y = 18 + (1 - Math.cos(a)) * 62;
      const down = st.pressed.includes(i), bad = st.bad === i;
      return `<button class="sktooth ${down ? 'down' : ''} ${bad ? 'bad' : ''}" data-i="${i}" style="left:${x}%;top:${y}%" ${down || !st.myTurn ? 'disabled' : ''}></button>`;
    }).join('') + `<div class="sktongue">${st.phase === 'bite' ? '🦈' : ''}</div>`;
    if (st.phase === 'bite' && this.bit !== st.pressed.length) { this.bit = st.pressed.length; ctx.vibrate([60, 40, 120]); }
    area.querySelector('.skhint').innerHTML = hint(st.out ? t('sk.youOut') : st.phase === 'bite' ? t('sk.snap') : st.myTurn ? t('sk.yourGo') : t('sk.wait', { name: st.turnName }));
  },
};
