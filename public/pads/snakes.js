import { hint } from './common.js';

export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="slinfo"></div><div class="slroll"></div><div class="slhint"></div>';
    area.addEventListener('click', e => { const b = e.target.closest('[data-a="roll"]'); if (b && !b.disabled && this.st?.myTurn) { ctx.vibrate(30); ctx.send({ t: 'act', a: 'roll' }); } });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, spin = st.rollId !== this.rollId; this.rollId = st.rollId;
    const mine = st.last && st.last.pid === ctx.me?.id, kind = mine && st.last.kind;
    area.querySelector('.slinfo').innerHTML = `<div class="ppbig"><b>${st.pos}</b><span>/ 100</span></div>${kind === 'ladder' ? `<div class="score">🪜 ${t('sl.yay')}</div>` : kind === 'snake' ? `<div class="score">🐍 ${t('sl.ouch')}</div>` : ''}`;
    area.querySelector('.slroll').innerHTML = `<button class="rollbtn" data-a="roll" ${st.myTurn ? '' : 'disabled'}>${st.rollId ? ctx.dieHTML(st.die, spin) : '<span style="font-size:70px">🎲</span>'}<span>${st.myTurn ? t('rollDie') : t('waitTurn')}</span></button>`;
    area.querySelector('.slhint').innerHTML = hint(t('sl.hint'));
  },
};
