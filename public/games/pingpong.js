// Ping pong in real time. Each end of the table is a side (singles or doubles, team-mates take turns point by point).
// Phones slide the paddle left and right; hitting with the edge of the paddle gives a sharper angle but can go out.
// First to 11, win by 2; the serve changes every 2 points (every point from 10-10).
import { msg, pub, Sides, clamp, gauss } from './common.js';

export const TABLE = { half: 0.76, end: 1.37, paddleZ: 1.62, reach: 0.17, limit: 1.05 };
const WIN = 11;

export default class PingPong {
  static meta = { cat: 'sports', tag: 'split', name: 'Ping Pong', min: 1, max: 4, botFill: 2, players: '1-4' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.score = { a: 0, b: 0 };
    this.pad = { a: { x: 0, target: 0, v: 0 }, b: { x: 0, target: 0, v: 0 } };
    this.ball = { x: 0, z: 0, vx: 0, vz: 0 };
    this.server = Math.random() < 0.5 ? 'a' : 'b';
    this.servesLeft = 2;
    this.rally = 0; this.hitId = 0; this.lastHit = null;
    this.over = false; this.winner = null;
    this.botAim = { a: 0, b: 0 };
    // players on motion controls must swing the phone to hit: the time of each side's last swing
    this.time = 0; this.swing = { a: null, b: null };
    this.newPoint(1.6);
    this.msg = msg('pp.serve', { name: this.active(this.server).name });
  }

  // which end each side plays from: a is near the camera (z > 0), b far
  dir(side) { return side === 'a' ? 1 : -1; }
  active(side) { return this.sides.current(side); }

  newPoint(delay = 1.3) {
    this.phase = 'serve'; this.timer = delay; this.rally = 0;
    const d = this.dir(this.server);
    this.ball = { x: this.pad[this.server].x, z: d * (TABLE.paddleZ - 0.05), vx: 0, vz: 0 };
  }

  serve() {
    const d = this.dir(this.server);
    this.phase = 'play'; this.lastHit = this.server; this.hitId++;
    const target = (Math.random() - 0.5) * 0.9;
    const speed = 2.5;
    this.ball.vz = -d * speed;
    this.ball.vx = (target - this.ball.x) / (2 * TABLE.paddleZ / speed);
  }

  point(to, why) {
    this.score[to]++;
    this.phoneDirty = true;
    const loser = to === 'a' ? 'b' : 'a';
    this.msg = msg(why === 'out' ? 'pp.out' : why === 'noswing' ? 'pp.noSwing' : 'pp.point', { name: this.active(to).name, other: this.active(loser).name, a: this.score.a, b: this.score.b });
    const { a, b } = this.score;
    if ((a >= WIN || b >= WIN) && Math.abs(a - b) >= 2) {
      this.over = true; this.winner = to; this.phase = 'over';
      this.msg = msg('pp.win', { name: this.sides.team(to).map(p => p.name).join(' & '), a: Math.max(a, b), b: Math.min(a, b) });
      return;
    }
    // team-mates take turns, one point each
    this.sides.advance('a'); this.sides.advance('b');
    if (--this.servesLeft <= 0 || (a >= WIN - 1 && b >= WIN - 1)) { this.server = this.server === 'a' ? 'b' : 'a'; this.servesLeft = 2; }
    this.phase = 'point'; this.timer = 1.4;
  }

  // does this side need a real swing to hit? (a person playing with the phone's sensors)
  swinger(side) { const p = this.active(side); return !p.bot && p.motion; }
  // a swing made in the last half second (or now) counts; it is used up by the hit
  takeSwing(side) {
    const s = this.swing[side];
    if (s && this.time - s.at < 0.5) { this.swing[side] = null; return s; }
    return null;
  }

