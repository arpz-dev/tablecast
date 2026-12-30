// Hot Potato: everyone sits round the table as a chunky pawn; a lumpy potato with a sparking fuse hops from one to
// the next and glows redder as it heats up. When it goes off: a flash, and the holder's pawn tips over if they're out.
import { THREE, BaseView, animate, ease, plastic, labelSprite } from './common.js';
import { turnHud, flash } from './hud.js';

const seat = (i, n, r = 4.6) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.85); };

function potatoGeo() {
  const g = new THREE.IcosahedronGeometry(0.62, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.08 * Math.sin(v.x * 7) * Math.cos(v.y * 6) + 0.05 * Math.sin(v.z * 9 + v.x * 3);
    v.multiplyScalar(k); v.x *= 1.3; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

export default class PotatoView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => p.out ? '💀' : '❤️'.repeat(p.lives) + '🤍'.repeat(s.lives - p.lives)) }; }
  constructor(engine) {
    super(engine, { felt: '#5b3a1a' });
    this.camBase = { dist: 11.5, height: 12.5, angle: 0 }; this.camTarget.set(0, 0.8, 0.6);
    this.mat = new THREE.MeshStandardMaterial({ color: '#9a6a34', roughness: 0.9, emissive: '#ff4a00', emissiveIntensity: 0 });
    this.potato = new THREE.Mesh(potatoGeo(), this.mat); this.potato.castShadow = true; this.scene.add(this.potato);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), new THREE.MeshStandardMaterial({ color: '#3a2a1a' })); fuse.position.set(0.2, 0.75, 0); fuse.rotation.z = -0.4; this.potato.add(fuse);
    this.spark = new THREE.PointLight('#ffb347', 6, 3); this.spark.position.set(0.32, 1.02, 0); this.potato.add(this.spark);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe08a' })); sp.position.copy(this.spark.position); this.potato.add(sp); this.sparkBall = sp;
    this.pawns = []; this.passId = -1; this.roundId = -1; this.heat = 0;
  }
  pawn(i, p, n) {
    let g = this.pawns[i];
    if (!g) {
      g = new THREE.Group(); const col = plastic(p.color);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.9, 6, 16), col); body.position.y = 1; body.castShadow = true; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 14), col); head.position.y = 2.15; head.castShadow = true; g.add(head);
      const name = labelSprite(p.name, { size: 0.8, color: p.color }); name.position.y = 3.1; g.add(name);
      g.position.copy(seat(i, n)); g.lookAt(0, 0, 0); this.scene.add(g); this.pawns[i] = g;
    }
    return g;
  }
  hold(i, n) { return seat(i, n, 3.3).setY(1.7); }
  setState(s) {
    const n = s.players.length;
    s.players.forEach((p, i) => { const g = this.pawn(i, p, n); g.rotation.x = p.out ? -1.2 : 0; g.position.y = p.out ? -0.2 : 0; });
    this.heat = s.heat;
    if (s.phase === 'play') {
      this.potato.visible = true;
      if (s.passId !== this.passId) {
        const to = this.hold(s.holder, n);
        if (this.isGame && this.passId !== -1 && s.from >= 0) {
          const from = this.hold(s.from, n);
          animate(420, e => { this.potato.position.lerpVectors(from, to, e); this.potato.position.y += Math.sin(e * Math.PI) * 2.2; this.potato.rotation.z = e * 6; }, { easing: ease.inOut });
        } else this.potato.position.copy(to);
        this.passId = s.passId;
      }
    } else {
      if (this.isGame && this.phase === 'play') {
        flash(this, '💥 ¡BUM!', 'gold');
        const p = this.potato; animate(300, e => p.scale.setScalar(1 + e * 1.5), { easing: ease.out }).then(() => { p.visible = false; p.scale.setScalar(1); });
      } else if (!this.isGame) this.potato.visible = false;
    }
    this.phase = s.phase; this.roundId = s.roundId;
  }
  frame(dt, t) {
    const h = this.heat || 0;
    this.mat.emissiveIntensity = h * 0.55 + Math.sin(t * (6 + h * 14)) * 0.15 * h;
    const f = 0.6 + Math.random() * 0.8; this.spark.intensity = 3 + f * 5; this.sparkBall.scale.setScalar(f);
    this.potato.rotation.y += dt * (0.5 + h * 3);
  }
  demo() {
    const ps = ['#ff3b4e', '#2f7bff', '#22c55e', '#ffcc00', '#a855f7'].map((color, i) => ({ name: ['Ana', 'Leo', 'Mia', 'Sam', 'Noa'][i], color, lives: 2, out: false }));
    this.setState({ players: ps, phase: 'play', holder: 1, from: -1, passId: 1, roundId: 1, heat: 0.7, lives: 2 });
    this.camBase = { dist: 7, height: 8, angle: 0.25 };
  }
}
