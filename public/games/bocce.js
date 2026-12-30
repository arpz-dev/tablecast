// Bocce (petanque style): two teams roll heavy balls at a small target ball, the jack. The team that is not
// closest throws next. When all balls are thrown, the closest team scores one point for every ball nearer than
// the other team's best. Balls knock each other (and the jack) around. First team to 9.
// The rules side simulates each throw (rolling friction on gravel, collisions, the boards) and sends the paths.
import { msg, pub, gauss, Sides } from './common.js';

export const COURT = { w: 4, l: 15 }, R = 0.05, JACK = 0.022;
const BALLS = 4, WIN = 9, FRICTION = 2.0, STEP = 1 / 200;

// roll ball `k` of `balls` (others at rest); returns the final balls and the frames of every ball that moved
export function simulate(balls, k, a, speed) {
  const b = balls.map(x => ({ ...x, vx: 0, vz: 0 }));
  b[k].vx = Math.sin(a) * speed; b[k].vz = Math.cos(a) * speed;
  const frames = [], hw = COURT.w / 2;
  let t = 0, rec = 1;
  while (t < 12) {
    let moving = false;
    for (const o of b) {
      const v = Math.hypot(o.vx, o.vz); if (v < 0.01) { o.vx = o.vz = 0; continue; }
      moving = true;
      const nv = Math.max(0, v - FRICTION * STEP * (o.jack ? 1.3 : 1)); o.vx *= nv / v; o.vz *= nv / v;
      o.x += o.vx * STEP; o.z += o.vz * STEP;
      const r = o.jack ? JACK : R;
      if (o.x < -hw + r) { o.x = -hw + r; o.vx = -o.vx * 0.5; }
      if (o.x > hw - r) { o.x = hw - r; o.vx = -o.vx * 0.5; }
      if (o.z > COURT.l - r) { o.z = COURT.l - r; o.vz = -o.vz * 0.4; }
      if (o.z < r) { o.z = r; o.vz = -o.vz * 0.4; }
    }
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), min = (p.jack ? JACK : R) + (q.jack ? JACK : R);
      if (d >= min || d < 1e-9) continue;
      const nx = dx / d, nz = dz / d, mp = p.jack ? 0.25 : 1, mq = q.jack ? 0.25 : 1;
      const rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
      const push = (min - d) / 2; p.x -= nx * push; p.z -= nz * push; q.x += nx * push; q.z += nz * push;
      if (rel <= 0) continue;
      const imp = (1.85 * rel) / (1 / mp + 1 / mq);
      p.vx -= imp / mp * nx; p.vz -= imp / mp * nz; q.vx += imp / mq * nx; q.vz += imp / mq * nz;
    }
    t += STEP;
    if ((rec += STEP) >= 1 / 30) { rec = 0; frames.push(b.map(o => [+o.x.toFixed(3), +o.z.toFixed(3)])); }
    if (!moving) break;
  }
  frames.push(b.map(o => [+o.x.toFixed(3), +o.z.toFixed(3)]));
  return { balls: b.map(({ vx, vz, ...o }) => o), frames };
}
const dist = (o, j) => Math.hypot(o.x - j.x, o.z - j.z);

export default class Bocce {
  static meta = { cat: 'sports', tag: 'motion', name: 'Bocce', min: 1, max: 8, botFill: 2, players: '1-8' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.points = { a: 0, b: 0 }; this.end = 0; this.throwId = 0; this.anim = null;
    this.starts = 'a';
    this.over = false; this.winner = null;
    this.newEnd();
  }
  get cur() { return this.sides.current(this.side); }
  newEnd() {
    this.end++; this.pause = false; this.result = null;
    // the jack lands somewhere between 6 and 10 metres
    this.balls = [{ jack: true, x: +(gauss() * 0.5).toFixed(2), z: +(6 + Math.random() * 4).toFixed(2) }];
    this.left = { a: BALLS, b: BALLS };
    this.side = this.starts; this.starts = this.starts === 'a' ? 'b' : 'a';
    this.msg = msg('bc.end', { n: this.end, name: this.cur.name });
  }
  get jack() { return this.balls[0]; }
  best(side) { const d = this.balls.filter(o => o.side === side).map(o => dist(o, this.jack)); return d.length ? Math.min(...d) : Infinity; }
  // who throws next: the team that is not holding the point (while it has balls)
  nextSide() {
    const { a, b } = this.left;
    if (!a && !b) return null;
    if (!a) return 'b'; if (!b) return 'a';
    const da = this.best('a'), db = this.best('b');
    if (da === Infinity && db === Infinity) return this.side;
    return da < db ? 'b' : 'a';
  }

