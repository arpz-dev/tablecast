// Silly Phrases: a card with a gap is read out; everyone else picks the funniest answer card from their hand, and
// this round's judge chooses the winner without knowing whose it is. First to 5 points.
import { msg, shuffle } from './common.js';
import { Timed } from './party.js';
import { PROMPTS, ANSWERS } from './phrasesdata.js';

const LI = { es: 0, en: 1, fr: 2, pt: 3, it: 4 };
const PICK = 45000, JUDGE = 40000, REVEAL = 6500, HAND = 6, GOAL = 5;

export default class Phrases extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Silly Phrases', min: 3, max: 10, botFill: 4, players: '3-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.li = LI[this.lang] ?? 1;
    this.prompts = shuffle([...PROMPTS.keys()]); this.deck = shuffle([...ANSWERS.keys()]);
    for (const p of this.players) p.hand = [];
    this.round = 0; this.startRound();
  }
  get judge() { return this.players[(this.round - 1) % this.players.length]; }
  draw() { if (!this.deck.length) this.deck = shuffle([...ANSWERS.keys()].filter(i => !this.players.some(p => p.hand.includes(i)))); return this.deck.pop(); }
  startRound() {
    this.round++;
    if (!this.prompts.length) this.prompts = shuffle([...PROMPTS.keys()]);
    this.prompt = this.prompts.pop();
    for (const p of this.players) { while (p.hand.length < HAND) p.hand.push(this.draw()); p.pick = null; }
    this.subs = null; this.best = null;
    this.setPhase('pick', PICK); this.msg = msg('ph.pick', { name: this.judge.name });
    this.clearBots(); this.planBots(this.players.filter(p => p !== this.judge), 2500, 10000);
  }
  text(i) { return ANSWERS[i][this.li]; }
  pick(p, card) {
    if (p === this.judge || p.pick != null || !p.hand.includes(card)) return;
    p.pick = card; p.hand = p.hand.filter(c => c !== card);
    if (this.players.every(x => x === this.judge || x.pick != null)) this.toJudge();
  }
  toJudge() {
    for (const p of this.players) if (p !== this.judge && p.pick == null) this.pick(p, p.hand[Math.floor(Math.random() * p.hand.length)]);
    if (this.phase === 'judge') return;
    this.subs = shuffle(this.players.filter(p => p !== this.judge).map(p => ({ by: p.id, card: p.pick })));
    this.setPhase('judge', JUDGE); this.msg = msg('ph.judge', { name: this.judge.name });
    this.clearBots(); if (this.judge.bot) this.judge.botAt = this.now + 4000 + Math.random() * 4000;
  }
  choose(i) {
    const s = this.subs[i]; if (!s) return;
    const w = this.of(s.by); w.score++; this.best = i;
    this.setPhase('reveal', REVEAL); this.clearBots();
    this.msg = msg('ph.won', { name: w.name, n: w.score });
    if (w.score >= GOAL) { this.finish('ph.win'); }
  }
  timeout() {
    if (this.phase === 'pick') this.toJudge();
    else if (this.phase === 'judge') this.choose(Math.floor(Math.random() * this.subs.length));
    else this.startRound();
  }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over) return;
    if (this.phase === 'pick' && m.a === 'pick') return void this.pick(p, m.card | 0);
    if (this.phase === 'judge' && m.a === 'choose' && p === this.judge) return void this.choose(m.i | 0);
  }
  botAct(b) {
    if (this.phase === 'pick') this.pick(b, b.hand[Math.floor(Math.random() * b.hand.length)]);
    else if (this.phase === 'judge' && b === this.judge) this.choose(Math.floor(Math.random() * this.subs.length));
  }
  fill(card) { const p = PROMPTS[this.prompt][this.li]; return card == null ? p : p.replace('___', '«' + this.text(card) + '»'); }
  publicState() {
    const shown = this.phase === 'reveal' || this.over;
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), picked: p.pick != null })), round: this.round, goal: GOAL, judge: this.players.indexOf(this.judge), turnId: this.judge.id,
      prompt: PROMPTS[this.prompt][this.li],
      subs: this.subs ? this.subs.map((s, i) => ({ text: this.text(s.card), by: shown ? this.of(s.by).name : null, best: i === this.best })) : null };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const judge = p === this.judge;
    return { ...this.base(), myTurn: (this.phase === 'pick' && !judge && p.pick == null) || (this.phase === 'judge' && judge), turnName: this.judge.name, judge, score: p.score,
      prompt: PROMPTS[this.prompt][this.li], hand: p.hand.map(c => ({ c, text: this.text(c) })), picked: p.pick != null ? this.text(p.pick) : null,
      subs: judge && this.subs ? this.subs.map(s => this.text(s.card)) : null, key: `${this.round}:${this.phase}:${p.pick != null}` };
  }
}
