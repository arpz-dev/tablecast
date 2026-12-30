// Chinchón, with the Spanish deck: seven cards each. On your turn take the top card of the deck or of the discard
// pile, then discard one. Make groups (3-4 of the same number) and runs (3+ of a suit in a row; the sota follows
// the 7). You may close when the cards left out of your melds add up to 5 or less: everyone then scores what they
// have left out (figures 10). Closing with everything melded is -10; seven in a row of one suit is a chinchón and
// wins at once. When someone passes 100, the lowest score wins.
import { msg, pub } from './common.js';
import { spanishDeck, RANKS } from './spanish.js';
import { shuffle } from './common.js';

export const value = c => c.r > 7 ? 10 : c.r;
const pos = c => RANKS.indexOf(c.r);
const LIMIT = 100, HAND = 7;

// The best way to meld a hand: { melds: [[indices]], loose: [indices], dead: points left out }
export function bestMelds(hand) {
  const n = hand.length, cand = [];
  const byRank = {};
  hand.forEach((c, i) => (byRank[c.r] ||= []).push(i));
  for (const ids of Object.values(byRank)) {
    if (ids.length >= 3) cand.push(ids.slice(0, 3), ...(ids.length === 4 ? [ids, [ids[0], ids[1], ids[3]], [ids[0], ids[2], ids[3]], [ids[1], ids[2], ids[3]]] : []));
  }
  for (let s = 0; s < 4; s++) {
    const ids = hand.map((c, i) => [c, i]).filter(([c]) => c.s === s).sort((a, b) => pos(a[0]) - pos(b[0]));
    for (let a = 0; a < ids.length; a++) for (let b = a + 2; b < ids.length; b++) {
      let ok = true; for (let k = a + 1; k <= b; k++) if (pos(ids[k][0]) !== pos(ids[k - 1][0]) + 1) ok = false;
      if (ok) cand.push(ids.slice(a, b + 1).map(x => x[1]));
    }
  }
  let best = { melds: [], used: 0, dead: hand.reduce((a, c) => a + value(c), 0) };
  const go = (k, used, melds) => {
    const dead = hand.reduce((a, c, i) => a + (used & (1 << i) ? 0 : value(c)), 0);
    if (dead < best.dead) best = { melds: melds.slice(), used, dead };
    for (let j = k; j < cand.length; j++) {
      const m = cand[j], mask = m.reduce((a, i) => a | (1 << i), 0);
      if (mask & used) continue;
      melds.push(m); go(j + 1, used | mask, melds); melds.pop();
    }
  };
  go(0, 0, []);
  return { melds: best.melds, loose: hand.map((_, i) => i).filter(i => !(best.used & (1 << i))), dead: best.dead };
}
// seven cards of one suit in a row
const isChinchon = hand => hand.length === 7 && bestMelds(hand).melds.some(m => m.length === 7 && hand[m[0]].s === hand[m[6]].s && new Set(m.map(i => hand[i].s)).size === 1);

