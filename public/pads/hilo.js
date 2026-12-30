import { hint } from './common.js';
import { cardHTML } from './cards.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="hlinfo"></div><div class="hlcard"></div><div class="hlbtns"></div><div class="hlhint"></div>';
    area.querySelector('.hlbtns').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      ctx.vibrate(25); ctx.send({ t: 'act', a: 'guess', g: b.dataset.g });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.hlinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${t('hl.card')} ${st.n}/${st.cards}${st.streak >= 2 ? ` · 🔥 ${st.streak}` : ''}</div>`;
    area.querySelector('.hlcard').innerHTML = cardHTML(st.card);
    const g = st.guess, open = st.phase === 'guess';
    area.querySelector('.hlbtns').innerHTML = `<button class="btn big ${g === 'hi' ? 'primary' : 'ghost'}" data-g="hi" ${st.myTurn ? '' : 'disabled'}>⬆ ${t('hl.higher')}</button><button class="btn big ${g === 'lo' ? 'primary' : 'ghost'}" data-g="lo" ${st.myTurn ? '' : 'disabled'}>⬇ ${t('hl.lower')}</button>`;
    area.querySelector('.hlhint').innerHTML = hint(open ? (g ? t('hl.locked') : t('hl.hint')) : st.right ? '✅ ' + t('hl.right') : st.right === false ? '❌ ' + t('hl.wrong') : '·');
  },
};
