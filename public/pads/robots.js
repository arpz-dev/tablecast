import { hint } from './common.js';

// Scrap Bots: your three cards at the bottom, every robot above. Tap a card, then where it goes (your part for a
// repair, a rival's part for a breakdown or a steal; for a swap, your part first and then theirs). Parts and the
// power cut play straight away. "Throw away" lets you pick cards to get rid of instead.
export const RCOL = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #ef4444)'];
export const PART = ['🤖', '🔋', '🦾', '🛞', '🌈'];
const ICON = { bug: '⚡', fix: '🔧', swap: '🔄', steal: '🧲', trade: '🤝', cut: '🔌' };
const cardIcon = c => c.t === 'part' ? PART[c.c] : ICON[c.t];
export default {
  mount(area, ctx) {
    this.sel = null; this.mine = null; this.trashing = null;
    area.innerHTML = '<div class="rbbodies"></div><div class="rbhand"></div><div class="rbbtns"></div><div class="rbhint"></div>';
    area.addEventListener('click', e => {
      const st = this.st; if (!st?.myTurn) return;
      const card = e.target.closest('[data-i]'), slot = e.target.closest('[data-slot]'), who = e.target.closest('[data-who]'), b = e.target.closest('[data-a]');
      const send = m => { ctx.vibrate(20); ctx.send({ t: 'act', a: 'play', i: this.sel, ...m }); this.sel = null; this.mine = null; };
      if (b) {
        if (b.dataset.a === 'trash') { this.trashing = this.trashing ? null : new Set(); this.sel = null; }
        else if (b.dataset.a === 'confirm' && this.trashing?.size) { ctx.send({ t: 'act', a: 'discard', idx: [...this.trashing] }); this.trashing = null; }
        return this.update(area, this.ctx);
      }
      if (card) {
        const i = +card.dataset.i, c = st.hand[i];
        if (this.trashing) { this.trashing.has(i) ? this.trashing.delete(i) : this.trashing.add(i); return this.update(area, this.ctx); }
        this.sel = this.sel === i ? null : i; this.mine = null;
        if (this.sel != null && (c.t === 'part' || c.t === 'cut')) return send({});
        return this.update(area, this.ctx);
      }
      if (this.sel == null) return;
      const c = st.hand[this.sel];
      if (who && c.t === 'trade') return send({ pid: who.dataset.who });
      if (!slot) return;
      const pid = slot.closest('[data-pid]').dataset.pid, s = +slot.dataset.slot, isMe = pid === st.me;
      if (c.t === 'swap') { if (isMe) { this.mine = s; return this.update(area, this.ctx); } if (this.mine != null) return send({ pid, slot: s, mine: this.mine }); return; }
      send({ pid, slot: s });
    });
  },
  update(area, ctx) {
    this.ctx = ctx; const st = this.st = ctx.st, t = ctx.t;
    if (!st.myTurn) { this.sel = null; this.trashing = null; }
    const body = b => [0, 1, 2, 3, 4].map(c => { const s = b.body.find(x => x.c === c); if (!s) return c === 4 ? '' : `<span class="rbslot empty" style="--c:${RCOL[c]}">${PART[c]}</span>`;
      return `<button class="rbslot ${s.broken ? 'broken' : ''} fix${s.fix} ${b.id === st.me && this.mine === c ? 'sel' : ''}" data-slot="${c}" style="--c:${RCOL[c]}">${PART[c]}${s.broken ? '<i>⚡</i>' : s.fix ? `<i>${s.fix > 1 ? '🛡️' : '🔧'}</i>` : ''}</button>`; }).join('');
    const mine = st.bodies.find(b => b.id === st.me), others = st.bodies.filter(b => b.id !== st.me);
    area.querySelector('.rbbodies').innerHTML = others.map(b => `<div class="rbbody" data-pid="${b.id}"><button class="rbname" data-who="${b.id}" style="color:${b.color}">${ctx.esc(b.name)}</button><div class="rbslots">${body(b)}</div></div>`).join('')
      + `<div class="rbbody me" data-pid="${mine.id}"><span class="rbname">${t('rb.you')}</span><div class="rbslots">${body(mine)}</div></div>`;
    area.querySelector('.rbhand').innerHTML = st.hand.map((c, i) => `<button class="rbcard ${this.sel === i || this.trashing?.has(i) ? 'sel' : ''}" data-i="${i}" style="--c:${c.c === 4 ? '#e879f9' : c.c >= 0 ? RCOL[c.c] : '#a78bfa'}"><i>${cardIcon(c)}</i><b>${t('rb.c_' + c.t)}</b></button>`).join('');
    area.querySelector('.rbbtns').innerHTML = st.myTurn ? `<div class="row2"><button class="btn ghost" data-a="trash">${this.trashing ? t('cancel') : '🗑 ' + t('rb.trash')}</button>${this.trashing ? `<button class="btn primary" data-a="confirm" ${this.trashing.size ? '' : 'disabled'}>✔ ${t('rb.throwN', { n: this.trashing.size })}</button>` : ''}</div>` : '';
    const c = this.sel != null ? st.hand[this.sel] : null;
    area.querySelector('.rbhint').innerHTML = hint(!st.myTurn ? t('waitTurn') : this.trashing ? t('rb.hintTrash') : c ? t('rb.how_' + (c.t === 'swap' && this.mine != null ? 'swap2' : c.t)) : t('rb.hint'));
  },
};
