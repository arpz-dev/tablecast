// Gobblers (tragabolas): a round arena full of bouncing balls and a hungry creature on every side. Tap (or jab the
// phone) to make yours lunge forward and gulp whatever ball is in front of its mouth. Balls drop in waves from the
// middle; when they are all eaten, the fattest creature wins.
import { msg, pub, clamp } from './common.js';

export const ARENA = 4, BALL = 0.17, REACH = 1.35, MOUTH = 0.5;
const LUNGE = 0.42, COOL = 0.5, STEPS = 3, READY = 3, MAXT = 80;
export const seatAngle = (i, n) => Math.PI / 2 + (i / n) * Math.PI * 2;
// where a creature's mouth is, from 0 (resting at the rim) to 1 (fully out)
export const mouthAt = (i, n, ext) => { const a = seatAngle(i, n), r = ARENA - 0.35 - ext * REACH; return { x: Math.cos(a) * r, z: Math.sin(a) * r }; };
export const extOf = t => t == null || t >= LUNGE ? 0 : Math.sin(Math.PI * t / LUNGE);

export default class Gobble {
  static meta = { cat: 'party', tag: 'new', name: 'Gobblers', min: 1, max: 8, botFill: 4, players: '1-8' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, t: null, cool: 0, chomps: 0, think: Math.random() }));
    const n = this.players.length;
    this.total = 12 + n * 3; this.waiting = this.total; this.balls = [];
    this.phase = 'ready'; this.clock = READY; this.time = 0; this.nextWave = 0; this.wave = 0;
    this.over = false; this.winner = null; this.msg = msg('gb.ready');
  }
  drop(k) {
    for (let j = 0; j < k && this.waiting > 0; j++, this.waiting--) {
      const a = Math.random() * Math.PI * 2, v = 1.6 + Math.random() * 1.6;
      this.balls.push({ x: Math.cos(a) * 0.3, z: Math.sin(a) * 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v });
    }
    this.wave++;
  }
  chomp(p) {
    if (this.phase !== 'play' || p.cool > 0) return;
    p.t = 0; p.cool = COOL; p.chomps++;
  }
  tick(dt) {
    if (this.over) return;
    if (this.phase === 'ready') {
      this.clock -= dt;
      if (this.clock <= 0) { this.phase = 'play'; this.drop(Math.ceil(this.total * 0.45)); this.nextWave = 6; this.msg = msg('gb.go'); this.phoneDirty = true; }
      return;
    }
    this.time += dt;
    if (this.waiting > 0 && (this.time >= this.nextWave || this.balls.length < 3)) { this.drop(Math.ceil(this.total * 0.3)); this.nextWave = this.time + 6; this.msg = msg('gb.wave'); }
    this.bots(dt);
    const h = dt / STEPS, n = this.players.length;
    for (let s = 0; s < STEPS; s++) {
      for (const b of this.balls) {
        b.x += b.vx * h; b.z += b.vz * h;
        const r = Math.hypot(b.x, b.z), lim = ARENA - BALL;
        if (r > lim) {
          const nx = b.x / r, nz = b.z / r, dot = b.vx * nx + b.vz * nz;
          b.x = nx * lim; b.z = nz * lim;
          if (dot > 0) { b.vx -= 2 * dot * nx; b.vz -= 2 * dot * nz; }
          // the rim is slightly tilted inwards, like a bowl, so balls drift back to the middle
          b.vx -= nx * 0.4; b.vz -= nz * 0.4;
        }
        // keep them lively: a minimum and a maximum speed
        const v = Math.hypot(b.vx, b.vz);
        if (v < 1.1) { const k = 1.1 / Math.max(v, 0.01); b.vx = v < 0.01 ? (Math.random() - 0.5) * 2 : b.vx * k; b.vz = v < 0.01 ? (Math.random() - 0.5) * 2 : b.vz * k; }
        else if (v > 4.2) { b.vx *= 4.2 / v; b.vz *= 4.2 / v; }
      }
      for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
        const p = this.balls[i], q = this.balls[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (d >= BALL * 2 || d < 1e-6) continue;
        const nx = dx / d, nz = dz / d, push = (BALL * 2 - d) / 2;
        p.x -= nx * push; p.z -= nz * push; q.x += nx * push; q.z += nz * push;
        const rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
        if (rel > 0) { p.vx -= rel * nx; p.vz -= rel * nz; q.vx += rel * nx; q.vz += rel * nz; }
      }
      // mouths on their way out swallow what they touch
      this.players.forEach((p, i) => {
        if (p.t == null || p.t > LUNGE * 0.65) return;
        const m = mouthAt(i, n, extOf(p.t));
        for (let k = this.balls.length - 1; k >= 0; k--) {
          const b = this.balls[k];
          if (Math.hypot(b.x - m.x, b.z - m.z) < MOUTH) { this.balls.splice(k, 1); p.score++; this.phoneDirty = true; }
        }
      });
    }
    for (const p of this.players) {
      if (p.t != null) { p.t += dt; if (p.t >= LUNGE) p.t = null; }
      p.cool = Math.max(0, p.cool - dt);
    }
    if ((!this.balls.length && !this.waiting) || this.time >= MAXT) this.finish();
  }
  // bots lunge when a ball is heading into their mouth's path, with a reaction delay and the odd miss
  bots(dt) {
    const n = this.players.length;
    this.players.forEach((p, i) => {
      if (!p.bot || p.cool > 0) return;
      p.think -= dt; if (p.think > 0) return;
      p.think = 0.08 + Math.random() * 0.12;
      const a = seatAngle(i, n), ax = Math.cos(a), az = Math.sin(a);
      const soon = this.balls.some(b => {
        const fx = b.x + b.vx * 0.15, fz = b.z + b.vz * 0.15, along = fx * ax + fz * az, side = Math.abs(-fx * az + fz * ax);
        return side < MOUTH * 0.9 && along > ARENA - 0.35 - REACH && along < ARENA;
      });
      if (soon ? Math.random() < 0.55 : Math.random() < 0.04) this.chomp(p);
    });
  }
  finish() {
    this.over = true; this.phase = 'over'; this.phoneDirty = true;
    const best = Math.max(...this.players.map(p => p.score)), w = this.players.filter(p => p.score === best);
    this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
    this.msg = w.length === 1 ? msg('gb.win', { name: w[0].name, n: best }) : msg('draw');
  }
  action(pid, m) {
    if (this.over || m.a !== 'chomp') return;
    const p = this.players.find(x => x.id === pid); if (p) this.chomp(p);
  }
  publicState() {
    const r = v => Math.round(v * 100) / 100;
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, e: r(extOf(p.t)) })), balls: this.balls.map(b => [r(b.x), r(b.z)]),
      phase: this.phase, left: this.waiting + this.balls.length, total: this.total, clock: Math.ceil(this.clock), turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const i = this.players.findIndex(p => p.id === pid); if (i < 0) return { spectator: true, msg: this.msg };
    const p = this.players[i], rank = 1 + this.players.filter(q => q.score > p.score).length;
    return { myTurn: !this.over && this.phase === 'play', phase: this.phase, score: p.score, rank, n: this.players.length, color: p.color, over: this.over, winner: this.winner, msg: this.msg };
  }
}
