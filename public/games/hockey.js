// Air hockey (the arcade table of the 1970s), two sides, team-mates taking a goal each. The puck glides with
// almost no friction; hit it with your mallet into the other goal. First to 7.
// Players steer with { a:'move', x, z }: x -1..1 across the table, z 0 (centre line) .. 1 (your own goal).
import { msg, pub, Sides, clamp, gauss } from './common.js';

export const T = { w: 3, l: 5, goal: 1.05, puck: 0.27, mallet: 0.42 };
const WIN = 7, MAXV = 15, STEPS = 4;
const dir = s => s === 'a' ? 1 : -1; // side a defends z = +l, b defends z = -l

export default class Hockey {
  static meta = { cat: 'sports', tag: 'motion', name: 'Air Hockey', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.score = { a: 0, b: 0 };
    this.mal = { a: this.home('a'), b: this.home('b') };
    this.goals = 0; this.hitId = 0; this.lastGoal = null;
    this.over = false; this.winner = null;
    this.faceoff('a');
  }
  active(side) { return this.sides.current(side); }
  home(side) { const z = dir(side) * (T.l - 1.1); return { x: 0, z, tx: 0, tz: z, vx: 0, vz: 0 }; }
  faceoff(side) {
    // the side that conceded gets the puck on its half
    this.puck = { x: 0, z: dir(side) * 1.6, vx: 0, vz: 0 };
    this.phase = 'play'; this.timer = 0;
    this.msg = msg('ah.face', { name: this.active(side).name });
    this.phoneDirty = true;
  }
  goal(scorer) {
    this.score[scorer]++; this.goals++; this.lastGoal = scorer;
    const a = this.score.a, b = this.score.b;
    this.msg = msg('ah.goal', { name: this.active(scorer).name, a, b });
    if (a >= WIN || b >= WIN) {
      this.over = true; this.winner = scorer; this.phase = 'over';
      this.msg = msg('ah.win', { name: this.sides.team(scorer).map(p => p.name).join(' & '), a: Math.max(a, b), b: Math.min(a, b) });
    } else { this.phase = 'goal'; this.timer = 1.6; this.sides.advance('a'); this.sides.advance('b'); }
    this.phoneDirty = true;
  }

  botTarget(side) {
    const p = this.puck, d = dir(side), m = this.mal[side];
    const mine = p.z * d > 0;
    const err = this.botErr ||= { a: 0, b: 0 };
    if (Math.random() < 0.03) err[side] = gauss() * 0.6;
    if (mine && (p.vz * d > -2 || Math.abs(p.vz) < 3)) {
      // get behind the puck (on the own-goal side) and push through it towards the far goal
      const behind = m.z * d > p.z * d + 0.15;
      return behind ? { x: p.x + err[side] * 0.4, z: p.z - d * 0.6 } : { x: p.x + (m.x > p.x ? 0.75 : -0.75), z: p.z + d * 0.9 };
    }
    // defend: stay between the puck and the goal
    const gz = d * (T.l - 0.9);
    return { x: clamp(p.x * 0.3 + err[side] * 0.7, -T.goal, T.goal), z: gz };
  }

  tick(dt) {
    if (this.over) return;
    if (this.phase === 'goal') { this.timer -= dt; if (this.timer <= 0) this.faceoff(this.lastGoal === 'a' ? 'b' : 'a'); return; }
    const h = dt / STEPS;
    for (let k = 0; k < STEPS; k++) this.step(h);
  }
  step(h) {
    // mallets chase their targets at a top speed and stay in their own half
    for (const side of ['a', 'b']) {
      const m = this.mal[side], who = this.active(side), d = dir(side);
      if (who.bot) { const t = this.botTarget(side); m.tx = t.x; m.tz = t.z; }
      const max = who.bot ? 5.5 : 13;
      const lo = d > 0 ? 0.35 + T.mallet : -T.l + T.mallet, hi = d > 0 ? T.l - T.mallet : -0.35 - T.mallet;
      const tx = clamp(m.tx, -T.w + T.mallet, T.w - T.mallet), tz = clamp(m.tz, lo, hi);
      let dx = tx - m.x, dz = tz - m.z; const dist = Math.hypot(dx, dz), stepMax = max * h;
      if (dist > stepMax) { dx *= stepMax / dist; dz *= stepMax / dist; }
      m.vx = dx / h; m.vz = dz / h; m.x += dx; m.z += dz;
    }
    const p = this.puck;
    p.x += p.vx * h; p.z += p.vz * h;
    p.vx *= 1 - 0.12 * h; p.vz *= 1 - 0.12 * h;
    // side rails
    const xr = T.w - T.puck;
    if (Math.abs(p.x) > xr) { p.x = Math.sign(p.x) * xr; p.vx = -p.vx * 0.9; }
    // ends: a goal through the slot, otherwise a bounce
    const zr = T.l - T.puck;
    if (Math.abs(p.z) > zr) {
      if (Math.abs(p.x) < T.goal - T.puck * 0.3) { if (Math.abs(p.z) > T.l + T.puck) return this.goal(p.z > 0 ? 'b' : 'a'); }
      else { p.z = Math.sign(p.z) * zr; p.vz = -p.vz * 0.9; }
    }
    // mallet hits: push the puck out and bounce it off the moving mallet
    for (const side of ['a', 'b']) {
      const m = this.mal[side], dx = p.x - m.x, dz = p.z - m.z, dist = Math.hypot(dx, dz), min = T.puck + T.mallet;
      if (dist >= min || dist === 0) continue;
      const nx = dx / dist, nz = dz / dist;
      p.x = m.x + nx * min; p.z = m.z + nz * min;
      const rvx = p.vx - m.vx, rvz = p.vz - m.vz, along = rvx * nx + rvz * nz;
      if (along < 0) { p.vx -= 1.9 * along * nx; p.vz -= 1.9 * along * nz; }
      p.vx += m.vx * 0.25; p.vz += m.vz * 0.25;
      const sp = Math.hypot(p.vx, p.vz); if (sp > MAXV) { p.vx *= MAXV / sp; p.vz *= MAXV / sp; }
      this.hitId++;
    }
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.sides.of(pid); if (!p || this.active(p.side).id !== pid) return;
    if (m.a === 'move' && Number.isFinite(m.x) && Number.isFinite(m.z)) {
      const d = dir(p.side), mal = this.mal[p.side];
      // the phone already mirrors x for side b, who sees the table from the far end
      mal.tx = clamp(m.x, -1, 1) * T.w;
      mal.tz = d * (0.4 + clamp(m.z, 0, 1) * (T.l - 0.4));
    }
  }

  publicState() {
    const r = v => Math.round(v * 1000) / 1000;
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), active: { a: this.active('a').id, b: this.active('b').id }, score: this.score, phase: this.phase,
      puck: { x: r(this.puck.x), z: r(this.puck.z) }, mal: { a: { x: r(this.mal.a.x), z: r(this.mal.a.z) }, b: { x: r(this.mal.b.x), z: r(this.mal.b.z) } },
      hitId: this.hitId, goals: this.goals, lastGoal: this.lastGoal, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.sides.of(pid);
    if (!p) return { spectator: true, msg: this.msg };
    const opp = p.side === 'a' ? 'b' : 'a';
    return { side: p.side, active: this.active(p.side).id === pid, myTurn: !this.over && this.active(p.side).id === pid, turnName: this.active(p.side).name,
      me: this.score[p.side], them: this.score[opp], over: this.over, winner: this.winner, msg: this.msg };
  }
}
