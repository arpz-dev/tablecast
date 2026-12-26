// Game of the Goose (1-10 players), squares 0..63 laid out in a spiral.
const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
// Messages are sent as { k: key, p: params } and translated on each screen (see public/i18n.js).
const msg = (k, p = {}) => ({ k, p });
const SPECIAL = {
  6: { kind: 'bridge', to: 12, again: true },
  12: { kind: 'bridge', to: 6, again: true },
  19: { kind: 'inn', lose: 1 },
  26: { kind: 'dice', to: 53, again: true },
  53: { kind: 'dice', to: 26, again: true },
  31: { kind: 'well', lose: 2 },
  42: { kind: 'maze', to: 30 },
  56: { kind: 'jail', lose: 2 },
  58: { kind: 'death', to: 1 },
};
const rand6 = () => 1 + Math.floor(Math.random() * 6);

class Goose {
  static meta = { cat: 'board', tag: 'upTo10', name: 'Goose Race', min: 1, max: 10, botFill: 2, players: '1-10', desc: 'From goose to goose, roll again! Up to 10 players racing to square 63, dodging the inn, the well and the maze.' };
  static OCAS = OCAS; static SPECIAL = SPECIAL;

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, pos: 0, skip: 0 }));
    this.turn = 0; this.die = null; this.rollId = 0; this.lastMove = null;
    this.msg = msg('first', { name: this.cur.name });
    this.over = false; this.winner = null;
    this.advanceSkips();
  }
  get cur() { return this.players[this.turn]; }

  advanceSkips() {
    // skip players who are serving a penalty
    let guard = 0;
    while (this.cur.skip > 0 && guard++ < 50) {
      this.cur.skip--;
      this.turn = (this.turn + 1) % this.players.length;
    }
  }

  roll() {
    const pl = this.cur;
    const d = rand6();
    this.die = d; this.rollId++;
    const path = [];
    let pos;
    for (let i = 1; i <= d; i++) { const t = pl.pos + i; path.push(t <= 63 ? t : 126 - t); }
    pos = path[path.length - 1];
    let again = false, text = msg('g.roll', { name: pl.name, n: d });
    const jumps = [];
    if (pos === 63) {
      pl.pos = 63; this.over = true; this.winner = this.turn;
      this.msg = msg('g.win', { name: pl.name });
      this.lastMove = { pi: this.turn, path, jumps, rollId: this.rollId };
      return;
    }
    const oi = OCAS.indexOf(pos);
    if (oi >= 0) {
      const next = OCAS[oi + 1];
      if (next) { jumps.push(next); pos = next; }
      again = true; text = msg('g.goose', { name: pl.name });
    } else if (SPECIAL[pos]) {
      const sp = SPECIAL[pos];
      if (sp.to != null) { jumps.push(sp.to); pos = sp.to; }
      if (sp.again) again = true;
      if (sp.lose) pl.skip = sp.lose;
      text = msg('g.' + sp.kind, { name: pl.name });
    }
    pl.pos = pos;
    this.lastMove = { pi: this.turn, path, jumps, rollId: this.rollId };
    this.msg = text;
    if (!again) { this.turn = (this.turn + 1) % this.players.length; this.advanceSkips(); }
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll') this.roll();
  }

  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { const lm = this.lastMove; return 900 + (lm ? (lm.path.length + lm.jumps.length) * 260 : 0); }
  botStep() { this.roll(); }

  publicState() {
    return {
      players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: p.bot, pos: p.pos, skip: p.skip })),
      turn: this.turn, die: this.die, rollId: this.rollId, lastMove: this.lastMove, msg: this.msg, over: this.over, winner: this.winner,
    };
  }
  privateState(pid) {
    const pi = this.players.findIndex(p => p.id === pid);
    if (pi < 0) return { spectator: true, msg: this.msg };
    const me = this.players[pi];
    return { seat: pi, color: me.color, myTurn: !this.over && pi === this.turn, pos: me.pos, skip: me.skip, die: this.die, rollId: this.rollId,
      msg: this.msg, turnName: this.cur.name, over: this.over, winner: this.winner };
  }
}
export default Goose;
