import { hint } from './common.js';

// Tap to dig, or switch to the flag; a long press also plants a flag. Tapping an opened number with all its
// flags placed opens everything around it.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="mninfo"></div><div class="mnboard"></div><div class="mnmode row2"></div><div class="mnhint"></div>';
    this.mode = 'dig';
    const board = area.querySelector('.mnboard');
    let press = null;
    const send = (a, i) => { if (!this.st?.myTurn) return; ctx.vibrate(a === 'flag' ? 40 : 12); ctx.send({ t: 'act', a, i }); };
    board.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const i = +b.dataset.i;
      press = { i, timer: setTimeout(() => { press.long = true; send('flag', i); }, 450) };
    });
    const up = e => {
      if (!press) return; clearTimeout(press.timer);
      if (!press.long) send(this.mode, press.i);
      press = null;
    };
    board.addEventListener('pointerup', up);
    board.addEventListener('pointercancel', () => { if (press) clearTimeout(press.timer); press = null; });
    board.addEventListener('contextmenu', e => e.preventDefault());
    area.querySelector('.mnmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; this.mode = b.dataset.m; this.update(area, this.ctx); });
  },
  update(area, ctx) {
    this.ctx = ctx;
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.mninfo').innerHTML = `<div class="score">💣 ${st.mines - st.flags} · ${t('mn.mine', { n: st.score })}</div>`;
    let h = '';
    for (let i = 0; i < st.W * st.H; i++) {
      const o = st.open[i], f = st.flag[i], n = st.num[i], m = st.mine?.[i];
      h += `<button data-i="${i}" class="${o ? 'o n' + n : ''} ${m ? 'mine' : ''} ${st.boom === i ? 'boom' : ''}" ${f != null && !o ? `style="--c:${st.colors[f]}"` : ''}>${o && n > 0 ? n : !o && f != null ? '⚑' : m ? '✹' : ''}</button>`;
    }
    const b = area.querySelector('.mnboard'); b.style.setProperty('--cols', st.W); b.innerHTML = h;
    area.querySelector('.mnmode').innerHTML = `<button class="btn ${this.mode === 'dig' ? 'primary' : 'ghost'}" data-m="dig">⛏ ${t('mn.dig_')}</button><button class="btn ${this.mode === 'flag' ? 'primary' : 'ghost'}" data-m="flag">⚑ ${t('mn.flag_')}</button>`;
    area.querySelector('.mnhint').innerHTML = hint(st.over ? (st.won ? '🏆' : '💥') : t('mn.hint'));
  },
};
