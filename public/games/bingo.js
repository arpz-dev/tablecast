// Bingo (90 balls): everyone gets a card of 15 numbers in 3 rows. The big screen spins the cage and calls a ball
// every few seconds; dab your numbers on the phone. First full row: shout LINE (+1). Whole card: BINGO! (+3, wins).
import { msg, shuffle, rnd } from './common.js';
import { Timed } from './party.js';

const CALL = 4200;

// a 3×9 card: column c holds numbers from c*10 (1 for the first) to c*10+9 (90 for the last); 5 numbers per row
export function makeCard() {
  for (;;) {
    const counts = Array(9).fill(1); let extra = 6;
    while (extra) { const c = rnd(9); if (counts[c] < 3) { counts[c]++; extra--; } }
    const rows = [0, 0, 0], grid = [[], [], []].map(() => Array(9).fill(0));
    let ok = true;
    // columns with 3 numbers fill every row; then the others go where rows have room
    const order = [...counts.keys()].sort((a, b) => counts[b] - counts[a] || Math.random() - 0.5);
    for (const c of order) {
      const free = [0, 1, 2].filter(r => rows[r] < 5).sort(() => Math.random() - 0.5).sort((a, b) => rows[a] - rows[b]);
      if (free.length < counts[c]) { ok = false; break; }
      const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9;
      const nums = shuffle(Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)).slice(0, counts[c]).sort((a, b) => a - b);
      const rs = free.slice(0, counts[c]).sort((a, b) => a - b);
      rs.forEach((r, k) => { grid[r][c] = nums[k]; rows[r]++; });
    }
    if (ok && rows.every(n => n === 5)) return grid;
  }
}

export default class Bingo extends Timed {
  static meta = { cat: 'party', tag: 'new', name: 'Bingo', min: 1, max: 10, botFill: 3, players: '1-10' };
  constructor(seats, opts) {
    super(seats, opts);
    for (const p of this.players) p.card = makeCard();
    this.bag = shuffle(Array.from({ length: 90 }, (_, k) => k + 1)); this.called = []; this.lineBy = null;
    this.setPhase('play', 3000); this.msg = msg('bi.start');
  }
  has(p, kind) {
    const set = new Set(this.called), full = row => row.every(n => !n || set.has(n));
    return kind === 'line' ? p.card.some(full) : p.card.every(full);
  }
  call() {
    const n = this.bag.pop(); this.called.push(n);
    this.setPhase('play', CALL); this.msg = msg('bi.ball', { n });
    for (const b of this.players) if (b.bot && b.botAt == null && ((!this.lineBy && this.has(b, 'line')) || this.has(b, 'bingo'))) b.botAt = this.now + 700 + Math.random() * 2500;
    if (!this.bag.length) this.finish('bi.win');
  }
  claim(p, kind) {
    if (kind === 'line' && this.lineBy) return { error: 'bi.lineGone' };
    if (!this.has(p, kind)) return { error: 'bi.false' };
    if (kind === 'line') { this.lineBy = p.id; p.score += 1; p.line = true; this.msg = msg('bi.line', { name: p.name }); this.lastClaim = { kind, name: p.name, id: this.called.length }; return { push: true }; }
    p.score += 3; this.lastClaim = { kind, name: p.name, id: this.called.length };
    this.finish('bi.bingo'); return { push: true };
  }
  timeout() { this.call(); }
  action(pid, m) { const p = this.of(pid); if (!p || this.over) return; if (m.a === 'claim') return this.claim(p, m.kind === 'bingo' ? 'bingo' : 'line'); }
  botAct(b) { if (this.has(b, 'bingo')) return void this.claim(b, 'bingo'); if (!this.lineBy && this.has(b, 'line')) this.claim(b, 'line'); }
  publicState() {
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), line: !!p.line, togo: p.card.flat().filter(n => n && !this.called.includes(n)).length })), called: this.called, last: this.called[this.called.length - 1] || null,
      lineBy: this.lineBy, claim: this.lastClaim || null, turnId: null };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    return { ...this.base(), myTurn: !this.over, turnName: '', card: p.card, called: this.called, last: this.called[this.called.length - 1] || null, lineOpen: !this.lineBy, score: p.score };
  }
}
