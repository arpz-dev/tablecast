// Hoops: the fairground basketball challenge. Everyone takes 10 shots, in turns, from spots around the arc;
// the far spots are worth 3. A shot is an aim (-1 left .. 1 right) and a power (0..1); each spot has its ideal
// power, and the phone tells you if you were short or long.
import { msg, pub, clamp, gauss } from './common.js';

export const SPOTS = [{ d: 3, a: 0 }, { d: 4, a: -0.6 }, { d: 4, a: 0.6 }, { d: 5.2, a: -1.1 }, { d: 5.2, a: 0.3 }, { d: 6.8, a: 0 }, { d: 6.8, a: -0.8 }, { d: 6.8, a: 0.9 }, { d: 5.2, a: 1.1 }, { d: 3.5, a: -0.3 }];
export const ideal = d => 0.3 + d * 0.075;
const SHOTS = SPOTS.length, WAIT = 1900;

export default class Hoops {
  static meta = { cat: 'sports', tag: 'motion', name: 'Hoops', min: 1, max: 8, botFill: 1, players: '1-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, made: 0, shots: 0, streak: 0 }));
    this.turn = 0; this.shotId = 0; this.last = null; this.readyAt = 0;
    this.over = false; this.winner = null;
    this.msg = msg('hp.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  spot(p = this.cur) { return SPOTS[p.shots % SHOTS]; }

  shoot(aim, power) {
    const p = this.cur, sp = this.spot(p), want = ideal(sp.d);
    const long = (power - want) / 0.07, side = aim / 0.16, e = Math.hypot(long, side);
    const result = e < 0.45 ? 'swish' : e < 1 ? 'in' : e < 1.6 ? 'rim' : 'miss';
    const inn = result === 'swish' || result === 'in';
    const pts = inn ? (sp.d > 6 ? 3 : 2) + (p.streak >= 2 ? 1 : 0) : 0;
    p.shots++; p.score += pts; if (inn) { p.made++; p.streak++; } else p.streak = 0;
    this.shotId++;
    this.last = { pid: p.id, spot: sp, aim, power, long, side, result, pts, id: this.shotId };
    this.msg = msg('hp.' + result, { name: p.name, n: pts });
    this.readyAt = Date.now() + WAIT;
    if (this.players.every(x => x.shots >= SHOTS)) {
      const best = Math.max(...this.players.map(x => x.score)), top = this.players.filter(x => x.score === best);
      this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
      this.msg = top.length === 1 ? msg('hp.win', { name: top[0].name, n: best }) : msg('draw');
      return;
    }
    this.turn = (this.turn + 1) % this.players.length;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (Date.now() < this.readyAt) return { error: 'e.wait' };
    if (m.a !== 'shoot' || !Number.isFinite(m.aim) || !Number.isFinite(m.power)) return { error: 'e.illegal' };
    this.shoot(clamp(m.aim, -1, 1), clamp(m.power, 0, 1));
  }

  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return Math.max(700, this.readyAt - Date.now() + 600); }
  botStep() { const want = ideal(this.spot().d); this.shoot(clamp(gauss() * 0.13, -1, 1), clamp(want + gauss() * 0.065, 0, 1)); }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, made: p.made, shots: p.shots, streak: p.streak })), turn: this.turn, turnId: this.cur.id, spot: this.spot(), shots: SHOTS,
      last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const mine = this.last?.pid === pid ? this.last : null;
    return { myTurn: !this.over && this.cur.id === pid, readyIn: Math.max(0, this.readyAt - Date.now()), turnName: this.cur.name, score: p.score, made: p.made, shots: p.shots, total: SHOTS,
      spot: this.spot(p), streak: p.streak, mine, over: this.over, winner: this.winner, msg: this.msg };
  }
}
