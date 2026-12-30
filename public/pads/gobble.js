import { Swing } from './motion.js';

// Gobblers: the whole screen is the chomp button; with motion on, a jab of the phone chomps too.
export default {
  motion: true,
  mount(area, ctx) {
    area.innerHTML = '<button class="rfbtn gbbtn"><b>⚪</b><span></span></button>';
    const go = () => { if (!this.st?.myTurn) return; ctx.vibrate(20); ctx.send({ t: 'act', a: 'chomp' }); };
    area.querySelector('.gbbtn').addEventListener('pointerdown', e => { e.preventDefault(); go(); });
    this.sw?.stop(); this.sw = null;
    if (ctx.useMotion) this.sw = new Swing({ threshold: 10, cooldown: 300, onSwing: () => { if (!area.querySelector('.gbbtn')) return this.sw?.stop(); go(); } });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, b = area.querySelector('.gbbtn');
    b.style.setProperty('--c', st.color || '#7c4dff');
    b.className = 'rfbtn gbbtn ' + (st.phase === 'play' ? 'go' : 'wait');
    b.querySelector('b').textContent = st.phase === 'ready' ? t('gb.getReady') : `⚪ ${st.score}`;
    b.querySelector('span').textContent = st.phase === 'play' ? `${t(this.sw ? 'gb.jab' : 'gb.tap')} · #${st.rank}/${st.n}` : '';
  },
};
