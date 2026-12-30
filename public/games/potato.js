// Hot Potato: a sizzling potato is passed round the table and its fuse is secret. Whoever holds it must answer a
// quick sum on their phone to throw it to someone else; a wrong answer burns a second and a half. When it goes off,
// the one holding it loses a life. Lose both and you're out; the last one standing wins.
import { msg, pub, rnd, shuffle } from './common.js';

const LIVES = 2, BOOM_MS = 3200, WRONG_MS = 1500;

export default class Potato {
  static meta = { cat: 'party', tag: 'new', name: 'Hot Potato', min: 2, max: 10, botFill: 3, players: '2-10' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, lives: LIVES, out: false, lock: 0 }));
    this.passId = 0; this.roundId = 0; this.over = false; this.winner = null; this.from = null;
    this.newRound();
  }
  live() { return this.players.filter(p => !p.out); }
  newRound() {
    this.roundId++; this.phase = 'play';
    const now = Date.now();
    this.start = now; this.boomAt = now + 14000 + Math.random() * 16000;
    const live = this.live();
    this.give(live[rnd(live.length)], null);
    this.msg = msg('hp.start', { name: this.holder.name });
  }
  give(p, from) {
    this.holder = p; this.from = from; this.passId++;
    const a = 2 + rnd(9), b = 2 + rnd(9), op = Math.random() < 0.65 ? '+' : '×';
    const ans = op === '+' ? a + b : a * b;
    const opts = new Set([ans]);
    while (opts.size < 3) opts.add(Math.max(1, ans + (rnd(2) ? 1 : -1) * (1 + rnd(op === '+' ? 4 : 9))));
    this.q = { text: `${a} ${op} ${b}`, opts: shuffle([...opts]), ans };
    p.lock = 0;
    if (p.bot) this.botAt = Date.now() + 900 + Math.random() * 2400;
  }
  answer(p, i) {
    if (this.phase !== 'play' || p !== this.holder) return { error: 'hp.notYou' };
    if (Date.now() < p.lock) return { error: 'e.wait' };
    if (this.q.opts[i] !== this.q.ans) { p.lock = Date.now() + WRONG_MS; this.msg = msg('hp.wrong', { name: p.name }); if (p.bot) this.botAt = p.lock + 400; return { push: true }; }
    const others = this.live().filter(q => q !== p), not = others.filter(q => q !== this.from);
    const to = (not.length ? not : others)[rnd((not.length ? not : others).length)];
    this.msg = msg('hp.pass', { name: p.name, to: to.name });
    this.give(to, p);
    return { push: true };
  }
  boom() {
    const p = this.holder; p.lives--;
    if (p.lives <= 0) p.out = true;
    this.phase = 'boom'; this.until = Date.now() + BOOM_MS;
    this.msg = msg(p.out ? 'hp.out' : 'hp.boom', { name: p.name });
    if (this.live().length <= 1) {
      const w = this.live()[0]; this.over = true; this.phase = 'over'; this.winner = w ? this.players.indexOf(w) : null;
      this.msg = msg('hp.win', { name: w?.name || '', loser: p.name });
    }
  }
  advance() {
    if (this.over) return;
    const now = Date.now();
    if (this.phase === 'play') {
      if (now >= this.boomAt) return this.boom();
      const h = this.holder;
      if (h.bot && now >= this.botAt && now >= h.lock) {
        const right = Math.random() < 0.88, i = right ? this.q.opts.indexOf(this.q.ans) : this.q.opts.findIndex(o => o !== this.q.ans);
        this.answer(h, i);
      }
    } else if (this.phase === 'boom' && now >= this.until) this.newRound();
  }
  action(pid, m) {
    if (this.over) return;
    this.advance();
    const p = this.players.find(x => x.id === pid);
    if (p && m.a === 'answer') return this.answer(p, m.i | 0);
  }
  botToAct() { return this.over ? null : 'clock'; }
  botDelay() {
    const now = Date.now();
    if (this.phase === 'boom') return Math.max(30, this.until - now);
    // a heartbeat every half second keeps the potato's glow on the TV up to date
    const t = [this.boomAt, now + 500]; if (this.holder.bot) t.push(Math.max(this.botAt, this.holder.lock));
    return Math.max(30, Math.min(...t) - now);
  }
  botStep() { this.advance(); }
  heat() { return this.phase === 'play' ? Math.min(1, Math.round((Date.now() - this.start) / (this.boomAt - this.start) * 10) / 10) : 1; }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), lives: p.lives, out: p.out })), phase: this.phase, holder: this.players.indexOf(this.holder), from: this.from ? this.players.indexOf(this.from) : -1,
      passId: this.passId, roundId: this.roundId, heat: this.heat(), lives: LIVES, turnId: this.phase === 'play' ? this.holder.id : null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const mine = this.phase === 'play' && this.holder === p;
    return { myTurn: mine, holderName: this.holder.name, phase: this.phase, q: mine ? { text: this.q.text, opts: this.q.opts } : null, lock: mine ? Math.max(0, p.lock - Date.now()) : 0,
      passId: this.passId, lives: p.lives, maxLives: LIVES, out: p.out, over: this.over, winner: this.winner, msg: this.msg };
  }
}
