// Block Rain: every player has their own well on the big screen. Pieces of four squares fall; slide and turn them
// from the phone to fill whole rows, which vanish. Clear two or more rows at once and the others get grey rows
// pushed up from below. Reach the top and you're out: the last one still playing wins (alone: beat your score).
import { msg, pub, rnd } from './common.js';

export const W = 10, H = 18;
// the seven pieces, each as its four rotations of [x, y] cells (y grows downwards)
const BASE = [
  [[0, 1], [1, 1], [2, 1], [3, 1]], // I
  [[0, 0], [1, 0], [0, 1], [1, 1]], // O
  [[1, 0], [0, 1], [1, 1], [2, 1]], // T
  [[1, 0], [2, 0], [0, 1], [1, 1]], // S
  [[0, 0], [1, 0], [1, 1], [2, 1]], // Z
  [[0, 0], [0, 1], [1, 1], [2, 1]], // J
  [[2, 0], [0, 1], [1, 1], [2, 1]], // L
];
const SIZE = [4, 2, 3, 3, 3, 3, 3];
const rotate = (cells, n) => cells.map(([x, y]) => [n - 1 - y, x]);
export const SHAPES = BASE.map((c, k) => { const r = [c]; for (let i = 1; i < 4; i++) r.push(rotate(r[i - 1], SIZE[k])); return r; });
const POINTS = [0, 100, 300, 500, 800];

