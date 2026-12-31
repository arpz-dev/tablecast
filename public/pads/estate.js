import { hint } from './common.js';
import { GROUPS } from '../games/estate.js';

// City for Sale: your money and plots, then the button for this moment: roll, buy or pass, build houses, end turn.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="estop"></div><div class="esmain"></div><div class="esmine"></div><div class="eshint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled || !this.st?.myTurn) return;
      ctx.vibrate(20); ctx.send({ t: 'act', a: b.dataset.a, i: +b.dataset.i || 0 });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const plot = (g, extra = '') => `<span class="esplot" style="background:${GROUPS[g]}">${extra}</span>`;
    area.querySelector('.estop').innerHTML = `<div class="esmoney">💰 ${st.money}</div><div class="score">${t('ct.round', { n: st.round, m: st.rounds })} · 🏦 ${st.pot}</div>`;
    let h = '';
    if (st.out) h = `<div class="wait">💸 ${t('ct.youOut')}</div>`;
    else if (!st.myTurn) h = `<div class="wait">${t('ct.waiting', { name: st.turnName })}</div>`;
    else if (st.phase === 'roll') h = `<button class="btn primary big" data-a="roll">🎲🎲 ${t('ct.roll')}</button>`;
    else if (st.phase === 'buy') h = `<div class="esoffer">${plot(GROUPS.indexOf(st.color))}<b>${t('ct.buyQ', { n: st.price })}</b></div><div class="row2"><button class="btn primary big" data-a="buy">✔ ${t('ct.buy')}</button><button class="btn ghost big" data-a="skip">✖ ${t('ct.skip')}</button></div>`;
    else h = (st.build.length ? `<h4>${t('ct.buildQ')}</h4><div class="esbuild">${st.build.map(b => `<button class="btn ghost" data-a="build" data-i="${b.i}">${plot(b.g, '🏠'.repeat(b.h))} +🏠 ${b.cost}</button>`).join('')}</div>` : '') + `<button class="btn primary big" data-a="end">✔ ${t('ct.end')}</button>`;
    area.querySelector('.esmain').innerHTML = h;
    area.querySelector('.esmine').innerHTML = st.mine.length ? `<h4>${t('ct.mine')}</h4><div class="esplots">${st.mine.map(m => `<span class="esmy">${plot(m.g, '🏠'.repeat(m.h))}<small>${m.rent}</small></span>`).join('')}</div>` : '';
    area.querySelector('.eshint').innerHTML = hint(st.myTurn ? t('ct.hint') : '');
  },
};
