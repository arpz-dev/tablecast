// Penalty shoot-out: two teams take turns, one shoots and the other keeps goal. Five kicks each, then sudden death.
// The shooter swipes to aim (x from -1 to 1 across the goal, y from 0 to 1 up); the keeper picks a dive: left, middle or right.
// Shots near the posts are hard to save but can go wide.
import { msg, pub, Sides, clamp, gauss } from './common.js';

export const GOAL = { w: 7.32, h: 2.44, dist: 11 };
const KICKS = 5;
export const zoneOf = x => x < -0.33 ? 'l' : x > 0.33 ? 'r' : 'c';

export default class Penalty {
  static meta = { cat: 'sports', tag: 'new', name: 'Penalties', min: 1, max: 10, botFill: 2, players: '1-10' };

  constructor(seats) {
    this.sides = new Sides(seats, ['a', 'b']);
    this.players = this.sides.players;
    this.kicks = { a: [], b: [] };
    this.shooting = 'a'; this.kickId = 0; this.last = null;
    this.over = false; this.winner = null;
    this.newKick();
  }
  other(s) { return s === 'a' ? 'b' : 'a'; }
  get shooter() { return this.sides.current(this.shooting); }
  get keeper() { return this.sides.current(this.other(this.shooting)); }

  newKick() {
    this.phase = 'aim'; this.shot = null; this.dive = null;
    this.msg = msg('pk.aim', { name: this.shooter.name, keeper: this.keeper.name });
  }

  resolve() {
    const s = this.shot, d = this.dive;
    // where the ball really goes: a little wobble, more on hard shots
    const x = clamp(s.x + gauss() * 0.06 * (1 + s.power), -1.4, 1.4), y = clamp(s.y + gauss() * 0.06, 0, 1.4);
    let result;
    if (Math.abs(x) > 1 || y > 1) result = Math.abs(x) > 1 ? 'wide' : 'over';
    else {
      const z = zoneOf(x);
      // a keeper who guessed right saves most shots, fewer near the corners and fewer powerful ones
      const reach = d === z ? 0.9 - Math.max(0, Math.abs(x) - 0.65) * 1.6 - y * 0.25 - s.power * 0.2 : z === 'c' && d !== 'c' && Math.abs(x) < 0.12 ? 0.15 : 0;
      result = Math.random() < reach ? 'saved' : 'goal';
    }
    const side = this.shooting, p = this.shooter;
    this.kicks[side].push(result === 'goal');
    this.kickId++;
    this.last = { side, x, y, dive: d, result, shooter: p.id, keeper: this.keeper.id, id: this.kickId };
    this.msg = msg('pk.' + result, { name: p.name, keeper: this.keeper.name, a: this.goals('a'), b: this.goals('b') });
    this.sides.advance(side); this.sides.advance(this.other(side));
    this.phase = 'shot'; this.nextAt = Date.now() + 3200;
    this.checkEnd();
  }
  goals(s) { return this.kicks[s].filter(Boolean).length; }
  checkEnd() {
    const na = this.kicks.a.length, nb = this.kicks.b.length, ga = this.goals('a'), gb = this.goals('b');
    let w = null;
    if (na <= KICKS && nb <= KICKS) {
      // out of reach before the five are done
      if (ga > gb + (KICKS - nb)) w = 'a'; else if (gb > ga + (KICKS - na)) w = 'b';
    } else if (na === nb && ga !== gb) w = ga > gb ? 'a' : 'b';
    if (na === KICKS && nb === KICKS && ga !== gb) w = ga > gb ? 'a' : 'b';
    if (w) { this.winner = w; this.endAt = true; }
  }
  next() {
    if (this.endAt) {
      this.over = true; this.phase = 'over';
      this.msg = msg('pk.win', { name: this.sides.team(this.winner).map(x => x.name).join(' & '), a: Math.max(this.goals('a'), this.goals('b')), b: Math.min(this.goals('a'), this.goals('b')) });
      return;
    }
    this.shooting = this.other(this.shooting);
    this.newKick();
  }

  action(pid, m) {
    if (this.over) return;
    if (this.phase !== 'aim') return { error: 'e.wait' };
    if (m.a === 'shoot' && pid === this.shooter.id && !this.shot) {
      this.shot = { x: clamp(+m.x || 0, -1.5, 1.5), y: clamp(+m.y || 0, 0, 1.5), power: clamp(+m.power || 0.5, 0, 1) };
      this.msg = msg('pk.shotIn', { name: this.shooter.name, keeper: this.keeper.name });
    } else if (m.a === 'dive' && pid === this.keeper.id && !this.dive && ['l', 'c', 'r'].includes(m.d)) {
      this.dive = m.d;
      this.msg = msg('pk.diveIn', { name: this.keeper.name, shooter: this.shooter.name });
    } else return { error: 'e.notTurn' };
    if (this.shot && this.dive) this.resolve();
  }

  botToAct() {
    if (this.over) return null;
    if (this.phase === 'shot') return 'clock';
    if (this.shooter.bot && !this.shot) return this.shooter.id;
    if (this.keeper.bot && !this.dive) return this.keeper.id;
    return null;
  }
  botDelay() { return this.phase === 'shot' ? Math.max(50, this.nextAt - Date.now()) : 1400; }
  botStep(id) {
    if (this.phase === 'shot') { if (Date.now() >= this.nextAt) this.next(); return; }
    if (id === this.shooter.id && !this.shot) {
      const side = Math.random() < 0.5 ? -1 : 1, c = Math.random() < 0.2;
      return this.action(id, { a: 'shoot', x: c ? gauss() * 0.15 : side * (0.5 + Math.random() * 0.38), y: Math.random() * 0.75, power: 0.3 + Math.random() * 0.5 });
    }
    if (id === this.keeper.id && !this.dive) return this.action(id, { a: 'dive', d: ['l', 'c', 'r'][Math.random() < 0.2 ? 1 : Math.random() < 0.5 ? 0 : 2] });
  }

  publicState() {
    return { players: this.players.map(p => ({ ...pub(p), side: p.side })), kicks: this.kicks, shooting: this.shooting, shooterId: this.shooter.id, keeperId: this.keeper.id, ready: { shot: !!this.shot, dive: !!this.dive },
      phase: this.phase, last: this.last, kickId: this.kickId, turnId: this.phase === 'aim' ? (this.shot ? this.keeper.id : this.shooter.id) : null, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const me = this.sides.of(pid);
    if (!me) return { spectator: true, msg: this.msg };
    const role = this.phase === 'aim' ? pid === this.shooter.id ? 'shoot' : pid === this.keeper.id ? 'keep' : null : null;
    const done = role === 'shoot' ? !!this.shot : role === 'keep' ? !!this.dive : false;
    return { side: me.side, role, done, myTurn: !!role && !done, turnName: this.phase !== 'aim' ? '' : this.shot ? this.keeper.name : this.shooter.name, phase: this.phase, kicks: this.kicks, last: this.last, shooterName: this.shooter.name, keeperName: this.keeper.name, over: this.over, winner: this.winner, msg: this.msg };
  }
}
