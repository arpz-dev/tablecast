// Tile Rummy: 106 tiles, numbers 1 to 13 in four colours (twice) and two jokers. Make groups (the same number in
// different colours, 3 or 4) and runs (3 or more in a row of one colour) and lay them on the table. Your first
// lay-down must add up to 30 or more; after that you may also add tiles to any set on the table. Lay nothing and you
// draw a tile. First to empty their rack wins; if the pool runs dry and nobody can play, the lowest rack wins.
import { msg, pub, rnd, shuffle } from './common.js';

// a tile is { id, n: 1..13 (0 = joker), c: 0..3 }
export function arrange(tiles) {
  if (tiles.length < 3) return null;
  const real = tiles.filter(t => t.n), jokers = tiles.filter(t => !t.n);
  // group: one number, all colours different, at most four
  if (tiles.length <= 4 && real.length && real.every(t => t.n === real[0].n) && new Set(real.map(t => t.c)).size === real.length)
    return { kind: 'group', tiles: [...real.sort((a, b) => a.c - b.c), ...jokers], vals: tiles.map(() => real[0].n) };
  // run: one colour, numbers in a row, jokers fill the gaps and then the ends
  if (!real.length || !real.every(t => t.c === real[0].c)) return null;
  const ns = real.map(t => t.n).sort((a, b) => a - b);
  if (new Set(ns).size !== ns.length) return null;
  const lo = ns[0], hi = ns[ns.length - 1], gaps = hi - lo + 1 - ns.length;
  if (gaps > jokers.length || tiles.length > 13) return null;
  let extra = jokers.length - gaps, start = lo, end = hi;
  while (extra > 0) { if (end < 13) end++; else start--; extra--; }
  if (start < 1) return null;
  const byN = Object.fromEntries(real.map(t => [t.n, t])), js = [...jokers], out = [], vals = [];
  for (let n = start; n <= end; n++) { out.push(byN[n] || js.pop()); vals.push(n); }
  return { kind: 'run', tiles: out, vals };
}
const points = set => set.vals.reduce((a, b) => a + b, 0);

