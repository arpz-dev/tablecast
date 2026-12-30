// Shut the Box: tiles 1 to 9 stand open. Roll two dice (one once the open tiles add up to 6 or less) and shut
// any tiles that add up to the roll. When no tiles fit, your turn is over and what is still open counts against
// you. Shut them all and you score 0. Three rounds; the lowest total wins.
import { msg, pub, rnd } from './common.js';

export const ROUNDS = 3;

// every set of open tiles adding up to n
export function combos(open, n) {
  const out = [], tiles = open.map((v, i) => v ? i + 1 : 0).filter(Boolean);
  const rec = (k, left, cur) => { if (!left) { out.push(cur); return; } for (let j = k; j < tiles.length; j++) if (tiles[j] <= left) rec(j + 1, left - tiles[j], [...cur, tiles[j]]); };
  rec(0, n, []);
  return out;
}

export default class ShutBox {
  static meta = { cat: 'dice', tag: 'upTo10', name: 'Shut the Box', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, total: 0, rounds: [] }));
    this.turn = 0; this.round = 1; this.rollId = 0;
    this.over = false; this.winner = null;
    this.startTurn();
    this.msg = msg('sb.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  get openSum() { return this.open.reduce((a, v, i) => a + (v ? i + 1 : 0), 0); }
  startTurn() { this.open = Array(9).fill(true); this.dice = []; this.sum = 0; }

  roll() {
    const one = this.openSum <= 6;
    this.dice = one ? [1 + rnd(6)] : [1 + rnd(6), 1 + rnd(6)]; this.rollId++;
    this.sum = this.dice.reduce((a, b) => a + b, 0);
    if (!combos(this.open, this.sum).length) { this.endTurn(); return; }
    this.msg = msg('sb.rolled', { name: this.cur.name, n: this.sum });
  }
  shut(tiles) {
    const t = [...new Set(tiles.map(Number))];
    if (t.reduce((a, b) => a + b, 0) !== this.sum || t.some(x => !this.open[x - 1])) return false;
    for (const x of t) this.open[x - 1] = false;
    this.dice = []; this.sum = 0;
    if (!this.openSum) { this.endTurn(true); return true; }
    this.msg = msg('sb.shut', { name: this.cur.name, t: t.join(' + ') });
    return true;
  }
  endTurn(shutAll = false) {
    const p = this.cur, pts = this.openSum;
    p.total += pts; p.rounds.push(pts);
    this.msg = msg(shutAll ? 'sb.closed' : 'sb.stuck', { name: p.name, n: pts, roll: this.sum });
    this.pause = true; this.showOpen = this.open.slice();
  }
  advance() {
    this.pause = false;
    this.turn = (this.turn + 1) % this.players.length;
    if (this.turn === 0) this.round++;
    if (this.round > ROUNDS) {
      const best = Math.min(...this.players.map(p => p.total)), top = this.players.filter(p => p.total === best);
      this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
      this.msg = this.players.length === 1 ? msg('sb.solo', { n: best }) : top.length === 1 ? msg('sb.win', { name: top[0].name, n: best }) : msg('draw');
      return;
    }
    this.startTurn();
    this.msg = msg('sb.turn', { name: this.cur.name, r: this.round });
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll' && !this.sum) this.roll();
    else if (m.a === 'shut' && this.sum && Array.isArray(m.tiles)) { if (!this.shut(m.tiles)) return { error: 'sb.bad' }; }
    else return { error: 'e.illegal' };
  }

  // bots shut the combination that leaves the most ways to go on (big tiles first, as players usually do)
  botToAct() { if (this.over) return null; return this.pause ? 'clock' : this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? 2400 : 1000; }
  botStep() {
    if (this.pause) return this.advance();
    if (!this.sum) return this.roll();
    const c = combos(this.open, this.sum).sort((a, b) => a.length - b.length || Math.max(...b) - Math.max(...a));
    this.shut(c[0]);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), total: p.total, rounds: p.rounds })), turnId: this.pause ? null : this.cur.id, turn: this.turn, round: this.round, rounds: ROUNDS,
      open: this.pause ? this.showOpen : this.open, dice: this.dice, sum: this.sum, rollId: this.rollId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && !this.pause && this.cur.id === pid;
    return { myTurn: mine, turnName: this.cur.name, open: this.open, dice: this.dice, sum: this.sum, rollId: this.rollId, total: p.total, round: this.round, rounds: ROUNDS,
      needRoll: mine && !this.sum, over: this.over, winner: this.winner, msg: this.msg };
  }
}
