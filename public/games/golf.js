// Mini Golf: six holes with walls and obstacles. Players putt in turn (each ball stays where it stopped) until
// everyone has holed out; six strokes is the most a hole can cost (7 if you still miss). Fewest strokes wins.
// The rules side simulates every putt (rolling friction, bounces off walls, the cup's lip) and sends the ball's
// path to the screens, so everyone sees the same roll.
import { msg, pub, rnd, gauss } from './common.js';

// course units are metres: x across (−w/2..w/2), z along (0..l); walls are segments [x1, z1, x2, z2]
export const HOLES = [
  { w: 2, l: 7, par: 2, tee: [0, 0.6], cup: [0, 6.2], walls: [] },
  { w: 3, l: 7, par: 2, tee: [0, 0.6], cup: [0, 6.2], walls: [[-0.7, 3.5, 0.7, 3.5]] },
  { w: 4, l: 7, par: 3, tee: [-1.1, 0.6], cup: [-1.1, 6.2], walls: [[-2, 3.4, 0.9, 3.4]] },
  { w: 3, l: 8, par: 3, tee: [0, 0.6], cup: [0, 7.3], walls: [[-1.5, 2.6, 0.6, 2.6], [-0.6, 5.2, 1.5, 5.2]] },
  { w: 4, l: 6, par: 2, tee: [0, 0.6], cup: [0, 4.6], walls: [[-2, 2.2, -0.35, 3.6], [2, 2.2, 0.35, 3.6]] },
  { w: 5, l: 5.5, par: 3, tee: [-1.5, 0.6], cup: [1.5, 0.8], walls: [[0, 0, 0, 3.6]] },
];
export const BALL = 0.06, CUP = 0.12, MAX_STROKES = 6;
const FRICTION = 0.9, MAX_SPEED = 7, STEP = 1 / 240;

export function allWalls(h) {
  const x = h.w / 2;
  return [[-x, 0, x, 0], [x, 0, x, h.l], [x, h.l, -x, h.l], [-x, h.l, -x, 0], ...h.walls];
}
// roll a ball from (x, z) with a speed (m/s) in direction a (0 = straight down the course, towards +z)
export function simulate(h, x, z, a, speed) {
  const walls = allWalls(h), path = [[x, z]];
  let vx = Math.sin(a) * speed, vz = Math.cos(a) * speed, t = 0, rec = 0, holed = false;
  while (t < 14) {
    const v = Math.hypot(vx, vz);
    if (v < 0.03) break;
    const nv = Math.max(0, v - FRICTION * STEP) * 0.9995; vx *= nv / v; vz *= nv / v;
    x += vx * STEP; z += vz * STEP; t += STEP;
    for (const [x1, z1, x2, z2] of walls) {
      const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz;
      const k = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2));
      const px = x1 + k * dx, pz = z1 + k * dz, ex = x - px, ez = z - pz, d = Math.hypot(ex, ez);
      if (d < BALL && d > 1e-9) {
        const nx = ex / d, nz = ez / d, dot = vx * nx + vz * nz;
        x = px + nx * BALL; z = pz + nz * BALL;
        if (dot < 0) { vx -= 1.8 * dot * nx; vz -= 1.8 * dot * nz; }
      }
    }
    const cx = h.cup[0] - x, cz = h.cup[1] - z, cd = Math.hypot(cx, cz);
    if (cd < CUP) {
      if (Math.hypot(vx, vz) < 1.5) { holed = true; x = h.cup[0]; z = h.cup[1]; path.push([x, z]); break; }
      // too fast: the lip pulls it sideways a little
      vx += cx * 6 * STEP * 60; vz += cz * 6 * STEP * 60;
    }
    if ((rec += STEP) >= 1 / 30) { rec = 0; path.push([+x.toFixed(3), +z.toFixed(3)]); }
  }
  path.push([+x.toFixed(3), +z.toFixed(3)]);
  return { x, z, holed, path };
}

