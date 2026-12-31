// Scrap Bots: build a robot with four working parts of different colours (head, body, arms, wheels; the rainbow part
// stands in for any). Three cards in hand; each turn play one or throw away up to three, then draw back to three.
// Breakdowns break a part of their colour (break it twice and it falls off), repairs fix one, or protect it (two
// repairs and it can never break again). Specials: swap a part with someone, steal one, switch hands, or a power cut
// that makes everyone else throw their hand away. First with four working parts wins.
import { msg, pub, rnd, shuffle } from './common.js';

export const WILD = 4;
// card: { id, t: 'part' | 'bug' | 'fix' | 'swap' | 'steal' | 'trade' | 'cut', c: 0..4 }
function makeDeck() {
  const d = []; let id = 0; const add = (t, c, n) => { for (let i = 0; i < n; i++) d.push({ id: id++, t, c }); };
  for (let c = 0; c < 4; c++) { add('part', c, 5); add('bug', c, 4); add('fix', c, 4); }
  add('part', WILD, 1); add('bug', WILD, 1); add('fix', WILD, 4);
  add('swap', -1, 3); add('steal', -1, 3); add('trade', -1, 1); add('cut', -1, 1);
  return shuffle(d);
}
const match = (a, b) => a === WILD || b === WILD || a === b;

