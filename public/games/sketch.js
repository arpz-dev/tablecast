// Draw & Guess: one player draws a word on their phone, it appears live on the big screen and everyone else types
// guesses. The faster you guess, the more points; the drawer scores for every player who gets it.
// Blind Drawing is the same game, but the drawer's phone shows nothing of what they draw.
import { msg } from './common.js';
import { Timed } from './party.js';
import { pool, closeness } from './words.js';
import { cleanStroke } from '../pads/ink.js';

const PICK = 12000, DRAW = 80000, REVEAL = 5500, BOT_INK = 14000;
const CATS = ['animal', 'food', 'object', 'place', 'nature', 'job', 'sport'];

export default class Sketch extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Draw & Guess', min: 2, max: 10, botFill: 3, players: '2-10' };
  static blind = false;

  constructor(seats, opts) {
    super(seats, opts);
    this.blind = this.constructor.blind;
    this.deck = pool(this.lang, CATS);
    const n = this.players.length;
    this.turns = n * (n <= 3 ? 2 : 1); this.turnN = 0; this.drawerIdx = -1;
    this.strokes = []; this.live = null; this.chat = []; this.inkId = 0;
    this.nextTurn();
  }
  get drawer() { return this.players[this.drawerIdx]; }
  guessers() { return this.players.filter(p => p !== this.drawer); }
  draw3() { if (this.deck.length < 3) this.deck.push(...pool(this.lang, CATS)); return this.deck.splice(0, 3); }

  nextTurn() {
    if (this.turnN >= this.turns) return this.finish('sk.win');
    this.drawerIdx = this.turnN % this.players.length; this.turnN++;
    this.choices = this.draw3(); this.word = null;
    this.strokes = []; this.live = null; this.chat = []; this.inkId++;
    for (const p of this.players) { p.got = false; p.gain = 0; }
    this.clearBots();
    this.setPhase('pick', PICK);
    this.msg = msg('sk.picking', { name: this.drawer.name });
    if (this.drawer.bot) this.drawer.botAt = this.now + 1500 + Math.random() * 1500;
  }
  choose(i) {
    this.word = this.choices[i] || this.choices[0];
    this.setPhase('draw', DRAW); this.t0 = this.now;
    this.msg = msg('sk.drawing', { name: this.drawer.name });
    this.clearBots();
    if (this.drawer.bot) { this.strokes = [{ e: this.word.emoji }]; this.inkId++; }
    // bots guess: some get it (sooner when a bot draws, as its emoji fills in), the rest try a wrong word or two
    for (const b of this.guessers()) if (b.bot) b.botAt = this.now + (this.drawer.bot ? 5000 : 9000) + Math.random() * 40000;
  }
  reveal() {
    this.clearBots(); this.live = null;
    this.setPhase('reveal', REVEAL);
    const n = this.guessers().filter(p => p.got).length;
    this.msg = msg(n ? 'sk.was' : 'sk.nobody', { w: this.word.w, n });
  }
  timeout() {
    if (this.phase === 'pick') this.choose(Math.floor(Math.random() * 3));
    else if (this.phase === 'draw') this.reveal();
    else if (this.phase === 'reveal') this.nextTurn();
  }

  guess(p, text) {
    if (p === this.drawer || p.got || this.phase !== 'draw') return;
    const c = closeness(text, this.word.w);
    if (c === 'yes') {
      const frac = Math.min(1, (this.now - this.t0) / DRAW);
      const pts = Math.max(3, Math.round(10 - 7 * frac));
      p.got = true; p.gain = pts; p.score += pts; this.drawer.score += 2; this.drawer.gain += 2;
      this.chat.push({ name: p.name, color: p.color, ok: true });
      this.msg = msg('sk.got', { name: p.name, n: pts });
      if (this.guessers().every(x => x.got)) this.reveal();
      return { push: true };
    }
    this.chat.push({ name: p.name, color: p.color, text: String(text).slice(0, 30), close: c === 'close' });
    if (this.chat.length > 30) this.chat.shift();
    return c === 'close' ? { error: 'sk.close' } : null;
  }

  action(pid, m) {
    const p = this.of(pid); if (!p || this.over) return;
    if (m.a === 'choose') { if (this.phase !== 'pick' || p !== this.drawer) return { error: 'e.wait' }; this.choose(m.i | 0); return; }
    if (m.a === 'guess') return this.guess(p, m.text);
    if (p !== this.drawer || this.phase !== 'draw') return;
    if (m.a === 'ink') {
      const s = cleanStroke(m.s); if (!s || s.e) return;
      if (m.live) this.live = s; else { this.live = null; if (this.strokes.length < 400) this.strokes.push(s); }
      this.inkId++;
    } else if (m.a === 'undo') { this.strokes.pop(); this.live = null; this.inkId++; }
    else if (m.a === 'clear') { this.strokes = []; this.live = null; this.inkId++; }
  }

  botAct(b) {
    if (this.phase === 'pick' && b === this.drawer) return this.choose(Math.floor(Math.random() * 3));
    if (this.phase !== 'draw' || b === this.drawer || b.got) return;
    const sees = this.drawer.bot ? 0.85 : 0.6;
    if (Math.random() < sees) this.guess(b, this.word.w);
    else { this.guess(b, this.deck[Math.floor(Math.random() * this.deck.length)]?.w || '?'); b.botAt = this.now + 6000 + Math.random() * 15000; }
  }

  // the word with some letters shown as time runs out
  mask() {
    if (!this.word) return '';
    const w = this.word.w, frac = this.phase === 'draw' ? (this.now - this.t0) / DRAW : 0;
    const show = frac > 0.75 ? 2 : frac > 0.5 ? 1 : 0, letters = [...w].map((c, i) => [c, i]).filter(([c]) => c !== ' ');
    const keep = new Set(); for (let k = 0; k < show && k < letters.length - 1; k++) keep.add(letters[(k * 7 + 3) % letters.length][1]);
    return [...w].map((c, i) => c === ' ' ? ' ' : keep.has(i) ? c : '_').join('');
  }
  publicState() {
    const shown = this.phase === 'reveal' || this.over;
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), got: p.got, gain: p.gain })), drawer: this.drawerIdx, turnId: this.drawer?.id,
      strokes: this.strokes, live: this.live, inkId: this.inkId, botInk: this.drawer?.bot ? Math.min(1, (this.now - (this.t0 || 0)) / BOT_INK) : 1,
      chat: this.chat.slice(-8), mask: this.mask(), letters: this.word ? this.word.w.length : 0, word: shown && this.word ? this.word.w : null, emoji: shown && this.word ? this.word.emoji : null,
      blind: this.blind, turn: this.turnN, turns: this.turns };
  }
  phonePublic() { const s = this.publicState(); delete s.strokes; delete s.live; return s; }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    const drawing = p === this.drawer;
    return { ...this.base(), role: drawing ? 'draw' : 'guess', myTurn: !this.over && (drawing ? this.phase !== 'reveal' : this.phase === 'draw' && !p.got), turnName: this.drawer?.name,
      choices: drawing && this.phase === 'pick' ? this.choices.map(c => ({ w: c.w, emoji: c.emoji })) : null,
      word: this.word && (drawing || p.got || this.phase === 'reveal') ? this.word.w : null, mask: this.mask(), got: p.got, gain: p.gain, score: p.score, blind: this.blind, turnKey: this.turnN };
  }
}

export class Blind extends Sketch {
  static meta = { cat: 'words', tag: 'new', name: 'Blind Drawing', min: 2, max: 10, botFill: 3, players: '2-10' };
  static blind = true;
}
