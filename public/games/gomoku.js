// Five in a Row (Gomoku, Japan, played on a Go board since the Edo period). Black and white take turns;
// the first to line up five stones in a row, column or diagonal wins.
import { msg, pub, Sides, rnd } from './common.js';

export const N = 15;
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const other = s => s === 'b' ? 'w' : 'b';

export default class Gomoku {
  static meta = { cat: 'board', tag: 'new', name: 'Five in a Row', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['b', 'w']);
    this.players = this.sides.players;
    this.board = new Array(N * N).fill(null); this.side = 'b'; this.last = null; this.line = null;
    this.over = false; this.winner = null;
    this.msg = msg('gm.start', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }

  // length of the run through i in direction d, and how many of its two ends are open
  run(b, i, s, [dx, dy]) {
    const x0 = i % N, y0 = Math.floor(i / N);
    let n = 1, open = 0, cells = [i];
    for (const k of [1, -1]) {
      let x = x0 + dx * k, y = y0 + dy * k;
      while (x >= 0 && y >= 0 && x < N && y < N && b[y * N + x] === s) { n++; cells.push(y * N + x); x += dx * k; y += dy * k; }
      if (x >= 0 && y >= 0 && x < N && y < N && !b[y * N + x]) open++;
    }
    return { n, open, cells };
  }
  place(i) {
    const s = this.side;
    this.board[i] = s; this.last = { i, side: s };
    for (const d of DIRS) {
      const r = this.run(this.board, i, s, d);
      if (r.n >= 5) { this.line = r.cells; this.over = true; this.winner = s; this.msg = msg('gm.win', { name: this.sides.team(s).map(x => x.name).join(' & ') }); return; }
    }
    if (this.board.every(Boolean)) { this.over = true; this.msg = msg('draw'); return; }
    this.msg = msg('gm.move', { name: this.cur.name });
    this.sides.advance(s); this.side = other(s);
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'place' || !(m.i >= 0 && m.i < N * N) || this.board[m.i]) return { error: 'e.illegal' };
    this.place(m.i);
  }

  // value of a stone at i for side s: long runs with open ends count most
  value(i, s) {
    let v = 0;
    for (const d of DIRS) {
      const { n, open } = this.run(this.board, i, s, d);
      if (n >= 5) v += 1e6;
      else if (open === 0) continue;
      else v += [0, 1, 12, open === 2 ? 400 : 60, open === 2 ? 20000 : 2500][n] || 0;
    }
    return v;
  }
  bestMove() {
    const b = this.board, s = this.side;
    if (b.every(x => !x)) return Math.floor(N * N / 2);
    let best = -1, bv = -1;
    for (let i = 0; i < N * N; i++) {
      if (b[i]) continue;
      const x = i % N, y = Math.floor(i / N);
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N && b[yy * N + xx]) { near = true; break; } }
      if (!near) continue;
      // attack a bit more than defend, plus a little noise so games differ
      const v = this.value(i, s) * 1.1 + this.value(i, other(s)) + Math.random() * 6;
      if (v > bv) { bv = v; best = i; }
    }
    return best >= 0 ? best : b.findIndex(x => !x);
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 800; }
  botStep() { this.place(this.bestMove()); }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, side: this.side, last: this.last, line: this.line, turnId: this.cur.id, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    return { side: me.side, myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, board: this.board, last: this.last, line: this.line, over: this.over, winner: this.winner, msg: this.msg };
  }
}
