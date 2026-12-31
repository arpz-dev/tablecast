// Sneaky Raccoon: get rid of your cards by playing one just above or below the top of the pile (10 and 1 touch).
// Can't? Draw one. But cheating is allowed: at any moment you can slip a card away in secret. One player is the
// guard and can't cheat. When someone hides a card the TV only says something moved; the guard has a few seconds
// to point at the cheat. Caught: the card comes back with one more, and the cheat becomes the guard. Wrong guess:
// the guard draws one. First with an empty hand wins.
import { msg, pub, rnd, shuffle } from './common.js';

const WINDOW = 4500, COOL = 7000;
export const adj = (a, b) => Math.abs(a - b) === 1 || (a === 10 && b === 1) || (a === 1 && b === 10);

export default class Sneak {
  static meta = { cat: 'cards', tag: 'new', name: 'Sneaky Raccoon', min: 3, max: 8, botFill: 4, players: '3-8' };
  constructor(seats) {
    this.players = seats.map(s => ({ ...s, hand: [], cool: 0 }));
    this.stock = []; for (let k = 0; k < 6; k++) for (let n = 1; n <= 10; n++) this.stock.push(n); shuffle(this.stock);
    const n = this.players.length <= 4 ? 8 : 6;
    for (const p of this.players) p.hand = this.stock.splice(0, n).sort((a, b) => a - b);
    this.pile = [this.stock.pop()]; this.turn = rnd(this.players.length); this.guard = (this.turn + 1) % this.players.length;
    this.alert = null; this.alertId = 0; this.playId = 0; this.over = false; this.winner = null; this.event = null;
    this.msg = msg('sn.first', { name: this.cur.name, guard: this.players[this.guard].name });
  }
  get cur() { return this.players[this.turn]; }
  get top() { return this.pile[this.pile.length - 1]; }
  draw(p, k = 1) { for (let i = 0; i < k; i++) { if (!this.stock.length) { const keep = this.pile.pop(); this.stock = shuffle(this.pile); this.pile = [keep]; } const c = this.stock.pop(); if (c != null) p.hand.push(c); } p.hand.sort((a, b) => a - b); }
  next() { this.turn = (this.turn + 1) % this.players.length; }
  checkWin(p) {
    if (p.hand.length || (this.alert && this.alert.pid === p.id)) return false;
    this.over = true; this.winner = this.players.indexOf(p); this.msg = msg('sn.win', { name: p.name }); return true;
  }
  play(p, i) {
    const c = p.hand[i]; if (c == null || !adj(c, this.top)) return { error: 'sn.noFit' };
    p.hand.splice(i, 1); this.pile.push(c); this.playId++;
    this.msg = msg('sn.played', { name: p.name, n: c });
    if (!this.checkWin(p)) this.next();
  }
  pass(p) { this.draw(p); this.msg = msg('sn.drew', { name: p.name }); this.next(); }
  hide(p, i) {
    const pi = this.players.indexOf(p);
    if (pi === this.guard) return { error: 'sn.guardNo' };
    if (this.alert) return { error: 'sn.busy' };
    if (Date.now() < p.cool) return { error: 'e.wait' };
    const c = p.hand[i]; if (c == null) return { error: 'e.illegal' };
    p.hand.splice(i, 1); p.cool = Date.now() + COOL;
    const g = this.players[this.guard];
    this.alert = { pid: p.id, card: c, until: Date.now() + WINDOW, botAt: g.bot ? Date.now() + 1200 + Math.random() * 2400 : 0 };
    this.alertId++; this.msg = msg('sn.rustle', { guard: g.name });
    return { push: true };
  }
  accuse(g, pid) {
    const a = this.alert; if (!a) return { error: 'sn.nothing' };
    const who = this.players.find(q => q.id === pid); if (!who || who === g) return { error: 'e.illegal' };
    this.alert = null;
    if (pid === a.pid) {
      who.hand.push(a.card); this.draw(who); this.guard = this.players.indexOf(who);
      this.event = { kind: 'caught', who: this.players.indexOf(who), id: this.alertId };
      this.msg = msg('sn.caught', { name: who.name, guard: g.name });
    } else {
      this.draw(g); const cheat = this.players.find(q => q.id === a.pid);
      this.event = { kind: 'miss', who: this.players.indexOf(who), id: this.alertId };
      this.msg = msg('sn.wrong', { guard: g.name, name: who.name });
      this.checkWin(cheat);
    }
  }
  settle() {
    const a = this.alert; if (!a || Date.now() < a.until) return;
    this.alert = null; const p = this.players.find(q => q.id === a.pid);
    this.event = { kind: 'gone', id: this.alertId }; this.msg = msg('sn.gone');
    this.checkWin(p);
  }
  action(pid, m) {
    if (this.over) return;
    this.settle();
    const p = this.players.find(q => q.id === pid); if (!p) return;
    if (m.a === 'hide') return this.hide(p, m.i | 0);
    if (m.a === 'accuse') { if (this.players.indexOf(p) !== this.guard) return { error: 'e.illegal' }; return this.accuse(p, m.pid); }
    if (this.cur !== p) return { error: 'e.notTurn' };
    if (m.a === 'play') return this.play(p, m.i | 0);
    if (m.a === 'draw') { if (p.hand.some(c => adj(c, this.top))) return { error: 'sn.canPlay' }; return this.pass(p); }
    return { error: 'e.illegal' };
  }

