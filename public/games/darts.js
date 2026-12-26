// Darts, 301: everyone starts at 301 and throws three darts a turn. Land exactly on 0 to win;
// going below 0 is a bust and the turn's darts don't count. Aim on the phone; your hand wobbles a little.
import { msg, pub, gauss, clamp } from './common.js';

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
// radii as a fraction of the outer edge of the double ring
export const R = { bull: 6.35 / 170, outer: 15.9 / 170, tripleIn: 99 / 170, tripleOut: 107 / 170, doubleIn: 162 / 170 };
const START = 301;

// x to the right, y up, 1 = outside of the double ring
export function scoreAt(x, y) {
  const r = Math.hypot(x, y);
  if (r <= R.bull) return { v: 50, m: 2, n: 25, label: 'BULL' };
  if (r <= R.outer) return { v: 25, m: 1, n: 25, label: '25' };
  if (r > 1) return { v: 0, m: 0, n: 0, label: 'OUT' };
  const ang = (Math.atan2(x, y) * 180 / Math.PI + 360 + 9) % 360;
  const n = ORDER[Math.floor(ang / 18)];
  const m = r >= R.doubleIn ? 2 : r >= R.tripleIn && r <= R.tripleOut ? 3 : 1;
  return { v: n * m, m, n, label: (m === 3 ? 'T' : m === 2 ? 'D' : '') + n };
}
// where to aim for a segment: number n, ring m (1 single, 2 double, 3 triple)
export function aimFor(n, m) {
  if (n === 25) return [0, 0];
  const k = ORDER.indexOf(n), a = k * 18 * Math.PI / 180;
  const r = m === 3 ? (R.tripleIn + R.tripleOut) / 2 : m === 2 ? (R.doubleIn + 1) / 2 : 0.8;
  return [Math.sin(a) * r, Math.cos(a) * r];
}

export default class Darts {
  static meta = { cat: 'sports', name: 'Darts', min: 1, max: 8, botFill: 2, players: '1-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, left: START, history: [] }));
    this.turn = 0; this.round = 1;
    this.darts = []; this.turnStart = START; this.throwId = 0;
    this.over = false; this.winner = null;
    this.msg = msg('dt.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }

  throwDart(x, y) {
    const p = this.cur;
    // the hand is never perfect
    x = clamp(x + gauss() * 0.028, -1.4, 1.4); y = clamp(y + gauss() * 0.028, -1.4, 1.4);
    const s = scoreAt(x, y);
    this.throwId++;
    const dart = { x, y, ...s, id: this.throwId };
    this.darts.push(dart);
    const after = p.left - s.v;
    if (after < 0) {
      dart.bust = true; p.left = this.turnStart;
      this.msg = msg('dt.bust', { name: p.name, n: p.left });
      return this.endTurn(true);
    }
    p.left = after;
    if (after === 0) {
      this.over = true; this.winner = this.turn;
      this.msg = msg('dt.win', { name: p.name, n: this.round });
      return;
    }
    this.msg = msg('dt.hit', { name: p.name, s: s.label, n: s.v, left: after });
    if (this.darts.length >= 3) this.endTurn(false);
  }

  endTurn(bust) {
    const p = this.cur;
    p.history.push({ darts: this.darts.map(d => d.label), total: bust ? 0 : this.turnStart - p.left, bust });
    this.lastTurn = { pid: p.id, darts: this.darts };
    this.darts = [];
    this.turn = (this.turn + 1) % this.players.length;
    if (this.turn === 0) this.round++;
    this.turnStart = this.cur.left;
    this.pause = Date.now() + 1300;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'throw' || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
    if (Date.now() < (this.pause || 0)) return { error: 'e.wait' };
    this.throwDart(clamp(m.x, -1.4, 1.4), clamp(m.y, -1.4, 1.4));
  }

  // computer: treble 20 while far away, then go for the exact finish
  botAim() {
    const left = this.cur.left;
    if (left > 60) return aimFor(20, 3);
    if (left === 50) return [0, 0];
    for (const m of [1, 3, 2]) for (const n of ORDER) if (n * m === left) return aimFor(n, m);
    if (left === 25) return [0, R.outer * 0.6];
    // leave something easy
    const want = left - 20 > 0 ? 20 : left - 1;
    return aimFor(Math.max(1, Math.min(20, want)), 1);
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return Math.max(900, (this.pause || 0) - Date.now() + 700); }
  botStep() {
    if (Date.now() < (this.pause || 0)) return;
    const [x, y] = this.botAim();
    this.throwDart(x + gauss() * 0.1, y + gauss() * 0.1);
  }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), left: p.left, history: p.history.slice(-3) })), turn: this.turn, turnId: this.cur.id, round: this.round,
      darts: this.darts, lastTurn: this.lastTurn || null, throwId: this.throwId, turnStart: this.turnStart,
      over: this.over, winner: this.winner, msg: this.msg,
    };
  }
  privateState(pid) {
    const me = this.players.find(p => p.id === pid);
    if (!me) return { spectator: true, msg: this.msg };
    return {
      myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, left: me.left, darts: this.cur.id === pid ? this.darts : [],
      dartNo: this.darts.length + 1, waitMs: Math.max(0, (this.pause || 0) - Date.now()), over: this.over, winner: this.winner, msg: this.msg,
    };
  }
}
