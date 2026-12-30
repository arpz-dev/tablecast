// Higher or Lower: a card is up; everyone guesses at the same time whether the next one is higher or lower.
// Right is a point (two if you were the only one), a streak of 3 adds a bonus. 15 cards.
import { msg, pub } from './common.js';
import { deck } from './cards.js';

const CARDS = 15, THINK = 9000, SHOW = 2600;

export default class HiLo {
  static meta = { cat: 'cards', tag: 'upTo10', name: 'Higher or Lower', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, streak: 0, guess: null, right: null }));
    this.deck = deck(1); this.card = this.deck.pop(); this.prev = null; this.n = 0;
    this.over = false; this.winner = null;
    this.startGuess();
  }
  startGuess() {
    this.phase = 'guess'; this.n++; this.deadline = Date.now() + THINK;
    for (const p of this.players) { p.guess = null; p.right = null; }
    this.msg = msg('hl.guess', { n: this.n, of: CARDS });
  }
  flip() {
    this.prev = this.card; this.card = this.deck.pop();
    const up = this.card.r > this.prev.r, same = this.card.r === this.prev.r;
    const right = this.players.filter(p => p.guess && !same && (p.guess === 'hi') === up);
    for (const p of this.players) {
      p.right = same ? null : !!p.guess && (p.guess === 'hi') === up;
      if (p.right) { p.score += right.length === 1 && this.players.length > 2 ? 2 : 1; p.streak++; if (p.streak % 3 === 0) p.score++; }
      else if (!same) p.streak = 0;
    }
    this.phase = 'show'; this.until = Date.now() + SHOW;
    this.msg = msg(same ? 'hl.same' : up ? 'hl.up' : 'hl.down', { n: right.length });
    if (this.n >= CARDS) {
      const best = Math.max(...this.players.map(p => p.score)), top = this.players.filter(p => p.score === best);
      this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
      this.msg = top.length === 1 ? msg('hl.win', { name: top[0].name, n: best }) : msg('draw');
    }
  }
  clock() {
    if (this.over) return false;
    if (this.phase === 'guess' && (Date.now() >= this.deadline || this.players.every(p => p.guess))) { this.flip(); return true; }
    if (this.phase === 'show' && Date.now() >= this.until) { this.startGuess(); return true; }
    return false;
  }

  action(pid, m) {
    if (this.over) return;
    this.clock();
    const p = this.players.find(x => x.id === pid); if (!p) return;
    if (this.phase !== 'guess') return { error: 'e.wait' };
    if (m.a !== 'guess' || !['hi', 'lo'].includes(m.g)) return { error: 'e.illegal' };
    p.guess = m.g;
    if (this.players.every(x => x.guess)) this.flip();
  }

  // bots guess the likelier way (with an occasional hunch), then the bot timer runs the clock
  botToAct() {
    if (this.over) return null;
    if (this.phase === 'guess') { const b = this.players.find(p => p.bot && !p.guess); if (b) return b.id; }
    return 'clock';
  }
  botDelay() {
    if (this.phase === 'guess') return this.players.some(p => p.bot && !p.guess) ? 900 + Math.random() * 2500 : Math.max(100, this.deadline - Date.now() + 30);
    return Math.max(100, this.until - Date.now() + 30);
  }
  botStep(who) {
    if (this.clock()) return;
    const b = this.players.find(p => p.id === who && p.bot && !p.guess);
    if (b && this.phase === 'guess') {
      const r = this.card.r;
      b.guess = (r < 7 || (r === 7 && Math.random() < 0.5)) ? 'hi' : 'lo';
      if (Math.random() < 0.15) b.guess = b.guess === 'hi' ? 'lo' : 'hi';
      if (this.players.every(x => x.guess)) this.flip();
    }
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, streak: p.streak, guessed: !!p.guess, guess: this.phase === 'show' || this.over ? p.guess : null, right: p.right })),
      card: this.card, prev: this.prev, n: this.n, cards: CARDS, phase: this.phase, left: this.phase === 'guess' ? Math.max(0, this.deadline - Date.now()) : 0, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'guess' && !p.guess, turnName: '', card: this.card, prev: this.prev, guess: p.guess, right: p.right, score: p.score, streak: p.streak, n: this.n, cards: CARDS,
      phase: this.phase, left: this.phase === 'guess' ? Math.max(0, this.deadline - Date.now()) : 0, over: this.over, winner: this.winner, msg: this.msg };
  }
}
