import { hint } from './common.js';
import { Swing, dual } from './motion.js';
import { EMOJI, HANDS } from '../games/rps.js';
const info = (area, st, t) => { area.querySelector('.rpinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${t('round', { n: st.round })} / ${st.rounds}${st.phase === 'show' ? ` · +${st.got}` : ''}</div>`; };
const buttons = (st, t, sel) => HANDS.map(h => `<button class="rpbtn ${(sel ?? st.pick) === h ? 'sel' : ''}" data-h="${h}" ${st.phase === 'pick' && !st.pick ? '' : 'disabled'}><b>${EMOJI[h]}</b><span>${t('rp.' + h)}</span></button>`).join('');

// Touch: tap your hand.
const touch = {
  mount(area, ctx) {
    area.innerHTML = '<div class="rpinfo"></div><div class="rpbtns"></div><div class="rphint"></div>';
    area.querySelector('.rpbtns').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b || b.disabled) return; ctx.vibrate(25); ctx.send({ t: 'act', a: 'pick', h: b.dataset.h }); });
  },
  update(area, ctx) { const st = ctx.st; info(area, st, ctx.t); area.querySelector('.rpbtns').innerHTML = buttons(st, ctx.t); area.querySelector('.rphint').innerHTML = hint(st.phase !== 'pick' ? '…' : st.pick ? ctx.t('rp.locked') : ctx.t('rp.hint')); },
};

// Motion: choose your hand, then shake the phone three times like a real fist ("rock, paper, scissors!");
// the third shake throws it.
const moving = {
  mount(area, ctx) {
    area.innerHTML = '<div class="rpinfo"></div><div class="rpbtns"></div><div class="rpshake"></div><div class="rphint"></div>';
    this.sel = null; this.n = 0;
    area.querySelector('.rpbtns').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b || b.disabled) return; this.sel = b.dataset.h; this.n = 0; ctx.vibrate(10); this.update(area, ctx); });
    this.swing?.stop();
    this.swing = new Swing({ threshold: 9, cooldown: 180, onSwing: () => {
      if (!area.isConnected || !area.querySelector('.rpshake')) return this.stop();
      const st = this.st; if (!st || !this.sel || st.pick || st.phase !== 'pick') return;
      this.n++; ctx.vibrate(this.n < 3 ? 25 : [40, 40, 80]);
      if (this.n >= 3) { ctx.send({ t: 'act', a: 'pick', h: this.sel }); this.n = 0; }
      this.update(area, ctx);
    } });
  },
  stop() { this.swing?.stop(); this.swing = null; },
  update(area, ctx) {
    const st = this.st = ctx.st; info(area, st, ctx.t);
    if (this.round !== st.round) { this.round = st.round; this.sel = null; this.n = 0; }
    area.querySelector('.rpbtns').innerHTML = buttons(st, ctx.t, this.sel);
    const words = [ctx.t('rp.rock'), ctx.t('rp.paper'), ctx.t('rp.scissors')];
    area.querySelector('.rpshake').innerHTML = this.sel && !st.pick ? `<div class="rpcount">${words.map((w, k) => `<span class="${k < this.n ? 'on' : ''}">${w}</span>`).join('')}</div>` : '';
    area.querySelector('.rphint').innerHTML = hint(st.phase !== 'pick' ? '…' : st.pick ? ctx.t('rp.locked') : this.sel ? ctx.t('rp.moShake') : ctx.t('rp.moPick'));
  },
};

export default dual(touch, moving);
