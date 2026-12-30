// The phone's motion sensors, for controllers you play by moving the phone instead of touching the screen.
//
// motion.tilt   left/right (gamma) and forward/back (beta) tilt in degrees, smoothed
// motion.on(fn) every sensor sample: { acc: {x,y,z} without gravity (m/s²), rot: {alpha,beta,gamma} (°/s), mag, t }
// new Swing({ threshold, onSwing }) turns samples into swings: a burst of movement, reported once with its peak
//
// Browsers only give sensors to pages served over HTTPS (GitHub Pages is), and iPhones ask for permission
// the first time, which has to come from a tap: call motion.enable() from a click handler.
const listeners = new Set();
let gravity = null, started = false, lastSample = 0;

export const motion = {
  // the browser has the API; whether the phone really has sensors is only known once samples arrive
  available: typeof window !== 'undefined' && window.isSecureContext && typeof DeviceMotionEvent !== 'undefined',
  enabled: false,
  get working() { return this.enabled && performance.now() - lastSample < 1500; },
  get wanted() { return localStorage.getItem('tc-motion') !== 'off'; },
  set wanted(v) { localStorage.setItem('tc-motion', v ? 'on' : 'off'); },
  tilt: { alpha: 0, beta: 0, gamma: 0 },

  async enable() {
    if (!this.available) return false;
    // iOS 13+ (and some newer browsers) ask for permission, which must come from a tap. Whatever the answer,
    // what counts is whether samples arrive afterwards.
    try {
      if (typeof DeviceMotionEvent.requestPermission === 'function') await DeviceMotionEvent.requestPermission();
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission();
    } catch {}
    if (!started) {
      started = true;
      addEventListener('devicemotion', onMotion);
      addEventListener('deviceorientation', onOrientation);
    }
    this.enabled = true;
    // wait a moment to see whether samples really arrive (laptops have the API but no sensor)
    await new Promise(r => setTimeout(r, 600));
    return this.working;
  },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

function onOrientation(e) {
  if (e.beta == null) return;
  const k = 0.35; // smoothing
  motion.tilt.beta += (e.beta - motion.tilt.beta) * k;
  motion.tilt.gamma += (e.gamma - motion.tilt.gamma) * k;
  // alpha (turning left/right like a compass) wraps at 360: smooth the shortest way round
  if (e.alpha != null) { const d = ((e.alpha - motion.tilt.alpha + 540) % 360) - 180; motion.tilt.alpha = (motion.tilt.alpha + d * k + 360) % 360; }
}
// difference between two alpha readings, in -180..180
export const turn = (a, b) => ((a - b + 540) % 360) - 180;
function onMotion(e) {
  lastSample = performance.now();
  let a = e.acceleration;
  if (!a || a.x == null) {
    // no gravity-free reading: take gravity out with a low-pass filter
    const g = e.accelerationIncludingGravity; if (!g || g.x == null) return;
    gravity ||= { x: g.x, y: g.y, z: g.z };
    for (const k of ['x', 'y', 'z']) gravity[k] += (g[k] - gravity[k]) * 0.1;
    a = { x: g.x - gravity.x, y: g.y - gravity.y, z: g.z - gravity.z };
  }
  const r = e.rotationRate || {};
  const s = { acc: { x: a.x || 0, y: a.y || 0, z: a.z || 0 }, rot: { alpha: r.alpha || 0, beta: r.beta || 0, gamma: r.gamma || 0 }, t: lastSample };
  s.mag = Math.hypot(s.acc.x, s.acc.y, s.acc.z);
  s.spin = Math.hypot(s.rot.alpha, s.rot.beta, s.rot.gamma);
  for (const fn of listeners) fn(s);
}

// A swing: movement above `threshold` (m/s²) for a moment. Reports the peak and the direction at the peak,
// then waits `cooldown` ms before the next one.
export class Swing {
  constructor({ threshold = 11, cooldown = 400, onSwing, onStart }) {
    this.threshold = threshold; this.cooldown = cooldown; this.onSwing = onSwing; this.onStart = onStart;
    this.cur = null; this.until = 0;
    this.off = motion.on(s => this.feed(s));
  }
  feed(s) {
    if (s.t < this.until) return;
    if (!this.cur) {
      if (s.mag < this.threshold) return;
      this.cur = { t0: s.t, peak: 0, acc: null, first: { ...s.acc }, rot: { alpha: 0, beta: 0, gamma: 0 }, spin: 0 };
      this.onStart?.();
    }
    const c = this.cur;
    if (s.mag > c.peak) { c.peak = s.mag; c.acc = { ...s.acc }; }
    if (s.spin > c.spin) { c.spin = s.spin; c.rot = { ...s.rot }; }
    if (s.mag < this.threshold * 0.45 || s.t - c.t0 > 280) {
      this.cur = null; this.until = s.t + this.cooldown;
      this.onSwing?.(c);
    }
  }
  stop() { this.off(); }
}

// Strength of a swing from 0 to 1 (a gentle swing ~0.2, a hard one 1)
export const power = peak => Math.max(0, Math.min(1, (peak - 9) / 30));

// Hold-swing-release, like the trigger of a games remote: while `el` is held down, the strongest movement is
// recorded; letting go fires with it (or, with fireOnSwing, the swing itself fires as soon as it ends).
// onFire({ peak, acc, first, rot, spin, tilt0, tilt1, ms }) - first is the direction the movement started in.
export function holdSwing(el, { threshold = 10, onFire, onCancel, onHold, canStart = () => true, fireOnSwing = false }) {
  let hold = null, off = null;
  const finish = ok => {
    if (!hold) return;
    const h = hold; hold = null; off?.(); el.classList.remove('held');
    h.tilt1 = { ...motion.tilt }; h.ms = performance.now() - h.t0;
    if (ok && h.peak >= threshold) onFire(h); else onCancel?.(h);
  };
  el.addEventListener('pointerdown', e => {
    if (!canStart()) return;
    e.preventDefault(); el.setPointerCapture?.(e.pointerId);
    hold = { t0: performance.now(), tilt0: { ...motion.tilt }, peak: 0, acc: null, first: null, rot: { alpha: 0, beta: 0, gamma: 0 }, spin: 0 };
    el.classList.add('held'); onHold?.(hold);
    off = motion.on(s => {
      if (!hold) return;
      if (s.mag > hold.peak) { hold.peak = s.mag; hold.acc = { ...s.acc }; }
      if (!hold.first && s.mag > threshold) hold.first = { ...s.acc };
      if (s.spin > hold.spin) { hold.spin = s.spin; hold.rot = { ...s.rot }; }
      if (fireOnSwing && hold.peak >= threshold && s.mag < threshold * 0.4) finish(true);
    });
  });
  el.addEventListener('pointerup', () => finish(true));
  el.addEventListener('pointercancel', () => finish(false));
  return { get hold() { return hold; } };
}

// One controller object that is the touch version or the motion version, whichever the phone uses now
// { mode: true }: tell the game which one is in use, with a { a: 'mode', motion } action
export function dual(touch, moving, { mode = false } = {}) {
  return {
    motion: true,
    mount(area, ctx) {
      this.cur?.stop?.();
      this.cur = ctx.useMotion ? moving : touch;
      if (mode) ctx.send({ t: 'act', a: 'mode', motion: !!ctx.useMotion });
      this.cur.mount(area, ctx);
    },
    update(area, ctx) { return this.cur.update(area, ctx); },
  };
}
