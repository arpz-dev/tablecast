// Tap anywhere, as fast as you can. Taps are bundled every 70 ms so a fast finger doesn't flood the connection.
export default {
  mount(area, ctx) {
    area.innerHTML = '<button class="hrbtn"><b></b><span></span></button>';
    let n = 0, timer = 0;
    const flush = () => { timer = 0; if (n) { ctx.send({ t: 'act', a: 'tap', n: Math.min(4, n) }); n = 0; } };
    area.querySelector('.hrbtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      if (!this.st?.myTurn) return;
      n++; ctx.vibrate(8);
      const b = area.querySelector('.hrbtn'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      if (!timer) timer = setTimeout(flush, 70);
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t, b = area.querySelector('.hrbtn');
    b.classList.toggle('go', st.myTurn);
    b.querySelector('b').textContent = st.place ? `🏁 ${st.place}º` : st.phase === 'count' ? st.count : t('hr.tap');
    b.querySelector('span').textContent = st.place ? t('hr.done') : st.phase === 'count' ? t('hr.ready') : t('hr.hint');
  },
};
