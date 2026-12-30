// Market: a pick-and-pass card game with fruit. Everyone holds a hand, keeps one card at the same time and
// passes the rest to the left, until the hands run out. Then the fruit on your stall scores. Three rounds.
//   🍎 Apple 2 each · 🧺 Basket +1 for each of your apples · 🍇 Grapes 9 per bunch of three
//   🍉 Watermelon: most watermelons +8 (shared on a tie) · 🍌 Banana 1 per different fruit on your stall
//   🐛 Worm −3 · 🐦 Bird eats up to two of your worms, +1 for each one eaten
import { msg, pub, shuffle } from './common.js';

export const KINDS = { apple: '🍎', basket: '🧺', grape: '🍇', melon: '🍉', banana: '🍌', worm: '🐛', bird: '🐦' };
const COUNTS = { apple: 14, basket: 6, grape: 14, melon: 10, banana: 10, worm: 8, bird: 6 };
const FRUIT = ['apple', 'grape', 'melon', 'banana'];
const ROUNDS = 3, THINK = 25000;

export function stallScore(stall, all) {
  const n = k => stall.filter(c => c === k).length;
  let s = n('apple') * 2 + n('basket') * n('apple') + Math.floor(n('grape') / 3) * 9;
  const kinds = FRUIT.filter(k => n(k)).length; s += n('banana') * kinds;
  const eaten = Math.min(n('worm'), n('bird') * 2); s += eaten - (n('worm') - eaten) * 3;
  const melons = all.map(st => st.filter(c => c === 'melon').length), top = Math.max(...melons);
  if (top && n('melon') === top) s += Math.floor(8 / melons.filter(x => x === top).length);
  return s;
}

export default class Market {
  static meta = { cat: 'cards', tag: 'upTo10', name: 'Market', min: 2, max: 8, botFill: 3, players: '2-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, last: 0, stall: [], hand: [], pick: null }));
    this.round = 0; this.pickId = 0;
    this.over = false; this.winner = null;
    this.newRound();
  }
  get size() { const n = this.players.length; return n <= 3 ? 10 : n <= 5 ? 8 : 7; }
  newRound() {
    this.round++; this.turnNo = 0; this.phase = 'pick';
    const deck = shuffle(Object.entries(COUNTS).flatMap(([k, n]) => Array(n).fill(k)));
    for (const p of this.players) { p.stall = []; p.hand = deck.splice(0, this.size); p.pick = null; }
    this.deadline = Date.now() + THINK;
    this.msg = msg('mk.round', { n: this.round, of: ROUNDS });
  }
  reveal() {
    for (const p of this.players) {
      if (p.pick == null) p.pick = 0;
      p.stall.push(p.hand.splice(p.pick, 1)[0]); p.pick = null;
    }
    this.pickId++; this.turnNo++;
    // pass the hands to the left
    const hands = this.players.map(p => p.hand);
    this.players.forEach((p, i) => { p.hand = hands[(i + 1) % hands.length]; });
    if (!this.players[0].hand.length) return this.scoreRound();
    this.deadline = Date.now() + THINK;
    this.msg = msg('mk.passed', { n: this.players[0].hand.length });
  }
  scoreRound() {
    const all = this.players.map(p => p.stall);
    for (const p of this.players) { p.last = stallScore(p.stall, all); p.score += p.last; }
    this.phase = 'score'; this.until = Date.now() + 6000;
    if (this.round >= ROUNDS) {
      const best = Math.max(...this.players.map(p => p.score)), top = this.players.filter(p => p.score === best);
      this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
      this.msg = top.length === 1 ? msg('mk.win', { name: top[0].name, n: best }) : msg('draw');
      return;
    }
    const lead = this.players.slice().sort((a, b) => b.last - a.last)[0];
    this.msg = msg('mk.scored', { name: lead.name, n: lead.last });
  }
  clock() {
    if (this.over) return false;
    if (this.phase === 'pick' && (Date.now() >= this.deadline || this.players.every(p => p.pick != null))) { this.reveal(); return true; }
    if (this.phase === 'score' && Date.now() >= this.until) { this.newRound(); return true; }
    return false;
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.players.find(x => x.id === pid); if (!p) return;
    if (this.phase !== 'pick') return { error: 'e.wait' };
    if (m.a !== 'pick' || !(m.i >= 0 && m.i < p.hand.length)) return { error: 'e.illegal' };
    p.pick = m.i;
    if (this.players.every(x => x.pick != null)) this.reveal();
  }

  // bots take the card that adds the most to their stall right now, with an eye on sets they have started
  value(p, card) {
    const all = this.players.map(x => x === p ? [...x.stall, card] : x.stall);
    let v = stallScore([...p.stall, card], all) - stallScore(p.stall, this.players.map(x => x.stall));
    const n = k => p.stall.filter(c => c === k).length, left = p.hand.length;
    if (card === 'grape' && left > 2) v += n('grape') % 3 === 1 ? 4 : n('grape') % 3 === 0 ? 2 : 0;
    if (card === 'bird' && n('worm')) v += 2;
    if (card === 'basket' && left > 3) v += 1.5;
    return v + Math.random();
  }
  botToAct() {
    if (this.over) return null;
    if (this.phase === 'pick') { const b = this.players.find(p => p.bot && p.pick == null); if (b) return b.id; }
    return 'clock';
  }
  botDelay() {
    if (this.phase === 'pick') return this.players.some(p => p.bot && p.pick == null) ? 700 + Math.random() * 1400 : Math.max(100, this.deadline - Date.now() + 30);
    return Math.max(100, this.until - Date.now() + 30);
  }
  botStep(who) {
    if (this.clock()) return;
    const b = this.players.find(p => p.id === who && p.bot && p.pick == null);
    if (!b || this.phase !== 'pick') return;
    let best = 0, bv = -Infinity;
    b.hand.forEach((c, i) => { const v = this.value(b, c); if (v > bv) { bv = v; best = i; } });
    b.pick = best;
    if (this.players.every(x => x.pick != null)) this.reveal();
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, last: p.last, stall: p.stall, picked: p.pick != null, hand: p.hand.length })), round: this.round, rounds: ROUNDS, phase: this.phase, pickId: this.pickId,
      left: this.phase === 'pick' ? Math.max(0, this.deadline - Date.now()) : 0, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'pick' && p.pick == null, turnName: '', hand: p.hand, pick: p.pick, stall: p.stall, score: p.score, last: p.last, round: this.round, rounds: ROUNDS, phase: this.phase,
      left: this.phase === 'pick' ? Math.max(0, this.deadline - Date.now()) : 0, over: this.over, winner: this.winner, msg: this.msg };
  }
}
