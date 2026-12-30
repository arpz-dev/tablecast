// Tute, the Spanish trick-taking classic, built on the brisca table (see brisca.js): same deck, same card order
// (1, 3, rey, caballo, sota, 7...2) and points (11, 10, 4, 3, 2). Six cards each and a trump card under the deck.
// After winning a trick you "sing" a rey and caballo of the same suit you hold: 20 points, 40 in trumps.
// Once the deck is gone the rules tighten ("arrastre"): follow the suit led and beat it if you can, or else trump.
// The last trick is worth 10 more. Most points wins; with four players, in pairs.
import { msg } from './common.js';
import Brisca, { ORDER, POINTS } from './brisca.js';

const strength = c => 10 - ORDER.indexOf(c.r);

export default class Tute extends Brisca {
  static meta = { cat: 'cards', tag: 'new', name: 'Tute', min: 2, max: 4, botFill: 2, players: '2-4' };
  constructor(seats) {
    super(seats);
    // three more cards each (brisca deals three)
    for (let k = 0; k < 3; k++) for (const p of this.players) p.hand.push(this.draw());
    for (const p of this.players) { p.sung = []; p.bonus = 0; }
    this.song = null;
    this.msg = msg('tu.first', { name: this.cur.name });
  }
  arrastre() { return !this.stock.length && !this.trumpCard; }
  legal(p = this.cur) {
    const h = p.hand, all = h.map((_, i) => i);
    if (!this.arrastre() || !this.trick.length) return all;
    const led = this.trick[0].c.s;
    let best = this.trick[0]; for (const t of this.trick.slice(1)) if (this.beats(t.c, best.c)) best = t;
    const follow = all.filter(i => h[i].s === led);
    if (follow.length) { const up = follow.filter(i => this.beats(h[i], best.c)); return up.length ? up : follow; }
    const trumps = all.filter(i => h[i].s === this.trump);
    if (trumps.length) { const up = trumps.filter(i => this.beats(h[i], best.c)); return up.length ? up : trumps; }
    return all;
  }
  play(i) {
    const before = this.trickId;
    super.play(i);
    if (this.trickId === before) return;
    const w = this.players[this.lastTrick.by];
    if (this.over) { w.bonus += 10; this.end(); return; } // ten for the last trick, then count again
    // the trick winner sings the best pair they hold
    this.song = null;
    for (const s of [this.trump, 0, 1, 2, 3]) {
      if (w.sung.includes(s)) continue;
      if (w.hand.some(c => c.s === s && c.r === 12) && w.hand.some(c => c.s === s && c.r === 11)) {
        const n = s === this.trump ? 40 : 20; w.sung.push(s); w.bonus += n; this.song = { by: this.lastTrick.by, s, n, id: this.trickId };
        this.msg = msg('tu.sing', { name: w.name, n }); break;
      }
    }
  }
  teamPts(t) { return super.teamPts(t) + this.players.filter(p => p.team === t).reduce((a, p) => a + (p.bonus || 0), 0); }
  action(pid, m) {
    if (!this.over && this.cur.id === pid && m.a === 'play' && !this.legal().includes(m.i)) return { error: 'tu.mustFollow' };
    return super.action(pid, m);
  }
  botStep() {
    if (!this.arrastre() || !this.trick.length) return super.botStep();
    const h = this.cur.hand, ok = this.legal();
    // forced: play the weakest legal card
    this.play(ok.sort((a, b) => (POINTS[h[a].r] || 0) - (POINTS[h[b].r] || 0) || strength(h[a]) - strength(h[b]))[0]);
  }
  publicState() {
    const s = super.publicState();
    s.players = s.players.map((p, i) => ({ ...p, pts: p.pts + (this.players[i].bonus || 0) }));
    return { ...s, song: this.song, arrastre: this.arrastre() };
  }
  privateState(pid) {
    const s = super.privateState(pid), p = this.players.find(x => x.id === pid);
    if (!p) return s;
    return { ...s, legal: s.myTurn ? this.legal() : [], arrastre: this.arrastre(), song: this.song };
  }
}
