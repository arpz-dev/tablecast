import { hint } from './common.js';
import { cardHTML } from './cards.js';

// Cinquillo: your hand, with the cards you can put down lit up; a pass button when there is none.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="cqtop score"></div><div class="cardhand cqhand"></div><div class="cqpass"></div><div class="cqhint"></div>';
    area.addEventListener('click', e => {
      if (!this.st?.myTurn) return;
      const c = e.target.closest('.hc[data-i]');
      if (c && !c.disabled) { ctx.vibrate(20); return ctx.send({ t: 'act', a: 'play', i: +c.dataset.i }); }
      if (e.target.closest('.cqpassbtn')) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'pass' }); }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, legal = new Set(st.legal);
    area.querySelector('.cqtop').innerHTML = `🂠 <b>${st.hand.length}</b> ${t('cq.left')}`;
    area.querySelector('.cqhand').innerHTML = st.hand.map((c, i) => `<button class="hc ${legal.has(i) ? 'ok' : 'dim'}" data-i="${i}" ${legal.has(i) ? '' : 'disabled'}>${cardHTML(c)}</button>`).join('');
    area.querySelector('.cqpass').innerHTML = st.myTurn && !st.legal.length ? `<button class="btn primary big cqpassbtn">🙅 ${t('cq.passBtn')}</button>` : '';
    area.querySelector('.cqhint').innerHTML = hint(st.myTurn ? t(st.legal.length ? 'cq.hint' : 'cq.none') : t('waitTurn'));
  },
};
