import { hint } from './common.js';

// Sneaky Raccoon: tap a lit card to play it. Press "Hide" and then a card to slip it away when nobody is looking.
// The guard gets a row of suspects to point at when something moves.
export const sneakCard = n => `<span class="sncard"><b>${n}</b><i>🦝</i></span>`;
export default {
  mount(area, ctx) {
    this.hiding = false;
    area.innerHTML = '<div class="sntop"></div><div class="snalert"></div><div class="snhand cardhand"></div><div class="snbtns"></div><div class="snhint"></div>';
    area.addEventListener('click', e => {
      const st = this.st; if (!st) return;
      const sus = e.target.closest('[data-pid]'); if (sus) { ctx.vibrate(30); return ctx.send({ t: 'act', a: 'accuse', pid: sus.dataset.pid }); }
      const b = e.target.closest('[data-a]');
      if (b) { if (b.dataset.a === 'hide') { this.hiding = !this.hiding; return this.update(area, this.ctx); } ctx.vibrate(20); return ctx.send({ t: 'act', a: b.dataset.a }); }
      const c = e.target.closest('[data-i]'); if (!c || c.disabled) return;
      const i = +c.dataset.i; ctx.vibrate(15);
      if (this.hiding) { this.hiding = false; return ctx.send({ t: 'act', a: 'hide', i }); }
      ctx.send({ t: 'act', a: 'play', i });
    });
  },
  update(area, ctx) {
    this.ctx = ctx; const st = this.st = ctx.st, t = ctx.t;
    if (st.guard || st.alert) this.hiding = false;
    area.querySelector('.sntop').innerHTML = `${sneakCard(st.top)}<div class="score">${st.guard ? '👮 ' + t('sn.youGuard') : '👮 ' + st.guardName} · 🂠 ${st.hand.length}</div>`;
    area.querySelector('.snalert').innerHTML = st.alert && st.guard ? `<h3>${t('sn.who')}</h3><div class="snsus">${st.suspects.map(q => `<button class="btn" style="background:${q.color}" data-pid="${q.id}">${ctx.esc(q.name)}</button>`).join('')}</div>`
      : st.alert ? `<div class="wait">🦝 ${t(st.iHid ? 'sn.quiet' : 'sn.moved')}</div>` : '';
    area.querySelector('.snhand').innerHTML = st.hand.map((n, i) => { const ok = this.hiding || st.playable[i]; return `<button data-i="${i}" class="hc ${ok ? 'ok' : ''} ${this.hiding ? 'hiding' : ''}" ${ok ? '' : 'disabled'}>${sneakCard(n)}</button>`; }).join('');
    const canHide = !st.guard && !st.alert && !st.cool && st.hand.length;
    area.querySelector('.snbtns').innerHTML = `<div class="row2">${st.canDraw ? `<button class="btn primary" data-a="draw">🂠 ${t('sn.draw')}</button>` : ''}${canHide ? `<button class="btn ${this.hiding ? 'danger' : 'ghost'}" data-a="hide">🦝 ${t(this.hiding ? 'cancel' : 'sn.hide')}</button>` : ''}</div>`;
    if (st.cool) { clearTimeout(this.coolT); this.coolT = setTimeout(() => ctx.rerender(), st.cool + 50); }
    area.querySelector('.snhint').innerHTML = hint(this.hiding ? t('sn.pickHide') : st.myTurn ? t('sn.hint') : st.guard ? t('sn.guardHint') : t('waitTurn'));
  },
};
