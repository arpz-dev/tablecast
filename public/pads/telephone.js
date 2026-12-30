import { hint } from './common.js';
import { InkPad, drawInk, ASPECT } from './ink.js';
import { typeBox, once, countdown, escH } from './kit.js';

// Broken Telephone: draw what you are given, or write what the drawing you are given shows.
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.step + 1}/${st.steps}</b><span>${t('tp.step')}</span></div><div class="score"><span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    once(main, st.key + ':' + st.done, () => {
      this.ink?.stop(); this.ink = null;
      if (st.done || !st.prompt) {
        main.innerHTML = `<div class="kbig">${st.phase === 'show' ? '📺' : '✅'}</div><p class="kp">${st.phase === 'show' ? t('tp.lookTv') : t('tp.waitOthers')}</p>`;
      } else if (st.phase === 'draw') {
        main.innerHTML = `<div class="kword">✏️ ${t('tp.drawThis')} <b>${escH(st.prompt.text)}</b></div><div class="kink"></div><button class="btn primary big kdone">✔ ${t('tp.done')}</button>`;
        this.ink = new InkPad(main.querySelector('.kink'), { send: (s, live, cmd) => { if (!live) ctx.send(cmd ? { t: 'act', a: cmd } : { t: 'act', a: 'ink', s }); } });
        main.querySelector('.kdone').onclick = () => ctx.send({ t: 'act', a: 'done' });
      } else {
        main.innerHTML = `<div class="kword">🔍 ${t('tp.whatIs')}</div><div class="kview"><canvas></canvas></div><div class="ktype"></div>`;
        const cv = main.querySelector('canvas'), w = Math.min(main.clientWidth || 320, 520);
        cv.width = w * 2; cv.height = Math.round(w * 2 / ASPECT); cv.style.width = w + 'px';
        drawInk(cv.getContext('2d'), st.prompt.ink, cv.width, cv.height);
        typeBox(main.querySelector('.ktype'), { ph: t('tp.writePh'), onSend: v => ctx.send({ t: 'act', a: 'text', text: v }) });
      }
    });
    if (!area.querySelector('.phint')) area.insertAdjacentHTML('beforeend', hint(t('tp.hint')));
  },
};
