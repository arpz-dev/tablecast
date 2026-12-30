// Mines (the minesweeper puzzle of 1990s computers), solo or together: everyone digs on the same field at once.
// Numbers say how many mines touch a square. Open every safe square to win; one mine and the field is lost.
// The first square opened is always safe. Points: one per square you open.
import { msg, pub, rnd } from './common.js';

export const W = 12, H = 9, MINES = 18;
const near = i => { const x = i % W, y = Math.floor(i / W), out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if ((dx || dy) && a >= 0 && b >= 0 && a < W && b < H) out.push(b * W + a); } return out; };
export const NEAR = Array.from({ length: W * H }, (_, i) => near(i));

export default class Mines {
  static meta = { cat: 'solo', tag: 'solo', name: 'Mines', min: 1, max: 6, botFill: 0, players: '1-6' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, score: 0 }));
    this.mine = null; this.open = new Array(W * H).fill(false); this.flag = new Array(W * H).fill(null);
    this.num = new Array(W * H).fill(0); this.boom = null; this.started = 0; this.time = 0;
    this.over = false; this.winner = null; this.won = false;
    this.msg = msg('mn.start');
  }
  lay(safe) {
    this.mine = new Array(W * H).fill(false);
    const keep = new Set([safe, ...NEAR[safe]]);
    let n = 0;
    while (n < MINES) { const i = rnd(W * H); if (!this.mine[i] && !keep.has(i)) { this.mine[i] = true; n++; } }
    for (let i = 0; i < W * H; i++) this.num[i] = NEAR[i].filter(j => this.mine[j]).length;
    this.started = Date.now();
  }
  reveal(i, p) {
    if (!this.mine) this.lay(i);
    if (this.open[i] || this.flag[i] != null) return;
    if (this.mine[i]) {
      this.boom = i; this.over = true; this.time = Date.now() - this.started;
      this.msg = msg('mn.boom', { name: p.name });
      return;
    }
    const stack = [i];
    while (stack.length) {
      const k = stack.pop(); if (this.open[k]) continue;
      this.open[k] = true; this.flag[k] = null; p.score++;
      if (this.num[k] === 0) for (const j of NEAR[k]) if (!this.open[j] && !this.mine[j]) stack.push(j);
    }
    if (this.open.filter(Boolean).length === W * H - MINES) {
      this.over = true; this.won = true; this.time = Date.now() - this.started;
      const best = Math.max(...this.players.map(x => x.score));
      this.winner = this.players.length > 1 ? this.players.findIndex(x => x.score === best) : 0;
      this.msg = msg('mn.win', { s: Math.round(this.time / 1000) });
    } else this.msg = msg('mn.dig', { name: p.name, left: W * H - MINES - this.open.filter(Boolean).length });
  }
  // tapping an opened number whose flags are all placed opens the rest around it
  chord(i, p) {
    const around = NEAR[i], flags = around.filter(j => this.flag[j] != null).length;
    if (flags !== this.num[i]) return;
    for (const j of around) if (!this.open[j] && this.flag[j] == null && !this.over) this.reveal(j, p);
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.players.find(x => x.id === pid); if (!p) return;
    const i = Math.floor(m.i); if (!(i >= 0 && i < W * H)) return { error: 'e.illegal' };
    if (m.a === 'dig') { if (this.open[i]) this.chord(i, p); else this.reveal(i, p); return; }
    if (m.a === 'flag' && !this.open[i]) { this.flag[i] = this.flag[i] == null ? this.players.indexOf(p) : null; return; }
    return { error: 'e.illegal' };
  }

  publicState() {
    const showAll = this.over;
    return { players: this.players.map(p => ({ ...pub(p), score: p.score })), W, H, mines: MINES, open: this.open, flag: this.flag,
      num: this.num.map((n, i) => this.open[i] ? n : -1), mine: showAll && this.mine ? this.mine : null, boom: this.boom, won: this.won,
      flags: this.flag.filter(x => x != null).length, turnId: null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const s = this.publicState();
    return { myTurn: !this.over, turnName: '', W, H, open: s.open, flag: s.flag, num: s.num, mine: s.mine, boom: this.boom, won: this.won, flags: s.flags, mines: MINES, score: p.score, me: this.players.indexOf(p), colors: this.players.map(x => x.color), over: this.over, winner: this.winner, msg: this.msg };
  }
}