  // bots play the first card that fits, sometimes hide one, and as guard point at a random suspect
  botToAct() { if (this.over) return null; if (this.alert) return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() {
    if (this.alert) { const now = Date.now(), t = [this.alert.until]; if (this.alert.botAt) t.push(this.alert.botAt); return Math.max(30, Math.min(...t) - now); }
    return 1300;
  }
  botStep() {
    if (this.alert) {
      const a = this.alert, g = this.players[this.guard];
      if (a.botAt && Date.now() >= a.botAt) {
        a.botAt = 0;
        if (Math.random() < 0.6) { const sus = this.players.filter((q, i) => i !== this.guard); return this.accuse(g, (Math.random() < 0.45 ? sus.find(q => q.id === a.pid) : sus[rnd(sus.length)]).id); }
      }
      return this.settle();
    }
    const p = this.cur;
    if (this.players.indexOf(p) !== this.guard && p.hand.length > 2 && Date.now() >= p.cool && Math.random() < 0.18) {
      const big = p.hand.reduce((bi, c, i) => p.hand.filter(x => x === c).length > 1 || !adj(c, this.top) ? i : bi, 0);
      return this.hide(p, big);
    }
    const i = p.hand.findIndex(c => adj(c, this.top));
    i >= 0 ? this.play(p, i) : this.pass(p);
  }

  publicState() {
    return { players: this.players.map((p, i) => ({ ...pub(p), cards: p.hand.length, guard: i === this.guard })), turnId: this.cur.id, turn: this.turn, guard: this.guard,
      pile: this.pile.slice(-5), playId: this.playId, alert: !!this.alert, alertId: this.alertId, event: this.event, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    const mine = !this.over && this.cur.id === pid, i = this.players.indexOf(p), guard = i === this.guard;
    return { myTurn: mine, turnName: this.cur.name, hand: p.hand, top: this.top, guard, guardName: this.players[this.guard].name,
      playable: p.hand.map(c => mine && adj(c, this.top)), canDraw: mine && !p.hand.some(c => adj(c, this.top)), cool: Math.max(0, p.cool - Date.now()),
      alert: !!this.alert, alertId: this.alertId, iHid: this.alert?.pid === pid, suspects: guard ? this.players.filter(q => q !== p).map(q => ({ id: q.id, name: q.name, color: q.color })) : [],
      over: this.over, winner: this.winner, msg: this.msg };
  }
}
