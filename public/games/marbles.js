// Marbles ("el gua", the Spanish playground game): everyone has a glass marble behind the line and a small hole, the
// gua, waits across the dirt. On your turn flick your marble. Touch another marble for a point and go again; drop
// into the gua for three points (your marble comes back to the line) and go again; knock someone else in and you
// score one. At most three shots in a row. First to 10 points; after 30 turns the most points wins.
import { msg, pub, gauss, clamp } from './common.js';
import { shoot } from './discs.js';

export const FIELD = { w: 4, h: 5 }, R = 0.07, GUA = { x: 2, z: 3.9, r: 0.17 }, LINE = 0.45;
const WIN = 10, TURNS = 30, MAXV = 4.6, OPTS = { w: FIELD.w, h: FIELD.h, friction: 0.95, bounce: 0.55, holes: [GUA], holeSpeed: 1.6 };
export const shotV = (a, p) => { const v = 0.4 + clamp(p, 0, 1) * MAXV; return [Math.sin(a) * v, Math.cos(a) * v]; };

export default class Marbles {
  static meta = { cat: 'sports', tag: 'new', name: 'Marbles', min: 1, max: 6, botFill: 2, players: '1-6' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0 }));
    const n = this.players.length;
    this.marbles = this.players.map((p, i) => ({ x: +(FIELD.w * (i + 1) / (n + 1)).toFixed(2), z: LINE, r: R, m: 1, pid: p.id }));
    this.turn = 0; this.turns = 0; this.chain = 0; this.shotId = 0; this.anim = null; this.pause = false;
    this.over = false; this.winner = null; this.msg = msg('mb.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  spot() { // a free place on the line
    for (let k = 0; k < 40; k++) { const x = 0.3 + Math.random() * (FIELD.w - 0.6); if (this.marbles.every(m => Math.hypot(m.x - x, m.z - LINE) > 3 * R)) return +x.toFixed(2); }
    return FIELD.w / 2;
  }
  flick(a, p) {
    const me = this.turn, [vx, vz] = shotV(a, p);
    const r = shoot(this.marbles, me, vx, vz, OPTS);
    const P = this.cur;
    let gain = 0, again = false;
    const hits = r.hits.filter(i => i !== me).length;
    if (hits) { gain += 1; again = true; }
    r.bodies.forEach((b, i) => {
      if (b.in == null) return;
      if (i === me) { gain += 3; again = true; } else gain += 1;
      b.in = undefined; b.x = this.spot(); b.z = LINE; delete b.in;
    });
    this.marbles = r.bodies.map(({ in: _, ...b }) => b);
    P.score += gain;
    this.anim = { frames: r.frames, id: ++this.shotId, ms: r.frames.length * 33 };
    this.msg = gain ? msg(r.bodies[me] && r.frames.at(-1)[me] === null ? 'mb.gua' : 'mb.hit', { name: P.name, n: gain }) : msg('mb.miss', { name: P.name });
    this.pause = true; this.until = Date.now() + this.anim.ms + 700;
    if (P.score >= WIN) { this.over = true; this.winner = this.turn; this.msg = msg('mb.win', { name: P.name, n: P.score }); return; }
    this.chain = again && this.chain < 2 ? this.chain + 1 : 0;
    if (!this.chain) this.nextTurn();
  }
  nextTurn() {
    this.turns++;
    if (this.turns >= TURNS) {
      const best = Math.max(...this.players.map(p => p.score)), w = this.players.filter(p => p.score === best);
      this.over = true; this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
      this.msg = w.length === 1 ? msg('mb.win', { name: w[0].name, n: best }) : msg('draw'); return;
    }
    this.turn = (this.turn + 1) % this.players.length;
  }
  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'flick' || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return { error: 'e.illegal' };
    this.flick(clamp(m.angle, -Math.PI, Math.PI), m.power);
  }
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(120, this.until - Date.now()) : 1300; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until - 30) { this.pause = false; this.msg = msg('mb.turn', { name: this.cur.name }); } return; }
    const me = this.turn, o = this.marbles[me];
    const targets = [{ x: GUA.x, z: GUA.z }, ...this.marbles.filter((_, i) => i !== me)];
    let best = null;
    for (let k = 0; k < 50; k++) {
      const tg = targets[k % targets.length], dist = Math.hypot(tg.x - o.x, tg.z - o.z);
      const a = Math.atan2(tg.x - o.x, tg.z - o.z) + gauss() * 0.05;
      const need = Math.sqrt(2 * OPTS.friction * dist) * (0.9 + Math.random() * 0.5), p = clamp((need - 0.4) / MAXV, 0.05, 1);
      const [vx, vz] = shotV(a, p), r = shoot(this.marbles, me, vx, vz, OPTS);
      const end = r.bodies[me];
      let v = (r.hits.length ? 1 : 0) + (end.in != null ? 3 : 0) + r.bodies.filter((b, i) => i !== me && b.in != null).length;
      if (end.in == null) v -= Math.hypot(end.x - GUA.x, end.z - GUA.z) * 0.15;
      if (!best || v > best.v) best = { a, p, v };
    }
    this.flick(best.a + gauss() * 0.07, best.p * (1 + gauss() * 0.15));
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score })), marbles: this.marbles, turn: this.turn, turnId: this.over || this.pause ? null : this.cur.id, turns: this.turns, maxTurns: TURNS, win: WIN,
      anim: this.anim, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const i = this.players.findIndex(p => p.id === pid); if (i < 0) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.turn === i, turnName: this.cur.name, me: i, marbles: this.marbles, colors: this.players.map(p => p.color), score: this.players[i].score, win: WIN,
      shotId: this.shotId, over: this.over, winner: this.winner, msg: this.msg };
  }
}
