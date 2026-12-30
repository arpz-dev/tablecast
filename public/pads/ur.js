import { hint } from './common.js';
import { cell, END, ROSETTES } from '../games/ur.js';

// Throw the four dice, then pick which piece to move (the board shows your row at the bottom).
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="urinfo"></div><div class="urboard"></div><div class="urbtns"></div><div class="urhint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.a === 'roll') { ctx.vibrate(30); ctx.send({ t: 'act', a: 'roll' }); }
      if (b.dataset.from != null) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'move', from: +b.dataset.from }); }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, me = st.side, op = me === 'a' ? 'b' : 'a';
    const home = s => st.pos[s].filter(p => p === 0).length, done = s => st.pos[s].filter(p => p === END).length;
    area.querySelector('.urinfo').innerHTML = `<div class="score">${me === 'a' ? '⚪' : '⚫'} ${t('ur.you')} · 🏠 ${home(me)} · 🏁 <b>${done(me)}/7</b></div><div class="score">${op === 'a' ? '⚪' : '⚫'} 🏁 ${done(op)}/7</div>`;
    // board: 3 rows x 8 cols, my row at the bottom
    const at = {}; for (const s of ['a', 'b']) st.pos[s].forEach(p => { if (p > 0 && p < END) { const [c, r] = cell(s, p); at[r * 8 + c] = s; } });
    const moveTo = {}; for (const m of st.moves || []) if (m.to < END) { const [c, r] = cell(me, m.to); moveTo[r * 8 + c] = m.from; }
    const rows = me === 'a' ? [2, 1, 0] : [0, 1, 2];
    let h = '';
    for (const r of rows) for (let c = 0; c < 8; c++) {
      const gap = r !== 1 && (c === 4 || c === 5);
      const p = r === 1 ? c + 5 : c < 4 ? 4 - c : 20 - c;
      const k = r * 8 + c, who = at[k];
      h += gap ? '<i class="gap"></i>' : `<i class="${ROSETTES.has(p) ? 'ros' : ''} ${moveTo[k] != null ? 'to' : ''}">${who ? `<b class="${who === me ? 'mine' : 'their'} s-${who}"></b>` : ''}</i>`;
    }
    area.querySelector('.urboard').innerHTML = h;
    const dice = st.dice.map(d => `<span class="tri ${d ? 'on' : ''}"></span>`).join('');
    let btns = '';
    if (st.myTurn && st.roll == null) btns = `<button class="btn primary big" data-a="roll">🎲 ${t('ur.throw')}</button>`;
    else if (st.myTurn) btns = `<div class="urdice">${dice} <b>${st.roll}</b></div>` + st.moves.map(m => `<button class="btn ${m.hit || m.rosette ? 'primary' : 'ghost'}" data-from="${m.from}">${m.from === 0 ? t('ur.enter') : t('ur.sq', { n: m.from })} → ${m.to === END ? '🏁' : t('ur.sq', { n: m.to })}${m.hit ? ' 💥' : ''}${m.rosette ? ' ✿' : ''}</button>`).join('');
    else btns = st.roll != null ? `<div class="urdice">${dice} <b>${st.roll}</b></div>` : '';
    area.querySelector('.urbtns').innerHTML = btns;
    area.querySelector('.urhint').innerHTML = hint(st.myTurn ? (st.roll == null ? t('ur.hintRoll') : t('ur.hintMove')) : t('waitTurn'));
  },
};
