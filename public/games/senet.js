// Senet, the board game of ancient Egypt (over 4,500 years old), with the rules most museums use today.
// A 3 x 10 board is walked in an S from square 1 to 30. Each side has five pawns, starting interleaved on the first
// ten squares. Four throwing sticks give 1 to 4 (the flat sides up), or 5 when all land round side up; 1, 4 and 5
// throw again. Land on a lone enemy pawn and you swap places; two enemy pawns in a row protect each other, and
// three in a row cannot be passed. Square 15 is rebirth; 26 is the House of Beauty (safe); 27 is the Water, which
// sends a pawn back to 15. From 26 onwards any throw that reaches past 30 takes the pawn off. First home wins.
import { msg, pub, Sides, rnd } from './common.js';

export const PAWNS = 5, END = 31, WATER = 27, BEAUTY = 26, REBIRTH = 15;
export const SAFE = new Set([BEAUTY, 28, 29, 30]);
// square p (1..30) on the board: [col, row]; row 0 runs left to right, row 1 back, row 2 forward again
export const cell = p => { const i = p - 1, r = Math.floor(i / 10), c = i % 10; return [r === 1 ? 9 - c : c, r]; };
export const sticksValue = s => { const n = s.reduce((a, b) => a + b, 0); return n || 5; };

export default class Senet {
  static meta = { cat: 'board', tag: 'ancient', name: 'Senet', min: 1, max: 10, botFill: 2, players: '1-10' };
  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']); this.players = this.sides.players;
    // the pawns start interleaved on the first ten squares; the side at the back (on square 1) throws first
    this.pos = { a: [1, 3, 5, 7, 9], b: [2, 4, 6, 8, 10] };
    this.side = 'a'; this.roll = null; this.sticks = [0, 0, 0, 0]; this.rollId = 0; this.moveId = 0; this.last = null;
    this.over = false; this.winner = null; this.msg = msg('sn.start', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  other(s) { return s === 'a' ? 'b' : 'a'; }
  at(p) { for (const s of ['a', 'b']) if (this.pos[s].includes(p)) return s; return null; }
  protectedAt(p, s) { return this.at(p) === s && (this.at(p - 1) === s || this.at(p + 1) === s); }
  moves(side = this.side, r = this.roll) {
    if (!r) return [];
    const o = this.other(side), out = [];
    this.pos[side].forEach((p, i) => {
      if (p === END) return;
      let to = p + r;
      if (to > 30) { if (p < BEAUTY) return; to = END; }
      // nobody passes the House of Beauty without stopping on it
      if (p < BEAUTY && to > BEAUTY) return;
      // three enemy pawns in a row block the way
      for (let q = p + 1; q < Math.min(to, 31) - 1; q++) if (this.at(q) === o && this.at(q + 1) === o && this.at(q + 2) === o) return;
      if (to < END) {
        const who = this.at(to);
        if (who === side) return;
        if (who === o && (SAFE.has(to) || this.protectedAt(to, o))) return;
      }
      out.push({ i, from: p, to, hit: to < END && this.at(to) === o, water: to === WATER, off: to === END });
    });
    return out;
  }
  throw_() {
    this.sticks = [0, 1, 2, 3].map(() => rnd(2)); this.roll = sticksValue(this.sticks); this.rollId++;
    if (!this.moves().length) { this.msg = msg('sn.stuck', { name: this.cur.name, n: this.roll }); const again = [1, 4, 5].includes(this.roll); this.roll = null; this.endTurn(again); }
    else this.msg = msg('sn.rolled', { name: this.cur.name, n: this.roll });
  }
  move(m) {
    const side = this.side, o = this.other(side), p = this.cur, r = this.roll;
    if (m.hit) { const j = this.pos[o].indexOf(m.to); this.pos[o][j] = m.from; }
    let to = m.to;
    if (to === WATER) { to = REBIRTH; while (this.at(to) && to > 1) to--; }
    this.pos[side][m.i] = to; this.moveId++; this.roll = null;
    this.last = { side, from: m.from, to, hit: m.hit, water: m.water };
    if (this.pos[side].every(x => x === END)) { this.over = true; this.winner = side; this.msg = msg('sn.win', { name: this.sides.team(side).map(x => x.name).join(' & ') }); return; }
    this.msg = msg(m.water ? 'sn.water' : m.hit ? 'sn.swap' : m.off ? 'sn.off' : 'sn.moved', { name: p.name, n: this.pos[side].filter(x => x === END).length });
    this.endTurn([1, 4, 5].includes(r));
  }
  endTurn(again) { if (again) return; this.sides.advance(this.side); this.side = this.other(this.side); }
  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll' && this.roll == null) return void this.throw_();
    if (m.a === 'move' && this.roll != null) { const mv = this.moves().find(x => x.from === m.from); if (!mv) return { error: 'e.illegal' }; return void this.move(mv); }
    return { error: 'e.illegal' };
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.roll == null ? 900 : 1100; }
  botStep() {
    if (this.roll == null) return this.throw_();
    let best = null, bv = -1e9;
    for (const m of this.moves()) {
      const v = (m.off ? 14 : 0) + (m.hit ? 8 : 0) - (m.water ? 20 : 0) + (m.to === BEAUTY ? 5 : 0) + (this.at(m.to - 1) === this.side || this.at(m.to + 1) === this.side ? 3 : 0) + m.from * 0.15 + Math.random() * 2;
      if (v > bv) { bv = v; best = m; }
    }
    this.move(best);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), pos: this.pos, side: this.side, roll: this.roll, sticks: this.sticks, rollId: this.rollId, moveId: this.moveId, last: this.last,
      turnId: this.over ? null : this.cur.id, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid); if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, turnName: this.cur.name, pos: this.pos, roll: this.roll, sticks: this.sticks, rollId: this.rollId,
      moves: myTurn ? this.moves().map(({ i, ...m }) => m) : [], over: this.over, winner: this.winner, msg: this.msg };
  }
}