export default class Tiles {
  static meta = { cat: 'board', tag: 'new', name: 'Tile Rummy', min: 2, max: 4, botFill: 3, players: '2-4' };
  constructor(seats) {
    let id = 0; const pool = [];
    for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) pool.push({ id: id++, n, c });
    pool.push({ id: id++, n: 0, c: 0 }, { id: id++, n: 0, c: 3 });
    this.pool = shuffle(pool);
    this.players = seats.map(s => ({ ...s, rack: this.pool.splice(0, 14), melded: false }));
    this.table = []; this.turn = rnd(this.players.length); this.passes = 0; this.over = false; this.winner = null; this.moveId = 0;
    this.begin();
    this.msg = msg('tr.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  begin() { const p = this.cur; this.snap = { rack: p.rack.slice(), table: this.table.map(s => ({ ...s, tiles: s.tiles.slice() })) }; this.laid = 0; this.touched = false; }
  undo() { const p = this.cur; p.rack = this.snap.rack.slice(); this.table = this.snap.table.map(s => ({ ...s, tiles: s.tiles.slice() })); this.laid = 0; this.touched = false; this.moveId++; }
  take(p, ids) {
    const tiles = ids.map(i => p.rack.find(t => t.id === i));
    if (!ids.length || tiles.some(t => !t) || new Set(ids).size !== ids.length) return null;
    return tiles;
  }
  lay(p, ids) {
    const tiles = this.take(p, ids); if (!tiles) return { error: 'e.illegal' };
    const set = arrange(tiles); if (!set) return { error: 'tr.bad' };
    p.rack = p.rack.filter(t => !ids.includes(t.id));
    this.table.push({ ...set, fresh: true }); this.laid += points(set); this.touched = true; this.moveId++;
    this.msg = msg('tr.lay', { name: p.name });
  }
  add(p, ids, k) {
    if (!p.melded) return { error: 'tr.meldFirst' };
    const tiles = this.take(p, ids), set = this.table[k]; if (!tiles || !set) return { error: 'e.illegal' };
    const next = arrange([...set.tiles, ...tiles]); if (!next) return { error: 'tr.bad' };
    p.rack = p.rack.filter(t => !ids.includes(t.id));
    this.table[k] = { ...next, fresh: true }; this.touched = true; this.moveId++;
    this.msg = msg('tr.add', { name: p.name });
  }
  finish(p) {
    if (!this.touched) return this.drawTile(p);
    if (!p.melded && this.laid < 30) return { error: 'tr.need30' };
    p.melded = true; this.passes = 0;
    if (!p.rack.length) { this.over = true; this.winner = this.turn; this.msg = msg('tr.win', { name: p.name }); return; }
    this.msg = msg('tr.done', { name: p.name, n: p.rack.length });
    this.next();
  }
  drawTile(p) {
    if (this.touched) this.undo();
    const t = this.pool.pop();
    if (t) { p.rack.push(t); this.passes = 0; this.msg = msg('tr.draw', { name: p.name }); }
    else {
      this.passes++; this.msg = msg('tr.pass', { name: p.name });
      if (this.passes >= this.players.length) {
        const val = q => q.rack.reduce((a, t) => a + (t.n || 30), 0);
        const best = this.players.reduce((a, q) => val(q) < val(a) ? q : a);
        this.over = true; this.winner = this.players.indexOf(best); this.msg = msg('tr.dry', { name: best.name }); return;
      }
    }
    this.next();
  }
  next() { for (const s of this.table) s.fresh = false; this.turn = (this.turn + 1) % this.players.length; this.moveId++; this.begin(); }

  action(pid, m) {
    if (this.over) return;
    const p = this.cur; if (p.id !== pid) return { error: 'e.notTurn' };
    const ids = Array.isArray(m.ids) ? m.ids.map(Number) : [];
    if (m.a === 'lay') return this.lay(p, ids);
    if (m.a === 'add') return this.add(p, ids, m.k | 0);
    if (m.a === 'undo') return this.undo();
    if (m.a === 'end') return this.finish(p);
    if (m.a === 'draw') return this.drawTile(p);
    return { error: 'e.illegal' };
  }

  // bots: lay every group and run they can find (enough for 30 the first time), then add single tiles to the table
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1300; }
  botStep() {
    const p = this.cur, found = [];
    let rack = p.rack.filter(t => t.n);
    const pull = ts => { const ids = ts.map(t => t.id); rack = rack.filter(t => !ids.includes(t.id)); return ts; };
    for (let n = 13; n >= 1; n--) { const by = []; for (const t of rack) if (t.n === n && !by.some(b => b.c === t.c)) by.push(t); if (by.length >= 3) found.push(pull(by)); }
    for (let c = 0; c < 4; c++) {
      const ts = rack.filter(t => t.c === c).sort((a, b) => a.n - b.n); let run = [];
      for (const t of ts) { if (run.length && t.n === run[run.length - 1].n) continue; if (run.length && t.n !== run[run.length - 1].n + 1) { if (run.length >= 3) found.push(pull(run)); run = []; } run.push(t); }
      if (run.length >= 3) found.push(pull(run));
    }
    const total = found.reduce((a, s) => a + s.reduce((x, t) => x + t.n, 0), 0);
    if (!p.melded && total < 30) return this.drawTile(p);
    for (const s of found) this.lay(p, s.map(t => t.id));
    if (p.melded || this.touched) {
      p.melded = p.melded || this.laid >= 30;
      if (p.melded) for (const t of p.rack.slice()) for (let k = 0; k < this.table.length; k++) if (arrange([...this.table[k].tiles, t])) { this.add(p, [t.id], k); break; }
    }
    this.finish(p);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), tiles: p.rack.length, melded: p.melded })), turnId: this.cur.id, turn: this.turn,
      table: this.table.map(s => ({ tiles: s.tiles.map(t => [t.n, t.c]), fresh: !!s.fresh })), pool: this.pool.length, moveId: this.moveId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.cur.id === pid;
    return { myTurn: mine, turnName: this.cur.name, rack: p.rack.slice().sort((a, b) => a.c - b.c || a.n - b.n), table: this.table.map(s => s.tiles.map(t => [t.n, t.c])),
      melded: p.melded, laid: mine ? this.laid : 0, touched: mine && this.touched, pool: this.pool.length, over: this.over, winner: this.winner, msg: this.msg };
  }
}
