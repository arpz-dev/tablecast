// Double-six dominoes (2-4 players; with 4 it is played in pairs). First to 100 points.
// Messages are sent as { k: key, p: params } and translated on each screen (see public/i18n.js).
const msg = (k, p = {}) => ({ k, p });
const TARGET = 100;

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pips = t => t.a + t.b;

class Domino {
  static meta = { cat: 'board', name: 'Dominoes', min: 2, max: 4, botFill: 4, players: '2-4', desc: 'Double six. With four players you team up in pairs. Match the ends, block the table and race to 100 points.' };

  constructor(seats) {
    this.players = seats.map((s, i) => ({ ...s, hand: [], team: seats.length === 4 ? i % 2 : i }));
    this.teams = seats.length === 4;
    this.scores = this.teams ? [0, 0] : seats.map(() => 0);
    this.round = 0; this.playId = 0;
    this.over = false; this.winner = null;
    this.prevWinner = null;
    this.newRound();
  }

  newRound() {
    this.round++;
    const all = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push({ id: a * 10 + b, a, b });
    shuffle(all);
    this.players.forEach(p => { p.hand = all.splice(0, 7); });
    this.boneyard = all;
    this.root = null; this.left = []; this.right = [];
    this.passes = 0; this.lastPlay = null; this.phase = 'play'; this.roundResult = null;
    if (this.prevWinner != null) this.turn = this.prevWinner;
    else {
      let best = -1;
      this.players.forEach((p, i) => p.hand.forEach(t => { if (t.a === t.b && t.a * 2 > best) { best = t.a * 2; this.turn = i; } }));
      if (best < 0) this.turn = 0;
    }
    this.msg = msg('d.round', { n: this.round, name: this.cur.name });
  }

  get cur() { return this.players[this.turn]; }
  get ends() {
    if (!this.root) return null;
    return {
      L: this.left.length ? this.left[this.left.length - 1].outer : this.root.a,
      R: this.right.length ? this.right[this.right.length - 1].outer : this.root.b,
    };
  }
  sidesFor(t) {
    const e = this.ends;
    if (!e) return ['R'];
    const s = [];
    if (t.a === e.L || t.b === e.L) s.push('L');
    if (t.a === e.R || t.b === e.R) s.push('R');
    return s;
  }
  playable(pi = this.turn) { return this.players[pi].hand.filter(t => this.sidesFor(t).length); }

  play(id, side) {
    const pl = this.cur;
    const idx = pl.hand.findIndex(t => t.id === id);
    if (idx < 0) return { error: 'e.noTile' };
    const t = pl.hand[idx], sides = this.sidesFor(t);
    if (!sides.length) return { error: 'e.noFit' };
    if (!side || !sides.includes(side)) side = sides[0];
    pl.hand.splice(idx, 1);
    if (!this.root) { this.root = { id: t.id, a: t.a, b: t.b }; side = 'C'; }
    else {
      const e = this.ends[side];
      const inner = t.a === e ? t.a : t.b, outer = t.a === e ? t.b : t.a;
      (side === 'L' ? this.left : this.right).push({ id: t.id, inner, outer });
    }
    this.passes = 0; this.playId++;
    this.lastPlay = { pi: this.turn, id: t.id, side };
    this.msg = msg('d.play', { name: pl.name, a: t.a, b: t.b });
    if (!pl.hand.length) return this.endRound(this.turn, false);
    this.turn = (this.turn + 1) % this.players.length;
  }

  // Draw automatically or pass
  autoDrawOrPass() {
    const pl = this.cur;
    if (this.boneyard.length > (this.players.length === 2 ? 0 : 0)) {
      pl.hand.push(this.boneyard.pop());
      this.msg = msg('d.draw', { name: pl.name });
      this.playId++;
      return;
    }
    this.passes++;
    this.msg = msg('d.pass', { name: pl.name });
    this.playId++;
    if (this.passes >= this.players.length) return this.endRound(null, true);
    this.turn = (this.turn + 1) % this.players.length;
  }

  endRound(winnerSeat, blocked) {
    const groupPips = g => this.players.filter(p => p.team === g).reduce((s, p) => s + p.hand.reduce((x, t) => x + pips(t), 0), 0);
    const groups = [...new Set(this.players.map(p => p.team))];
    let wg;
    if (blocked) {
      // the player (or pair) with the fewest pips in hand wins
      wg = groups.reduce((b, g) => groupPips(g) < groupPips(b) ? g : b, groups[0]);
      winnerSeat = this.players.findIndex(p => p.team === wg);
    } else wg = this.players[winnerSeat].team;
    const pts = groups.filter(g => g !== wg).reduce((s, g) => s + groupPips(g), 0);
    this.scores[wg] += pts;
    this.prevWinner = winnerSeat;
    const wname = this.teams ? { team: wg === 0 ? 'A' : 'B' } : this.players[winnerSeat].name;
    this.msg = msg(blocked ? 'd.blocked' : 'd.domino', { name: wname, pts });
    this.roundResult = { winnerSeat, team: wg, pts, blocked };
    if (this.scores[wg] >= TARGET) {
      this.over = true; this.phase = 'over'; this.winner = winnerSeat; this.winnerTeam = wg;
      this.msg = msg('d.win', { name: wname, pts: this.scores[wg] });
    } else this.phase = 'roundEnd';
  }

  action(pid, m) {
    if (this.over || this.phase !== 'play') return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'play') return this.play(Number(m.id), m.side);
  }

  botToAct() {
    if (this.over) return null;
    if (this.phase === 'roundEnd') return 'system';
    if (this.cur.bot) return this.cur.id;
    if (!this.playable().length) return 'system'; // human with no legal tile: draw/pass for them
    return null;
  }
  botDelay() { return this.phase === 'roundEnd' ? 5500 : this.cur.bot ? 1200 : 900; }
  botStep() {
    if (this.phase === 'roundEnd') return this.newRound();
    const opts = this.playable();
    if (!opts.length) return this.autoDrawOrPass();
    if (!this.cur.bot) return;
    opts.sort((x, y) => (pips(y) + (y.a === y.b ? 4 : 0)) - (pips(x) + (x.a === x.b ? 4 : 0)));
    const t = opts[0], sides = this.sidesFor(t);
    this.play(t.id, sides[Math.floor(Math.random() * sides.length)]);
  }

  publicState() {
    return {
      players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: p.bot, team: p.team, count: p.hand.length,
        hand: this.phase !== 'play' ? p.hand : null })),
      teams: this.teams, scores: this.scores, target: TARGET, round: this.round,
      root: this.root, left: this.left, right: this.right, ends: this.ends, boneyard: this.boneyard.length,
      turn: this.turn, phase: this.phase, msg: this.msg, playId: this.playId, lastPlay: this.lastPlay,
      over: this.over, winner: this.winner, winnerTeam: this.winnerTeam, roundResult: this.roundResult,
    };
  }

  privateState(pid) {
    const pi = this.players.findIndex(p => p.id === pid);
    if (pi < 0) return { spectator: true, msg: this.msg };
    const me = this.players[pi];
    const myTurn = pi === this.turn && this.phase === 'play' && !this.over;
    return {
      seat: pi, color: me.color, myTurn, msg: this.msg, turnName: this.cur.name, ends: this.ends, team: me.team, teams: this.teams,
      scores: this.scores, phase: this.phase, over: this.over,
      hand: me.hand.map(t => ({ ...t, sides: myTurn ? this.sidesFor(t) : [] })),
    };
  }
}
export default Domino;
