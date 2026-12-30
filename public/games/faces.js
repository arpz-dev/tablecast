// Face Detective: two teams, one board of 24 cartoon people. Each team has a secret person the other must find.
// On your turn ask a yes/no question (glasses? a hat? red hair?) - the answer is automatic and the people that
// don't fit are turned down on your board - or name the person. Name the wrong one and you lose the round.
// First team to win 2 rounds.
import { msg, Sides, rnd, shuffle } from './common.js';

export const QS = ['hair0', 'hair1', 'hair2', 'hair3', 'hair4', 'bald', 'long', 'glasses', 'hat', 'beard', 'moustache', 'earrings'];
const NAMES = ['Ana', 'Bruno', 'Carla', 'Dani', 'Eva', 'Fede', 'Gala', 'Hugo', 'Iris', 'Juan', 'Kira', 'Luis', 'Mar', 'Nico', 'Olga', 'Pau', 'Rita', 'Saúl', 'Tea', 'Uri', 'Vera', 'Willy', 'Yago', 'Zoe'];
export const answer = (f, q) => q.startsWith('hair') ? f.hair === +q.slice(4) : q === 'bald' ? f.hair === 5 : !!f[q];
const N = 24, TO_WIN = 2;

function makeFaces() {
  const out = [], seen = new Set();
  while (out.length < N) {
    const hair = rnd(10) < 1 ? 5 : rnd(5);
    const f = { hair, long: hair !== 5 && Math.random() < 0.4, glasses: Math.random() < 0.35, hat: hair !== 5 && Math.random() < 0.25, beard: Math.random() < 0.25, moustache: Math.random() < 0.25, earrings: Math.random() < 0.3, skin: rnd(4) };
    const sig = QS.map(q => +answer(f, q)).join('');
    if (seen.has(sig)) continue;
    seen.add(sig); out.push(f);
  }
  const names = shuffle(NAMES.slice());
  return out.map((f, i) => ({ ...f, name: names[i] }));
}

export default class Faces {
  static meta = { cat: 'board', tag: 'new', name: 'Face Detective', min: 2, max: 10, botFill: 2, players: '2-10' };
  constructor(seats) {
    this.sides = new Sides(seats, ['A', 'B']); this.players = this.sides.players;
    this.wins = { A: 0, B: 0 }; this.round = 0; this.over = false; this.winner = null;
    this.side = 'A'; this.newRound();
  }
  newRound() {
    this.round++; this.faces = makeFaces();
    const a = rnd(N); let b = rnd(N); while (b === a) b = rnd(N);
    this.secret = { A: a, B: b }; this.down = { A: [], B: [] }; this.log = []; this.reveal = null; this.phase = 'play';
    this.msg = msg('fd.round', { n: this.round, name: this.cur.name });
  }
  get cur() { return this.sides.current(this.side); }
  get other() { return this.side === 'A' ? 'B' : 'A'; }
  up(side) { return this.faces.map((_, i) => i).filter(i => !this.down[side].includes(i)); }
  ask(q) {
    const f = this.faces[this.secret[this.other]], yes = answer(f, q);
    for (const i of this.up(this.side)) if (answer(this.faces[i], q) !== yes) this.down[this.side].push(i);
    this.log.push({ side: this.side, q, yes, by: this.cur.name }); if (this.log.length > 6) this.log.shift();
    this.msg = msg(yes ? 'fd.yes' : 'fd.no', { name: this.cur.name, q: { t: 'fd.q.' + q } });
    this.pass();
  }
  pass() { this.sides.advance(this.side); this.side = this.other; }
  guess(i) {
    const right = i === this.secret[this.other], win = right ? this.side : this.other;
    this.wins[win]++; this.phase = 'reveal'; this.revealAt = Date.now() + 5000;
    this.reveal = { by: this.side, i, right, win, secrets: { ...this.secret } };
    this.msg = msg(right ? 'fd.right' : 'fd.wrong', { name: this.cur.name, who: this.faces[i].name, x: win });
    if (this.wins[win] >= TO_WIN) { this.over = true; this.winner = win; this.msg = msg('fd.win', { x: win }); }
    this.pass();
  }
  action(pid, m) {
    if (this.over) return;
    if (this.phase !== 'play') return { error: 'e.wait' };
    if (this.cur.id !== pid) return { error: 'e.notTurn' };
    if (m.a === 'ask' && QS.includes(m.q)) return void this.ask(m.q);
    if (m.a === 'guess' && m.i >= 0 && m.i < N && !this.down[this.side].includes(m.i)) return void this.guess(m.i | 0);
    return { error: 'e.illegal' };
  }
  botToAct() { if (this.over) return null; if (this.phase === 'reveal') return 'clock'; return this.cur.bot ? this.cur.id : null; }
  botDelay() { return this.phase === 'reveal' ? Math.max(100, this.revealAt - Date.now()) : 1800 + Math.random() * 1200; }
  botStep() {
    if (this.phase === 'reveal') { if (Date.now() >= this.revealAt - 50) this.newRound(); return; }
    const up = this.up(this.side);
    if (up.length <= 1 || (up.length === 2 && Math.random() < 0.5)) return this.guess(up[rnd(up.length)]);
    // the question that splits the remaining people most evenly (with a little randomness)
    let best = null, bestScore = -1;
    for (const q of QS) { const y = up.filter(i => answer(this.faces[i], q)).length, s = Math.min(y, up.length - y) + Math.random() * 0.8; if (s > bestScore) { bestScore = s; best = q; } }
    this.ask(best);
  }
  publicState() {
    return { players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: !!p.bot, side: p.side })), faces: this.faces, down: this.down, log: this.log, wins: this.wins, side: this.side,
      turnId: this.over || this.phase !== 'play' ? null : this.cur.id, reveal: this.reveal, round: this.round, phase: this.phase, over: this.over, winner: this.winner, msg: this.msg };
  }
  privateState(pid) {
    const p = this.players.find(x => x.id === pid); if (!p) return { spectator: true, msg: this.msg };
    return { myTurn: !this.over && this.phase === 'play' && this.cur.id === pid, turnName: this.cur.name, side: p.side, faces: this.faces, mine: this.secret[p.side], down: this.down[p.side], log: this.log, wins: this.wins,
      phase: this.phase, reveal: this.reveal, round: this.round, over: this.over, winner: this.winner, msg: this.msg };
  }
}
