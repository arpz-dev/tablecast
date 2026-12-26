// Parcheesi (Spanish parchís rules, 2-4 players)
// Token progress: -1 = home, 0..63 = main track (from its start square), 64..70 = home lane, 71 = goal.
// Messages are sent as { k: key, p: params } and translated on each screen (see public/i18n.js).
const msg = (k, p = {}) => ({ k, p });
const TRACK = 68, GOAL = 71, LAST_TRACK = 63;
const isSafe = abs => [3, 8, 13].includes(abs % 17);
const exitOf = arm => 17 * arm + 13;
const rand6 = () => 1 + Math.floor(Math.random() * 6);

class Parcheesi {
  static meta = { cat: 'board', name: 'Parcheesi', min: 2, max: 4, botFill: 4, players: '2-4', desc: 'The timeless classic: roll a 5 to leave home, capture rivals for 20 bonus steps and bring all four tokens to the goal.' };

  constructor(seats) {
    const arms = seats.length === 2 ? [0, 2] : seats.length === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    this.players = seats.map((s, i) => ({ ...s, arm: arms[i], pieces: [-1, -1, -1, -1] }));
    this.turn = Math.floor(Math.random() * this.players.length);
    this.phase = 'roll';      // roll | move | over
    this.die = null; this.rollId = 0; this.moveId = 0;
    this.sixes = 0; this.bonus = []; this.steps = 0;
    this.lastMoved = null; this.lastMove = null;
    this.msg = msg('first', { name: this.cur.name });
    this.over = false; this.winner = null;
  }
  get cur() { return this.players[this.turn]; }

  abs(pl, p) { return (exitOf(pl.arm) + p) % TRACK; }

  occupants(abs) {
    const out = [];
    this.players.forEach((pl, pi) => pl.pieces.forEach((p, k) => { if (p >= 0 && p <= LAST_TRACK && this.abs(pl, p) === abs) out.push({ pi, k }); }));
    return out;
  }

  corridorCount(pl, p) { return pl.pieces.filter(x => x === p).length; }

  // Returns {to, capture} or null
  tryMove(pi, k, steps, isExitRoll) {
    const pl = this.players[pi], p = pl.pieces[k];
    if (p === GOAL) return null;
    if (p === -1) {
      if (!isExitRoll) return null;
      const ex = exitOf(pl.arm), occ = this.occupants(ex);
      const foes = occ.filter(o => o.pi !== pi);
      if (occ.length < 2) return { to: 0, capture: foes.length ? foes[foes.length - 1] : null };
      if (foes.length) return { to: 0, capture: foes[foes.length - 1] };
      return null;
    }
    const to = p + steps;
    if (to > GOAL) return null;
    for (let q = p + 1; q <= to; q++) {
      if (q <= LAST_TRACK) { if (this.occupants(this.abs(pl, q)).length >= 2) return null; }
      else if (q < GOAL && this.corridorCount(pl, q) >= 2) return null;
    }
    let capture = null;
    if (to <= LAST_TRACK) {
      const a = this.abs(pl, to), occ = this.occupants(a);
      if (occ.length === 1 && occ[0].pi !== pi && !isSafe(a)) capture = occ[0];
    }
    return { to, capture };
  }

  options(pi = this.turn) {
    const pl = this.players[pi];
    if (this.phase === 'bonus') {
      const amt = this.bonus[0];
      return pl.pieces.map((_, k) => ({ k, r: this.tryMove(pi, k, amt, false) })).filter(o => o.r);
    }
    if (this.phase !== 'move') return [];
    const die = this.die;
    if (die === 5) {
      const exits = pl.pieces.map((_, k) => ({ k, r: pl.pieces[k] === -1 ? this.tryMove(pi, k, 0, true) : null })).filter(o => o.r);
      if (exits.length) return [exits[0]];
    }
    return pl.pieces.map((_, k) => ({ k, r: pl.pieces[k] >= 0 ? this.tryMove(pi, k, this.steps, false) : null })).filter(o => o.r);
  }

  roll() {
    this.die = rand6(); this.rollId++;
    const pl = this.cur;
    if (this.die === 6) this.sixes++; else this.sixes = 0;
    if (this.sixes === 3) {
      const k = this.lastMoved;
      if (k != null && pl.pieces[k] >= 0 && pl.pieces[k] <= LAST_TRACK) {
        pl.pieces[k] = -1; this.moveId++;
        this.lastMove = { pi: this.turn, k, penalty: true };
        this.msg = msg('p.six3home', { name: pl.name });
      } else this.msg = msg('p.six3lose', { name: pl.name });
      return this.nextTurn();
    }
    const allOut = !pl.pieces.includes(-1);
    this.steps = this.die === 6 && allOut ? 7 : this.die;
    this.phase = 'move';
    const opts = this.options();
    if (!opts.length) {
      this.msg = msg('p.noMove', { name: pl.name, n: this.die });
      return this.afterMove();
    }
    this.msg = msg(this.steps === 7 ? 'p.rolled7' : 'p.rolled', { name: pl.name, n: this.die });
  }

