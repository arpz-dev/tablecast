// Shared machinery for the timed party games (drawing, words, karaoke...): a phase with a deadline, bots that act
// at a planned moment (p.botAt), points per player and the winner at the end.
import { msg, pub } from './common.js';

export class Timed {
  constructor(seats, opts = {}) {
    this.lang = opts.lang || 'es';
    this.players = seats.map(s => ({ ...s, score: 0, botAt: null }));
    this.phase = 'start'; this.deadline = 0; this.over = false; this.winner = null; this.msg = msg('');
  }
  get now() { return Date.now(); }
  of(pid) { return this.players.find(p => p.id === pid); }
  // start a phase lasting ms (0 = no time limit)
  setPhase(phase, ms) { this.phase = phase; this.deadline = ms ? this.now + ms : 0; this.phaseId = (this.phaseId || 0) + 1; }
  left() { return this.deadline ? Math.max(0, this.deadline - this.now) : 0; }
  // bots in `who` will act somewhere between a and b ms from now
  planBots(who, a, b) { for (const p of who) if (p.bot) p.botAt = this.now + a + Math.random() * (b - a); }
  clearBots() { for (const p of this.players) p.botAt = null; }

  finish(key = 'pt.win') {
    this.clearBots(); this.over = true; this.deadline = 0;
    const best = Math.max(...this.players.map(p => p.score)), top = this.players.filter(p => p.score === best);
    this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
    this.msg = top.length === 1 ? msg(key, { name: top[0].name, n: best }) : msg('draw');
  }

  nextBot() { return this.players.filter(p => p.bot && p.botAt != null).sort((a, b) => a.botAt - b.botAt)[0]; }
  botToAct() {
    if (this.over) return null;
    const b = this.nextBot();
    return b ? b.id : this.deadline ? 'clock' : null;
  }
  botDelay() {
    const b = this.nextBot(), now = this.now;
    const tb = b ? b.botAt - now : Infinity, td = this.deadline ? this.deadline - now + 40 : Infinity;
    return Math.max(50, Math.min(tb, td, 30000));
  }
  botStep(who) {
    if (this.over) return;
    if (this.deadline && this.now >= this.deadline) { this.deadline = 0; return this.timeout(); }
    const b = this.players.find(p => p.id === who);
    if (b?.bot && b.botAt != null && this.now >= b.botAt - 25) { b.botAt = null; this.botAct(b); }
  }
  timeout() {}
  botAct() {}

  // what every screen shows of a player; games add their own fields
  pubPlayer(p) { return { ...pub(p), score: p.score }; }
  base() { return { phase: this.phase, phaseId: this.phaseId, left: this.left(), over: this.over, winner: this.winner, msg: this.msg }; }
}
