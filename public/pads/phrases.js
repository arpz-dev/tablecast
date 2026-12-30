import { once, countdown, escH } from './kit.js';

// Silly Phrases: tap the answer card that fits the gap best; the judge taps the winner.
const blank = (p, txt) => escH(p).replace('___', `<u>${txt ? escH(txt) : '_____'}</u>`);
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${st.judge ? '⚖️ ' + t('ph.youJudge') : ''} <span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    once(main, st.key, () => {
      const pr = `<div class="phq">${blank(st.prompt, st.picked)}</div>`;
      if (st.phase === 'pick' && !st.judge && !st.picked) {
        main.innerHTML = `${pr}<div class="phhand">${st.hand.map(h => `<button class="pha" data-c="${h.c}">${escH(h.text)}</button>`).join('')}</div>`;
        main.querySelector('.phhand').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; ctx.vibrate(20); main.querySelectorAll('.pha').forEach(x => x.disabled = true); ctx.send({ t: 'act', a: 'pick', card: +b.dataset.c }); };
      } else if (st.phase === 'judge' && st.judge && st.subs) {
        main.innerHTML = `${pr}<p class="kp">${t('ph.chooseBest')}</p><div class="phhand">${st.subs.map((s, i) => `<button class="pha" data-i="${i}">${escH(s)}</button>`).join('')}</div>`;
        main.querySelector('.phhand').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; ctx.vibrate(30); ctx.send({ t: 'act', a: 'choose', i: +b.dataset.i }); };
      } else main.innerHTML = `${pr}<div class="kbig">${st.judge ? '⚖️' : st.phase === 'reveal' ? '🏅' : '😏'}</div><p class="kp">${st.phase === 'pick' && st.judge ? t('ph.waitPicks') : st.phase === 'judge' ? t('ph.waitJudge', { name: escH(st.turnName) }) : ''}</p>`;
    });
  },
};
