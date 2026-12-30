// Snakes and Ladders (from the Indian game Moksha Patam, centuries old). Roll and climb to square 100:
// ladders lift you, snakes slide you back. You need the exact roll to finish; too much and you bounce back.
import { msg, pub, rnd } from './common.js';

export const JUMPS = { 4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91, 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78 };
export const GOAL = 100;

export default class Snakes {
  static meta = { cat: 'dice', tag: 'ancient', name: 'Snakes and Ladders', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, pos: 0 }));
    this.turn = 0; this.die = 1; this.rollId = 0; this.last = null;
    this.over = false; this.winner = null;
    this.msg = msg('sl.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }

  roll() {
    const p = this.cur, d = this.die = 1 + rnd(6); this.rollId++;
    let to = p.pos + d, bounce = false;
    if (to > GOAL) { to = GOAL - (to - GOAL); bounce = true; }
    const path = [p.pos, to], jump = JUMPS[to];
    if (jump) path.push(jump);
    this.last = { pid: p.id, path, kind: jump ? (jump > to ? 'ladder' : 'snake') : bounce ? 'bounce' : null, die: d };
    p.pos = jump || to;
    if (p.pos === GOAL) { this.over = true; this.winner = this.turn; this.msg = msg('sl.win', { name: p.name }); return; }
    this.msg = msg(jump ? (jump > to ? 'sl.ladder' : 'sl.snake') : 'sl.moved', { name: p.name, d, n: p.pos });
    // a six rolls again
    if (d !== 6) this.turn = (this.turn + 1) % this.players.length;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'roll') return { error: 'e.illegal' };
    this.roll();
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.last?.path.length > 2 ? 1900 : 1200; }
  botStep() { this.roll(); }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), pos: p.pos })), turnId: this.cur.id, turn: this.turn, die: this.die, rollId: this.rollId, last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, pos: p.pos, die: this.die, rollId: this.rollId, last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
}
