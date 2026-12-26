// Battleship: two fleets hidden on 10x10 seas. Fire at the rival's sea; a hit lets your side fire again.
// Fleets are placed at random (ships never touch). Each side's fleet is only shown on its own players' phones.
import { msg, pub, Sides, rnd, shuffle } from './common.js';

export const N = 10;
const FLEET = [5, 4, 3, 3, 2];
const other = s => s === 'a' ? 'b' : 'a';

function placeFleet() {
  for (;;) {
    const taken = new Set(), ships = [];
    let ok = true;
    for (const len of FLEET) {
      let placed = false;
      for (let tries = 0; tries < 200 && !placed; tries++) {
        const h = Math.random() < 0.5, r = rnd(h ? N : N - len + 1), c = rnd(h ? N - len + 1 : N);
        const cells = Array.from({ length: len }, (_, k) => h ? r * N + c + k : (r + k) * N + c);
        // no overlap and no touching (including diagonals)
        const clash = cells.some(i => { const ri = Math.floor(i / N), ci = i % N;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = ri + dr, cc = ci + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && taken.has(rr * N + cc)) return true; } return false; });
        if (clash) continue;
        cells.forEach(i => taken.add(i)); ships.push({ len, cells, h, hits: 0 }); placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
}

export default class Battleship {
  static meta = { cat: 'board', name: 'Sea Battle', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.fleet = { a: placeFleet(), b: placeFleet() };
    this.shots = { a: new Array(N * N).fill(null), b: new Array(N * N).fill(null) }; // shots fired BY a side
    this.side = Math.random() < 0.5 ? 'a' : 'b';
    this.over = false; this.winner = null;
    this.last = null; this.shotId = 0;
    this.msg = msg('bs.first', { name: this.cur.name });
  }

  get cur() { return this.sides.current(this.side); }
  shipAt(side, i) { return this.fleet[side].find(s => s.cells.includes(i)); }
  sunk(side) { return this.fleet[side].filter(s => s.hits === s.len); }

  fire(i) {
    const p = this.cur, target = other(this.side), ship = this.shipAt(target, i);
    let result = 'miss';
    if (ship) { ship.hits++; result = ship.hits === ship.len ? 'sunk' : 'hit'; }
    this.shots[this.side][i] = ship ? 'hit' : 'miss';
    if (result === 'sunk') {
      // the water around a sunk ship cannot hold another one: mark it
      for (const c of ship.cells) { const r = Math.floor(c / N), cc = c % N;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, c2 = cc + dc; const j = rr * N + c2;
          if (rr >= 0 && rr < N && c2 >= 0 && c2 < N && !this.shots[this.side][j]) this.shots[this.side][j] = 'near'; } }
    }
    this.last = { side: this.side, i, result, len: ship?.len || 0 }; this.shotId++;
    this.sides.advance(this.side);
    if (this.sunk(target).length === FLEET.length) {
      this.over = true; this.winner = this.side;
      this.msg = msg('bs.win', { name: this.sides.team(this.side).map(x => x.name).join(' & ') });
      return;
    }
    if (result === 'miss') { this.side = target; this.msg = msg('bs.miss', { name: p.name }); }
    else this.msg = msg(result === 'sunk' ? 'bs.sunk' : 'bs.hit', { name: p.name, n: ship.len });
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'fire' || !(m.i >= 0 && m.i < N * N) || this.shots[this.side][m.i]) return { error: 'e.illegal' };
    this.fire(m.i);
  }

  // ---- computer player: hunt in a checkerboard pattern, then finish off wounded ships ----
  botTarget() {
    const shots = this.shots[this.side], free = i => i >= 0 && i < N * N && !shots[i];
    const target = other(this.side);
    const open = [];
    for (let i = 0; i < N * N; i++) if (shots[i] === 'hit' && this.shipAt(target, i).hits < this.shipAt(target, i).len) open.push(i);
    if (open.length) {
      // work on one wounded ship at a time (ships never touch, so its hits are the ones next to each other)
      const first = this.shipAt(target, open[0]);
      open.splice(0, open.length, ...open.filter(i => this.shipAt(target, i) === first));
      const cand = [];
      if (open.length > 1) {
        const horiz = Math.floor(open[0] / N) === Math.floor(open[1] / N);
        const sorted = open.slice().sort((a, b) => a - b);
        const step = horiz ? 1 : N, lo = sorted[0] - step, hi = sorted[sorted.length - 1] + step;
        if (free(lo) && (!horiz || Math.floor(lo / N) === Math.floor(sorted[0] / N))) cand.push(lo);
        if (free(hi) && (!horiz || Math.floor(hi / N) === Math.floor(sorted[0] / N))) cand.push(hi);
      }
      if (!cand.length) for (const i of open) for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const r = Math.floor(i / N) + dr, c = i % N + dc;
        if (r >= 0 && r < N && c >= 0 && c < N && free(r * N + c)) cand.push(r * N + c);
      }
      if (cand.length) return cand[rnd(cand.length)];
    }
    const parity = [], any = [];
    for (let i = 0; i < N * N; i++) if (!shots[i]) { any.push(i); if ((Math.floor(i / N) + i % N) % 2 === 0) parity.push(i); }
    const pool = parity.length ? parity : any;
    return shuffle(pool)[0];
  }

  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1500; }
  botStep() { this.fire(this.botTarget()); }

  publicState() {
    const sunkShips = side => (this.over ? this.fleet[side] : this.sunk(side)).map(s => ({ cells: s.cells, h: s.h, len: s.len, sunk: s.hits === s.len }));
    return {
      players: this.players.map(p => ({ ...pub(p), side: p.side })), side: this.side, turnId: this.cur.id,
      shots: this.shots, ships: { a: sunkShips('a'), b: sunkShips('b') }, left: { a: FLEET.length - this.sunk('a').length, b: FLEET.length - this.sunk('b').length },
      last: this.last, shotId: this.shotId, over: this.over, winner: this.winner, msg: this.msg,
    };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const mine = me.side, opp = other(mine);
    return {
      side: mine, myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name,
      myShots: this.shots[mine], theirShots: this.shots[opp],
      fleet: this.fleet[mine].map(s => ({ cells: s.cells, len: s.len, sunk: s.hits === s.len })),
      enemySunk: this.sunk(opp).map(s => ({ cells: s.cells })), left: FLEET.length - this.sunk(opp).length,
      last: this.last, over: this.over, winner: this.winner, msg: this.msg, teammates: this.sides.team(mine).map(p => p.name),
    };
  }
}
