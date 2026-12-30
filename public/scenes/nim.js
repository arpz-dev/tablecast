// Nim: four rows of matchsticks on dark felt. Taken sticks lift off and fly to the side of whoever took them.
import { THREE, BaseView, animate, ease } from './common.js';
import { turnHud } from './hud.js';

const ROWS = [1, 3, 5, 7], GAP = 0.75;
const stickGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8); stickGeo.rotateX(Math.PI / 2);
const headGeo = new THREE.SphereGeometry(0.1, 12, 8); headGeo.scale(1, 0.9, 1.4);
const wood = new THREE.MeshStandardMaterial({ color: '#e8c98f', roughness: 0.8 });
const head = new THREE.MeshStandardMaterial({ color: '#c81d25', roughness: 0.6 });

export default class NimView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => '🏆'.repeat(p.wins) || '·'), score: `<h4>${ui.t('nim.game', { n: s.game })} · ${ui.t('nim.to', { n: s.wins })}</h4>` }; }
  constructor(engine) {
    super(engine, { felt: '#1a2440' });
    this.camBase = { dist: 9, height: 10, angle: 0 };
    this.camTarget.set(0, 0, 0.3);
    this.rows = ROWS.map((n, r) => Array.from({ length: n }, (_, k) => {
      const g = new THREE.Group(), s = new THREE.Mesh(stickGeo, wood), h = new THREE.Mesh(headGeo, head);
      s.castShadow = h.castShadow = true; h.position.z = -1.22; g.add(s, h);
      g.position.set((k - (n - 1) / 2) * GAP, 0.07, (r - 1.5) * 2.7); g.userData.home = g.position.clone(); g.rotation.y = (Math.random() - 0.5) * 0.05;
      this.scene.add(g); return g;
    }));
    this.gameNo = -1; this.moveId = 0;
  }
  setState(s) {
    if (s.game !== this.gameNo) {
      this.gameNo = s.game;
      this.rows.forEach(row => row.forEach(g => { g.visible = true; g.position.copy(g.userData.home); g.rotation.set(0, (Math.random() - 0.5) * 0.05, 0); g.userData.gone = false; }));
    }
    s.rows.forEach((n, r) => {
      const row = this.rows[r], live = row.filter(g => !g.userData.gone);
      // the rightmost sticks are the ones taken
      for (let k = live.length - 1; k >= n; k--) {
        const g = live[k]; g.userData.gone = true;
        if (!this.isGame) { g.visible = false; continue; }
        const from = g.position.clone(), side = (s.last?.by ?? 0) % 2 ? -1 : 1, to = new THREE.Vector3(side * (7 + Math.random()), 0.07, (Math.random() - 0.5) * 6);
        animate(700, (e, tt) => { g.position.lerpVectors(from, to, e); g.position.y = 0.07 + Math.sin(tt * Math.PI) * 2.2; g.rotation.y += 0.15; }, { easing: ease.inOut, delay: (live.length - 1 - k) * 90 }).then(() => { g.visible = false; });
      }
    });
  }
  demo() { this.setState({ game: 1, rows: [1, 2, 5, 4] }); this.camBase = { dist: 7, height: 7.5, angle: 0.3 }; }
}
