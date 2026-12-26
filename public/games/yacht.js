// Yacht: the classic five-dice game. Up to three rolls per turn, hold the dice you like,
// then write the result in one empty box of your scorecard. 13 rounds; 35 bonus points for 63+ in the upper section.
import { msg, pub, rnd } from './common.js';

export const CATS = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'three', 'four', 'full', 'small', 'large', 'yacht', 'chance'];
const UPPER = CATS.slice(0, 6);

export function scoreFor(cat, dice) {
  const cnt = [0, 0, 0, 0, 0, 0, 0]; dice.forEach(d => cnt[d]++);
  const sum = dice.reduce((a, b) => a + b, 0);
  const has = n => cnt.some(c => c >= n);
  const run = len => { let best = 0, cur = 0; for (let v = 1; v <= 6; v++) { cur = cnt[v] ? cur + 1 : 0; best = Math.max(best, cur); } return best >= len; };
  switch (cat) {
    case 'ones': case 'twos': case 'threes': case 'fours': case 'fives': case 'sixes': { const v = UPPER.indexOf(cat) + 1; return cnt[v] * v; }
    case 'three': return has(3) ? sum : 0;
    case 'four': return has(4) ? sum : 0;
    case 'full': return cnt.includes(3) && cnt.includes(2) ? 25 : 0;
    case 'small': return run(4) ? 30 : 0;
    case 'large': return run(5) ? 40 : 0;
    case 'yacht': return has(5) ? 50 : 0;
    case 'chance': return sum;
  }
  return 0;
}
export function totals(sheet) {
  const upper = UPPER.reduce((a, c) => a + (sheet[c] ?? 0), 0);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = CATS.slice(6).reduce((a, c) => a + (sheet[c] ?? 0), 0);
  return { upper, bonus, total: upper + bonus + lower };
}

export default class Yacht {
  static meta = { cat: 'board', name: 'Yacht', min: 1, max: 8, botFill: 2, players: '1-8' };

  constructor(seats) {
    this.players = seats.map(s => ({ ...s, sheet: {} }));
    this.turn = 0; this.round = 1;
    this.dice = [1, 2, 3, 4, 5]; this.held = [false, false, false, false, false];
    this.rollsLeft = 3; this.rollId = 0;
    this.over = false; this.winner = null;
    this.msg = msg('y.first', { name: this.cur.name });
  }

  get cur() { return this.players[this.turn]; }

  roll() {
    this.dice = this.dice.map((d, i) => this.held[i] ? d : 1 + rnd(6));
    this.rollsLeft--; this.rollId++;
    this.msg = msg('y.rolled', { name: this.cur.name, n: 3 - this.rollsLeft });
  }

  score(cat) {
    const p = this.cur, pts = scoreFor(cat, this.dice);
    p.sheet[cat] = pts;
    this.lastScore = { pid: p.id, cat, pts, id: this.rollId };
    this.msg = msg(cat === 'yacht' && pts ? 'y.yacht' : 'y.scored', { name: p.name, n: pts, c: { t: 'y.c.' + cat } });
    // next player
    this.held = [false, false, false, false, false]; this.rollsLeft = 3;
    this.turn = (this.turn + 1) % this.players.length;
    if (this.turn === 0) this.round++;
    if (this.round > CATS.length) {
      this.over = true;
      const ts = this.players.map(x => totals(x.sheet).total), best = Math.max(...ts);
      this.winner = ts.indexOf(best);
      this.msg = msg('y.win', { name: this.players[this.winner].name, n: best });
    }
  }

  action(pid, m) {
    if (this.over) return;
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'roll') { if (this.rollsLeft <= 0) return { error: 'e.illegal' }; this.roll(); }
    else if (m.a === 'hold') { if (this.rollsLeft === 3 || !(m.k >= 0 && m.k < 5)) return; this.held[m.k] = !this.held[m.k]; }
    else if (m.a === 'score') { if (this.rollsLeft === 3 || !CATS.includes(m.cat) || this.cur.sheet[m.cat] != null) return { error: 'e.illegal' }; this.score(m.cat); }
  }

  // ---- computer player: keep the most promising dice, then take the best box ----
  botHolds() {
    const d = this.dice, cnt = [0, 0, 0, 0, 0, 0, 0]; d.forEach(x => cnt[x]++);
    const sheet = this.cur.sheet;
    // chase a straight if we already have four in a run and a straight box is free
    const uniq = [...new Set(d)].sort();
    for (const run of [[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]]) {
      if ((sheet.large == null || sheet.small == null) && run.every(v => uniq.includes(v))) {
        const used = new Set(); return d.map(v => { if (run.includes(v) && !used.has(v)) { used.add(v); return true; } return false; });
      }
    }
    let best = 6, bc = -1;
    for (let v = 6; v >= 1; v--) if (cnt[v] > bc) { bc = cnt[v]; best = v; }
    return d.map(v => v === best);
  }
  botCategory() {
    const sheet = this.cur.sheet, free = CATS.filter(c => sheet[c] == null);
    let best = free[0], bv = -Infinity;
    for (const c of free) {
      let v = scoreFor(c, this.dice);
      const i = UPPER.indexOf(c);
      if (i >= 0) v = v - (i + 1) * 3 + 2; // value upper boxes against the 63 target
      if (c === 'chance') v -= 18;
      if (c === 'yacht' && v === 0) v = -4;
      if (v > bv) { bv = v; best = c; }
    }
    return best;
  }
  botToAct() { return !this.over && this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.rollsLeft === 3 ? 900 : 1500; }
  botStep() {
    if (this.rollsLeft === 3) return this.roll();
    const cat = this.botCategory();
    const good = scoreFor(cat, this.dice) >= (['yacht', 'large', 'full', 'small'].includes(cat) ? 25 : 99);
    if (this.rollsLeft > 0 && !good) { this.held = this.botHolds(); return this.roll(); }
    this.score(cat);
  }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), sheet: p.sheet, ...totals(p.sheet) })), turn: this.turn, turnId: this.cur.id, round: this.round,
      dice: this.dice, held: this.held, rollsLeft: this.rollsLeft, rollId: this.rollId, lastScore: this.lastScore || null,
      over: this.over, winner: this.winner, msg: this.msg,
    };
  }
  privateState(pid) {
    const me = this.players.find(p => p.id === pid);
    if (!me) return { spectator: true, msg: this.msg };
    const myTurn = !this.over && this.cur.id === pid;
    return {
      myTurn, turnName: this.cur.name, dice: this.dice, held: this.held, rollsLeft: this.rollsLeft, rollId: this.rollId, round: this.round,
      sheet: me.sheet, ...totals(me.sheet), options: myTurn && this.rollsLeft < 3 ? Object.fromEntries(CATS.filter(c => me.sheet[c] == null).map(c => [c, scoreFor(c, this.dice)])) : null,
      over: this.over, winner: this.winner, msg: this.msg,
    };
  }
}
