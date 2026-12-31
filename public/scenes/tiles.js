// Tile Rummy: cream tiles with coloured numbers lie face up in the middle of the table, one row per set; the
// tiles laid this turn glow. Every player has a wooden rack in front of them with their tiles standing face away.
import { THREE, BaseView, RoundedBoxGeometry, canvasTex, labelSprite } from './common.js';
import { turnHud } from './hud.js';

const TCOL = ['#d62839', '#1d6fe0', '#e08a00', '#1b1b22'];
const TW = 0.62, TH = 0.86, TD = 0.18;
const geo = new RoundedBoxGeometry(TW, TD, TH, 2, 0.05); geo.userData.shared = true;
const side = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.5 }); side.userData.shared = true;
const faces = {};
function faceMat(n, c) {
  const k = n + '-' + c;
  return faces[k] ||= Object.assign(new THREE.MeshStandardMaterial({ roughness: 0.45, map: canvasTex(128, 176, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
    g.fillStyle = TCOL[c]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 92px Inter, system-ui, sans-serif';
    g.fillText(n ? n : '☺', w / 2, h / 2 + 4);
    if (n) { g.beginPath(); g.arc(w / 2, h - 22, 8, 0, 7); g.fill(); }
  }) }), { userData: { shared: true } });
}
export function tileMesh(n, c) { return new THREE.Mesh(geo, [side, side, faceMat(n, c), side, side, side]); }

const seat = (i, n, r = 7.4) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.82); };

export default class TilesView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `🀫 ${p.tiles}${p.melded ? '' : ' · 30'}`) }; }
  constructor(engine) {
    super(engine, { felt: '#18425e' });
    this.camBase = { dist: 11, height: 15, angle: 0 };
    this.setG = new THREE.Group(); this.scene.add(this.setG);
    this.racks = []; this.moveId = -1;
    this.back = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.5 });
  }
  rack(i, p, n) {
    let r = this.racks[i];
    if (!r) {
      const g = new THREE.Group(); g.position.copy(seat(i, n)); g.lookAt(0, 0, 0); this.scene.add(g);
      const wood = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.7 })); wood.position.y = 0.25; wood.castShadow = true; g.add(wood);
      const name = labelSprite(p.name, { size: 0.8, color: p.color }); name.position.set(0, 1.9, -0.6); g.add(name);
      r = this.racks[i] = { g, tiles: [], n: -1 };
    }
    return r;
  }
  setState(s) {
    const n = s.players.length;
    s.players.forEach((p, i) => {
      const r = this.rack(i, p, n);
      if (r.n === p.tiles) return;
      r.n = p.tiles; r.tiles.forEach(m => r.g.remove(m)); r.tiles = [];
      const k = Math.min(p.tiles, 20), step = Math.min(0.42, 6 / Math.max(k, 1));
      for (let j = 0; j < k; j++) { const m = new THREE.Mesh(geo, this.back); m.scale.setScalar(Math.min(0.62, step * 0.9 / 0.62)); m.rotation.x = -1.35; m.position.set((j - (k - 1) / 2) * step, 0.75, 0.15); r.g.add(m); r.tiles.push(m); }
    });
    if (s.moveId === this.moveId) return;
    this.moveId = s.moveId;
    this.setG.clear();
    // sets flow in rows across the middle of the table
    const maxW = 9.5; let x = 0, z = 0, rows = [[]];
    for (const set of s.table) { const w = set.tiles.length * (TW + 0.04) + 0.5; if (x + w > maxW && x > 0) { rows.push([]); x = 0; } rows[rows.length - 1].push({ set, x, w }); x += w; }
    rows.forEach((row, ri) => {
      const total = row.reduce((a, r) => Math.max(a, r.x + r.w), 0);
      z = (ri - (rows.length - 1) / 2) * (TH + 0.35);
      for (const { set, x } of row) set.tiles.forEach(([tn, tc], j) => {
        const m = tileMesh(tn, tc); m.position.set(x + j * (TW + 0.04) - total / 2 + TW / 2, TD / 2 + 0.03, z); m.castShadow = true;
        if (set.fresh) m.position.y += 0.08;
        this.setG.add(m);
      });
    });
    const depth = rows.length * (TH + 0.35);
    this.setG.scale.setScalar(Math.min(1, 7 / Math.max(depth, 1)));
  }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', tiles: 9 }, { name: 'Leo', color: '#2f7bff', tiles: 12 }, { name: 'Mia', color: '#22c55e', tiles: 7 }],
      table: [{ tiles: [[7, 0], [7, 1], [7, 3]] }, { tiles: [[3, 1], [4, 1], [5, 1], [6, 1]] }, { tiles: [[10, 2], [11, 2], [0, 0], [13, 2]], fresh: true }, { tiles: [[1, 0], [1, 2], [1, 3], [1, 1]] }], moveId: 1, pool: 50 });
    this.camBase = { dist: 6, height: 8, angle: 0.3 };
  }
}
