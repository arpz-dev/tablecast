// Backgammon: two sides of 15 checkers race round 24 points and bear off. White (w) moves from point 24 down to
// 1, black (b) from 1 up to 24. A lone checker (a blot) can be hit and sent to the bar; it must come back in
// before anything else moves. You must use as many dice as you can (and the larger one if only one fits).
// Doubles move four times. Teams take turns on their side's moves.
import { msg, pub, rnd, Sides } from './common.js';

const START = { 23: 2, 12: 5, 7: 3, 5: 5 }; // white's start, by index (index 0 = point 1); black mirrors it
const dir = s => s === 'w' ? -1 : 1;
const other = s => s === 'w' ? 'b' : 'w';

export default class Backgammon {
  static meta = { cat: 'board', tag: 'ancient', name: 'Backgammon', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['w', 'b']);
    this.players = this.sides.players;
    this.pts = Array(24).fill(0); // + white, - black
    for (const [i, n] of Object.entries(START)) { this.pts[i] = n; this.pts[23 - i] = -n; }
    this.bar = { w: 0, b: 0 }; this.off = { w: 0, b: 0 };
    this.side = Math.random() < 0.5 ? 'w' : 'b';
    this.dice = []; this.rolled = null; this.rollId = 0; this.moveId = 0; this.last = null;
    this.over = false; this.winner = null;
    this.msg = msg('bg.first', { name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }

  count(s, i) { const v = this.pts[i]; return s === 'w' ? Math.max(0, v) : Math.max(0, -v); }
  homeAll(s, st = this) { if (st.bar[s]) return false; for (let i = 0; i < 24; i++) { const own = s === 'w' ? st.pts[i] > 0 : st.pts[i] < 0; if (own && (s === 'w' ? i > 5 : i < 18)) return false; } return true; }

  // one checker move with a die on a given state; returns the new state or null
  step(st, s, from, die) {
    const own = i => s === 'w' ? st.pts[i] > 0 : st.pts[i] < 0;
    if (st.bar[s] && from !== 'bar') return null;
    if (from === 'bar') { if (!st.bar[s]) return null; }
    else if (!own(from)) return null;
    const start = from === 'bar' ? (s === 'w' ? 24 : -1) : from;
    let to = start + dir(s) * die;
    if (to < 0 || to > 23) {
      if (!this.homeAll(s, st)) return null;
      // bearing off: exact, or with a bigger die when no checker sits further back
      const exact = s === 'w' ? to === -1 : to === 24;
      if (!exact) {
        for (let i = 0; i < 24; i++) if (own(i) && (s === 'w' ? i > start : i < start)) return null;
      }
      to = 'off';
    } else {
      const v = st.pts[to];
      if (s === 'w' ? v < -1 : v > 1) return null;
    }
    const n = { pts: st.pts.slice(), bar: { ...st.bar }, off: { ...st.off } };
    if (from === 'bar') n.bar[s]--; else n.pts[from] -= s === 'w' ? 1 : -1;
    let hit = false;
    if (to === 'off') n.off[s]++;
    else {
      if (s === 'w' ? n.pts[to] === -1 : n.pts[to] === 1) { n.pts[to] = 0; n.bar[other(s)]++; hit = true; }
      n.pts[to] += s === 'w' ? 1 : -1;
    }
    return { st: n, to, hit };
  }

  // every way to play the dice: sequences of { from, to, die }, keeping only those that use the most dice
  sequences(st = this, dice = this.dice, s = this.side) {
    const out = [];
    const rec = (st, dice, seq) => {
      let any = false;
      const tried = new Set();
      dice.forEach((d, k) => {
        if (tried.has(d)) return; tried.add(d);
        const froms = st.bar[s] ? ['bar'] : [...Array(24).keys()].filter(i => s === 'w' ? st.pts[i] > 0 : st.pts[i] < 0);
        for (const f of froms) {
          const r = this.step(st, s, f, d); if (!r) continue;
          any = true;
          rec(r.st, dice.filter((_, j) => j !== k), [...seq, { from: f, to: r.to, die: d, hit: r.hit, st: r.st }]);
        }
      });
      if (!any) out.push(seq);
    };
    rec(st, dice, []);
    const most = Math.max(0, ...out.map(q => q.length));
    let best = out.filter(q => q.length === most);
    if (most === 1 && dice.length === 2 && dice[0] !== dice[1]) {
      const big = Math.max(...dice), withBig = best.filter(q => q[0].die === big);
      if (withBig.length) best = withBig;
    }
    return best;
  }
  legal() { if (!this.rolled) return []; const seen = new Map(); for (const q of this.sequences()) if (q[0]) seen.set(`${q[0].from}>${q[0].to}`, q[0]); return [...seen.values()]; }

  roll() {
    const a = 1 + rnd(6), b = 1 + rnd(6);
    this.rolled = [a, b]; this.dice = a === b ? [a, a, a, a] : [a, b]; this.rollId++;
    this.msg = msg('bg.rolled', { name: this.cur.name, a, b });
    if (!this.legal().length) { this.msg = msg('bg.blocked', { name: this.cur.name, a, b }); this.endTurn(); }
  }
  endTurn() { this.sides.advance(this.side); this.side = other(this.side); this.rolled = null; this.dice = []; }

  move(from, to) {
    const m = this.legal().find(x => x.from === from && x.to === to);
    if (!m) return false;
    const s = this.side, r = this.step(this, s, from, m.die);
    Object.assign(this, r.st);
    this.dice.splice(this.dice.indexOf(m.die), 1);
    this.moveId++; this.last = { from, to, side: s, hit: r.hit, id: this.moveId };
    if (this.off[s] === 15) {
      this.over = true; this.winner = s;
      const gammon = this.off[other(s)] === 0;
      this.msg = msg(gammon ? 'bg.gammon' : 'bg.win', { side: s });
      return true;
    }
    this.msg = msg(r.hit ? 'bg.hit' : to === 'off' ? 'bg.off' : 'bg.moved', { name: this.cur.name, n: this.off[s] });
    if (!this.dice.length || !this.legal().length) this.endTurn();
    return true;
  }

  action(pid, m) {
    if (this.over) return;
    const p = this.sides.of(pid);
    if (!p || this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll' && !this.rolled) this.roll();
    else if (m.a === 'move' && this.rolled) { if (!this.move(m.from === 'bar' ? 'bar' : +m.from, m.to === 'off' ? 'off' : +m.to)) return { error: 'e.illegal' }; }
    else return { error: 'e.illegal' };
  }

  // the bot scores every complete way to play the roll and plays the best one, one checker at a time
  evaluate(st, s) {
    const o = other(s), sign = s === 'w' ? 1 : -1;
    let pip = 0, opip = 0, blots = 0, made = 0;
    for (let i = 0; i < 24; i++) {
      const v = st.pts[i] * sign;
      if (v > 0) { pip += v * (s === 'w' ? i + 1 : 24 - i); if (v === 1) { const back = s === 'w' ? i : 23 - i; blots += back > 17 ? 1 : 1.6; } if (v >= 2) made += (s === 'w' ? i < 6 : i > 17) ? 1.6 : 1; }
      else if (v < 0) opip += -v * (o === 'w' ? i + 1 : 24 - i);
    }
    pip += st.bar[s] * 25; opip += st.bar[o] * 25;
    return (opip - pip) * 0.12 - blots * 2.2 + made * 1.4 + st.off[s] * 1.5 + st.bar[o] * 4;
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.rolled ? 750 : 900; }
  botStep() {
    if (!this.rolled) return this.roll();
    if (!this.plan?.length || this.plan.rollId !== this.rollId) {
      let best = null, bestV = -Infinity;
      for (const q of this.sequences()) { const end = q.length ? q[q.length - 1].st : this; const v = this.evaluate(end, this.side) + Math.random() * 0.3; if (v > bestV) { bestV = v; best = q; } }
      this.plan = (best || []).map(({ from, to }) => ({ from, to })); this.plan.rollId = this.rollId;
    }
    const m = this.plan.shift();
    if (!m || !this.move(m.from, m.to)) { const l = this.legal()[0]; if (l) this.move(l.from, l.to); else this.endTurn(); }
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), pts: this.pts, bar: this.bar, off: this.off, side: this.side, turnId: this.cur.id,
      dice: this.dice, rolled: this.rolled, rollId: this.rollId, last: this.last, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.sides.of(pid);
    if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.cur.id === pid;
    return { myTurn: mine, turnName: this.cur.name, side: p.side, pts: this.pts, bar: this.bar, off: this.off, dice: this.dice, rolled: this.rolled, rollId: this.rollId,
      moves: mine ? this.legal().map(({ from, to }) => ({ from, to })) : [], needRoll: mine && !this.rolled, over: this.over, winner: this.winner, msg: this.msg };
  }
}
