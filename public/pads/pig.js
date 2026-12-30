import { hint } from './common.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="pginfo"></div><div class="pgdie"></div><div class="pgbtns"></div><div class="pghint"></div>';
    area.querySelector('.pgbtns').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      ctx.vibrate(25); ctx.send({ t: 'act', a: b.dataset.a });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.pginfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>/ ${st.goal}</span></div><div class="score">${t('pig.pot')}: <b>${st.pot}</b></div>`;
    const spin = st.rollId !== this.rollId; this.rollId = st.rollId;
    area.querySelector('.pgdie').innerHTML = st.rollId ? ctx.dieHTML(st.die, spin) : '';
    area.querySelector('.pgbtns').innerHTML = `<div class="row2"><button class="btn primary big" data-a="roll" ${st.myTurn ? '' : 'disabled'}>🎲 ${t('pig.roll_')}</button><button class="btn ghost big" data-a="hold" ${st.myTurn && st.canHold ? '' : 'disabled'}>💰 ${t('pig.hold_', { n: st.pot })}</button></div>`;
    area.querySelector('.pghint').innerHTML = hint(st.myTurn ? t('pig.hint') : t('waitTurn'));
  },
};
