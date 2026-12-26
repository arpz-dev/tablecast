// Checkers (draughts) on 8x8: men move and capture diagonally forward, captures are compulsory and chain,
// reaching the far row makes a king that moves one square in any diagonal. White starts.
import { msg, pub, Sides } from './common.js';

const N = 8;
const sq = (r, c) => r * N + c;
const DIR = { w: 1, b: -1 }; // forward row direction
const other = s => s === 'w' ? 'b' : 'w';

export default class Checkers {
  static meta = { cat: 'board', name: 'Checkers', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['w', 'b']);
    this.players = this.sides.players;
    this.board = new Array(N * N).fill(null);
    let id = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if ((r + c) % 2 === 0) continue; // pieces live on the dark squares
      if (r < 3) this.board[sq(r, c)] = { id: id++, s: 'w', k: false };
      if (r > 4) this.board[sq(r, c)] = { id: id++, s: 'b', k: false };
    }
    this.side = 'w';
    this.quiet = 0; this.over = false; this.winner = null;
    this.last = null; this.moveId = 0;
    this.msg = msg('ck.first', { name: this.cur.name });
  }

  get cur() { return this.sides.current(this.side); }

  // all legal moves for a side: { from, to, path, caps, promote }
  moves(b = this.board, side = this.side) {
    const caps = [], plain = [];
    for (let i = 0; i < N * N; i++) {
      const p = b[i]; if (!p || p.s !== side) continue;
      this.jumps(b, i, p, [i], [], caps);
      if (caps.length) continue;
      const r = i >> 3, c = i & 7;
      for (const dr of p.k ? [1, -1] : [DIR[side]]) for (const dc of [1, -1]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= N || nc < 0 || nc >= N || b[sq(nr, nc)]) continue;
        plain.push({ from: i, to: sq(nr, nc), path: [i, sq(nr, nc)], caps: [], promote: !p.k && (nr === 0 || nr === N - 1) });
      }
    }
    return caps.length ? caps : plain;
  }
  jumps(b, at, p, path, taken, out) {
    const r = at >> 3, c = at & 7;
    let found = false;
    for (const dr of p.k ? [1, -1] : [DIR[p.s]]) for (const dc of [1, -1]) {
      const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
      if (lr < 0 || lr >= N || lc < 0 || lc >= N) continue;
      const mid = sq(mr, mc), land = sq(lr, lc), victim = b[mid];
      if (!victim || victim.s === p.s || taken.includes(mid)) continue;
      if (b[land] && land !== path[0]) continue;
      found = true;
      const promote = !p.k && (lr === 0 || lr === N - 1);
      if (promote) out.push({ from: path[0], to: land, path: [...path, land], caps: [...taken, mid], promote });
      else this.jumps(b, land, p, [...path, land], [...taken, mid], out);
    }
    if (!found && taken.length) out.push({ from: path[0], to: at, path, caps: taken, promote: false });
  }

  play(b, m) {
    const p = b[m.from];
    b[m.from] = null;
    for (const c of m.caps) b[c] = null;
    b[m.to] = m.promote ? { ...p, k: true } : p;
  }

  apply(m) {
    const p = this.cur, moved = this.board[m.from];
    this.play(this.board, m);
    this.last = { ...m, id: moved.id }; this.moveId++;
    this.quiet = m.caps.length || !moved.k ? 0 : this.quiet + 1;
    this.sides.advance(this.side);
    this.side = other(this.side);
    const opp = this.moves();
    if (!opp.length) {
      this.over = true; this.winner = other(this.side);
      this.msg = msg('ck.win', { name: this.sides.team(this.winner).map(x => x.name).join(' & ') });
    } else if (this.quiet >= 50) {
      this.over = true; this.msg = msg('ck.draw');
    } else this.msg = msg(m.caps.length ? 'ck.capture' : m.promote ? 'ck.king' : 'ck.move', { name: p.name, n: m.caps.length });
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    const mv = this.moves().find(x => x.from === m.from && x.to === m.to);
    if (!mv) return { error: 'e.illegal' };
    this.apply(mv);
  }

  // ---- computer player ----
  evaluate(b, me) {
    let s = 0;
    for (let i = 0; i < N * N; i++) {
      const p = b[i]; if (!p) continue;
      const r = i >> 3, adv = p.s === 'w' ? r : N - 1 - r;
      const v = p.k ? 165 : 100 + adv * 4 + ((i & 7) > 1 && (i & 7) < 6 ? 3 : 0);
      s += p.s === me ? v : -v;
    }
    return s;
  }
  search(b, depth, a, beta, side, me) {
    const ms = this.moves(b, side);
    if (!ms.length) return side === me ? -10000 - depth : 10000 + depth;
    if (depth === 0) return this.evaluate(b, me);
    let best = side === me ? -Infinity : Infinity;
    for (const m of ms) {
      const nb = b.slice(); this.play(nb, m);
      const v = this.search(nb, depth - 1, a, beta, other(side), me);
      if (side === me) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (beta <= a) break;
    }
    return best;
  }
  bestMove() {
    const me = this.side, ms = this.moves();
    let best = ms[0], bv = -Infinity;
    for (const m of ms) {
      const nb = this.board.slice(); this.play(nb, m);
      const v = this.search(nb, 4, -Infinity, Infinity, other(me), me) + Math.random() * 2;
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }

  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 800; }
  botStep() { const m = this.bestMove(); if (m) this.apply(m); }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, side: this.side, turnId: this.cur.id,
      last: this.last, moveId: this.moveId, over: this.over, winner: this.winner, msg: this.msg,
      count: { w: this.board.filter(p => p?.s === 'w').length, b: this.board.filter(p => p?.s === 'b').length },
    };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, board: this.board.map(p => p && p.s + (p.k ? 'K' : '')), last: this.last,
      moves: myTurn ? this.moves().map(m => [m.from, m.to]) : [], turnName: this.cur.name, over: this.over, winner: this.winner,
      msg: this.msg, teammates: this.sides.team(me.side).map(p => p.name) };
  }
}
