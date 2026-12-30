// The Royal Game of Ur (Mesopotamia, about 2600 BC), with the rules Irving Finkel read on a Babylonian tablet.
// Each side races 7 pieces along its own path of 14 squares; the 8 middle squares are shared and a piece that
// lands on an enemy there sends it home. Four two-sided dice give 0 to 4. Rosettes give another throw, and the
// middle rosette is safe. Pieces bear off with the exact throw.
import { msg, pub, Sides, rnd } from './common.js';

export const PIECES = 7, END = 15;
export const ROSETTES = new Set([4, 8, 14]);
export const shared = p => p >= 5 && p <= 12;
// where path square p (1..14) of a side is on the 3 x 8 board: [col, row]; row 0 is side a, 1 the middle, 2 side b
export function cell(side, p) {
  const row = side === 'a' ? 0 : 2;
  if (p <= 4) return [4 - p, row];
  if (p <= 12) return [p - 5, 1];
  return [20 - p, row];
}

export default class Ur {
  static meta = { cat: 'board', tag: 'ancient', name: 'Royal Game of Ur', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.pos = { a: new Array(PIECES).fill(0), b: new Array(PIECES).fill(0) };
    this.side = 'a'; this.roll = null; this.dice = [0, 0, 0, 0]; this.rollId = 0; this.moveId = 0; this.last = null;
    this.over = false; this.winner = null;
    this.msg = msg('ur.start', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  other(s) { return s === 'a' ? 'b' : 'a'; }

  moves(side = this.side, r = this.roll) {
    if (!r) return [];
    const mine = this.pos[side], theirs = this.pos[this.other(side)], seen = new Set(), out = [];
    mine.forEach((p, i) => {
      if (p === END) return;
      const to = p + r;
      if (to > END || seen.has(p)) return;
      if (to < END && mine.includes(to)) return;
      if (to === 8 && theirs.includes(8)) return; // the middle rosette is safe
      seen.add(p); out.push({ i, from: p, to, hit: shared(to) && theirs.includes(to), rosette: ROSETTES.has(to) });
    });
    return out;
  }

  throw_() {
    this.dice = [0, 1, 2, 3].map(() => rnd(2)); this.roll = this.dice.reduce((a, b) => a + b, 0); this.rollId++;
    const p = this.cur;
    if (!this.moves().length) {
      this.msg = msg(this.roll ? 'ur.stuck' : 'ur.zero', { name: p.name, n: this.roll });
      this.roll = null; this.endTurn(false);
    } else this.msg = msg('ur.rolled', { name: p.name, n: this.roll });
  }

  move(m) {
    const side = this.side, p = this.cur;
    this.pos[side][m.i] = m.to; this.moveId++;
    this.last = { side, from: m.from, to: m.to, hit: m.hit };
    if (m.hit) { const o = this.other(side); this.pos[o][this.pos[o].indexOf(m.to)] = 0; }
    this.roll = null;
    if (this.pos[side].every(x => x === END)) {
      this.over = true; this.winner = side;
      this.msg = msg('ur.win', { name: this.sides.team(side).map(x => x.name).join(' & ') });
      return;
    }
    this.msg = msg(m.hit ? 'ur.hit' : m.to === END ? 'ur.off' : m.rosette ? 'ur.rosette' : 'ur.moved', { name: p.name, n: this.pos[side].filter(x => x === END).length });
    this.endTurn(m.rosette);
  }
  endTurn(again) {
    if (again) return;
    this.sides.advance(this.side); this.side = this.other(this.side);
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll' && this.roll == null) return void this.throw_();
    if (m.a === 'move' && this.roll != null) {
      const mv = this.moves().find(x => x.from === m.from);
      if (!mv) return { error: 'e.illegal' };
      return void this.move(mv);
    }
    return { error: 'e.illegal' };
  }

  // the computer likes hits, rosettes and getting home, and dislikes leaving pieces where they can be hit
  danger(side, sq) {
    if (!shared(sq) || sq === 8) return 0;
    const P = [1, 4, 6, 4, 1].map(x => x / 16);
    return this.pos[this.other(side)].reduce((a, e) => a + (e < sq && sq - e <= 4 ? P[sq - e] : 0), 0);
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.roll == null ? 900 : 1100; }
  botStep() {
    if (this.roll == null) return this.throw_();
    let best = null, bv = -1e9;
    for (const m of this.moves()) {
      const v = (m.hit ? 12 : 0) + (m.rosette ? 9 : 0) + (m.to === END ? 6 : 0) + (m.from === 0 ? 2 : 0)
        - this.danger(this.side, m.to) * 10 + this.danger(this.side, m.from) * 6 + m.to * 0.2 + Math.random() * 1.5;
      if (v > bv) { bv = v; best = m; }
    }
    this.move(best);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), pos: this.pos, side: this.side, roll: this.roll, dice: this.dice, rollId: this.rollId, moveId: this.moveId, last: this.last,
      turnId: this.cur.id, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, turnName: this.cur.name, pos: this.pos, roll: this.roll, dice: this.dice, rollId: this.rollId,
      moves: myTurn ? this.moves().map(m => ({ from: m.from, to: m.to, hit: m.hit, rosette: m.rosette })) : [], over: this.over, winner: this.winner, msg: this.msg };
  }
}
