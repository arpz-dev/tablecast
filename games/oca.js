// Juego de la Oca (1-10 jugadores), casillas 0..63 en espiral.
const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
const SPECIAL = {
  6: { kind: 'puente', to: 12, again: true, text: 'De puente a puente y tiro porque me lleva la corriente' },
  12: { kind: 'puente', to: 6, again: true, text: 'De puente a puente y tiro porque me lleva la corriente' },
  19: { kind: 'posada', lose: 1, text: 'La posada: pierde un turno' },
  26: { kind: 'dados', to: 53, again: true, text: 'De dado a dado y tiro porque me ha tocado' },
  53: { kind: 'dados', to: 26, again: true, text: 'De dado a dado y tiro porque me ha tocado' },
  31: { kind: 'pozo', lose: 2, text: 'El pozo: pierde dos turnos' },
  42: { kind: 'laberinto', to: 30, text: 'El laberinto: vuelve a la 30' },
  56: { kind: 'carcel', lose: 2, text: 'La cárcel: pierde dos turnos' },
  58: { kind: 'muerte', to: 1, text: 'La muerte: vuelve a empezar' },
};
const rand6 = () => 1 + Math.floor(Math.random() * 6);

class Oca {
  static meta = { name: 'La Oca', min: 1, max: 10, botFill: 2, players: '1-10', desc: 'De oca a oca y tiro porque me toca. Hasta 10 jugadores en la carrera hacia la casilla 63.' };
  static OCAS = OCAS; static SPECIAL = SPECIAL;

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, pos: 0, skip: 0 }));
    this.turn = 0; this.die = null; this.rollId = 0; this.lastMove = null;
    this.msg = `Empieza ${this.cur.name}`;
    this.over = false; this.winner = null;
    this.advanceSkips();
  }
  get cur() { return this.players[this.turn]; }

  advanceSkips() {
    // salta a los jugadores castigados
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
    let again = false, text = `${pl.name} saca un ${d}`;
    const jumps = [];
    if (pos === 63) {
      pl.pos = 63; this.over = true; this.winner = this.turn;
      this.msg = `🏆 ¡${pl.name} llega al jardín de la oca y gana!`;
      this.lastMove = { pi: this.turn, path, jumps, rollId: this.rollId };
      return;
    }
    const oi = OCAS.indexOf(pos);
    if (oi >= 0) {
      const next = OCAS[oi + 1];
      if (next) { jumps.push(next); pos = next; }
      again = true; text = `${pl.name}: ¡De oca a oca y tiro porque me toca!`;
    } else if (SPECIAL[pos]) {
      const sp = SPECIAL[pos];
      if (sp.to != null) { jumps.push(sp.to); pos = sp.to; }
      if (sp.again) again = true;
      if (sp.lose) pl.skip = sp.lose;
      text = `${pl.name}: ${sp.text}`;
    }
    pl.pos = pos;
    this.lastMove = { pi: this.turn, path, jumps, rollId: this.rollId };
    this.msg = text;
    if (!again) { this.turn = (this.turn + 1) % this.players.length; this.advanceSkips(); }
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'No es tu turno' };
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
module.exports = Oca;
