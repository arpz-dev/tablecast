// Frog toss ("la rana"), the old Spanish tavern game: a wooden table with holes, a little bridge, a spinning mill
// and a brass frog with its mouth open, a few steps away. Toss your six coins one by one; each hole scores what is
// painted by it, and the frog's mouth is worth 50. Two rounds of six coins each; highest total wins.
// The table is 1 x 1 (x from -0.5 to 0.5, z from the front edge 0 to the back 1).
import { msg, pub, gauss, clamp } from './common.js';

export const HOLES = [
  { x: 0, z: 0.78, r: 0.05, v: 50, frog: true },
  { x: 0, z: 0.5, r: 0.055, v: 25, mill: true },
  { x: -0.27, z: 0.5, r: 0.06, v: 15, bridge: true }, { x: 0.27, z: 0.5, r: 0.06, v: 15, bridge: true },
  { x: -0.3, z: 0.8, r: 0.065, v: 10 }, { x: 0.3, z: 0.8, r: 0.065, v: 10 },
  { x: -0.3, z: 0.2, r: 0.07, v: 5 }, { x: 0, z: 0.2, r: 0.07, v: 20 }, { x: 0.3, z: 0.2, r: 0.07, v: 5 },
];
const COINS = 6, ROUNDS = 2, SPREAD = 0.055;
// where a toss is aimed: the angle steers left and right, the strength sets how far it goes
export const aimAt = (a, p) => ({ x: clamp(a, -0.6, 0.6) * 1.25, z: -0.15 + clamp(p, 0, 1) * 1.35 });
export const fromAim = (x, z) => ({ a: x / 1.25, p: (z + 0.15) / 1.35 });
export function land(x, z) {
  if (Math.abs(x) > 0.5 || z < 0 || z > 1) return { x, z, v: 0, out: true };
  const h = HOLES.findIndex(H => Math.hypot(H.x - x, H.z - z) < H.r);
  return h >= 0 ? { x: HOLES[h].x, z: HOLES[h].z, v: HOLES[h].v, hole: h } : { x, z, v: 0 };
}

export default class Frog {
  static meta = { cat: 'sports', tag: 'motion', name: 'Frog Toss', min: 1, max: 8, botFill: 2, players: '1-8' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, skill: s.bot ? 0.8 + Math.random() * 0.5 : 1 }));
    this.turn = 0; this.round = 1; this.left = COINS; this.coins = []; this.tossId = 0; this.toss = null; this.pause = false;
    this.over = false; this.winner = null; this.msg = msg('fr.turn', { name: this.cur.name, n: COINS });
  }
  get cur() { return this.players[this.turn]; }
  throwCoin(a, p, noise = 1) {
    const P = this.cur, t = aimAt(a, p);
    const r = land(t.x + gauss() * SPREAD * noise, t.z + gauss() * SPREAD * 1.3 * noise);
    P.score += r.v; this.left--;
    this.toss = { id: ++this.tossId, by: this.turn, ...r }; this.coins.push(r);
    this.msg = r.v === 50 ? msg('fr.frog', { name: P.name }) : r.v ? msg('fr.hole', { name: P.name, n: r.v }) : msg(r.out ? 'fr.out' : 'fr.miss', { name: P.name });
    this.pause = true; this.until = Date.now() + 1100;
  }
  advance() {
    this.pause = false;
    if (this.left > 0) return;
    this.turn++; this.coins = [];
    if (this.turn >= this.players.length) {
      this.turn = 0; this.round++;
      if (this.round > ROUNDS) {
        const best = Math.max(...this.players.map(p => p.score)), w = this.players.filter(p => p.score === best);
        this.over = true; this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
        this.msg = w.length === 1 ? msg('fr.win', { name: w[0].name, n: best }) : msg('draw'); return;
      }
    }
    this.left = COINS; this.msg = msg('fr.turn', { name: this.cur.name, n: COINS });
  }
  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'toss' || !Number.isFinite(m.angle) || !Number.isFinite(m.power)) return { error: 'e.illegal' };
    this.throwCoin(m.angle, m.power);
  }
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(100, this.until - Date.now()) : 900; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until - 20) this.advance(); return; }
    // aim for a good hole, sometimes going for the frog
    const pick = Math.random() < 0.25 ? HOLES[0] : HOLES[1 + Math.floor(Math.random() * (HOLES.length - 1))];
    const { a, p } = fromAim(pick.x, pick.z);
    this.throwCoin(a, p, 1.15 / this.cur.skill);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score })), turn: this.turn, turnId: this.over || this.pause ? null : this.cur.id, round: this.round, rounds: ROUNDS,
      left: this.left, coins: this.coins, toss: this.toss, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const i = this.players.findIndex(p => p.id === pid); if (i < 0) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.turn === i, turnName: this.cur.name, score: this.players[i].score, left: this.turn === i ? this.left : COINS, coins: this.turn === i ? this.coins : [],
      tossId: this.tossId, over: this.over, winner: this.winner, msg: this.msg };
  }
}
