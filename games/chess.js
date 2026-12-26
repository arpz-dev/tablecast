// Ajedrez. 2 jugadores o por equipos (blancas/negras se reparten a los jugadores y se turnan). Con 1 jugador, contra la máquina.
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const N_OFF = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const K_OFF = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const sq = (f, r) => r * 8 + f;
const fileOf = s => s & 7, rankOf = s => s >> 3;
const NAMES = 'abcdefgh';
const sqName = s => NAMES[fileOf(s)] + (rankOf(s) + 1);
const PIECE_ES = { P: '', N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' };

class Chess {
  static meta = { name: 'Ajedrez', min: 2, max: 10, botFill: 2, players: '1-10', desc: 'Uno contra uno, contra la máquina o por equipos: blancas contra negras, turnándoos cada jugada.' };

  constructor(seats) {
    this.players = seats.map((s, i) => ({ ...s, side: i % 2 === 0 ? 'w' : 'b' }));
    this.teamPtr = { w: 0, b: 0 };
    this.board = new Array(64).fill(null);
    let id = 0;
    const back = 'RNBQKBNR';
    for (let f = 0; f < 8; f++) {
      this.board[sq(f, 0)] = { id: id++, c: 'w', t: back[f] };
      this.board[sq(f, 1)] = { id: id++, c: 'w', t: 'P' };
      this.board[sq(f, 6)] = { id: id++, c: 'b', t: 'P' };
      this.board[sq(f, 7)] = { id: id++, c: 'b', t: back[f] };
    }
    this.side = 'w';
    this.castle = { wK: true, wQ: true, bK: true, bQ: true };
    this.ep = -1; this.half = 0; this.moveNo = 1;
    this.lastMove = null; this.moveId = 0; this.history = [];
    this.captured = { w: [], b: [] };
    this.over = false; this.winner = null; this.result = null;
    this.msg = 'Empiezan las blancas';
  }

  team(c) { return this.players.filter(p => p.side === c); }
  get curPlayer() { const t = this.team(this.side); return t[this.teamPtr[this.side] % t.length]; }

  // ---------- motor ----------
  attacked(s, by, B = this.board) {
    const f0 = fileOf(s), r0 = rankOf(s);
    const at = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8) ? B[sq(f, r)] : undefined;
    const pr = by === 'w' ? -1 : 1;
    for (const df of [-1, 1]) { const p = at(f0 + df, r0 + pr); if (p && p.c === by && p.t === 'P') return true; }
    for (const [a, b] of N_OFF) { const p = at(f0 + a, r0 + b); if (p && p.c === by && p.t === 'N') return true; }
    for (const [a, b] of K_OFF) { const p = at(f0 + a, r0 + b); if (p && p.c === by && p.t === 'K') return true; }
    for (const [a, b] of K_OFF) {
      const diag = a && b;
      for (let k = 1; k < 8; k++) {
        const p = at(f0 + a * k, r0 + b * k);
        if (p === undefined) break;
        if (p) { if (p.c === by && (p.t === 'Q' || (diag ? p.t === 'B' : p.t === 'R'))) return true; break; }
      }
    }
    return false;
  }

  kingSq(c, B = this.board) { return B.findIndex(p => p && p.c === c && p.t === 'K'); }

  pseudo(c) {
    const B = this.board, mv = [];
    const at = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8) ? B[sq(f, r)] : undefined;
    for (let s = 0; s < 64; s++) {
      const p = B[s]; if (!p || p.c !== c) continue;
      const f = fileOf(s), r = rankOf(s);
      if (p.t === 'P') {
        const d = c === 'w' ? 1 : -1, start = c === 'w' ? 1 : 6, last = c === 'w' ? 7 : 0;
        if (at(f, r + d) === null) {
          mv.push({ from: s, to: sq(f, r + d), promo: r + d === last });
          if (r === start && at(f, r + 2 * d) === null) mv.push({ from: s, to: sq(f, r + 2 * d), double: true });
        }
        for (const df of [-1, 1]) {
          const q = at(f + df, r + d);
          if (q && q.c !== c) mv.push({ from: s, to: sq(f + df, r + d), promo: r + d === last });
          else if (q === null && sq(f + df, r + d) === this.ep) mv.push({ from: s, to: this.ep, ep: true });
        }
      } else if (p.t === 'N' || p.t === 'K') {
        for (const [a, b] of p.t === 'N' ? N_OFF : K_OFF) {
          const q = at(f + a, r + b);
          if (q === null || (q && q.c !== c)) mv.push({ from: s, to: sq(f + a, r + b) });
        }
        if (p.t === 'K') {
          const rr = c === 'w' ? 0 : 7, o = c === 'w' ? 'b' : 'w';
          if (s === sq(4, rr) && !this.attacked(s, o)) {
            if (this.castle[c + 'K'] && !B[sq(5, rr)] && !B[sq(6, rr)] && !this.attacked(sq(5, rr), o) && B[sq(7, rr)]?.t === 'R')
              mv.push({ from: s, to: sq(6, rr), castle: 'K' });
            if (this.castle[c + 'Q'] && !B[sq(3, rr)] && !B[sq(2, rr)] && !B[sq(1, rr)] && !this.attacked(sq(3, rr), o) && B[sq(0, rr)]?.t === 'R')
              mv.push({ from: s, to: sq(2, rr), castle: 'Q' });
          }
        }
      } else {
        const dirs = p.t === 'B' ? K_OFF.filter(([a, b]) => a && b) : p.t === 'R' ? K_OFF.filter(([a, b]) => !a || !b) : K_OFF;
        for (const [a, b] of dirs) for (let k = 1; k < 8; k++) {
          const q = at(f + a * k, r + b * k);
          if (q === undefined) break;
          if (q === null) mv.push({ from: s, to: sq(f + a * k, r + b * k) });
          else { if (q.c !== c) mv.push({ from: s, to: sq(f + a * k, r + b * k) }); break; }
        }
      }
    }
    return mv;
  }

  make(m) {
    const B = this.board, p = B[m.from], c = p.c;
    const undo = { m, cap: B[m.to], castle: { ...this.castle }, ep: this.ep, half: this.half, type: p.t };
    if (m.ep) { const cs = m.to + (c === 'w' ? -8 : 8); undo.cap = B[cs]; undo.epSq = cs; B[cs] = null; }
    B[m.to] = p; B[m.from] = null;
    if (m.promo) B[m.to] = { ...p, t: 'Q' };
    if (m.castle) {
      const rr = c === 'w' ? 0 : 7;
      if (m.castle === 'K') { B[sq(5, rr)] = B[sq(7, rr)]; B[sq(7, rr)] = null; }
      else { B[sq(3, rr)] = B[sq(0, rr)]; B[sq(0, rr)] = null; }
    }
    if (p.t === 'K') { this.castle[c + 'K'] = false; this.castle[c + 'Q'] = false; }
    for (const [s0, key] of [[0, 'wQ'], [7, 'wK'], [56, 'bQ'], [63, 'bK']]) if (m.from === s0 || m.to === s0) this.castle[key] = false;
    this.ep = m.double ? (m.from + m.to) / 2 : -1;
    this.half = (p.t === 'P' || undo.cap) ? 0 : this.half + 1;
    this.side = c === 'w' ? 'b' : 'w';
    return undo;
  }

  unmake(u) {
    const B = this.board, m = u.m, p = B[m.to], c = p.c;
    B[m.from] = m.promo ? { ...p, t: 'P' } : p;
    B[m.to] = null;
    if (m.ep) B[u.epSq] = u.cap; else B[m.to] = u.cap;
    if (m.castle) {
      const rr = c === 'w' ? 0 : 7;
      if (m.castle === 'K') { B[sq(7, rr)] = B[sq(5, rr)]; B[sq(5, rr)] = null; }
      else { B[sq(0, rr)] = B[sq(3, rr)]; B[sq(3, rr)] = null; }
    }
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.side = c;
  }

  legal(c = this.side) {
    const out = [], o = c === 'w' ? 'b' : 'w';
    for (const m of this.pseudo(c)) {
      const u = this.make(m);
      if (!this.attacked(this.kingSq(c), o)) out.push(m);
      this.unmake(u);
    }
    return out;
  }

  inCheck(c = this.side) { return this.attacked(this.kingSq(c), c === 'w' ? 'b' : 'w'); }

  // ---------- partida ----------
  apply(m) {
    const p = this.board[m.from];
    const capBefore = m.ep ? this.board[m.to + (p.c === 'w' ? -8 : 8)] : this.board[m.to];
    const san = m.castle ? (m.castle === 'K' ? 'O-O' : 'O-O-O') : `${PIECE_ES[p.t]}${capBefore ? (p.t === 'P' ? NAMES[fileOf(m.from)] : '') + 'x' : ''}${sqName(m.to)}${m.promo ? '=D' : ''}`;
    const mover = this.curPlayer;
    this.make(m);
    if (capBefore) this.captured[capBefore.c].push(capBefore.t);
    this.teamPtr[p.c]++;
    this.lastMove = { from: m.from, to: m.to, castle: m.castle || null, capId: capBefore ? capBefore.id : null };
    this.moveId++;
    this.history.push(san);
    const legal = this.legal();
    const check = this.inCheck();
    const sideName = c => c === 'w' ? 'blancas' : 'negras';
    if (!legal.length) {
      this.over = true;
      if (check) { this.winner = p.c; this.result = 'mate'; this.msg = `🏆 ¡Jaque mate! Ganan las ${sideName(p.c)}`; }
      else { this.result = 'tablas'; this.msg = 'Tablas por ahogado'; }
    } else if (this.board.filter(Boolean).length === 2) { this.over = true; this.result = 'tablas'; this.msg = 'Tablas: sólo quedan los reyes'; }
    else if (this.half >= 100) { this.over = true; this.result = 'tablas'; this.msg = 'Tablas por la regla de 50 movimientos'; }
    else this.msg = `${mover.name}: ${san}${check ? ' · ¡Jaque!' : ''}`;
    this.check = check && !this.over;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.curPlayer.id !== pid) return { error: 'No es tu turno' };
    if (m.a !== 'move') return;
    const mv = this.legal().find(x => x.from === Number(m.from) && x.to === Number(m.to));
    if (!mv) return { error: 'Movimiento no válido' };
    this.apply(mv);
  }

  // ---------- IA ----------
  evaluate() {
    let s = 0;
    for (let i = 0; i < 64; i++) {
      const p = this.board[i]; if (!p) continue;
      const f = fileOf(i), r = rankOf(i);
      let v = VAL[p.t];
      const center = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs(r - 3.5));
      if (p.t === 'N' || p.t === 'B') v += center * 8;
      if (p.t === 'P') v += (p.c === 'w' ? r - 1 : 6 - r) * 6 + (center > 2 ? 10 : 0);
      if (p.t === 'Q') v += center * 2;
      s += p.c === 'w' ? v : -v;
    }
    return this.side === 'w' ? s : -s;
  }

  search(depth, alpha, beta) {
    if (depth === 0) return this.evaluate();
    const moves = this.legal();
    if (!moves.length) return this.inCheck() ? -100000 - depth : 0;
    moves.sort((a, b) => (this.board[b.to] ? VAL[this.board[b.to].t] : 0) - (this.board[a.to] ? VAL[this.board[a.to].t] : 0));
    for (const m of moves) {
      const u = this.make(m);
      const v = -this.search(depth - 1, -beta, -alpha);
      this.unmake(u);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  bestMove() {
    const moves = this.legal();
    let best = null, bv = -Infinity;
    const pieces = this.board.filter(Boolean).length;
    const depth = pieces < 12 ? 3 : 2;
    for (const m of moves.sort(() => Math.random() - 0.5)) {
      const u = this.make(m);
      const v = -this.search(depth, -Infinity, Infinity) + Math.random() * 12;
      this.unmake(u);
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }

  botToAct() { return !this.over && this.curPlayer.bot ? this.curPlayer.id : null; }
  botDelay() { return 700; }
  botStep() { const m = this.bestMove(); if (m) this.apply(m); }

  publicState() {
    return {
      players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: p.bot, side: p.side })),
      board: this.board, side: this.side, turnId: this.curPlayer.id, lastMove: this.lastMove, moveId: this.moveId,
      check: !!this.check, checkSq: this.check ? this.kingSq(this.side) : -1, captured: this.captured,
      history: this.history.slice(-12), msg: this.msg, over: this.over, winner: this.winner, result: this.result,
    };
  }

  privateState(pid) {
    const me = this.players.find(p => p.id === pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.curPlayer.id === pid;
    return {
      side: me.side, myTurn, board: this.board.map(p => p && p.c + p.t), lastMove: this.lastMove, msg: this.msg,
      turnName: this.curPlayer.name, check: !!this.check, over: this.over, winner: this.winner,
      moves: myTurn ? this.legal().map(m => [m.from, m.to]) : [],
      teammates: this.team(me.side).map(p => p.name),
    };
  }
}
module.exports = Chess;
