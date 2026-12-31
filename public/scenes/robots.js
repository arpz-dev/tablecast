// Scrap Bots: a little robot stands in front of every player, built from the parts they have: red head, blue body,
// green arms, yellow wheels and a rainbow antenna for the wild part. Missing parts are faint ghosts; a broken part goes
// dark and sparks; a protected one glows with a ring (gold when it can't break any more).
import { THREE, BaseView, RoundedBoxGeometry, plastic, labelSprite, animate } from './common.js';
import { turnHud, flash } from './hud.js';
import { seat } from './eights.js';

const COL = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#e879f9'];
function partMeshes(c, mat) {
  const g = new THREE.Group();
  if (c === 0) { const h = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.7, 0.8, 3, 0.18), mat); h.position.y = 2.25; g.add(h);
    for (const x of [-0.2, 0.2]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); e.position.set(x, 2.3, 0.41); g.add(e); } }
  if (c === 1) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.0, 0.8, 3, 0.15), mat); b.position.y = 1.4; g.add(b); }
  if (c === 2) for (const x of [-0.78, 0.78]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.7, 4, 10), mat); a.position.set(x, 1.4, 0); a.rotation.z = x * 0.3; g.add(a); }
  if (c === 3) for (const x of [-0.45, 0.45]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 20), mat); w.rotation.z = Math.PI / 2; w.position.set(x, 0.38, 0); g.add(w); }
  if (c === 4) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), mat); s.position.y = 2.85; g.add(s); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mat); b.position.y = 3.2; g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const Y = [2.25, 1.4, 1.4, 0.38, 3.1];

export default class RobotsView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.body.filter(x => !x.broken).length}/4 ⚙️`) }; }
  constructor(engine) {
    super(engine, { felt: '#1f2937' });
    this.camBase = { dist: 10, height: 11, angle: 0 }; this.camTarget.set(0, 1, 0);
    this.bots = []; this.ghost = new THREE.MeshStandardMaterial({ color: '#94a3b8', transparent: true, opacity: 0.12, depthWrite: false });
    this.dark = COL.map(c => plastic(new THREE.Color(c).multiplyScalar(0.25).getStyle()));
    this.playId = -1;
  }
  bot(i, p, n) {
    if (!this.bots[i]) {
      const g = new THREE.Group(); g.position.copy(seat(i, n, 4.6)); g.lookAt(0, 0, 0); this.scene.add(g);
      const name = labelSprite(p.name, { size: 0.8, color: p.color }); name.position.y = 3.8; g.add(name);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.12, 32), plastic(p.color)); base.position.y = 0.06; g.add(base);
      this.bots[i] = { g, parts: [], key: '' };
    }
    return this.bots[i];
  }
  setState(s) {
    const n = s.players.length;
    s.players.forEach((p, i) => {
      const b = this.bot(i, p, n), key = JSON.stringify(p.body);
      if (b.key === key) return; b.key = key;
      b.parts.forEach(m => b.g.remove(m)); b.parts = [];
      for (let c = 0; c < 5; c++) {
        const sl = p.body.find(x => x.c === c);
        if (!sl && c === 4) continue;
        const m = partMeshes(c, !sl ? this.ghost : sl.broken ? this.dark[c] : plastic(COL[c], sl.fix ? { emissive: sl.fix > 1 ? '#ffb800' : '#ffffff', emissiveIntensity: sl.fix > 1 ? 0.35 : 0.15 } : {}));
        b.g.add(m); b.parts.push(m);
        if (sl?.broken) { const z = labelSprite('⚡', { size: 0.6, bg: 'rgba(0,0,0,0)' }); z.position.set(0.6, Y[c] + 0.2, 0.5); b.g.add(z); b.parts.push(z); }
        if (sl?.fix) { const r = new THREE.Mesh(new THREE.TorusGeometry(c === 3 ? 0.9 : 0.75, 0.04, 8, 32), new THREE.MeshBasicMaterial({ color: sl.fix > 1 ? '#ffd84d' : '#ffffff' })); r.rotation.x = Math.PI / 2; r.position.y = Y[c]; b.g.add(r); b.parts.push(r); }
      }
    });
    if (s.playId !== this.playId) {
      if (this.isGame && this.playId !== -1 && s.fx) {
        const b = this.bots[s.fx.p];
        if (b) { const g = b.g; animate(500, (e, t) => g.position.y = Math.sin(t * Math.PI * 4) * 0.15 * (1 - t)); }
        if (s.fx.k === 'lost') flash(this, '💥', 'gold');
      }
      this.playId = s.playId;
    }
  }
  frame(dt, t) { this.bots.forEach((b, i) => { b.g.children.forEach(o => { if (o.isSprite && o.position.y < 3.5) o.material.opacity = 0.5 + Math.sin(t * 12 + i) * 0.5; }); }); }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', body: [{ c: 0, broken: 0, fix: 1 }, { c: 1, broken: 0, fix: 0 }, { c: 3, broken: 1, fix: 0 }] },
      { name: 'Leo', color: '#2f7bff', body: [{ c: 1, broken: 0, fix: 2 }, { c: 2, broken: 0, fix: 0 }, { c: 4, broken: 0, fix: 0 }, { c: 0, broken: 0, fix: 0 }] }, { name: 'Mia', color: '#22c55e', body: [{ c: 2, broken: 0, fix: 0 }] }], playId: 1 });
    this.camBase = { dist: 7, height: 6, angle: 0.2 };
  }
}
