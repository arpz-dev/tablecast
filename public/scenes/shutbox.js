// Shut the Box: a wooden box with nine numbered tiles standing up. Shut tiles fold down flat; the two dice roll
// inside the box.
import { THREE, BaseView, Die, animate, canvasTex, RoundedBoxGeometry } from './common.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

const tileTex = n => canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#f1e3c2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a2b'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#5a2e12'; g.font = '800 110px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, h / 2 + 6); });

export default class ShutBoxView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.total} ${ui.t('y.pts')}${p.rounds.length ? ' · ' + p.rounds.join(' + ') : ''}`), score: `<h4>${ui.t('round', { n: Math.min(s.round, s.rounds) })} / ${s.rounds}</h4>` }; }
  constructor(engine) {
    super(engine, { felt: '#14462e' });
    this.camBase = { dist: 9, height: 9.5, angle: 0 };
    this.camTarget.set(0, 0, 0.6);
    const wood = new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 0.55 }), felt = new THREE.MeshStandardMaterial({ color: '#1f6b45', roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.04, 7), felt); base.position.y = 0.0; base.receiveShadow = true; this.scene.add(base);
    for (const [w, d, x, z] of [[10.4, 0.3, 0, 3.6], [10.4, 0.3, 0, -3.6], [0.3, 7.5, 5.05, 0], [0.3, 7.5, -5.05, 0]]) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, 1, d, 2, 0.06), wood); m.position.set(x, 0.5, z); m.castShadow = m.receiveShadow = true; this.scene.add(m); }
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 1.2), wood); shelf.position.set(0, 0.45, -2.8); this.scene.add(shelf);
    this.tiles = Array.from({ length: 9 }, (_, k) => {
      const pivot = new THREE.Group(); pivot.position.set((k - 4) * 1.05, 0.7, -2.3);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 0.12), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: tileTex(k + 1) }), wood]);
      m.position.y = 0.7; m.castShadow = true; pivot.add(m); this.scene.add(pivot); pivot.userData.up = true; return pivot;
    });
    this.dice = [new Die(this.scene, 0.85), new Die(this.scene, 0.85)];
    this.dice.forEach((d, k) => d.mesh.position.set(-0.6 + k * 1.2, 0.43, 1.2));
    this.rollId = -1;
  }
  setState(s) {
    s.open.forEach((up, k) => {
      const p = this.tiles[k]; if (p.userData.up === up) return;
      p.userData.up = up; const a0 = p.rotation.x, a1 = up ? 0 : Math.PI / 2 - 0.08;
      if (this.isGame) animate(380, e => { p.rotation.x = a0 + (a1 - a0) * e; }); else p.rotation.x = a1;
    });
    if (s.rollId !== this.rollId && s.dice?.length) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      this.dice[1].mesh.visible = s.dice.length > 1;
      s.dice.forEach((v, k) => this.dice[k].roll(v, new THREE.Vector3(-1.2 + k * 2 + (Math.random() - 0.5), 0, 1 + (Math.random() - 0.5) * 1.5), first ? null : new THREE.Vector3(0, 2.5, 3.2)));
    }
    if (this.isGame && s.open.every(x => !x) && !this.boxed) { this.boxed = true; flash(this, t('sb.shutAll')); }
    if (s.open.some(Boolean)) this.boxed = false;
  }
  demo() { this.setState({ open: [true, false, true, true, false, true, false, true, true], dice: [4, 2], rollId: 1 }); this.camBase = { dist: 7, height: 7, angle: 0.2 }; }
}
