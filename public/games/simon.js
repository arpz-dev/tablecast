// Echo (a colour-memory game for everyone at once): the big screen plays a sequence of coloured lights, then every
// phone must repeat it. Each round adds one more light. A mistake, or running out of time, and you're out. The last
// memory standing wins.
import { msg, pub, rnd } from './common.js';

export const STEP = 620, LEAD = 900, MAXLEN = 30;
const RESULT_MS = 2200;
export const showMs = len => LEAD + len * STEP;
const inputMs = len => 5000 + len * 800;

export default class Simon {
  static meta = { cat: 'party', tag: 'new', name: 'Echo', min: 1, max: 10, botFill: 2, players: '1-10' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, out: false, input: [], state: 'go', best: 0, doneAt: 0 }));
    this.seq = []; this.round = 0; this.over = false; this.winner = null;
    this.next();
  }
  live() { return this.players.filter(p => !p.out); }
  next() {
    this.round++; this.seq.push(rnd(4)); this.phase = 'show';
    this.deadline = Date.now() + showMs(this.seq.length);
    for (const p of this.live()) { p.input = []; p.state = 'go'; }
    this.msg = msg('sm.watch', { n: this.seq.length });
  }
  startInput() {
    this.phase = 'input'; this.deadline = Date.now() + inputMs(this.seq.length);
    const now = Date.now(), len = this.seq.length;
    for (const p of this.live()) if (p.bot) {
      p.doneAt = now + 600 + len * (260 + Math.random() * 200);
      p.willFail = Math.random() > Math.pow(0.975, len) ? 1 + rnd(len) : 0;
    }
    this.msg = msg('sm.repeat');
  }
  press(p, c) {
    if (this.phase !== 'input' || p.out || p.state !== 'go') return;
    p.input.push(c);
    const k = p.input.length - 1;
    if (this.seq[k] !== c) p.state = 'fail';
    else if (p.input.length === this.seq.length) { p.state = 'ok'; p.best = this.seq.length; }
    if (this.live().every(q => q.state !== 'go')) this.resolve();
  }
  resolve() {
    const live = this.live(), failed = live.filter(p => p.state !== 'ok');
    const solo = this.players.length === 1;
    if (failed.length === live.length && !solo && live.length > 1) {
      // everyone left failed together: nobody is knocked out, the round is played again with a new sequence
      this.msg = msg('sm.allFail'); this.phase = 'result'; this.deadline = Date.now() + RESULT_MS; this.retry = true; return;
    }
    for (const p of failed) p.out = true;
    this.retry = false;
    const left = this.live();
    if ((!solo && left.length <= 1) || !left.length || this.seq.length >= MAXLEN) return this.finish();
    this.msg = failed.length ? msg('sm.out', { name: failed.map(p => p.name).join(', ') }) : msg('sm.allOk');
    this.phase = 'result'; this.deadline = Date.now() + RESULT_MS;
  }
  finish() {
    this.over = true; this.phase = 'over';
    const best = Math.max(...this.players.map(p => p.best)), w = this.players.filter(p => p.best === best && (!p.out || this.live().length === 0));
    const top = w.length ? w : this.players.filter(p => p.best === best);
    this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
    this.msg = top.length === 1 ? msg('sm.win', { name: top[0].name, n: best }) : msg('draw');
  }
  advance() {
    if (this.over) return;
    const now = Date.now();
    if (this.phase === 'show' && now >= this.deadline) this.startInput();
    if (this.phase === 'input') {
      for (const p of this.live()) if (p.bot && p.state === 'go' && now >= p.doneAt) {
        if (p.willFail) { p.input = this.seq.slice(0, p.willFail - 1).concat((this.seq[p.willFail - 1] + 1) % 4); p.state = 'fail'; }
        else { p.input = [...this.seq]; p.state = 'ok'; p.best = this.seq.length; }
      }
      if (this.phase === 'input' && (now >= this.deadline || this.live().every(q => q.state !== 'go'))) {
        for (const p of this.live()) if (p.state === 'go') p.state = 'fail';
        this.resolve();
      }
    }
    if (this.phase === 'result' && now >= this.deadline) {
      if (this.retry) { this.seq = this.seq.slice(0, -1); this.round--; }
      this.next();
    }
  }
  action(pid, m) {
    if (this.over) return;
    this.advance();
    const p = this.players.find(x => x.id === pid);
    if (p && m.a === 'press' && m.c >= 0 && m.c < 4) this.press(p, m.c | 0);
  }
  botToAct() { return this.over ? null : 'clock'; }
  botDelay() {
    const now = Date.now(), times = [this.deadline];
    if (this.phase === 'input') for (const p of this.live()) if (p.bot && p.state === 'go') times.push(p.doneAt);
    return Math.max(30, Math.min(...times) - now);
  }
  botStep() { this.advance(); }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), out: p.out, state: p.state, best: p.best, got: p.input.length })), phase: this.phase, round: this.round,
      seq: this.phase === 'show' ? this.seq : null, len: this.seq.length, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !p.out && this.phase === 'input' && p.state === 'go', phase: this.phase, out: p.out, state: p.state, got: p.input.length, len: this.seq.length,
      seq: this.phase === 'show' ? this.seq : null, round: this.round, best: p.best, over: this.over, winner: this.winner, msg: this.msg };
  }
}
