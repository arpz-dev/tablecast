// Seven and a Half (siete y medio), the Spanish banking game, against the house: 1-7 players, 6 rounds, 100 chips.
// The deck has no 8s, 9s or 10s; A-7 count their value and the face cards half a point. Get as close to 7½ as you
// can without going over. The house draws below 5½. A natural 7½ (two cards) pays double. Most chips wins.
// The rules and turn flow are the blackjack table's (see blackjack.js), with this deck and these values.
import { msg, pub } from './common.js';
import { deck } from './cards.js';

const ROUNDS = 6, START = 100;
export const BETS = [10, 25, 50];
export function value(cards) { return cards.reduce((v, c) => v + (c.r > 10 ? 0.5 : c.r), 0); }
const isBJ = cards => cards.length === 2 && value(cards) === 7.5;
const spanishDeck = () => deck(2).filter(c => c.r <= 7 || c.r > 10);

export default class Seven {
  static meta = { cat: 'cards', tag: 'new', name: 'Seven and a Half', min: 1, max: 7, botFill: 2, players: '1-7' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, chips: START, bet: 0, hand: [], status: null, delta: 0 }));
    this.round = 0; this.over = false; this.winner = null; this.dealId = 0;
    this.newRound();
  }
  get cur() { return this.players[this.turn]; }
  active() { return this.players.filter(p => p.inRound); }

  newRound() {
    this.round++;
    if (this.shoe?.length < 30 || !this.shoe) this.shoe = spanishDeck();
    this.dealer = []; this.phase = 'bet'; this.turn = -1;
    for (const p of this.players) { p.bet = 0; p.hand = []; p.status = null; p.delta = 0; p.inRound = p.chips > 0; }
    if (!this.active().length) return this.finish();
    this.msg = msg('bj.bet', { n: this.round, of: ROUNDS });
  }
  draw() { return this.shoe.pop(); }

  deal() {
    this.phase = 'play'; this.dealId++;
    for (let k = 0; k < 2; k++) { for (const p of this.active()) p.hand.push(this.draw()); this.dealer.push(this.draw()); }
    for (const p of this.active()) if (isBJ(p.hand)) p.status = 'bj';
    this.turn = -1; this.next();
  }
  next() {
    do this.turn++; while (this.turn < this.players.length && (!this.players[this.turn].inRound || this.players[this.turn].status));
    if (this.turn >= this.players.length) { this.phase = 'dealer'; this.msg = msg('bj.dealer'); this.wait = Date.now() + 900; return; }
    this.msg = msg('bj.turn', { name: this.cur.name, n: value(this.cur.hand) });
  }

  hit(p, double = false) {
    if (double) { p.chips -= p.bet; p.bet *= 2; }
    p.hand.push(this.draw());
    const v = value(p.hand);
    if (v > 7.5) { p.status = 'bust'; this.msg = msg('bj.bust', { name: p.name, n: v }); this.next(); if (this.phase === 'play') this.msg = msg('bj.bustNext', { name: p.name, n: v, next: this.cur.name }); return; }
    if (double || v === 7.5) { p.status = 'stand'; this.next(); return; }
    this.msg = msg('bj.hit', { name: p.name, n: v });
  }

  // the dealer plays one card at a time so the big screen can show it
  dealerStep() {
    if (value(this.dealer) < 5.5 && this.active().some(p => p.status !== 'bust')) { this.dealer.push(this.draw()); this.wait = Date.now() + 900; return; }
    const dv = value(this.dealer), dbj = isBJ(this.dealer);
    for (const p of this.active()) {
      const v = value(p.hand);
      let pay = 0;
      if (p.status === 'bust') { p.status = 'lose'; pay = 0; }
      else if (p.status === 'bj') { pay = dbj ? p.bet : p.bet * 3; p.status = dbj ? 'push' : 'bj'; }
      else if (dbj || (dv <= 7.5 && dv > v)) { p.status = 'lose'; }
      else if (dv === v) { p.status = 'push'; pay = p.bet; }
      else { p.status = 'win'; pay = p.bet * 2; }
      p.chips += pay; p.delta = pay - p.bet;
    }
    this.phase = 'result'; this.wait = Date.now() + 3500;
    this.msg = msg(dv > 7.5 ? 'bj.dealerBust' : 'bj.dealerHas', { n: dv });
  }

  finish() {
    this.over = true; this.phase = 'over';
    const best = Math.max(...this.players.map(p => p.chips));
    this.winner = this.players.findIndex(p => p.chips === best);
    this.msg = msg('bj.win', { name: this.players[this.winner].name, n: best });
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.players.find(x => x.id === pid); if (!p) return;
    if (this.phase === 'bet') {
      if (m.a !== 'bet' || !p.inRound || p.bet) return { error: 'e.illegal' };
      p.bet = Math.min(p.chips, BETS.includes(m.n) ? m.n : 10); p.chips -= p.bet;
      if (this.active().every(x => x.bet)) this.deal();
      return;
    }
    if (this.phase !== 'play' || this.cur !== p) return { error: 'e.notTurn' };
    if (m.a === 'hit') this.hit(p);
        else if (m.a === 'stand') { p.status = 'stand'; this.msg = msg('bj.stand', { name: p.name, n: value(p.hand) }); this.next(); }
    else return { error: 'e.illegal' };
  }

  // computer players and the house's clock
  botToAct() {
    if (this.over) return null;
    if (this.phase === 'bet') { const b = this.active().find(p => p.bot && !p.bet); return b ? b.id : null; }
    if (this.phase === 'play') return this.cur.bot ? this.cur.id : null;
    return 'house';
  }
  botDelay() { return this.phase === 'play' ? 1100 : this.phase === 'bet' ? 500 : Math.max(200, this.wait - Date.now()); }
  botStep(id) {
    if (this.phase === 'bet') { const p = this.players.find(x => x.id === id); return this.action(id, { a: 'bet', n: p.chips > 120 ? 50 : p.chips > 40 ? 25 : 10 }); }
    if (this.phase === 'play') {
      const p = this.cur, v = value(p.hand);
      return this.action(p.id, { a: v < 4.5 || (v < 5.5 && Math.random() < 0.6) ? 'hit' : 'stand' });
    }
    if (Date.now() < this.wait) return;
    if (this.phase === 'dealer') return this.dealerStep();
    if (this.phase === 'result') { if (this.round >= ROUNDS) return this.finish(); this.newRound(); }
  }

  publicState() {
    const hide = this.phase === 'play' || this.phase === 'bet';
    return {
      players: this.players.map(p => ({ ...pub(p), chips: p.chips, bet: p.bet, hand: p.hand, value: value(p.hand), status: p.status, delta: p.delta, inRound: p.inRound })),
      dealer: hide && this.dealer.length ? [this.dealer[0], null] : this.dealer, dealerValue: hide ? null : value(this.dealer),
      phase: this.phase, turnId: this.phase === 'play' ? this.cur.id : null, round: this.round, rounds: ROUNDS, dealId: this.dealId, over: this.over, winner: this.winner, msg: this.msg,
    };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const myTurn = this.phase === 'play' && this.cur === p;
    return {
      myTurn: myTurn || (this.phase === 'bet' && p.inRound && !p.bet), phase: this.phase, turnName: this.phase === 'play' ? this.cur.name : '', chips: p.chips, bet: p.bet, hand: p.hand, value: value(p.hand), status: p.status, delta: p.delta, inRound: p.inRound,
      canDouble: false, noDouble: true, dealerUp: this.dealer[0] || null, round: this.round, rounds: ROUNDS, over: this.over, winner: this.winner, msg: this.msg,
    };
  }
}
