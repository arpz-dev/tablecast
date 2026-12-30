import { hint } from './common.js';
import { cardHTML } from './cards.js';

const SUITS = ['♠', '♥', '♦', '♣'];

// Crazy Eights: the top card and suit to follow, then your hand; playable cards are lit. An eight asks for a suit.
export const eights = {
  mount(area, ctx) {
    area.innerHTML = '<div class="e8top"></div><div class="e8hand cardhand"></div><div class="e8btns"></div><div class="e8hint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.a) { ctx.vibrate(20); return ctx.send({ t: 'act', a: b.dataset.a }); }
      if (b.dataset.i == null) return;
      const i = +b.dataset.i, c = this.st.hand[i];
      if (c.r === 8) return ctx.sheet(`<h3>${ctx.t('e8.pickSuit')}</h3><div class="e8suits">${SUITS.map((s, k) => `<button class="btn ${k === 1 || k === 2 ? 'red' : ''}" data-s="${k}">${s}</button>`).join('')}</div>`, s => {
        if (s != null) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'play', i, suit: +s }); }
      });
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'play', i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.e8top').innerHTML = `${cardHTML(st.top)}<div class="score">${t('e8.suit')}: <b class="${st.suit === 1 || st.suit === 2 ? 'redsuit' : ''}">${SUITS[st.suit]}</b> · 🂠 ${st.hand.length}</div>`;
    area.querySelector('.e8hand').innerHTML = st.hand.map((c, i) => `<button data-i="${i}" class="hc ${st.playable[i] ? 'ok' : ''}" ${st.playable[i] ? '' : 'disabled'}>${cardHTML(c)}</button>`).join('');
    area.querySelector('.e8btns').innerHTML = st.canDraw ? `<button class="btn primary" data-a="draw">🂠 ${t('e8.draw')}</button>` : st.drew ? `<button class="btn ghost" data-a="pass">⏭ ${t('e8.pass_')}</button>` : '';
    area.querySelector('.e8hint').innerHTML = hint(st.myTurn ? t('e8.hint') : t('waitTurn'));
  },
};
export default eights;
