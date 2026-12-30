// Horse race: tap as fast as you can, every tap pushes your horse forward. First past the post wins.
// Real time; the computer's horses gallop at a steady pace with a bit of luck.
import { msg, pub } from './common.js';

export const TRACK = 100;  // distance to the finish
const PER_TAP = 1.25;       // distance per tap
const MAX_RATE = 14;        // taps per second counted, so a stuck finger does not win

export default class Horses {
  static meta = { cat: 'party', tag: 'upTo10', name: 'Horse Race', min: 1, max: 10, botFill: 4, players: '1-10' };

  constructor(seats) {
    this.players = seats.map((s, i) => ({ ...s, x: 0, v: 0, place: null, lane: i, rate: 6.5 + Math.random() * 2.2, budget: 0 }));
    this.phase = 'count'; this.timer = 3.5; this.t = 0; this.finished = 0;
    this.over = false; this.winner = null;
    this.msg = msg('hr.ready');
  }

  tick(dt) {
    if (this.over) return;
    if (this.phase === 'count') {
      const before = Math.ceil(this.timer);
      this.timer -= dt;
      if (Math.ceil(this.timer) !== before) this.phoneDirty = true;
      if (this.timer <= 0) { this.phase = 'run'; this.msg = msg('hr.go'); this.phoneDirty = true; }
      return;
    }
    if (this.phase === 'end') { this.timer -= dt; if (this.timer <= 0) this.over = true; return; }
    this.t += dt;
    for (const p of this.players) {
      p.budget = Math.min(MAX_RATE, p.budget + MAX_RATE * dt);
      if (p.bot && p.place == null) {
        const rate = p.rate * (1 + 0.25 * Math.sin(this.t * 1.3 + p.lane));
        if (Math.random() < rate * dt) this.step(p);
      }
      p.v *= Math.pow(0.05, dt);
    }
  }
  step(p) {
    if (p.place != null || this.phase !== 'run' || p.budget < 1) return;
    p.budget -= 1;
    p.x = Math.min(TRACK, p.x + PER_TAP); p.v += PER_TAP;
    if (p.x >= TRACK) {
      p.place = ++this.finished;
      this.phoneDirty = true;
      if (p.place === 1) { this.winner = this.players.indexOf(p); this.msg = msg('hr.win', { name: p.name, s: this.t.toFixed(1) }); }
      const humans = this.players.filter(x => !x.bot);
      if (this.players.every(x => x.place != null) || (humans.length && humans.every(x => x.place != null)) || this.finished >= 3) {
        this.phase = 'end'; this.timer = 2.5;
      }
    }
  }

  action(pid, m) {
    const p = this.players.find(x => x.id === pid);
    if (!p || m.a !== 'tap') return;
    const n = Math.max(1, Math.min(4, m.n | 0)); // taps can arrive bundled
    for (let k = 0; k < n; k++) this.step(p);
  }

  botToAct() { return null; }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), x: +p.x.toFixed(2), v: +p.v.toFixed(2), place: p.place, lane: p.lane })), phase: this.phase, count: Math.ceil(this.timer), t: this.t, track: TRACK, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: this.phase === 'run' && p.place == null, turnName: p.name, phase: this.phase, count: Math.ceil(this.timer), place: p.place, over: this.over, winner: this.winner, msg: this.msg };
  }
}
