// Pool (eight-ball), two sides taking turns: the first ball you pot decides your group, solids (1-7) or stripes
// (9-15). Pot one of yours and you shoot again. Hit a wrong ball first, touch nothing or pot the white and the turn
// passes (the white comes back to the head spot). Clear your group, then sink the black 8 to win; sink it early and
// you lose.
import { msg, pub, Sides, gauss, clamp } from './common.js';
import { shoot } from './discs.js';

export const TABLE = { w: 1.27, h: 2.54 }, R = 0.0286;
const { w: W, h: H } = TABLE;
export const POCKETS = [{ x: 0, z: 0, r: 0.075 }, { x: W, z: 0, r: 0.075 }, { x: 0, z: H / 2, r: 0.066 }, { x: W, z: H / 2, r: 0.066 }, { x: 0, z: H, r: 0.075 }, { x: W, z: H, r: 0.075 }];
const OPTS = { w: W, h: H, friction: 0.85, bounce: 0.78, holes: POCKETS, holeSpeed: 9, maxT: 12 };
const MAXV = 4.6, HEAD = { x: W / 2, z: H * 0.24 };
export const groupOf = n => n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe';
export const shotV = (a, p) => { const v = 0.15 + clamp(p, 0, 1) * MAXV; return [Math.sin(a) * v, Math.cos(a) * v]; };

function rack() {
  const balls = Array.from({ length: 16 }, (_, n) => ({ n, x: HEAD.x, z: HEAD.z, r: R, m: 1 }));
  // a triangle with the 8 in the middle and a solid and a stripe in the back corners
  const rest = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);
  const s = rest.splice(rest.findIndex(n => n < 8), 1)[0], t = rest.splice(rest.findIndex(n => n > 8), 1)[0];
  const order = [];
  for (let row = 0; row < 5; row++) for (let k = 0; k <= row; k++) order.push({ row, k });
  const apex = H * 0.72, dz = R * 2 * 0.868 + 0.0008;
  order.forEach(({ row, k }, i) => {
    const n = row === 2 && k === 1 ? 8 : row === 4 && k === 0 ? s : row === 4 && k === 4 ? t : rest.pop();
    balls[n].x = W / 2 + (k - row / 2) * (R * 2 + 0.0008); balls[n].z = apex + row * dz;
  });
  return balls;
}