  doMove(k) {
    const opts = this.options();
    const o = opts.find(x => x.k === k);
    if (!o) return { error: 'e.cantMove' };
    const pl = this.cur, from = pl.pieces[k];
    pl.pieces[k] = o.r.to;
    this.lastMoved = k; this.moveId++;
    this.lastMove = { pi: this.turn, k, from, to: o.r.to, capture: o.r.capture };
    const wasBonus = this.phase === 'bonus';
    if (wasBonus) this.bonus.shift();
    if (o.r.capture) {
      const v = this.players[o.r.capture.pi];
      v.pieces[o.r.capture.k] = -1;
      this.bonus.push(20);
      this.msg = msg('p.capture', { name: pl.name, victim: v.name });
    } else if (o.r.to === GOAL) {
      this.bonus.push(10);
      this.msg = msg('p.goal', { name: pl.name });
    } else if (from === -1) this.msg = msg('p.out', { name: pl.name });
    if (pl.pieces.every(p => p === GOAL)) {
      this.over = true; this.phase = 'over'; this.winner = this.turn;
      this.msg = msg('win', { name: pl.name });
      return;
    }
    this.afterMove();
  }

  afterMove() {
    while (this.bonus.length) {
      this.phase = 'bonus';
      if (this.options().length) return;
      this.bonus.shift();
    }
    if (this.die === 6 && this.sixes > 0 && this.sixes < 3) {
      this.phase = 'roll';
      this.msg = { ...this.msg, again: true };
      return;
    }
    this.nextTurn();
  }

  nextTurn() {
    this.sixes = 0; this.bonus = []; this.lastMoved = null;
    this.turn = (this.turn + 1) % this.players.length;
    this.phase = 'roll';
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll' && this.phase === 'roll') { this.roll(); return; }
    if (m.a === 'move' && (this.phase === 'move' || this.phase === 'bonus')) return this.doMove(Number(m.k));
  }

  botToAct() {
    if (this.over) return null;
    if (this.cur.bot) return this.cur.id;
    return null;
  }
  botDelay() { return this.phase === 'roll' ? 900 : 1300; }
  botStep() {
    if (this.phase === 'roll') return this.roll();
    const opts = this.options();
    if (!opts.length) return this.afterMove();
    const pl = this.cur;
    let best = opts[0], bs = -1e9;
    for (const o of opts) {
      let s = Math.random() * 3;
      const from = pl.pieces[o.k];
      if (o.r.capture) s += 60;
      if (o.r.to === GOAL) s += 45;
      if (from === -1) s += 35;
      if (o.r.to > LAST_TRACK) s += 15;
      if (o.r.to <= LAST_TRACK && isSafe(this.abs(pl, o.r.to))) s += 12;
      if (from >= 0 && from <= LAST_TRACK && !isSafe(this.abs(pl, from))) s += 6;
      s += o.r.to / 12;
      if (s > bs) { bs = s; best = o; }
    }
    this.doMove(best.k);
  }

  publicState() {
    const opts = this.options();
    return {
      players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: p.bot, arm: p.arm, pieces: p.pieces })),
      turn: this.turn, phase: this.phase, die: this.die, rollId: this.rollId, moveId: this.moveId, steps: this.steps,
      bonus: this.bonus[0] || 0, msg: this.msg, over: this.over, winner: this.winner, lastMove: this.lastMove,
      movable: opts.map(o => o.k),
    };
  }

  privateState(pid) {
    const pi = this.players.findIndex(p => p.id === pid);
    if (pi < 0) return { spectator: true, msg: this.msg };
    const me = this.players[pi];
    const opts = pi === this.turn ? this.options() : [];
    return {
      seat: pi, color: me.color, myTurn: pi === this.turn && !this.over, phase: this.phase, die: this.die, rollId: this.rollId, bonus: this.bonus[0] || 0, steps: this.steps,
      pieces: me.pieces, options: opts.map(o => ({ k: o.k, from: me.pieces[o.k], to: o.r.to, capture: !!o.r.capture })), msg: this.msg,
      turnName: this.cur.name, over: this.over, winner: this.winner,
    };
  }
}
export default Parcheesi;
