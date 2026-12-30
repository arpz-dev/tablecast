// Mancala (Kalah): 6 pits a side with 4 seeds each, plus a store at each end.
// Pick up a pit and sow one seed per pit counter-clockwise (your store yes, the rival's no).
// Last seed in your store: play again. Last seed in an empty pit of yours: capture it and the seeds opposite.
// When one row is empty the game ends; most seeds in the store wins.
import { msg, pub, Sides } from './common.js';

// pits 0-5 belong to side a (store 6), pits 7-12 to side b (store 13)
export const STORE = { a: 6, b: 13 };
export const pitsOf = s => s === 'a' ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
const other = s => s === 'a' ? 'b' : 'a';

// sow from a pit; returns the new board and what happened
export function sow(b, side, pit) {
  b = b.slice();
  let n = b[pit], i = pit; b[pit] = 0;
  const path = [];
  while (n > 0) { i = (i + 1) % 14; if (i === STORE[other(side)]) continue; b[i]++; n--; path.push(i); }
  let capture = null;
  if (pitsOf(side).includes(i) && b[i] === 1 && b[12 - i] > 0) {
    capture = { pit: i, opp: 12 - i, n: b[12 - i] + 1 };
    b[STORE[side]] += b[12 - i] + 1; b[i] = 0; b[12 - i] = 0;
  }
  const again = i === STORE[side];
  let end = false;
  if (pitsOf('a').every(k => !b[k]) || pitsOf('b').every(k => !b[k])) {
    end = true;
    for (const s of ['a', 'b']) for (const k of pitsOf(s)) { b[STORE[s]] += b[k]; b[k] = 0; }
  }
  return { b, path, capture, again, end };
}

export default class Mancala {
  static meta = { cat: 'board', tag: 'new', name: 'Mancala', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.board = Array.from({ length: 14 }, (_, i) => i === 6 || i === 13 ? 0 : 4);
    this.side = 'a'; this.over = false; this.winner = null; this.last = null; this.moveId = 0;
    this.msg = msg('mc.first', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  moves(b = this.board, s = this.side) { return pitsOf(s).filter(k => b[k] > 0); }

  play(pit) {
    const p = this.cur, r = sow(this.board, this.side, pit);
    this.board = r.b; this.moveId++;
    this.last = { pit, side: this.side, path: r.path, capture: r.capture, id: this.moveId };
    if (r.end) {
      this.over = true;
      const a = this.board[6], b = this.board[13];
      this.winner = a === b ? null : a > b ? 'a' : 'b';
      this.msg = this.winner ? msg('mc.win', { name: this.sides.team(this.winner).map(x => x.name).join(' & '), a: Math.max(a, b), b: Math.min(a, b) }) : msg('mc.draw');
      return;
    }
    if (r.capture) this.msg = msg('mc.capture', { name: p.name, n: r.capture.n });
    else if (r.again) this.msg = msg('mc.again', { name: p.name });
    else this.msg = msg('mc.move', { name: p.name });
    this.sides.advance(this.side);
    if (!r.again) this.side = other(this.side);
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'sow' || !this.moves().includes(m.pit)) return { error: 'e.illegal' };
    this.play(m.pit);
  }

  // computer: alpha-beta on store difference
  search(b, side, depth, alpha, beta, me) {
    const ms = this.moves(b, side);
    if (!ms.length || depth === 0) return b[STORE[me]] - b[STORE[other(me)]];
    let best = side === me ? -Infinity : Infinity;
    for (const k of ms) {
      const r = sow(b, side, k);
      const v = r.end ? (r.b[STORE[me]] - r.b[STORE[other(me)]]) * 10 : this.search(r.b, r.again ? side : other(side), depth - 1, alpha, beta, me);
      if (side === me) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (beta <= alpha) break;
    }
    return best;
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1300; }
  botStep() {
    let best = null, bv = -Infinity;
    for (const k of this.moves()) { const r = sow(this.board, this.side, k); const v = this.search(r.b, r.again ? this.side : other(this.side), 6, -Infinity, Infinity, this.side) + Math.random() * 0.5; if (v > bv) { bv = v; best = k; } }
    this.play(best);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, side: this.side, turnId: this.cur.id, last: this.last, moveId: this.moveId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, board: this.board, moves: myTurn ? this.moves() : [], last: this.last, turnName: this.cur.name, over: this.over, winner: this.winner, msg: this.msg, teammates: this.sides.team(me.side).map(p => p.name) };
  }
}
