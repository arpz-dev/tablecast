import { hint } from './common.js';
import { steadyHold } from './kit.js';

// House of Cards: which card goes next, how wobbly it is, and the steady-hand button.
export default {
  motion: true,
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="chcard"></div><div class="chpull"></div><div class="chhint2"></div>'; this.n = null; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t;
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.n}</b><span>/ ${st.total} 🃏</span></div><div class="score">${t('ch2.level', { n: st.level })} · ${t('ch2.wobble')} ${Math.round(st.risk * 100)}%</div>`;
    area.querySelector('.chcard').innerHTML = `<div class="kbig">${st.kind === 'lean' ? '⟋⟍' : '▭'}</div><p class="kp">${t(st.kind === 'lean' ? 'ch2.lean' : 'ch2.flat')}</p>`;
    const key = `${st.n}:${st.myTurn}:${ctx.useMotion}`, pull = area.querySelector('.chpull');
    if (key !== this.n) {
      this.n = key;
      if (st.myTurn) steadyHold(pull, ctx, { label: ctx.useMotion ? t('tw.holdStill') : t('ch2.hold'), onDone: steady => ctx.send({ t: 'act', a: 'place', steady }) });
      else pull.innerHTML = '';
    }
    area.querySelector('.chhint2').innerHTML = hint(!st.myTurn ? t('waitTurn') : ctx.useMotion ? t('ch2.moHint') : t('tw.touchHint'));
  },
};
