import { hint } from './common.js';

// Tile Rummy: tap tiles on your rack to pick them, then lay them as a new set or tap a set on the table to add them.
// "Undo" puts back what you did this turn; "Done" ends it (or draws a tile if you laid nothing).
export const TCOL = ['#d62839', '#1d6fe0', '#e08a00', '#1b1b22'];
export const tileHTML = ([n, c], cls = '') => `<span class="rtile ${cls}" style="color:${TCOL[c]}">${n || '☺'}</span>`;
export default {
  mount(area, ctx) {
    this.sel = new Set();
    area.innerHTML = '<div class="trtop"></div><div class="trtable"></div><div class="trrack"></div><div class="trbtns"></div><div class="trhint"></div>';
    area.addEventListener('click', e => {
      if (!this.st?.myTurn) return;
      const tile = e.target.closest('[data-id]'), set = e.target.closest('[data-k]'), b = e.target.closest('[data-a]');
      if (tile) { const id = +tile.dataset.id; this.sel.has(id) ? this.sel.delete(id) : this.sel.add(id); ctx.vibrate(8); return this.update(area, this.ctx); }
      const ids = [...this.sel];
      if (set && ids.length) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'add', k: +set.dataset.k, ids }); this.sel.clear(); return; }
      if (!b) return;
      ctx.vibrate(20);
      if (b.dataset.a === 'lay') { if (!ids.length) return; ctx.send({ t: 'act', a: 'lay', ids }); this.sel.clear(); }
      else ctx.send({ t: 'act', a: b.dataset.a });
    });
  },
  update(area, ctx) {
    this.ctx = ctx; const st = this.st = ctx.st, t = ctx.t;
    const have = new Set(st.rack.map(x => x.id)); for (const id of [...this.sel]) if (!have.has(id)) this.sel.delete(id);
    area.querySelector('.trtop').innerHTML = `<div class="score">🀫 ${st.rack.length} · ${t('tr.pool')} ${st.pool}${st.myTurn && !st.melded ? ` · ${t('tr.points')} ${st.laid}/30` : ''}</div>`;
    area.querySelector('.trtable').innerHTML = st.table.length ? st.table.map((s, k) => `<button class="trset" data-k="${k}">${s.map(x => tileHTML(x, 'sm')).join('')}</button>`).join('') : `<div class="phint">${t('tr.empty')}</div>`;
    area.querySelector('.trrack').innerHTML = st.rack.map(x => `<button class="trt ${this.sel.has(x.id) ? 'sel' : ''}" data-id="${x.id}">${tileHTML([x.n, x.c])}</button>`).join('');
    area.querySelector('.trbtns').innerHTML = st.myTurn ? `<div class="row2"><button class="btn primary" data-a="lay" ${this.sel.size >= 3 ? '' : 'disabled'}>＋ ${t('tr.layBtn')}</button>${st.touched ? `<button class="btn ghost" data-a="undo">↺ ${t('tr.undo')}</button>` : ''}</div>
      <button class="btn ${st.touched ? 'primary' : 'ghost'} big" data-a="end">${st.touched ? '✔ ' + t('tr.endBtn') : '🀫 ' + t('tr.drawBtn')}</button>` : '';
    area.querySelector('.trhint').innerHTML = hint(st.myTurn ? t(this.sel.size && st.melded ? 'tr.hintAdd' : 'tr.hint') : t('waitTurn'));
  },
};
