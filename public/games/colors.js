// Colour Clash: play a card of the same colour or the same symbol as the top of the pile. Skip jumps the next player,
// Reverse turns the table round, +2 makes the next player draw two and miss their go. The black cards go on
// anything and pick the next colour; the black +4 also makes the next player draw four. Can't play? Draw one; if it
// fits you may play it. First with an empty hand wins.
import { msg, pub, rnd, shuffle } from './common.js';

// card: { c: 0..3 (4 = black), v: 0..9 | 'skip' | 'rev' | 'p2' | 'wild' | 'p4' }
function makeDeck() {
  const d = [];
  for (let c = 0; c < 4; c++) { d.push({ c, v: 0 }); for (let k = 0; k < 2; k++) { for (let v = 1; v <= 9; v++) d.push({ c, v }); d.push({ c, v: 'skip' }, { c, v: 'rev' }, { c, v: 'p2' }); } }
  for (let k = 0; k < 4; k++) d.push({ c: 4, v: 'wild' }, { c: 4, v: 'p4' });
  return shuffle(d);
}

export default class Colors {
  static meta = { cat: 'cards', tag: 'new', name: 'Colour Clash', min: 2, max: 10, botFill: 3, players: '2-10' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [] }));
    this.stock = makeDeck(); if (this.players.length > 6) this.stock.push(...makeDeck());
    for (const p of this.players) p.hand = this.stock.splice(0, 7);
    let top; do { top = this.stock.pop(); if (top.c === 4) this.stock.unshift(top); } while (top.c === 4);
    this.pile = [top]; this.colour = top.c; this.dir = 1; this.turn = rnd(this.players.length); this.drew = false; this.playId = 0;
    this.over = false; this.winner = null; this.msg = msg('cc.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  get top() { return this.pile[this.pile.length - 1]; }
  fits(c) { return c.c === 4 || c.c === this.colour || c.v === this.top.v; }
  draw(p, n = 1) {
    for (let i = 0; i < n; i++) {
      if (!this.stock.length) { const keep = this.pile.pop(); this.stock = shuffle(this.pile.map(c => c.c === 4 || c.was != null ? { c: c.was ?? 4, v: c.v } : c)); this.pile = [keep]; }
      const c = this.stock.pop(); if (c) p.hand.push(c);
    }
  }
  step(k = 1) { const n = this.players.length; this.turn = ((this.turn + this.dir * k) % n + n) % n; this.drew = false; }
  play(i, colour) {
    const p = this.cur, c = p.hand[i];
    if (!c || !this.fits(c)) return false;
    if (this.drew && i !== p.hand.length - 1) return false;
    p.hand.splice(i, 1); this.playId++;
    const card = c.c === 4 ? { c: colour >= 0 && colour < 4 ? colour : rnd(4), v: c.v, was: 4 } : c;
    this.pile.push(card); this.colour = card.c;
    if (!p.hand.length) { this.over = true; this.winner = this.turn; this.msg = msg('cc.win', { name: p.name }); return true; }
    const n = this.players.length;
    let key = p.hand.length === 1 ? 'cc.one' : 'cc.played';
    if (c.v === 'rev') { this.dir = -this.dir; key = 'cc.rev'; if (n === 2) { this.step(2); this.msg = msg(key, { name: p.name }); return true; } }
    if (c.v === 'skip') { key = 'cc.skip'; this.step(2); }
    else if (c.v === 'p2' || c.v === 'p4') { this.step(1); const v = this.cur; this.draw(v, c.v === 'p2' ? 2 : 4); key = c.v; this.msg = msg('cc.' + key, { name: p.name, to: v.name }); this.step(1); return true; }
    else this.step(1);
    this.msg = msg(c.c === 4 ? 'cc.wild' : key, { name: p.name, to: this.cur.name, col: this.colour });
    return true;
  }
  drawOne() { const p = this.cur; this.draw(p); this.drew = true; this.msg = msg('cc.drew', { name: p.name }); if (!this.fits(p.hand[p.hand.length - 1])) this.pass(); }
  pass() { this.msg = msg('cc.pass', { name: this.cur.name }); this.step(1); }
  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'play') { if (!this.play(m.i | 0, m.col | 0)) return { error: 'e.illegal' }; }
    else if (m.a === 'draw' && !this.drew) this.drawOne();
    else if (m.a === 'pass' && this.drew) this.pass();
    else return { error: 'e.illegal' };
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1000; }
  botStep() {
    const h = this.cur.hand, many = c => h.filter(x => x.c === c).length;
    const opts = h.map((c, i) => ({ c, i })).filter(({ c, i }) => this.fits(c) && (!this.drew || i === h.length - 1));
    if (!opts.length) return this.drew ? this.pass() : this.drawOne();
    // action cards first, black cards last
    opts.sort((a, b) => (a.c.c === 4) - (b.c.c === 4) || (typeof b.c.v === 'string') - (typeof a.c.v === 'string') || many(b.c.c) - many(a.c.c));
    this.play(opts[0].i, [0, 1, 2, 3].sort((a, b) => many(b) - many(a))[0]);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length })), turnId: this.cur.id, turn: this.turn, dir: this.dir, pile: this.pile.slice(-6), colour: this.colour,
      stock: this.stock.length, playId: this.playId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.cur.id === pid;
    return { myTurn: mine, turnName: this.cur.name, hand: p.hand, top: this.top, colour: this.colour, drew: mine && this.drew,
      playable: p.hand.map((c, i) => mine && this.fits(c) && (!this.drew || i === p.hand.length - 1)), canDraw: mine && !this.drew, over: this.over, winner: this.winner, msg: this.msg };
  }
}
