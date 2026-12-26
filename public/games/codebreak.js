// Code breaker: guess the hidden code of 4 coloured pegs (6 colours, repeats allowed) in at most 10 tries.
// Each guess shows how many pegs are the right colour in the right place (black) and right colour in the wrong place (white).
// Everyone races to crack the same code.
import { Race } from './race.js';
import { rnd } from './common.js';

export const PEGS = 4, COLORS = 6, TRIES = 10;

export function grade(code, guess) {
  let black = 0, white = 0; const a = [], b = [];
  for (let i = 0; i < PEGS; i++) { if (code[i] === guess[i]) black++; else { a.push(code[i]); b.push(guess[i]); } }
  for (const g of b) { const k = a.indexOf(g); if (k >= 0) { white++; a.splice(k, 1); } }
  return { black, white };
}

export default class CodeBreak extends Race {
  static meta = { cat: 'solo', tag: 'solo', name: 'Code Breaker', min: 1, max: 6, botFill: 1, players: '1-6' };

  constructor(seats) {
    const code = Array.from({ length: PEGS }, () => rnd(COLORS));
    CodeBreak.nextCode = code;
    super(seats);
    this.code = code;
  }
  make() { return { rows: [] }; }

  play(p, m) {
    if (m.a !== 'guess' || !Array.isArray(m.g) || m.g.length !== PEGS || !m.g.every(x => Number.isInteger(x) && x >= 0 && x < COLORS)) return { error: 'e.illegal' };
    const g = grade(this.code, m.g);
    p.b.rows.push({ g: m.g.slice(), ...g });
    p.moves++;
    if (g.black === PEGS) this.finish(p, true);
    else if (p.b.rows.length >= TRIES) this.finish(p, false);
  }
  rankKey(p) { return p.solved ? p.moves : 100; }
  scoreText(p) { return p.solved ? { k: 'cb.tries', p: { n: p.moves } } : p.done ? { k: 'cb.failed' } : { k: 'cb.tries', p: { n: p.moves } }; }
  // nobody sees other players' guesses until the end, only their feedback pegs; the code is revealed at the end
  view(p, own) {
    const show = own || this.over || p.done || this.players.length === 1;
    return { rows: p.b.rows.map(r => ({ g: show ? r.g : null, black: r.black, white: r.white })), code: this.over || (own && p.done) ? this.code : null };
  }
}