export default class Robots {
  static meta = { cat: 'cards', tag: 'new', name: 'Scrap Bots', min: 2, max: 6, botFill: 3, players: '2-6' };
  constructor(seats) {
    this.deck = makeDeck(); this.trash = [];
    this.players = seats.map(s => ({ ...s, hand: [], body: [] }));
    for (const p of this.players) p.hand = this.deck.splice(0, 3);
    this.turn = rnd(this.players.length); this.over = false; this.winner = null; this.playId = 0; this.fx = null;
    this.msg = msg('rb.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  draw() { if (!this.deck.length) { this.deck = shuffle(this.trash); this.trash = []; } return this.deck.pop(); }
  refill(p) { while (p.hand.length < 3) { const c = this.draw(); if (!c) break; p.hand.push(c); } }
  slot(p, c) { return p.body.find(s => s.c === c); }
  working(p) { return p.body.filter(s => !s.broken).length; }
  // a robot with four working parts of four different colours wins
  won(p) { return p.body.length >= 4 && p.body.every(s => !s.broken); }
  discardPart(p, s) { p.body = p.body.filter(x => x !== s); this.trash.push(s.card, ...s.extra); }

  // check (and with do = true, apply) a card; returns an error key or null
  use(p, card, m, apply) {
    const target = this.players.find(q => q.id === m.pid) || p, ts = target.body.find(s => s.c === m.slot);
    if (card.t === 'part') {
      if (this.slot(p, card.c)) return 'rb.have';
      if (apply) p.body.push({ c: card.c, card, broken: 0, fix: 0, extra: [] });
      return null;
    }
    if (card.t === 'bug') {
      if (target === p || !ts) return 'rb.pickRival';
      if (!match(card.c, ts.c)) return 'rb.colour';
      if (ts.fix >= 2) return 'rb.immune';
      if (apply) {
        if (ts.fix === 1) { ts.fix = 0; this.trash.push(card, ts.extra.pop()); }
        else if (ts.broken) { ts.extra.push(card); this.discardPart(target, ts); this.fx = { k: 'lost', p: this.players.indexOf(target), c: ts.c }; }
        else { ts.broken = 1; ts.extra.push(card); this.fx = { k: 'bug', p: this.players.indexOf(target), c: ts.c }; }
      }
      return null;
    }
    if (card.t === 'fix') {
      if (target !== p || !ts) return 'rb.pickMine';
      if (!match(card.c, ts.c)) return 'rb.colour';
      if (!ts.broken && ts.fix >= 2) return 'rb.immune';
      if (apply) {
        if (ts.broken) { ts.broken = 0; this.trash.push(card, ts.extra.pop()); }
        else { ts.fix++; ts.extra.push(card); }
        this.fx = { k: 'fix', p: this.players.indexOf(p), c: ts.c };
      }
      return null;
    }
    if (card.t === 'steal') {
      if (target === p || !ts) return 'rb.pickRival';
      if (ts.fix >= 2) return 'rb.immune';
      if (this.slot(p, ts.c)) return 'rb.have';
      if (apply) { target.body = target.body.filter(x => x !== ts); p.body.push(ts); this.trash.push(card); }
      return null;
    }
    if (card.t === 'swap') {
      const mine = p.body.find(s => s.c === m.mine);
      if (target === p || !ts || !mine) return 'rb.pickBoth';
      if (ts.fix >= 2 || mine.fix >= 2) return 'rb.immune';
      if ((ts.c !== mine.c) && (this.slot(p, ts.c) || this.slot(target, mine.c))) return 'rb.have';
      if (apply) { p.body[p.body.indexOf(mine)] = ts; target.body[target.body.indexOf(ts)] = mine; this.trash.push(card); }
      return null;
    }
    if (card.t === 'trade') {
      if (target === p) return 'rb.pickRival';
      if (apply) { const h = p.hand; p.hand = target.hand; target.hand = h; this.trash.push(card); }
      return null;
    }
    if (card.t === 'cut') {
      if (apply) { for (const q of this.players) if (q !== p) { this.trash.push(...q.hand); q.hand = []; this.refill(q); } this.trash.push(card); }
      return null;
    }
    return 'e.illegal';
  }
  play(p, i, m) {
    const card = p.hand[i]; if (!card) return { error: 'e.illegal' };
    const err = this.use(p, card, m, false); if (err) return { error: err };
    p.hand.splice(i, 1); this.fx = null;
    this.use(p, card, m, true); this.playId++;
    const target = this.players.find(q => q.id === m.pid);
    this.msg = msg('rb.' + card.t, { name: p.name, to: target?.name || '' });
    this.endTurn(p);
  }
  throwAway(p, idx) {
    const ids = [...new Set(idx.map(Number))].filter(i => p.hand[i]); if (!ids.length) return { error: 'e.illegal' };
    ids.sort((a, b) => b - a).forEach(i => this.trash.push(...p.hand.splice(i, 1)));
    this.playId++; this.fx = null; this.msg = msg('rb.discard', { name: p.name, n: ids.length });
    this.endTurn(p);
  }
  endTurn(p) {
    for (const q of [p, ...this.players.filter(x => x !== p)]) if (this.won(q)) { this.over = true; this.winner = this.players.indexOf(q); this.msg = msg('rb.win', { name: q.name }); return; }
    this.refill(p);
    this.turn = (this.turn + 1) % this.players.length;
  }
  action(pid, m) {
    if (this.over) return;
    const p = this.cur; if (p.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'play') return this.play(p, m.i | 0, m);
    if (m.a === 'discard') return this.throwAway(p, Array.isArray(m.idx) ? m.idx : []);
    return { error: 'e.illegal' };
  }

  // bots: finish their own robot first, then pick on whoever is closest to winning
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1400; }
  botStep() {
    const p = this.cur, rivals = this.players.filter(q => q !== p).sort((a, b) => this.working(b) - this.working(a));
    const tries = [];
    p.hand.forEach((card, i) => {
      if (card.t === 'part') tries.push([10, i, {}]);
      if (card.t === 'fix') for (const s of p.body) tries.push([s.broken ? 9 : 3 - s.fix, i, { pid: p.id, slot: s.c }]);
      if (card.t === 'bug' || card.t === 'steal') rivals.forEach((q, r) => q.body.forEach(s => tries.push([(card.t === 'steal' ? 8 : 6) - r + this.working(q), i, { pid: q.id, slot: s.c }])));
      if (card.t === 'swap') for (const mine of p.body.filter(s => s.broken)) for (const q of rivals) for (const s of q.body.filter(s => !s.broken)) tries.push([7, i, { pid: q.id, slot: s.c, mine: mine.c }]);
      if (card.t === 'cut') tries.push([2, i, {}]);
      if (card.t === 'trade' && rivals[0]) tries.push([1, i, { pid: rivals[0].id }]);
    });
    tries.sort((a, b) => b[0] - a[0]);
    for (const [, i, m] of tries) if (!this.use(p, p.hand[i], m, false)) return this.play(p, i, m);
    this.throwAway(p, [rnd(p.hand.length)]);
  }

  bodies() { return this.players.map(p => ({ id: p.id, name: p.name, color: p.color, body: p.body.map(s => ({ c: s.c, broken: s.broken, fix: s.fix })) })); }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), body: p.body.map(s => ({ c: s.c, broken: s.broken, fix: s.fix })), cards: p.hand.length })), turnId: this.cur.id, turn: this.turn,
      playId: this.playId, fx: this.fx, deck: this.deck.length, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(q => q.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, me: pid, hand: p.hand.map(c => ({ t: c.t, c: c.c })), bodies: this.bodies(), over: this.over, winner: this.winner, msg: this.msg };
  }
}
