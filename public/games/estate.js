// City for Sale: roll two dice and go round a board of 24 squares. Buy the plots you land on; whoever lands on a
// plot you own pays you rent, double if you own both plots of that colour, and much more with houses on them
// (up to three, only on full pairs). Luck squares bring surprises, taxes go into the jackpot and the Park square
// gives it to whoever stops there. Run out of money and you're out. The last one standing, or the richest after
// 20 rounds, wins.
import { msg, pub, rnd } from './common.js';

export const GROUPS = ['#8b5a2b', '#38bdf8', '#e879f9', '#f97316', '#ef4444', '#facc15', '#22c55e', '#2563eb'];
// the board, clockwise from Start: corners at 0, 6, 12, 18; four plots and a luck square on each side
export const BOARD = [];
{
  const corner = ['start', 'rest', 'park', 'tax'];
  let g = 0;
  for (let side = 0; side < 4; side++) {
    BOARD.push({ t: corner[side] });
    for (let k = 0; k < 5; k++) {
      if (k === 2) { BOARD.push({ t: 'luck' }); continue; }
      const grp = g + (k > 2 ? 1 : 0), price = 60 + grp * 25 + (k % 2) * 10;
      BOARD.push({ t: 'plot', g: grp, price, rent: Math.round(price / 9) });
    }
    g += 2;
  }
}
const HOUSE = [1, 3, 6, 10], START = 1500, PASS = 200, TAX = 100, ROUNDS = 20;
const LUCK = [['+', 100], ['+', 50], ['-', 50], ['-', 80], ['start'], ['back', 3], ['all+', 20], ['all-', 20], ['+', 150], ['-', 120]];

