// Broken Telephone with drawings: everyone starts with a secret word and draws it; the drawing passes to the next
// player, who writes what they think it is; that guess passes on to be drawn, and so on round the table. At the end
// every chain is shown from start to finish on the big screen. A guess that matches what was drawn scores for both
// the artist and the guesser.
import { msg } from './common.js';
import { Timed } from './party.js';
import { pool, closeness, lookup, WORDS } from './words.js';
import { cleanStroke } from '../pads/ink.js';

const DRAW = 75000, WRITE = 35000, ITEM = 3800;

export default class Telephone extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Broken Telephone', min: 3, max: 10, botFill: 4, players: '3-10' };

  constructor(seats, opts) {
    super(seats, opts);
    const n = this.players.length;
    this.steps = Math.min(n, 8);
    const words = pool(this.lang, ['animal', 'food', 'object', 'place', 'nature', 'job', 'sport', 'action']);
    // chain k: [{ kind: 'word'|'draw'|'text', by, text?, ink? }]
    this.chains = this.players.map((p, k) => [{ kind: 'word', by: null, text: words[k].w, emoji: words[k].emoji }]);
    this.step = 0; this.startStep();
  }
  get n() { return this.players.length; }
  kind(step = this.step) { return step % 2 ? 'text' : 'draw'; }
  chainOf(i, step = this.step) { return ((i - step) % this.n + this.n) % this.n; }
  promptFor(i) { const c = this.chains[this.chainOf(i)]; return c[c.length - 1]; }

  startStep() {
    for (const p of this.players) { p.done = false; p.work = []; }
    this.setPhase(this.kind(), this.kind() === 'draw' ? DRAW : WRITE);
    this.msg = msg(this.kind() === 'draw' ? 'tp.draw' : 'tp.write', { n: this.step + 1, of: this.steps });
    this.clearBots(); this.planBots(this.players, 4000, this.kind() === 'draw' ? 14000 : 9000);
  }
  submit(p, entry) {
    if (p.done) return;
    const i = this.players.indexOf(p);
    this.chains[this.chainOf(i)].push({ ...entry, by: i });
    p.done = true; p.botAt = null;
    if (!this.ending && this.players.every(x => x.done)) this.endStep();
  }
  endStep() {
    this.ending = true;
    for (const p of this.players) if (!p.done) this.submit(p, this.kind() === 'draw' ? { kind: 'draw', ink: p.work.length ? p.work : [{ e: '❓' }] } : { kind: 'text', text: '???' });
    this.ending = false;
    this.step++;
    if (this.step < this.steps) return this.startStep();
    this.score();
    this.showC = 0; this.showI = 0; this.setPhase('show', ITEM);
    this.msg = msg('tp.show', { name: this.players[0].name });
  }
  // a text that matches the word or text the drawing before it was made from
  score() {
    for (const c of this.chains) for (let k = 2; k < c.length; k++) {
      if (c[k].kind !== 'text') continue;
      if (closeness(c[k].text, c[k - 2].text) === 'yes') { c[k].hit = true; this.players[c[k].by].score += 2; this.players[c[k - 1].by].score += 2; }
    }
  }
  timeout() {
    if (this.phase !== 'show') return this.endStep();
    this.showI++;
    if (this.showI >= this.chains[this.showC].length) {
      this.showI = 0; this.showC++;
      if (this.showC >= this.chains.length) return this.finish('tp.win');
      this.msg = msg('tp.show', { name: this.players[this.showC].name });
    }
    this.setPhase('show', this.showI === 0 ? ITEM : ITEM + 600);
  }

  action(pid, m) {
    const p = this.of(pid); if (!p || this.over || p.done) return;
    if (this.phase === 'draw') {
      if (m.a === 'ink' && !m.live) { const s = cleanStroke(m.s); if (s && !s.e && p.work.length < 300) p.work.push(s); return; }
      if (m.a === 'undo') { p.work.pop(); return; }
      if (m.a === 'clear') { p.work = []; return; }
      if (m.a === 'done') { if (!p.work.length) return { error: 'tp.empty' }; this.submit(p, { kind: 'draw', ink: p.work }); return { push: true }; }
    }
    if (this.phase === 'text' && m.a === 'text') { const v = String(m.text || '').trim().slice(0, 40); if (v) this.submit(p, { kind: 'text', text: v }); return { push: true }; }
  }

  botAct(b) {
    const prompt = this.promptFor(this.players.indexOf(b));
    if (this.phase === 'draw') {
      const e = lookup(prompt.text, this.lang)?.emoji || (Math.random() < 0.5 ? WORDS[Math.floor(Math.random() * WORDS.length)][0] : '❓');
      this.submit(b, { kind: 'draw', ink: [{ e }] });
    } else if (this.phase === 'text') {
      const e = prompt.ink?.[0]?.e, hit = e && WORDS.find(w => w[0] === e);
      const guess = hit && Math.random() < 0.8 ? lookup(hit[{ es: 2, en: 3, fr: 4, pt: 5, it: 6 }[this.lang] ?? 3], this.lang)?.w : pool(this.lang)[0].w;
      this.submit(b, { kind: 'text', text: guess || '?' });
    }
  }

  publicState() {
    const showing = this.phase === 'show' || this.over;
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), done: !!p.done })), step: this.step, steps: this.steps, kind: this.kind(),
      show: showing && !this.over ? { c: this.showC, i: this.showI, items: this.chains[this.showC].slice(0, this.showI + 1).map(x => ({ ...x, by: x.by == null ? null : this.players[x.by].name })) } : null, turnId: null };
  }
  phonePublic() { const s = this.publicState(); if (s.show) s.show = { c: s.show.c, i: s.show.i }; return s; }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const i = this.players.indexOf(p), playing = this.phase === 'draw' || this.phase === 'text';
    const prompt = playing ? this.promptFor(i) : null;
    return { ...this.base(), myTurn: playing && !p.done, turnName: '', done: !!p.done, score: p.score, step: this.step, steps: this.steps,
      prompt: prompt ? (prompt.kind === 'draw' ? { ink: prompt.ink } : { text: prompt.text }) : null, key: `${this.step}:${this.phase}` };
  }
}
