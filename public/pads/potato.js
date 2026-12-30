import { hint } from './common.js';

// Hot Potato: when you hold it, a quick sum and three answers; the right one throws the potato on.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="hptop"></div><div class="hpq"></div><div class="hpopts"></div><div class="hphint"></div>';
    area.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-i]'); if (!b || !this.st?.myTurn || b.disabled) return;
      e.preventDefault(); ctx.vibrate(20); ctx.send({ t: 'act', a: 'answer', i: +b.dataset.i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, mine = st.myTurn && st.q;
    area.querySelector('.hptop').innerHTML = `<div class="score">${st.out ? '💀' : '❤️'.repeat(st.lives) + '🤍'.repeat(st.maxLives - st.lives)}</div>`;
    area.querySelector('.hpq').innerHTML = mine ? `<div class="hpspud ${st.lock ? 'burn' : ''}">🥔</div><div class="hpsum">${st.q.text} = ?</div>` : `<div class="hpwait">🥔 ${st.phase === 'play' ? t('hp.has', { name: st.holderName }) : ''}</div>`;
    area.querySelector('.hpopts').innerHTML = mine ? st.q.opts.map((o, i) => `<button class="btn primary big" data-i="${i}" ${st.lock ? 'disabled' : ''}>${o}</button>`).join('') : '';
    if (st.lock) { clearTimeout(this.unlock); this.unlock = setTimeout(() => area.querySelectorAll('[data-i]').forEach(b => b.disabled = false), st.lock); }
    area.querySelector('.hphint').innerHTML = hint(st.out ? t('hp.outHint') : mine ? t(st.lock ? 'hp.burnt' : 'hp.quick') : t('hp.waitHint'));
  },
};
