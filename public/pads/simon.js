import { hint } from './common.js';
import { STEP, LEAD } from '../games/simon.js';

const COL = ['#22c55e', '#ef4444', '#facc15', '#3b82f6'];
// Echo: four big coloured pads. They flash along with the TV while it shows the sequence, then you repeat it.
export default {
  mount(area, ctx) {
    area.innerHTML = `<div class="smtop score"></div><div class="smpad">${COL.map((c, i) => `<button class="smb" data-c="${i}" style="--c:${c}"></button>`).join('')}</div><div class="smhint"></div>`;
    area.querySelector('.smpad').addEventListener('pointerdown', e => {
      const b = e.target.closest('.smb'); if (!b || !this.st?.myTurn) return;
      e.preventDefault(); ctx.vibrate(15); b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 180);
      ctx.send({ t: 'act', a: 'press', c: +b.dataset.c });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    area.querySelector('.smtop').innerHTML = st.out ? `💤 ${t('sm.youOut', { n: st.best })}` : `🧠 ${t('sm.len')} <b>${st.len}</b>${st.phase === 'input' ? ` · ${st.got}/${st.len}` : ''}`;
    area.querySelector('.smpad').classList.toggle('off', !st.myTurn);
    area.querySelector('.smhint').innerHTML = hint(st.out ? t('sm.watchOthers') : st.phase === 'show' ? t('sm.lookTv') : st.state === 'ok' ? t('sm.ok') : st.state === 'fail' ? t('sm.fail') : st.myTurn ? t('sm.yourGo') : '');
    if (st.phase === 'show' && st.seq && this.round !== st.round) {
      this.round = st.round; cancelAnimationFrame(this.raf);
      const t0 = performance.now(), btns = [...area.querySelectorAll('.smb')];
      const tick = () => {
        const el = performance.now() - t0 - LEAD, k = Math.floor(el / STEP), on = el >= 0 && k < st.seq.length && el - k * STEP < STEP * 0.7;
        btns.forEach((b, i) => b.classList.toggle('lit', on && st.seq[k] === i));
        if (k < st.seq.length && area.isConnected) this.raf = requestAnimationFrame(tick); else btns.forEach(b => b.classList.remove('lit'));
      };
      tick();
    }
  },
};
