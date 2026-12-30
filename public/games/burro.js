// Burro, the Spanish-deck party game: everyone holds four cards and, all at once, passes one to the left. Whoever
// collects four of the same number shouts "¡BURRO!" and slaps the table; everyone else must slap on top as fast as
// they can. The last hand (or a false alarm) takes a letter of B-U-R-R-O. Spell the whole word and the game ends:
// the one with the fewest letters wins.
import { msg, pub, shuffle, rnd } from './common.js';
import { RANKS } from './spanish.js';

export const WORD = 'BURRO';
const PASS_MS = 12000, SLAP_MS = 4500, RESULT_MS = 3200;

export default class Burro {
  static meta = { cat: 'cards', tag: 'new', name: 'Burro', min: 3, max: 8, botFill: 4, players: '3-8' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [], pick: null, letters: 0, slapped: null, at: 0 }));
    this.round = 0; this.passId = 0; this.over = false; this.winner = null; this.stack = [];
    this.deal();
  }
  deal() {
    this.round++; this.stack = []; this.caller = null;
    const ranks = shuffle([...RANKS]).slice(0, this.players.length), deck = [];
    for (const r of ranks) for (let s = 0; s < 4; s++) deck.push({ r, s, es: 1 });
    shuffle(deck);
    this.players.forEach((p, i) => { p.hand = deck.slice(i * 4, i * 4 + 4); p.slapped = null; });
    // nobody starts with four of a kind
    for (const p of this.players) if (this.four(p)) { const q = this.players[(this.players.indexOf(p) + 1) % this.players.length]; [p.hand[0], q.hand[0]] = [q.hand[0], p.hand[0]]; }
    this.newPass();
    this.msg = msg('bu.deal', { n: this.round });
  }
  four(p) { return p.hand.length === 4 && p.hand.every(c => c.r === p.hand[0].r); }
  newPass() {
    this.phase = 'pass'; this.deadline = Date.now() + PASS_MS;
    const now = Date.now();
    for (const p of this.players) {
      p.pick = null;
      if (!p.bot) continue;
      p.at = now + 700 + Math.random() * 1800;
      p.callAt = this.four(p) ? now + 500 + Math.random() * 1500 : null;
    }
  }
  choose(p, i) {
    if (this.phase !== 'pass' || p.pick != null || !p.hand[i]) return;
    p.pick = i;
    if (this.players.every(q => q.pick != null)) this.rotate();
  }
  rotate() {
    const out = this.players.map(p => p.hand.splice(p.pick, 1)[0]), n = this.players.length;
    this.players.forEach((p, i) => p.hand.push(out[(i - 1 + n) % n]));
    this.passId++;
    this.newPass();
  }
  call(p) {
    if (this.phase !== 'pass') return;
    if (!this.four(p)) { this.letter(p); this.msg = msg('bu.false', { name: p.name, w: this.word(p) }); this.after(); return; }
    this.phase = 'slap'; this.caller = p.id; this.stack = [p.id]; p.slapped = 0; this.deadline = Date.now() + SLAP_MS;
    this.msg = msg('bu.call', { name: p.name });
    const now = Date.now();
    for (const q of this.players) if (q.bot && q !== p) q.at = now + 300 + Math.random() * 1300 + (Math.random() < 0.15 ? 1200 : 0);
  }
  slap(p) {
    if (this.phase !== 'slap' || p.slapped != null) return;
    p.slapped = this.stack.length; this.stack.push(p.id);
    if (this.players.every(q => q.slapped != null)) this.resolve();
  }
  resolve() {
    const late = this.players.filter(q => q.slapped == null);
    const losers = late.length ? late : [this.players.find(q => q.id === this.stack.at(-1))];
    for (const q of losers) this.letter(q);
    this.msg = msg('bu.last', { name: losers.map(q => q.name).join(', '), w: this.word(losers[0]) });
    this.after(true);
  }
  letter(p) { p.letters = Math.min(WORD.length, p.letters + 1); }
  word(p) { return WORD.slice(0, p.letters); }
  after(redeal = false) {
    if (this.players.some(p => p.letters >= WORD.length)) {
      this.over = true; this.phase = 'over';
      const low = Math.min(...this.players.map(p => p.letters)), w = this.players.filter(p => p.letters === low);
      const burro = this.players.find(p => p.letters >= WORD.length);
      this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
      this.msg = msg('bu.over', { name: burro.name, win: w.map(p => p.name).join(', ') }); return;
    }
    if (redeal) { this.phase = 'result'; this.deadline = Date.now() + RESULT_MS; }
  }
  // the clock: pass time-outs, the slap window, bots' moves
  advance() {
    const now = Date.now();
    if (this.over) return;
    if (this.phase === 'pass') {
      for (const p of this.players) if (p.bot && p.callAt && now >= p.callAt && this.four(p)) { p.callAt = null; return this.call(p); }
      for (const p of this.players) if (p.pick == null && ((p.bot && now >= p.at) || now >= this.deadline)) { p.pick = p.bot ? this.botPick(p) : rnd(4); }
      if (this.players.every(q => q.pick != null)) this.rotate();
    } else if (this.phase === 'slap') {
      for (const p of this.players) if (p.bot && p.slapped == null && now >= p.at) this.slap(p);
      if (this.phase === 'slap' && now >= this.deadline) this.resolve();
    } else if (this.phase === 'result' && now >= this.deadline) this.deal();
  }
  // keep the number you have most of, pass one of the others
  botPick(p) {
    const count = r => p.hand.filter(c => c.r === r).length;
    let best = 0;
    p.hand.forEach((c, i) => { if (count(c.r) < count(p.hand[best].r) || (count(c.r) === count(p.hand[best].r) && Math.random() < 0.5)) best = i; });
    return best;
  }
  action(pid, m) {
    if (this.over) return;
    this.advance();
    const p = this.players.find(x => x.id === pid); if (!p) return;
    if (m.a === 'pick') this.choose(p, m.i | 0);
    else if (m.a === 'burro') this.phase === 'slap' ? this.slap(p) : this.call(p);
    else if (m.a === 'slap') this.slap(p);
  }
  botToAct() { return this.over ? null : 'clock'; }
  botDelay() {
    const now = Date.now(), times = [this.deadline];
    for (const p of this.players) if (p.bot) {
      if (this.phase === 'pass') { if (p.pick == null) times.push(p.at); if (p.callAt) times.push(p.callAt); }
      if (this.phase === 'slap' && p.slapped == null) times.push(p.at);
    }
    return Math.max(30, Math.min(...times) - now);
  }
  botStep() { this.advance(); }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), cards: p.hand.length, letters: p.letters, picked: p.pick != null, slapped: p.slapped })), phase: this.phase, stack: this.stack, caller: this.caller,
      passId: this.passId, round: this.round, word: WORD, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over, phase: this.phase, hand: p.hand, pick: p.pick, four: this.four(p), slapped: p.slapped, letters: p.letters, word: WORD, passId: this.passId,
      left: Math.max(0, this.deadline - Date.now()), over: this.over, winner: this.winner, msg: this.msg };
  }
}
