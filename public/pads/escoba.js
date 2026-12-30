import { hint } from './common.js';
import { cardHTML } from './cards.js';

// Escoba: the table and your hand. Tap a card, then choose what it takes (adding up to 15) or leave it on the table.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="estop"></div><div class="httrick estable"></div><div class="cardhand"></div><div class="esopts"></div><div class="eshint"></div>';
    area.addEventListener('click', e => {
      const st = this.st; if (!st?.myTurn) return;
      const c = e.target.closest('.hc[data-i]');
      if (c) { this.sel = +c.dataset.i; ctx.vibrate(15); return this.update(area, ctx); }
      const o = e.target.closest('[data-take]');
      if (o && this.sel != null) { ctx.vibrate(25); ctx.send({ t: 'act', a: 'play', i: this.sel, take: o.dataset.take ? o.dataset.take.split(',').map(Number) : [] }); this.sel = null; }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    if (!st.myTurn || this.sel >= st.hand.length) this.sel = null;
    area.querySelector('.estop').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">🧹 ${st.brooms} · 🂠 ${st.won}</div>`;
    const opts = this.sel != null ? st.options[this.sel] : [];
    const glow = new Set(opts.flat());
    area.querySelector('.estable').innerHTML = st.table.map((c, j) => `<span class="${glow.has(j) ? 'glow' : ''}">${cardHTML(c)}</span>`).join('') || `<span class="score">${t('es.empty')}</span>`;
    area.querySelector('.cardhand').innerHTML = st.hand.map((c, i) => `<button class="hc ${st.myTurn ? 'ok' : ''} ${this.sel === i ? 'sel' : ''}" data-i="${i}" ${st.myTurn ? '' : 'disabled'}>${cardHTML(c)}</button>`).join('');
    area.querySelector('.esopts').innerHTML = this.sel == null ? '' :
      opts.map(o => `<button class="btn primary" data-take="${o.join()}">${t('es.take')} ${o.map(j => cardHTML(st.table[j])).join('')}${o.length === st.table.length ? ' 🧹' : ''}</button>`).join('') +
      `<button class="btn ghost" data-take="">${t('es.leave')}</button>`;
    area.querySelector('.eshint').innerHTML = hint(st.myTurn ? t(this.sel == null ? 'es.hint' : 'es.hint2') : t('waitTurn'));
  },
};
