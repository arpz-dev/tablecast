// Solitaires played as a race: everyone gets the same puzzle on their own board and plays at the same time.
// A subclass provides make() for a fresh board, and calls finish(p, solved) when a player is done.
// rankKey(p) orders the results (lower is better).
import { msg, pub } from './common.js';

export class Race {
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, b: this.make(), done: false, solved: false, moves: 0, time: null }));
    this.t0 = Date.now();
    this.over = false; this.winner = null;
    this.msg = msg(this.players.length > 1 ? 'race.go' : 'race.solo');
  }
  player(id) { return this.players.find(p => p.id === id); }
  elapsed(p) { return Math.round(((p.time ?? Date.now()) - this.t0) / 1000); }

  finish(p, solved) {
    if (p.done) return;
    p.done = true; p.solved = solved; p.time = Date.now();
    this.msg = msg(solved ? 'race.solved' : 'race.stuck', { name: p.name, n: this.elapsed(p) });
    if (this.players.every(x => x.done)) {
      this.over = true;
      const order = this.ranking();
      this.winner = this.players.indexOf(order[0]);
      this.msg = msg(this.players.length > 1 ? 'race.win' : order[0].solved ? 'race.soloWin' : 'race.soloEnd', { name: order[0].name, score: this.scoreText(order[0]) });
    }
  }
  ranking() { return this.players.slice().sort((a, b) => this.rankKey(a) - this.rankKey(b) || a.time - b.time); }

  action(pid, m) {
    if (this.over) return;
    const p = this.player(pid); if (!p) return;
    if (m.a === 'giveup') { this.finish(p, false); return; }
    if (p.done) return { error: 'e.illegal' };
    return this.play(p, m);
  }

  botToAct() { return null; }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), b: this.view(p), done: p.done, solved: p.solved, moves: p.moves, secs: this.elapsed(p), score: this.scoreText(p) })),
      rank: this.over ? this.ranking().map(p => p.id) : null, t0: this.t0, over: this.over, winner: this.winner, msg: this.msg, turnId: null,
    };
  }
  privateState(pid) {
    const p = this.player(pid);
    if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !p.done && !this.over, turnName: p.name, b: this.view(p, true), done: p.done, solved: p.solved, moves: p.moves, secs: this.elapsed(p), score: this.scoreText(p), over: this.over, winner: this.winner, msg: this.msg, others: this.players.filter(x => x !== p).map(x => ({ name: x.name, done: x.done, score: this.scoreText(x) })) };
  }
  view(p) { return p.b; }
}
