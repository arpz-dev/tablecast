import { hint } from './common.js';
import { N } from '../games/gomoku.js';

// The board is small on a phone: the first tap shows where the stone would go, a second tap on it places it.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="gminfo"></div><div class="gmboard"></div><div class="gmhint"></div>';
    area.querySelector('.gmboard').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'), st = this.st; if (!b || !st?.myTurn) return;
      const i = +b.dataset.i; if (st.board[i]) return;
      if (this.pick === i) { ctx.vibrate(25); ctx.send({ t: 'act', a: 'place', i }); this.pick = null; }
      else { this.pick = i; this.update(area, this.ctx); }
    });
  },
  update(area, ctx) {
    this.ctx = ctx;
    const st = this.st = ctx.st, t = ctx.t;
    if (!st.myTurn) this.pick = null;
    area.querySelector('.gminfo').innerHTML = `<div class="score">${t('ur.you')}: ${st.side === 'b' ? '⚫ ' + t('black') : '⚪ ' + t('white')}</div>`;
    const line = new Set(st.line || []);
    let h = '';
    for (let i = 0; i < N * N; i++) { const v = st.board[i]; h += `<button data-i="${i}" class="${v ? 's-' + v : ''} ${this.pick === i ? 'pick s-' + st.side : ''} ${st.last?.i === i ? 'last' : ''} ${line.has(i) ? 'win' : ''}"></button>`; }
    area.querySelector('.gmboard').innerHTML = h;
    area.querySelector('.gmhint').innerHTML = hint(st.myTurn ? (this.pick != null ? t('gm.confirm') : t('gm.hint')) : t('waitTurn'));
  },
};
