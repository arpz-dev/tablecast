// Crazy Eights: play a card matching the top of the pile by suit or by rank. Eights are wild and let you pick the
// next suit. Can't play? Draw one card; if it fits you may play it, otherwise pass. First to empty their hand wins.
import { msg, pub, rnd } from './common.js';
import { deck } from './cards.js';

export default class Eights {
  static meta = { cat: 'cards', tag: 'upTo10', name: 'Crazy Eights', min: 2, max: 8, botFill: 3, players: '2-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [] }));
    this.stock = deck(this.players.length > 5 ? 2 : 1);
    const n = this.players.length <= 2 ? 7 : 5;
    for (const p of this.players) p.hand = this.stock.splice(0, n);
    let top; do { top = this.stock.pop(); if (top.r === 8) this.stock.unshift(top); } while (top.r === 8);
    this.pile = [top]; this.suit = top.s;
    this.turn = rnd(this.players.length); this.drew = false; this.playId = 0;
    this.over = false; this.winner = null;
    this.msg = msg('e8.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  get top() { return this.pile[this.pile.length - 1]; }
  fits(c) { return c.r === 8 || c.s === this.suit || c.r === this.top.r; }
  draw() {
    if (!this.stock.length) { const keep = this.pile.pop(); this.stock = this.pile.sort(() => Math.random() - 0.5); this.pile = [keep]; }
    return this.stock.pop();
  }
  next() { this.turn = (this.turn + 1) % this.players.length; this.drew = false; }

  play(i, suit) {
    const p = this.cur, c = p.hand[i];
    if (!c || !this.fits(c)) return false;
    if (this.drew && i !== p.hand.length - 1) return false; // after drawing only the drawn card may be played
    p.hand.splice(i, 1); this.pile.push(c); this.playId++;
    this.suit = c.r === 8 ? (suit >= 0 && suit < 4 ? suit : c.s) : c.s;
    if (!p.hand.length) { this.over = true; this.winner = this.turn; this.msg = msg('e8.win', { name: p.name }); return true; }
    this.msg = msg(c.r === 8 ? 'e8.eight' : p.hand.length === 1 ? 'e8.last' : 'e8.played', { name: p.name, s: this.suit });
    this.next();
    return true;
  }
  drawOne() {
    const c = this.draw();
    if (!c) { this.pass(); return; }
    this.cur.hand.push(c); this.drew = true;
    this.msg = msg('e8.drew', { name: this.cur.name });
    if (!this.fits(c)) this.pass();
  }
  pass() { this.msg = msg('e8.pass', { name: this.cur.name }); this.next(); }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'play') { if (!this.play(m.i, m.suit)) return { error: 'e.illegal' }; }
    else if (m.a === 'draw' && !this.drew) { if (this.cur.hand.some(c => this.fits(c))) return { error: 'e8.canPlay' }; this.drawOne(); }
    else if (m.a === 'pass' && this.drew) this.pass();
    else return { error: 'e.illegal' };
  }

  // bots keep their eights for last and follow with the suit they hold most of
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1000; }
  botStep() {
    const h = this.cur.hand;
    const many = s => h.filter(c => c.s === s && c.r !== 8).length;
    let opts = h.map((c, i) => ({ c, i })).filter(({ c, i }) => this.fits(c) && (!this.drew || i === h.length - 1));
    if (!opts.length) return this.drew ? this.pass() : this.drawOne();
    opts.sort((a, b) => (a.c.r === 8) - (b.c.r === 8) || many(b.c.s) - many(a.c.s));
    const best = [0, 1, 2, 3].sort((a, b) => many(b) - many(a))[0];
    this.play(opts[0].i, best);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length })), turnId: this.cur.id, turn: this.turn, pile: this.pile.slice(-6), suit: this.suit, stock: this.stock.length, playId: this.playId,
      over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.cur.id === pid;
    return { myTurn: mine, turnName: this.cur.name, hand: p.hand, top: this.top, suit: this.suit, drew: mine && this.drew,
      playable: p.hand.map((c, i) => mine && this.fits(c) && (!this.drew || i === p.hand.length - 1)), canDraw: mine && !this.drew && !p.hand.some(c => this.fits(c)),
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
