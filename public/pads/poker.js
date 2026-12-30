import { hint } from './common.js';
import { cardHTML } from './cards.js';

// Texas Hold'em: your two cards, the board, and fold / check-call / raise (with a quick choice of raise sizes).
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="pktop"></div><div class="pkboard"></div><div class="pkhole"></div><div class="pkbtns"></div><div class="pkhint"></div>';
    area.querySelector('.pkbtns').addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      ctx.vibrate(20); area.querySelectorAll('.pkbtns button').forEach(x => x.disabled = true);
      ctx.send({ t: 'act', a: b.dataset.a, to: b.dataset.to ? +b.dataset.to : undefined });
    });
  },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t;
    area.querySelector('.pktop').innerHTML = `<div class="ppbig"><b>${st.chips}</b><span>🪙</span></div><div class="score">${t('pk.pot')}: ${st.pot}${st.hand != null ? ` · ${t('pk.h' + st.hand)}` : ''}</div>`;
    area.querySelector('.pkboard').innerHTML = [0, 1, 2, 3, 4].map(i => st.board[i] ? cardHTML(st.board[i]) : '<span class="pcard slot"></span>').join('');
    area.querySelector('.pkhole').innerHTML = st.out ? `<span class="score">${t('pk.out')}</span>` : st.hole.map(cardHTML).join('') + (st.folded ? `<div class="score">${t('pk.folded')}</div>` : '');
    let h = '';
    if (st.myTurn) {
      const sizes = [...new Set([st.minTo, Math.round(st.current + st.pot / 2), st.current + st.pot].filter(v => v >= st.minTo && v < st.maxTo))].slice(0, 3);
      h = `<button class="btn" data-a="fold">✋ ${t('pk.foldBtn')}</button>` +
        (st.toCall ? `<button class="btn primary" data-a="call">📞 ${t('pk.callBtn', { n: st.toCall })}</button>` : `<button class="btn primary" data-a="check">👌 ${t('pk.checkBtn')}</button>`) +
        sizes.map(v => `<button class="btn" data-a="raise" data-to="${v}">⬆ ${v}</button>`).join('') + `<button class="btn danger" data-a="allin">🔥 ${t('pk.allinBtn', { n: st.maxTo })}</button>`;
    }
    area.querySelector('.pkbtns').innerHTML = h;
    area.querySelector('.pkhint').innerHTML = hint(st.myTurn ? (st.toCall ? t('pk.toCall', { n: st.toCall }) : t('pk.hint')) : st.phase === 'show' ? '🃏' : t('waitTurn'));
  },
};
