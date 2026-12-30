// Stop! (Basta, Tutti Frutti, Petit Bac...): a letter comes up and everybody writes a name, an animal, a food, a
// country, a thing and a job starting with it. The first to fill everything shouts STOP and the others get 10 more
// seconds. Then everyone checks the answers and can reject bad ones. Unique answer 10, repeated 5, the only one
// in a category 20. Five rounds.
import { msg, shuffle } from './common.js';
import { Timed } from './party.js';
import { WORDS, norm, word } from './words.js';

export const CATS = ['name', 'animal', 'food', 'country', 'object', 'job'];
const NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Fabio', 'Gloria', 'Hugo', 'Irene', 'Julia', 'Laura', 'Mario', 'Nora', 'Olga', 'Pablo', 'Rosa', 'Sara', 'Tomás', 'Víctor', 'Bianca', 'Clara', 'David', 'Emma', 'Lucas', 'Marta', 'Nico', 'Paula', 'Raúl', 'Sofía', 'Teo', 'Vera', 'Inés', 'Gael', 'Félix', 'Alba', 'Óscar'];
const LETTERS = 'ABCDEFGILMNOPRSTV';
const WRITE = 90000, AFTER = 10000, REVIEW = 25000, SCORES = 7000, ROUNDS = 5;

export default class Basta extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Stop!', min: 1, max: 10, botFill: 3, players: '1-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.letters = shuffle(LETTERS.split('')); this.round = 0;
    this.startRound();
  }
  startRound() {
    this.round++; this.letter = this.letters[this.round - 1];
    for (const p of this.players) { p.ans = CATS.map(() => ''); p.veto = {}; p.got = null; }
    this.stopper = null; this.setPhase('write', WRITE);
    this.msg = msg('bs.letter', { l: this.letter, n: this.round, of: ROUNDS });
    this.clearBots(); this.planBots(this.players, 15000, 60000);
  }
  filled(p) { return p.ans.filter(Boolean).length; }
  stop(p) {
    this.stopper = p.id; this.msg = msg('bs.stop', { name: p.name });
    this.deadline = Math.min(this.deadline, this.now + AFTER);
    // bots still thinking hurry up and write what they have before time runs out
    this.planBots(this.players.filter(q => q.bot && q !== p && this.filled(q) < CATS.length), 800, AFTER - 1500);
  }
  valid(p, k) {
    const a = norm(p.ans[k]); if (!a) return false;
    const L = norm(this.letter);
    if (!a.startsWith(L)) return false;
    const voters = this.players.filter(x => !x.bot && x !== p).length;
    const no = this.players.filter(x => x !== p && x.veto[`${p.id}:${k}`]).length;
    return !(voters && no > voters / 2);
  }
  review() { this.setPhase('review', REVIEW); this.clearBots(); this.msg = msg('bs.review'); }
  score() {
    for (const p of this.players) p.got = CATS.map(() => 0);
    CATS.forEach((c, k) => {
      const ok = this.players.filter(p => this.valid(p, k));
      for (const p of ok) {
        const same = ok.filter(o => norm(o.ans[k]) === norm(p.ans[k])).length;
        p.got[k] = ok.length === 1 ? 20 : same > 1 ? 5 : 10;
      }
    });
    for (const p of this.players) { p.round = p.got.reduce((a, b) => a + b, 0); p.score += p.round; }
    const top = this.players.slice().sort((a, b) => b.round - a.round)[0];
    this.setPhase('scores', SCORES); this.msg = msg('bs.best', { name: top.name, n: top.round });
  }
  timeout() {
    if (this.phase === 'write') return this.review();
    if (this.phase === 'review') return this.score();
    if (this.phase === 'scores') return this.round >= ROUNDS ? this.finish('bs.win') : this.startRound();
  }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over) return;
    if (this.phase === 'write' && m.a === 'fill') { const k = m.k | 0; if (k >= 0 && k < CATS.length) p.ans[k] = String(m.v || '').trim().slice(0, 30); return; }
    if (this.phase === 'write' && m.a === 'stop') {
      if (this.filled(p) < CATS.length) return { error: 'bs.fillAll' };
      if (!this.stopper) this.stop(p);
      return { push: true };
    }
    if (this.phase === 'review' && m.a === 'veto') { const key = `${m.pid}:${m.k | 0}`; if (m.pid !== pid) p.veto[key] = !p.veto[key]; return; }
    if (this.phase === 'review' && m.a === 'ready') { p.ready = true; if (this.players.filter(x => !x.bot).every(x => x.ready)) { for (const x of this.players) x.ready = false; this.score(); } return { push: true }; }
  }
  botAct(b) {
    if (this.phase !== 'write') return;
    const L = norm(this.letter), lang = this.lang;
    CATS.forEach((c, k) => {
      if (b.ans[k] || Math.random() < 0.3) return;
      const opts = c === 'name' ? NAMES.filter(n => norm(n).startsWith(L)) : WORDS.filter(e => e[1] === c && norm(word(e, lang)).startsWith(L)).map(e => word(e, lang));
      if (opts.length) b.ans[k] = opts[Math.floor(Math.random() * opts.length)];
    });
    if (this.filled(b) === CATS.length && !this.stopper) this.stop(b);
  }
  table() { return this.players.map(p => ({ id: p.id, ans: p.ans, ok: p.ans.map((_, k) => this.valid(p, k)), got: p.got })); }
  publicState() {
    const open = this.phase === 'review' || this.phase === 'scores' || this.over;
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), filled: this.filled(p), round: p.round || 0 })), letter: this.letter, round: this.round, rounds: ROUNDS, cats: CATS,
      stopper: this.stopper, table: open ? this.table() : null, turnId: null };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    return { ...this.base(), myTurn: this.phase === 'write' || this.phase === 'review', turnName: '', letter: this.letter, round: this.round, rounds: ROUNDS, cats: CATS, ans: p.ans, score: p.score,
      stopped: !!this.stopper, veto: p.veto, me: p.id, table: this.phase === 'review' || this.phase === 'scores' ? this.table() : null, ready: !!p.ready, key: `${this.round}:${this.phase}` };
  }
}
