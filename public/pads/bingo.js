import { hint } from './common.js';

// Bingo: your card; tap the numbers as they are called (they stay dabbed), then claim LINE or BINGO.
export default {
  mount(area, ctx) {
    this.marks = new Set(); this.cardKey = '';
    area.innerHTML = '<div class="bilast"></div><div class="bicard"></div><div class="bibtns"><button class="btn big biline">📏 ' + ctx.t('bi.lineBtn') + '</button><button class="btn primary big bibingo">🎉 BINGO!</button></div><div class="bihint"></div>';
    area.querySelector('.bicard').addEventListener('click', e => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      const n = +b.dataset.n; if (this.marks.has(n)) this.marks.delete(n); else this.marks.add(n);
      b.classList.toggle('on', this.marks.has(n)); ctx.vibrate(12);
    });
    area.querySelector('.biline').onclick = () => ctx.send({ t: 'act', a: 'claim', kind: 'line' });
    area.querySelector('.bibingo').onclick = () => { ctx.vibrate([40, 30, 80]); ctx.send({ t: 'act', a: 'claim', kind: 'bingo' }); };
  },
  update(area, ctx) {
    const st = ctx.st, key = JSON.stringify(st.card);
    if (key !== this.cardKey) { this.cardKey = key; this.marks = new Set(); }
    area.querySelector('.bilast').innerHTML = `<div class="biball">${st.last ?? '·'}</div><div class="biprev">${st.called.slice(-6, -1).reverse().map(n => `<i>${n}</i>`).join('')}</div>`;
    area.querySelector('.bicard').innerHTML = st.card.map(row => `<div>${row.map(n => n ? `<button data-n="${n}" class="${this.marks.has(n) ? 'on' : ''}">${n}</button>` : '<i></i>').join('')}</div>`).join('');
    area.querySelector('.biline').disabled = !st.lineOpen;
    area.querySelector('.bihint').innerHTML = hint(ctx.t('bi.hint'));
  },
};
