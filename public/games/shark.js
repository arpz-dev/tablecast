// Snappy Shark: a toy shark with its mouth wide open and twelve teeth. In turn, everyone presses one tooth down;
// one of them, secret and different every time, makes the jaws snap shut. Bitten: lose a life and the mouth opens
// again with a new secret tooth. Lose both lives and you're out; the last one left wins.
import { msg, pub, rnd } from './common.js';

export const TEETH = 12;
const LIVES = 2, BITE_MS = 2600;

export default class Shark {
  static meta = { cat: 'party', tag: 'new', name: 'Snappy Shark', min: 2, max: 10, botFill: 3, players: '2-10' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, lives: LIVES, out: false }));
    this.turn = rnd(this.players.length); this.over = false; this.winner = null; this.roundId = 0; this.pressId = 0;
    this.open();
  }
  get cur() { return this.players[this.turn]; }
  open() {
    this.roundId++; this.pressed = []; this.bad = rnd(TEETH); this.phase = 'play'; this.bitten = -1; this.last = -1;
    this.msg = msg('sk.open', { name: this.cur.name });
  }
  nextLive() { do this.turn = (this.turn + 1) % this.players.length; while (this.cur.out); }
  press(i) {
    if (this.phase !== 'play' || this.pressed.includes(i) || i < 0 || i >= TEETH) return { error: 'e.illegal' };
    const p = this.cur; this.pressed.push(i); this.last = i; this.pressId++;
    // the last tooth always bites, so a round never ends empty
    if (i === this.bad) {
      p.lives--; if (p.lives <= 0) p.out = true;
      this.phase = 'bite'; this.bitten = this.turn; this.until = Date.now() + BITE_MS;
      this.msg = msg(p.out ? 'sk.out' : 'sk.bite', { name: p.name });
      const live = this.players.filter(q => !q.out);
      if (live.length <= 1) { this.over = true; this.winner = this.players.indexOf(live[0]); this.msg = msg('sk.win', { name: live[0].name, loser: p.name }); }
      return;
    }
    this.msg = msg('sk.safe', { name: p.name });
    this.nextLive();
  }
  action(pid, m) {
    if (this.over) return;
    if (this.phase !== 'play') return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'press') return this.press(m.i | 0);
  }
  botToAct() { return this.over ? null : this.phase === 'bite' ? 'clock' : this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.phase === 'bite' ? Math.max(30, this.until - Date.now()) : 1200 + Math.random() * 900; }
  botStep() {
    if (this.phase === 'bite') { if (this.cur.out) this.nextLive(); return this.open(); }
    const free = [...Array(TEETH).keys()].filter(i => !this.pressed.includes(i));
    this.press(free[rnd(free.length)]);
  }
  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), lives: p.lives, out: p.out })), turnId: this.phase === 'play' ? this.cur.id : null, turn: this.turn, lives: LIVES,
      pressed: this.pressed, last: this.last, pressId: this.pressId, phase: this.phase, bitten: this.bitten, bad: this.phase === 'bite' ? this.bad : -1, roundId: this.roundId, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'play' && this.cur.id === pid, turnName: this.cur.name, pressed: this.pressed, phase: this.phase, bad: this.phase === 'bite' ? this.bad : -1,
      lives: p.lives, maxLives: LIVES, out: p.out, over: this.over, winner: this.winner, msg: this.msg };
  }
}
