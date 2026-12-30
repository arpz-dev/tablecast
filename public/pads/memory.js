import { gridHTML, onGridTap, hint } from './common.js';
const SYMBOLS = ['🍎', '🐶', '🚀', '⚽', '🎸', '🌵', '🍕', '🦋', '🎈', '🐙', '🌙', '🍩'];

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="mminfo"></div><div class="mm"></div><div class="mmhint"></div>';
    onGridTap(area.querySelector('.mm'), i => {
      const st = this.st, c = st?.cards[i]; if (!st?.myTurn || !c || c.owner || c.v != null) return;
      ctx.vibrate(15); ctx.send({ t: 'act', a: 'flip', i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.mminfo').innerHTML = `<div class="score">${st.pairs} ${t('mm.pairs')}</div>`;
    area.querySelector('.mm').innerHTML = gridHTML(6, 4, i => {
      const c = st.cards[i];
      return { cls: c.owner ? 'gone' : c.v != null ? 'up' : st.myTurn ? 'ok' : '', html: c.v != null ? SYMBOLS[c.v] : '' };
    }, { cls: 'mmgrid' });
    area.querySelector('.mmhint').innerHTML = hint(st.myTurn ? t('mm.tap') : t('waitTurn'));
  },
};
