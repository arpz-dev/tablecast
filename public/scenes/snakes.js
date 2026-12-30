// Snakes and Ladders: a big painted 10 x 10 board, wooden ladders and striped snakes, a pawn per player.
import { THREE, BaseView, Die, animate, canvasTex, latheFromPoints, plastic, ease, wait } from './common.js';
import { turnHud } from './hud.js';
import { JUMPS } from '../games/snakes.js';

const S = 1.2;
// square n (1..100) zigzags from the bottom left
function sq(n) {
  const k = n - 1, row = Math.floor(k / 10), col = row % 2 ? 9 - (k % 10) : k % 10;
  return [(col - 4.5) * S, (4.5 - row) * S];
}
const PAL = ['#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#f78c6b', '#83d483', '#a06cd5', '#4cc9f0'];

function boardTex() {
  return canvasTex(1200, 1200, (g, w) => {
    const u = w / 10;
    for (let n = 1; n <= 100; n++) {
      const [x, z] = sq(n), cx = (x / S + 5) * u, cy = (z / S + 5) * u;
      g.fillStyle = PAL[(n * 7 + Math.floor((n - 1) / 10)) % PAL.length]; g.fillRect(cx - u / 2, cy - u / 2, u, u);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(cx - u / 2, cy - u / 2, u, 4);
      g.fillStyle = 'rgba(20,10,40,0.75)'; g.font = '800 34px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(String(n), cx - u / 2 + 8, cy - u / 2 + 6);
    }
    const pt = n => { const [x, z] = sq(n); return [(x / S + 5) * u, (z / S + 5) * u]; };
    for (const [a, b] of Object.entries(JUMPS)) {
      const [x1, y1] = pt(+a), [x2, y2] = pt(b);
      if (b > +a) {
        // ladder: two rails and rungs
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len * 18, ny = dx / len * 18;
        g.strokeStyle = '#7a4a1e'; g.lineWidth = 9; g.lineCap = 'round';
        for (const s of [1, -1]) { g.beginPath(); g.moveTo(x1 + nx * s, y1 + ny * s); g.lineTo(x2 + nx * s, y2 + ny * s); g.stroke(); }
        g.lineWidth = 6;
        for (let k = 0.08; k < 1; k += 0.12) { g.beginPath(); g.moveTo(x1 + dx * k + nx, y1 + dy * k + ny); g.lineTo(x1 + dx * k - nx, y1 + dy * k - ny); g.stroke(); }
      } else {
        // snake: a wavy body from head (a) to tail (b)
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
        const col = ['#2e7d32', '#c62828', '#6a1b9a', '#ef6c00'][+a % 4];
        for (let pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? col : 'rgba(0,0,0,0.35)'; g.lineWidth = pass ? 20 : 26; g.lineCap = 'round';
          g.beginPath();
          for (let k = 0; k <= 1.001; k += 0.02) { const wv = Math.sin(k * Math.PI * 4) * 28 * (1 - k * 0.6); const x = x1 + dx * k + nx * wv, y = y1 + dy * k + ny * wv; k ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke();
        }
        g.fillStyle = col; g.beginPath(); g.arc(x1, y1, 20, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; for (const s of [1, -1]) { g.beginPath(); g.arc(x1 + nx * 9 * s, y1 + ny * 9 * s, 6, 0, Math.PI * 2); g.fill(); }
      }
    }
  }, { aniso: 8 });
}

export default class SnakesView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => ui.t('square', { n: p.pos })) }; }

  constructor(engine) {
    super(engine, { felt: '#1d2f55' });
    this.camBase = { dist: 13, height: 15, angle: 0 };
    this.camTarget.set(0, 0, 0.8);
    const board = new THREE.Mesh(new THREE.BoxGeometry(10 * S + 0.4, 0.3, 10 * S + 0.4), [0, 0, 1, 0, 0, 0].map(k => k ? new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: '#3b2a6b' })));
    board.position.y = 0.15; board.receiveShadow = true; this.scene.add(board);
    this.die = new Die(this.scene, 1.1); this.die.mesh.position.set(8.4, 0.55, 3);
    this.pawnGeo = latheFromPoints([[0, 0], [0.32, 0], [0.32, 0.08], [0.16, 0.2], [0.11, 0.55], [0.2, 0.62], [0.2, 0.68], [0, 0.7]]);
    this.headGeo = new THREE.SphereGeometry(0.17, 16, 12);
    this.pawns = []; this.rollId = -1; this.queue = Promise.resolve();
  }
  spot(n, i, count) {
    if (n === 0) return new THREE.Vector3(-7.2, 0.3, 5 - i * 0.8);
    const [x, z] = sq(n), a = i / Math.max(1, count) * Math.PI * 2, r = count > 1 ? 0.28 : 0;
    return new THREE.Vector3(x + Math.cos(a) * r, 0.3, z + Math.sin(a) * r);
  }
  build(players) {
    players.forEach(p => {
      const g = new THREE.Group(), m = plastic(p.color);
      const body = new THREE.Mesh(this.pawnGeo, m), head = new THREE.Mesh(this.headGeo, m); head.position.y = 0.8;
      body.castShadow = head.castShadow = true; g.add(body, head); this.scene.add(g);
      this.pawns.push({ g, pos: 0 });
    });
  }
  place(s) {
    s.players.forEach((p, i) => {
      const same = s.players.filter(q => q.pos === p.pos), k = same.indexOf(p);
      this.pawns[i].g.position.copy(this.spot(p.pos, p.pos ? k : i, same.length));
      this.pawns[i].pos = p.pos;
    });
  }
  setState(s) {
    if (!this.pawns.length) { this.build(s.players); this.place(s); }
    const fresh = s.rollId !== this.rollId; this.rollId = s.rollId;
    if (!fresh || !this.isGame || !s.last) { this.queue = this.queue.then(() => this.place(s)); return; }
    const last = s.last, i = s.players.findIndex(p => p.id === last.pid), pawn = this.pawns[i];
    this.queue = this.queue.then(async () => {
      await this.die.roll(last.die, new THREE.Vector3(8.4 + (Math.random() - 0.5), 0, 3 + Math.random()), new THREE.Vector3(9, 3, 6));
      // step square by square (backwards after a bounce), then ride the ladder or the snake
      const [from, to] = last.path, dirn = to >= from ? 1 : -1, steps = [];
      if (last.kind === 'bounce') { for (let n = from + 1; n <= 100; n++) steps.push(n); for (let n = 99; n >= to; n--) steps.push(n); }
      else for (let n = from + dirn; dirn > 0 ? n <= to : n >= to; n += dirn) steps.push(n);
      for (const n of steps) {
        const a = pawn.g.position.clone(), b = this.spot(n, 0, 1);
        await animate(170, (e, t) => { pawn.g.position.lerpVectors(a, b, e); pawn.g.position.y = 0.3 + Math.sin(t * Math.PI) * 0.5; });
      }
      if (last.path[2]) {
        await wait(150);
        const a = pawn.g.position.clone(), b = this.spot(last.path[2], 0, 1), up = last.kind === 'ladder';
        await animate(up ? 900 : 1100, (e, t) => { pawn.g.position.lerpVectors(a, b, e); pawn.g.position.y = 0.3 + (up ? Math.sin(t * Math.PI) * 0.4 : Math.abs(Math.sin(t * Math.PI * 4)) * 0.25); pawn.g.rotation.y = up ? 0 : t * Math.PI * 4; }, { easing: ease.inOut });
        pawn.g.rotation.y = 0;
      }
      this.place(s);
    });
  }
  demo() {
    const P = (name, color, pos) => ({ id: name, name, color, pos });
    this.setState({ players: [P('Ana', '#ff3b4e', 27), P('Leo', '#2f7bff', 45), P('Mia', '#22c55e', 63), P('Sam', '#ffcc00', 8)], rollId: 0, last: null });
    this.camBase = { dist: 9, height: 11, angle: 0.25 };
  }
}
