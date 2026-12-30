import { hint } from './common.js';

// Your six pits along the bottom (left to right in sowing order), the rival's row upside down above them.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="mcboard"></div><div class="mchint"></div>';
    area.querySelector('.mcboard').addEventListener('click', e => {
      const b = e.target.closest('[data-pit]'); if (!b) return;
      const pit = +b.dataset.pit, st = this.st;
      if (!st?.myTurn || !st.moves.includes(pit)) return;
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'sow', pit });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, b = st.board;
    const mine = st.side === 'a' ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
    const theirs = mine.map(i => 12 - i);
    const myStore = st.side === 'a' ? 6 : 13, theirStore = st.side === 'a' ? 13 : 6;
    const seeds = n => `<i>${'•'.repeat(Math.min(n, 12))}</i><b>${n}</b>`;
    area.querySelector('.mcboard').innerHTML =
      `<div class="mcstore them">${seeds(b[theirStore])}</div>` +
      `<div class="mcrows"><div class="mcrow them">${theirs.map(i => `<div class="mcpit">${seeds(b[i])}</div>`).join('')}</div>` +
      `<div class="mcrow">${mine.map(i => `<button class="mcpit ${st.myTurn && st.moves.includes(i) ? 'ok' : ''} ${st.last?.pit === i ? 'last' : ''}" data-pit="${i}">${seeds(b[i])}</button>`).join('')}</div></div>` +
      `<div class="mcstore">${seeds(b[myStore])}</div>`;
    area.querySelector('.mchint').innerHTML = hint(st.myTurn ? t('mc.tap') : t('waitTurn')) + `<div class="phint">${t('mc.rules')}</div>`;
  },
};
