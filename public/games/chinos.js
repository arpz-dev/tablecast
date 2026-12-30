// Chinos, the Spanish bar game of hidden coins: everyone hides 0 to 3 coins in a closed fist. Then, in turn, each
// player guesses the total in all hands; nobody may repeat a number already said. The hands open: whoever got it
// right is out of danger. Play on with the rest; the last one left pays the round. The first one freed wins.
import { msg, pub, rnd } from './common.js';

export const MAXC = 3;
export default class Chinos {
  static meta = { cat: 'party', tag: 'new', name: 'Chinos', min: 2, max: 8, botFill: 3, players: '2-8' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hide: null, guess: null, out: false, place: 0 }));
    this.starter = 0; this.roundId = 0; this.freed = 0; this.reveal = null;
    this.over = false; this.winner = null;
    this.newRound();
  }
  live() { return this.players.filter(p => !p.out); }
  newRound() {
    this.roundId++; this.phase = 'hide'; this.reveal = null; this.pause = false;
    for (const p of this.players) { p.hide = null; p.guess = null; }
    this.order = []; const n = this.players.length;
    for (let k = 0; k < n; k++) { const p = this.players[(this.starter + k) % n]; if (!p.out) this.order.push(p); }
    this.gi = 0;
    this.msg = msg('ch.hide');
  }
  get cur() { return this.phase === 'guess' ? this.order[this.gi] : null; }
  said() { return this.order.filter(p => p.guess != null).map(p => p.guess); }
  hide(p, n) {
    p.hide = n;
    if (this.live().every(q => q.hide != null)) { this.phase = 'guess'; this.msg = msg('ch.guessTurn', { name: this.cur.name }); }
  }
  guess(p, n) {
    p.guess = n; this.gi++;
    if (this.gi < this.order.length) { this.msg = msg('ch.said', { name: p.name, n, next: this.cur.name }); return; }
    const total = this.live().reduce((a, q) => a + q.hide, 0), right = this.order.find(q => q.guess === total);
    this.reveal = { total, by: right ? this.players.indexOf(right) : -1, hands: this.players.map(q => q.out ? null : q.hide), guesses: this.players.map(q => q.out ? null : q.guess) };
    this.phase = 'reveal';
    if (right) {
      right.out = true; right.place = ++this.freed;
      if (this.freed === 1) this.first = right;
      this.msg = msg('ch.right', { name: right.name, n: total });
      if (this.live().length === 1) {
        const loser = this.live()[0]; this.over = true; this.winner = this.players.indexOf(this.first);
        this.msg = msg('ch.over', { name: this.first.name, loser: loser.name, n: total }); return;
      }
    } else this.msg = msg('ch.nobody', { n: total });
    this.starter = (this.starter + 1) % this.players.length;
    this.pause = true; this.until = Date.now() + 4200;
  }
  action(pid, m) {
    if (this.over) return;
    const p = this.players.find(x => x.id === pid); if (!p || p.out) return { error: 'e.notTurn' };
    if (this.pause) return { error: 'e.wait' };
    const n = m.n | 0;
    if (m.a === 'hide' && this.phase === 'hide' && p.hide == null && n >= 0 && n <= MAXC) return void this.hide(p, n);
    if (m.a === 'guess' && this.phase === 'guess') {
      if (this.cur !== p) return { error: 'e.notTurn' };
      if (n < 0 || n > this.live().length * MAXC || this.said().includes(n)) return { error: 'ch.taken' };
      return void this.guess(p, n);
    }
    return { error: 'e.illegal' };
  }
  botToAct() {
    if (this.over) return null; if (this.pause) return 'clock';
    if (this.phase === 'hide') return this.live().find(p => p.bot && p.hide == null)?.id ?? null;
    return this.cur?.bot ? this.cur.id : null;
  }
  botDelay() { return this.pause ? Math.max(100, this.until - Date.now()) : this.phase === 'hide' ? 500 + Math.random() * 500 : 1300; }
  botStep(id) {
    if (this.pause) { if (Date.now() >= this.until - 20) this.newRound(); return; }
    const p = this.players.find(x => x.id === id); if (!p) return;
    if (this.phase === 'hide') return this.hide(p, rnd(MAXC + 1));
    // own coins plus 1.5 for every other hand, nudged by what the earlier players said
    const others = this.live().length - 1, said = this.said();
    let est = p.hide + others * 1.5;
    if (said.length) est = est * 0.6 + (said.reduce((a, b) => a + b, 0) / said.length - 1.5 + p.hide) * 0.4;
    const max = this.live().length * MAXC, cands = [];
    for (let n = p.hide; n <= p.hide + others * MAXC && n <= max; n++) if (!said.includes(n)) cands.push(n);
    cands.sort((a, b) => Math.abs(a - est) - Math.abs(b - est));
    this.guess(p, cands.length ? cands[Math.random() < 0.7 ? 0 : Math.min(1, cands.length - 1)] : [...Array(max + 1).keys()].find(n => !said.includes(n)));
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), out: p.out, place: p.place, hid: p.hide != null, guess: p.guess })), phase: this.phase, turnId: this.over ? null : this.cur?.id ?? null,
      said: this.said(), reveal: this.reveal, roundId: this.roundId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && !this.pause && !p.out && (this.phase === 'hide' ? p.hide == null : this.cur === p);
    return { myTurn, turnName: this.cur?.name ?? '', phase: this.phase, out: p.out, hide: p.hide, said: this.said(), max: this.live().length * MAXC, live: this.live().length,
      reveal: this.reveal, roundId: this.roundId, over: this.over, winner: this.winner, msg: this.msg };
  }
}
