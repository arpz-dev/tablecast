// The 15 puzzle: chunky numbered tiles in a wooden tray that slide when played.
import { THREE, canvasTex, animate, RoundedBoxGeometry } from './common.js';
import { RaceView } from './race.js';
import { N } from '../games/fifteen.js';

const S = 1.15;
const at = i => [((i % N) - 1.5) * S, (Math.floor(i / N) - 1.5) * S];
let tileGeo;

function tileTex(n) {
  return canvasTex(128, 128, (g, w) => {
    const grd = g.createLinearGradient(0, 0, w, w); grd.addColorStop(0, n % 2 ? '#ffefd0' : '#ffe2b0'); grd.addColorStop(1, n % 2 ? '#f5d49a' : '#efc27c');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
    g.fillStyle = '#5a2d12'; g.font = '800 70px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, w / 2 + 4);
  });
}

export default class FifteenView extends RaceView {
  constructor(engine) { super(engine, { felt: '#4a1f2c' }); this.view = { dist: 5.6, height: 7.6 }; this.texes = {}; }

  build() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#6b3d1f', roughness: 0.5 });
    const tray = new THREE.Mesh(new RoundedBoxGeometry(N * S + 0.6, 0.3, N * S + 0.6, 4, 0.12), wood); tray.position.y = 0.15; tray.castShadow = tray.receiveShadow = true; g.add(tray);
    tileGeo ||= Object.assign(new RoundedBoxGeometry(S - 0.07, 0.32, S - 0.07, 4, 0.1), { userData: { shared: true } });
    g.userData = { tiles: {} };
    for (let n = 1; n < N * N; n++) {
      this.texes[n] ||= tileTex(n);
      const side = new THREE.MeshStandardMaterial({ color: '#e9b870', roughness: 0.4 });
      const top = new THREE.MeshStandardMaterial({ map: this.texes[n], roughness: 0.35 });
      const m = new THREE.Mesh(tileGeo, [side, side, top, side, side, side]); m.castShadow = true;
      g.add(m); g.userData.tiles[n] = m;
    }
    return g;
  }

  update(g, p, i, first) {
    const T = g.userData.tiles;
    p.b.tiles.forEach((n, k) => {
      if (!n) return;
      const m = T[n], [x, z] = at(k);
      if (first || Math.hypot(m.position.x - x, m.position.z - z) > 1.5 * S) m.position.set(x, 0.46, z);
      else if (m.position.x !== x || m.position.z !== z) { const fx = m.position.x, fz = m.position.z; animate(140, e => m.position.set(fx + (x - fx) * e, 0.46, fz + (z - fz) * e)); }
    });
    if (p.solved && !g.userData.won) {
      g.userData.won = true;
      Object.values(T).forEach((m, k) => animate(500, (e, t) => { m.position.y = 0.46 + Math.sin(t * Math.PI) * 0.6; }, { delay: k * 40 }));
    }
  }

  demo() {
    this.ensureBoards(1);
    this.update(this.boards[0].g, { b: { tiles: [1, 2, 3, 4, 5, 6, 0, 8, 9, 10, 7, 11, 13, 14, 15, 12] } }, 0, true);
    this.camBase = { dist: 5, height: 6, angle: 0.35 };
  }
}
