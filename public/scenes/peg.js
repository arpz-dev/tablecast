// Peg solitaire: a round wooden board with 33 holes and glass marbles.
import { THREE, plastic, hop, animate } from './common.js';
import { RaceView } from './race.js';
import { N, valid } from '../games/peg.js';

const S = 1.05;
const at = i => [((i % N) - 3) * S, (Math.floor(i / N) - 3) * S];

export default class PegView extends RaceView {
  constructor(engine) { super(engine, { felt: '#3a2457' }); this.view = { dist: 7.2, height: 9.5 }; }

  build(i) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 0.45 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.75, 0.45, 64), wood); base.position.y = 0.23; base.castShadow = base.receiveShadow = true; g.add(base);
    const holeMat = new THREE.MeshStandardMaterial({ color: '#2a170b', roughness: 0.9 });
    g.userData.marbles = [];
    const glass = plastic('#ffffff', { transmission: 0.6, thickness: 0.4, roughness: 0.05, ior: 1.4, color: '#bfe3ff' });
    for (let k = 0; k < N * N; k++) {
      if (!valid(k)) { g.userData.marbles.push(null); continue; }
      const [x, z] = at(k);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), holeMat); hole.rotation.x = -Math.PI / 2; hole.position.set(x, 0.461, z); g.add(hole);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 18), glass); m.position.set(x, 0.72, z); m.castShadow = true; g.add(m);
      g.userData.marbles.push(m);
    }
    g.userData.cells = null; g.userData.lastN = 0;
    return g;
  }

  update(g, p, i, first) {
    const { cells, last } = p.b, ms = g.userData.marbles;
    if (g.userData.cells && cells.join() === g.userData.cells.join()) return this.finished(g, p);
    const prev = g.userData.cells;
    if (!first && prev && last && last.n === g.userData.lastN + 1 && prev[last.from] === 1 && cells[last.to] === 1) {
      // animate the jump: the marble hops over and the jumped one drops away
      const m = ms[last.from], mid = ms[last.mid], empty = ms[last.to], [tx, tz] = at(last.to);
      hop(m, new THREE.Vector3(tx, 0.72, tz), { height: 1.1, duration: 380 });
      animate(380, e => { mid.position.y = 0.72 - e * 1.6; mid.scale.setScalar(1 - e * 0.6); }).then(() => { mid.visible = false; });
      // the marble objects follow the holes: the jumped one becomes the spare of the hole just left
      ms[last.to] = m; ms[last.from] = mid; ms[last.mid] = empty;
    } else {
      // jump straight to the state (first view, undo...)
      const pool = ms.filter(Boolean);
      let k2 = 0;
      g.userData.marbles = ms.map((x, k) => {
        if (!x) return null;
        const m = pool[k2++]; const [mx, mz] = at(k);
        m.position.set(mx, 0.72, mz); m.scale.setScalar(1); m.visible = cells[k] === 1;
        return m;
      });
    }
    g.userData.cells = cells.slice(); g.userData.lastN = last ? last.n : 0;
    this.finished(g, p);
  }
  finished(g, p) {
    if (p.done) g.userData.marbles.forEach(m => { if (m && m.visible) m.material = plastic('#ffd84d', { roughness: 0.15, clearcoat: 1 }); });
  }

  demo() {
    this.ensureBoards(1);
    const cells = Array.from({ length: 49 }, (_, i) => !valid(i) ? -1 : [24, 17, 31, 23, 10].includes(i) ? 0 : 1);
    this.update(this.boards[0].g, { b: { cells, last: null } }, 0, true);
    this.camBase = { dist: 7, height: 6.5, angle: 0.4 };
  }
}
