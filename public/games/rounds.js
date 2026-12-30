// Three Rounds: two teams and one pile of words, played three times. Round 1: describe the word any way you like
// (without saying it). Round 2: one single word as a clue. Round 3: mime only. The words come back each round, so
// what was said before helps. 45 seconds a turn, a point per word for your team.
import { msg } from './common.js';
import { Sides } from './common.js';
import { Timed } from './party.js';
import { pool } from './words.js';
import { shuffle } from './common.js';

const READY = 25000, PLAY = 45000, RECAP = 4500, BREAK = 6500;

export default class Rounds extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Three Rounds', min: 4, max: 10, botFill: 4, players: '4-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.sides = new Sides(this.players, ['A', 'B']); this.players = this.sides.players;
    this.team = { A: 0, B: 0 };
    this.words = pool(this.lang, ['animal', 'food', 'object', 'place', 'nature', 'job', 'sport', 'action']).slice(0, Math.min(30, Math.max(14, this.players.length * 3)));
    this.round = 1; this.side = 'A'; this.left_ = shuffle(this.words.slice());
    this.newTurn();
  }
  get giver() { return this.sides.current(this.side); }
  newTurn() {
    this.word = null; this.turnDone = []; this.clearBots();
    this.setPhase('ready', READY); this.msg = msg('tr.ready', { name: this.giver.name, r: { t: 'tr.r' + this.round } });
    if (this.giver.bot) this.giver.botAt = this.now + 2500;
  }
  go() { this.word = this.left_.shift(); this.setPhase('play', PLAY); this.msg = msg('tr.playing', { name: this.giver.name, r: { t: 'tr.r' + this.round } }); this.planGiver(); }
  planGiver() { if (this.giver.bot) this.giver.botAt = this.now + 3500 + Math.random() * 7000; }
  endTurn() {
    if (this.word) this.left_.push(this.word);
    this.word = null; this.clearBots();
    this.sides.advance(this.side); this.side = this.side === 'A' ? 'B' : 'A';
    this.setPhase('recap', RECAP); this.msg = msg('tr.recap', { name: this.giver.name, n: this.turnDone.length });
  }
  next(ok) {
    if (ok) { this.team[this.side]++; this.turnDone.push(this.word); for (const p of this.players) p.score = this.team[p.side]; }
    else this.left_.push(this.word);
    this.word = this.left_.shift() || null;
    if (!this.word) {
      // the pile is empty: the round is over
      this.clearBots(); this.sides.advance(this.side); this.side = this.side === 'A' ? 'B' : 'A';
      if (this.round >= 3) return this.end();
      this.round++; this.left_ = shuffle(this.words.slice());
      this.setPhase('break', BREAK); this.msg = msg('tr.next', { r: { t: 'tr.r' + this.round } });
    } else this.planGiver();
  }
  end() {
    this.over = true; this.deadline = 0; this.clearBots();
    const a = this.team.A, b = this.team.B;
    this.winner = a === b ? null : a > b ? 'A' : 'B';
    this.msg = this.winner ? msg('tr.win', { x: this.winner, a, b }) : msg('draw');
  }
  timeout() {
    if (this.phase === 'ready') this.go();
    else if (this.phase === 'play') this.endTurn();
    else this.newTurn();
  }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over || p !== this.giver) return;
    if (m.a === 'go' && this.phase === 'ready') return void this.go();
    if ((m.a === 'yes' || m.a === 'skip') && this.phase === 'play') return void this.next(m.a === 'yes');
  }
  botAct(b) {
    if (b !== this.giver) return;
    if (this.phase === 'ready') return this.go();
    if (this.phase === 'play') this.next(Math.random() < 0.7);
  }
  publicState() {
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), side: p.side })), team: this.team, round: this.round, side: this.side, turnId: this.giver?.id,
      remaining: this.left_.length + (this.word ? 1 : 0), total: this.words.length, done: this.turnDone.map(w => ({ w: w.w, emoji: w.emoji })) };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const me = p === this.giver, rival = p.side !== this.side;
    return { ...this.base(), myTurn: me && (this.phase === 'ready' || this.phase === 'play'), turnName: this.giver.name, me, side: p.side, rival, round: this.round,
      word: (me || rival) && this.word ? { w: this.word.w, emoji: this.word.emoji } : null, team: this.team, key: `${this.phase}:${this.phaseId}:${me}` };
  }
}
