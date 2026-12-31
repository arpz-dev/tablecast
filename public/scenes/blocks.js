// Block Rain: the wells stand side by side like little arcade cabinets, one per player, built from glossy cubes.
// The falling piece is drawn on top of the settled ones; a player who is out goes dark.
import { THREE, BaseView, RoundedBoxGeometry, labelSprite } from './common.js';
import { turnHud, flash } from './hud.js';
import { W, H } from '../games/blocks.js';

const COLS = ['#000', '#22d3ee', '#facc15', '#a855f7', '#22c55e', '#ef4444', '#3b82f6', '#f97316', '#6b7280'];
const geo = new RoundedBoxGeometry(0.92, 0.92, 0.92, 2, 0.12); geo.userData.shared = true;

export default class BlocksView extends BaseView {
  static hud(s, ui) { return { chips: turnHud({ ...s, turnId: null, turn: -1 }, ui, p => p.out ? '💀 ' + p.score : `⭐ ${p.score} · ${p.lines}`) }; }
  constructor(engine) {
    super(engine, { table: false });
    this.wells = []; this.n = 0;
    this.mat = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.7, metalness: 0 });
  }
  build(players) {
    this.wells.forEach(w => this.scene.remove(w.g)); this.wells = [];
    const n = this.n = players.length, gap = W + 3, x0 = -(n - 1) * gap / 2;
    players.forEach((p, i) => {
      const g = new THREE.Group(); g.position.set(x0 + i * gap, 0, 0); this.scene.add(g);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, H + 0.6, 0.5), new THREE.MeshStandardMaterial({ color: '#0c0c1c', roughness: 0.8 }));
      frame.position.set(0, H / 2, -0.75); g.add(frame);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(W + 1, H + 1, 0.3), new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4, emissive: p.color, emissiveIntensity: 0.25 }));
      rim.position.set(0, H / 2, -1.05); g.add(rim);
      const cubes = new THREE.InstancedMesh(geo, this.mat, W * H + 4); cubes.castShadow = true; g.add(cubes);
      const name = labelSprite(p.name, { size: 1.6, color: p.color }); name.position.set(0, H + 1.8, 0); g.add(name);
      this.wells.push({ g, cubes, rim, out: false });
    });
    const wide = n * gap;
    this.camTarget.set(0, H / 2 + 1, 0);
    this.camBase = { dist: Math.max(28, wide * 1.02), height: H / 2 + 2.5, angle: 0 };
  }
  setState(s) {
    if (s.players.length !== this.n) this.build(s.players);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    s.players.forEach((p, i) => {
      const w = this.wells[i]; let k = 0;
      const put = (x, y, col) => { m.makeTranslation(x - W / 2 + 0.5, H - y - 0.5, 0); w.cubes.setMatrixAt(k, m); w.cubes.setColorAt(k, c.set(p.out ? '#2a2a33' : col)); k++; };
      for (let j = 0; j < W * H; j++) { const v = +p.grid[j]; if (v) put(j % W, Math.floor(j / W), COLS[v]); }
      for (const [x, y] of p.piece) if (y >= 0) put(x, y, COLS[p.k + 1]);
      w.cubes.count = k; w.cubes.instanceMatrix.needsUpdate = true; if (w.cubes.instanceColor) w.cubes.instanceColor.needsUpdate = true;
      if (p.out && !w.out && this.isGame) flash(this, '💀 ' + p.name);
      w.out = p.out; w.rim.material.emissiveIntensity = p.out ? 0 : 0.25;
      if (this.isGame && w.lines != null && p.lines - w.lines >= 4) flash(this, '✨ ' + p.name + ' ×4', 'gold');
      w.lines = p.lines;
    });
  }
  frame(dt, t) { this.wells.forEach((w, i) => { w.g.rotation.y = Math.sin(t * 0.4 + i) * 0.04; }); }
  demo() {
    const grid = a => { const g = new Array(W * H).fill(0); a.forEach(([x, y, v]) => g[y * W + x] = v); return g.join(''); };
    const rows = []; for (let y = 13; y < H; y++) for (let x = 0; x < W; x++) if ((x * 7 + y * 3) % 5 && !(y === 13 && x > 5)) rows.push([x, y, 1 + (x + y) % 7]);
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', grid: grid(rows), piece: [[4, 6], [5, 6], [4, 7], [5, 7]], k: 1, score: 1200, lines: 9, out: false },
      { name: 'Leo', color: '#2f7bff', grid: grid(rows.filter(([x, y]) => y > 14)), piece: [[3, 3], [4, 3], [5, 3], [4, 4]], k: 2, score: 800, lines: 5, out: false }] });
    this.camBase = { dist: 22, height: 10, angle: 0.25 };
  }
}
