// Cinquillo, with the Spanish deck: all 40 cards are dealt. Whoever holds the five of oros opens. On your turn add a
// card to the table: any five starts its suit's row, and the rows grow one card at a time up (6, 7, sota, caballo,
// rey) and down (4, 3, 2, as). Can't play? Pass. The first to get rid of every card wins.
import { msg, pub } from './common.js';
import { spanishDeck, RANKS } from './spanish.js';

export const idx = r => RANKS.indexOf(r);
const FIVE = idx(5);

export default class Cinquillo {
  static meta = { cat: 'cards', tag: 'new', name: 'Cinquillo', min: 2, max: 6, botFill: 3, players: '2-6' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [], passes: 0 }));
    const deck = spanishDeck();
    deck.forEach((c, i) => this.players[i % this.players.length].hand.push(c));
    for (const p of this.players) p.hand.sort((a, b) => a.s - b.s || idx(a.r) - idx(b.r));
    this.rows = [null, null, null, null]; // per suit { lo, hi } as indices into RANKS
    this.turn = this.players.findIndex(p => p.hand.some(c => c.r === 5 && c.s === 0));
    this.playId = 0; this.last = null; this.over = false; this.winner = null;
    this.msg = msg('cq.start', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  legal(c) {
    const row = this.rows[c.s], i = idx(c.r);
    if (!this.rows[0]) return c.r === 5 && c.s === 0; // the five of oros goes first
    if (c.r === 5) return !row;
    return !!row && (i === row.lo - 1 || i === row.hi + 1);
  }
  options(p) { return p.hand.map((c, i) => this.legal(c) ? i : -1).filter(i => i >= 0); }
  play(i) {
    const p = this.cur, c = p.hand.splice(i, 1)[0], k = idx(c.r), row = this.rows[c.s];
    if (!row) this.rows[c.s] = { lo: k, hi: k }; else if (k < row.lo) row.lo = k; else row.hi = k;
    this.last = { by: this.turn, c, pass: false }; this.playId++;
    if (!p.hand.length) { this.over = true; this.winner = this.turn; this.msg = msg('cq.win', { name: p.name }); return; }
    this.msg = msg('cq.played', { name: p.name, n: p.hand.length });
    this.next();
  }
  pass() {
    const p = this.cur; p.passes++;
    this.last = { by: this.turn, c: null, pass: true }; this.playId++;
    this.msg = msg('cq.pass', { name: p.name });
    this.next();
  }
  next() { this.turn = (this.turn + 1) % this.players.length; }
  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    const opts = this.options(this.cur);
    if (m.a === 'pass') { if (opts.length) return { error: 'cq.canPlay' }; return void this.pass(); }
    if (m.a === 'play' && opts.includes(m.i)) return void this.play(m.i);
    return { error: 'cq.cant' };
  }
  botToAct() { return this.over ? null : this.cur.bot ? this.cur.id : null; }
  botDelay() { return 900 + Math.random() * 500; }
  // prefer cards that open the way for more of our own cards, and hold back the ones that only help the others
  botStep() {
    const p = this.cur, opts = this.options(p);
    if (!opts.length) return this.pass();
    let best = opts[0], bv = -Infinity;
    for (const i of opts) {
      const c = p.hand[i], k = idx(c.r), mine = p.hand.filter(x => x.s === c.s);
      let v = Math.random() * 0.5;
      if (c.r === 5) v += mine.length * 1.2 - 2;
      else { const dir = k < FIVE ? -1 : 1; v += mine.filter(x => (idx(x.r) - k) * dir > 0).length * 1.5 + 0.5; }
      if (v > bv) { bv = v; best = i; }
    }
    this.play(best);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length, passes: p.passes })), rows: this.rows, turn: this.turn, turnId: this.over ? null : this.cur.id,
      last: this.last, playId: this.playId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const i = this.players.findIndex(p => p.id === pid); if (i < 0) return { spectator: true, msg: this.msg };
    const p = this.players[i], myTurn = !this.over && this.turn === i;
    return { myTurn, turnName: this.cur.name, hand: p.hand, legal: myTurn ? this.options(p) : [], rows: this.rows, over: this.over, winner: this.winner, msg: this.msg };
  }
}
