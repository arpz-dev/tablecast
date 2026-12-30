// Who Am I? Put the phone on your forehead: everyone else sees the word on it and gives you clues. Tilt your head
// down when you get it, up to pass (or tap). 60 seconds a turn; one point per word.
import { msg } from './common.js';
import { Timed } from './party.js';
import { pool } from './words.js';

const READY = 25000, PLAY = 60000, RECAP = 5000;

export default class Forehead extends Timed {
  static meta = { cat: 'words', tag: 'motion', name: 'Who Am I?', min: 2, max: 10, botFill: 3, players: '2-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.deck = pool(this.lang, ['animal', 'food', 'object', 'place', 'nature', 'job', 'sport', 'action', 'country']);
    const n = this.players.length; this.turns = n * (n <= 3 ? 2 : 1); this.turnN = 0; this.cur = -1;
    this.nextTurn();
  }
  get guesser() { return this.players[this.cur]; }
  card() { if (!this.deck.length) this.deck = pool(this.lang); return this.deck.pop(); }
  nextTurn() {
    if (this.turnN >= this.turns) return this.finish('fh.win');
    this.cur = this.turnN % this.players.length; this.turnN++;
    this.done = []; this.word = null; this.clearBots();
    this.setPhase('ready', READY); this.msg = msg('fh.ready', { name: this.guesser.name });
    if (this.guesser.bot) this.guesser.botAt = this.now + 2500;
  }
  go() { this.word = this.card(); this.setPhase('play', PLAY); this.msg = msg('fh.playing', { name: this.guesser.name }); if (this.guesser.bot) this.guesser.botAt = this.now + 3000 + Math.random() * 6000; }
  answer(ok) {
    this.done.push({ ...this.word, ok }); if (ok) this.guesser.score++;
    this.msg = msg(ok ? 'fh.got' : 'fh.passed', { name: this.guesser.name, w: this.word.w, n: this.guesser.score });
    this.word = this.card();
  }
  timeout() {
    if (this.phase === 'ready') this.go();
    else if (this.phase === 'play') { this.word = null; this.clearBots(); this.setPhase('recap', RECAP); this.msg = msg('fh.recap', { name: this.guesser.name, n: this.done.filter(x => x.ok).length }); }
    else if (this.phase === 'recap') this.nextTurn();
  }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over || p !== this.guesser) return;
    if (m.a === 'go' && this.phase === 'ready') { this.go(); return; }
    if ((m.a === 'yes' || m.a === 'pass') && this.phase === 'play') { this.answer(m.a === 'yes'); return; }
  }
  botAct(b) {
    if (b !== this.guesser) return;
    if (this.phase === 'ready') return this.go();
    if (this.phase === 'play') { this.answer(Math.random() < 0.62); b.botAt = this.now + 3000 + Math.random() * 6000; }
  }
  publicState() {
    return { ...this.base(), players: this.players.map(p => this.pubPlayer(p)), cur: this.cur, turnId: this.guesser?.id, done: this.done.slice(-12), got: this.done.filter(x => x.ok).length, turn: this.turnN, turns: this.turns,
      // on the big screen the word is shown only when a bot is guessing (nobody can see a bot's forehead)
      word: this.guesser?.bot && this.word ? this.word : null };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const me = p === this.guesser;
    return { ...this.base(), myTurn: me && (this.phase === 'ready' || this.phase === 'play'), turnName: this.guesser?.name, me, word: this.word, got: this.done.filter(x => x.ok).length, score: p.score, key: `${this.turnN}:${this.phase}` };
  }
}
