// Farkle (also called Ten Thousand / Diez mil): roll six dice, set aside scoring dice and roll the rest, or bank
// the turn's points. A roll with nothing that scores loses the whole turn. Score all six and you roll all six
// again. 1 = 100, 5 = 50, three of a kind = face × 100 (three 1s = 1000), four, five and six of a kind double
// each time, a 1-6 straight = 1500, three pairs = 750. First to 5000.
import { msg, pub, rnd } from './common.js';

export const GOAL = 5000;

// best score using every die in `dice`, or 0 if some die does not score
export function scoreAll(dice) {
  if (!dice.length) return 0;
  const c = [0, 0, 0, 0, 0, 0, 0]; dice.forEach(d => c[d]++);
  if (dice.length === 6 && c.slice(1).every(x => x === 1)) return 1500;
  if (dice.length === 6 && c.filter(x => x === 2).length === 3) return 750;
  let s = 0;
  for (let f = 1; f <= 6; f++) {
    let n = c[f];
    if (n >= 3) { s += (f === 1 ? 1000 : f * 100) * 2 ** (n - 3); n = 0; }
    if (f === 1) s += n * 100; else if (f === 5) s += n * 50; else if (n) return 0;
  }
  return s;
}
// the best scoring subset of a roll (for "does this roll score at all?" and the bots)
export function bestKeep(dice) {
  let best = { idx: [], pts: 0 };
  for (let mask = 1; mask < 1 << dice.length; mask++) {
    const idx = dice.map((_, i) => i).filter(i => mask >> i & 1), p = scoreAll(idx.map(i => dice[i]));
    if (p > best.pts || (p === best.pts && p && idx.length < best.idx.length)) best = { idx, pts: p };
  }
  return best;
}

export default class Farkle {
  static meta = { cat: 'dice', tag: 'upTo10', name: 'Farkle', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0 }));
    this.turn = 0; this.turns = 0;
    this.over = false; this.winner = null; this.rollId = 0;
    this.startTurn();
    this.msg = msg('fk.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  startTurn() { this.pot = 0; this.dice = []; this.kept = []; this.free = 6; this.farkle = false; }
  nextTurn() {
    this.turn = (this.turn + 1) % this.players.length; this.turns++;
    // alone you have 15 turns to reach the goal
    if (this.players.length === 1 && this.turns >= 15) { this.over = true; this.winner = null; this.msg = msg('fk.solo', { n: this.cur.score }); return; }
    this.startTurn();
  }

  // set aside the chosen dice of the current roll, then roll the rest (or all six on "hot dice")
  keep(sel) {
    if (!this.dice.length) return 0;
    if (!sel?.length) return 0;
    if (new Set(sel).size !== sel.length || sel.some(i => !(i >= 0 && i < this.dice.length))) return -1;
    const pts = scoreAll(sel.map(i => this.dice[i]));
    if (!pts) return -1;
    this.pot += pts; this.kept.push(...sel.map(i => this.dice[i]));
    this.free = this.dice.length - sel.length || 6;
    if (this.free === 6) this.kept = [];
    this.dice = [];
    return pts;
  }
  roll(sel) {
    if (this.dice.length) { if (this.keep(sel) <= 0) return false; }
    this.dice = Array.from({ length: this.free }, () => 1 + rnd(6)); this.rollId++;
    if (!bestKeep(this.dice).pts) {
      this.farkle = true;
      this.msg = msg('fk.farkle', { name: this.cur.name, n: this.pot });
      this.lostTurn = { id: this.rollId };
      this.pause = true;
      return true;
    }
    this.msg = msg('fk.rolled', { name: this.cur.name, n: this.pot });
    return true;
  }
  bank(sel) {
    if (this.dice.length && this.keep(sel) <= 0) return false;
    if (!this.pot) return false;
    const p = this.cur; p.score += this.pot;
    this.msg = msg('fk.bank', { name: p.name, n: this.pot, total: p.score });
    if (p.score >= GOAL) { this.over = true; this.winner = this.turn; this.msg = msg('fk.win', { name: p.name, n: p.score }); return true; }
    this.nextTurn();
    return true;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    const sel = Array.isArray(m.keep) ? m.keep.map(Number) : [];
    const ok = m.a === 'roll' ? this.roll(sel) : m.a === 'bank' ? this.bank(sel) : false;
    if (!ok) return { error: 'fk.pick' };
  }

  // bots keep their best dice and roll on while they have 3+ dice to throw and less than 400 at stake
  botToAct() { if (this.over) return null; return this.pause ? 'clock' : this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? 2200 : 1200; }
  botStep() {
    if (this.pause) { this.pause = false; this.nextTurn(); return; }
    if (!this.dice.length) return this.roll([]);
    const k = bestKeep(this.dice);
    const left = this.dice.length - k.idx.length || 6, pot = this.pot + k.pts;
    const need = GOAL - this.cur.score;
    if (pot >= need || (left <= 2 && pot >= 300) || (left === 3 && pot >= 450) || pot >= 700) this.bank(k.idx);
    else this.roll(k.idx);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score })), turnId: this.pause ? null : this.cur.id, turn: this.turn, dice: this.dice, kept: this.kept, pot: this.pot, farkle: this.farkle,
      rollId: this.rollId, goal: GOAL, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, dice: this.dice, kept: this.kept, pot: this.pot, score: p.score, goal: GOAL, rollId: this.rollId, farkle: this.farkle,
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
