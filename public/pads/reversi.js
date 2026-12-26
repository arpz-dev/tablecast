import { gridHTML, onGridTap, hint } from './common.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="rside"></div><div class="rboard"></div><div class="rhint"></div>';
    onGridTap(area.querySelector('.rboard'), i => {
      const st = this.st; if (!st?.myTurn) return;
      const s = (7 - Math.floor(i / 8)) * 8 + (i % 8);
      if (st.moves.includes(s)) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'place', i: s }); }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st;
    const side = st.side === 'b' ? '⚫ ' + ctx.t('blackS') : '⚪ ' + ctx.t('whiteS');
    area.querySelector('.rside').innerHTML = `<div class="score">${ctx.t('youPlay', { side })} · ⚫ ${st.count.b} – ⚪ ${st.count.w}</div>`;
    area.querySelector('.rboard').innerHTML = gridHTML(8, 8, i => {
      const s = (7 - Math.floor(i / 8)) * 8 + (i % 8), v = st.board[s];
      return { cls: [v ? 'd-' + v : '', st.moves.includes(s) ? 'tg' : '', st.last?.i === s ? 'last' : ''].join(' '), html: v ? '<i></i>' : '' };
    }, { cls: 'rvgrid' });
    area.querySelector('.rhint').innerHTML = hint(st.myTurn ? ctx.t('rv.tap') : ctx.t('waitTurn'));
  },
};
