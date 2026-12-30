// Shared flat-table physics for the flicking games (marbles, carrom): round bodies sliding with friction inside a
// rectangle with cushions, bumping into each other, and dropping into holes. The rules side simulates a whole shot
// at once and sends the frames, so every screen replays exactly the same thing.
const STEP = 1 / 240;

// bodies: [{ x, z, r, m, ...anything }]; k: the body that is shot with velocity (vx, vz)
// opts: { w, h, friction, bounce, holes: [{ x, z, r }], holeSpeed, maxT }
// returns { bodies (final, with .in = hole index for the ones that dropped), frames, first: index first touched by k, hits: [indices touched by k] }
export function shoot(bodies, k, vx, vz, opts) {
  const { w, h, friction = 1, bounce = 0.6, holes = [], holeSpeed = 3, maxT = 10 } = opts;
  const b = bodies.map(o => ({ ...o, vx: 0, vz: 0 }));
  b[k].vx = vx; b[k].vz = vz;
  const frames = [], hits = new Set(); let first = -1, t = 0, rec = 1;
  const snap = () => frames.push(b.map(o => o.in != null ? null : [+o.x.toFixed(3), +o.z.toFixed(3)]));
  while (t < maxT) {
    let moving = false;
    for (const o of b) {
      if (o.in != null) continue;
      const v = Math.hypot(o.vx, o.vz);
      if (v < 0.005) { o.vx = o.vz = 0; continue; }
      moving = true;
      const nv = Math.max(0, v - friction * STEP); o.vx *= nv / v; o.vz *= nv / v;
      o.x += o.vx * STEP; o.z += o.vz * STEP;
      if (o.x < o.r) { o.x = o.r; o.vx = -o.vx * bounce; }
      if (o.x > w - o.r) { o.x = w - o.r; o.vx = -o.vx * bounce; }
      if (o.z < o.r) { o.z = o.r; o.vz = -o.vz * bounce; }
      if (o.z > h - o.r) { o.z = h - o.r; o.vz = -o.vz * bounce; }
      // a hole swallows a body whose centre is over it, unless it is going fast enough to jump it
      for (let i = 0; i < holes.length; i++) {
        const H = holes[i], d = Math.hypot(o.x - H.x, o.z - H.z);
        if (d < H.r) {
          if (nv < holeSpeed || d < H.r * 0.35) { o.in = i; o.x = H.x; o.z = H.z; o.vx = o.vz = 0; break; }
          // rolling over the rim pulls it a little towards the middle
          o.vx += (H.x - o.x) * 6 * STEP; o.vz += (H.z - o.z) * 6 * STEP;
        }
      }
    }
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j]; if (p.in != null || q.in != null) continue;
      const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), min = p.r + q.r;
      if (d >= min || d < 1e-9) continue;
      if (i === k || j === k) { const o = i === k ? j : i; hits.add(o); if (first < 0) first = o; }
      const nx = dx / d, nz = dz / d, push = (min - d) / 2;
      p.x -= nx * push; p.z -= nz * push; q.x += nx * push; q.z += nz * push;
      const rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
      if (rel <= 0) continue;
      const imp = (1.92 * rel) / (1 / p.m + 1 / q.m);
      p.vx -= imp / p.m * nx; p.vz -= imp / p.m * nz; q.vx += imp / q.m * nx; q.vz += imp / q.m * nz;
    }
    t += STEP;
    if ((rec += STEP) >= 1 / 30) { rec = 0; snap(); }
    if (!moving) break;
  }
  snap();
  return { bodies: b.map(({ vx, vz, ...o }) => o), frames, first, hits: [...hits] };
}
