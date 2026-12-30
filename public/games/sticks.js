// Pick-up Sticks: 25 sticks dropped in a heap. On your turn pick one and lift it out with a steady hand (with motion
// controls: keep the phone still). Sticks with others lying on top are risky. Move another stick and your turn is
// over; lift it cleanly and it is yours - its colour's points - and you go again. Most points when the heap is gone.
// Alone: clear as much as you can; three slips and it's over.
import { msg, pub, clamp } from './common.js';

export const KINDS = [{ c: '#15151f', pts: 20 }, { c: '#2563eb', pts: 10 }, { c: '#e11d48', pts: 5 }, { c: '#16a34a', pts: 3 }, { c: '#f59e0b', pts: 2 }];
const MIX = [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4];
const LEN = 5.2;

const cross = (a, b) => {
  const seg = s => [s.x - Math.cos(s.a) * LEN / 2, s.z - Math.sin(s.a) * LEN / 2, s.x + Math.cos(s.a) * LEN / 2, s.z + Math.sin(s.a) * LEN / 2];
  const [x1, y1, x2, y2] = seg(a), [x3, y3, x4, y4] = seg(b);
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(d) < 1e-9) return false;
  const u = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, v = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  return u > 0 && u < 1 && v > 0 && v < 1;
};

export default class Sticks {
  static meta = { cat: 'board', tag: 'motion', name: 'Pick-up Sticks', min: 1, max: 6, botFill: 2, players: '1-6' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0, slips: 0 }));
    const order = MIX.map((k, i) => [k, Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    this.sticks = order.map((k, i) => { const r = Math.sqrt(Math.random()) * 1.6, t = Math.random() * Math.PI * 2; return { id: i, k, x: Math.cos(t) * r, z: Math.sin(t) * r * 0.8, a: Math.random() * Math.PI, o: i, on: true }; });
    this.turn = 0; this.last = null; this.over = false; this.winner = null;
    this.msg = msg('st.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  get solo() { return this.players.length === 1; }
  live() { return this.sticks.filter(s => s.on); }
  // how many sticks lie on top of / under this one
  load(s) { let above = 0, below = 0; for (const o of this.live()) if (o !== s && cross(s, o)) { if (o.o > s.o) above++; else below++; } return { above, below }; }
  risk(s) { const { above, below } = this.load(s); return clamp(0.03 + above * 0.16 + below * 0.025, 0, 0.9); }
  pull(id, steady) {
    const s = this.sticks[id], p = this.cur;
    const shaky = 1.5 - clamp(steady ?? 0.6, 0, 1) * 1.1;
    const slip = Math.random() < this.risk(s) * shaky;
    this.last = { id, ok: !slip, by: this.turn, n: (this.last?.n || 0) + 1 };
    if (slip) {
      p.slips++; this.msg = msg('st.slip', { name: p.name });
      if (this.solo && p.slips >= 3) return this.end();
      if (!this.solo) this.turn = (this.turn + 1) % this.players.length;
      return;
    }
    s.on = false; p.score += KINDS[s.k].pts;
    this.msg = msg('st.got', { name: p.name, n: KINDS[s.k].pts, total: p.score });
    if (!this.live().length) this.end();
  }
  end() {
    this.over = true;
    if (this.solo) { this.winner = 0; this.msg = msg('st.solo', { n: this.players[0].score }); return; }
    const best = Math.max(...this.players.map(p => p.score)), w = this.players.filter(p => p.score === best);
    this.winner = w.length === 1 ? this.players.indexOf(w[0]) : null;
    this.msg = w.length === 1 ? msg('st.win', { name: w[0].name, n: best }) : msg('draw');
  }
  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'pull' || !this.sticks[m.id]?.on) return { error: 'e.illegal' };
    this.pull(m.id | 0, +m.steady);
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1600 + Math.random() * 900; }
  botStep() {
    const opts = this.live().map(s => ({ s, v: KINDS[s.k].pts * (1 - this.risk(s)) - this.risk(s) * 8 + Math.random() * 2 })).sort((a, b) => b.v - a.v);
    this.pull(opts[0].s.id, 0.45 + Math.random() * 0.5);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), score: p.score, slips: p.slips })), sticks: this.sticks.map(s => ({ id: s.id, k: s.k, x: s.x, z: s.z, a: s.a, o: s.o, on: s.on })), turn: this.turn, turnId: this.over ? null : this.cur.id, last: this.last,
      over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, score: p.score, slips: p.slips, solo: this.solo,
      sticks: this.sticks.map(s => ({ id: s.id, k: s.k, x: s.x, z: s.z, a: s.a, o: s.o, on: s.on, risk: s.on ? +this.risk(s).toFixed(2) : 0 })), over: this.over, winner: this.winner, msg: this.msg };
  }
}
