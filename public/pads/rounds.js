import { once, countdown, escH } from './kit.js';

// Three Rounds: the clue-giver sees the word with "got it" and "skip"; the other team sees it too, to keep the
// giver honest; the giver's team-mates see nothing and shout out guesses.
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.team[st.side]}</b><span>${t('team', { x: st.side })}</span></div><div class="score">${t('tr.r' + st.round)} · <span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    once(main, st.key, () => {
      if (st.me && st.phase === 'ready') {
        main.innerHTML = `<div class="kbig">${['', '🗣️', '☝️', '🤸'][st.round]}</div><p class="kp">${t('tr.how' + st.round)}</p><button class="btn primary big kgo">▶ ${t('fh.start')}</button>`;
        main.querySelector('.kgo').onclick = () => ctx.send({ t: 'act', a: 'go' });
      } else if (st.me && st.phase === 'play') {
        main.innerHTML = `<div class="kword big"><b class="trw"></b></div><p class="kp">${t('tr.how' + st.round)}</p><div class="kbtns"><button class="btn big trskip">⏭ ${t('tr.skip')}</button><button class="btn primary big tryes">✅ ${t('tr.got')}</button></div>`;
        main.querySelector('.tryes').onclick = () => { ctx.vibrate(40); ctx.send({ t: 'act', a: 'yes' }); };
        main.querySelector('.trskip').onclick = () => { ctx.vibrate(15); ctx.send({ t: 'act', a: 'skip' }); };
      } else if (st.phase === 'play' && st.rival) {
        main.innerHTML = `<p class="kp">${t('tr.watch', { name: escH(st.turnName) })}</p><div class="kword big"><b class="trw"></b></div>`;
      } else if (st.phase === 'play') {
        main.innerHTML = `<div class="kbig">🗯️</div><p class="kp">${t('tr.guess', { name: escH(st.turnName) })}</p>`;
      } else {
        main.innerHTML = `<div class="kbig">⏳</div><p class="kp">${escH(ctx.fmt(st.msg))}</p>`;
      }
    });
    const w = main.querySelector('.trw'); if (w) w.textContent = st.word ? `${st.word.emoji} ${st.word.w}` : '';
  },
};
