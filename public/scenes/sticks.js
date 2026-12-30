// Pick-up Sticks on the big screen: the heap of thin painted sticks on the table; a stick lifted cleanly floats up
// and away, a slip makes the heap shiver.
import { THREE, BaseView, animate, ease } from './common.js';
import { turnHud, flash } from './hud.js';
import { KINDS } from '../games/sticks.js';

const SC = 1.6; // heap scale on the table
export default class SticksView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')}${s.players.length === 1 ? ' · ' + '❌'.repeat(p.slips) : ''}`) }; }
  constructor(engine) {
    super(engine, { felt: '#7a4a22' });
    this.camBase = { dist: 11, height: 14, angle: 0 };
    this.meshes = []; this.lastN = null;
    this.mats = KINDS.map(k => new THREE.MeshStandardMaterial({ color: k.c, roughness: 0.35 }));
    this.geo = new THREE.CylinderGeometry(0.05, 0.05, 5.2 * SC, 10); this.geo.rotateZ(Math.PI / 2);
  }
  setState(s) {
    if (!this.meshes.length) s.sticks.forEach(st => {
      const m = new THREE.Mesh(this.geo, this.mats[st.k]); m.castShadow = true;
      m.position.set(st.x * SC, 0.08 + st.o * 0.035, st.z * SC); m.rotation.y = -st.a; m.rotation.z = (Math.random() - 0.5) * 0.04;
      this.scene.add(m); this.meshes.push(m);
    });
    s.sticks.forEach((st, i) => { const m = this.meshes[i]; if (!st.on && m.visible && !m.userData.going) { if (this.isGame && s.last?.id === i) { m.userData.going = true; const p0 = m.position.clone(); animate(900, e => { m.position.set(p0.x, p0.y + e * 4, p0.z); m.rotation.x = e * 0.6; }, { easing: ease.in }).then?.(() => { m.visible = false; }); setTimeout(() => { m.visible = false; }, 950); } else m.visible = false; } });
    if (s.last && s.last.n !== this.lastN) {
      if (this.lastN !== null && !s.last.ok) { flash(this, '😬', 'small'); this.shake = 1; }
      this.lastN = s.last.n;
    }
  }
  frame(dt, t) {
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.5); this.meshes.forEach((m, i) => { if (m.visible && !m.userData.going) m.rotation.z = Math.sin(t * 40 + i) * 0.04 * this.shake; }); }
  }
  demo() {
    const sticks = Array.from({ length: 25 }, (_, i) => ({ k: [0, 1, 1, 2, 2, 3, 3, 4, 4][i % 9], x: Math.cos(i * 2.4) * (i % 5) * 0.35, z: Math.sin(i * 2.4) * (i % 5) * 0.28, a: i * 0.73, o: i, on: true }));
    this.setState({ sticks, last: null });
    this.camBase = { dist: 6, height: 8, angle: 0.2 };
  }
}
