import { typeBox, once, countdown, escH } from './kit.js';

// Truth or Bluff: write your fake (or confirm the truth if you hold it); the detective fishes on their phone.
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${st.det ? `🎣 ${st.pot}` : ''} <span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    once(main, st.key, () => {
      const q = `<div class="bfq">❓ ${escH(st.q)}</div>`;
      if (st.phase === 'write' && st.det) main.innerHTML = `${q}<div class="kbig">🕵️</div><p class="kp">${t('bf.youDet')}</p>`;
      else if (st.phase === 'write' && st.wrote) main.innerHTML = `${q}<div class="kbig">🤫</div><p class="kp">${t('bf.sent', { w: escH(st.wrote) })}</p>`;
      else if (st.phase === 'write' && st.teller) {
        main.innerHTML = `${q}<div class="bftruth">🐟 ${t('bf.youTruth')}<b>${escH(st.truth)}</b></div><button class="btn primary big bfok">✔ ${t('bf.sendTruth')}</button>`;
        main.querySelector('.bfok').onclick = () => ctx.send({ t: 'act', a: 'write', text: st.truth });
      } else if (st.phase === 'write') {
        main.innerHTML = `${q}<p class="kp">🎭 ${t('bf.invent')}</p><div class="ktype"></div>`;
        typeBox(main.querySelector('.ktype'), { ph: t('bf.ph'), max: 60, onSend: v => ctx.send({ t: 'act', a: 'write', text: v }) }).focus();
      } else if (st.phase === 'hunt' && st.det) {
        main.innerHTML = `${q}<p class="kp">${t('bf.huntHint')}</p><div class="bflist"></div><button class="btn big bfbank">💰 ${t('bf.bank')}</button>`;
        main.querySelector('.bflist').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; ctx.vibrate(25); ctx.send({ t: 'act', a: 'fish', i: +b.dataset.i }); });
        main.querySelector('.bfbank').onclick = () => ctx.send({ t: 'act', a: 'bank' });
      } else main.innerHTML = `${q}<div class="kbig">${st.phase === 'hunt' ? '🎣' : '📺'}</div><p class="kp">${st.phase === 'hunt' ? t('bf.watch', { name: escH(st.turnName) }) : ''}</p>`;
    });
    const list = main.querySelector('.bflist');
    if (list && st.answers) {
      list.innerHTML = st.answers.map((a, i) => `<button class="bfa ${a.out ? (a.truth ? 'truth' : 'out') : ''}" data-i="${i}" ${a.out ? 'disabled' : ''}><b>${String.fromCharCode(65 + i)}</b> ${escH(a.text)}</button>`).join('');
      const bank = main.querySelector('.bfbank'); if (bank) bank.disabled = !st.pot;
    }
  },
};