export default class Estate {
  static meta = { cat: 'board', tag: 'new', name: 'City for Sale', min: 2, max: 6, botFill: 3, players: '2-6' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, money: START, pos: 0, out: false }));
    this.owner = BOARD.map(() => -1); this.houses = BOARD.map(() => 0);
    this.turn = rnd(this.players.length); this.phase = 'roll'; this.dice = [1, 1]; this.rollId = 0; this.round = 1; this.firstTurn = this.turn;
    this.pot = 0; this.over = false; this.winner = null; this.luck = null;
    this.msg = msg('ct.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  live() { return this.players.filter(p => !p.out); }
  pairOwned(i) { const g = BOARD[i].g, o = this.owner[i]; return o >= 0 && BOARD.every((s, j) => s.g !== g || this.owner[j] === o); }
  rentOf(i) { return BOARD[i].rent * (this.pairOwned(i) ? 2 : 1) * HOUSE[this.houses[i]]; }
  worth(pi) { return this.players[pi].money + BOARD.reduce((a, s, i) => a + (this.owner[i] === pi ? s.price + this.houses[i] * s.price / 2 : 0), 0); }
  buildable(pi) { const p = this.players[pi]; return BOARD.map((s, i) => i).filter(i => this.owner[i] === pi && this.pairOwned(i) && this.houses[i] < 3 && p.money >= BOARD[i].price / 2); }

  pay(p, amount, to = null) {
    p.money -= amount; if (to) to.money += amount;
    if (p.money >= 0) return;
    // sell houses, then plots, at half price, until the debt is covered
    const pi = this.players.indexOf(p);
    for (let i = 0; i < BOARD.length && p.money < 0; i++) while (this.owner[i] === pi && this.houses[i] && p.money < 0) { this.houses[i]--; p.money += BOARD[i].price / 4; }
    for (let i = 0; i < BOARD.length && p.money < 0; i++) if (this.owner[i] === pi) { this.owner[i] = -1; p.money += BOARD[i].price / 2; }
    if (p.money < 0) {
      if (to) to.money += p.money; // the creditor only gets what there was
      p.money = 0; p.out = true; this.msg = msg('ct.broke', { name: p.name });
      if (this.live().length <= 1) this.end();
    }
  }
  end() {
    this.over = true; this.phase = 'over';
    const best = this.players.map((p, i) => i).filter(i => !this.players[i].out).sort((a, b) => this.worth(b) - this.worth(a))[0];
    this.winner = best; this.msg = msg('ct.win', { name: this.players[best].name, n: this.worth(best) });
  }
  roll() {
    const p = this.cur, a = 1 + rnd(6), b = 1 + rnd(6);
    this.dice = [a, b]; this.rollId++; this.luck = null;
    this.moveBy(p, a + b);
  }
  moveBy(p, n) {
    const to = (p.pos + n + BOARD.length) % BOARD.length;
    if (n > 0 && to < p.pos) { p.money += PASS; }
    p.pos = to; this.land(p);
  }
  land(p) {
    const s = BOARD[p.pos], pi = this.players.indexOf(p);
    this.phase = 'done';
    if (s.t === 'plot') {
      const o = this.owner[p.pos];
      if (o < 0) { this.phase = p.money >= s.price ? 'buy' : 'done'; this.msg = msg(this.phase === 'buy' ? 'ct.forSale' : 'ct.cantBuy', { name: p.name, n: s.price }); }
      else if (o !== pi) { const r = this.rentOf(p.pos), q = this.players[o]; this.msg = msg('ct.rent', { name: p.name, to: q.name, n: r }); this.pay(p, r, q); }
      else this.msg = msg('ct.home', { name: p.name });
    } else if (s.t === 'luck') { if (this.drawLuck(p) === 'moved') return; }
    else if (s.t === 'tax') { this.pot += TAX; this.msg = msg('ct.tax', { name: p.name, n: TAX }); this.pay(p, TAX); }
    else if (s.t === 'park') { p.money += this.pot; this.msg = msg('ct.park', { name: p.name, n: this.pot }); this.pot = 0; }
    else if (s.t === 'start') this.msg = msg('ct.start', { name: p.name });
    else this.msg = msg('ct.rest', { name: p.name });
    if (this.over) return;
    if (this.phase === 'done' && (p.out || !this.buildable(pi).length)) this.next();
  }
  drawLuck(p) {
    const [k, v] = LUCK[rnd(LUCK.length)]; this.luck = { k, v, id: this.rollId };
    this.msg = msg('ct.luck_' + k.replace('+', 'p').replace('-', 'm'), { name: p.name, n: v });
    if (k === '+') p.money += v;
    else if (k === '-') { this.pot += v; this.pay(p, v); }
    else if (k === 'start') { p.money += PASS; p.pos = 0; }
    else if (k === 'back') { p.pos = (p.pos - v + BOARD.length) % BOARD.length; this.land(p); return 'moved'; }
    else if (k === 'all+') for (const q of this.live()) if (q !== p) this.pay(q, v, p);
    else if (k === 'all-') for (const q of this.live()) if (q !== p && !p.out) this.pay(p, v, q);
  }
  next() {
    if (this.over) return;
    do { this.turn = (this.turn + 1) % this.players.length; if (this.turn === this.firstTurn) this.round++; } while (this.cur.out);
    if (this.round > ROUNDS) return this.end();
    this.phase = 'roll';
  }
  build(i) {
    const pi = this.turn; if (!this.buildable(pi).includes(i)) return { error: 'e.illegal' };
    this.cur.money -= BOARD[i].price / 2; this.houses[i]++;
    this.msg = msg('ct.house', { name: this.cur.name, n: this.houses[i] });
  }
  action(pid, m) {
    if (this.over) return;
    const p = this.cur; if (p.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll' && this.phase === 'roll') return this.roll();
    if (m.a === 'buy' && this.phase === 'buy') {
      p.money -= BOARD[p.pos].price; this.owner[p.pos] = this.turn; this.msg = msg('ct.bought', { name: p.name, n: BOARD[p.pos].price });
      this.phase = 'done'; if (!this.buildable(this.turn).length) this.next(); return;
    }
    if (m.a === 'skip' && this.phase === 'buy') { this.phase = 'done'; if (!this.buildable(this.turn).length) this.next(); return; }
    if (m.a === 'build' && this.phase === 'done') return this.build(m.i | 0);
    if (m.a === 'end' && this.phase === 'done') return this.next();
    return { error: 'e.illegal' };
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.phase === 'roll' ? 1100 : 1500; }
  botStep() {
    const p = this.cur;
    if (this.phase === 'roll') return this.roll();
    if (this.phase === 'buy') return this.action(p.id, { a: p.money - BOARD[p.pos].price >= 120 ? 'buy' : 'skip' });
    const b = this.buildable(this.turn).filter(i => p.money - BOARD[i].price / 2 >= 250);
    if (b.length) return this.build(b[0]);
    this.next();
  }
  publicState() {
    return { players: this.players.map((p, i) => ({ ...pub(p), money: p.money, pos: p.pos, out: p.out, worth: this.worth(i) })), turnId: this.cur.id, turn: this.turn,
      owner: this.owner, houses: this.houses, dice: this.dice, rollId: this.rollId, phase: this.phase, pot: this.pot, round: Math.min(this.round, ROUNDS), rounds: ROUNDS, luck: this.luck,
      over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const pi = this.players.findIndex(x => x.id === pid); if (pi < 0) return { spectator: true, msg: this.msg };
    const p = this.players[pi], mine = !this.over && this.turn === pi;
    const here = BOARD[p.pos];
    return { myTurn: mine, turnName: this.cur.name, phase: mine ? this.phase : 'wait', money: p.money, pos: p.pos, out: p.out, dice: this.dice, rollId: this.rollId,
      price: here.price || 0, color: here.g != null ? GROUPS[here.g] : null, square: here.t,
      build: mine && this.phase === 'done' ? this.buildable(pi).map(i => ({ i, g: BOARD[i].g, cost: BOARD[i].price / 2, h: this.houses[i] })) : [],
      mine: BOARD.map((s, i) => i).filter(i => this.owner[i] === pi).map(i => ({ g: BOARD[i].g, h: this.houses[i], rent: this.rentOf(i) })), pot: this.pot, round: Math.min(this.round, ROUNDS), rounds: ROUNDS,
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
