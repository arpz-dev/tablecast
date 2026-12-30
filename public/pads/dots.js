import { hint } from './common.js';

// The grid of dots with every free line tappable; closed boxes take the colour of whoever closed them.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="dbinfo"></div><div class="dbboard"></div><div class="dbhint"></div>';
    area.querySelector('.dbboard').addEventListener('click', e => {
      const b = e.target.closest('[data-id]'); if (!b || !this.st?.myTurn || b.classList.contains('on')) return;
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'line', id: b.dataset.id });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, R = st.R, C = st.C, col = st.colors;
    area.querySelector('.dbinfo').innerHTML = `<div class="ppbig"><b>${st.boxes}</b><span>▢</span></div>`;
    let h = '';
    for (let r = 0; r <= 2 * R; r++) for (let c = 0; c <= 2 * C; c++) {
      if (r % 2 === 0 && c % 2 === 0) h += '<i class="dot"></i>';
      else if (r % 2 === 0) { const p = st.h[r / 2][(c - 1) / 2], id = `h:${r / 2}:${(c - 1) / 2}`; h += `<button class="hl ${p != null ? 'on' : ''} ${st.last?.id === id ? 'last' : ''}" data-id="${id}" ${p != null ? `style="--c:${col[p]}"` : ''}></button>`; }
      else if (c % 2 === 0) { const p = st.v[(r - 1) / 2][c / 2], id = `v:${(r - 1) / 2}:${c / 2}`; h += `<button class="vl ${p != null ? 'on' : ''} ${st.last?.id === id ? 'last' : ''}" data-id="${id}" ${p != null ? `style="--c:${col[p]}"` : ''}></button>`; }
      else { const p = st.box[(r - 1) / 2][(c - 1) / 2]; h += `<i class="bx" ${p != null ? `style="background:${col[p]}"` : ''}></i>`; }
    }
    const el = area.querySelector('.dbboard');
    el.style.gridTemplateColumns = Array.from({ length: 2 * C + 1 }, (_, k) => k % 2 ? '1fr' : '14px').join(' ');
    el.style.gridTemplateRows = Array.from({ length: 2 * R + 1 }, (_, k) => k % 2 ? '1fr' : '14px').join(' ');
    el.style.aspectRatio = `${C} / ${R}`;
    el.innerHTML = h;
    area.querySelector('.dbhint').innerHTML = hint(st.myTurn ? t('db.hint') : t('waitTurn'));
  },
};
