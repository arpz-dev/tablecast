import { hint } from './common.js';
import { TAPAS } from '../games/tapas.js';

// Tapas Round: tap the tapa you want to keep; the rest go to your left when everyone has picked.
export const tapaHTML = (k, t, cls = '') => { const x3 = k.endsWith('*'), key = k.replace('*', ''), d = TAPAS[key]; return `<span class="tpcard tp-${key} ${cls}"><i>${d.e}</i><b>${t('tp.' + key)}</b>${x3 ? '<em>×3</em>' : ''}</span>`; };
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="tptop"></div><div class="tphand"></div><div class="tpplayed"></div><div class="tphint"></div>';
    area.addEventListener('click', e => {
      const st = this.st; if (!st) return;
      const b = e.target.closest('[data-i]'); if (b && st.myTurn) { ctx.vibrate(20); return ctx.send({ t: 'act', a: 'pick', i: +b.dataset.i }); }
      if (e.target.closest('[data-a=undo]')) ctx.send({ t: 'act', a: 'undo' });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.tptop').innerHTML = `<div class="score">⭐ ${st.score} · ${t('tp.roundN', { n: st.round, m: st.rounds })} · 🍮 ${st.flan}</div>`;
    area.querySelector('.tphand').innerHTML = st.phase === 'pick' ? st.hand.map((k, i) => `<button class="tpbtn ${st.pick === i ? 'sel' : ''}" data-i="${i}" ${st.myTurn ? '' : 'disabled'}>${tapaHTML(k, t)}</button>`).join('')
      + (st.pick != null ? `<button class="btn ghost small" data-a="undo">↺ ${t('tp.change')}</button>` : '') : `<div class="wait">${t('tp.scored', { n: st.last })}</div>`;
    area.querySelector('.tpplayed').innerHTML = st.played.length ? `<h4>${t('tp.yourTable')}</h4><div class="tprow">${st.played.map(k => tapaHTML(k, t, 'mini')).join('')}</div>` : '';
    area.querySelector('.tphint').innerHTML = hint(st.phase !== 'pick' ? '' : st.myTurn ? t('tp.hint') : t('tp.waitOthers'));
  },
};
