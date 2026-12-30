import { hint } from './common.js';
import { KINDS, stallScore } from '../games/market.js';

// Your hand as big fruit cards: tap one to keep it (you can change your mind until everyone has picked).
// Below, your stall so far and what it is worth.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="mkinfo"></div><div class="mkhand"></div><div class="mkstall"></div><div class="mkhint"></div>';
    area.querySelector('.mkhand').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b || this.st?.phase !== 'pick') return;
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'pick', i: +b.dataset.i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    clearTimeout(this.timer); if (st.phase === 'pick' && st.pick == null) this.timer = setTimeout(() => ctx.rerender(), 1000);
    const secs = Math.ceil((st.left - (Date.now() - (this.at ||= Date.now()))) / 1000);
    area.querySelector('.mkinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${t('round', { n: st.round })} / ${st.rounds}${st.phase === 'score' ? ` · +${st.last}` : ''}</div>`;
    if (this.leftKey !== st.left) { this.leftKey = st.left; this.at = Date.now(); }
    area.querySelector('.mkhand').innerHTML = st.phase === 'pick' ? st.hand.map((k, i) => `<button data-i="${i}" class="mkcard ${st.pick === i ? 'sel' : ''}"><b>${KINDS[k]}</b><small>${t('mk.' + k)}</small></button>`).join('') : '';
    const counts = {}; st.stall.forEach(k => counts[k] = (counts[k] || 0) + 1);
    area.querySelector('.mkstall').innerHTML = `<div class="mkrow">${Object.entries(counts).map(([k, n]) => `<span>${KINDS[k]}×${n}</span>`).join('') || '·'}</div><div class="score">${t('mk.stall')}: ~${stallScore(st.stall, [st.stall])} ${t('y.pts')}</div>`;
    area.querySelector('.mkhint').innerHTML = hint(st.phase !== 'pick' ? t('mk.scoring') : st.pick != null ? t('mk.picked') : `${t('mk.hint')}${secs > 0 && secs < 30 ? ` · ⏱ ${secs}` : ''}`) + `<div class="mkrules">${t('mk.rules')}</div>`;
  },
};
