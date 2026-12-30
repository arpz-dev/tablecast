// Liar's Dice (played across 16th-century Spain and the Americas). Everyone shakes 5 dice under a cup and looks
// only at their own. Take turns raising the bid ("at least 4 fives on the table"): more dice, or the same number
// of a higher face. Or call "liar!": the cups lift, and whoever was wrong loses a die. Last one with dice wins.
import { msg, pub, rnd } from './common.js';

const START = 5, SHOW = 4200;

export default class Liar {
  static meta = { cat: 'dice', tag: 'new', name: "Liar's Dice", min: 2, max: 8, botFill: 3, players: '2-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, n: START, dice: [] }));
    this.turn = 0; this.round = 0; this.over = false; this.winner = null;
    this.newRound();
  }
  get cur() { return this.players[this.turn]; }
  alive() { return this.players.filter(p => p.n > 0); }
  total() { return this.alive().reduce((a, p) => a + p.n, 0); }

  newRound() {
    this.round++; this.bid = null; this.bidder = null; this.reveal = null; this.phase = 'bid';
    for (const p of this.players) p.dice = Array.from({ length: p.n }, () => 1 + rnd(6)).sort();
    while (this.cur.n === 0) this.turn = (this.turn + 1) % this.players.length;
    this.msg = msg('ld.round', { n: this.round, name: this.cur.name, total: this.total() });
  }
  nextAlive(i) { do i = (i + 1) % this.players.length; while (this.players[i].n === 0); return i; }
  higher(q, f) { return !this.bid || q > this.bid.q || (q === this.bid.q && f > this.bid.f); }

  doBid(q, f) {
    this.bid = { q, f }; this.bidder = this.turn;
    this.msg = msg('ld.bid', { name: this.cur.name, q, f });
    this.turn = this.nextAlive(this.turn);
  }
  call() {
    const { q, f } = this.bid, count = this.alive().reduce((a, p) => a + p.dice.filter(d => d === f).length, 0);
    const caller = this.turn, loser = count >= q ? caller : this.bidder, L = this.players[loser];
    L.n--;
    this.reveal = { q, f, count, caller, loser, at: Date.now() };
    this.phase = 'reveal';
    this.msg = msg(count >= q ? 'ld.wrongCall' : 'ld.caught', { name: this.cur.name, other: this.players[this.bidder].name, count, q, f, loser: L.name });
    if (this.alive().length === 1) {
      this.over = true; this.winner = this.players.indexOf(this.alive()[0]);
      this.msg = msg('ld.win', { name: this.alive()[0].name });
      return;
    }
    // the loser starts the next round (or the next player, if the loser is out)
    this.turn = L.n > 0 ? loser : this.nextAlive(loser);
  }
  maybeNext() { if (this.phase === 'reveal' && !this.over && Date.now() - this.reveal.at >= SHOW) { this.newRound(); return true; } return false; }

  action(pid, m) {
    if (this.over) return;
    this.maybeNext();
    if (this.phase !== 'bid') return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'bid') {
      const q = Math.floor(m.q), f = Math.floor(m.f);
      if (!(q >= 1 && q <= this.total() && f >= 1 && f <= 6) || !this.higher(q, f)) return { error: 'e.illegal' };
      return void this.doBid(q, f);
    }
    if (m.a === 'call' && this.bid) return void this.call();
    return { error: 'e.illegal' };
  }

  // the computer counts its own dice and expects a sixth of the others to match
  botToAct() { if (this.over) return null; if (this.phase === 'reveal') return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.phase === 'reveal' ? Math.max(200, SHOW - (Date.now() - this.reveal.at) + 50) : 1300 + rnd(900); }
  botStep() {
    if (this.maybeNext() || this.phase !== 'bid' || !this.cur.bot) return;
    const p = this.cur, others = this.total() - p.n;
    const expect = f => p.dice.filter(d => d === f).length + others / 6;
    if (this.bid && this.bid.q > expect(this.bid.f) + 0.8 + Math.random() * 0.6) return this.call();
    // raise on the face we hold most of
    const faces = [1, 2, 3, 4, 5, 6].sort((a, b) => expect(b) - expect(a) || b - a);
    for (const f of faces) {
      let q = this.bid ? (f > this.bid.f ? this.bid.q : this.bid.q + 1) : 1;
      // jump to a believable amount rather than creeping up one at a time
      q = Math.max(q, Math.floor(expect(f) * (0.55 + Math.random() * 0.3)));
      if (q <= expect(f) + 0.6 || !this.bid) return this.doBid(Math.max(1, Math.min(q, this.total())), f);
    }
    if (this.bid) return this.call();
    this.doBid(1, faces[0]);
  }

  publicState() {
    const showing = this.phase === 'reveal' || this.over;
    return { players: this.players.map((p, i) => ({ ...pub(p), n: p.n, dice: showing ? p.dice : null })), turn: this.turn, turnId: this.phase === 'bid' && !this.over ? this.cur.id : null,
      bid: this.bid, bidder: this.bidder, reveal: this.reveal, phase: this.phase, round: this.round, total: this.total(), over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'bid' && this.cur.id === pid, turnName: this.phase === 'bid' ? this.cur.name : '', dice: p.dice, n: p.n, bid: this.bid,
      bidderName: this.bidder != null ? this.players[this.bidder].name : '', total: this.total(), reveal: this.reveal, phase: this.phase, round: this.round, over: this.over, winner: this.winner, msg: this.msg };
  }
}
