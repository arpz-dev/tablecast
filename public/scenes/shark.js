// Snappy Shark: a big blue toy shark on the table with its jaws wide open and a curve of white teeth. A pressed tooth
// sinks into the gum; the bad one makes the top jaw slam shut with a shake.
import { THREE, BaseView, animate, ease, plastic } from './common.js';
import { turnHud, flash } from './hud.js';
import { TEETH } from '../games/shark.js';

export default class SharkView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => p.out ? '💀' : '❤️'.repeat(p.lives) + '🤍'.repeat(s.lives - p.lives)) }; }
  constructor(engine) {
    super(engine, { felt: '#0e5a7a' });
    this.camBase = { dist: 9.5, height: 6, angle: 0 }; this.camTarget.set(0, 1.6, 0);
    const blue = plastic('#3b82c4'), belly = plastic('#f1f5f9'), gum = plastic('#e2475d', { clearcoat: 0.3 });
    const g = this.shark = new THREE.Group(); this.scene.add(g);
    const low = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), belly); low.scale.set(1, 0.45, 1.1); low.position.y = 1.1; g.add(low);
    const gums = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.2, 40), gum); gums.position.y = 1.12; gums.scale.z = 1.1; g.add(gums);
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(1.2, 24, 12), gum); tongue.scale.set(1, 0.2, 1.3); tongue.position.set(0, 1.2, -0.4); g.add(tongue);
    // the top jaw is hinged at the back
    this.hinge = new THREE.Group(); this.hinge.position.set(0, 1.15, -2.4); g.add(this.hinge);
    const top = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), blue); top.scale.set(1, 0.75, 1.1); top.position.set(0, 0, 2.4); this.hinge.add(top);
    const palate = new THREE.Mesh(new THREE.CircleGeometry(2.45, 40), gum); palate.rotation.x = Math.PI / 2; palate.scale.y = 1.1; palate.position.set(0, -0.02, 2.4); this.hinge.add(palate);
    const upTooth = new THREE.ConeGeometry(0.2, 0.45, 12);
    for (let i = 0; i < 10; i++) { const a = (i / 9 - 0.5) * 2.5, t = new THREE.Mesh(upTooth, plastic('#ffffff')); t.rotation.x = Math.PI; t.position.set(Math.sin(a) * 2.1, -0.2, 2.4 + Math.cos(a) * 2.25 - 0.1); this.hinge.add(t); }
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 4), blue); fin.position.set(0, 1.9, 1.6); fin.scale.z = 0.25; fin.rotation.x = -0.3; this.hinge.add(fin);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), belly); eye.position.set(sx * 1.3, 1.25, 3.5); this.hinge.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), plastic('#111')); pupil.position.set(sx * 1.3, 1.3, 3.8); this.hinge.add(pupil);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 4), blue); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 1.2, -3.6); tail.scale.x = 0.3; g.add(tail);
    this.teeth = [];
    const tooth = new THREE.ConeGeometry(0.22, 0.55, 12);
    for (let i = 0; i < TEETH; i++) {
      const a = (i / (TEETH - 1) - 0.5) * 2.6, m = new THREE.Mesh(tooth, plastic('#ffffff'));
      m.position.set(Math.sin(a) * 2.05, 1.45, Math.cos(a) * 2.2 - 0.1); m.castShadow = true; g.add(m); this.teeth.push(m);
    }
    this.openJaw(0); this.roundId = -1; this.pressId = -1;
  }
  openJaw(ms) { const h = this.hinge, from = h.rotation.x; return animate(ms || 1, e => h.rotation.x = from + (-0.62 - from) * e, { easing: ease.out }); }
  setState(s) {
    if (s.roundId !== this.roundId) {
      this.roundId = s.roundId; this.openJaw(this.isGame ? 600 : 0);
      this.teeth.forEach(m => { m.position.y = 1.45; m.material = plastic('#ffffff'); });
    }
    s.pressed.forEach(i => { this.teeth[i].position.y = 1.2; });
    if (s.pressId !== this.pressId && s.last >= 0 && this.isGame) { const m = this.teeth[s.last]; animate(160, e => m.position.y = 1.45 - e * 0.25); }
    this.pressId = s.pressId;
    if (s.phase === 'bite' && !this.biting) {
      this.biting = true;
      if (s.bad >= 0) this.teeth[s.bad].material = plastic('#ef4444');
      const h = this.hinge, from = h.rotation.x;
      if (this.isGame) {
        flash(this, '🦈 ¡ÑAM!', 'gold');
        animate(140, e => h.rotation.x = from * (1 - e), { easing: ease.linear, delay: 250 }).then(() => animate(500, (e, t) => { this.shark.position.x = Math.sin(t * 40) * 0.12 * (1 - t); }));
      } else h.rotation.x = 0;
    }
    if (s.phase !== 'bite') this.biting = false;
  }
  frame(dt, t) { if (!this.biting) this.shark.rotation.y = Math.sin(t * 0.7) * 0.05; }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', lives: 2 }, { name: 'Leo', color: '#2f7bff', lives: 1 }], pressed: [2, 5, 9], last: 9, pressId: 1, phase: 'play', roundId: 1, bad: -1 });
    this.camBase = { dist: 7.5, height: 7, angle: 0.25 };
  }
}