export default class Golf {
  static meta = { cat: 'sports', tag: 'motion', name: 'Mini Golf', min: 1, max: 8, botFill: 2, players: '1-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, total: 0, cards: [] }));
    this.hole = -1; this.shotId = 0; this.shot = null;
    this.over = false; this.winner = null;
    this.nextHole();
  }
  get H() { return HOLES[this.hole]; }
  get cur() { return this.players[this.turn]; }
  nextHole() {
    this.hole++;
    if (this.hole >= HOLES.length) return this.finish();
    const [x, z] = this.H.tee;
    for (const p of this.players) Object.assign(p, { x, z, strokes: 0, done: false });
    this.turn = 0; this.pause = false;
    this.msg = msg('gf.hole', { n: this.hole + 1, par: this.H.par });
  }
  finish() {
    this.hole = HOLES.length - 1;
    const best = Math.min(...this.players.map(p => p.total)), top = this.players.filter(p => p.total === best);
    this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
    this.msg = this.players.length === 1 ? msg('gf.solo', { n: best }) : top.length === 1 ? msg('gf.win', { name: top[0].name, n: best }) : msg('draw');
  }

  putt(a, p) {
    const pl = this.cur, speed = 0.4 + Math.max(0, Math.min(1, p)) * (MAX_SPEED - 0.4);
    const r = simulate(this.H, pl.x, pl.z, a, speed);
    pl.x = r.x; pl.z = r.z; pl.strokes++;
    this.shot = { pid: pl.id, path: r.path, holed: r.holed, id: ++this.shotId, ms: r.path.length * 33 };
    if (r.holed || pl.strokes >= MAX_STROKES) {
      const s = r.holed ? pl.strokes : MAX_STROKES + 1;
      pl.done = true; pl.total += s; pl.cards[this.hole] = s;
      this.msg = msg(r.holed ? (pl.strokes === 1 ? 'gf.ace' : 'gf.in') : 'gf.max', { name: pl.name, n: s, d: s - this.H.par });
    } else this.msg = msg('gf.putt', { name: pl.name, n: pl.strokes });
    // wait for the roll to finish on screen before the next player putts
    this.pause = true; this.until = Date.now() + this.shot.ms + 700;
  }
  advance() {
    this.pause = false;
    if (this.players.every(p => p.done)) return this.nextHole();
    do this.turn = (this.turn + 1) % this.players.length; while (this.cur.done);
    this.msg = msg('gf.turn', { name: this.cur.name, n: this.cur.strokes + 1 });
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'putt' || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return { error: 'e.illegal' };
    this.putt(m.angle, m.power);
  }

  // bots try a spread of putts on the same simulator and pick the one that ends nearest the cup, then add a
  // human-sized error to it
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(150, this.until - Date.now()) : 1300; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until) this.advance(); return; }
    const pl = this.cur, h = this.H, direct = Math.atan2(h.cup[0] - pl.x, h.cup[1] - pl.z);
    let best = null;
    for (let k = 0; k < 160; k++) {
      const a = k < 60 ? direct + gauss() * 0.25 : Math.random() * Math.PI * 2, p = 0.08 + Math.random() * 0.85;
      const r = simulate(h, pl.x, pl.z, a, 0.4 + p * (MAX_SPEED - 0.4)), d = r.holed ? -1 : Math.hypot(r.x - h.cup[0], r.z - h.cup[1]);
      if (!best || d < best.d) best = { a, p, d };
    }
    this.putt(best.a + gauss() * 0.07, best.p * (1 + gauss() * 0.12));
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), total: p.total, strokes: p.strokes, done: p.done, x: p.x, z: p.z, cards: p.cards })), hole: this.hole, holes: HOLES.length, par: this.H.par,
      turnId: this.pause ? null : this.cur.id, turn: this.turn, shot: this.shot, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, hole: this.hole, holes: HOLES.length, par: this.H.par, x: p.x, z: p.z, strokes: p.strokes, done: p.done, total: p.total,
      others: this.players.filter(o => o !== p && !o.done).map(o => ({ x: o.x, z: o.z, color: o.color })), shotId: this.shotId, over: this.over, winner: this.winner, msg: this.msg };
  }
}
