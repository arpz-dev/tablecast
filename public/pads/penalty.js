import { hint } from './common.js';

// Shooter: put a finger on the goal to aim and hold to charge the shot; let go to shoot. More power is harder
// to save but less accurate. Keeper: pick where to dive.
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="pkinfo"></div><div class="pkgoal"><div class="aim"></div><div class="bar"><i></i></div></div><div class="pkkeep row2"></div><div class="pkhint"></div>';
    const goal = area.querySelector('.pkgoal'), aimEl = goal.querySelector('.aim'), bar = goal.querySelector('.bar i');
    let aim = null, t0 = 0, raf = 0;
    const power = () => Math.min(1, (performance.now() - t0) / 1300);
    const draw = () => { if (!aim) return; bar.style.width = power() * 100 + '%'; raf = requestAnimationFrame(draw); };
    const set = e => {
      const r = goal.getBoundingClientRect();
      // the goal mouth is the inner 80% of the picture; outside it the shot goes wide
      aim = { x: ((e.clientX - r.left) / r.width - 0.5) / 0.4, y: (1 - (e.clientY - r.top) / r.height) / 0.8 };
      aimEl.style.left = (e.clientX - r.left) + 'px'; aimEl.style.top = (e.clientY - r.top) + 'px';
    };
    goal.addEventListener('pointerdown', e => {
      if (this.st?.role !== 'shoot' || this.st.done) return;
      goal.setPointerCapture(e.pointerId); set(e); t0 = performance.now(); goal.classList.add('aiming'); draw();
    });
    goal.addEventListener('pointermove', e => { if (aim) set(e); });
    goal.addEventListener('pointerup', () => {
      if (!aim) return;
      const p = power(), a = aim; aim = null; cancelAnimationFrame(raf); goal.classList.remove('aiming');
      ctx.vibrate(40); ctx.send({ t: 'act', a: 'shoot', x: +a.x.toFixed(3), y: +a.y.toFixed(3), power: +p.toFixed(2) });
    });
    goal.addEventListener('pointercancel', () => { aim = null; goal.classList.remove('aiming'); });
    area.querySelector('.pkkeep').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || this.st?.role !== 'keep' || this.st.done) return;
      ctx.vibrate(30); ctx.send({ t: 'act', a: 'dive', d: b.dataset.d });
    });
  },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const row = s => [...st.kicks[s].map(g => g ? '⚽' : '❌'), ...Array(Math.max(0, 5 - st.kicks[s].length)).fill('○')].join(' ');
    area.querySelector('.pkinfo').innerHTML = `<div class="score">🔵 ${row('a')} · ${st.kicks.a.filter(Boolean).length}</div><div class="score">🔴 ${row('b')} · ${st.kicks.b.filter(Boolean).length}</div>`;
    const shoot = st.role === 'shoot' && !st.done, keep = st.role === 'keep' && !st.done;
    area.querySelector('.pkgoal').classList.toggle('hidden', st.role !== 'shoot');
    area.querySelector('.pkgoal').classList.toggle('off', !shoot);
    area.querySelector('.pkkeep').innerHTML = st.role === 'keep' ? [['l', '⬅'], ['c', '⬆'], ['r', '➡']].map(([d, a]) => `<button class="btn ${keep ? 'primary' : 'ghost'} big" data-d="${d}" ${keep ? '' : 'disabled'}>${a}</button>`).join('') : '';
    const side = t('youPlay', { side: st.side === 'a' ? `🔵 ${t('pk.blue')}` : `🔴 ${t('pk.red')}` });
    area.querySelector('.pkhint').innerHTML = hint(shoot ? t('pk.shootHint') : keep ? t('pk.keepHint', { name: ctx.esc(st.shooterName) }) : st.role ? t('e.wait') : t('pk.watch', { side, shooter: ctx.esc(st.shooterName), keeper: ctx.esc(st.keeperName) }));
  },
};
