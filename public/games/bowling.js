// Bowling (ten-pin): up to 4 lanes played at the same time in split screen; with more players, lane-mates take turns.
// The throw (aim, speed, spin) comes from a swipe on the phone. A small deterministic 2D simulation decides which pins fall,
// and the big screen replays exactly the same simulation to animate it.
import { msg, pub, clamp, gauss } from './common.js';

export const LANE = { width: 1.05, length: 18.29, ballR: 0.109, pinR: 0.06, gutter: 0.13 };
// pin spots: head pin at z = 0, rows going away from the bowler (towards -z)
export const PINS = [];
for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) PINS.push([(k - row / 2) * 0.3048, -row * 0.2639]);
const FRAMES = 10;
const MAX_LANES = 4;

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// params: { x, angle, speed, hook } · standing: bool[10] · returns { knocked: bool[10], duration, frames? }
export function simulate(params, standing, seed, record = false) {
  const R = rng(seed), dt = 1 / 240, half = LANE.width / 2;
  const ball = { x: clamp(params.x, -half + 0.05, half - 0.05), z: LANE.length, vx: 0, vz: 0, gutter: false, m: 7 };
  const sp = clamp(params.speed, 3, 11);
  ball.vx = Math.sin(params.angle) * sp; ball.vz = -Math.cos(params.angle) * sp;
  const pins = PINS.map(([x, z], i) => ({ x, z, vx: 0, vz: 0, up: !!standing[i], down: false, gone: !standing[i], fallT: -1, m: 1.5 }));
  const frames = [];
  let t = 0, lastRec = -1;
  const knock = (p, vx, vz) => {
    if (!p.up) return;
    p.up = false; p.down = true; p.fallT = t;
    p.vx = vx * (0.85 + R() * 0.3); p.vz = vz * (0.85 + R() * 0.3);
  };
  while (t < 7) {
    // ball: the hook bites in the last part of the lane
    if (!ball.gutter) {
      const bite = clamp((12 - ball.z) / 10, 0, 1);
      ball.vx += (params.hook || 0) * 1.5 * bite * bite * dt;
      if (Math.abs(ball.x) > half - LANE.ballR * 0.35 && ball.z > -0.3) { ball.gutter = true; ball.x = Math.sign(ball.x) * (half + LANE.gutter * 0.75); ball.vx = 0; }
    }
    ball.vz *= 1 - 0.02 * dt;
    if (ball.z > -1.4) { ball.x += ball.vx * dt; ball.z += ball.vz * dt; } else { ball.vx = ball.vz = 0; }
    // collisions with the ball
    if (!ball.gutter) for (const p of pins) {
      if (p.gone) continue;
      const dx = p.x - ball.x, dz = p.z - ball.z, d = Math.hypot(dx, dz), min = LANE.ballR + LANE.pinR;
      if (d < min && d > 0) {
        const nx = dx / d, nz = dz / d;
        const rel = (ball.vx - p.vx) * nx + (ball.vz - p.vz) * nz;
        if (rel > 0) {
          const j = (1 + 0.6) * rel / (1 / ball.m + 1 / p.m);
          if (p.up) { knock(p, p.vx, p.vz); }
          p.vx += j / p.m * nx + (R() - 0.5) * 0.4; p.vz += j / p.m * nz;
          ball.vx -= j / ball.m * nx; ball.vz -= j / ball.m * nz;
          // deflection slows the ball a little
          ball.vz *= 0.97;
        }
        p.x = ball.x + nx * min; p.z = ball.z + nz * min;
      }
    }
    // flying pins hit the others
    for (const a of pins) {
      if (!a.down || a.gone) continue;
      a.x += a.vx * dt; a.z += a.vz * dt;
      const sp2 = Math.hypot(a.vx, a.vz);
      if (sp2 > 0) { const f = Math.max(0, 1 - 2.2 * dt / sp2); a.vx *= f; a.vz *= f; }
      // side boards (kickbacks) and the pit
      const wall = half + LANE.gutter + 0.25;
      if (Math.abs(a.x) > wall) { a.x = Math.sign(a.x) * wall; a.vx = -a.vx * 0.5; }
      if (a.z < -1.6) { a.vx = a.vz = 0; }
      for (const b of pins) {
        if (b === a || b.gone) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = LANE.pinR * 2.3;
        if (d < min && d > 0) {
          const nx = dx / d, nz = dz / d, rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          if (rel > 0.35 || (rel > 0 && b.down)) {
            if (b.up) knock(b, 0, 0);
            const j = 0.9 * rel / 2;
            b.vx += j * nx + (R() - 0.5) * 0.25; b.vz += j * nz; a.vx -= j * nx; a.vz -= j * nz;
          }
        }
      }
    }
    if (record && t - lastRec >= 1 / 60 - 1e-9) {
      lastRec = t;
      frames.push({ t, b: [ball.x, ball.z, ball.gutter ? 1 : 0], p: pins.map(p => [p.x, p.z, p.down ? 1 : 0]) });
    }
    t += dt;
    const moving = pins.some(p => p.down && Math.hypot(p.vx, p.vz) > 0.05);
    if (ball.z < -1.3 && !moving) break;
  }
  const knocked = pins.map(p => p.down);
  if (record) frames.push({ t, b: [ball.x, ball.z, ball.gutter ? 1 : 0], p: pins.map(p => [p.x, p.z, p.down ? 1 : 0]), fallT: pins.map(p => p.fallT) });
  return { knocked, duration: t, frames, fallT: pins.map(p => p.fallT) };
}

