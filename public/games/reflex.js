// Reflexes: everyone stares at the screen; when the light turns green, tap your phone. Fastest scores most.
// Tap too early and you lose a point. 8 rounds.
import { msg, pub } from './common.js';

export const ROUNDS = 8;
const WINDOW = 2500; // ms to react after the light turns green

export default class Reflex {
  static meta = { cat: 'party', tag: 'upTo10', name: 'Reflexes', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, ms: null, early: false, pts: 0 }));
    this.round = 0; this.over = false; this.winner = null;
    this.newRound();
  }
  newRound() {
    this.round++;
    this.phase = 'wait';
    this.goAt = Date.now() + 2200 + Math.random() * 3300;
    for (const p of this.players) { p.ms = null; p.early = false; p.pts = 0; p.botMs = 230 + Math.random() * 280 + (Math.random() < 0.1 ? 400 : 0); }
    this.msg = msg('rf.ready', { n: this.round, of: ROUNDS });
  }

  // the round's clock: turn the light green, close the window, show results, next round
  advance() {
    const now = Date.now();
    if (this.phase === 'wait' && now >= this.goAt) { this.phase = 'go'; this.msg = msg('rf.go'); }
    if (this.phase === 'go') {
      for (const p of this.players) if (p.bot && p.ms == null && !p.early && now >= this.goAt + p.botMs) p.ms = Math.round(p.botMs);
      if (now >= this.goAt + WINDOW || this.players.every(p => p.ms != null || p.early)) this.score();
    }
    if (this.phase === 'result' && now >= this.nextAt) {
      if (this.round >= ROUNDS) return this.finish();
      this.newRound();
    }
  }
  score() {
    const done = this.players.filter(p => p.ms != null).sort((a, b) => a.ms - b.ms);
    const n = this.players.length;
    done.forEach((p, i) => { p.pts = Math.max(1, (n > 1 ? n : 3) - i); p.score += p.pts; });
    for (const p of this.players) if (p.early) { p.pts = -1; p.score -= 1; }
    this.phase = 'result'; this.nextAt = Date.now() + 2800;
    this.fastest = done[0]?.id || null;
    this.msg = done.length ? msg('rf.fastest', { name: done[0].name, ms: done[0].ms }) : msg('rf.nobody');
  }
  finish() {
    this.over = true; this.phase = 'over';
    const best = Math.max(...this.players.map(p => p.score));
    this.winner = this.players.findIndex(p => p.score === best);
    this.msg = msg('rf.win', { name: this.players[this.winner].name, n: best });
  }

  action(pid, m) {
    if (this.over || m.a !== 'tap') return;
    this.advance();
    const p = this.players.find(x => x.id === pid); if (!p || p.ms != null || p.early) return;
    if (this.phase === 'wait') { p.early = true; this.msg = msg('rf.early', { name: p.name }); }
    else if (this.phase === 'go') { p.ms = Date.now() - this.goAt; this.advance(); }
  }

  botToAct() { return this.over ? null : 'clock'; }
  botDelay() {
    const now = Date.now();
    if (this.phase === 'wait') return Math.max(10, this.goAt - now);
    if (this.phase === 'go') {
      const next = this.players.filter(p => p.bot && p.ms == null && !p.early).map(p => this.goAt + p.botMs);
      return Math.max(10, Math.min(this.goAt + WINDOW, ...next) - now);
    }
    return Math.max(10, this.nextAt - now);
  }
  botStep() { this.advance(); }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, ms: p.ms, early: p.early, pts: p.pts })), phase: this.phase, round: this.round, rounds: ROUNDS, fastest: this.fastest, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over, turnName: p.name, phase: this.phase, round: this.round, rounds: ROUNDS, score: p.score, ms: p.ms, early: p.early, pts: p.pts, over: this.over, winner: this.winner, msg: this.msg };
  }
}
