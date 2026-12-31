import { hint } from './common.js';

// Colour Clash: the top card and colour to follow, then your hand with the playable cards lit. Black cards ask for a colour.
export const CCOL = ['#e5484d', '#f5c518', '#2fb36b', '#2f7bff', '#16161c'];
const SYM = { skip: '⊘', rev: '⇄', p2: '+2', wild: '✦', p4: '+4' };
export const colorCard = (c, col = c.c) => `<span class="cccard" style="--cc:${CCOL[col]}"><b>${SYM[c.v] ?? c.v}</b></span>`;
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="cctop"></div><div class="cchand cardhand"></div><div class="ccbtns"></div><div class="cchint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.a) { ctx.vibrate(20); return ctx.send({ t: 'act', a: b.dataset.a }); }
      if (b.dataset.i == null) return;
      const i = +b.dataset.i, c = this.st.hand[i];
      if (c.c === 4) return ctx.sheet(`<h3>${ctx.t('cc.pick')}</h3><div class="ccpick">${[0, 1, 2, 3].map(k => `<button class="btn" style="background:${CCOL[k]}" data-s="${k}">&nbsp;</button>`).join('')}</div>`, s => {
        if (s != null) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'play', i, col: +s }); }
      });
      ctx.vibrate(20); ctx.send({ t: 'act', a: 'play', i });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.cctop').innerHTML = `${colorCard(st.top, st.colour)}<div class="score">🂠 ${st.hand.length}</div>`;
    area.querySelector('.cchand').innerHTML = st.hand.map((c, i) => `<button data-i="${i}" class="hc ${st.playable[i] ? 'ok' : ''}" ${st.playable[i] ? '' : 'disabled'}>${colorCard(c)}</button>`).join('');
    area.querySelector('.ccbtns').innerHTML = st.canDraw ? `<button class="btn ${st.playable.some(Boolean) ? 'ghost' : 'primary'}" data-a="draw">🂠 ${t('e8.draw')}</button>` : st.drew ? `<button class="btn ghost" data-a="pass">⏭ ${t('e8.pass_')}</button>` : '';
    area.querySelector('.cchint').innerHTML = hint(st.myTurn ? t('cc.hint') : t('waitTurn'));
  },
};
