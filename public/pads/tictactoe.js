import { gridHTML, onGridTap, hint } from './common.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="t3side"></div><div class="t3"></div><div class="t3hint"></div>';
    onGridTap(area.querySelector('.t3'), i => {
      const st = this.st; if (!st?.myTurn || st.board[i]) return;
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'place', i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const mark = s => s === 'x' ? '✖' : '◯';
    area.querySelector('.t3side').innerHTML = `<div class="score">${t('youPlay', { side: `${mark(st.side)} ${t('t3.' + st.side)}` })} · ✖ ${st.wins.x} – ${st.wins.o} ◯</div>`;
    area.querySelector('.t3').innerHTML = gridHTML(3, 3, i => {
      const v = st.board[i];
      return { cls: [v ? 't-' + v : '', st.myTurn && !v ? 'ok' : '', st.line?.includes(i) ? 'win' : ''].join(' '), html: v ? mark(v) : '' };
    }, { cls: 't3grid' });
    area.querySelector('.t3hint').innerHTML = hint(st.myTurn ? t('t3.tap') : t('waitTurn'));
  },
};
