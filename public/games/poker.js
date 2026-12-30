// Texas Hold'em poker with play chips: two private cards each, five shared cards dealt in three steps, four
// rounds of betting. Fold, check, call or raise; the best five-card hand at the showdown takes the pot (side pots
// for all-ins). Blinds double every 6 hands. Last player with chips - or the most chips after 20 hands - wins.
import { msg, pub } from './common.js';
import { deck } from './cards.js';

const START = 1000, HANDS = 20, LEVEL = 6, SHOW = 6500;
const hv = r => (r === 1 ? 14 : r);

// Best 5-card hand out of 5-7 cards, as a comparable array: [category, tie-breakers...]
// categories: 0 high card, 1 pair, 2 two pair, 3 trips, 4 straight, 5 flush, 6 full house, 7 quads, 8 straight flush
export function evaluate(cards) {
  const vals = cards.map(c => hv(c.r)).sort((a, b) => b - a);
  const count = {}; for (const v of vals) count[v] = (count[v] || 0) + 1;
  const bySuit = [0, 1, 2, 3].map(s => cards.filter(c => c.s === s).map(c => hv(c.r)).sort((a, b) => b - a));
  const straight = vs => { const u = [...new Set(vs)]; if (u.includes(14)) u.push(1); for (let i = 0; i + 4 < u.length; i++) if (u[i] - u[i + 4] === 4) return u[i]; return 0; };
  const fl = bySuit.find(x => x.length >= 5);
  if (fl) { const sf = straight(fl); if (sf) return [8, sf]; }
  const groups = Object.entries(count).map(([v, n]) => [+v, n]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const kick = (ex, n) => vals.filter(v => !ex.includes(v)).slice(0, n);
  if (groups[0][1] === 4) return [7, groups[0][0], ...kick([groups[0][0]], 1)];
  if (groups[0][1] === 3 && groups[1]?.[1] >= 2) return [6, groups[0][0], groups[1][0]];
  if (fl) return [5, ...fl.slice(0, 5)];
  const st = straight(vals); if (st) return [4, st];
  if (groups[0][1] === 3) return [3, groups[0][0], ...kick([groups[0][0]], 2)];
  if (groups[0][1] === 2 && groups[1]?.[1] === 2) return [2, groups[0][0], groups[1][0], ...kick([groups[0][0], groups[1][0]], 1)];
  if (groups[0][1] === 2) return [1, groups[0][0], ...kick([groups[0][0]], 3)];
  return [0, ...vals.slice(0, 5)];
}
export const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };

export default class Poker {
  static meta = { cat: 'cards', tag: 'new', name: "Texas Hold'em", min: 2, max: 10, botFill: 4, players: '2-10' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, chips: START, hole: [], bet: 0, total: 0, folded: false, allin: false, acted: false, show: null, last: null }));
    this.hand = 0; this.button = -1; this.over = false; this.winner = null; this.board = []; this.phase = 'bet';
    this.newHand();
  }
  get cur() { return this.players[this.turn]; }
  live() { return this.players.filter(p => p.chips > 0 || p.total > 0); }
  inHand() { return this.players.filter(p => p.inHand && !p.folded); }
  next(i, ok = p => p.inHand && !p.folded && !p.allin) { const n = this.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (ok(this.players[j])) return j; } return -1; }

  newHand() {
    const alive = this.players.filter(p => p.chips > 0);
    if (alive.length <= 1 || this.hand >= HANDS) return this.finish();
    this.hand++;
    this.bb = 20 * Math.pow(2, Math.floor((this.hand - 1) / LEVEL)); this.sb = this.bb / 2;
    this.deck = deck(); this.board = []; this.pots = null; this.result = null;
    for (const p of this.players) Object.assign(p, { hole: [], bet: 0, total: 0, folded: false, allin: false, acted: false, show: null, last: null, inHand: p.chips > 0 });
    this.button = this.next(this.button, p => p.inHand);
    for (let k = 0; k < 2; k++) for (const p of this.players) if (p.inHand) p.hole.push(this.deck.pop());
    const heads = alive.length === 2;
    const sbI = heads ? this.button : this.next(this.button, p => p.inHand), bbI = this.next(sbI, p => p.inHand);
    this.blind(this.players[sbI], this.sb); this.blind(this.players[bbI], this.bb);
    this.current = this.bb; this.minRaise = this.bb; this.street = 0; this.phase = 'bet';
    this.turn = this.next(bbI); if (this.turn < 0) return this.runOut();
    this.msg = msg('pk.hand', { n: this.hand, sb: this.sb, bb: this.bb });
    this.checkStreet();
  }
  blind(p, amt) { const a = Math.min(p.chips, amt); p.chips -= a; p.bet += a; p.total += a; if (!p.chips) p.allin = true; }
  put(p, to) { const a = Math.min(p.chips, to - p.bet); p.chips -= a; p.bet += a; p.total += a; if (!p.chips) p.allin = true; }

  act(p, a, amount) {
    const toCall = this.current - p.bet;
    if (a === 'fold') { p.folded = true; p.last = 'fold'; }
    else if (a === 'check') { if (toCall > 0) return { error: 'pk.mustCall' }; p.last = 'check'; }
    else if (a === 'call') { this.put(p, this.current); p.last = p.allin ? 'allin' : 'call'; }
    else if (a === 'raise' || a === 'allin') {
      const max = p.bet + p.chips;
      let to = a === 'allin' ? max : Math.min(max, Math.round(amount));
      if (to < this.current + this.minRaise && to < max) return { error: 'pk.minRaise' };
      if (to <= this.current) { this.put(p, Math.min(max, this.current)); p.last = p.allin ? 'allin' : 'call'; }
      else {
        if (to - this.current >= this.minRaise) { this.minRaise = to - this.current; for (const q of this.players) if (q !== p) q.acted = false; }
        this.current = to; this.put(p, to); p.last = p.allin ? 'allin' : 'raise';
      }
    } else return { error: 'e.illegal' };
    p.acted = true;
    this.msg = msg('pk.' + p.last, { name: p.name, n: p.bet });
    this.advance();
  }
  advance() {
    const left = this.inHand();
    if (left.length === 1) return this.win1(left[0]);
    const n = this.next(this.turn);
    if (n < 0 || this.players.every(q => !q.inHand || q.folded || q.allin || (q.acted && q.bet === this.current))) return this.endStreet();
    this.turn = n; this.checkStreet();
  }
  // skip ahead when the player to act has nothing to decide
  checkStreet() {
    const waiting = this.players.filter(q => q.inHand && !q.folded && !q.allin);
    if (waiting.length === 0 || (waiting.length === 1 && waiting[0].bet >= this.current)) return this.endStreet();
  }
  endStreet() {
    for (const p of this.players) { p.bet = 0; p.acted = false; }
    this.current = 0; this.minRaise = this.bb;
    if (this.street >= 3) return this.showdown();
    this.street++;
    this.deck.pop(); // burn
    const n = this.street === 1 ? 3 : 1; for (let k = 0; k < n; k++) this.board.push(this.deck.pop());
    this.msg = msg('pk.street' + this.street);
    const waiting = this.players.filter(q => q.inHand && !q.folded && !q.allin);
    if (waiting.length <= 1) return this.endStreet();
    this.turn = this.next(this.button);
  }
  runOut() { while (this.board.length < 5) this.board.push(this.deck.pop()); this.showdown(); }
  win1(p) {
    const pot = this.players.reduce((a, q) => a + q.total, 0);
    p.chips += pot; this.result = [{ name: p.name, amount: pot, hand: null }];
    this.msg = msg('pk.takes', { name: p.name, n: pot }); this.toShow();
  }
  showdown() {
    while (this.board.length < 5) this.board.push(this.deck.pop());
    const live = this.inHand();
    for (const p of live) { p.rank = evaluate([...p.hole, ...this.board]); p.show = p.hole; }
    // side pots: layer by layer of what each player put in
    const levels = [...new Set(this.players.filter(p => p.total > 0).map(p => p.total))].sort((a, b) => a - b);
    let prev = 0; const won = new Map();
    for (const lv of levels) {
      const amount = this.players.reduce((a, p) => a + Math.max(0, Math.min(p.total, lv) - prev), 0);
      const elig = live.filter(p => p.total >= lv);
      if (elig.length) {
        let best = [elig[0]]; for (const p of elig.slice(1)) { const c = cmp(p.rank, best[0].rank); if (c > 0) best = [p]; else if (c === 0) best.push(p); }
        const share = Math.floor(amount / best.length);
        best.forEach((p, k) => won.set(p, (won.get(p) || 0) + share + (k === 0 ? amount - share * best.length : 0)));
      } else { // nobody left who paid this much (they folded): it goes back to whoever put it in
        for (const p of this.players) { const back = Math.max(0, Math.min(p.total, lv) - prev); if (back) won.set(p, (won.get(p) || 0) + back); }
      }
      prev = lv;
    }
    this.result = [...won].filter(([, a]) => a > 0).map(([p, a]) => { p.chips += a; return { name: p.name, amount: a, hand: p.rank ? p.rank[0] : null }; });
    const top = this.result.slice().sort((a, b) => b.amount - a.amount)[0];
    this.msg = top.hand != null ? msg('pk.wins', { name: top.name, n: top.amount, h: { t: 'pk.h' + top.hand } }) : msg('pk.takes', { name: top.name, n: top.amount });
    this.toShow();
  }
  toShow() { this.phase = 'show'; this.showAt = Date.now() + SHOW; this.handId = this.hand; }
  finish() {
    this.over = true; this.phase = 'over';
    const best = Math.max(...this.players.map(p => p.chips)), w = this.players.filter(p => p.chips === best);
    this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
    this.msg = w.length === 1 ? msg('pk.champ', { name: w[0].name, n: best }) : msg('draw');
  }

  action(pid, m) {
    if (this.over) return;
    if (this.phase !== 'bet') return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    return this.act(this.cur, m.a, m.to);
  }
  botToAct() { if (this.over) return null; if (this.phase === 'show') return 'clock'; return this.cur?.bot ? this.cur.id : null; }
  botDelay() { return this.phase === 'show' ? Math.max(100, this.showAt - Date.now()) : 900 + Math.random() * 1300; }
  // a rough hand strength from 0 to 1, then bet, call or fold against the price, with the odd bluff
  strength(p) {
    if (!this.board.length) {
      const [a, b] = p.hole.map(c => hv(c.r)).sort((x, y) => y - x);
      let s = (a + b) / 28 * 0.55;
      if (a === b) s += 0.3 + a / 50; if (p.hole[0].s === p.hole[1].s) s += 0.06; if (a - b === 1) s += 0.04;
      return Math.min(1, s);
    }
    const r = evaluate([...p.hole, ...this.board]), boardR = evaluate(this.board);
    let s = [0.15, 0.42, 0.62, 0.74, 0.82, 0.86, 0.93, 0.98, 1][r[0]];
    if (r[0] === boardR[0] && cmp(r, boardR) <= 0) s *= 0.6; // the hand is all on the table
    if (r[0] === 1) s += (r[1] - 8) / 60;
    return Math.max(0, Math.min(1, s));
  }
  botStep() {
    if (this.phase === 'show') { if (Date.now() >= this.showAt - 50) this.newHand(); return; }
    const p = this.cur, s = this.strength(p) + (Math.random() - 0.5) * 0.15, toCall = this.current - p.bet;
    const pot = this.players.reduce((a, q) => a + q.total, 0), price = toCall / Math.max(1, pot + toCall);
    if (s > 0.8 && Math.random() < 0.7) return this.act(p, 'raise', this.current + Math.max(this.minRaise, Math.round(pot * (0.5 + Math.random() * 0.5))));
    if (s > 0.55 && toCall === 0 && Math.random() < 0.4) return this.act(p, 'raise', this.current + Math.max(this.minRaise, Math.round(pot * 0.5)));
    if (toCall === 0) return this.act(p, Math.random() < 0.06 ? 'raise' : 'check', this.current + this.minRaise);
    if (s > price + 0.25 || (s > 0.35 && toCall <= this.bb)) return this.act(p, 'call');
    return this.act(p, 'fold');
  }
  publicState() {
    const pot = this.players.reduce((a, q) => a + q.total, 0);
    return { players: this.players.map(p => ({ ...pub(p), chips: p.chips, bet: p.bet, folded: p.folded, allin: p.allin, out: !p.inHand, cards: p.inHand ? 2 : 0, last: p.last, show: this.phase === 'show' && p.show ? p.show : null })),
      board: this.board, pot, current: this.current, button: this.button, turn: this.turn, turnId: this.phase === 'bet' && !this.over ? this.cur.id : null, hand: this.hand, hands: HANDS, blinds: [this.sb, this.bb],
      phase: this.phase, result: this.result, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.phase === 'bet' && this.cur.id === pid;
    const pot = this.players.reduce((a, q) => a + q.total, 0);
    return { myTurn: mine, turnName: this.cur?.name, hole: p.hole, board: this.board, chips: p.chips, bet: p.bet, toCall: Math.min(p.chips, this.current - p.bet), current: this.current, minTo: this.current + this.minRaise, maxTo: p.bet + p.chips,
      pot, folded: p.folded, out: !p.inHand, hand: this.board.length + p.hole.length >= 5 ? evaluate([...p.hole, ...this.board])[0] : null, phase: this.phase, over: this.over, winner: this.winner, msg: this.msg };
  }
}
