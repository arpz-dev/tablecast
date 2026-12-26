import { gridHTML, onGridTap, hint } from './common.js';
const W = 7, H = 6;

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="c4side"></div><div class="c4"></div><div class="c4hint"></div>';
    onGridTap(area.querySelector('.c4'), i => {
      const st = this.st; if (!st?.myTurn) return;
      const c = i % W;
      if (!st.cols.includes(c)) return;
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'drop', c });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st;
    const name = st.side === 'r' ? '🔴 ' + ctx.t('red') : '🟡 ' + ctx.t('yellow');
    area.querySelector('.c4side').innerHTML = `<div class="score">${ctx.t('youPlay', { side: name })}${st.teammates.length > 1 ? ' · ' + st.teammates.map(ctx.esc).join(', ') : ''}</div>`;
    // the grid is drawn top row first
    area.querySelector('.c4').innerHTML = gridHTML(W, H, i => {
      const c = i % W, r = H - 1 - Math.floor(i / W), v = st.grid[r * W + c];
      const win = st.line?.includes(r * W + c);
      return { cls: [v ? 'd-' + v : '', st.myTurn && st.cols.includes(c) ? 'ok' : '', win ? 'win' : '', st.last && st.last.c === c && st.last.r === r ? 'last' : ''].join(' ') };
    }, { cls: 'c4grid' });
    area.querySelector('.c4hint').innerHTML = hint(st.myTurn ? ctx.t('k.tap') : ctx.t('waitTurn'));
  },
};
