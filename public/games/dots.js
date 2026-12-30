// Dots and Boxes (France, 1889). Take turns drawing a line between two dots; close a box to claim it and draw again.
// Most boxes wins. Lines: h[r][c] joins (r,c)-(r,c+1), v[r][c] joins (r,c)-(r+1,c). Edge ids: 'h:r:c' / 'v:r:c'.
import { msg, pub, rnd, shuffle } from './common.js';

export default class Dots {
  static meta = { cat: 'board', tag: 'new', name: 'Dots and Boxes', min: 2, max: 6, botFill: 2, players: '1-6' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, boxes: 0 }));
    const n = this.players.length;
    this.R = n <= 2 ? 4 : n <= 4 ? 5 : 6; this.C = this.R + 1;
    this.h = Array.from({ length: this.R + 1 }, () => new Array(this.C).fill(null));
    this.v = Array.from({ length: this.R }, () => new Array(this.C + 1).fill(null));
    this.box = Array.from({ length: this.R }, () => new Array(this.C).fill(null));
    this.turn = 0; this.last = null; this.over = false; this.winner = null;
    this.msg = msg('db.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  edges() {
    const out = [];
    this.h.forEach((row, r) => row.forEach((x, c) => { if (x == null) out.push(`h:${r}:${c}`); }));
    this.v.forEach((row, r) => row.forEach((x, c) => { if (x == null) out.push(`v:${r}:${c}`); }));
    return out;
  }
  sides(r, c) { return (this.h[r][c] != null) + (this.h[r + 1][c] != null) + (this.v[r][c] != null) + (this.v[r][c + 1] != null); }
  boxesOf(id) {
    const [t, r, c] = id.split(':'), R = +r, C = +c;
    return t === 'h' ? [[R - 1, C], [R, C]].filter(([a]) => a >= 0 && a < this.R) : [[R, C - 1], [R, C]].filter(([, b]) => b >= 0 && b < this.C);
  }
  draw(id) {
    const [t, r, c] = id.split(':');
    (t === 'h' ? this.h : this.v)[+r][+c] = this.turn;
    let got = 0;
    for (const [a, b] of this.boxesOf(id)) if (this.sides(a, b) === 4 && this.box[a][b] == null) { this.box[a][b] = this.turn; got++; }
    const p = this.cur; p.boxes += got; this.last = { id, by: this.turn, got };
    if (!this.edges().length) {
      const best = Math.max(...this.players.map(x => x.boxes)), top = this.players.filter(x => x.boxes === best);
      this.over = true; this.winner = top.length === 1 ? this.players.indexOf(top[0]) : null;
      this.msg = top.length === 1 ? msg('db.win', { name: top[0].name, n: best }) : msg('draw');
      return;
    }
    this.msg = got ? msg('db.got', { name: p.name, n: got }) : msg('db.line', { name: p.name });
    if (!got) this.turn = (this.turn + 1) % this.players.length;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'line' || !this.edges().includes(m.id)) return { error: 'e.illegal' };
    this.draw(m.id);
  }

  // take any box on offer; otherwise draw a line that does not give a box away; otherwise give the fewest
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 650; }
  botStep() {
    const es = shuffle(this.edges());
    const gives = id => this.boxesOf(id).filter(([a, b]) => this.sides(a, b) === 2).length;
    const takes = id => this.boxesOf(id).filter(([a, b]) => this.sides(a, b) === 3).length;
    const take = es.find(id => takes(id) > 0);
    if (take) return this.draw(take);
    const safe = es.filter(id => gives(id) === 0);
    if (safe.length) return this.draw(safe[rnd(safe.length)]);
    es.sort((a, b) => gives(a) - gives(b));
    this.draw(es[0]);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), boxes: p.boxes })), R: this.R, C: this.C, h: this.h, v: this.v, box: this.box, turn: this.turn, turnId: this.cur.id, last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const i = this.players.findIndex(x => x.id === pid);
    if (i < 0) return { spectator: true, msg: this.msg };
    return { me: i, myTurn: !this.over && this.turn === i, turnName: this.cur.name, R: this.R, C: this.C, h: this.h, v: this.v, box: this.box, boxes: this.players[i].boxes, colors: this.players.map(p => p.color), last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
}
