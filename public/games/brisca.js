// Brisca, with the Spanish deck: three cards each and a trump suit shown under the deck. Play any card; the trick
// goes to the highest trump, or else the highest card of the suit led (order: 1, 3, rey, caballo, sota, 7...2).
// After each trick everyone draws. Aces 11, threes 10, reyes 4, caballos 3, sotas 2: over 60 of the 120 wins.
// Four players play in pairs (opposite seats).
import { msg, pub } from './common.js';
import { spanishDeck } from './spanish.js';

export const ORDER = [1, 3, 12, 11, 10, 7, 6, 5, 4, 2];
export const POINTS = { 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 };
const pts = c => POINTS[c.r] || 0, strength = c => 10 - ORDER.indexOf(c.r);

export default class Brisca {
  static meta = { cat: 'cards', tag: 'new', name: 'Brisca', min: 2, max: 4, botFill: 2, players: '2-4' };
  constructor(seats) {
    this.players = seats.map((s, i) => ({ ...s, hand: [], won: [], team: seats.length === 4 ? i % 2 : i }));
    let deck = spanishDeck();
    if (this.players.length === 3) deck = deck.filter(c => !(c.r === 2 && c.s === 0));
    this.trumpCard = deck.shift(); this.trump = this.trumpCard.s; this.stock = deck; // the trump card is drawn last
    for (let k = 0; k < 3; k++) for (const p of this.players) p.hand.push(this.draw());
    this.turn = 0; this.lead = 0; this.trick = []; this.lastTrick = null; this.trickId = 0;
    this.over = false; this.winner = null; this.msg = msg('br.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  draw() { return this.stock.length ? this.stock.pop() : this.trumpCard ? (() => { const c = this.trumpCard; this.trumpCard = null; return c; })() : null; }
  beats(a, b) { // does a beat b (b played earlier)?
    if (a.s === b.s) return strength(a) > strength(b);
    return a.s === this.trump;
  }
  play(i) {
    const p = this.cur, c = p.hand.splice(i, 1)[0];
    this.trick.push({ c, by: this.turn });
    if (this.trick.length < this.players.length) { this.turn = (this.turn + 1) % this.players.length; this.msg = msg('br.played', { name: p.name }); return; }
    let best = this.trick[0];
    for (const t of this.trick.slice(1)) if (this.beats(t.c, best.c)) best = t;
    const w = this.players[best.by], got = this.trick.reduce((a, t) => a + pts(t.c), 0);
    w.won.push(...this.trick.map(t => t.c));
    this.lastTrick = { cards: this.trick, by: best.by, pts: got }; this.trickId++; this.trick = [];
    this.msg = msg(got ? 'br.takes' : 'br.takes0', { name: w.name, n: got });
    // the winner draws first, then the others in turn
    for (let k = 0; k < this.players.length; k++) { const q = this.players[(best.by + k) % this.players.length], c2 = this.draw(); if (c2) q.hand.push(c2); }
    this.turn = this.lead = best.by;
    if (this.players.every(q => !q.hand.length)) this.end();
  }
  teamPts(t) { return this.players.filter(p => p.team === t).reduce((a, p) => a + p.won.reduce((x, c) => x + pts(c), 0), 0); }
  end() {
    this.over = true;
    const teams = [...new Set(this.players.map(p => p.team))].map(t => ({ t, n: this.teamPts(t) })).sort((a, b) => b.n - a.n);
    if (teams[0].n === teams[1].n) { this.winner = null; this.msg = msg('draw'); return; }
    const w = this.players.find(p => p.team === teams[0].t);
    this.winner = this.players.indexOf(w);
    this.msg = this.players.length === 4 ? msg('br.winTeam', { a: this.players[teams[0].t].name, b: this.players[teams[0].t + 2].name, n: teams[0].n }) : msg('br.win', { name: w.name, n: teams[0].n });
  }
  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'play' || !(m.i >= 0 && m.i < this.cur.hand.length)) return { error: 'e.illegal' };
    this.play(m.i | 0);
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.trick.length === 0 && this.lastTrick ? 1700 : 1000 + Math.random() * 600; }
  botStep() {
    const p = this.cur, h = p.hand;
    const cheap = idx => idx.sort((a, b) => (pts(h[a]) + (h[a].s === this.trump ? 6 : 0)) - (pts(h[b]) + (h[b].s === this.trump ? 6 : 0)) || strength(h[a]) - strength(h[b]))[0];
    const all = h.map((_, i) => i);
    if (!this.trick.length) return this.play(cheap(all));
    let best = this.trick[0]; for (const t of this.trick.slice(1)) if (this.beats(t.c, best.c)) best = t;
    const partnerWins = this.players.length === 4 && this.players[best.by].team === p.team;
    const onTable = this.trick.reduce((a, t) => a + pts(t.c), 0);
    if (partnerWins) { const rich = all.filter(i => h[i].s !== this.trump).sort((a, b) => pts(h[b]) - pts(h[a])); return this.play(rich.length && Math.random() < 0.7 ? rich[0] : cheap(all)); }
    const winners = all.filter(i => this.beats(h[i], best.c));
    if (winners.length && (onTable >= 2 || Math.random() < 0.3)) { const w = winners.sort((a, b) => (h[a].s === this.trump) - (h[b].s === this.trump) || strength(h[a]) - strength(h[b])); return this.play(w[0]); }
    this.play(cheap(all));
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length, pts: p.won.reduce((a, c) => a + pts(c), 0), team: p.team })), turn: this.turn, turnId: this.over ? null : this.cur.id,
      trick: this.trick, lastTrick: this.lastTrick, trickId: this.trickId, trump: this.trump, trumpCard: this.trumpCard, stock: this.stock.length + (this.trumpCard ? 1 : 0), teams: this.players.length === 4,
      over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, hand: p.hand, trump: this.trump, trumpCard: this.trumpCard, trick: this.trick.map(t => t.c), pts: this.teamPts(p.team), stock: this.stock.length + (this.trumpCard ? 1 : 0), over: this.over, winner: this.winner, msg: this.msg };
  }
}