export default class Chinchon {
  static meta = { cat: 'cards', tag: 'new', name: 'Chinchón', min: 2, max: 4, botFill: 2, players: '2-4' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [], score: 0, last: 0 }));
    this.round = 0; this.dealer = -1; this.over = false; this.winner = null;
    this.deal();
  }
  get cur() { return this.players[this.turn]; }
  deal() {
    this.round++; this.dealer = (this.dealer + 1) % this.players.length;
    this.deck = spanishDeck();
    for (const p of this.players) { p.hand = this.deck.splice(0, HAND); p.reveal = null; }
    this.pile = [this.deck.pop()];
    this.turn = (this.dealer + 1) % this.players.length; this.phase = 'draw'; this.closed = null; this.drawId = 0; this.reshuffles = 0;
    this.msg = msg('ch.round', { n: this.round, name: this.cur.name });
  }
  take(from) {
    if (from === 'pile' && this.pile.length) this.cur.hand.push(this.pile.pop());
    else {
      if (!this.deck.length) {
        // the deck has run out twice and still nobody can close: the round is called off and dealt again
        if (++this.reshuffles > 2) return this.voidRound();
        const top = this.pile.pop(); this.deck = shuffle(this.pile); this.pile = [top];
      }
      this.cur.hand.push(this.deck.pop());
    }
    this.phase = 'discard'; this.drawId++; this.lastFrom = from;
  }
  canClose(hand, i) { const h = hand.filter((_, k) => k !== i); return bestMelds(h).dead <= 5; }
  discard(i, close) {
    const p = this.cur, c = p.hand.splice(i, 1)[0];
    this.pile.push(c);
    if (close || isChinchon(p.hand)) return this.close(p);
    this.turn = (this.turn + 1) % this.players.length; this.phase = 'draw';
    this.msg = msg('ch.discard', { name: p.name });
  }
  close(by) {
    if (isChinchon(by.hand)) {
      this.over = true; this.winner = this.players.indexOf(by); this.phase = 'end';
      for (const p of this.players) p.reveal = this.meldView(p.hand);
      this.msg = msg('ch.chinchon', { name: by.name }); return;
    }
    for (const p of this.players) {
      const b = bestMelds(p.hand), add = p === by && b.dead === 0 ? -10 : b.dead;
      p.last = add; p.score += add; p.reveal = this.meldView(p.hand);
    }
    this.closed = by.id; this.phase = 'end'; this.endAt = Date.now() + 7000;
    this.msg = msg('ch.closed', { name: by.name });
    if (this.players.some(p => p.score >= LIMIT)) {
      const low = Math.min(...this.players.map(p => p.score)), w = this.players.filter(p => p.score === low);
      this.over = true; this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
      this.msg = w.length === 1 ? msg('ch.win', { name: w[0].name, n: low }) : msg('draw');
    }
  }
  voidRound() {
    for (const p of this.players) { p.last = 0; p.reveal = this.meldView(p.hand); }
    this.phase = 'end'; this.endAt = Date.now() + 5000; this.msg = msg('ch.void');
  }
  meldView(hand) { const b = bestMelds(hand); return { melds: b.melds.map(m => m.map(i => hand[i])), loose: b.loose.map(i => hand[i]), dead: b.dead }; }
  action(pid, m) {
    if (this.over || this.phase === 'end') return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (this.phase === 'draw' && m.a === 'take') return void this.take(m.from === 'pile' ? 'pile' : 'deck');
    if (this.phase === 'discard' && m.a === 'discard' && m.i >= 0 && m.i < this.cur.hand.length) {
      if (m.close && !this.canClose(this.cur.hand, m.i)) return { error: 'ch.cantClose' };
      return void this.discard(m.i | 0, !!m.close);
    }
    return { error: 'e.illegal' };
  }
  botToAct() { if (this.over) return null; if (this.phase === 'end') return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.phase === 'end' ? Math.max(100, this.endAt - Date.now()) : 1100 + Math.random() * 700; }
  botStep() {
    if (this.phase === 'end') { if (Date.now() >= this.endAt - 50) this.deal(); return; }
    const p = this.cur;
    if (this.phase === 'draw') {
      const top = this.pile[this.pile.length - 1];
      const now = bestMelds(p.hand).dead, withTop = top ? Math.min(...[...p.hand, top].map((_, i, h) => bestMelds(h.filter((__, k) => k !== i)).dead)) : 99;
      return this.take(top && withTop <= now - 3 ? 'pile' : 'deck');
    }
    let bi = 0, bd = 999;
    p.hand.forEach((c, i) => { const d = bestMelds(p.hand.filter((_, k) => k !== i)).dead - value(c) * 0.01; if (d < bd) { bd = d; bi = i; } });
    const close = this.canClose(p.hand, bi) && (bd <= 2 || Math.random() < 0.6);
    this.discard(bi, close);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length, score: p.score, last: p.last, reveal: p.reveal })), turn: this.turn, turnId: this.over || this.phase === 'end' ? null : this.cur.id,
      top: this.pile[this.pile.length - 1] || null, pileN: this.pile.length, deck: this.deck.length, phase: this.phase, round: this.round, limit: LIMIT, drawId: this.drawId, closed: this.closed,
      over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.phase !== 'end' && this.cur.id === pid;
    const b = bestMelds(p.hand);
    return { myTurn: mine, turnName: this.cur.name, phase: this.phase, hand: p.hand, melds: b.melds, dead: b.dead, top: this.pile[this.pile.length - 1] || null, score: p.score, limit: LIMIT,
      closable: mine && this.phase === 'discard' ? p.hand.map((_, i) => this.canClose(p.hand, i)) : null, over: this.over, winner: this.winner, msg: this.msg };
  }
}
