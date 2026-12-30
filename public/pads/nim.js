import { hint } from './common.js';

// Tap a stick: it and every stick to its right in that row are marked; then confirm to take them.
export default {
  mount(area, ctx) {
    this.ctx = ctx; this.sel = null;
    area.innerHTML = '<div class="nminfo"></div><div class="nmrows"></div><div class="nmbtns"></div><div class="nmhint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !this.st?.myTurn) return;
      if (b.dataset.take) { ctx.vibrate(25); ctx.send({ t: 'act', a: 'take', r: this.sel.r, n: this.sel.n }); this.sel = null; return; }
      if (b.dataset.r != null) { const r = +b.dataset.r, k = +b.dataset.k; this.sel = { r, n: this.st.rows[r] - k }; ctx.vibrate(10); this.draw(); }
    });
  },
  draw() {
    const st = this.st, t = this.ctx.t, a = this.area;
    if (this.sel && (!st.myTurn || st.rows[this.sel.r] < this.sel.n)) this.sel = null;
    a.querySelector('.nmrows').innerHTML = st.rows.map((n, r) => `<div class="nmrow">${Array.from({ length: n }, (_, k) => `<button data-r="${r}" data-k="${k}" class="${this.sel && this.sel.r === r && k >= n - this.sel.n ? 'sel' : ''}" ${st.myTurn ? '' : 'disabled'}></button>`).join('') || '<i>·</i>'}</div>`).join('');
    a.querySelector('.nmbtns').innerHTML = this.sel ? `<button class="btn primary big" data-take="1">✋ ${t('nim.take', { n: this.sel.n })}</button>` : '';
    a.querySelector('.nminfo').innerHTML = `<div class="score">🏆 ${st.wins} / ${st.need}</div>`;
    a.querySelector('.nmhint').innerHTML = hint(st.myTurn ? t('nim.hint') : t('waitTurn'));
  },
  update(area, ctx) { this.st = ctx.st; this.ctx = ctx; this.area = area; this.draw(); },
};
