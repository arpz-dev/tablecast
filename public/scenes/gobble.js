// Gobblers: a round toy arena with a bright rim, a sea of white balls and a round, googly-eyed critter on every side
// that shoots its head forward and snaps its jaw. The balls are one instanced mesh, so 36 of them cost one draw call.
import { THREE, BaseView, plastic, labelSprite } from './common.js';
import { turnHud, flash } from './hud.js';
import { ARENA, BALL, REACH, seatAngle } from '../games/gobble.js';

const MAXB = 40;
const white = plastic('#ffffff'), black = plastic('#15121f'), tongue = plastic('#ff6f91');

export default class GobbleView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `⚪ ${p.score}`),
      score: `<div class="ppscore"><div class="ppside"><span>⚪</span><b>${s.left}</b></div>${s.phase === 'ready' ? `<div class="sub">${s.clock}…</div>` : ''}</div>` };
  }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#2a1557'); this.scene.fog = new THREE.Fog('#2a1557', 30, 70);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: '#3b1f78', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.6; floor.receiveShadow = true; this.scene.add(floor);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 2.2, ARENA + 2.4, 0.6, 64), plastic('#ffb800'));
    base.position.y = -0.3; base.receiveShadow = true; this.scene.add(base);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(ARENA, ARENA, 0.08, 64), plastic('#57d1ff', { roughness: 0.4 }));
    bowl.position.y = 0.01; bowl.receiveShadow = true; this.scene.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(ARENA + 0.1, 0.16, 12, 80), plastic('#ff3d7f')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.12; this.scene.add(rim);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32), plastic('#ffffff')); dot.position.y = 0.04; this.scene.add(dot);
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(BALL, 16, 12), plastic('#fdfcf7', { roughness: 0.15 }), MAXB);
    this.balls.castShadow = true; this.balls.count = 0; this.scene.add(this.balls);
    this.critters = []; this.tmp = new THREE.Object3D(); this.score = [];
    this.camBase = { dist: 8.5, height: 11, angle: 0 };
  }
  critter(i, p, n) {
    let c = this.critters[i];
    if (c) return c;
    const a = seatAngle(i, n), g = new THREE.Group(), col = plastic(p.color);
    g.position.set(Math.cos(a) * (ARENA + 1.2), 0, Math.sin(a) * (ARENA + 1.2)); g.rotation.y = Math.PI / 2 - a;
    // the body sits outside the rim; the head and its neck slide in along local -z (towards the middle)
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 18), col); body.scale.set(1.1, 0.85, 1); body.position.y = 0.5; body.castShadow = true; g.add(body);
    const head = new THREE.Group(); head.position.set(0, 0.55, -1.55); g.add(head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 1, 16), col); neck.rotation.x = Math.PI / 2; neck.position.z = 0.5; head.add(neck);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), col); skull.castShadow = true; head.add(skull);
    const jaw = new THREE.Group(); head.add(jaw);
    const lower = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), col); jaw.add(lower);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), tongue); mouth.rotation.x = -Math.PI / 2; mouth.position.y = -0.22; jaw.add(mouth);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), white); eye.position.set(s * 0.26, 0.5, -0.25); head.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), black); pupil.position.set(0, 0.02, -0.15); eye.add(pupil);
    }
    const name = labelSprite(p.name, { size: 0.8, color: p.color }); name.position.set(0, 2.1, 0.4); g.add(name);
    this.scene.add(g);
    return this.critters[i] = { g, head, jaw, e: 0, target: 0 };
  }
  setState(s) {
    const n = s.players.length;
    s.players.forEach((p, i) => {
      const c = this.critter(i, p, n); c.target = p.e;
      if (this.isGame && this.score[i] != null && p.score > this.score[i]) c.gulp = 0.25;
      this.score[i] = p.score;
    });
    const t = this.tmp, k = Math.min(MAXB, s.balls.length);
    for (let i = 0; i < k; i++) { t.position.set(s.balls[i][0], BALL + 0.05, s.balls[i][1]); t.updateMatrix(); this.balls.setMatrixAt(i, t.matrix); }
    this.balls.count = k; this.balls.instanceMatrix.needsUpdate = true;
    if (this.isGame && s.phase === 'play' && this.phase === 'ready') flash(this, '⚪ ¡YA!', 'gold');
    this.phase = s.phase;
  }
  frame(dt) {
    for (const c of this.critters) {
      if (!c) continue;
      c.e += (c.target - c.e) * Math.min(1, dt * 25);
      const d = 1.55 + c.e * REACH, neck = c.head.children[0];
      c.head.position.z = -d;
      neck.scale.y = d - 0.4; neck.position.z = (d - 0.4) / 2; // the neck stretches back to the body
      c.jaw.rotation.x = c.e * 0.7;
      if (c.gulp > 0) { c.gulp -= dt; c.g.children[0].scale.set(1.1 + c.gulp, 0.85 + c.gulp * 0.6, 1 + c.gulp); }
    }
  }
  demo() {
    const ps = ['#ff3b4e', '#22c55e', '#2f7bff', '#ffcc00'].map((color, i) => ({ name: ['Ana', 'Leo', 'Mia', 'Sam'][i], color, score: 3, e: [0.9, 0.1, 0.5, 0][i] }));
    const balls = []; for (let k = 0; k < 24; k++) { const a = k * 2.4, r = 0.4 + (k * 0.37) % 2.8; balls.push([Math.cos(a) * r, Math.sin(a) * r]); }
    this.setState({ players: ps, balls, phase: 'play', left: 24 });
    for (const c of this.critters) c.e = c.target;
    this.frame(0);
    this.camBase = { dist: 7.5, height: 9.5, angle: 0.3 };
  }
}
