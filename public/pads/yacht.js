import { hint } from './common.js';
const CATS = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'three', 'four', 'full', 'small', 'large', 'yacht', 'chance'];

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="ydice"></div><div class="yroll"></div><div class="ycats"></div>';
    area.addEventListener('click', e => {
      const st = this.st; if (!st?.myTurn) return;
      const die = e.target.closest('[data-k]'), cat = e.target.closest('[data-cat]'), roll = e.target.closest('.yrollbtn');
      if (die && st.rollsLeft < 3) { ctx.vibrate(10); ctx.send({ t: 'act', a: 'hold', k: Number(die.dataset.k) }); }
      if (roll && st.rollsLeft > 0) { ctx.vibrate(30); ctx.send({ t: 'act', a: 'roll' }); }
      if (cat && st.options && cat.dataset.cat in st.options) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'score', cat: cat.dataset.cat }); }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const rolled = st.rollsLeft < 3;
    area.querySelector('.ydice').innerHTML = st.dice.map((d, i) =>
      `<button class="ydie ${st.held[i] ? 'held' : ''} ${rolled ? '' : 'blank'}" data-k="${i}">${ctx.dieHTML(rolled ? d : 0, false)}<span>${st.held[i] ? t('y.held') : ''}</span></button>`).join('');
    area.querySelector('.yroll').innerHTML = st.myTurn
      ? `<button class="btn primary big yrollbtn" ${st.rollsLeft ? '' : 'disabled'}>🎲 ${t('rollDie')} · ${t('y.rollsLeft', { n: st.rollsLeft })}</button>${hint(rolled ? t('y.hint') : '')}`
      : hint(t('waitTurn'));
    area.querySelector('.ycats').innerHTML = `<div class="lbl">${t('round', { n: Math.min(st.round, 13) })} / 13 · ${st.total} ${t('y.pts')}</div><div class="ylist">` + CATS.map(c => {
      const done = st.sheet[c] != null, opt = st.options?.[c];
      return `<button data-cat="${c}" class="${done ? 'done' : ''} ${opt != null ? 'opt' + (opt > 0 ? ' pos' : '') : ''}"><span>${t('y.c.' + c)}</span><b>${done ? st.sheet[c] : opt != null ? '+' + opt : ''}</b></button>`;
    }).join('') + `</div><div class="phint">${t('y.bonus')}: ${st.bonus ? '+35' : `${st.upper}/63`}</div>`;
  },
};
