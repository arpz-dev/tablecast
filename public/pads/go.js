// Go on the phone: tap a crossing to preview the stone, tap again to place it; or pass.
import { hint } from './common.js';
import { N } from '../games/go.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="gminfo"></div><div class="gmboard go"></div><div class="gobtns"></div><div class="gmhint"></div>';
    area.querySelector('.gobtns').addEventListener('click', e => { if (e.target.closest('[data-a=pass]') && this.st?.myTurn && ctx.confirmPass !== false) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'pass' }); } });
    area.querySelector('.gmboard').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'), st = this.st; if (!b || !st?.myTurn) return;
      const i = +b.dataset.i; if (st.board[i]) return;
      if (this.pick === i) { ctx.vibrate(25); ctx.send({ t: 'act', a: 'place', i }); this.pick = null; }
      else { this.pick = i; this.update(area, this.ctx); }
    });
  },
  update(area, ctx) {
    this.ctx = ctx;
    const st = this.st = ctx.st, t = ctx.t;
    if (!st.myTurn) this.pick = null;
    area.querySelector('.gminfo').innerHTML = `<div class="score">${t('ur.you')}: ${st.side === 'b' ? '⚫ ' + t('black') : '⚪ ' + t('white')} · ✋ ${st.caps[st.side]}</div>`;
    area.querySelector('.gobtns').innerHTML = st.myTurn ? `<button class="btn ghost" data-a="pass">✋ ${t('go.pass_')}</button>` : '';
        let h = '';
    for (let i = 0; i < N * N; i++) { const v = st.board[i]; h += `<button data-i="${i}" class="${v ? 's-' + v : ''} ${this.pick === i ? 'pick s-' + st.side : ''} ${st.last?.i === i ? 'last' : ''} ${st.final?.owner?.[i] && !v ? 't-' + st.final.owner[i] : ''}"></button>`; }
    area.querySelector('.gmboard').innerHTML = h;
    area.querySelector('.gmhint').innerHTML = hint(st.myTurn ? (this.pick != null ? t('gm.confirm') : t('go.hint')) : t('waitTurn'));
  },
};
