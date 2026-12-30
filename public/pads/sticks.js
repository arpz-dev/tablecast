import { hint } from './common.js';
import { steadyHold } from './kit.js';
import { KINDS } from '../games/sticks.js';

// Pick-up Sticks: the heap seen from above - tap a stick (the ring says how risky it is), then lift it with a
// steady hand.
export default {
  motion: true,
  mount(area, ctx) {
    this.sel = null;
    area.innerHTML = '<div class="kinfo"></div><svg class="stsvg" viewBox="-3.4 -2.9 6.8 5.8"></svg><div class="stpull"></div><div class="sthint"></div>';
    area.querySelector('.stsvg').addEventListener('click', e => {
      const l = e.target.closest('[data-id]'); if (!l || !ctx.st.myTurn) return;
      this.sel = +l.dataset.id; ctx.vibrate(12); this.draw(area, ctx, true);
    });
  },
  draw(area, ctx, fresh) {
    const st = ctx.st, t = ctx.t;
    if (this.sel != null && !st.sticks[this.sel]?.on) this.sel = null;
    const live = st.sticks.filter(s => s.on).sort((a, b) => a.o - b.o);
    area.querySelector('.stsvg').innerHTML = live.map(s => {
      const dx = Math.cos(s.a) * 2.6, dz = Math.sin(s.a) * 2.6, on = s.id === this.sel;
      return `<line x1="${s.x - dx}" y1="${s.z - dz}" x2="${s.x + dx}" y2="${s.z + dz}" stroke="${on ? '#fff' : KINDS[s.k].c}" stroke-width="${on ? 0.16 : 0.11}" stroke-linecap="round"/>` +
        `<line data-id="${s.id}" x1="${s.x - dx}" y1="${s.z - dz}" x2="${s.x + dx}" y2="${s.z + dz}" stroke="transparent" stroke-width="0.4"/>`;
    }).join('');
    const s = this.sel != null ? st.sticks[this.sel] : null, pull = area.querySelector('.stpull');
    if (st.myTurn && s) {
      if (fresh || !pull.querySelector('.twbtn')) {
        const r = s.risk < 0.1 ? 'ok' : s.risk < 0.3 ? 'mid' : 'bad';
        pull.innerHTML = '<div class="strisk"></div><div class="sthold"></div>';
        pull.querySelector('.strisk').innerHTML = `<b class="${r}">${t('st.risk_' + r)}</b> · ${KINDS[s.k].pts} ${t('y.pts')}`;
        steadyHold(pull.querySelector('.sthold'), ctx, { label: ctx.useMotion ? t('tw.holdStill') : t('st.hold'), onDone: steady => { ctx.send({ t: 'act', a: 'pull', id: this.sel, steady }); this.sel = null; } });
      }
    } else pull.innerHTML = '';
    area.querySelector('.sthint').innerHTML = hint(!st.myTurn ? t('waitTurn') : !s ? t('st.pick') : ctx.useMotion ? t('tw.moHint') : t('tw.touchHint'));
  },
  update(area, ctx) {
    const st = ctx.st;
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${ctx.t('y.pts')}</span></div><div class="score">${st.solo ? '❌'.repeat(st.slips) || '🥢' : '🥢 ' + st.sticks.filter(s => s.on).length}</div>`;
    if (!area.querySelector('.twbtn.held')) this.draw(area, ctx, false);
  },
};
