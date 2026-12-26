// Peg solitaire on the English 33-hole cross: jump a peg over a neighbour into an empty hole to remove it.
// Finish with a single peg (in the centre for a perfect game). Several players race on their own boards.
import { Race } from './race.js';

export const N = 7;
export const valid = i => { const r = Math.floor(i / N), c = i % N; return (r >= 2 && r <= 4) || (c >= 2 && c <= 4); };
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function jumps(b, from) {
  const out = [], r = Math.floor(from / N), c = from % N;
  if (b[from] !== 1) return out;
  for (const [dr, dc] of DIRS) {
    const r2 = r + dr * 2, c2 = c + dc * 2; if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) continue;
    const mid = (r + dr) * N + c + dc, to = r2 * N + c2;
    if (b[mid] === 1 && b[to] === 0) out.push({ from, to, mid });
  }
  return out;
}
export const allJumps = b => b.flatMap((v, i) => jumps(b, i));

export default class Peg extends Race {
  static meta = { cat: 'solo', tag: 'solo', name: 'Peg Solitaire', min: 1, max: 6, botFill: 1, players: '1-6' };

  make() { return Array.from({ length: N * N }, (_, i) => !valid(i) ? -1 : i === 24 ? 0 : 1); }
  pegs(p) { return p.b.filter(v => v === 1).length; }

  play(p, m) {
    if (m.a === 'undo') { const last = p.hist?.pop(); if (!last) return; p.b[last.from] = 1; p.b[last.mid] = 1; p.b[last.to] = 0; p.moves--; p.last = null; return; }
    if (m.a !== 'jump') return;
    const mv = jumps(p.b, m.from).find(j => j.to === m.to);
    if (!mv) return { error: 'e.illegal' };
    p.b[mv.from] = 0; p.b[mv.mid] = 0; p.b[mv.to] = 1;
    (p.hist ||= []).push(mv); p.moves++; p.last = { ...mv, n: p.moves };
    if (!allJumps(p.b).length) this.finish(p, this.pegs(p) === 1);
  }
  rankKey(p) { return this.pegs(p) * 2 - (this.pegs(p) === 1 && p.b[24] === 1 ? 1 : 0); }
  scoreText(p) { return { k: 'peg.left', p: { n: this.pegs(p) } }; }
  view(p) { return { cells: p.b, last: p.last || null, canUndo: !!p.hist?.length && !p.done }; }
}
