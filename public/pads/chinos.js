import { hint } from './common.js';

// Chinos: first hide 0-3 coins in your fist, then say your number when it is your turn.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="chtop"></div><div class="chbtns"></div><div class="chhint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button[data-n]'); if (!b || b.disabled || !this.st?.myTurn) return;
      ctx.vibrate(25); ctx.send({ t: 'act', a: this.st.phase === 'hide' ? 'hide' : 'guess', n: +b.dataset.n });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.chtop').innerHTML = st.out ? `<div class="ppbig"><b>😎</b><span>${t('ch.safe')}</span></div>`
      : `<div class="score">✊ ${st.hide == null ? '?' : '🪙'.repeat(st.hide) || '0'}${st.said.length ? ` · ${t('ch.saidList')}: <b>${st.said.join(', ')}</b>` : ''}</div>`;
    let h = '';
    if (st.myTurn && st.phase === 'hide') h = [0, 1, 2, 3].map(n => `<button class="btn primary big chc" data-n="${n}">${n ? '🪙'.repeat(n) : '✊'}<br><b>${n}</b></button>`).join('');
    else if (st.myTurn && st.phase === 'guess') for (let n = 0; n <= st.max; n++) h += `<button class="btn ${st.said.includes(n) ? 'ghost' : 'primary'} chn" data-n="${n}" ${st.said.includes(n) ? 'disabled' : ''}>${n}</button>`;
    area.querySelector('.chbtns').innerHTML = h;
    area.querySelector('.chbtns').className = 'chbtns ' + (st.phase === 'guess' ? 'grid' : '');
    area.querySelector('.chhint').innerHTML = hint(st.out ? t('ch.safeHint') : st.myTurn ? t(st.phase === 'hide' ? 'ch.hintHide' : 'ch.hintGuess') : t('waitTurn'));
  },
};
