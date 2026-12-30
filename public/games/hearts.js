// Hearts, four players (bots fill the empty chairs). 13 tricks a hand: follow suit if you can; the highest card of
// the suit led takes the trick. Every heart taken is a point against you and the queen of spades 13. Hearts may
// not be led until one has been played. Take every point card in a hand ("shoot the moon") and the others get 26
// instead. The 2♣ leads the first trick. When someone reaches 50, the lowest score wins.
import { msg, pub } from './common.js';
import { deck } from './cards.js';

const END = 50, H = 1, S = 0, C = 3;
const pts = c => c.s === H ? 1 : c.s === S && c.r === 12 ? 13 : 0;
const rank = c => c.r === 1 ? 14 : c.r; // aces high
const sortHand = h => h.sort((a, b) => a.s - b.s || rank(a) - rank(b));

export default class Hearts {
  static meta = { cat: 'cards', tag: 'new', name: 'Hearts', min: 4, max: 4, botFill: 4, players: '4' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, taken: 0, hand: [] }));
    this.handNo = 0; this.trickId = 0;
    this.over = false; this.winner = null;
    this.deal();
  }
  get cur() { return this.players[this.turn]; }
  deal() {
    this.handNo++;
    const d = deck(1);
    this.players.forEach((p, i) => { p.hand = sortHand(d.slice(i * 13, i * 13 + 13)); p.taken = 0; p.tricks = 0; });
    this.turn = this.players.findIndex(p => p.hand.some(c => c.s === C && c.r === 2));
    this.trick = []; this.broken = false; this.first = true; this.lastTrick = null; this.pause = false;
    this.msg = msg('ht.deal', { name: this.cur.name, n: this.handNo });
  }
  lead() { return this.trick[0]?.c.s; }
  legal(p) {
    const h = p.hand;
    if (this.first && !this.trick.length) return h.filter(c => c.s === C && c.r === 2);
    if (this.trick.length) { const f = h.filter(c => c.s === this.lead()); if (f.length) return f; return h; }
    const nonH = h.filter(c => c.s !== H);
    return this.broken || !nonH.length ? h : nonH;
  }

  play(card) {
    const p = this.cur, i = p.hand.findIndex(c => c.r === card.r && c.s === card.s);
    if (i < 0 || !this.legal(p).some(c => c.r === card.r && c.s === card.s)) return false;
    const [c] = p.hand.splice(i, 1);
    if (c.s === H) this.broken = true;
    this.trick.push({ c, by: this.turn });
    if (this.trick.length < this.players.length) {
      this.turn = (this.turn + 1) % this.players.length;
      this.msg = msg('ht.played', { name: p.name });
      return true;
    }
    // the trick is complete
    const led = this.lead();
    const win = this.trick.filter(t => t.c.s === led).sort((a, b) => rank(b.c) - rank(a.c))[0];
    const w = this.players[win.by], got = this.trick.reduce((a, t) => a + pts(t.c), 0);
    w.taken += got; w.tricks++;
    this.lastTrick = { cards: this.trick, by: win.by, id: ++this.trickId, pts: got };
    this.msg = msg(got ? 'ht.takesPts' : 'ht.takes', { name: w.name, n: got });
    this.turn = win.by; this.first = false; this.pause = true;
    return true;
  }
  // after a short look at the finished trick, clear it (and score the hand when it was the last)
  collect() {
    this.pause = false; this.trick = [];
    if (this.cur.hand.length) return;
    const moon = this.players.find(p => p.taken === 26);
    for (const p of this.players) p.score += moon ? (p === moon ? 0 : 26) : p.taken;
    if (moon) this.msg = msg('ht.moon', { name: moon.name });
    if (this.players.some(p => p.score >= END)) {
      const best = Math.min(...this.players.map(p => p.score)), top = this.players.filter(p => p.score === best);
      this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
      this.msg = top.length === 1 ? msg('ht.win', { name: top[0].name, n: best }) : msg('draw');
      return;
    }
    this.handPause = true;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause || this.handPause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'play' || !m.c || !this.play({ r: +m.c.r, s: +m.c.s })) return { error: 'ht.cant' };
  }

  // bots: duck under the winning card when they can, dump the queen of spades and high hearts when void,
  // lead low; and get rid of high spades only once the queen is gone
  botPick(p) {
    const L = this.legal(p).slice(), led = this.lead();
    if (!this.trick.length) {
      const safe = L.filter(c => !(c.s === S && rank(c) >= 12) && c.s !== H);
      return (safe.length ? safe : L).sort((a, b) => rank(a) - rank(b))[0];
    }
    const follow = L[0].s === led && L.every(c => c.s === led);
    const top = Math.max(...this.trick.filter(t => t.c.s === led).map(t => rank(t.c)));
    const hasPts = this.trick.some(t => pts(t.c));
    if (follow) {
      const under = L.filter(c => rank(c) < top).sort((a, b) => rank(b) - rank(a));
      if (under.length) return under[0];
      // must win it anyway: last to play with no points in it, take it with the highest (not the queen)
      const noQ = L.filter(c => !(c.s === S && c.r === 12));
      if (this.trick.length === this.players.length - 1 && !hasPts) return (noQ.length ? noQ : L).sort((a, b) => rank(b) - rank(a))[0];
      return (noQ.length ? noQ : L).sort((a, b) => rank(a) - rank(b))[0];
    }
    const q = L.find(c => c.s === S && c.r === 12); if (q) return q;
    const hs = L.filter(c => c.s === H).sort((a, b) => rank(b) - rank(a)); if (hs.length) return hs[0];
    return L.sort((a, b) => rank(b) - rank(a))[0];
  }
  botToAct() { if (this.over) return null; if (this.pause || this.handPause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.handPause ? 3800 : this.pause ? 1600 : 850; }
  botStep() {
    if (this.handPause) { this.handPause = false; return this.deal(); }
    if (this.pause) return this.collect();
    this.play(this.botPick(this.cur));
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, taken: p.taken, cards: p.hand.length })), turnId: this.pause || this.handPause ? null : this.cur.id, turn: this.turn,
      trick: this.trick, lastTrick: this.lastTrick, broken: this.broken, handNo: this.handNo, end: END, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && !this.pause && !this.handPause && this.cur.id === pid;
    const L = mine ? this.legal(p) : [];
    return { myTurn: mine, turnName: this.cur.name, hand: p.hand, playable: p.hand.map(c => L.some(x => x.r === c.r && x.s === c.s)), trick: this.trick, score: p.score, taken: p.taken,
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
