// Connect Four: 7 columns, 6 rows. Red against Yellow; with more players, teams take turns. Alone, you face the computer.
import { msg, pub, Sides } from './common.js';

export const W = 7, H = 6;
const idx = (c, r) => r * W + c; // r = 0 is the bottom row
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

// every possible line of four, precomputed for the evaluation
const LINES = [];
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) for (const [dc, dr] of DIRS) {
  const cells = [0, 1, 2, 3].map(k => [c + dc * k, r + dr * k]);
  if (cells.every(([x, y]) => x >= 0 && x < W && y >= 0 && y < H)) LINES.push(cells.map(([x, y]) => idx(x, y)));
}

export default class ConnectFour {
  static meta = { cat: 'board', name: 'Four in a Row', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['r', 'y']);
    this.players = this.sides.players;
    this.grid = new Array(W * H).fill(null);
    this.side = 'r';
    this.over = false; this.winner = null; this.line = null;
    this.last = null; this.moveId = 0;
    this.msg = msg('k.first', { name: this.cur.name });
  }

  get cur() { return this.sides.current(this.side); }
  height(c, g = this.grid) { let r = 0; while (r < H && g[idx(c, r)]) r++; return r; }
  cols(g = this.grid) { return [3, 2, 4, 1, 5, 0, 6].filter(c => this.height(c, g) < H); }

  winLine(g, cell) {
    const side = g[cell];
    for (const l of LINES) if (l.includes(cell) && l.every(i => g[i] === side)) return l;
    return null;
  }

  drop(c) {
    const r = this.height(c), cell = idx(c, r), p = this.cur;
    this.grid[cell] = this.side;
    this.last = { c, r, side: this.side }; this.moveId++;
    const line = this.winLine(this.grid, cell);
    if (line) {
      this.over = true; this.winner = this.side; this.line = line;
      this.msg = msg('k.win', { name: this.sides.team(this.side).map(x => x.name).join(' & ') });
    } else if (this.grid.every(Boolean)) {
      this.over = true; this.msg = msg('k.draw');
    } else {
      this.sides.advance(this.side);
      this.side = this.side === 'r' ? 'y' : 'r';
      this.msg = msg('k.drop', { name: p.name, n: c + 1 });
    }
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'drop' || !this.cols().includes(m.c)) return { error: 'e.illegal' };
    this.drop(m.c);
  }

  // ---- computer player: alpha-beta search ----
  evaluate(g, me) {
    const op = me === 'r' ? 'y' : 'r';
    let s = 0;
    for (let r = 0; r < H; r++) { if (g[idx(3, r)] === me) s += 4; else if (g[idx(3, r)] === op) s -= 4; }
    for (const l of LINES) {
      let a = 0, b = 0;
      for (const i of l) { if (g[i] === me) a++; else if (g[i] === op) b++; }
      if (a && b) continue;
      if (a === 3) s += 12; else if (a === 2) s += 3;
      if (b === 3) s -= 14; else if (b === 2) s -= 3;
    }
    return s;
  }
  search(g, depth, alpha, beta, side, me) {
    const cols = this.cols(g);
    if (!cols.length) return 0;
    const op = side === 'r' ? 'y' : 'r';
    let best = side === me ? -Infinity : Infinity;
    for (const c of cols) {
      const cell = idx(c, this.height(c, g));
      g[cell] = side;
      let v;
      if (this.winLine(g, cell)) v = (side === me ? 1 : -1) * (10000 + depth);
      else if (depth <= 1) v = this.evaluate(g, me);
      else v = this.search(g, depth - 1, alpha, beta, op, me);
      g[cell] = null;
      if (side === me) { if (v > best) best = v; alpha = Math.max(alpha, v); }
      else { if (v < best) best = v; beta = Math.min(beta, v); }
      if (beta <= alpha) break;
    }
    return best;
  }
  bestCol() {
    const g = this.grid.slice(), me = this.side;
    let best = null, bv = -Infinity;
    for (const c of this.cols(g)) {
      const cell = idx(c, this.height(c, g));
      g[cell] = me;
      const v = this.winLine(g, cell) ? 1e6 : this.search(g, 5, -Infinity, Infinity, me === 'r' ? 'y' : 'r', me) + Math.random();
      g[cell] = null;
      if (v > bv) { bv = v; best = c; }
    }
    return best;
  }

  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 900; }
  botStep() { const c = this.bestCol(); if (c != null) this.drop(c); }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), side: p.side })), grid: this.grid, side: this.side, turnId: this.cur.id,
      last: this.last, moveId: this.moveId, line: this.line, over: this.over, winner: this.winner, msg: this.msg,
    };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, grid: this.grid, cols: myTurn ? this.cols() : [], last: this.last, line: this.line,
      turnName: this.cur.name, over: this.over, winner: this.winner, msg: this.msg, teammates: this.sides.team(me.side).map(p => p.name) };
  }
}
