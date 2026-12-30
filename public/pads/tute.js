import brisca from './brisca.js';

// Tute: the brisca controller, with the cards you may not play greyed out once the deck is gone.
export default {
  mount(area, ctx) { brisca.mount(area, ctx); },
  update(area, ctx) {
    brisca.update(area, ctx);
    const st = ctx.st;
    if (st.myTurn && st.legal) area.querySelectorAll('.hc').forEach((b, i) => { if (!st.legal.includes(i)) { b.disabled = true; b.classList.remove('ok'); } });
    if (st.arrastre) area.querySelector('.brhint').innerHTML = `<div class="phint">${ctx.t(st.myTurn ? 'tu.arrastre' : 'waitTurn')}</div>`;
  },
};
