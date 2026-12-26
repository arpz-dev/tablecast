import { gridHTML, onGridTap, hint } from './common.js';
import { N, slide } from '../games/fifteen.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="ftinfo"></div><div class="ftboard"></div><div class="fthint"></div><div class="row2"><button class="btn ghost" data-quit>🏳 ' + ctx.t('giveUp') + '</button></div>';
    onGridTap(area.querySelector('.ftboard'), i => {
      const st = this.st; if (!st?.myTurn) return;
      const r = slide(st.b.tiles, i); if (!r) return;
      // move at once on the phone, the server confirms
      st.b.tiles = r.b; ctx.rerender();
      ctx.vibrate(8); ctx.send({ t: 'act', a: 'slide', i });
    });
    area.querySelector('[data-quit]').onclick = () => { if (confirm(ctx.t('giveUpQ'))) ctx.send({ t: 'act', a: 'giveup' }); };
  },
  update(area, ctx) {
    const st = this.st = ctx.st;
    area.querySelector('.ftinfo').innerHTML = `<div class="score">${ctx.fmt(st.score)} · ⏱ ${st.secs}s</div>`;
    area.querySelector('.ftboard').innerHTML = gridHTML(N, N, i => { const n = st.b.tiles[i]; return n ? { cls: 'tile' + (n === i + 1 ? ' ok' : ''), html: String(n) } : { cls: 'gap' }; }, { cls: 'ftgrid' });
    area.querySelector('.row2').style.display = st.done ? 'none' : '';
    area.querySelector('.fthint').innerHTML = hint(st.done ? ctx.fmt(st.msg) : ctx.t('ft.hint'));
  },
};
