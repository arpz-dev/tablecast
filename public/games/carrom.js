// Carrom, the flicking board game from India: two teams (white and black coins) take turns flicking the heavy
// striker from the baseline to knock their coins into the four corner pockets. Your coin in: 1 point and shoot
// again. The other team's coin in: the point is theirs. The red queen: 3 points and shoot again. Pocket the striker
// and lose a point. When one colour is cleared (or after 40 shots), the team with the most points wins.
import { msg, pub, gauss, clamp, Sides } from './common.js';
import { shoot } from './discs.js';

export const BOARD = 2.2, COIN = 0.06, STRIKER = 0.085, BASE = 0.36, BASE_X = [0.5, 1.7];
const P = 0.11, POCKETS = [{ x: P, z: P, r: 0.105 }, { x: BOARD - P, z: P, r: 0.105 }, { x: P, z: BOARD - P, r: 0.105 }, { x: BOARD - P, z: BOARD - P, r: 0.105 }];
export { POCKETS };
const MAXV = 7, SHOTS = 40, OPTS = { w: BOARD, h: BOARD, friction: 1.5, bounce: 0.7, holes: POCKETS, holeSpeed: 5 };
export const strikerV = (a, p) => { const v = 0.5 + clamp(p, 0, 1) * MAXV; return [Math.sin(a) * v, Math.cos(a) * v]; };

function setup() {
  const c = BOARD / 2, out = [{ x: c, z: c, r: COIN, m: 1, kind: 'q' }];
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; out.push({ x: c + Math.cos(a) * 0.125, z: c + Math.sin(a) * 0.125, r: COIN, m: 1, kind: k % 2 ? 'b' : 'w' }); }
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; out.push({ x: c + Math.cos(a) * 0.235, z: c + Math.sin(a) * 0.235, r: COIN, m: 1, kind: k % 2 ? 'w' : 'b' }); }
  return out.map(o => ({ ...o, x: +o.x.toFixed(4), z: +o.z.toFixed(4) }));
}

export default class Carrom {
  static meta = { cat: 'board', tag: 'new', name: 'Carrom', min: 1, max: 4, botFill: 2, players: '1-4' };
  constructor(seats) {
    this.sides = new Sides(seats, ['w', 'b']); this.players = this.sides.players;
    this.coins = setup(); this.points = { w: 0, b: 0 }; this.side = 'w'; this.shots = 0;
    this.shotId = 0; this.anim = null; this.pause = false; this.over = false; this.winner = null;
    this.msg = msg('cr.first', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  run(x, a, p) {
    const bodies = [...this.coins, { x, z: BASE, r: STRIKER, m: 1.7, kind: 's' }], k = bodies.length - 1, [vx, vz] = strikerV(a, p);
    return { ...shoot(bodies, k, vx, vz, OPTS), k };
  }
  strike(x, a, p) {
    const side = this.side, other = side === 'w' ? 'b' : 'w', shooter = this.cur;
    const r = this.run(x, a, p);
    let again = false, foul = false, got = 0;
    r.bodies.forEach(b => {
      if (b.in == null) return;
      if (b.kind === 's') { foul = true; return; }
      if (b.kind === 'q') { this.points[side] += 3; again = true; got += 3; }
      else if (b.kind === side) { this.points[side] += 1; again = true; got += 1; }
      else this.points[other] += 1;
    });
    if (foul) { this.points[side] = Math.max(0, this.points[side] - 1); again = false; }
    this.coins = r.bodies.filter(b => b.in == null && b.kind !== 's');
    this.anim = { frames: r.frames, id: ++this.shotId, x, ms: r.frames.length * 33 };
    this.shots++;
    this.msg = foul ? msg('cr.foul', { name: shooter.name }) : got ? msg('cr.got', { name: shooter.name, n: got }) : msg('cr.miss', { name: shooter.name });
    this.pause = true; this.until = Date.now() + this.anim.ms + 700;
    const left = k => this.coins.filter(c => c.kind === k).length;
    if (!left('w') || !left('b') || this.shots >= SHOTS) return this.finish();
    this.sides.advance(side);
    if (!again) this.side = other;
  }
  finish() {
    this.over = true;
    const { w, b } = this.points;
    this.winner = w === b ? null : w > b ? 'w' : 'b';
    this.msg = this.winner ? msg('cr.win', { side: { t: 'cr.' + this.winner }, a: w, b }) : msg('draw');
  }
  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'strike' || ![m.x, m.angle, m.power].every(Number.isFinite)) return { error: 'e.illegal' };
    this.strike(clamp(m.x, BASE_X[0], BASE_X[1]), clamp(m.angle, -1.45, 1.45), m.power);
  }
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(120, this.until - Date.now()) : 1500; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until - 30) { this.pause = false; this.msg = msg('cr.turn', { name: this.cur.name, side: { t: 'cr.' + this.side } }); } return; }
    const side = this.side, mine = this.coins.filter(c => c.kind === side || c.kind === 'q');
    let best = null;
    for (let k = 0; k < 45; k++) {
      // aim the striker at a coin of ours (from a random spot on the baseline), with some spread
      const c = mine.length ? mine[k % mine.length] : this.coins[k % this.coins.length];
      const x = BASE_X[0] + Math.random() * (BASE_X[1] - BASE_X[0]);
      const a = clamp(Math.atan2(c.x - x, c.z - BASE) + gauss() * 0.06, -1.45, 1.45), p = 0.35 + Math.random() * 0.6;
      const r = this.run(x, a, p);
      let v = 0;
      for (const b of r.bodies) if (b.in != null) v += b.kind === 's' ? -2 : b.kind === 'q' ? 3 : b.kind === side ? 1.2 : -1;
      if (!best || v > best.v) best = { x, a, p, v };
    }
    this.strike(best.x, best.a + gauss() * 0.02, best.p * (1 + gauss() * 0.05));
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), coins: this.coins, points: this.points, side: this.side, turnId: this.over || this.pause ? null : this.cur.id,
      shots: this.shots, maxShots: SHOTS, anim: this.anim, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.sides.of(pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, side: p.side, turnSide: this.side, coins: this.coins, points: this.points, shotId: this.shotId,
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
