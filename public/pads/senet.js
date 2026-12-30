import { hint } from './common.js';
import { cell, END, WATER, BEAUTY, REBIRTH, PAWNS } from '../games/senet.js';

// Senet: throw the four sticks, then pick which pawn to move. The board reads like the TV, square 1 at top left.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="urinfo"></div><div class="snboard"></div><div class="urbtns"></div><div class="urhint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('[data-a],[data-from]'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.a === 'roll') { ctx.vibrate(30); ctx.send({ t: 'act', a: 'roll' }); }
      else if (b.dataset.from != null) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'move', from: +b.dataset.from }); }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, me = st.side, op = me === 'a' ? 'b' : 'a';
    const done = s => st.pos[s].filter(p => p === END).length;
    area.querySelector('.urinfo').innerHTML = `<div class="score">${me === 'a' ? '⚪' : '⚫'} ${t('ur.you')} · 🏁 <b>${done(me)}/${PAWNS}</b></div><div class="score">${op === 'a' ? '⚪' : '⚫'} 🏁 ${done(op)}/${PAWNS}</div>`;
    const at = {}; for (const s of ['a', 'b']) st.pos[s].forEach(p => { if (p < END) at[p] = s; });
    const from = {}; for (const m of st.moves || []) from[m.from] = m;
    const sq = []; for (let p = 1; p <= 30; p++) { const [c, r] = cell(p); sq[r * 10 + c] = p; }
    area.querySelector('.snboard').innerHTML = sq.map(p => {
      const who = at[p], m = from[p], mark = p === WATER ? '〰' : p === BEAUTY ? '☥' : p === REBIRTH ? '𓋹' : '';
      return `<i class="${m ? 'to' : ''} ${p === WATER ? 'water' : ''}" ${m ? `data-from="${p}"` : ''}><small>${mark || p}</small>${who ? `<b class="${who === me ? 'mine' : 'their'} s-${who}"></b>` : ''}</i>`;
    }).join('');
    const sticks = st.sticks.map(d => `<span class="stk ${d ? 'on' : ''}"></span>`).join('');
    let btns = '';
    if (st.myTurn && st.roll == null) btns = `<button class="btn primary big" data-a="roll">🥢 ${t('sn.throw')}</button>`;
    else if (st.roll != null) btns = `<div class="urdice">${sticks} <b>${st.roll}</b></div>` + (st.myTurn ? st.moves.map(m => `<button class="btn ${m.hit || m.off ? 'primary' : 'ghost'}" data-from="${m.from}">${m.from} → ${m.off ? '🏁' : m.water ? '〰 ' + WATER : m.to}${m.hit ? ' ⇄' : ''}</button>`).join('') : '');
    area.querySelector('.urbtns').innerHTML = btns;
    area.querySelector('.urhint').innerHTML = hint(st.myTurn ? (st.roll == null ? t('sn.hintRoll') : t('sn.hintMove')) : t('waitTurn'));
  },
};
