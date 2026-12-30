import { hint } from './common.js';

const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

// Your dice (only you see them), then the bid: how many, which face, and Bid or Liar!
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="ldinfo"></div><div class="lddice"></div><div class="ldbid"></div><div class="ldhint"></div>';
    area.querySelector('.ldbid').addEventListener('click', e => {
      const b = e.target.closest('button'); const st = this.st; if (!b || b.disabled || !st?.myTurn) return;
      if (b.dataset.q) { this.q = Math.max(1, Math.min(st.total, this.q + +b.dataset.q)); return this.update(area, this.ctx); }
      if (b.dataset.f) { this.f = +b.dataset.f; return this.update(area, this.ctx); }
      if (b.dataset.a === 'bid') { ctx.vibrate(25); ctx.send({ t: 'act', a: 'bid', q: this.q, f: this.f }); }
      if (b.dataset.a === 'call') { ctx.vibrate([40, 40, 80]); ctx.send({ t: 'act', a: 'call' }); }
    });
  },
  ok(st) { return !st.bid || this.q > st.bid.q || (this.q === st.bid.q && this.f > st.bid.f); },
  update(area, ctx) {
    this.ctx = ctx;
    const st = this.st = ctx.st, t = ctx.t;
    // start from the smallest legal raise
    if (this.key !== `${st.round}:${st.bid?.q}:${st.bid?.f}`) {
      this.key = `${st.round}:${st.bid?.q}:${st.bid?.f}`;
      this.q = st.bid ? st.bid.q : 1; this.f = st.bid ? st.bid.f : 2;
      if (st.bid) { if (this.f < 6) this.f++; else { this.q++; this.f = 1; } }
      this.q = Math.min(this.q, st.total);
    }
    area.querySelector('.ldinfo').innerHTML = `<div class="score">${t('ld.yourDice', { n: st.n })} · ${t('ld.onTable', { n: st.total })}</div>${st.bid ? `<div class="score">${t('ld.lastBid', { name: ctx.esc(st.bidderName) })}: <b>${st.bid.q} × ${FACE[st.bid.f]}</b></div>` : ''}`;
    area.querySelector('.lddice').innerHTML = st.n ? st.dice.map(d => ctx.dieHTML(d, false)).join('') : `<div class="wait">${t('ld.out')}</div>`;
    const can = st.myTurn, legal = this.ok(st);
    area.querySelector('.ldbid').innerHTML = !can ? '' : `<div class="ldq"><button class="btn ghost" data-q="-1">−</button><b>${this.q}</b><button class="btn ghost" data-q="1">+</button></div>
      <div class="ldf">${[1, 2, 3, 4, 5, 6].map(f => `<button class="${f === this.f ? 'sel' : ''}" data-f="${f}">${FACE[f]}</button>`).join('')}</div>
      <div class="row2"><button class="btn primary big" data-a="bid" ${legal ? '' : 'disabled'}>${t('ld.bidBtn', { q: this.q, f: FACE[this.f] })}</button><button class="btn danger big" data-a="call" ${st.bid ? '' : 'disabled'}>${t('ld.call')}</button></div>`;
    const rv = st.reveal && st.phase === 'reveal';
    area.querySelector('.ldhint').innerHTML = hint(rv ? t('ld.revealed', { n: st.reveal.count, f: FACE[st.reveal.f] }) : can ? t('ld.hint') : t('waitTurn'));
  },
};
