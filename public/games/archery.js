// Archery: a target at 30 metres and a breeze that changes with every arrow. Aim on your phone (or by holding
// the phone up like a bow), allow for the wind, and loose. Ten rings, 10 in the middle. Two ends of three
// arrows each; the highest total wins, then the most 10s.
import { msg, pub, gauss, clamp } from './common.js';

export const FACE = 0.61, ARROWS = 6, PER_END = 3; // target radius in metres
export const ringOf = (x, y) => { const d = Math.hypot(x, y); return d > FACE ? 0 : Math.min(10, 10 - Math.floor(d / (FACE / 10))); };

export default class Archery {
  static meta = { cat: 'sports', tag: 'motion', name: 'Archery', min: 1, max: 8, botFill: 2, players: '1-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, tens: 0, arrows: [] }));
    this.turn = 0; this.shotId = 0; this.shot = null; this.inEnd = 0;
    this.over = false; this.winner = null;
    this.newWind();
    this.msg = msg('ar.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  // wind in m/s across the range (− from the right, + from the left) and a little up/down gust
  newWind() { this.wind = { x: +(gauss() * 2.2).toFixed(1), y: +(gauss() * 0.6).toFixed(1) }; }
  drift() { return { x: this.wind.x * 0.09, y: this.wind.y * 0.07 }; }

  shoot(x, y) {
    const p = this.cur, d = this.drift();
    const hx = clamp(x, -1.2, 1.2) + d.x + gauss() * 0.05, hy = clamp(y, -1.2, 1.2) + d.y + gauss() * 0.05;
    const pts = ringOf(hx, hy);
    p.score += pts; if (pts === 10) p.tens++;
    p.arrows.push({ x: +hx.toFixed(3), y: +hy.toFixed(3), pts });
    this.shot = { pid: p.id, x: hx, y: hy, pts, id: ++this.shotId };
    this.msg = msg(pts === 10 ? 'ar.ten' : pts ? 'ar.hit' : 'ar.miss', { name: p.name, n: pts });
    this.pause = true; this.until = Date.now() + 2300;
  }
  advance() {
    this.pause = false; this.newWind();
    // each archer shoots their three arrows of the end, then the next archer steps up
    this.inEnd++;
    if (this.inEnd >= PER_END) { this.inEnd = 0; this.turn = (this.turn + 1) % this.players.length; }
    if (this.players.every(p => p.arrows.length >= ARROWS)) return this.finish();
    this.msg = msg('ar.turn', { name: this.cur.name, n: this.cur.arrows.length + 1, of: ARROWS });
  }
  finish() {
    const sorted = this.players.slice().sort((a, b) => b.score - a.score || b.tens - a.tens), w = sorted[0];
    const tie = sorted[1] && sorted[1].score === w.score && sorted[1].tens === w.tens;
    this.over = true; this.winner = tie ? null : this.players.indexOf(w);
    this.msg = this.players.length === 1 ? msg('ar.solo', { n: w.score }) : tie ? msg('draw') : msg('ar.win', { name: w.name, n: w.score });
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'shoot' || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return { error: 'e.illegal' };
    this.shoot(m.x, m.y);
  }

  // bots read the wind fairly well, with a shaky hand
  botToAct() { if (this.over) return null; if (this.pause) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.pause ? Math.max(150, this.until - Date.now()) : 1500; }
  botStep() {
    if (this.pause) { if (Date.now() >= this.until) this.advance(); return; }
    const d = this.drift();
    this.shoot(-d.x * (0.7 + Math.random() * 0.5) + gauss() * 0.24, -d.y * (0.7 + Math.random() * 0.5) + gauss() * 0.24);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, tens: p.tens, arrows: p.arrows })), turnId: this.pause ? null : this.cur.id, turn: this.turn, wind: this.wind, shot: this.shot,
      arrows: ARROWS, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, wind: this.wind, score: p.score, arrows: p.arrows, of: ARROWS, shotId: this.shotId,
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