  tick(dt) {
    if (this.over) return;
    this.time += dt;
    // paddles chase their target with a top speed
    for (const side of ['a', 'b']) {
      const p = this.pad[side], who = this.active(side);
      if (who.bot) p.target = this.botTarget(side);
      const max = who.bot ? 2.1 : 4.5, dx = clamp(p.target - p.x, -max * dt, max * dt);
      p.v = dx / Math.max(dt, 1e-3); p.x += dx;
    }
    if (this.phase === 'point') { this.timer -= dt; if (this.timer <= 0) { this.newPoint(); this.msg = msg('pp.serve', { name: this.active(this.server).name }); } return; }
    if (this.phase === 'serve') {
      this.ball.x = this.pad[this.server].x;
      this.timer -= dt;
      // with motion controls you serve with a swing (or it goes by itself after a few seconds)
      if (this.swinger(this.server)) { if (this.timer <= 0 && (this.takeSwing(this.server) || this.timer < -6)) this.serve(); }
      else if (this.timer <= 0) this.serve();
      return;
    }
    const b = this.ball;
    b.x += b.vx * dt; b.z += b.vz * dt;
    // arriving at an end
    for (const side of ['a', 'b']) {
      const d = this.dir(side);
      if (Math.sign(b.vz) !== d || b.z * d < TABLE.paddleZ) continue;
      const hitter = side === 'a' ? 'b' : 'a';
      // the shot had to bounce on this half: if it came in too wide it was out
      if (this.outShot) { this.outShot = false; return this.point(side, 'out'); }
      const p = this.pad[side], off = b.x - p.x;
      if (Math.abs(off) > TABLE.reach) { return this.point(hitter, 'miss'); }
      // motion players must swing; a swing that arrives a moment late still counts while the ball is close
      let sw = null;
      if (this.swinger(side)) {
        sw = this.takeSwing(side);
        if (!sw) { if (b.z * d < TABLE.paddleZ + 0.32) continue; return this.point(hitter, 'noswing'); }
      }
      // return it: the offset from the paddle centre steers it, moving the paddle adds a bit of slice
      this.rally++; this.hitId++; this.lastHit = side;
      const speed = Math.min(sw ? 6 : 5.2, 2.6 + this.rally * 0.12 + (sw ? sw.p * 1.3 : 0));
      const flight = 2 * TABLE.paddleZ / speed;
      let target = b.x + off * 5.5 + clamp(p.v, -3, 3) * 0.08;
      // edge hits are risky
      this.outShot = Math.abs(off) > TABLE.reach * 0.8 && Math.random() < 0.45;
      if (this.outShot) target = Math.sign(off || 1) * (TABLE.half + 0.15 + Math.random() * 0.2);
      else target = clamp(target, -TABLE.half + 0.05, TABLE.half - 0.05);
      b.z = d * TABLE.paddleZ; b.vz = -d * speed; b.vx = (target - b.x) / flight;
      if (this.rally % 6 === 0) this.phoneDirty = true;
      return;
    }
  }

  // computer paddles: go to where the ball will arrive, with a little error picked at every hit
  botTarget(side) {
    const b = this.ball, d = this.dir(side);
    if (this.phase !== 'play' || Math.sign(b.vz) !== d) return this.phase === 'serve' && this.server === side ? this.pad[side].target * 0.9 : 0;
    if (this.botHit !== this.hitId) { this.botHit = this.hitId; this.botAim[side] = gauss() * 0.09 + (Math.random() < 0.12 ? gauss() * 0.25 : 0); }
    const t = (d * TABLE.paddleZ - b.z) / b.vz;
    return clamp(b.x + b.vx * t + this.botAim[side], -TABLE.limit, TABLE.limit);
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.sides.of(pid); if (!p) return;
    if (m.a === 'mode') { p.motion = !!m.motion; return; }
    if (m.a === 'swing') { if (this.active(p.side).id === pid) this.swing[p.side] = { at: this.time, p: clamp(+m.p || 0, 0, 1) }; return; }
    if (m.a === 'move' && Number.isFinite(m.x)) {
      // any player of the side can steer while it is their point; others are ignored
      if (this.active(p.side).id !== pid) return;
      this.pad[p.side].target = clamp(m.x, -1, 1) * TABLE.limit;
    }
  }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), side: p.side })), active: { a: this.active('a').id, b: this.active('b').id },
      score: this.score, server: this.server, phase: this.phase, ball: this.ball, pad: { a: this.pad.a.x, b: this.pad.b.x },
      hitId: this.hitId, rally: this.rally, out: !!this.outShot, over: this.over, winner: this.winner, msg: this.msg, turnId: null,
    };
  }
  privateState(pid) {
    const p = this.sides.of(pid);
    if (!p) return { spectator: true, msg: this.msg };
    const opp = p.side === 'a' ? 'b' : 'a';
    return {
      side: p.side, active: this.active(p.side).id === pid, myTurn: !this.over && this.active(p.side).id === pid,
      turnName: this.active(p.side).name, me: this.score[p.side], them: this.score[opp], serving: this.server === p.side,
      over: this.over, winner: this.winner, msg: this.msg,
    };
  }
}
