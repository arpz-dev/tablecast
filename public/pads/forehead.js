import { motion, dual } from './motion.js';
import { once, countdown, escH } from './kit.js';

// Who Am I? The guesser's phone shows the word in huge letters (for the others to read) and is played blind:
// touch - tap the right half when you get it, the left half to pass; motion - tilt your head down / up.
function screen(area, ctx, moving) {
  const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
  area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${st.me ? st.got : st.score}</b><span>${st.me ? '✅' : t('y.pts')}</span></div><div class="score"><span class="ktime"></span></div>`;
  countdown(area.querySelector('.ktime'), st.left);
  const fresh = once(main, st.key + ':' + (st.me ? 'me' : 'them'), () => {
    if (st.me && st.phase === 'ready') {
      main.innerHTML = `<div class="kbig">🤳</div><p class="kp">${t(moving ? 'fh.howMotion' : 'fh.howTouch')}</p><button class="btn primary big kgo">▶ ${t('fh.start')}</button>`;
      main.querySelector('.kgo').onclick = () => { ctx.vibrate(30); ctx.send({ t: 'act', a: 'go' }); };
    } else if (st.me && st.phase === 'play') {
      main.innerHTML = `<div class="fhcard"><b class="fhemoji"></b><div class="fhword"></div>${moving ? `<div class="fhtip">⬇ ${t('fh.down')} · ⬆ ${t('fh.up')}</div>` : `<button class="fhpass">⏭ ${t('fh.pass')}</button><button class="fhyes">✅ ${t('fh.yes')}</button>`}</div>`;
      if (!moving) {
        main.querySelector('.fhpass').onclick = () => { ctx.vibrate([30, 30, 30]); ctx.send({ t: 'act', a: 'pass' }); };
        main.querySelector('.fhyes').onclick = () => { ctx.vibrate(60); ctx.send({ t: 'act', a: 'yes' }); };
      }
    } else if (st.phase === 'play' && st.word) {
      main.innerHTML = `<p class="kp">${t('fh.giveClues', { name: escH(st.turnName) })}</p><div class="kword big"><b class="fhemoji"></b> <b class="fhword"></b></div>`;
    } else {
      main.innerHTML = `<div class="kbig">${st.phase === 'recap' ? '🎉' : '⏳'}</div><p class="kp">${st.phase === 'ready' ? t('fh.getReady', { name: escH(st.turnName) }) : escH(ctx.fmt(st.msg))}</p>`;
    }
  });
  const w = main.querySelector('.fhword'); if (w && st.word) { w.textContent = st.word.w; main.querySelector('.fhemoji').textContent = st.word.emoji; }
  return fresh;
}

const touch = { mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>'; }, update(area, ctx) { screen(area, ctx, false); } };

// head down (screen towards the floor) = got it, head up = pass; the phone has to come back upright in between
const moving = {
  mount(area, ctx) {
    area.innerHTML = '<div class="kinfo"></div><div class="kmain"></div>';
    this.stop(); this.armed = true; this.neutral = null;
    const beta = () => { const b = motion.tilt.beta; return b < -90 ? b + 360 : b; };
    const loop = () => {
      if (!area.isConnected) return;
      this.raf = requestAnimationFrame(loop);
      const st = this.st; if (!st?.me || st.phase !== 'play') { this.neutral = null; return; }
      const b = beta(); if (this.neutral == null) this.neutral = Math.max(60, Math.min(120, b));
      const d = b - this.neutral;
      if (this.armed && (d > 42 || d < -42)) {
        this.armed = false; const yes = d > 0;
        ctx.vibrate(yes ? 80 : [30, 30, 30]); ctx.send({ t: 'act', a: yes ? 'yes' : 'pass' });
        const card = area.querySelector('.fhcard'); if (card) { card.classList.remove('yes', 'no'); void card.offsetWidth; card.classList.add(yes ? 'yes' : 'no'); }
      } else if (!this.armed && Math.abs(d) < 18) this.armed = true;
    };
    this.raf = requestAnimationFrame(loop);
  },
  stop() { cancelAnimationFrame(this.raf); },
  update(area, ctx) { this.st = ctx.st; screen(area, ctx, true); },
};

export default dual(touch, moving);
