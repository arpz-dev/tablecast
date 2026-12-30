import { hint } from './common.js';
import { scoreAll } from '../games/farkle.js';

// Tap the scoring dice to set them aside (their points show as you pick), then roll the rest or bank.
// With motion controls on, shaking the phone rolls (the shake handler clicks the roll button).
export default {
  mount(area, ctx) {
    this.ctx = ctx; this.sel = new Set();
    area.innerHTML = '<div class="fkinfo"></div><div class="fkdice"></div><div class="fkbtns"></div><div class="fkhint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.d != null) { const i = +b.dataset.d; this.sel.has(i) ? this.sel.delete(i) : this.sel.add(i); ctx.vibrate(10); return this.draw(); }
      if (b.dataset.a) { ctx.vibrate(30); ctx.send({ t: 'act', a: b.dataset.a, keep: [...this.sel] }); this.sel.clear(); }
    });
  },
  draw() {
    const st = this.st, t = this.ctx.t, a = this.area;
    if (this.rollId !== st.rollId) { this.rollId = st.rollId; this.sel.clear(); }
    const dice = st.dice || [], pick = [...this.sel].filter(i => i < dice.length), pts = scoreAll(pick.map(i => dice[i]));
    a.querySelector('.fkinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>/ ${st.goal}</span></div><div class="score">${t('pig.pot')}: <b>${st.pot + (pts || 0)}</b>${st.kept.length ? ' · ' + st.kept.join(' ') : ''}</div>`;
    a.querySelector('.fkdice').innerHTML = dice.map((d, i) => `<button data-d="${i}" class="fkdie ${this.sel.has(i) ? 'held' : ''}" ${st.myTurn ? '' : 'disabled'}>${this.ctx.dieHTML(d)}</button>`).join('');
    const first = !dice.length, ok = first || pts > 0, left = dice.length - pick.length || 6;
    a.querySelector('.fkbtns').innerHTML = st.myTurn ? `<div class="row2"><button class="btn primary big" data-a="roll" ${ok ? '' : 'disabled'}>🎲 ${first ? t('fk.roll6') : t('fk.rollN', { n: left })}</button><button class="btn ghost big" data-a="bank" ${!first && pts > 0 ? '' : 'disabled'}>💰 ${t('fk.bank_', { n: st.pot + (pts || 0) })}</button></div>` : '';
    a.querySelector('.fkhint').innerHTML = hint(!st.myTurn ? (st.farkle ? '💥 FARKLE' : t('waitTurn')) : first ? t('fk.hintStart') : pick.length && !pts ? '⚠ ' + t('fk.pick') : t('fk.hint'));
  },
  update(area, ctx) { this.st = ctx.st; this.ctx = ctx; this.area = area; this.draw(); },
};