// standard ten-pin scoring: running totals per frame (null while unknown)
export function scoreFrames(frames) {
  const rolls = frames.flat(), out = []; let i = 0, total = 0;
  for (let f = 0; f < FRAMES; f++) {
    const fr = frames[f]; if (!fr || !fr.length) break;
    let v = null;
    if (f < FRAMES - 1) {
      if (fr[0] === 10) v = rolls.length > i + 2 ? 10 + rolls[i + 1] + rolls[i + 2] : null, i += 1;
      else if (fr.length === 2 && fr[0] + fr[1] === 10) v = rolls.length > i + 2 ? 10 + rolls[i + 2] : null, i += 2;
      else if (fr.length === 2) v = fr[0] + fr[1], i += 2;
      else { i += fr.length; }
    } else {
      const done = fr.length === 3 || (fr.length === 2 && fr[0] + fr[1] < 10);
      v = done ? fr.reduce((a, b) => a + b, 0) : null;
    }
    if (v == null) { out.push(null); continue; }
    total += v; out.push(total);
  }
  return out;
}

export default class Bowling {
  static meta = { cat: 'sports', tag: 'split', name: 'Bowling', min: 1, max: 8, botFill: 2, players: '1-8' };

  constructor(seats) {
    const nLanes = Math.min(MAX_LANES, seats.length);
    this.players = seats.map((s, i) => ({ ...s, lane: i % nLanes, frames: [], fi: 0 }));
    this.lanes = Array.from({ length: nLanes }, (_, l) => ({
      queue: this.players.filter(p => p.lane === l).map(p => p.id), ptr: 0, pins: new Array(10).fill(true),
      throwId: 0, last: null, readyAt: 0, done: false,
    }));
    this.over = false; this.winner = null;
    this.msg = msg('bw.first');
  }

  player(id) { return this.players.find(p => p.id === id); }
  laneCur(l) { const L = this.lanes[l]; return L.done ? null : this.player(L.queue[L.ptr]); }

  throwBall(p, params) {
    const L = this.lanes[p.lane], before = L.pins.slice();
    const seed = (Math.random() * 2 ** 31) | 0;
    const res = simulate(params, before, seed);
    const knocked = res.knocked.filter((k, i) => k && before[i]).length;
    const fr = p.frames[p.fi] ||= [];
    fr.push(knocked);
    L.pins = before.map((s, i) => s && !res.knocked[i]);
    L.throwId++;
    L.last = { id: L.throwId, pid: p.id, params, seed, before, knocked, ball: fr.length };
    L.readyAt = Date.now() + res.duration * 1000 + 2300;
    // what happened
    const strike = fr.length === 1 && knocked === 10 || (p.fi === FRAMES - 1 && knocked === 10 && before.every(Boolean));
    const spare = !strike && fr.length >= 2 && !L.pins.some(Boolean) && before.some(Boolean);
    L.last.result = strike ? 'strike' : spare ? 'spare' : knocked === 0 ? 'miss' : 'pins';
    this.msg = msg(strike ? 'bw.strike' : spare ? 'bw.spare' : knocked === 0 ? 'bw.zero' : 'bw.pins', { name: p.name, n: knocked });
    // frame flow
    let frameDone = false;
    if (p.fi < FRAMES - 1) frameDone = fr[0] === 10 || fr.length === 2;
    else {
      const [a, b] = fr;
      if (fr.length === 1) { if (a === 10) L.pins = new Array(10).fill(true); }
      else if (fr.length === 2) { if (a === 10 || a + b >= 10) { if (!L.pins.some(Boolean)) L.pins = new Array(10).fill(true); } else frameDone = true; }
      else frameDone = true;
    }
    if (frameDone) {
      p.fi++;
      L.pins = new Array(10).fill(true);
      // next lane-mate who still has frames to play
      for (let k = 1; k <= L.queue.length; k++) {
        const n = (L.ptr + k) % L.queue.length;
        if (this.player(L.queue[n]).fi < FRAMES) { L.ptr = n; break; }
      }
      if (L.queue.every(id => this.player(id).fi >= FRAMES)) L.done = true;
    }
    if (this.lanes.every(x => x.done)) {
      this.over = true;
      const totals = this.players.map(x => this.total(x)), best = Math.max(...totals);
      this.winner = totals.indexOf(best);
      this.msg = msg('bw.win', { name: this.players[this.winner].name, n: best });
      this.overAt = Date.now() + res.duration * 1000;
    }
  }
  total(p) { const s = scoreFrames(p.frames).filter(v => v != null); return s.length ? s[s.length - 1] : 0; }

