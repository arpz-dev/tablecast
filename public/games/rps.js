// Rock, Paper, Scissors for everyone at once. Each round everybody picks in secret; then the hands are shown
// together and every pick scores one point for each player whose pick it beats. Ten rounds.
import { msg, pub, rnd } from './common.js';

export const HANDS = ['rock', 'paper', 'scissors'];
export const EMOJI = { rock: '✊', paper: '✋', scissors: '✌️' };
const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const ROUNDS = 10, THINK = 12000, SHOW = 4200;

export default class RPS {
  static meta = { cat: 'party', tag: 'motion', name: 'Rock Paper Scissors', min: 2, max: 10, botFill: 2, players: '2-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, pick: null, last: null, got: 0, history: [] }));
    this.round = 0; this.revealId = 0;
    this.over = false; this.winner = null;
    this.startRound();
  }
  startRound() {
    this.round++; this.phase = 'pick'; this.deadline = Date.now() + THINK;
    for (const p of this.players) { p.pick = null; p.got = 0; }
    this.msg = msg('rp.round', { n: this.round, of: ROUNDS });
  }
  reveal() {
    for (const p of this.players) if (!p.pick) p.pick = HANDS[rnd(3)];
    for (const p of this.players) { p.got = this.players.filter(o => o !== p && BEATS[p.pick] === o.pick).length; p.score += p.got; p.last = p.pick; p.history.push(p.pick); }
    this.phase = 'show'; this.until = Date.now() + SHOW; this.revealId++;
    const counts = Object.fromEntries(HANDS.map(h => [h, this.players.filter(p => p.pick === h).length]));
    const top = this.players.slice().sort((a, b) => b.got - a.got)[0];
    this.msg = top.got ? msg('rp.best', { name: top.name, n: top.got, h: { t: 'rp.' + top.pick } }) : msg('rp.none');
    this.counts = counts;
    if (this.round >= ROUNDS) {
      const best = Math.max(...this.players.map(p => p.score)), w = this.players.filter(p => p.score === best);
      this.over = true; this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
      this.msg = w.length === 1 ? msg('rp.win', { name: w[0].name, n: best }) : msg('draw');
    }
  }
  clock() {
    if (this.over) return false;
    if (this.phase === 'pick' && (Date.now() >= this.deadline || this.players.every(p => p.pick))) { this.reveal(); return true; }
    if (this.phase === 'show' && Date.now() >= this.until) { this.startRound(); return true; }
    return false;
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.players.find(x => x.id === pid); if (!p) return;
    if (this.phase !== 'pick') return { error: 'e.wait' };
    if (m.a !== 'pick' || !HANDS.includes(m.h)) return { error: 'e.illegal' };
    p.pick = m.h;
    if (this.players.every(x => x.pick)) this.reveal();
  }

  // bots answer what the table played most last round (people tend to repeat), with plenty of randomness
  botToAct() {
    if (this.over) return null;
    if (this.phase === 'pick') { const b = this.players.find(p => p.bot && !p.pick); if (b) return b.id; }
    return 'clock';
  }
  botDelay() {
    if (this.phase === 'pick') return this.players.some(p => p.bot && !p.pick) ? 800 + Math.random() * 2600 : Math.max(100, this.deadline - Date.now() + 30);
    return Math.max(100, this.until - Date.now() + 30);
  }
  botStep(who) {
    if (this.clock()) return;
    const b = this.players.find(p => p.id === who && p.bot && !p.pick);
    if (!b || this.phase !== 'pick') return;
    if (this.counts && Math.random() < 0.5) {
      const common = HANDS.slice().sort((x, y) => this.counts[y] - this.counts[x])[0];
      b.pick = HANDS.find(h => BEATS[h] === common);
    } else b.pick = HANDS[rnd(3)];
    if (this.players.every(x => x.pick)) this.reveal();
  }

  publicState() {
    const show = this.phase === 'show' || this.over;
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, picked: !!p.pick, pick: show ? p.pick : null, got: show ? p.got : 0 })), round: this.round, rounds: ROUNDS, phase: this.phase, revealId: this.revealId,
      left: this.phase === 'pick' ? Math.max(0, this.deadline - Date.now()) : 0, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'pick' && !p.pick, turnName: '', pick: p.pick, got: p.got, score: p.score, round: this.round, rounds: ROUNDS, phase: this.phase, revealId: this.revealId,
      left: this.phase === 'pick' ? Math.max(0, this.deadline - Date.now()) : 0, over: this.over, winner: this.winner, msg: this.msg };
  }
}
