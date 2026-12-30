// Pig: roll a die as many times as you like and add it to your turn total; bank it whenever you want.
// Roll a 1 and the turn total is lost. First to 100 wins.
import { msg, pub, rnd } from './common.js';

export const GOAL = 100;

export default class Pig {
  static meta = { cat: 'dice', tag: 'upTo10', name: 'Pig', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0 }));
    this.turn = 0; this.pot = 0; this.die = 1; this.rollId = 0; this.rolls = 0; this.bust = false;
    this.over = false; this.winner = null;
    this.msg = msg('pig.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  nextTurn() { this.turn = (this.turn + 1) % this.players.length; this.pot = 0; this.rolls = 0; }

  roll() {
    const p = this.cur;
    this.die = 1 + rnd(6); this.rollId++; this.rolls++;
    if (this.die === 1) {
      this.bust = true;
      this.msg = msg('pig.bust', { name: p.name, n: this.pot });
      this.nextTurn();
      return;
    }
    this.bust = false;
    this.pot += this.die;
    this.msg = msg('pig.roll', { name: p.name, d: this.die, n: this.pot });
    if (p.score + this.pot >= GOAL) this.hold();
  }
  hold() {
    const p = this.cur;
    p.score += this.pot;
    if (p.score >= GOAL) { this.over = true; this.winner = this.turn; this.msg = msg('pig.win', { name: p.name, n: p.score }); return; }
    this.msg = msg('pig.hold', { name: p.name, n: this.pot, total: p.score });
    this.bust = false;
    this.nextTurn();
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll') this.roll();
    else if (m.a === 'hold' && this.pot > 0) this.hold();
    else return { error: 'e.illegal' };
  }

  // bank at 20 a turn, more boldly when far behind or when the leader is close to the end
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1000; }
  botStep() {
    const p = this.cur, lead = Math.max(...this.players.filter(x => x !== p).map(x => x.score), 0);
    const want = lead >= 80 ? GOAL - p.score : lead - p.score > 30 ? 25 : 20;
    if (this.pot >= Math.min(want, GOAL - p.score) && this.pot > 0) this.hold(); else this.roll();
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score })), turnId: this.cur.id, turn: this.turn, pot: this.pot, die: this.die, bust: this.bust, rollId: this.rollId, goal: GOAL, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, score: p.score, pot: this.pot, die: this.die, bust: this.bust, rollId: this.rollId, goal: GOAL, canHold: this.pot > 0, over: this.over, winner: this.winner, msg: this.msg };
  }
}
