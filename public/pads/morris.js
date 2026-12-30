import { hint } from './common.js';
import { POINTS } from '../games/morris.js';

const IDX = {}; POINTS.forEach(([c, r], i) => { IDX[r * 7 + c] = i; });

// Tap a point to place; to move, tap one of your stones and then where it goes; after a mill, tap the stone to take.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="nminfo"></div><div class="nmboard"></div><div class="nmhint"></div>';
    area.querySelector('.nmboard').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); const st = this.st; if (!b || !st?.myTurn) return;
      const i = +b.dataset.i;
      if (st.removing) { if (st.removable.includes(i)) { ctx.vibrate(40); ctx.send({ t: 'act', a: 'remove', i }); } return; }
      if (st.phase === 'place') { if (!st.board[i]) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'move', from: null, to: i }); } return; }
      if (st.board[i] === st.side) { this.sel = this.sel === i ? null : i; return this.update(area, this.ctx); }
      if (this.sel != null && st.legal.some(m => m.from === this.sel && m.to === i)) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'move', from: this.sel, to: i }); this.sel = null; }
    });
  },
  update(area, ctx) {
    this.ctx = ctx;
    const st = this.st = ctx.st, t = ctx.t;
    if (!st.myTurn) this.sel = null;
    const count = s => st.board.filter(x => x === s).length, op = st.side === 'w' ? 'b' : 'w';
    area.querySelector('.nminfo').innerHTML = `<div class="score">${st.side === 'w' ? '⚪' : '⚫'} ${t('ur.you')}: ${count(st.side)} + ${st.hand[st.side]}</div><div class="score">${op === 'w' ? '⚪' : '⚫'} ${count(op)} + ${st.hand[op]}</div>`;
    const targets = new Set(st.legal.filter(m => st.phase === 'place' || m.from === this.sel).map(m => m.to));
    let h = '';
    for (let k = 0; k < 49; k++) {
      const i = IDX[k];
      if (i == null) { h += '<i></i>'; continue; }
      const v = st.board[i], cls = [v ? 's-' + v : '', this.sel === i ? 'sel' : '', st.myTurn && targets.has(i) ? 'to' : '', st.removing && st.removable.includes(i) ? 'take' : '', st.last?.to === i ? 'last' : ''].join(' ');
      h += `<button class="pt ${cls}" data-i="${i}"></button>`;
    }
    area.querySelector('.nmboard').innerHTML = h;
    area.querySelector('.nmhint').innerHTML = hint(!st.myTurn ? t('waitTurn') : st.removing ? t('nm.hintTake') : st.phase === 'place' ? t('nm.hintPlace') : st.phase === 'fly' ? t('nm.hintFly') : t('nm.hintMove'));
  },
};
