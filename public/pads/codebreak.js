import { hint } from './common.js';
import { PEGS, COLORS, TRIES } from '../games/codebreak.js';
const PEG_COLORS = ['#ff3b4e', '#2f7bff', '#22c55e', '#ffcc00', '#a855f7', '#ff8a00'];
const dot = (c, cls = '') => `<span class="cbpeg ${cls}" style="${c == null ? '' : `--c:${PEG_COLORS[c]}`}"></span>`;

export default {
  mount(area, ctx) {
    this.cur = Array(PEGS).fill(null); this.slot = 0;
    area.innerHTML = `<div class="cbrows"></div><div class="cbcur"></div><div class="cbpal">${Array.from({ length: COLORS }, (_, c) => `<button data-c="${c}" style="--c:${PEG_COLORS[c]}"></button>`).join('')}</div>
      <div class="row2"><button class="btn ghost" data-clear>⌫</button><button class="btn primary" data-go>✔ ${ctx.t('cb.check')}</button></div><div class="cbhint"></div>`;
    area.addEventListener('click', e => {
      const st = this.st; if (!st?.myTurn) return;
      const c = e.target.closest('[data-c]'), s = e.target.closest('[data-slot]');
      if (c) { this.cur[this.slot] = Number(c.dataset.c); ctx.vibrate(8); const nx = this.cur.findIndex((v, k) => v == null && k > this.slot); this.slot = nx >= 0 ? nx : Math.max(0, this.cur.indexOf(null)); if (this.slot < 0) this.slot = 0; }
      if (s) { this.slot = Number(s.dataset.slot); }
      if (e.target.closest('[data-clear]')) { this.cur = Array(PEGS).fill(null); this.slot = 0; }
      if (e.target.closest('[data-go]') && this.cur.every(v => v != null)) { ctx.send({ t: 'act', a: 'guess', g: this.cur }); ctx.vibrate(25); this.cur = Array(PEGS).fill(null); this.slot = 0; }
      ctx.rerender();
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const rows = st.b.rows;
    area.querySelector('.cbrows').innerHTML = rows.map((r, k) => `<div class="cbrow"><small>${k + 1}</small>${r.g.map(c => dot(c)).join('')}<span class="cbkeys">${'<i class="b"></i>'.repeat(r.black)}${'<i class="w"></i>'.repeat(r.white)}${'<i></i>'.repeat(PEGS - r.black - r.white)}</span></div>`).join('')
      + (st.b.code ? `<div class="cbrow code"><small>🔓</small>${st.b.code.map(c => dot(c)).join('')}</div>` : '');
    area.querySelector('.cbrows').scrollTop = 1e6;
    const live = st.myTurn;
    area.querySelector('.cbcur').innerHTML = live ? this.cur.map((c, k) => `<button data-slot="${k}" class="${k === this.slot ? 'on' : ''}">${dot(c, c == null ? 'empty' : '')}</button>`).join('') : '';
    for (const el of area.querySelectorAll('.cbpal, .row2')) el.style.display = live ? '' : 'none';
    area.querySelector('[data-go]').disabled = !this.cur.every(v => v != null);
    area.querySelector('.cbhint').innerHTML = hint(live ? t('cb.hint', { n: TRIES - rows.length }) : ctx.fmt(st.msg));
  },
};
