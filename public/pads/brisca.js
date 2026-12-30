import { hint } from './common.js';
import { cardHTML } from './cards.js';
import { PALO_SYM } from '../games/spanish.js';

// Brisca: the trump, the cards on the table and your three cards - tap one to play it.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="brtop"></div><div class="httrick"></div><div class="cardhand"></div><div class="brhint"></div>';
    area.querySelector('.cardhand').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; ctx.vibrate(20); area.querySelectorAll('.hc').forEach(x => x.disabled = true); ctx.send({ t: 'act', a: 'play', i: +b.dataset.i }); });
  },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t;
    area.querySelector('.brtop').innerHTML = `<div class="ppbig"><b>${st.pts}</b><span>${t('y.pts')}</span></div><div class="score">${t('br.trump')}: ${st.trumpCard ? cardHTML(st.trumpCard) : PALO_SYM[st.trump]} · 🂠 ${st.stock}</div>`;
    area.querySelector('.httrick').innerHTML = st.trick.map(cardHTML).join('') || `<span class="score">${t('br.empty')}</span>`;
    area.querySelector('.cardhand').innerHTML = st.hand.map((c, i) => `<button class="hc ${st.myTurn ? 'ok' : ''}" data-i="${i}" ${st.myTurn ? '' : 'disabled'}>${cardHTML(c)}</button>`).join('');
    area.querySelector('.brhint').innerHTML = hint(st.myTurn ? t('br.hint') : t('waitTurn'));
  },
};
