import { hint } from './common.js';
import { cardHTML } from './cards.js';

// Hearts: the cards on the table so far, then your hand sorted by suit; only legal cards are lit.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="htinfo"></div><div class="httrick"></div><div class="hthand cardhand"></div><div class="hthint"></div>';
    area.querySelector('.hthand').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled || !this.st?.myTurn) return;
      const c = this.st.hand[+b.dataset.i]; ctx.vibrate(20); ctx.send({ t: 'act', a: 'play', c });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.htinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${t('ht.thisHand')}: ${st.taken}</div>`;
    area.querySelector('.httrick').innerHTML = st.trick.map(x => cardHTML(x.c)).join('') || '<span class="score">·</span>';
    area.querySelector('.hthand').innerHTML = st.hand.map((c, i) => `<button data-i="${i}" class="hc ${st.playable[i] ? 'ok' : ''}" ${st.playable[i] ? '' : 'disabled'}>${cardHTML(c)}</button>`).join('');
    area.querySelector('.hthint').innerHTML = hint(st.myTurn ? t('ht.hint') : t('waitTurn'));
  },
};
