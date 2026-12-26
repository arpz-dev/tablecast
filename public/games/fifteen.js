// The 15 puzzle: slide the tiles into order 1-15 using the empty space. Everyone races on the same shuffle.
import { Race } from './race.js';
import { rnd } from './common.js';

export const N = 4;
const SOLVED = [...Array.from({ length: N * N - 1 }, (_, i) => i + 1), 0];
const neighbours = i => { const r = Math.floor(i / N), c = i % N, o = []; if (r) o.push(i - N); if (r < N - 1) o.push(i + N); if (c) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };

// a random walk from the solved state is always solvable
function shuffled() {
  const b = SOLVED.slice(); let e = N * N - 1, prev = -1;
  for (let k = 0; k < 300; k++) { const opts = neighbours(e).filter(x => x !== prev); const n = opts[rnd(opts.length)]; [b[e], b[n]] = [b[n], b[e]]; prev = e; e = n; }
  return b;
}

// tap a tile in the row or column of the gap: that tile and the ones between slide
export function slide(b, i) {
  const e = b.indexOf(0), re = Math.floor(e / N), ce = e % N, ri = Math.floor(i / N), ci = i % N;
  if (i === e || (re !== ri && ce !== ci)) return null;
  const step = re === ri ? Math.sign(ci - ce) : Math.sign(ri - re) * N;
  const nb = b.slice(); let cur = e, moved = [];
  while (cur !== i) { const nx = cur + step; nb[cur] = nb[nx]; moved.push(nb[cur]); cur = nx; }
  nb[i] = 0;
  return { b: nb, moved };
}
export const isSolved = b => b.every((v, i) => v === SOLVED[i]);

export default class Fifteen extends Race {
  static meta = { cat: 'solo', tag: 'solo', name: '15 Puzzle', min: 1, max: 6, botFill: 1, players: '1-6' };

  constructor(seats) { Fifteen.start = shuffled(); super(seats); }
  make() { return Fifteen.start.slice(); }

  play(p, m) {
    if (m.a !== 'slide' || !(m.i >= 0 && m.i < N * N)) return { error: 'e.illegal' };
    const r = slide(p.b, m.i); if (!r) return { error: 'e.illegal' };
    p.b = r.b; p.moves += r.moved.length; p.lastMove = { moved: r.moved, n: p.moves };
    if (isSolved(p.b)) this.finish(p, true);
  }
  rankKey(p) { return p.solved ? p.time - this.t0 : 1e12; }
  scoreText(p) { return { k: 'ft.moves', p: { n: p.moves } }; }
  view(p) { return { tiles: p.b, last: p.lastMove || null }; }
}
