// Mines: a field of raised tiles. Opened squares sink and show their number; flags are little pennants in the
// colour of whoever planted them; when it is over the mines come up.
import { THREE, BaseView, animate, canvasTex, RoundedBoxGeometry, ease } from './common.js';
import { turnHud } from './hud.js';
import { W, H } from '../games/mines.js';

const S = 0.95, NUMC = ['', '#2f7bff', '#16a34a', '#e11d48', '#7c3aed', '#b45309', '#0891b2', '#111', '#666'];
const at = i => [((i % W) - (W - 1) / 2) * S, (Math.floor(i / W) - (H - 1) / 2) * S];

export default class MinesView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ▣`), score: `<div class="ppscore"><div class="ppside"><span>💣</span><b>${s.mines - s.flags}</b></div></div>` }; }
  static overTitle(s, ui) { return s.won ? ui.t('mn.won') : ui.t('mn.lost'); }

  constructor(engine) {
    super(engine, { felt: '#1f3d2a' });
    this.camBase = { dist: 9, height: 12, angle: 0 };
    this.camTarget.set(0, 0, 0.6);
    const base = new THREE.Mesh(new RoundedBoxGeometry(W * S + 0.6, 0.3, H * S + 0.6, 3, 0.1), new THREE.MeshStandardMaterial({ color: '#2b3448', roughness: 0.8 }));
    base.position.y = 0.15; base.receiveShadow = true; this.scene.add(base);
    const tileGeo = new RoundedBoxGeometry(S * 0.92, 0.36, S * 0.92, 2, 0.08);
    this.upMat = new THREE.MeshStandardMaterial({ color: '#6ea8ff', roughness: 0.45 });
    this.upMat2 = new THREE.MeshStandardMaterial({ color: '#5b95ee', roughness: 0.45 });
    const numMats = NUMC.map((c, n) => new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(128, 128, (g, w) => {
      g.fillStyle = '#e8e2d4'; g.fillRect(0, 0, w, w);
      if (n) { g.fillStyle = c; g.font = '900 92px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, w / 2 + 6); }
    }) }));
    const side = new THREE.MeshStandardMaterial({ color: '#cfc7b4' });
    this.numMat = n => [side, side, numMats[n], side, side, side];
    this.tiles = [];
    for (let i = 0; i < W * H; i++) {
      const m = new THREE.Mesh(tileGeo, (i + Math.floor(i / W)) % 2 ? this.upMat : this.upMat2); const [x, z] = at(i);
      m.position.set(x, 0.48, z); m.castShadow = m.receiveShadow = true; this.scene.add(m); this.tiles.push({ m, open: false, flag: null });
    }
    this.flagGeo = new THREE.ConeGeometry(0.2, 0.42, 3); this.flagGeo.rotateZ(-Math.PI / 2); this.flagGeo.translate(0.2, 0.5, 0);
    this.poleGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6); this.poleGeo.translate(0, 0.37, 0);
    this.mineGeo = new THREE.IcosahedronGeometry(0.28, 1);
    this.shown = false;
  }
  setState(s) {
    s.open.forEach((o, i) => {
      const tile = this.tiles[i];
      if (o && !tile.open) {
        tile.open = true; tile.m.material = this.numMat(s.num[i]);
        if (this.isGame) animate(220, e => { tile.m.position.y = 0.48 - e * 0.22; }, { easing: ease.out, delay: Math.random() * 120 }); else tile.m.position.y = 0.26;
      }
      const f = s.flag[i];
      if (f !== tile.flag) {
        if (tile.fm) { this.scene.remove(tile.fm); tile.fm = null; }
        tile.flag = f;
        if (f != null) {
          const g = new THREE.Group(), col = s.players[f]?.color || '#ff3b4e';
          g.add(new THREE.Mesh(this.poleGeo, new THREE.MeshStandardMaterial({ color: '#ddd' })), new THREE.Mesh(this.flagGeo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 })));
          const [x, z] = at(i); g.position.set(x, 0.66, z); this.scene.add(g); tile.fm = g;
        }
      }
    });
    if (s.mine && !this.shown) {
      this.shown = true;
      s.mine.forEach((m, i) => {
        if (!m) return;
        const boom = i === s.boom, mesh = new THREE.Mesh(this.mineGeo, new THREE.MeshStandardMaterial({ color: boom ? '#ff2d2d' : '#1a1a1f', emissive: boom ? '#ff2d2d' : '#000', emissiveIntensity: 0.8, metalness: 0.4, roughness: 0.3 }));
        const [x, z] = at(i); mesh.position.set(x, 0.95, z); this.scene.add(mesh);
        if (this.isGame) animate(400, e => { mesh.scale.setScalar(e * (boom ? 1.6 : 1)); }, { delay: Math.random() * 600, easing: ease.out });
      });
    }
  }
  demo() {
    const n = W * H, open = new Array(n).fill(false), flag = new Array(n).fill(null), num = new Array(n).fill(-1);
    const nums = [0, 0, 1, 2, 1, 0, 1, 3, 2, 1, 0, 0];
    for (let y = 3; y < 9; y++) for (let x = 0; x < 9; x++) { const i = y * W + x; open[i] = (x + y) % 7 !== 0; num[i] = nums[(x * 3 + y) % nums.length]; }
    flag[2 * W + 3] = 0; flag[5 * W + 9] = 1;
    this.setState({ open, flag, num, mine: null, players: [{ color: '#ff3b4e' }, { color: '#ffcc00' }] });
    this.camBase = { dist: 7, height: 9, angle: 0.3 };
  }
}
