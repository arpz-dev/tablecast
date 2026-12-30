import { hint } from './common.js';
import { cardHTML } from './cards.js';

// Burro: tap the card to pass left; shout BURRO when your four match; when someone shouts, slap the big button fast.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="butop"></div><div class="cardhand buhand"></div><div class="buact"></div><div class="buhint"></div>';
    area.addEventListener('pointerdown', e => {
      const st = this.st; if (!st || st.over) return;
      const c = e.target.closest('.hc[data-i]');
      if (c && st.phase === 'pass' && st.pick == null) { ctx.vibrate(15); return ctx.send({ t: 'act', a: 'pick', i: +c.dataset.i }); }
      if (e.target.closest('.bucall')) { e.preventDefault(); ctx.vibrate(60); ctx.send({ t: 'act', a: 'burro' }); }
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.butop').innerHTML = `<div class="buword">${st.word.split('').map((c, i) => `<b class="${i < st.letters ? 'on' : ''}">${c}</b>`).join('')}</div>`;
    const slap = st.phase === 'slap';
    area.querySelector('.buhand').innerHTML = slap ? '' : st.hand.map((c, i) => `<button class="hc ${st.phase === 'pass' && st.pick == null ? 'ok' : ''} ${st.pick === i ? 'sel' : ''}" data-i="${i}">${cardHTML(c)}</button>`).join('');
    area.querySelector('.buact').innerHTML = slap
      ? `<button class="rfbtn bucall slap ${st.slapped != null ? 'done' : ''}"><b>✋ ${t(st.slapped != null ? 'bu.slapped' : 'bu.slap')}</b><span>${st.slapped != null ? '#' + (st.slapped + 1) : ''}</span></button>`
      : st.phase === 'pass' ? `<button class="btn primary big bucall">🐴 ¡BURRO!</button>` : '';
    area.querySelector('.buhint').innerHTML = hint(slap ? t('bu.hintSlap') : st.phase === 'pass' ? t(st.pick == null ? 'bu.hintPick' : 'bu.waitPass') : fmtMsg(ctx));
  },
};
const fmtMsg = ctx => ctx.fmt ? ctx.fmt(ctx.st.msg) : '';
