import { hint } from './common.js';
import { cardHTML } from './cards.js';

// Chinchón: your hand sorted into melds (and the loose cards), take from the deck or the discard pile, then tap a
// card to throw it - or throw it and close.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="chtop"></div><div class="chdraw"></div><div class="chhand"></div><div class="chhint"></div>';
    area.querySelector('.chdraw').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b || b.disabled) return; ctx.vibrate(15); ctx.send({ t: 'act', a: 'take', from: b.dataset.f }); });
    area.querySelector('.chhand').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled) return;
      const i = +b.dataset.i, st = ctx.st;
      if (st.closable?.[i]) ctx.sheet(`<h3>${ctx.t('ch.what')}</h3><button class="btn big" data-s="d">🗑 ${ctx.t('ch.throw')}</button><button class="btn primary big" data-s="c">🔒 ${ctx.t('ch.close')}</button><button class="btn ghost" data-s="">${ctx.t('cancel')}</button>`,
        s => s && ctx.send({ t: 'act', a: 'discard', i, close: s === 'c' }));
      else { ctx.vibrate(15); ctx.send({ t: 'act', a: 'discard', i }); }
    });
  },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t;
    area.querySelector('.chtop').innerHTML = `<div class="ppbig"><b>${st.dead}</b><span>${t('ch.loose')}</span></div><div class="score">${t('ch.total')}: ${st.score} / ${st.limit}</div>`;
    const drawing = st.myTurn && st.phase === 'draw';
    area.querySelector('.chdraw').innerHTML = `<button class="chsrc" data-f="deck" ${drawing ? '' : 'disabled'}>${cardHTML(null)}<span>${t('ch.deck')}</span></button><button class="chsrc" data-f="pile" ${drawing && st.top ? '' : 'disabled'}>${st.top ? cardHTML(st.top) : ''}<span>${t('ch.pile')}</span></button>`;
    const inMeld = new Set(st.melds.flat()), throwing = st.myTurn && st.phase === 'discard';
    const btn = i => `<button class="hc ${throwing ? 'ok' : ''} ${st.closable?.[i] ? 'cl' : ''}" data-i="${i}" ${throwing ? '' : 'disabled'}>${cardHTML(st.hand[i])}</button>`;
    area.querySelector('.chhand').innerHTML = st.melds.map(m => `<div class="chmeld">${m.map(btn).join('')}</div>`).join('') + `<div class="chloose">${st.hand.map((_, i) => i).filter(i => !inMeld.has(i)).map(btn).join('')}</div>`;
    area.querySelector('.chhint').innerHTML = hint(!st.myTurn ? t('waitTurn') : drawing ? t('ch.hintDraw') : st.closable?.some(Boolean) ? t('ch.hintClose') : t('ch.hintThrow'));
  },
};
