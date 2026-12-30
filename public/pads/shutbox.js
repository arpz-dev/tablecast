import { hint } from './common.js';

// Roll, then tap tiles that add up to the roll; they shut as soon as the sum is right.
export default {
  mount(area, ctx) {
    this.ctx = ctx; this.sel = new Set();
    area.innerHTML = '<div class="sbinfo"></div><div class="sbtiles"></div><div class="sbbtns"></div><div class="sbhint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.a === 'roll') { ctx.vibrate(30); return ctx.send({ t: 'act', a: 'roll' }); }
      if (b.dataset.n) {
        const n = +b.dataset.n; this.sel.has(n) ? this.sel.delete(n) : this.sel.add(n); ctx.vibrate(10);
        const sum = [...this.sel].reduce((x, y) => x + y, 0);
        if (sum === this.st.sum) { ctx.send({ t: 'act', a: 'shut', tiles: [...this.sel] }); this.sel.clear(); }
        else if (sum > this.st.sum) { this.sel.clear(); ctx.toast(ctx.t('sb.bad')); }
        this.draw();
      }
    });
  },
  draw() {
    const st = this.st, t = this.ctx.t, a = this.area;
    if (!st.sum) this.sel.clear();
    const sum = [...this.sel].reduce((x, y) => x + y, 0);
    a.querySelector('.sbinfo').innerHTML = `<div class="ppbig"><b>${st.total}</b><span>${t('y.pts')}</span></div><div class="score">${t('round', { n: Math.min(st.round, st.rounds) })} / ${st.rounds}</div>`;
    a.querySelector('.sbtiles').innerHTML = st.open.map((o, k) => `<button data-n="${k + 1}" class="${o ? '' : 'shut'} ${this.sel.has(k + 1) ? 'sel' : ''}" ${o && st.myTurn && st.sum ? '' : 'disabled'}>${k + 1}</button>`).join('');
    a.querySelector('.sbbtns').innerHTML = st.needRoll ? `<button class="btn primary big" data-a="roll">🎲 ${t('bg.roll')}</button>` : st.sum ? `<div class="sbsum">${(st.dice || []).map(d => this.ctx.dieHTML(d)).join('')}<b>= ${st.sum}</b>${sum ? `<span>${sum} / ${st.sum}</span>` : ''}</div>` : '';
    a.querySelector('.sbhint').innerHTML = hint(!st.myTurn ? t('waitTurn') : st.needRoll ? t('sb.hintRoll') : t('sb.hint', { n: st.sum }));
  },
  update(area, ctx) { this.st = ctx.st; this.ctx = ctx; this.area = area; this.draw(); },
};
