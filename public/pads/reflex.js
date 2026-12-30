// The whole screen is the button. It mirrors the light on the TV, so you can play looking at either.
export default {
  mount(area, ctx) {
    area.innerHTML = '<button class="rfbtn"><b></b><span></span></button>';
    area.querySelector('.rfbtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      const st = this.st; if (!st || st.ms != null || st.early || st.phase === 'result') return;
      ctx.vibrate(30); ctx.send({ t: 'act', a: 'tap' });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, b = area.querySelector('.rfbtn');
    b.className = 'rfbtn ' + st.phase + (st.early ? ' early' : '');
    b.querySelector('b').textContent = st.early ? t('rf.tooSoon') : st.ms != null ? `${st.ms} ms` : st.phase === 'go' ? t('rf.tapNow') : st.phase === 'result' ? (st.pts > 0 ? `+${st.pts}` : st.pts < 0 ? '−1' : '·') : t('rf.wait');
    b.querySelector('span').textContent = `${t('round', { n: st.round })}/${st.rounds} · ${st.score} ${t('y.pts')}`;
  },
};
