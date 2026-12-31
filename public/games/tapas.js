// Tapas Round: everyone gets a hand of tapas cards, keeps one in secret and passes the rest to the left; all reveal
// together, again and again until the hands are empty. Three rounds. Each tapa scores its own way: croquettes grow
// the more you have, omelette pays in threes, patatas bravas in pairs, the most ham wins a bonus, olives, squid and
// octopus are worth 1, 2 and 3 (three times as much on top of a garlic sauce card) and flan is kept to the end: the
// most flan wins 6, the least loses 6.
import { msg, pub, shuffle } from './common.js';

export const TAPAS = {
  cq: { e: '🧆', n: 14 }, to: { e: '🍳', n: 14 }, br: { e: '🍟', n: 14 },
  j1: { e: '🍖', n: 4, ham: 1 }, j2: { e: '🍖', n: 5, ham: 2 }, j3: { e: '🍖', n: 3, ham: 3 },
  p1: { e: '🫒', n: 10, v: 1 }, p2: { e: '🦑', n: 5, v: 2 }, p3: { e: '🐙', n: 5, v: 3 },
  sa: { e: '🧄', n: 6 }, fl: { e: '🍮', n: 10 },
};
const CROQ = [0, 1, 3, 6, 10, 15], ROUNDS = 3, SHOW_MS = 4500;

export function scoreRound(players) {
  const pts = players.map(p => {
    const c = k => p.played.filter(x => x.k === k).length;
    return CROQ[Math.min(c('cq'), 5)] + Math.floor(c('to') / 3) * 10 + Math.floor(c('br') / 2) * 5 + p.played.reduce((a, x) => a + (TAPAS[x.k].v || 0) * (x.x3 ? 3 : 1), 0);
  });
  const ham = players.map(p => p.played.reduce((a, x) => a + (TAPAS[x.k].ham || 0), 0));
  const top = Math.max(...ham);
  if (top > 0) {
    const first = ham.map((h, i) => i).filter(i => ham[i] === top);
    first.forEach(i => pts[i] += Math.floor(6 / first.length));
    if (first.length === 1) { const sec = Math.max(...ham.filter(h => h < top)); if (sec > 0) { const s = ham.map((h, i) => i).filter(i => ham[i] === sec); s.forEach(i => pts[i] += Math.floor(3 / s.length)); } }
  }
  return pts;
}

export default class Tapas {
  static meta = { cat: 'cards', tag: 'new', name: 'Tapas Round', min: 2, max: 8, botFill: 3, players: '2-8' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [], played: [], pick: null, score: 0, flan: 0, last: 0 }));
    this.round = 0; this.over = false; this.winner = null; this.revealId = 0;
    this.deal();
  }
  get size() { return [0, 0, 10, 9, 8, 7][this.players.length] || 6; }
  deal() {
    this.round++; this.phase = 'pick';
    // a fresh shuffled box of tapas every round
    const deck = []; let id = 0;
    for (const [k, t] of Object.entries(TAPAS)) for (let i = 0; i < t.n; i++) deck.push({ id: id++, k });
    this.deck = shuffle(deck);
    for (const p of this.players) { p.hand = this.deck.splice(0, this.size); p.played = []; p.pick = null; }
    this.msg = msg('tp.round', { n: this.round });
    this.botPicks();
  }
  // bots go for what pays off with what they already have
  botPicks() {
    for (const p of this.players) if (p.bot && p.pick == null && p.hand.length) {
      const c = k => p.played.filter(x => x.k === k).length, sauce = p.played.some(x => x.k === 'sa' && !x.used);
      const val = x => ({ cq: 2 + c('cq'), to: c('to') % 3 === 2 ? 10 : 3, br: c('br') % 2 ? 5 : 2.5, j1: 1.5, j2: 2.5, j3: 3.5, p1: sauce ? 3 : 1, p2: sauce ? 6 : 2, p3: sauce ? 9 : 3, sa: p.hand.length > 3 ? 3.5 : 0, fl: this.round === 3 ? 3 : 2 }[x.k]) + Math.random();
      p.pick = p.hand.reduce((bi, x, i) => val(x) > val(p.hand[bi]) ? i : bi, 0);
    }
  }
  pickCard(p, i) {
    if (this.phase !== 'pick' || p.pick != null || !p.hand[i]) return { error: 'e.illegal' };
    p.pick = i;
    if (this.players.every(q => q.pick != null)) this.reveal();
    else this.msg = msg('tp.waiting', { n: this.players.filter(q => q.pick == null).length });
  }
  reveal() {
    this.revealId++;
    for (const p of this.players) {
      const card = p.hand.splice(p.pick, 1)[0]; p.pick = null;
      if (TAPAS[card.k].v) { const s = p.played.find(x => x.k === 'sa' && !x.used); if (s) { s.used = true; card.x3 = true; } }
      if (card.k === 'fl') p.flan++;
      p.played.push(card);
    }
    // pass the hands to the left
    const hands = this.players.map(p => p.hand);
    this.players.forEach((p, i) => p.hand = hands[(i - 1 + hands.length) % hands.length]);
    if (this.players[0].hand.length) { this.msg = msg('tp.reveal'); this.botPicks(); return; }
    const pts = scoreRound(this.players);
    this.players.forEach((p, i) => { p.score += pts[i]; p.last = pts[i]; });
    if (this.round >= ROUNDS) return this.finish();
    this.phase = 'show'; this.until = Date.now() + SHOW_MS;
    this.msg = msg('tp.roundEnd', { n: this.round });
  }
  finish() {
    const f = this.players.map(p => p.flan), hi = Math.max(...f), lo = Math.min(...f);
    if (hi !== lo) {
      const top = this.players.filter(p => p.flan === hi), low = this.players.filter(p => p.flan === lo);
      top.forEach(p => p.score += Math.floor(6 / top.length));
      if (this.players.length > 2) low.forEach(p => p.score -= Math.floor(6 / low.length));
    }
    const best = this.players.reduce((a, p) => p.score > a.score || (p.score === a.score && p.flan > a.flan) ? p : a);
    this.over = true; this.phase = 'over'; this.winner = this.players.indexOf(best);
    this.msg = msg('tp.win', { name: best.name, n: best.score });
  }
  action(pid, m) {
    if (this.over) return;
    const p = this.players.find(q => q.id === pid); if (!p) return;
    if (m.a === 'pick') return this.pickCard(p, m.i | 0);
    if (m.a === 'undo' && this.phase === 'pick' && p.pick != null) { p.pick = null; return; }
  }
  botToAct() { return this.over ? null : this.phase === 'show' || this.players.every(q => q.pick != null) || this.players.some(q => q.bot && q.pick == null && q.hand.length) ? 'clock' : null; }
  botDelay() { return this.phase === 'show' ? Math.max(30, this.until - Date.now()) : 600; }
  botStep() { if (this.phase !== 'show') this.botPicks(); if (this.phase === 'show') this.deal(); else if (this.players.every(q => q.pick != null)) this.reveal(); }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, last: p.last, flan: p.flan, cards: p.hand.length, picked: p.pick != null, played: p.played.map(x => x.k + (x.x3 ? '*' : '')) })),
      round: this.round, rounds: ROUNDS, phase: this.phase, revealId: this.revealId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(q => q.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'pick' && p.pick == null, phase: this.phase, hand: p.hand.map(x => x.k), pick: p.pick, played: p.played.map(x => x.k + (x.x3 ? '*' : '')),
      score: p.score, last: p.last, flan: p.flan, round: this.round, rounds: ROUNDS, over: this.over, winner: this.winner, msg: this.msg };
  }
}
