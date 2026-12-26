// Reversi: green felt board, two-tone discs that flip over in a wave.
import { THREE, BaseView, animate, wait } from './common.js';
import { squareBoard, marker } from './boardkit.js';
import { sidesHud, sideTitle } from './hud.js';

const CELL = 1.25;
let geo, mats;

export default class ReversiView extends BaseView {
  static hud(s, ui) {
    return { chips: sidesHud(s, ui, { b: `⚫ ${ui.t('blackS')}`, w: `⚪ ${ui.t('whiteS')}` }, p => `${s.count[p.side]} ${ui.t('rv.discs')}`) };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { b: ui.t('blackS'), w: ui.t('whiteS') }); }

  constructor(engine) {
    super(engine, { felt: '#1d2a44' });
    this.camBase = { dist: 13, height: 14, angle: 0 };
    this.board = squareBoard(this.scene, { n: 8, cell: CELL, light: '#178a4c', dark: '#178a4c', lines: '#0b4d2a', frame: '#3b2414' });
    if (!geo) {
      geo = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 40); geo.userData.shared = true;
      // a disc is black on one face and white on the other: top = white, bottom = black
      const black = new THREE.MeshPhysicalMaterial({ color: '#141418', roughness: 0.3, clearcoat: 0.6 });
      const white = new THREE.MeshPhysicalMaterial({ color: '#f4f1ea', roughness: 0.3, clearcoat: 0.6 });
      const rim = new THREE.MeshStandardMaterial({ color: '#555', roughness: 0.5 });
      mats = [rim, white, black]; mats.forEach(m => { m.userData.shared = true; });
    }
    this.discs = new Map();
    this.lastMark = marker(this.scene, CELL, '#ffe066');
    this.moveId = -1;
    this.queue = Promise.resolve();
  }

  at(i) { const v = this.board.pos(i >> 3, i & 7); v.y += 0.08; return v; }
  // white face up = rotation 0, black face up = rotation PI
  disc(i, side) {
    const m = new THREE.Mesh(geo, mats); m.castShadow = true;
    m.position.copy(this.at(i)); m.rotation.x = side === 'w' ? 0 : Math.PI;
    this.scene.add(m); this.discs.set(i, { mesh: m, side });
    return m;
  }
  flip(d, side, delay) {
    const m = d.mesh, from = m.rotation.x, to = side === 'w' ? 0 : Math.PI, y0 = m.position.y;
    d.side = side;
    return animate(420, (e, t) => { m.rotation.x = from + (to - from) * e; m.position.y = y0 + Math.sin(t * Math.PI) * 0.7; }, { delay });
  }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  async apply(s) {
    const fresh = s.last && s.moveId !== this.moveId;
    if (fresh) {
      this.moveId = s.moveId;
      const { i, flips, side } = s.last;
      if (!this.discs.has(i)) {
        const m = this.disc(i, side), to = m.position.y;
        m.position.y += 2.5;
        await animate(320, e => { m.position.y = to + 2.5 * (1 - e); }, { easing: t => t * t });
      }
      // flips ripple out from the new disc
      const order = flips.slice().sort((a, b) => this.at(a).distanceTo(this.at(i)) - this.at(b).distanceTo(this.at(i)));
      await Promise.all(order.map((j, k) => { const d = this.discs.get(j); return d && d.side !== side ? this.flip(d, side, k * 70) : null; }));
      await wait(150);
    }
    // sync
    s.board.forEach((side, i) => {
      const d = this.discs.get(i);
      if (!side) { if (d) { this.scene.remove(d.mesh); this.discs.delete(i); } return; }
      if (!d) this.disc(i, side);
      else if (d.side !== side) { d.side = side; d.mesh.rotation.x = side === 'w' ? 0 : Math.PI; }
    });
    this.lastMark.visible = !!s.last;
    if (s.last) { this.lastMark.position.copy(this.board.pos(s.last.i >> 3, s.last.i & 7)); this.lastMark.position.y += 0.01; }
  }

  demo() {
    const b = new Array(64).fill(null);
    [27, 28, 29, 35, 36, 44, 20, 21, 37, 43, 19].forEach((i, k) => { b[i] = k % 3 ? 'b' : 'w'; });
    this.apply({ board: b, last: null });
    this.camBase = { dist: 11, height: 9, angle: 0.5 };
  }
}
