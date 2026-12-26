import { gridHTML, onGridTap, hint } from './common.js';
const N = 10;

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="bsinfo"></div><div class="bsenemy"></div><div class="bshint"></div><div class="lbl bsown-l"></div><div class="bsown"></div>';
    onGridTap(area.querySelector('.bsenemy'), i => {
      const st = this.st; if (!st?.myTurn || st.myShots[i]) return;
      ctx.vibrate(25); ctx.send({ t: 'act', a: 'fire', i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const sunk = new Set(st.enemySunk.flatMap(s => s.cells));
    area.querySelector('.bsinfo').innerHTML = `<div class="score">${t('bs.enemyLeft', { n: st.left })}${st.teammates.length > 1 ? ' · ' + st.teammates.map(ctx.esc).join(', ') : ''}</div>`;
    area.querySelector('.bsenemy').innerHTML = gridHTML(N, N, i => {
      const k = st.myShots[i];
      return { cls: [k ? 's-' + k : '', sunk.has(i) ? 'sunk' : '', st.myTurn && !k ? 'ok' : '', st.last?.side === st.side && st.last.i === i ? 'last' : ''].join(' ') };
    }, { cls: 'bsgrid' });
    area.querySelector('.bshint').innerHTML = hint(st.myTurn ? t('bs.tap') : t('waitTurn'));
    area.querySelector('.bsown-l').textContent = t('bs.yourFleet');
    const ships = new Map(); st.fleet.forEach(s => s.cells.forEach(c => ships.set(c, s)));
    area.querySelector('.bsown').innerHTML = gridHTML(N, N, i => {
      const s = ships.get(i), k = st.theirShots[i];
      return { cls: [s ? (s.sunk ? 'ship sunk' : 'ship') : '', k === 'hit' ? 's-hit' : k === 'miss' ? 's-miss' : ''].join(' ') };
    }, { cls: 'bsgrid small' });
  },
};
