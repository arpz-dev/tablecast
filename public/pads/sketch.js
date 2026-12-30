import { hint } from './common.js';
import { InkPad } from './ink.js';
import { typeBox, once, countdown, escH } from './kit.js';

// Draw & Guess / Blind Drawing. The drawer picks one of three words and draws it; the others type guesses.
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; this.ink?.stop(); this.ink = null; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.score}</b><span>${t('y.pts')}</span></div><div class="score">${st.mask ? `<span class="kmask">${escH(st.mask)}</span>` : ''} <span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    once(main, [st.phase, st.turnKey, st.role, st.got].join(), () => {
      this.ink?.stop(); this.ink = null;
      if (st.phase === 'pick' && st.role === 'draw') {
        main.innerHTML = `<h3 class="ktitle">${t('sk.choose')}</h3><div class="kchoices">${st.choices.map((c, i) => `<button class="btn big kchoice" data-i="${i}"><b>${c.emoji}</b>${escH(c.w)}</button>`).join('')}</div>`;
        main.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { ctx.vibrate(20); main.querySelectorAll('button').forEach(x => x.disabled = true); ctx.send({ t: 'act', a: 'choose', i: +b.dataset.i }); });
      } else if (st.phase === 'draw' && st.role === 'draw') {
        main.innerHTML = `<div class="kword">${st.blind ? '🙈 ' : '✏️ '}<b>${escH(st.word)}</b></div><div class="kink"></div>${hint(t(st.blind ? 'sk.blindHint' : 'sk.drawHint'))}`;
        this.ink = new InkPad(main.querySelector('.kink'), { blind: st.blind, send: (s, live, cmd) => ctx.send(cmd ? { t: 'act', a: cmd } : { t: 'act', a: 'ink', s, live }) });
      } else if (st.phase === 'draw' && !st.got) {
        main.innerHTML = `<div class="kbig">👀</div><p class="kp">${t('sk.lookTv')}</p><div class="ktype"></div>`;
        typeBox(main.querySelector('.ktype'), { ph: t('sk.guessPh'), onSend: v => ctx.send({ t: 'act', a: 'guess', text: v }) }).focus();
      } else if (st.phase === 'draw') {
        main.innerHTML = `<div class="kbig">✅</div><p class="kp">${t('sk.youGot', { n: st.gain })}</p><div class="kword"><b>${escH(st.word)}</b></div>`;
      } else {
        main.innerHTML = `<div class="kbig">${st.phase === 'pick' ? '🤔' : '🎨'}</div><p class="kp">${st.phase === 'pick' ? t('sk.waitPick', { name: escH(st.turnName) }) : st.word ? t('sk.wordWas', { w: escH(st.word) }) : ''}</p>`;
      }
    });
  },
};