  action(pid, m) {
    if (this.over) return;
    const p = this.player(pid); if (!p) return;
    if (this.laneCur(p.lane)?.id !== pid) return { error: 'e.notTurn' };
    if (Date.now() < this.lanes[p.lane].readyAt) return { error: 'e.wait' };
    if (m.a !== 'throw') return;
    const n = v => Number.isFinite(v) ? v : 0;
    this.throwBall(p, { x: clamp(n(m.x), -0.45, 0.45), angle: clamp(n(m.angle), -0.07, 0.07), speed: clamp(n(m.speed), 3.5, 10.5), hook: clamp(n(m.hook), -1, 1) });
  }

  // ---- computer players: aim at the pocket with some wobble ----
  botToAct() {
    if (this.over) return null;
    let best = null;
    this.lanes.forEach((L, l) => { const p = this.laneCur(l); if (p?.bot && (!best || L.readyAt < best.at)) best = { id: p.id, at: L.readyAt }; });
    this.nextBot = best;
    return best?.id || null;
  }
  botDelay() { return Math.max(500, (this.nextBot?.at || 0) - Date.now() + 500 + Math.random() * 700); }
  botStep(id) {
    const p = this.player(id); if (!p || Date.now() < this.lanes[p.lane].readyAt) return;
    const L = this.lanes[p.lane];
    // pick a style, then try a fan of angles in a quick simulation and keep the best one (plus a human-like wobble)
    const x = clamp(0.18 + gauss() * 0.08, -0.4, 0.4), hook = clamp(-0.45 + gauss() * 0.2, -1, 0), speed = clamp(7.4 + gauss() * 0.7, 5, 10);
    let best = 0, bestN = -1;
    for (let a = -0.03; a <= 0.03; a += 0.002) {
      const n = simulate({ x, angle: a, speed, hook }, L.pins, 7).knocked.filter((k, i) => k && L.pins[i]).length;
      if (n > bestN) { bestN = n; best = a; }
    }
    this.throwBall(p, { x, angle: best + gauss() * 0.0025, speed, hook });
  }

  publicState() {
    return {
      players: this.players.map(p => ({ ...pub(p), lane: p.lane, frames: p.frames, fi: p.fi, totals: scoreFrames(p.frames), total: this.total(p) })),
      lanes: this.lanes.map((L, l) => ({ pins: L.pins, throwId: L.throwId, last: L.last, cur: this.laneCur(l)?.id || null, done: L.done })),
      over: this.over, winner: this.winner, msg: this.msg,
    };
  }
  privateState(pid) {
    const p = this.player(pid);
    if (!p) return { spectator: true, msg: this.msg };
    const L = this.lanes[p.lane], mine = this.laneCur(p.lane)?.id === pid;
    return {
      myTurn: !this.over && mine, readyIn: Math.max(0, L.readyAt - Date.now()), lane: p.lane, pins: L.pins, frame: Math.min(p.fi + 1, FRAMES),
      ball: (p.frames[p.fi]?.length || 0) + 1, total: this.total(p), last: L.last && { pid: L.last.pid, result: L.last.result, knocked: L.last.knocked },
      turnName: this.laneCur(p.lane)?.name || '', over: this.over, winner: this.winner, msg: this.msg,
    };
  }
}
