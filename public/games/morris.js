// Nine Men's Morris (Roman times, hugely popular in medieval Europe). Place 9 pieces each, then slide them along
// the lines; three in a row (a mill) takes an enemy piece. With 3 pieces left you may fly anywhere.
// Fewer than 3 pieces, or no move, loses.
import { msg, pub, Sides, rnd } from './common.js';

export const POINTS = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
export const MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
  [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
export const ADJ = POINTS.map(() => []);
for (const m of MILLS) for (let k = 0; k < 2; k++) { ADJ[m[k]].push(m[k + 1]); ADJ[m[k + 1]].push(m[k]); }
const PIECES = 9, MAX_MOVES = 200;
const other = s => s === 'w' ? 'b' : 'w';
const inMill = (b, i) => MILLS.some(m => m.includes(i) && m.every(j => b[j] === b[i]));

export default class Morris {
  static meta = { cat: 'board', tag: 'ancient', name: "Nine Men's Morris", min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['w', 'b']);
    this.players = this.sides.players;
    this.board = new Array(24).fill(null);
    this.hand = { w: PIECES, b: PIECES }; this.side = 'w'; this.removing = false; this.moves = 0; this.last = null; this.taken = null;
    this.over = false; this.winner = null;
    this.msg = msg('nm.start', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  count(s) { return this.board.filter(x => x === s).length; }
  phaseOf(s) { return this.hand[s] > 0 ? 'place' : this.count(s) === 3 ? 'fly' : 'move'; }

  legal(s = this.side, b = this.board) {
    const out = [], ph = this.hand[s] > 0 ? 'place' : b.filter(x => x === s).length === 3 ? 'fly' : 'move';
    if (ph === 'place') { b.forEach((v, i) => { if (!v) out.push({ from: null, to: i }); }); return out; }
    b.forEach((v, i) => {
      if (v !== s) return;
      const targets = ph === 'fly' ? b.map((x, j) => x ? -1 : j).filter(j => j >= 0) : ADJ[i].filter(j => !b[j]);
      for (const j of targets) out.push({ from: i, to: j });
    });
    return out;
  }
  removable(s = this.side) {
    const o = other(s), theirs = this.board.map((v, i) => v === o ? i : -1).filter(i => i >= 0);
    const free = theirs.filter(i => !inMill(this.board, i));
    return free.length ? free : theirs;
  }

  play(mv) {
    const s = this.side;
    if (mv.from == null) this.hand[s]--; else this.board[mv.from] = null;
    this.board[mv.to] = s; this.moves++; this.last = { ...mv, side: s }; this.taken = null;
    if (inMill(this.board, mv.to)) { this.removing = true; this.msg = msg('nm.mill', { name: this.cur.name }); return; }
    this.msg = msg(mv.from == null ? 'nm.placed' : 'nm.moved', { name: this.cur.name });
    this.next();
  }
  remove(i) {
    this.board[i] = null; this.removing = false; this.taken = i;
    this.msg = msg('nm.took', { name: this.cur.name });
    this.next();
  }
  next() {
    const s = this.side, o = other(s);
    if (this.hand[o] === 0 && this.count(o) < 3) return this.finish(s, 'nm.win');
    this.sides.advance(s); this.side = o;
    if (!this.legal(o).length) return this.finish(s, 'nm.blocked');
    if (this.moves >= MAX_MOVES) { this.over = true; this.winner = null; this.msg = msg('nm.draw'); }
  }
  finish(side, key) { this.over = true; this.winner = side; this.msg = msg(key, { name: this.sides.team(side).map(x => x.name).join(' & ') }); }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (this.removing) {
      if (m.a !== 'remove' || !this.removable().includes(m.i)) return { error: 'e.illegal' };
      return void this.remove(m.i);
    }
    if (m.a !== 'move') return { error: 'e.illegal' };
    const mv = this.legal().find(x => x.to === m.to && (x.from ?? null) === (m.from ?? null));
    if (!mv) return { error: 'e.illegal' };
    this.play(mv);
  }

  // look one move ahead: mills are good, leaving the opponent a mill next turn is bad
  score(b, s) {
    const o = other(s);
    let v = (b.filter(x => x === s).length - b.filter(x => x === o).length) * 10;
    for (const m of MILLS) {
      const mine = m.filter(j => b[j] === s).length, theirs = m.filter(j => b[j] === o).length, empty = 3 - mine - theirs;
      if (mine === 2 && empty === 1) v += 3;
      if (theirs === 2 && empty === 1) v -= 5;
    }
    return v;
  }
  bestMove() {
    const s = this.side, ms = this.legal();
    let best = ms[0], bv = -1e9;
    for (const mv of ms) {
      const b = this.board.slice(); if (mv.from != null) b[mv.from] = null; b[mv.to] = s;
      let v = this.score(b, s);
      if (inMill(b, mv.to)) v += 14;
      // could the opponent close a mill right after?
      const hand = { ...this.hand }; if (mv.from == null) hand[s]--;
      const o = other(s), oph = hand[o] > 0 ? 'place' : b.filter(x => x === o).length === 3 ? 'fly' : 'move';
      let threat = 0;
      for (let j = 0; j < 24 && !threat; j++) {
        if (b[j]) continue;
        const reach = oph !== 'move' || ADJ[j].some(k => b[k] === o);
        if (!reach) continue;
        for (const ml of MILLS) if (ml.includes(j) && ml.every(k => k === j || b[k] === o)) {
          if (oph !== 'move' || ADJ[j].some(k => b[k] === o && !ml.includes(k))) { threat = 1; break; }
        }
      }
      v -= threat * 9;
      v += Math.random() * 2;
      if (v > bv) { bv = v; best = mv; }
    }
    return best;
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 900; }
  botStep() {
    if (this.removing) {
      const opts = this.removable(), o = other(this.side);
      // take a piece that is about to make a mill, if any
      const pick = opts.find(i => MILLS.some(m => m.includes(i) && m.filter(j => this.board[j] === o).length === 2 && m.some(j => !this.board[j]))) ?? opts[rnd(opts.length)];
      return this.remove(pick);
    }
    this.play(this.bestMove());
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, hand: this.hand, side: this.side, removing: this.removing, last: this.last, taken: this.taken,
      turnId: this.cur.id, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return { side: me.side, myTurn, turnName: this.cur.name, board: this.board, hand: this.hand, phase: this.phaseOf(me.side), removing: myTurn && this.removing,
      legal: myTurn && !this.removing ? this.legal() : [], removable: myTurn && this.removing ? this.removable() : [], last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
}
