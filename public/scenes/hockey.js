// Air hockey: a glossy white table with neon rails, two goal slots, a glowing puck and a mallet for each side.
// The state arrives about 30 times a second; the view smooths it out between updates.
import { THREE, BaseView, plastic, RoundedBoxGeometry, canvasTex } from './common.js';
import { sidesHud, sideTitle, flash } from './hud.js';
import { T } from '../games/hockey.js';
import { t } from '../i18n.js';

export default class HockeyView extends BaseView {
  static hud(s, ui) {
    return { chips: sidesHud(s, ui, { a: `🔵 ${ui.t('pk.blue')}`, b: `🔴 ${ui.t('pk.red')}` }, p => p.id === s.active[p.side] ? '🏒' : ''),
      score: `<div class="ppscore"><div class="ppside"><span>🔵</span><b>${s.score.a}</b></div><div class="ppside"><span>🔴</span><b>${s.score.b}</b></div><div class="sub">${ui.t('ah.to', { n: 7 })}</div></div>` };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('pk.blue'), b: ui.t('pk.red') }); }

  constructor(engine) {
    super(engine, { felt: '#141033', table: false });
    this.camBase = { dist: 9.5, height: 10.5, angle: 0 };
    this.camTarget.set(0, 0, 0.6);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#0d0b22', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.5; this.scene.add(floor);
    const top = canvasTex(512, 860, (g, w, h) => {
      g.fillStyle = '#f4f7ff'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(40,60,120,0.12)'; for (let y = 10; y < h; y += 22) for (let x = 10 + (y / 22 % 2) * 11; x < w; x += 22) { g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = '#ff3b4e'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, 70, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#2f7bff'; for (const y of [0, h]) { g.beginPath(); g.arc(w / 2, y, 110, 0, Math.PI * 2); g.stroke(); }
    });
    const body = new THREE.Mesh(new RoundedBoxGeometry(T.w * 2 + 0.8, 1.2, T.l * 2 + 0.8, 3, 0.2), new THREE.MeshStandardMaterial({ color: '#1b1840', roughness: 0.5 }));
    body.position.y = -0.62; body.receiveShadow = true; this.scene.add(body);
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(T.w * 2, T.l * 2), new THREE.MeshPhysicalMaterial({ map: top, roughness: 0.15, clearcoat: 1 }));
    surf.rotation.x = -Math.PI / 2; surf.position.y = 0.001; surf.receiveShadow = true; this.scene.add(surf);
    // rails, with a gap for each goal
    const rail = (w, d, x, z, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 })); m.position.set(x, 0.15, z); this.scene.add(m); };
    for (const s of [1, -1]) rail(0.25, T.l * 2 + 0.5, s * (T.w + 0.12), 0, '#a855f7');
    const seg = T.w - T.goal;
    for (const z of [1, -1]) for (const x of [1, -1]) rail(seg, 0.25, x * (T.goal + seg / 2), z * (T.l + 0.12), z > 0 ? '#2f7bff' : '#ff3b4e');
    for (const z of [1, -1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(T.goal * 2, 0.05, 0.5), new THREE.MeshBasicMaterial({ color: '#05040c' })); g.position.set(0, 0.02, z * (T.l + 0.2)); this.scene.add(g); }
    this.puck = new THREE.Mesh(new THREE.CylinderGeometry(T.puck, T.puck, 0.1, 32), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ffcc00', emissiveIntensity: 0.25 }));
    this.puck.position.y = 0.06; this.puck.castShadow = true; this.scene.add(this.puck);
    const mallet = color => {
      const g = new THREE.Group(), m = plastic(color);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(T.mallet, T.mallet * 1.02, 0.16, 32), m); base.position.y = 0.08;
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 20), m); knob.position.y = 0.36;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10), m); cap.position.y = 0.58;
      for (const x of [base, knob, cap]) { x.castShadow = true; g.add(x); }
      this.scene.add(g); return g;
    };
    this.mal = { a: mallet('#2f7bff'), b: mallet('#ff3b4e') };
    this.mal.b.position.z = -(T.l - 1.1); this.mal.a.position.z = T.l - 1.1;
    this.light = new THREE.PointLight('#ffcc00', 4, 4); this.light.position.y = 0.6; this.scene.add(this.light);
    this.key.shadow.mapSize.set(1024, 1024);
    this.goals = -1; this.target = null;
  }
  setState(s) {
    this.target = s;
    if (!this.isGame || this.goals === -1) this.snap(s);
    if (this.goals !== -1 && s.goals !== this.goals) flash(this, t('ah.goalFlash'));
    this.goals = s.goals;
  }
  snap(s) {
    this.puck.position.set(s.puck.x, 0.06, s.puck.z);
    for (const k of ['a', 'b']) this.mal[k].position.set(s.mal[k].x, 0, s.mal[k].z);
  }
  frame(dt) {
    const s = this.target; if (!s) return;
    const k = 1 - Math.exp(-dt * 28);
    this.puck.position.x += (s.puck.x - this.puck.position.x) * k; this.puck.position.z += (s.puck.z - this.puck.position.z) * k;
    for (const side of ['a', 'b']) { const m = this.mal[side].position; m.x += (s.mal[side].x - m.x) * k; m.z += (s.mal[side].z - m.z) * k; }
    this.light.position.x = this.puck.position.x; this.light.position.z = this.puck.position.z;
  }
  demo() {
    this.setState({ puck: { x: 0.8, z: -0.6 }, mal: { a: { x: -0.4, z: 2.6 }, b: { x: 0.6, z: -3.2 } }, goals: 0, score: { a: 3, b: 2 } });
    this.camBase = { dist: 7.5, height: 7, angle: 0.25 };
  }
}
