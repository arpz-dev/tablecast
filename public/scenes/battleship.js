// Battleship: two seas side by side. Each shot flies as a missile from one sea to the other,
// misses splash white, hits burn red, and sunk ships rise to the surface.
import { THREE, BaseView, animate, wait, canvasTex, labelSprite, RoundedBoxGeometry } from './common.js';
import { N } from '../games/battleship.js';
import { sidesHud } from './hud.js';

const CELL = 0.62, GAP = 1.6, SEA = N * CELL;
const SIDE_X = { a: -(SEA / 2 + GAP / 2), b: SEA / 2 + GAP / 2 };
const COLORS = { a: '#3ba7ff', b: '#ff8a3b' };

function seaTexture() {
  return canvasTex(512, 512, (g, w) => {
    const grd = g.createLinearGradient(0, 0, w, w); grd.addColorStop(0, '#0d4d8a'); grd.addColorStop(1, '#06305c');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(180,220,255,.35)'; g.lineWidth = 2;
    for (let i = 0; i <= N; i++) { const p = i * w / N; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  });
}

export default class BattleshipView extends BaseView {
  static hud(s, ui) {
    const name = side => s.players.filter(p => p.side === side).map(p => p.name).join(' & ');
    return {
      chips: sidesHud(s, ui, { a: `🔵 ${ui.t('bs.fleetOf', { name: ui.esc(name('a')) })}`, b: `🟠 ${ui.t('bs.fleetOf', { name: ui.esc(name('b')) })}` }, p => `${ui.t('bs.left', { n: s.left[p.side] })}`),
    };
  }
  static overTitle(s, ui) { return ui.t('bs.wins', { name: s.players.filter(p => p.side === s.winner).map(p => p.name).join(' & ') }); }

  constructor(engine) {
    super(engine, { felt: '#0e1f3a' });
    this.camBase = { dist: 10, height: 12.5, angle: 0 };
    this.seas = {};
    const tex = seaTexture();
    for (const side of ['a', 'b']) {
      const geo = new THREE.PlaneGeometry(SEA, SEA, 40, 40);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.1, emissive: '#03203f', emissiveIntensity: 0.4 });
      const sea = new THREE.Mesh(geo, mat); sea.rotation.x = -Math.PI / 2; sea.position.set(SIDE_X[side], 0.42, 0); sea.receiveShadow = true;
      this.scene.add(sea);
      const rim = new THREE.Mesh(new RoundedBoxGeometry(SEA + 0.5, 0.36, SEA + 0.5, 3, 0.1), new THREE.MeshStandardMaterial({ color: COLORS[side], roughness: 0.4 }));
      rim.position.set(SIDE_X[side], 0.18, 0); rim.castShadow = rim.receiveShadow = true; this.scene.add(rim);
      this.seas[side] = { sea, base: geo.attributes.position.array.slice(), marks: new Map(), ships: new Map() };
    }
    this.missile = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ddd', emissive: '#ff6a00', emissiveIntensity: 0.6 }));
    this.missile.visible = false; this.scene.add(this.missile);
    this.flames = [];
    this.shotId = -1;
    this.queue = Promise.resolve();
  }

  // a cell of the sea that belongs to `side` (row 0 at the far edge)
  cell(side, i) { const r = Math.floor(i / N), c = i % N; return new THREE.Vector3(SIDE_X[side] + (c - (N - 1) / 2) * CELL, 0.46, (r - (N - 1) / 2) * CELL); }

  mark(side, i, kind) {
    const sea = this.seas[side];
    if (sea.marks.get(i)?.kind === kind) return;
    if (sea.marks.has(i)) this.scene.remove(sea.marks.get(i).mesh);
    let mesh;
    if (kind === 'near') {
      mesh = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ color: '#9fc6ee', transparent: true, opacity: 0.6 }));
      mesh.rotation.x = -Math.PI / 2;
    } else {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 14), new THREE.MeshStandardMaterial({ color: kind === 'hit' ? '#ff2d3d' : '#f4f4f4', emissive: kind === 'hit' ? '#ff1a00' : '#000', emissiveIntensity: kind === 'hit' ? 0.6 : 0 }));
      mesh.castShadow = true;
      if (kind === 'hit') this.flames.push(mesh);
    }
    mesh.position.copy(this.cell(side, i)); if (kind !== 'near') mesh.position.y += 0.15; else mesh.position.y += 0.02;
    this.scene.add(mesh); sea.marks.set(i, { mesh, kind });
  }

  ship(side, s) {
    const sea = this.seas[side], key = s.cells.join();
    if (sea.ships.has(key)) return null;
    const len = s.len * CELL - 0.12;
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new RoundedBoxGeometry(s.h ? len : 0.46, 0.26, s.h ? 0.46 : len, 3, 0.12), new THREE.MeshStandardMaterial({ color: s.sunk ? '#5b6270' : '#9aa4b5', roughness: 0.5, metalness: 0.4 }));
    hull.castShadow = true; g.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(s.h ? len * 0.35 : 0.24, 0.22, s.h ? 0.24 : len * 0.35), hull.material); deck.position.y = 0.22; g.add(deck);
    const a = this.cell(side, s.cells[0]), b = this.cell(side, s.cells[s.cells.length - 1]);
    g.position.copy(a).lerp(b, 0.5); g.position.y = 0.3;
    this.scene.add(g); sea.ships.set(key, g);
    return g;
  }

  async splash(pos, hit) {
    const n = hit ? 26 : 16, parts = [];
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(hit ? 0.07 : 0.05, 6, 6), new THREE.MeshBasicMaterial({ color: hit ? (k % 2 ? '#ffb000' : '#ff3d00') : '#dff2ff', transparent: true }));
      m.position.copy(pos); this.scene.add(m);
      parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2.4) });
    }
    await animate(700, (e, t) => { for (const p of parts) { p.m.position.set(pos.x + p.v.x * t, pos.y + p.v.y * t - 4.5 * t * t, pos.z + p.v.z * t); p.m.material.opacity = 1 - t; } });
    for (const p of parts) { this.scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }
  }

  // states queue up so animations play in order; when several are waiting, skip ahead without animating
  setState(state) { this.pending = (this.pending || 0) + 1; this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)).finally(() => this.pending--); return this.queue; }
  get hurry() { return this.pending > 1; }

  async apply(s) {
    if (s.last && s.shotId !== this.shotId) {
      this.shotId = s.shotId;
      const shooter = s.last.side, target = shooter === 'a' ? 'b' : 'a';
      const from = new THREE.Vector3(SIDE_X[shooter], 0.5, SEA / 2 + 0.4), to = this.cell(target, s.last.i);
      const m = this.missile; m.visible = !this.hurry;
      if (!this.hurry) await animate(900, (e, t) => {
        const p = from.clone().lerp(to, e); p.y = from.y + (to.y - from.y) * e + Math.sin(t * Math.PI) * 4;
        m.lookAt(p); m.position.copy(p);
      }, { easing: t => t });
      m.visible = false;
      if (!this.hurry) await this.splash(to, s.last.result !== 'miss');
    }
    // the shots on a sea were fired by the other side
    for (const side of ['a', 'b']) {
      const shots = s.shots[side === 'a' ? 'b' : 'a'];
      shots.forEach((k, i) => { if (k) this.mark(side, i, k); });
      for (const sh of s.ships[side]) {
        const g = this.ship(side, sh);
        if (g) { const y = g.position.y; g.position.y = 0; animate(700, e => { g.position.y = y * e; }); }
      }
    }
    this.turnSide = s.over ? null : s.side;
  }

  frame(dt, t) {
    for (const side of ['a', 'b']) {
      const { sea, base } = this.seas[side], pos = sea.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(base[i * 3] * 2 + t * 1.6) * 0.012 + Math.cos(base[i * 3 + 1] * 2.3 + t * 1.2) * 0.012;
      pos.needsUpdate = true;
      // the sea being aimed at glows a little
      sea.material.emissiveIntensity = this.turnSide && this.turnSide !== side ? 0.55 + Math.sin(t * 3) * 0.15 : 0.3;
    }
    for (const f of this.flames) f.material.emissiveIntensity = 0.5 + Math.sin(t * 12 + f.position.x * 7) * 0.35;
  }

  demo() {
    const shots = { a: new Array(100).fill(null), b: new Array(100).fill(null) };
    [12, 13, 14, 47, 66, 80, 31, 58].forEach((i, k) => { shots.b[i] = k < 3 ? 'hit' : 'miss'; });
    [5, 25, 45, 72, 73, 88].forEach((i, k) => { shots.a[i] = k > 3 ? 'hit' : 'miss'; });
    this.apply({ shots, ships: { a: [], b: [{ cells: [12, 13, 14], h: true, len: 3, sunk: true }] }, last: null, side: 'a' });
    this.camBase = { dist: 9, height: 9, angle: 0.25 };
  }
}
