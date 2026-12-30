// Truth or Bluff: a strange question that only one player knows the answer to. Everyone else invents a believable
// fake. Then the detective hunts the fakes one at a time: each fake caught is a point in the pot, and they can stop
// and bank whenever they like - but pick the true answer and the pot is lost (and the truth-teller scores).
// Fakes that are never caught score for whoever wrote them.
import { msg, shuffle } from './common.js';
import { Timed } from './party.js';
import { norm } from './words.js';
import { QUESTIONS } from './bluffdata.js';

const WRITE = 70000, HUNT = 60000, REVEAL = 7000;

export default class Bluff extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Truth or Bluff', min: 3, max: 10, botFill: 4, players: '3-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.qs = shuffle((QUESTIONS[this.lang] || QUESTIONS.en).slice());
    this.rounds = Math.min(this.qs.length, this.players.length <= 4 ? this.players.length * 2 : this.players.length); this.round = 0;
    this.startRound();
  }
  get det() { return this.players[(this.round - 1) % this.players.length]; }
  startRound() {
    this.round++; const [q, truth, decoys] = this.qs[this.round - 1];
    this.q = q; this.truth = truth; this.decoys = shuffle(decoys.slice());
    const others = this.players.filter(p => p !== this.det);
    this.teller = others[Math.floor(Math.random() * others.length)];
    for (const p of this.players) { p.text = null; p.auto = false; }
    this.answers = null; this.pot = 0; this.picked = [];
    this.setPhase('write', WRITE); this.msg = msg('bf.write', { name: this.det.name });
    this.clearBots(); this.planBots(others, 3000, 12000);
  }
  submit(p, text) {
    if (p === this.det || p.text) return;
    if (p !== this.teller && norm(text) === norm(this.truth)) return { error: 'bf.isTrue' };
    p.text = text.slice(0, 60);
    if (this.players.every(x => x === this.det || x.text)) this.startHunt();
    return { push: true };
  }
  startHunt() {
    for (const p of this.players) if (p !== this.det && !p.text) { p.text = p === this.teller ? this.truth : this.decoys.pop() || '…'; p.auto = true; }
    this.answers = shuffle(this.players.filter(p => p !== this.det).map(p => ({ by: p.id, text: p.text, truth: p === this.teller, out: false })));
    this.setPhase('hunt', HUNT); this.msg = msg('bf.hunt', { name: this.det.name }); this.clearBots();
    if (this.det.bot) this.det.botAt = this.now + 3000 + Math.random() * 3000;
  }
  fish(i) {
    const a = this.answers[i]; if (!a || a.out) return;
    a.out = true; this.picked.push(i);
    if (a.truth) { this.pot = 0; this.teller.score += 2; return this.endRound('bf.caughtTruth'); }
    this.pot++;
    if (this.answers.every(x => x.truth || x.out)) { this.pot += 2; return this.endRound('bf.allFakes'); }
    this.msg = msg('bf.fake', { name: this.det.name, n: this.pot });
    if (this.det.bot) this.det.botAt = this.now + 2500 + Math.random() * 2500;
  }
  endRound(key) {
    this.det.score += this.pot;
    for (const a of this.answers) if (!a.truth && !a.out) this.of(a.by).score++;
    this.setPhase('reveal', REVEAL); this.clearBots();
    this.msg = msg(key, { name: this.det.name, n: this.pot, w: this.truth });
  }
  timeout() {
    if (this.phase === 'write') this.startHunt();
    else if (this.phase === 'hunt') this.endRound('bf.banked');
    else if (this.round >= this.rounds) this.finish('bf.win');
    else this.startRound();
  }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over) return;
    if (this.phase === 'write' && m.a === 'write') { const v = String(m.text || '').trim(); return v ? this.submit(p, p === this.teller ? this.truth : v) : null; }
    if (this.phase === 'hunt' && p === this.det) {
      if (m.a === 'fish') return void this.fish(m.i | 0);
      if (m.a === 'bank' && this.pot > 0) return void this.endRound('bf.banked');
    }
  }
  botAct(b) {
    if (this.phase === 'write') return void this.submit(b, b === this.teller ? this.truth : this.decoys.pop() || '…');
    if (this.phase === 'hunt' && b === this.det) {
      const left = this.answers.map((a, i) => [a, i]).filter(([a]) => !a.out);
      if (this.pot > 0 && Math.random() < 0.15 + 0.5 / left.length) return this.endRound('bf.banked');
      this.fish(left[Math.floor(Math.random() * left.length)][1]);
    }
  }
  publicState() {
    const shown = this.phase === 'reveal' || this.over;
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), wrote: !!p.text })), round: this.round, rounds: this.rounds, det: this.players.indexOf(this.det), turnId: this.det.id,
      q: this.q, pot: this.pot, truth: shown ? this.truth : null,
      answers: this.answers ? this.answers.map(a => ({ text: a.text, out: a.out, truth: (a.out || shown) && a.truth, by: a.out || shown ? this.of(a.by).name : null })) : null };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const det = p === this.det;
    return { ...this.base(), myTurn: (this.phase === 'write' && !det && !p.text) || (this.phase === 'hunt' && det), turnName: this.det.name, det, teller: p === this.teller, q: this.q,
      truth: p === this.teller ? this.truth : null, wrote: p.text, pot: this.pot, score: p.score,
      answers: det && this.answers ? this.answers.map(a => ({ text: a.text, out: a.out, truth: a.out && a.truth })) : null, key: `${this.round}:${this.phase}:${!!p.text}` };
  }
}
