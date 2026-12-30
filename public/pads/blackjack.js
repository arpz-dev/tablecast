import { hint } from './common.js';
import { cardHTML } from './cards.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="bjinfo"></div><div class="bjhand"></div><div class="bjbtns"></div><div class="bjhint"></div>';
    area.querySelector('.bjbtns').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      ctx.vibrate(20);
      ctx.send(b.dataset.n ? { t: 'act', a: 'bet', n: +b.dataset.n } : { t: 'act', a: b.dataset.a });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.bjinfo').innerHTML = `<div class="score">🪙 ${st.chips}${st.bet ? ` · ${t('bj.betX', { n: st.bet })}` : ''} · ${t('round', { n: st.round })}/${st.rounds}</div>`;
    const res = st.status && st.phase === 'result' ? `<div class="bjres ${st.delta > 0 ? 'good' : st.delta < 0 ? 'bad' : ''}">${t('bj.s.' + st.status)} ${st.delta > 0 ? '+' : ''}${st.delta || ''}</div>` : '';
    area.querySelector('.bjhand').innerHTML = !st.inRound ? `<div class="bigmsg">${t('bj.out')}</div>` : st.hand.length
      ? `<div class="bjdealer">${t('bj.dealerShows')} ${cardHTML(st.dealerUp)}</div><div class="bjcards">${st.hand.map(cardHTML).join('')}</div><div class="bjval">${st.value}</div>${res}`
      : '';
    let btns = '';
    if (st.phase === 'bet' && st.inRound && !st.bet) btns = `<div class="row2">${[10, 25, 50].map(n => `<button class="btn primary big" data-n="${n}" ${n > st.chips && n !== 10 ? 'disabled' : ''}>🪙 ${n}</button>`).join('')}</div>`;
    else if (st.phase === 'play' && st.myTurn) btns = `<div class="row2"><button class="btn primary big" data-a="hit">${t('bj.hit_')}</button><button class="btn ghost big" data-a="stand">${t('bj.stand_')}</button></div>` +
      (st.canDouble ? `<button class="btn ghost" data-a="double" style="width:100%;margin-top:10px">${t('bj.double_')}</button>` : '');
    area.querySelector('.bjbtns').innerHTML = btns;
    area.querySelector('.bjhint').innerHTML = hint(st.phase === 'bet' ? (st.bet ? t('bj.waitBets') : t('bj.placeBet')) : st.myTurn ? t('bj.goal') : t('waitTurn'));
  },
};
