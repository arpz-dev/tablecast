// Mancala: a long carved board with two rows of six pits and a store at each end, glass seeds sown one by one.
import { THREE, BaseView, plastic, animate, hop, labelSprite, RoundedBoxGeometry, wait } from './common.js';
import { sidesHud, sideTitle } from './hud.js';

const SEEDS = ['#ff5a6e', '#ffcc33', '#35d08a', '#4c8dff', '#c07cff', '#ff9a3d', '#5fe1ff'];
// centre of each pit / store: side a's pits along the near row, left to right; its store on the right
function pitPos(i) {
  if (i === 6) return [5.6, 0];
  if (i === 13) return [-5.6, 0];
  if (i < 6) return [(i - 2.5) * 1.6, 1.0];
  return [(2.5 - (i - 7)) * 1.6, -1.0];
}
// a spot for seed number k inside a pit, spiralling out
function seedSpot(i, k) {
  const [x, z] = pitPos(i), store = i === 6 || i === 13;
  const a = k * 2.4, r = store ? Math.min(0.55, 0.12 * Math.sqrt(k)) : Math.min(0.42, 0.13 * Math.sqrt(k));
  const layer = store ? Math.floor(k / 26) : Math.floor(k / 10);
  return new THREE.Vector3(x + Math.cos(a) * r, 0.74 + layer * 0.16 + (k % 3) * 0.02, z + Math.sin(a) * r * (store ? 2.6 : 1));
}

export default class MancalaView extends BaseView {
  static hud(s, ui) {
    const names = { a: `⬇ ${ui.t('mc.south')}`, b: `⬆ ${ui.t('mc.north')}` };
    return { chips: sidesHud(s, ui, names, p => `${s.board[p.side === 'a' ? 6 : 13]} ${ui.t('mc.seeds')}`) };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('mc.south'), b: ui.t('mc.north') }); }

  constructor(engine) {
    super(engine, { felt: '#1e3a2e' });
    this.camBase = { dist: 8.5, height: 10.5, angle: 0 };
    this.camTarget.set(0, 0, 0.3);
    const wood = new THREE.MeshStandardMaterial({ color: '#9a5b2e', roughness: 0.4 });
    const board = new THREE.Mesh(new RoundedBoxGeometry(13.4, 0.6, 4.4, 5, 0.3), wood);
    board.position.y = 0.3; board.castShadow = board.receiveShadow = true; this.scene.add(board);
    const pitMat = new THREE.MeshStandardMaterial({ color: '#4a2a12', roughness: 0.8 });
    for (let i = 0; i < 14; i++) {
      const [x, z] = pitPos(i), store = i === 6 || i === 13;
      // a dark hollow flush with the board's top, the seeds sit on it
      const pit = new THREE.Mesh(new THREE.CylinderGeometry(store ? 0.75 : 0.66, store ? 0.75 : 0.66, 0.04, 32), pitMat);
      pit.scale.z = store ? 2.4 : 1; pit.position.set(x, 0.6, z); pit.receiveShadow = true; this.scene.add(pit);
    }
    this.seeds = Array.from({ length: 48 }, (_, k) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), plastic(SEEDS[k % SEEDS.length], { roughness: 0.15, clearcoat: 1 }));
      m.castShadow = true; this.scene.add(m); return m;
    });
    this.pits = Array.from({ length: 14 }, () => []);
    this.labels = new Array(14).fill(null); this.counts = [];
    this.moveId = -1; this.queue = Promise.resolve(); this.started = false;
  }

  setState(s) { this.queue = this.queue.then(() => this.apply(s)).catch(e => console.error(e)); return this.queue; }

  async apply(s) {
    if (!this.started) {
      // lay the seeds out as the board says
      this.started = true; let n = 0;
      s.board.forEach((c, i) => { for (let k = 0; k < c && n < this.seeds.length; k++) { const m = this.seeds[n++]; this.pits[i].push(m); m.position.copy(seedSpot(i, k)); } });
      this.moveId = s.moveId; this.label(s.board); return;
    }
    if (s.moveId !== this.moveId && s.last && s.moveId === this.moveId + 1) {
      // sow: the seeds leave the pit and drop one per pit along the path
      const from = this.pits[s.last.pit]; this.pits[s.last.pit] = [];
      this.label(this.pits.map(p => p.length));
      for (const i of s.last.path) {
        const m = from.pop(); if (!m) break;
        this.pits[i].push(m);
        hop(m, seedSpot(i, this.pits[i].length - 1), { height: 1.1, duration: 240 });
        this.label(this.pits.map(p => p.length));
        await wait(this.isGame ? 190 : 0);
      }
      await wait(250);
    }
    this.moveId = s.moveId;
    // captures and the final sweep: move spare seeds to where the board needs them
    const extra = [];
    this.pits.forEach((p, i) => { while (p.length > s.board[i]) extra.push(p.pop()); });
    let moved = false;
    this.pits.forEach((p, i) => { while (p.length < s.board[i] && extra.length) { const m = extra.pop(); p.push(m); hop(m, seedSpot(i, p.length - 1), { height: 1.4, duration: 420 }); moved = true; } });
    if (moved) await wait(450);
    this.label(s.board);
  }

  label(counts) {
    counts.forEach((c, i) => {
      if (this.counts[i] === c) return;
      this.counts[i] = c;
      if (this.labels[i]) this.scene.remove(this.labels[i]);
      const [x, z] = pitPos(i), store = i === 6 || i === 13;
      const sp = labelSprite(String(c), { size: store ? 0.8 : 0.6, bg: store ? 'rgba(139,92,246,.9)' : 'rgba(15,12,40,0.8)' });
      sp.position.set(x, 1.6, z + (store ? 0 : z > 0 ? 0.95 : -0.95)); this.scene.add(sp); this.labels[i] = sp;
    });
  }

  demo() {
    this.apply({ board: [4, 0, 5, 5, 5, 4, 1, 4, 4, 4, 4, 4, 4, 0], moveId: 0 });
    this.camBase = { dist: 7, height: 7.5, angle: 0.3 };
  }
}
