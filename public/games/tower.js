// Tower: the wooden block-stacking game. 18 levels of 3 blocks; on your turn pull one block out from below the top
// and lay it on top. Pull a block that holds the tower up, or pull with a shaky hand, and it may fall: whoever
// knocks it down loses. Alone, see how many blocks you can move before it falls.
import { msg, pub, clamp } from './common.js';

export const LEVELS = 18;

export default class Tower {
  static meta = { cat: 'board', tag: 'motion', name: 'Tower', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, pulls: 0 }));
    this.levels = Array.from({ length: LEVELS }, () => [1, 1, 1]);
    this.turn = 0; this.moves = 0; this.wobble = 0; this.last = null; this.fell = false;
    this.over = false; this.winner = null; this.loser = null;
    this.msg = msg('tw.first', { name: this.cur.name });
  }
  get cur() { return this.players[this.turn]; }
  get solo() { return this.players.length === 1; }
  // the top level and, while it is incomplete, the one below it may not be touched
  get locked() { const top = this.levels.length - 1; return this.levels[top].every(Boolean) ? 1 : 2; }
  canPull(l, i) { return l >= 0 && l < this.levels.length - this.locked && !!this.levels[l]?.[i] && this.levels[l].filter(Boolean).length > 1; }

  // chance that pulling block i of level l brings the tower down
  risk(l, i) {
    const row = this.levels[l].slice(); row[i] = 0;
    const left = row.filter(Boolean).length;
    let r = 0.004 + (this.levels.length - LEVELS) * 0.0015 + this.wobble;
    if (left === 1) r += row[1] ? 0.03 : 0.3; // balanced on the middle block is fine; on a side block it leans
    else if (i === 1) r += 0.004;
    else r += 0.012;
    return clamp(r * (l < 3 ? 0.8 : 1), 0, 0.95);
  }

  pull(l, i, steady) {
    const p = this.cur;
    const shaky = 1.45 - clamp(steady ?? 0.6, 0, 1) * 0.9;
    const fall = Math.random() < this.risk(l, i) * shaky;
    this.levels[l][i] = 0; this.moves++; this.wobble += 0.0011 * shaky;
    this.last = { l, i, by: p.id, id: this.moves };
    if (fall) {
      this.fell = true; this.over = true; this.loser = this.turn;
      if (this.solo) { this.winner = null; this.msg = msg('tw.soloEnd', { n: p.pulls }); }
      else { this.winner = (this.turn - 1 + this.players.length) % this.players.length; this.msg = msg('tw.fell', { name: p.name }); }
      return;
    }
    // lay it on top: a new level is started once the top one is full
    const top = this.levels[this.levels.length - 1];
    if (top.every(Boolean)) this.levels.push([0, 1, 0]);
    else top[top[1] ? (top[0] ? 2 : 0) : 1] = 1;
    p.pulls++;
    this.msg = msg(steady != null && steady > 0.85 ? 'tw.clean' : 'tw.pulled', { name: p.name, n: this.moves });
    if (!this.solo) this.turn = (this.turn + 1) % this.players.length;
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a !== 'pull' || !this.canPull(m.l, m.i)) return { error: 'e.illegal' };
    this.pull(m.l, m.i, typeof m.steady === 'number' ? m.steady : null);
  }

  // bots pick the safest block and have fairly steady hands
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return 1600; }
  botStep() {
    let best = null;
    this.levels.forEach((row, l) => row.forEach((b, i) => { if (this.canPull(l, i)) { const r = this.risk(l, i) + Math.random() * 0.02; if (!best || r < best.r) best = { l, i, r }; } }));
    if (best) this.pull(best.l, best.i, 0.55 + Math.random() * 0.4);
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), pulls: p.pulls })), levels: this.levels, turnId: this.cur.id, turn: this.turn, moves: this.moves, last: this.last, fell: this.fell, locked: this.locked,
      over: this.over, winner: this.winner, loser: this.loser, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid);
    if (!p) return { spectator: true, msg: this.msg };
    const risks = this.levels.map((row, l) => row.map((b, i) => this.canPull(l, i) ? Math.round(this.risk(l, i) * 100) : null));
    return { myTurn: !this.over && this.cur.id === pid, turnName: this.cur.name, levels: this.levels, risks, pulls: p.pulls, moves: this.moves, over: this.over, winner: this.winner, msg: this.msg };
  }
}
