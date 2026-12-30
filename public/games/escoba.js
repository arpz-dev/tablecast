// Escoba ("the broom"), with the Spanish deck: four cards face up on the table and three in each hand. Play one
// card; if it adds up to 15 with any of the table cards you take them all (sota 8, caballo 9, rey 10). Clearing
// the table is an escoba, a point on the spot. When the hands run out, three more each; at the end of the deck the
// last player to take sweeps what is left. Then the hand is scored: an escoba 1 each, most cards 1, most oros 1, the
// siete de oros 1, most sevens 1. First to 15 (or the best after four hands) wins.
import { msg, pub } from './common.js';
import { spanishDeck } from './spanish.js';

export const val = c => c.r <= 7 ? c.r : c.r - 2;
const WIN = 15, HANDS = 4;
// every set of table indices that adds up to 15 with card c
export function captures(table, c) {
  const need = 15 - val(c), out = [];
  const rec = (i, sum, pick) => {
    if (sum === need && pick.length) out.push([...pick]);
    if (sum >= need || i >= table.length) return;
    for (let j = i; j < table.length; j++) { pick.push(j); rec(j + 1, sum + val(table[j]), pick); pick.pop(); }
  };
  rec(0, 0, []);
  return out;
}

export default class Escoba {
  static meta = { cat: 'cards', tag: 'new', name: 'Escoba', min: 2, max: 4, botFill: 2, players: '2-4' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, hand: [], won: [], brooms: 0 }));
    this.hand = 0; this.dealer = this.players.length - 1; this.playId = 0; this.last = null; this.tally = null;
    this.over = false; this.winner = null;
    this.newHand();
  }
  get cur() { return this.players[this.turn]; }
  newHand() {
    this.hand++; this.stock = spanishDeck(); this.table = this.stock.splice(0, 4); this.tally = null;
    for (const p of this.players) { p.won = []; p.brooms = 0; p.hand = []; }
    this.deal(); this.turn = (this.dealer + 1) % this.players.length; this.lastTaker = null;
    this.msg = msg('es.hand', { n: this.hand, name: this.cur.name });
  }
  deal() { for (let k = 0; k < 3; k++) for (const p of this.players) if (this.stock.length) p.hand.push(this.stock.pop()); }
  play(i, take) {
    const p = this.cur, c = p.hand.splice(i, 1)[0];
    let taken = [];
    if (take?.length) {
      taken = take.map(j => this.table[j]);
      this.table = this.table.filter((_, j) => !take.includes(j));
      p.won.push(c, ...taken); this.lastTaker = this.turn;
    } else this.table.push(c);
    const broom = taken.length > 0 && !this.table.length;
    if (broom) p.brooms++;
    this.last = { by: this.turn, c, taken, broom }; this.playId++;
    this.msg = broom ? msg('es.broom', { name: p.name }) : taken.length ? msg('es.took', { name: p.name, n: taken.length + 1 }) : msg('es.left', { name: p.name });
    this.turn = (this.turn + 1) % this.players.length;
    if (this.players.every(q => !q.hand.length)) {
      if (this.stock.length) this.deal();
      else this.score();
    }
  }
  score() {
    if (this.table.length && this.lastTaker != null) this.players[this.lastTaker].won.push(...this.table);
    this.table = [];
    const ps = this.players, most = f => { const v = ps.map(f), m = Math.max(...v); return v.filter(x => x === m).length === 1 ? v.indexOf(m) : -1; };
    const lines = ps.map(p => ({ name: p.name, brooms: p.brooms, cards: p.won.length, oros: p.won.filter(c => c.s === 0).length, sevens: p.won.filter(c => c.r === 7).length, gold7: p.won.some(c => c.r === 7 && c.s === 0), pts: p.brooms }));
    const add = (i, k) => { if (i >= 0) { lines[i].pts++; lines[i][k + 'Pt'] = 1; } };
    add(most(p => p.won.length), 'cards'); add(most(p => p.won.filter(c => c.s === 0).length), 'oros'); add(most(p => p.won.filter(c => c.r === 7).length), 'sevens');
    add(lines.findIndex(l => l.gold7), 'gold7');
    lines.forEach((l, i) => { ps[i].score += l.pts; l.total = ps[i].score; });
    this.tally = lines;
    const top = Math.max(...ps.map(p => p.score));
    if (top >= WIN || this.hand >= HANDS) {
      const w = ps.filter(p => p.score === top);
      this.over = true; this.winner = w.length === 1 ? ps.indexOf(w[0]) : null;
      this.msg = w.length === 1 ? msg('es.win', { name: w[0].name, n: top }) : msg('draw'); return;
    }
    this.msg = msg('es.scored', { n: this.hand }); this.pause = true; this.until = Date.now() + 6000;
  }
  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    const c = this.cur.hand[m.i];
    if (m.a !== 'play' || !c) return { error: 'e.illegal' };
    const take = Array.isArray(m.take) ? [...new Set(m.take.map(Number))].sort((a, b) => a - b) : [];
    if (take.length && !captures(this.table, c).some(o => o.join() === take.join())) return { error: 'e.illegal' };
    this.play(m.i, take);
  }
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(100, this.until - Date.now()) : 1300 + Math.random() * 500; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until - 20) { this.pause = false; this.dealer = (this.dealer + 1) % this.players.length; this.newHand(); } return; }
    const h = this.cur.hand;
    let best = null;
    h.forEach((c, i) => {
      for (const o of captures(this.table, c)) {
        const cards = [c, ...o.map(j => this.table[j])];
        const v = 10 + cards.length + (o.length === this.table.length ? 30 : 0) + cards.filter(x => x.s === 0).length * 1.5 + cards.filter(x => x.r === 7).length * 2 + (cards.some(x => x.r === 7 && x.s === 0) ? 8 : 0);
        if (!best || v > best.v) best = { i, take: o, v };
      }
      // leaving a card: avoid leaving the next player an easy broom (table total <= 15 after it)
      const sum = this.table.reduce((a, x) => a + val(x), 0) + val(c);
      const v = -val(c) * 0.3 - (sum <= 14 && sum >= 5 ? 6 : 0) - (c.r === 7 ? 3 : 0) - (c.s === 0 ? 1 : 0);
      if (!best || v > best.v) best = { i, take: [], v };
    });
    this.play(best.i, best.take);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length, score: p.score, won: p.won.length, brooms: p.brooms })), table: this.table, turn: this.turn, turnId: this.over || this.pause ? null : this.cur.id,
      stock: this.stock.length, last: this.last, playId: this.playId, tally: this.tally, hand: this.hand, hands: HANDS, win: WIN, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const i = this.players.findIndex(p => p.id === pid); if (i < 0) return { spectator: true, msg: this.msg };
    const p = this.players[i], myTurn = !this.over && !this.pause && this.turn === i;
    return { myTurn, turnName: this.cur.name, hand: p.hand, table: this.table, score: p.score, brooms: p.brooms, won: p.won.length,
      options: myTurn ? p.hand.map(c => captures(this.table, c).slice(0, 6)) : [], tally: this.tally, over: this.over, winner: this.winner, msg: this.msg };
  }
}
