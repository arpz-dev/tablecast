import { hint } from './common.js';
import { motion, Swing, holdSwing, power, dual } from './motion.js';

// Shooter: put a finger on the goal to aim and hold to charge the shot; let go to shoot. More power is harder
// to save but less accurate. Keeper: pick where to dive.
const touch = {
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

// Motion. Shooter: hold the button, aim by tilting the phone (left/right and up/down) and swing it like a kick;
// the harder the swing, the harder the shot. Keeper: when you see the kick coming, throw the phone to the side
// you dive to (or up, to stay in the middle).
const moving = {
  mount(area, ctx) {
    area.innerHTML = `<div class="pkinfo"></div><div class="pkgoal"><div class="aim"></div><div class="bar"><i></i></div></div>
      <div class="mo-pad"><button class="mo-hold pkshoot">⚽<br>${ctx.t('mo.holdSwing')}</button><div class="mo-big pkkeepmo">🧤</div></div><div class="pkhint"></div>`;
    const goal = area.querySelector('.pkgoal'), aimEl = goal.querySelector('.aim'), btn = area.querySelector('.pkshoot');
    let raf = 0, aim = { x: 0, y: 0.4 };
    const draw = () => {
      const h = ctl.hold; if (!h) return;
      aim = { x: Math.max(-1.4, Math.min(1.4, motion.tilt.gamma / 28)), y: Math.max(0, Math.min(1.4, 0.35 + (motion.tilt.beta - h.tilt0.beta) / 30)) };
      const r = goal.getBoundingClientRect();
      aimEl.style.left = (r.width * (0.5 + aim.x * 0.4)) + 'px'; aimEl.style.top = (r.height * (1 - aim.y * 0.8)) + 'px';
      raf = requestAnimationFrame(draw);
    };
    const ctl = holdSwing(btn, {
      threshold: 10, fireOnSwing: true,
      canStart: () => this.st?.role === 'shoot' && !this.st.done,
      onHold: () => { goal.classList.add('aiming'); requestAnimationFrame(draw); },
      onFire: h => {
        cancelAnimationFrame(raf); goal.classList.remove('aiming');
        ctx.vibrate(40); ctx.send({ t: 'act', a: 'shoot', x: +aim.x.toFixed(3), y: +aim.y.toFixed(3), power: +power(h.peak).toFixed(2) });
      },
      onCancel: () => { cancelAnimationFrame(raf); goal.classList.remove('aiming'); },
    });
    // the keeper dives with a throw of the phone: the way the movement starts says the side
    this.swing?.stop();
    this.swing = new Swing({ threshold: 11, cooldown: 600, onSwing: sw => {
      if (!btn.isConnected) return this.swing.stop();
      if (this.st?.role !== 'keep' || this.st.done) return;
      const a = sw.first;
      const d = Math.abs(a.x) > Math.abs(a.y) * 0.8 ? (a.x < 0 ? 'l' : 'r') : 'c';
      ctx.vibrate(50); ctx.send({ t: 'act', a: 'dive', d });
    } });
  },
  stop() { this.swing?.stop(); },
  update(area, ctx) {
    const st = this.st = ctx.st, t = ctx.t;
    const row = s => [...st.kicks[s].map(g => g ? '⚽' : '❌'), ...Array(Math.max(0, 5 - st.kicks[s].length)).fill('○')].join(' ');
    area.querySelector('.pkinfo').innerHTML = `<div class="score">🔵 ${row('a')} · ${st.kicks.a.filter(Boolean).length}</div><div class="score">🔴 ${row('b')} · ${st.kicks.b.filter(Boolean).length}</div>`;
    const shoot = st.role === 'shoot' && !st.done, keep = st.role === 'keep' && !st.done;
    area.querySelector('.pkgoal').classList.toggle('hidden', st.role !== 'shoot');
    area.querySelector('.pkshoot').classList.toggle('hidden', st.role !== 'shoot');
    area.querySelector('.pkshoot').classList.toggle('off', !shoot);
    area.querySelector('.pkkeepmo').classList.toggle('hidden', st.role !== 'keep');
    const side = t('youPlay', { side: st.side === 'a' ? `🔵 ${t('pk.blue')}` : `🔴 ${t('pk.red')}` });
    area.querySelector('.pkhint').innerHTML = hint(shoot ? t('pk.moShoot') : keep ? t('pk.moKeep', { name: ctx.esc(st.shooterName) }) : st.role ? t('e.wait') : t('pk.watch', { side, shooter: ctx.esc(st.shooterName), keeper: ctx.esc(st.keeperName) }));
  },
};

export default dual(touch, moving);
