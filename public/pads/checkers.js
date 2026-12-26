import { gridHTML, onGridTap, hint } from './common.js';

// tap one of your pieces, then a highlighted square
export default {
  mount(area, ctx) {
    this.sel = null;
    area.innerHTML = '<div class="cside"></div><div class="cboard"></div><div class="chint"></div>';
    onGridTap(area.querySelector('.cboard'), i => {
      const st = this.st; if (!st?.myTurn) return;
      const s = this.cellToSq(i);
      const targets = this.sel != null ? st.moves.filter(m => m[0] === this.sel).map(m => m[1]) : [];
      if (targets.includes(s)) { ctx.send({ t: 'act', a: 'move', from: this.sel, to: s }); this.sel = null; ctx.vibrate(20); return; }
      this.sel = st.moves.some(m => m[0] === s) ? (this.sel === s ? null : s) : null;
      ctx.rerender();
    });
  },
  cellToSq(i) { const row = Math.floor(i / 8), col = i % 8; const flip = this.st.side === 'b'; const r = flip ? row : 7 - row, c = flip ? 7 - col : col; return r * 8 + c; },
  update(area, ctx) {
    const st = this.st = ctx.st;
    if (!st.myTurn) this.sel = null;
    const targets = this.sel != null ? st.moves.filter(m => m[0] === this.sel).map(m => m[1]) : [];
    const movable = new Set(st.moves.map(m => m[0]));
    const side = st.side === 'w' ? '⚪ ' + ctx.t('whiteS') : '🔴 ' + ctx.t('ck.reds');
    area.querySelector('.cside').innerHTML = `<div class="score">${ctx.t('youPlay', { side })}${st.teammates.length > 1 ? ' · ' + st.teammates.map(ctx.esc).join(', ') : ''}</div>`;
    area.querySelector('.cboard').innerHTML = gridHTML(8, 8, i => {
      const s = this.cellToSq(i), r = s >> 3, c = s & 7, p = st.board[s];
      const cls = [(r + c) % 2 ? 'dk' : 'lt', p ? 'pc-' + p[0] : '', p && p[1] === 'K' ? 'king' : '', s === this.sel ? 'sel' : '',
        targets.includes(s) ? 'tg' : '', st.myTurn && movable.has(s) ? 'mv' : '', st.last && (st.last.from === s || st.last.to === s) ? 'last' : ''].join(' ');
      return { cls, html: p ? '<i></i>' : '' };
    }, { cls: 'ckgrid' });
    area.querySelector('.chint').innerHTML = hint(st.myTurn ? ctx.t(this.sel != null ? 'ck.pickTo' : 'ck.pickFrom') : ctx.t('waitTurn'));
  },
};
