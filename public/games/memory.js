// Memory (pairs): 24 face-down cards, 12 pairs. On your turn flip two; a pair is yours and you go again.
// Most pairs at the end wins. Alone, you play against the clock and count your turns.
import { msg, pub, shuffle, rnd } from './common.js';

export const SYMBOLS = ['🍎', '🐶', '🚀', '⚽', '🎸', '🌵', '🍕', '🦋', '🎈', '🐙', '🌙', '🍩'];
export const COLS = 6, ROWS = 4;
const SHOW = 1600; // ms a wrong pair stays face up

export default class Memory {
  static meta = { cat: 'cards', tag: 'new', name: 'Memory', min: 1, max: 6, botFill: 1, players: '1-6' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, pairs: 0 }));
    this.cards = shuffle([...SYMBOLS.keys(), ...SYMBOLS.keys()]).map(v => ({ v, owner: null }));
    this.turn = 0; this.open = []; this.hideAt = 0; this.turns = 0; this.t0 = Date.now();
    this.seen = new Map(); // what the computer remembers: index -> value
    this.over = false; this.winner = null; this.flipId = 0;
    this.msg = msg('mm.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  solo() { return this.players.length === 1; }

  // hide a wrong pair once it has been on show
  settle() {
    if (this.open.length === 2 && Date.now() >= this.hideAt) {
      this.open = [];
      this.turn = (this.turn + 1) % this.players.length;
      this.msg = msg('mm.turn', { name: this.cur.name });
      return true;
    }
    return false;
  }

  flip(i) {
    const c = this.cards[i], p = this.cur;
    this.open.push(i); this.flipId++;
    // bots forget some of what they see
    for (const k of this.open) if (Math.random() < 0.75) this.seen.set(k, this.cards[k].v);
    if (this.open.length < 2) { this.msg = msg('mm.flip', { name: p.name }); return; }
    this.turns++;
    const [a, b] = this.open;
    if (this.cards[a].v === this.cards[b].v) {
      this.cards[a].owner = this.cards[b].owner = p.id; p.pairs++;
      this.seen.delete(a); this.seen.delete(b);
      this.open = [];
      if (this.cards.every(x => x.owner)) return this.finish();
      this.msg = msg('mm.pair', { name: p.name, sym: SYMBOLS[c.v] });
    } else {
      this.hideAt = Date.now() + SHOW;
      this.msg = msg('mm.miss', { name: p.name });
    }
  }

  finish() {
    this.over = true;
    const best = Math.max(...this.players.map(p => p.pairs));
    const top = this.players.filter(p => p.pairs === best);
    this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
    if (this.solo()) this.msg = msg('mm.solo', { n: this.turns, s: Math.round((Date.now() - this.t0) / 1000) });
    else this.msg = top.length === 1 ? msg('mm.win', { name: top[0].name, n: best }) : msg('mm.tie', { names: top.map(p => p.name).join(' & '), n: best });
  }

  action(pid, m) {
    if (this.over) return;
    this.settle();
    if (this.open.length === 2) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    const c = this.cards[m.i];
    if (m.a !== 'flip' || !c || c.owner || this.open.includes(m.i)) return { error: 'e.illegal' };
    this.flip(m.i);
  }

  botToAct() { if (this.over) return null; if (this.open.length === 2) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.open.length === 2 ? Math.max(100, this.hideAt - Date.now() + 30) : 900; }
  botStep() {
    if (this.open.length === 2) { this.settle(); return; }
    if (!this.cur.bot) return;
    const free = this.cards.map((c, i) => !c.owner && !this.open.includes(i) ? i : -1).filter(i => i >= 0);
    const known = [...this.seen].filter(([i]) => free.includes(i));
    let pick;
    if (this.open.length === 1) {
      const v = this.cards[this.open[0]].v;
      pick = known.find(([i, x]) => x === v && i !== this.open[0])?.[0];
    } else {
      // a pair it remembers both halves of
      for (const [i, v] of known) { const j = known.find(([k, x]) => x === v && k !== i); if (j) { pick = i; break; } }
    }
    if (pick == null) { const unknown = free.filter(i => !this.seen.has(i)); pick = (unknown.length ? unknown : free)[rnd((unknown.length ? unknown : free).length)]; }
    this.flip(pick);
  }

  // face-down cards are sent without their symbol
  board() { return this.cards.map((c, i) => c.owner || this.open.includes(i) ? { v: c.v, owner: c.owner } : { v: null, owner: null }); }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), pairs: p.pairs })), cards: this.board(), open: this.open, turnId: this.cur.id, turns: this.turns, flipId: this.flipId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid && this.open.length < 2, turnName: this.cur.name, cards: this.board(), open: this.open, pairs: p.pairs, over: this.over, winner: this.winner, msg: this.msg };
  }
}
