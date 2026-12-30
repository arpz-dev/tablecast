// Tic-tac-toe as a match: first side to win 3 games takes it (at most 9 games). The starting side alternates.
import { msg, pub, Sides, rnd } from './common.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const TARGET = 3, MAX_GAMES = 9;
export const lineOf = (b, s) => LINES.find(l => l.every(i => b[i] === s)) || null;

export default class TicTacToe {
  static meta = { cat: 'board', tag: 'new', name: 'Tic-Tac-Toe', min: 2, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['x', 'o']);
    this.players = this.sides.players;
    this.wins = { x: 0, o: 0 }; this.game = 0; this.starter = 'x';
    this.over = false; this.winner = null;
    this.newGame();
  }
  get cur() { return this.sides.current(this.side); }

  newGame() {
    this.board = new Array(9).fill(null); this.side = this.starter; this.line = null; this.last = null;
    this.game++; this.pause = 0;
    this.msg = msg('t3.start', { n: this.game, name: this.cur.name });
  }

  place(i) {
    const p = this.cur, side = this.side;
    this.board[i] = side; this.last = { i, side };
    const line = lineOf(this.board, side);
    if (line || this.board.every(Boolean)) {
      this.line = line;
      if (line) this.wins[side]++;
      this.msg = line ? msg('t3.win', { name: this.sides.team(side).map(x => x.name).join(' & '), a: this.wins.x, b: this.wins.o }) : msg('t3.draw', { a: this.wins.x, b: this.wins.o });
      if (this.wins.x >= TARGET || this.wins.o >= TARGET || this.game >= MAX_GAMES) {
        this.over = true;
        this.winner = this.wins.x === this.wins.o ? null : this.wins.x > this.wins.o ? 'x' : 'o';
        this.msg = this.winner ? msg('t3.match', { name: this.sides.team(this.winner).map(x => x.name).join(' & '), a: Math.max(this.wins.x, this.wins.o), b: Math.min(this.wins.x, this.wins.o) }) : msg('t3.matchDraw');
        return;
      }
      this.pause = Date.now() + 2200; this.ended = true;
      return;
    }
    this.sides.advance(side);
    this.side = side === 'x' ? 'o' : 'x';
    this.msg = msg('t3.move', { name: p.name });
  }
  // a finished game waits a moment on screen, then the next one starts
  maybeNext() {
    if (this.ended && Date.now() >= this.pause) { this.ended = false; this.sides.advance(this.side); this.starter = this.starter === 'x' ? 'o' : 'x'; this.newGame(); return true; }
    return false;
  }

  action(pid, m) {
    if (this.over) return;
    this.maybeNext();
    if (this.ended) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'place' || !(m.i >= 0 && m.i < 9) || this.board[m.i]) return { error: 'e.illegal' };
    this.place(m.i);
  }

  // perfect play, with a small chance of a casual move so it can be beaten
  minimax(b, side, me) {
    const op = side === 'x' ? 'o' : 'x';
    if (lineOf(b, me)) return 10; if (lineOf(b, me === 'x' ? 'o' : 'x')) return -10; if (b.every(Boolean)) return 0;
    let best = side === me ? -99 : 99;
    for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = side; const v = this.minimax(b, op, me) * 0.9; b[i] = null; best = side === me ? Math.max(best, v) : Math.min(best, v); }
    return best;
  }
  bestMove() {
    const free = this.board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (Math.random() < 0.18 || free.length === 9) return free[rnd(free.length)];
    let best = free[0], bv = -99;
    for (const i of free) { const b = this.board.slice(); b[i] = this.side; const v = this.minimax(b, this.side === 'x' ? 'o' : 'x', this.side) + Math.random() * 0.01; if (v > bv) { bv = v; best = i; } }
    return best;
  }
  // while a finished game is on show, the bot timer doubles as the clock that starts the next one
  botToAct() { if (this.over) return null; if (this.ended) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.ended ? Math.max(200, this.pause - Date.now() + 50) : 800; }
  botStep() { if (this.maybeNext()) return; if (!this.ended && this.cur.bot) this.place(this.bestMove()); }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), board: this.board, side: this.side, turnId: this.ended ? null : this.cur.id, wins: this.wins, game: this.game,
      last: this.last, line: this.line, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && !this.ended && this.cur.id === pid;
    return { side: me.side, myTurn, board: this.board, line: this.line, last: this.last, wins: this.wins, game: this.game, turnName: this.cur.name, over: this.over, winner: this.winner, msg: this.msg, teammates: this.sides.team(me.side).map(p => p.name) };
  }
}