export default class Pool {
  static meta = { cat: 'sports', tag: 'new', name: 'Pool', min: 1, max: 6, botFill: 2, players: '1-6' };
  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.balls = rack(); this.groups = { a: null, b: null };
    this.side = 'a'; this.shotId = 0; this.anim = null; this.pause = false; this.potted = [];
    this.over = false; this.winner = null; this.msg = msg('pl.break', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  get other() { return this.side === 'a' ? 'b' : 'a'; }
  onTable(n) { return this.balls[n].in == null; }
  cleared(side) { const g = this.groups[side]; return !!g && this.balls.every(b => groupOf(b.n) !== g || b.in != null); }
  legalFirst(side, n) {
    const g = this.groups[side];
    if (!g) return n !== 8;
    return this.cleared(side) ? n === 8 : groupOf(n) === g;
  }
  shot(a, p) {
    const side = this.side, P = this.cur, wasCleared = this.cleared(side);
    const [vx, vz] = shotV(a, p);
    const r = shoot(this.balls, 0, vx, vz, OPTS);
    const fresh = r.bodies.filter((b, i) => b.in != null && this.balls[i].in == null).map(b => b.n);
    this.balls = r.bodies;
    this.potted.push(...fresh.filter(n => n !== 0));
    this.anim = { frames: r.frames, id: ++this.shotId, ms: r.frames.length * 33 };
    this.pause = true; this.until = Date.now() + this.anim.ms + 600;
    const cueIn = fresh.includes(0), firstN = r.first >= 0 ? this.balls[r.first].n : -1;
    const foul = cueIn || firstN < 0 || !this.legalFirst(side, firstN);
    if (fresh.includes(8)) {
      const won = wasCleared && !foul;
      this.over = true; this.winner = won ? side : this.other; this.side = this.winner;
      this.msg = msg(won ? 'pl.win8' : 'pl.lose8', { name: P.name }); return;
    }
    if (cueIn) { const b = this.balls[0]; delete b.in; b.x = HEAD.x; b.z = HEAD.z; this.respot(b); }
    const mine = fresh.filter(n => n !== 0); let grouped = false;
    if (!this.groups[side] && !foul && mine.length) {
      const g = groupOf(mine[0]); this.groups[side] = g; this.groups[this.other] = g === 'solid' ? 'stripe' : 'solid';
      this.msg = msg('pl.group', { name: P.name, g: { t: 'pl.' + g } }); grouped = true;
    }
    const own = mine.filter(n => groupOf(n) === this.groups[side]).length;
    if (foul) { this.msg = msg(cueIn ? 'pl.scratch' : 'pl.foul', { name: P.name }); this.pass(); }
    else if (own) { if (!grouped) this.msg = msg('pl.potted', { name: P.name, n: own }); }
    else { this.msg = msg(mine.length ? 'pl.wrong' : 'pl.miss', { name: P.name }); this.pass(); }
  }
  respot(b) { // nudge the white along the head line until it is clear of other balls
    for (let k = 0; k < 40 && this.balls.some(o => o !== b && o.in == null && Math.hypot(o.x - b.x, o.z - b.z) < R * 2.2); k++) b.x = HEAD.x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * R * 2.4;
  }
  pass() { this.sides.advance(this.side); this.side = this.other; }
  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'shoot' || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return { error: 'e.illegal' };
    this.shot(clamp(m.angle, -Math.PI, Math.PI), m.power);
  }
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(120, this.until - Date.now()) : 1400; }
  // aim at the "ghost ball" spot that sends a legal ball into a pocket, try the most promising few, keep the best
  botStep() {
    if (this.pause) { if (Date.now() >= this.until - 30) { this.pause = false; if (!this.msg?.k?.startsWith('pl.win')) this.msg = msg('pl.turn', { name: this.cur.name }); } return; }
    const side = this.side, cue = this.balls[0], cands = [];
    const legal = this.balls.filter(b => b.n && b.in == null && this.legalFirst(side, b.n));
    if (!this.groups[side] && this.potted.length === 0 && this.shotId === 0) cands.push({ a: Math.atan2(W / 2 - cue.x + gauss() * 0.01, H * 0.72 - cue.z), p: 1 });
    for (const b of legal) for (const P of POCKETS) {
      const tx = P.x - b.x, tz = P.z - b.z, td = Math.hypot(tx, tz), gx = b.x - tx / td * R * 2, gz = b.z - tz / td * R * 2;
      const cx = gx - cue.x, cz = gz - cue.z, cd = Math.hypot(cx, cz);
      const cut = Math.acos(clamp((cx * tx + cz * tz) / (cd * td), -1, 1));
      if (cut > 1.2) continue;
      const need = Math.sqrt(2 * OPTS.friction * (cd + td / Math.max(0.3, Math.cos(cut)) ** 2)) * 1.25;
      cands.push({ a: Math.atan2(cx, cz), p: clamp((need - 0.15) / MAXV, 0.12, 1), cut: cut + cd * 0.3 + td * 0.2 });
    }
    cands.sort((x, y) => (x.cut ?? 0) - (y.cut ?? 0));
    if (legal.length) { const b = legal[Math.floor(Math.random() * legal.length)]; cands.push({ a: Math.atan2(b.x - cue.x, b.z - cue.z), p: 0.35 }); }
    let best = null;
    for (const c of cands.slice(0, 12)) {
      const v = this.judge(c.a, c.p);
      if (!best || v > best.v) best = { ...c, v };
    }
    if (!best) best = { a: Math.random() * 6.28, p: 0.5 };
    this.shot(best.a + gauss() * 0.012, best.p * (1 + gauss() * 0.06));
  }
  judge(a, p) {
    const side = this.side, [vx, vz] = shotV(a, p), r = shoot(this.balls, 0, vx, vz, OPTS);
    const fresh = r.bodies.filter((b, i) => b.in != null && this.balls[i].in == null).map(b => b.n);
    const firstN = r.first >= 0 ? this.balls[r.first].n : -1, foul = fresh.includes(0) || firstN < 0 || !this.legalFirst(side, firstN);
    if (fresh.includes(8)) return this.cleared(side) && !foul ? 100 : -100;
    const g = this.groups[side];
    const own = fresh.filter(n => n && (g ? groupOf(n) === g : true)).length, theirs = fresh.filter(n => n && g && groupOf(n) !== g && n !== 8).length;
    return own * 3 - theirs - (foul ? 6 : 0) + Math.random() * 0.5;
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), balls: this.balls.map(b => ({ n: b.n, x: +b.x.toFixed(4), z: +b.z.toFixed(4), in: b.in != null })), groups: this.groups,
      side: this.side, turnId: this.over || this.pause ? null : this.cur.id, anim: this.anim, potted: this.potted, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.sides.of(pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, side: p.side, group: this.groups[p.side], cleared: this.cleared(p.side),
      balls: this.balls.map(b => ({ n: b.n, x: b.x, z: b.z, in: b.in != null })), shotId: this.shotId, over: this.over, winner: this.winner, msg: this.msg };
  }
}
