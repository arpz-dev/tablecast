// Reversi: place a disc so it traps a line of rival discs, which flip to your colour. Black starts.
// A side with no legal move passes; when neither side can move, the most discs wins.
import { msg, pub, Sides } from './common.js';

const N = 8;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const other = s => s === 'b' ? 'w' : 'b';
// classic square weights: corners are gold, the squares next to them are risky
const WEIGHT = [
  100, -20, 10, 5, 5, 10, -20, 100,
  -20, -50, -2, -2, -2, -2, -50, -20,
  10, -2, 1, 1, 1, 1, -2, 10,
  5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5,
  10, -2, 1, 1, 1, 1, -2, 10,
  -20, -50, -2, -2, -2, -2, -50, -20,
  100, -20, 10, 5, 5, 10, -20, 100];

export function flips(b, i, side) {
  if (b[i]) return [];
  const out = [], r0 = i >> 3, c0 = i & 7;
  for (const [dr, dc] of DIRS) {
    const line = []; let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === other(side)) { line.push(r * N + c); r += dr; c += dc; }
    if (line.length && r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === side) out.push(...line);
  }
  return out;
}
const legal = (b, side) => { const m = []; for (let i = 0; i < N * N; i++) if (!b[i] && flips(b, i, side).length) m.push(i); return m; };

export default class Reversi {
  static meta = { cat: 'board', name: 'Reversi', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['b', 'w']);
    this.players = this.sides.players;
    this.board = new Array(N * N).fill(null);
    this.board[27] = this.board[36] = 'w'; this.board[28] = this.board[35] = 'b';
    this.side = 'b';
    this.over = false; this.winner = null;
    this.last = null; this.moveId = 0;
    this.msg = msg('rv.first', { name: this.cur.name });
  }

  get cur() { return this.sides.current(this.side); }
  count(side) { return this.board.filter(x => x === side).length; }

  place(i) {
    const p = this.cur, f = flips(this.board, i, this.side);
    this.board[i] = this.side; for (const j of f) this.board[j] = this.side;
    this.last = { i, flips: f, side: this.side }; this.moveId++;
    this.sides.advance(this.side);
    const nxt = other(this.side);
    if (legal(this.board, nxt).length) { this.side = nxt; this.msg = msg('rv.place', { name: p.name, n: f.length }); return; }
    if (legal(this.board, this.side).length) { this.msg = msg('rv.pass', { name: this.sides.current(nxt).name }); return; }
    this.over = true;
    const b = this.count('b'), w = this.count('w');
    this.winner = b === w ? null : b > w ? 'b' : 'w';
    this.msg = this.winner ? msg('rv.win', { name: this.sides.team(this.winner).map(x => x.name).join(' & '), a: Math.max(b, w), b: Math.min(b, w) }) : msg('rv.draw');
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'place' || !legal(this.board, this.side).includes(m.i)) return { error: 'e.illegal' };
    this.place(m.i);
  }

  // ---- computer player ----
  evaluate(b, me) {
    let s = 0;
    for (let i = 0; i < 64; i++) if (b[i]) s += b[i] === me ? WEIGHT[i] : -WEIGHT[i];
    return s + (legal(b, me).length - legal(b, other(me)).length) * 4;
  }
  search(b, depth, a, beta, side, me) {
    const ms = legal(b, side);
    if (depth === 0 || (!ms.length && !legal(b, other(side)).length)) {
      if (!ms.length && !legal(b, other(side)).length) { const d = b.filter(x => x === me).length - b.filter(x => x === other(me)).length; return d * 1000; }
      return this.evaluate(b, me);
    }
    if (!ms.length) return this.search(b, depth - 1, a, beta, other(side), me);
    let best = side === me ? -Infinity : Infinity;
    for (const i of ms) {
      const nb = b.slice(); nb[i] = side; for (const j of flips(b, i, side)) nb[j] = side;
      const v = this.search(nb, depth - 1, a, beta, other(side), me);
      if (side === me) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (beta <= a) break;
    }
    return best;
  }
  bestMove() {
    const me = this.side; let best = null, bv = -Infinity;
    for (const i of legal(this.board, me)) {
      const nb = this.board.slice(); nb[i] = me; for (const j of flips(this.board, i, me)) nb[j] = me;
      const v = this.search(nb, 3, -Infinity, Infinity, other(me), me) + Math.random() * 3;
      if (v > bv) { bv = v; best = i; }
    }
    return best;
  }

  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 900; }
  botStep() { const i = this.bestMove(); if (i != null) this.place(i); }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, side: this.side, turnId: this.cur.id,
      last: this.last, moveId: this.moveId, over: this.over, winner: this.winner, msg: this.msg,
      count: { b: this.count('b'), w: this.count('w') },
    };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, board: this.board, last: this.last, moves: myTurn ? legal(this.board, this.side) : [],
      count: { b: this.count('b'), w: this.count('w') }, turnName: this.cur.name, over: this.over, winner: this.winner,
      msg: this.msg, teammates: this.sides.team(me.side).map(p => p.name) };
  }
}
