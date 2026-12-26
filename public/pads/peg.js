import { gridHTML, onGridTap, hint } from './common.js';
import { N, valid, jumps } from '../games/peg.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="pginfo"></div><div class="pgboard"></div><div class="pghint"></div><div class="row2"><button class="btn ghost" data-undo>↶ ' + ctx.t('undo') + '</button><button class="btn ghost" data-quit>🏳 ' + ctx.t('giveUp') + '</button></div>';
    this.sel = null;
    onGridTap(area.querySelector('.pgboard'), i => {
      const st = this.st; if (!st?.myTurn) return;
      const cells = st.b.cells;
      if (this.sel != null && jumps(cells, this.sel).some(j => j.to === i)) { ctx.vibrate(15); ctx.send({ t: 'act', a: 'jump', from: this.sel, to: i }); this.sel = null; return; }
      this.sel = cells[i] === 1 && jumps(cells, i).length ? i : null;
      ctx.rerender();
    });
    area.querySelector('[data-undo]').onclick = () => { this.sel = null; ctx.send({ t: 'act', a: 'undo' }); };
    area.querySelector('[data-quit]').onclick = () => { if (confirm(ctx.t('giveUpQ'))) ctx.send({ t: 'act', a: 'giveup' }); };
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, cells = st.b.cells;
    if (this.sel != null && cells[this.sel] !== 1) this.sel = null;
    const targets = this.sel != null ? jumps(cells, this.sel).map(j => j.to) : [];
    const movable = new Set(cells.map((v, i) => v === 1 && jumps(cells, i).length ? i : -1));
    area.querySelector('.pginfo').innerHTML = `<div class="score">${ctx.fmt(st.score)} · ⏱ ${st.secs}s</div>`;
    area.querySelector('.pgboard').innerHTML = gridHTML(N, N, i => !valid(i) ? { cls: 'void' } : {
      cls: [cells[i] === 1 ? 'peg' : 'hole', i === this.sel ? 'sel' : '', targets.includes(i) ? 'tg' : '', movable.has(i) && st.myTurn ? 'mv' : ''].join(' '),
      html: cells[i] === 1 ? '<i></i>' : '',
    }, { cls: 'peggrid' });
    area.querySelector('[data-undo]').disabled = !st.b.canUndo;
    area.querySelector('.row2').style.display = st.done ? 'none' : '';
    area.querySelector('.pghint').innerHTML = hint(st.done ? ctx.fmt(st.msg) : this.sel != null ? t('peg.pickTarget') : t('peg.pick'));
  },
};
