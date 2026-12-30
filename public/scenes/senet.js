// Senet: a long ebony-and-ivory box board of 3 x 10 squares with the painted squares of the end (beauty, water,
// the three spirits), cone and reel shaped pawns, and four flat throwing sticks.
import { THREE, BaseView, plastic, hop, animate, canvasTex, RoundedBoxGeometry } from './common.js';
import { sidesHud, sideTitle, flash } from './hud.js';
import { cell, END, WATER, BEAUTY, REBIRTH, PAWNS } from '../games/senet.js';

const S = 1.2;
const xz = (c, r) => [(c - 4.5) * S, (r - 1) * S];
const sym = { [REBIRTH]: '☥', [BEAUTY]: '𓄤', [WATER]: '≈', 28: 'III', 29: 'II', 30: 'I' };
function tile(p) {
  return canvasTex(128, 128, (g, w) => {
    g.fillStyle = p === WATER ? '#5aa0c8' : '#efe1bf'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#6b4a1f'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, w - 6);
    if (sym[p]) { g.fillStyle = p === WATER ? '#fff' : '#8a2b0e'; g.font = 'bold 60px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sym[p], w / 2, w / 2 + 4); }
  });
}

export default class SenetView extends BaseView {
  static hud(s, ui) {
    const off = side => s.pos[side].filter(p => p === END).length;
    return { chips: sidesHud(s, ui, { a: `⚪ ${ui.t('sn.a')} · ${off('a')}/${PAWNS}`, b: `⚫ ${ui.t('sn.b')} · ${off('b')}/${PAWNS}` }),
      score: s.roll != null ? `<div class="ppscore"><div class="ppside"><span>🥢</span><b>${s.roll}</b></div></div>` : null };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('sn.a'), b: ui.t('sn.b') }); }
  constructor(engine) {
    super(engine, { felt: '#3a2a1a' });
    const ebony = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.5 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(S * 10 + 0.6, 0.7, S * 3 + 0.6, 3, 0.1), ebony); box.position.y = 0.2; box.castShadow = box.receiveShadow = true; this.scene.add(box);
    const geo = new THREE.BoxGeometry(S * 0.94, 0.06, S * 0.94);
    for (let p = 1; p <= 30; p++) { const [c, r] = cell(p), [x, z] = xz(c, r); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tile(p), roughness: 0.6 })); m.position.set(x, 0.58, z); m.receiveShadow = true; this.scene.add(m); }
    const cone = new THREE.ConeGeometry(0.36, 0.8, 24), reel = new THREE.CylinderGeometry(0.3, 0.3, 0.6, 24);
    const ring = new THREE.TorusGeometry(0.31, 0.07, 8, 20);
    this.pawns = { a: [], b: [] };
    for (const side of ['a', 'b']) for (let i = 0; i < PAWNS; i++) {
      const g = new THREE.Group();
      if (side === 'a') { const c = new THREE.Mesh(cone, plastic('#f2e8d0')); c.position.y = 0.4; c.castShadow = true; g.add(c); }
      else { const c = new THREE.Mesh(reel, plastic('#262030')); c.position.y = 0.3; c.castShadow = true; g.add(c); for (const y of [0.08, 0.52]) { const r = new THREE.Mesh(ring, plastic('#c9a13b')); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); } }
      this.scene.add(g); this.pawns[side].push(g);
    }
    const sg = new THREE.BoxGeometry(2, 0.08, 0.22);
    this.sticks = [0, 1, 2, 3].map(k => { const g = new THREE.Group(); const flat = new THREE.Mesh(sg, plastic('#f2e8d0')); const round = new THREE.Mesh(sg, plastic('#8a5a2b')); round.position.y = -0.081; g.add(flat, round); g.position.set(-1.2 + k * 0.8, 0.12, 3.6); g.rotation.y = Math.PI / 2; this.scene.add(g); return g; });
    this.pos = null; this.rollId = -1;
    this.camBase = { dist: 10, height: 11, angle: 0 }; this.camTarget.set(0, 0, 0.6);
  }
  spot(side, p, i) {
    if (p < END) { const [c, r] = cell(p), [x, z] = xz(c, r); return new THREE.Vector3(x, 0.61, z); }
    return new THREE.Vector3(7 + (i % 3) * 0.8, 0.02, (side === 'a' ? -1 : 1) * (0.8 + Math.floor(i / 3) * 0.8));
  }
  setState(s) {
    for (const side of ['a', 'b']) s.pos[side].forEach((p, i) => {
      const m = this.pawns[side][i], to = this.spot(side, p, i);
      if (!this.pos || !this.isGame) m.position.copy(to);
      else if (this.pos[side][i] !== p) hop(m, to, { height: 1.2, duration: 450 });
    });
    if (this.pos && this.isGame && s.last?.water && s.moveId !== this.moveId) flash(this, '≈ ☥');
    this.pos = { a: [...s.pos.a], b: [...s.pos.b] }; this.moveId = s.moveId;
    if (s.rollId !== this.rollId) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      this.sticks.forEach((g, k) => {
        const up = s.sticks[k] === 1, end = up ? 0 : Math.PI;
        if (first || !this.isGame) { g.rotation.x = end; return; }
        animate(650, (e, t) => { g.position.y = 0.12 + Math.sin(t * Math.PI) * 1.2; g.rotation.x = end + (1 - e) * Math.PI * 4; }, { delay: k * 50 });
      });
    }
  }
  demo() {
    this.setState({ pos: { a: [3, 9, 14, 22, 26], b: [5, 8, 12, 27, 31] }, sticks: [1, 0, 1, 1], rollId: 1, moveId: 0 });
    this.camBase = { dist: 8, height: 8, angle: 0.3 };
  }
}
