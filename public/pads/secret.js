import { hint } from './common.js';
import { escH } from './kit.js';

// Secret Word: your own grid and an on-screen keyboard that remembers the colour of every letter.
const ROWS = { es: ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'], def: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'] };
export default {
  mount(area, ctx) {
    this.typed = ''; this.round = null;
    area.innerHTML = '<div class="kinfo"></div><div class="swgrid"></div><div class="swkeys"></div><div class="swhint"></div>';
    area.querySelector('.swkeys').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !this.st?.myTurn) return;
      const k = b.dataset.k; ctx.vibrate(8);
      if (k === 'del') this.typed = [...this.typed].slice(0, -1).join('');
      else if (k === 'ok') { if ([...this.typed].length === 5) { ctx.send({ t: 'act', a: 'guess', w: this.typed }); this.typed = ''; } else ctx.toast(ctx.t('sw.five')); }
      else if ([...this.typed].length < 5) this.typed += k.toLowerCase();
      this.draw(area, ctx);
    });
  },
  draw(area, ctx) {
    const st = this.st, rows = st.rows, cls = ['g0', 'g1', 'g2'];
    let h = '';
    for (let r = 0; r < 6; r++) {
      const row = rows[r], cur = !row && r === rows.length && st.myTurn ? [...this.typed] : null;
      h += '<div class="swrow">' + [0, 1, 2, 3, 4].map(i => row ? `<b class="${cls[row.c[i]]}">${escH([...row.w][i].toUpperCase())}</b>` : `<b class="${cur ? 'cur' : ''}">${cur?.[i] ? escH(cur[i].toUpperCase()) : ''}</b>`).join('') + '</div>';
    }
    area.querySelector('.swgrid').innerHTML = h;
    const best = {};
    for (const r of rows) [...r.w].forEach((ch, i) => { const u = ch.toUpperCase(); best[u] = Math.max(best[u] ?? -1, r.c[i]); });
    const kb = (ROWS[st.lang] || ROWS.def);
    area.querySelector('.swkeys').innerHTML = kb.map((line, li) => `<div>${li === 2 ? '<button data-k="ok" class="wide">✔</button>' : ''}${[...line].map(c => `<button data-k="${c}" class="${best[c] != null ? cls[best[c]] : ''}">${c}</button>`).join('')}${li === 2 ? '<button data-k="del" class="wide">⌫</button>' : ''}</div>`).join('');
    area.querySelector('.swhint').innerHTML = hint(st.answer ? ctx.t('sw.was', { w: st.answer.toUpperCase() }) : st.solved ? ctx.t('sw.youGot', { n: st.gain }) : rows.length >= 6 ? ctx.t('sw.out') : ctx.t('sw.hint'));
  },
  update(area, ctx) {
    const st = this.st = ctx.st;
    if (this.round !== st.round) { this.round = st.round; this.typed = ''; }
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${ctx.t('y.pts')}</span></div><div class="score">${ctx.t('round', { n: st.round })} / ${st.rounds}</div>`;
    this.draw(area, ctx);
  },
};