export default class Blocks {
  static meta = { cat: 'party', tag: 'new', name: 'Block Rain', min: 1, max: 6, botFill: 1, players: '1-6' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, grid: new Array(W * H).fill(0), score: 0, lines: 0, out: false, fall: 0, bag: [], next: 0, piece: null, plan: null, think: 0, garbage: 0 }));
    this.time = 0; this.over = false; this.winner = null; this.phase = 'ready'; this.clock = 3;
    for (const p of this.players) { p.next = this.draw(p); this.spawn(p); }
    this.msg = msg('bk.ready');
  }
  draw(p) { if (!p.bag.length) { p.bag = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = rnd(i + 1); [p.bag[i], p.bag[j]] = [p.bag[j], p.bag[i]]; } } return p.bag.pop(); }
  level(p) { return 1 + Math.floor(p.lines / 8); }
  cells(pc, dx = 0, dy = 0, r = pc.r) { return SHAPES[pc.k][r].map(([x, y]) => [x + pc.x + dx, y + pc.y + dy]); }
  fits(p, cells) { return cells.every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !p.grid[y * W + x])); }
  spawn(p) {
    const k = p.next; p.next = this.draw(p);
    p.piece = { k, r: 0, x: k === 1 ? 4 : 3, y: k === 0 ? -1 : 0 };
    p.plan = null;
    if (!this.fits(p, this.cells(p.piece))) this.knockOut(p);
  }
  knockOut(p) {
    p.out = true; p.piece = null; this.phoneDirty = true;
    this.msg = msg('bk.out', { name: p.name });
    const live = this.players.filter(q => !q.out);
    if (this.players.length === 1 || live.length <= 1) {
      this.over = true;
      const best = this.players.length === 1 ? p : live[0] || p;
      this.winner = this.players.indexOf(best);
      this.msg = msg(this.players.length === 1 ? 'bk.solo' : 'bk.win', { name: best.name, n: best.score });
    }
  }
  lock(p) {
    this.phoneDirty = true;
    for (const [x, y] of this.cells(p.piece)) if (y >= 0) p.grid[y * W + x] = p.piece.k + 1;
    if (this.cells(p.piece).some(([, y]) => y < 0)) return this.knockOut(p);
    let n = 0;
    for (let y = H - 1; y >= 0; y--) {
      let full = true; for (let x = 0; x < W; x++) if (!p.grid[y * W + x]) { full = false; break; }
      if (full) { p.grid.splice(y * W, W); p.grid.unshift(...new Array(W).fill(0)); n++; y++; }
    }
    if (n) {
      p.score += POINTS[n] * this.level(p); p.lines += n; this.phoneDirty = true;
      this.msg = msg(n >= 4 ? 'bk.four' : 'bk.lines', { name: p.name, n });
      if (n >= 2) for (const q of this.players) if (q !== p && !q.out) q.garbage += n - 1;
    }
    // grey rows from the others come up from below, each with one hole
    if (p.garbage) {
      for (let g = 0; g < p.garbage; g++) { const hole = rnd(W); p.grid.splice(0, W); p.grid.push(...Array.from({ length: W }, (_, x) => x === hole ? 0 : 8)); }
      p.garbage = 0;
    }
    this.spawn(p);
  }
  move(p, dx, dy) {
    if (!p.piece) return false;
    if (this.fits(p, this.cells(p.piece, dx, dy))) { p.piece.x += dx; p.piece.y += dy; return true; }
    return false;
  }
  turn(p) {
    if (!p.piece) return;
    const r = (p.piece.r + 1) % 4;
    for (const kick of [0, -1, 1, -2, 2]) if (this.fits(p, this.cells(p.piece, kick, 0, r))) { p.piece.r = r; p.piece.x += kick; return; }
  }
  drop(p) { if (!p.piece) return; let d = 0; while (this.move(p, 0, 1)) d++; p.score += d; this.lock(p); }
  tick(dt) {
    if (this.over) return;
    if (this.phase === 'ready') { this.clock -= dt; if (this.clock <= 0) { this.phase = 'play'; this.msg = msg('bk.go'); this.phoneDirty = true; } return; }
    this.time += dt;
    for (const p of this.players) {
      if (p.out || !p.piece) continue;
      if (p.bot) this.botTick(p, dt);
      if (!p.piece) continue;
      p.fall += dt;
      const step = Math.max(0.09, 0.8 - (this.level(p) - 1) * 0.07);
      while (p.fall >= step && p.piece) { p.fall -= step; if (!this.move(p, 0, 1)) { this.lock(p); p.fall = 0; } }
      if (this.over) return;
    }
  }
  action(pid, m) {
    if (this.over || this.phase !== 'play') return;
    const p = this.players.find(x => x.id === pid); if (!p || p.out || p.bot) return;
    if (m.a === 'left') this.move(p, -1, 0);
    else if (m.a === 'right') this.move(p, 1, 0);
    else if (m.a === 'turn') this.turn(p);
    else if (m.a === 'down') { if (this.move(p, 0, 1)) { p.score++; p.fall = 0; } }
    else if (m.a === 'drop') this.drop(p);
  }

  // bots look for the place that leaves the flattest well with the fewest holes, then walk the piece there
  plan(p) {
    let best = null;
    for (let r = 0; r < 4; r++) for (let x = -2; x < W; x++) {
      const pc = { ...p.piece, r, x }; if (!this.fits(p, this.cells(pc))) continue;
      let y = pc.y; while (this.fits(p, this.cells({ ...pc, y: y + 1 }))) y++;
      const g = p.grid.slice(); for (const [cx, cy] of this.cells({ ...pc, y })) if (cy >= 0) g[cy * W + cx] = 1;
      let lines = 0, holes = 0, bump = 0, agg = 0; const hs = [];
      for (let yy = 0; yy < H; yy++) { let f = true; for (let xx = 0; xx < W; xx++) if (!g[yy * W + xx]) f = false; if (f) lines++; }
      for (let xx = 0; xx < W; xx++) { let h = 0, seen = false; for (let yy = 0; yy < H; yy++) { if (g[yy * W + xx]) { if (!seen) { h = H - yy; seen = true; } } else if (seen) holes++; } hs.push(h); agg += h; }
      for (let xx = 1; xx < W; xx++) bump += Math.abs(hs[xx] - hs[xx - 1]);
      const sc = lines * 0.76 - agg * 0.51 - holes * 0.36 - bump * 0.18 + Math.random() * 0.3;
      if (!best || sc > best.sc) best = { sc, r, x };
    }
    return best || { r: p.piece.r, x: p.piece.x };
  }
  botTick(p, dt) {
    p.think -= dt; if (p.think > 0) return;
    p.think = Math.max(0.07, 0.2 - this.level(p) * 0.01);
    if (!p.plan) p.plan = this.plan(p);
    const pl = p.plan;
    if (p.piece.r !== pl.r) return this.turn(p);
    if (p.piece.x < pl.x) { if (!this.move(p, 1, 0)) pl.x = p.piece.x; return; }
    if (p.piece.x > pl.x) { if (!this.move(p, -1, 0)) pl.x = p.piece.x; return; }
    this.drop(p);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), grid: p.grid.join(''), piece: p.piece ? this.cells(p.piece) : [], k: p.piece ? p.piece.k : 0, next: p.next, score: p.score, lines: p.lines, level: this.level(p), out: p.out })),
      phase: this.phase, clock: Math.ceil(this.clock), over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const rank = 1 + this.players.filter(q => q.score > p.score).length;
    return { myTurn: this.phase === 'play' && !p.out && !this.over, phase: this.phase, out: p.out, score: p.score, lines: p.lines, rank, n: this.players.length, color: p.color, over: this.over, winner: this.winner, msg: this.msg };
  }
}