  throwBall(a, power) {
    const side = this.side, speed = 1 + Math.max(0, Math.min(1, power)) * 7.5;
    this.balls.push({ side, pid: this.cur.id, x: 0, z: 0.3 });
    const r = simulate(this.balls, this.balls.length - 1, a, speed);
    this.balls = r.balls; this.left[side]--;
    this.anim = { frames: r.frames, id: ++this.throwId, by: this.cur.id, ms: r.frames.length * 33 };
    this.sides.advance(side);
    const holder = this.best('a') < this.best('b') ? 'a' : 'b';
    this.msg = msg(holder === side ? 'bc.point' : 'bc.short', { name: this.players.find(p => p.id === this.anim.by).name });
    this.pause = true; this.until = Date.now() + this.anim.ms + 900;
  }
  advance() {
    this.pause = false;
    if (this.result) { if (this.over) return; return this.newEnd(); }
    const n = this.nextSide();
    if (n) { this.side = n; this.msg = msg('bc.turn', { name: this.cur.name, n: this.left[n] }); return; }
    // the end is over: count the winning team's balls inside the other's best
    const da = this.best('a'), db = this.best('b'), w = da < db ? 'a' : 'b', other = w === 'a' ? db : da;
    const n2 = this.balls.filter(o => o.side === w && dist(o, this.jack) < other).length;
    this.points[w] += n2; this.result = { side: w, n: n2 };
    this.msg = msg('bc.scored', { side: { t: w === 'a' ? 'bc.red' : 'bc.blue' }, n: n2 });
    if (this.points[w] >= WIN) { this.over = true; this.winner = w; this.msg = msg('bc.win', { side: { t: w === 'a' ? 'bc.red' : 'bc.blue' }, n: this.points[w] }); return; }
    this.pause = true; this.until = Date.now() + 3200;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'throw' || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return { error: 'e.illegal' };
    this.throwBall(m.angle, m.power);
  }

  // bots try throws on the simulator: get close to the jack, or knock away the other team's best ball
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(150, this.until - Date.now()) : 1400; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until) this.advance(); return; }
    const side = this.side, opp = side === 'a' ? 'b' : 'a', j = this.jack;
    const direct = Math.atan2(j.x, j.z - 0.3), need = Math.sqrt(2 * FRICTION * (j.z - 0.3));
    let best = null;
    for (let k = 0; k < 70; k++) {
      const a = direct + gauss() * 0.06, p = Math.max(0, Math.min(1, ((need * (0.85 + Math.random() * 0.5)) - 1) / 7.5));
      const balls = [...this.balls, { side, x: 0, z: 0.3 }], r = simulate(balls, balls.length - 1, a, 1 + p * 7.5);
      const jj = r.balls[0], mine = Math.min(...r.balls.filter(o => o.side === side).map(o => dist(o, jj)));
      const theirs = Math.min(Infinity, ...r.balls.filter(o => o.side === opp).map(o => dist(o, jj)));
      const v = mine - Math.min(theirs, 3);
      if (!best || v < best.v) best = { a, p, v };
    }
    this.throwBall(best.a + gauss() * 0.012, best.p * (1 + gauss() * 0.05));
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), turnId: this.pause ? null : this.cur.id, side: this.side, balls: this.balls, left: this.left, points: this.points, end: this.end, win: WIN,
      anim: this.anim, result: this.result, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.sides.of(pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, side: p.side, balls: this.balls, left: this.left, points: this.points, throwId: this.throwId,
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
