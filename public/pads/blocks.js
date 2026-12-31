import { hint } from './common.js';

// Block Rain: big buttons to slide, turn and drop your piece. Holding left, right or down repeats.
const BTNS = [['left', '◀'], ['turn', '⟳'], ['right', '▶'], ['down', '▼'], ['drop', '⤓']];
export default {
  mount(area, ctx) {
    area.innerHTML = `<div class="bktop"></div><div class="bkpad">${BTNS.map(([a, s]) => `<button class="btn ${a === 'drop' ? 'primary' : 'ghost'} bk-${a}" data-a="${a}">${s}</button>`).join('')}</div><div class="bkhint"></div>`;
    let rep = null;
    const stop = () => { clearTimeout(rep); clearInterval(rep); rep = null; };
    area.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-a]'); if (!b || !this.st?.myTurn) return;
      e.preventDefault(); const a = b.dataset.a; ctx.vibrate(10); ctx.send({ t: 'act', a });
      stop();
      if (a === 'left' || a === 'right' || a === 'down') rep = setTimeout(() => { rep = setInterval(() => ctx.send({ t: 'act', a }), a === 'down' ? 45 : 70); }, 190);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => area.addEventListener(ev, stop));
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.bktop').innerHTML = `<div class="score">⭐ ${st.score} · ${t('bk.rows')} ${st.lines}${st.n > 1 ? ` · #${st.rank}/${st.n}` : ''}</div>`;
    area.querySelectorAll('[data-a]').forEach(b => b.disabled = !st.myTurn);
    area.querySelector('.bkhint').innerHTML = hint(st.out ? t('bk.youOut') : st.phase === 'ready' ? t('bk.getReady') : t('bk.hint'));
  },
};
