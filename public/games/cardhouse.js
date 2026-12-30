// House of Cards: build a five-storey card castle together, one card per turn: lean two cards into a tent, lay a
// flat card across the tents, and so on up. Each card needs a steady hand (with motion controls: keep the phone
// still) and the higher you go the more it wobbles. Whoever brings it down loses; finish it and everyone wins.
// Alone: see how high you get.
import { msg, pub, clamp } from './common.js';

export const LEVELS = 5;
// the order cards are placed in: per level, tents (two leaning cards each) left to right, then the flat cards on top
export const PLAN = (() => {
  const out = [];
  for (let l = 0; l < LEVELS; l++) {
    const tents = LEVELS - l;
    for (let k = 0; k < tents; k++) { out.push({ l, kind: 'lean', k, side: -1 }); out.push({ l, kind: 'lean', k, side: 1 }); }
    if (l < LEVELS - 1) for (let k = 0; k < tents - 1; k++) out.push({ l, kind: 'flat', k });
  }
  return out;
})();

export default class CardHouse {
  static meta = { cat: 'board', tag: 'motion', name: 'House of Cards', min: 1, max: 10, botFill: 2, players: '1-10' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, placed: 0 }));
    this.n = 0; this.turn = 0; this.wobble = 0; this.fell = false; this.last = null;
    this.over = false; this.winner = null; this.loser = null;
    this.msg = msg('ch2.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  get solo() { return this.players.length === 1; }
  risk() { const step = PLAN[Math.min(this.n, PLAN.length - 1)]; return clamp(0.006 + step.l * 0.012 + (step.kind === 'lean' && step.side === 1 ? 0.018 : 0.004) + this.wobble, 0, 0.8); }
  place(steady) {
    const p = this.cur, shaky = 1.5 - clamp(steady ?? 0.6, 0, 1) * 1.1;
    const fall = Math.random() < this.risk() * shaky;
    this.last = { n: this.n, by: this.turn, fell: fall, id: (this.last?.id || 0) + 1 };
    if (fall) {
      this.fell = true; this.over = true; this.loser = this.turn;
      if (this.solo) { this.winner = 0; this.msg = msg('ch2.soloEnd', { n: this.n }); }
      else { this.winner = null; this.msg = msg('ch2.fell', { name: p.name }); }
      return;
    }
    this.n++; p.placed++; this.wobble += 0.002 * shaky;
    if (this.n >= PLAN.length) { this.over = true; this.winner = null; this.msg = msg('ch2.done'); return; }
    this.msg = msg('ch2.placed', { name: p.name, n: this.n, of: PLAN.length });
    if (!this.solo) this.turn = (this.turn + 1) % this.players.length;
  }
  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'place') return { error: 'e.illegal' };
    this.place(+m.steady);
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1500 + Math.random() * 800; }
  botStep() { this.place(0.55 + Math.random() * 0.45); }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), placed: p.placed })), n: this.n, total: PLAN.length, turn: this.turn, turnId: this.over ? null : this.cur.id, last: this.last, fell: this.fell,
      level: PLAN[Math.min(this.n, PLAN.length - 1)].l + 1, over: this.over, winner: this.winner, loser: this.loser, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const step = PLAN[Math.min(this.n, PLAN.length - 1)];
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, n: this.n, total: PLAN.length, kind: step.kind, level: step.l + 1, risk: +this.risk().toFixed(2), placed: p.placed, over: this.over, winner: this.winner, msg: this.msg };
  }
}
