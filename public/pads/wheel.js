import { typeBox, once, countdown, escH } from './kit.js';

// Letter Wheel: the clue and a box for the answer, plus "pass".
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">🔤 ${st.left_} · <span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    once(main, st.key + ':' + st.myTurn, () => {
      const c = st.clue;
      const head = c ? `<div class="whl">${escH(c.l)}</div><div class="whk">${t(c.kind === 'c' ? 'wh.has' : 'wh.starts', { l: escH(c.l) })}</div><div class="whc">${escH(c.clue)}</div>` : '';
      if (st.myTurn) {
        main.innerHTML = `${head}<div class="ktype"></div><button class="btn big whpass">🔄 ${t('wh.passBtn')}</button>`;
        typeBox(main.querySelector('.ktype'), { ph: t('wh.ph'), onSend: v => ctx.send({ t: 'act', a: 'answer', text: v }) }).focus();
        main.querySelector('.whpass').onclick = () => ctx.send({ t: 'act', a: 'pass' });
      } else main.innerHTML = `${head}<p class="kp">${t('wh.waiting', { name: escH(st.turnName) })}</p>`;
    });
  },
};
