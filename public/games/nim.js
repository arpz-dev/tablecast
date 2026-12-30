// Nim (matchsticks): rows of 1, 3, 5 and 7 sticks. On your turn take as many sticks as you like from one row.
// Whoever takes the last stick loses. Up to 10 players take turns; a match is best of 5 games.
import { msg, pub, rnd } from './common.js';

const ROWS = [1, 3, 5, 7], WINS = 3;

export default class Nim {
  static meta = { cat: 'board', tag: 'ancient', name: 'Nim', min: 2, max: 10, botFill: 2, players: '2-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, wins: 0 }));
    this.starter = 0; this.game = 0; this.moveId = 0;
    this.over = false; this.winner = null;
    this.newGame();
  }
  get cur() { return this.players[this.turn]; }
  newGame() {
    this.rows = ROWS.slice(); this.turn = this.starter % this.players.length; this.starter++; this.game++; this.last = null; this.lost = null;
    this.msg = msg('nim.start', { name: this.cur.name, n: this.game });
  }

  take(r, n) {
    if (!(n >= 1 && this.rows[r] >= n)) return false;
    this.rows[r] -= n; this.last = { r, n, by: this.turn, id: ++this.moveId };
    const p = this.cur;
    if (this.rows.every(x => !x)) {
      // the one who took the last stick loses; the player before them wins this game
      this.lost = this.turn;
      const w = this.players.length === 1 ? null : (this.turn - 1 + this.players.length) % this.players.length;
      if (w != null) this.players[w].wins++;
      const champ = this.players.find(x => x.wins >= WINS);
      if (champ || this.players.length === 1) {
        this.over = true; this.winner = champ ? this.players.indexOf(champ) : null;
        this.msg = champ ? msg('nim.champ', { name: champ.name }) : msg('nim.soloLost');
        return true;
      }
      this.msg = msg('nim.lost', { name: p.name, w: this.players[w].name });
      this.pause = true;
      return true;
    }
    this.msg = msg('nim.took', { name: p.name, n, r: r + 1 });
    this.turn = (this.turn + 1) % this.players.length;
    // alone you play against the sticks: the computer answers for "the table"
    return true;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.pause) return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'take' || !this.take(m.r, m.n)) return { error: 'e.illegal' };
  }

  // the perfect misère strategy (nim-sum), with a slip now and then
  bestMove() {
    const big = this.rows.filter(x => x > 1).length;
    if (big <= 1) {
      // endgame: leave an odd number of single sticks
      const ones = this.rows.filter(x => x === 1).length, r = this.rows.findIndex(x => x > 1);
      if (r >= 0) return { r, n: ones % 2 ? this.rows[r] : this.rows[r] - 1 };
    } else {
      const x = this.rows.reduce((a, b) => a ^ b, 0);
      if (x) for (let r = 0; r < this.rows.length; r++) { const t = this.rows[r] ^ x; if (t < this.rows[r]) return { r, n: this.rows[r] - t }; }
    }
    return null;
  }
  botToAct() {
    if (this.over) return null;
    if (this.pause) return 'clock';
    return this.cur.bot ? this.cur.id : null;
  }
  botDelay() { return this.pause ? 2600 : 1300; }
  botStep() {
    if (this.pause) { this.pause = false; return this.newGame(); }
    let m = Math.random() < 0.8 ? this.bestMove() : null;
    if (!m) { const rs = this.rows.map((v, i) => v ? i : -1).filter(i => i >= 0); const r = rs[rnd(rs.length)]; m = { r, n: 1 + rnd(this.rows[r]) }; }
    this.take(m.r, m.n);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), wins: p.wins })), rows: this.rows, turnId: this.pause ? null : this.cur.id, turn: this.turn, last: this.last, lost: this.lost, game: this.game, wins: WINS,
      over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && !this.pause && this.cur.id === pid, turnName: this.cur.name, rows: this.rows, wins: p.wins, need: WINS, over: this.over, winner: this.winner, msg: this.msg };
  }
}
