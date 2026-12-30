// Go on a 9×9 board: black and white place stones in turn; a group with no empty neighbours (liberties) is
// captured. A move may not capture nothing and leave its own group without liberties, nor repeat the previous
// position (ko). Two passes in a row end the game: stones plus surrounded empty points, white gets 6.5 (komi).
import { msg, pub, Sides } from './common.js';

export const N = 9;
const KOMI = 6.5, MAX_MOVES = 160;
const other = c => c === 'b' ? 'w' : 'b';
const nbrs = i => { const r = Math.floor(i / N), c = i % N, o = []; if (r) o.push(i - N); if (r < N - 1) o.push(i + N); if (c) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
const NB = Array.from({ length: N * N }, (_, i) => nbrs(i));

export function group(board, i) {
  const col = board[i], seen = new Set([i]), stack = [i], libs = new Set();
  while (stack.length) { const j = stack.pop(); for (const k of NB[j]) { if (!board[k]) libs.add(k); else if (board[k] === col && !seen.has(k)) { seen.add(k); stack.push(k); } } }
  return { stones: [...seen], libs };
}
// board after `col` plays at i, with captures, or null if illegal
export function play(board, i, col, prev) {
  if (board[i]) return null;
  const b = board.slice(); b[i] = col;
  let caught = 0;
  for (const k of NB[i]) if (b[k] === other(col)) { const g = group(b, k); if (!g.libs.size) { for (const s of g.stones) b[s] = null; caught += g.stones.length; } }
  if (!group(b, i).libs.size) return null;
  if (prev && b.every((v, j) => v === prev[j])) return null;
  return { board: b, caught };
}
// area scoring: stones on the board plus empty regions bordered by one colour only
export function score(board) {
  const s = { b: 0, w: 0 }, owner = Array(N * N).fill(null), seen = new Set();
  board.forEach(v => { if (v) s[v]++; });
  for (let i = 0; i < N * N; i++) {
    if (board[i] || seen.has(i)) continue;
    const region = [i], touch = new Set(); seen.add(i);
    for (let q = 0; q < region.length; q++) for (const k of NB[region[q]]) { if (board[k]) touch.add(board[k]); else if (!seen.has(k)) { seen.add(k); region.push(k); } }
    if (touch.size === 1) { const c = [...touch][0]; s[c] += region.length; for (const r of region) owner[r] = c; }
  }
  return { ...s, owner };
}

export default class Go {
  static meta = { cat: 'board', tag: 'ancient', name: 'Go 9×9', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['b', 'w']);
    this.players = this.sides.players;
    this.board = Array(N * N).fill(null); this.prev = null;
    this.side = 'b'; this.passes = 0; this.moves = 0; this.caps = { b: 0, w: 0 }; this.last = null;
    this.over = false; this.winner = null; this.final = null;
    this.msg = msg('go.first', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }

  place(i) {
    const r = play(this.board, i, this.side, this.prev);
    if (!r) return false;
    this.prev = this.board; this.board = r.board; this.caps[this.side] += r.caught;
    this.last = { i, side: this.side, caught: r.caught, id: ++this.moves }; this.passes = 0;
    this.msg = msg(r.caught ? 'go.caught' : 'go.placed', { name: this.cur.name, n: r.caught });
    this.next();
    return true;
  }
  pass() {
    this.passes++; this.moves++; this.last = { pass: true, side: this.side, id: this.moves };
    this.msg = msg('go.pass', { name: this.cur.name });
    if (this.passes >= 2) return this.finish();
    this.next();
  }
  next() {
    this.sides.advance(this.side); this.side = other(this.side);
    if (this.moves >= MAX_MOVES) this.finish();
  }
  finish() {
    const s = score(this.board);
    this.final = { b: s.b, w: s.w + KOMI, owner: s.owner };
    this.over = true; this.winner = this.final.b > this.final.w ? 'b' : 'w';
    this.msg = msg('go.end', { b: this.final.b, w: this.final.w });
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.sides.of(pid);
    if (!p || this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'place') { if (!this.place(m.i)) return { error: 'e.illegal' }; }
    else if (m.a === 'pass') this.pass();
    else return { error: 'e.illegal' };
  }

  // a simple bot: capture, save its own groups in atari, attack enemy groups, keep shape near the centre;
  // never fills its own eyes, and passes once nothing useful is left
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 900; }
  botStep() {
    const col = this.side, opp = other(col), b = this.board;
    let best = null, bestV = -Infinity;
    for (let i = 0; i < N * N; i++) {
      if (b[i]) continue;
      // own eye: every neighbour ours
      if (NB[i].every(k => b[k] === col)) continue;
      const r = play(b, i, col, this.prev); if (!r) continue;
      const g = group(r.board, i);
      let v = r.caught * 12 + Math.min(g.libs.size, 4) * 1.2;
      if (g.libs.size === 1) v -= 15;
      for (const k of NB[i]) {
        if (b[k] === col && group(b, k).libs.size === 1) v += 9;
        if (b[k] === opp) { const og = group(r.board, k); if (og.libs.size === 1) v += 5; else if (og.libs.size === 2) v += 1.5; }
      }
      const rr = Math.floor(i / N), cc = i % N, edge = Math.min(rr, cc, N - 1 - rr, N - 1 - cc);
      v += edge === 0 ? -2 : edge === 1 ? 0.5 : edge === 2 ? 1.5 : 1;
      // claiming points that are already ours by area is a waste
      const s = score(b).owner[i]; if (s === col) v -= 6; if (s === opp) v -= 3;
      v += Math.random() * 1.5;
      if (v > bestV) { bestV = v; best = i; }
    }
    if (best == null || (this.moves > 30 && bestV < 1.5) || (this.passes && bestV < 4)) this.pass(); else this.place(best);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, side: this.side, turnId: this.cur.id, caps: this.caps, last: this.last, moves: this.moves,
      final: this.final, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.sides.of(pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, side: p.side, board: this.board, last: this.last, caps: this.caps, final: this.final, over: this.over, winner: this.winner, msg: this.msg };
  }
}
