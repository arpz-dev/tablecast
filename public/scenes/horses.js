// Horse race: a dirt track with a lane per player, low-poly horses that gallop faster the faster you tap,
// and a camera that runs alongside the leaders.
import { THREE, BaseView, plastic, labelSprite, canvasTex } from './common.js';
import { TRACK } from '../games/horses.js';
import { turnHud } from './hud.js';

const LEN = 40, LANE = 1.5;
const xOf = d => -LEN / 2 + (d / TRACK) * LEN;

function horse(color) {
  const g = new THREE.Group();
  const coat = plastic(color, { roughness: 0.5, clearcoat: 0.3 }), dark = plastic('#2b1d14', { roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 12), coat); body.rotation.z = Math.PI / 2; body.position.y = 1.05; g.add(body);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.55, 4, 10), coat); neck.position.set(0.62, 1.42, 0); neck.rotation.z = -0.7; g.add(neck);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 4, 10), coat); head.position.set(0.92, 1.62, 0); head.rotation.z = Math.PI / 2 + 0.5; g.add(head);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.06), dark); mane.position.set(0.55, 1.62, 0); mane.rotation.z = -0.7; g.add(mane);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 3, 6), dark); tail.position.set(-0.78, 1.05, 0); tail.rotation.z = -0.6; g.add(tail);
  const legs = [];
  for (const [x, z] of [[0.42, 0.16], [0.42, -0.16], [-0.42, 0.16], [-0.42, -0.16]]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.9, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.7, 3, 6), coat); leg.position.y = -0.45; pivot.add(leg);
    g.add(pivot); legs.push(pivot);
  }
  // jockey in a silk shirt
  const rider = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 4, 10), plastic('#ffffff')); rider.position.set(0.05, 1.62, 0); g.add(rider);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), plastic(color)); cap.position.set(0.1, 1.98, 0); g.add(cap);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { legs, phase: Math.random() * 6 };
  return g;
}

export default class HorsesView extends BaseView {
  static hud(s, ui) {
    const order = s.players.slice().sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || b.x - a.x);
    return { chips: turnHud(s, ui, p => p.place ? `🏁 ${p.place}º` : `${Math.round(p.x / s.track * 100)}%`), score: s.phase === 'count' ? `<div class="ppscore"><div class="ppside"><b>${s.count}</b></div></div>` : `<h4>🥇 ${ui.esc(order[0].name)}</h4>` };
  }

  constructor(engine) {
    super(engine, { table: false });
    this.noOrbit = true;
    this.camBase = { dist: 14, height: 7, angle: 0 };
    this.scene.fog = new THREE.Fog('#00000f', 30, 80);
    this.horses = []; this.cx = -LEN / 2 + 6;
  }

  build(n) {
    const W = n * LANE + 2;
    const dirt = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 30, W), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(1024, 128, (g, w, h) => {
      g.fillStyle = '#9b6a3f'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(${60 + Math.random() * 60},${40 + Math.random() * 30},20,.25)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
    }) }));
    dirt.rotation.x = -Math.PI / 2; dirt.receiveShadow = true; this.scene.add(dirt);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#1f5b2c', roughness: 1 }));
    grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; this.scene.add(grass);
    const white = new THREE.MeshStandardMaterial({ color: '#f4f4f4' });
    for (let k = 0; k <= n; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(LEN + 30, 0.02, 0.05), white); l.position.set(0, 0.01, -W / 2 + 1 + k * LANE); this.scene.add(l); }
    // rails
    for (const z of [-W / 2, W / 2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(LEN + 30, 0.08, 0.08), white); rail.position.set(0, 1, z); this.scene.add(rail);
      for (let x = -LEN / 2 - 15; x <= LEN / 2 + 15; x += 3) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08), white); post.position.set(x, 0.5, z); this.scene.add(post); }
    }
    // start and finish
    const finish = new THREE.Mesh(new THREE.PlaneGeometry(0.6, W), new THREE.MeshStandardMaterial({ map: canvasTex(64, 512, (g, w, h) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 32, y * 32, 32, 32); } }) }));
    finish.rotation.x = -Math.PI / 2; finish.position.set(xOf(TRACK), 0.015, 0); this.scene.add(finish);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(W / 2 + 0.3, 0.12, 8, 32, Math.PI), plastic('#ff3b4e')); arch.rotation.y = Math.PI / 2; arch.position.set(xOf(TRACK), 0, 0); this.scene.add(arch);
    this.W = W;
  }

  setState(s) {
    if (!this.horses.length) {
      this.build(s.players.length);
      s.players.forEach((p, i) => {
        const h = horse(p.color); h.position.set(xOf(0), 0, -this.W / 2 + 1 + (i + 0.5) * LANE); this.scene.add(h);
        const name = labelSprite(p.name, { size: 0.5, color: p.color }); name.position.set(0, 2.6, 0); h.add(name);
        this.horses.push({ h, x: 0, v: 0 });
      });
    }
    s.players.forEach((p, i) => { const o = this.horses[i]; if (o) { o.target = p.x; o.v = p.v; o.place = p.place; } });
    this.phase = s.phase;
  }

  frame(dt, t) {
    let lead = 0, back = TRACK;
    for (const o of this.horses) {
      o.x += ((o.target || 0) - o.x) * (1 - Math.pow(0.0005, dt));
      o.h.position.x = xOf(o.x);
      const speed = Math.min(1, (o.v || 0) / 4), u = o.h.userData;
      u.phase += dt * (4 + speed * 14);
      u.legs.forEach((l, k) => { l.rotation.z = Math.sin(u.phase + (k < 2 ? 0 : Math.PI) + (k % 2) * 0.6) * (0.15 + speed * 0.6); });
      o.h.position.y = Math.abs(Math.sin(u.phase)) * 0.18 * speed;
      o.h.rotation.z = Math.sin(u.phase * 2) * 0.03 * speed;
      lead = Math.max(lead, o.x); back = Math.min(back, o.x);
    }
    // follow the middle of the pack and pull back far enough to see from the last horse to the first
    const k = 1 - Math.pow(0.05, dt);
    const want = xOf((lead + back) / 2) + 1.5;
    this.cx += (Math.min(xOf(TRACK) - 3, Math.max(xOf(0) + 4, want)) - this.cx) * k;
    this.span = (this.span ?? 0) + ((xOf(lead) - xOf(back)) - (this.span ?? 0)) * k;
  }
  updateCamera(t) {
    const W = this.W || 6, d = Math.max(7 + W * 1.15, (this.span || 0) * 0.85 + 6);
    this.camera.position.set(this.cx - 2, 2.5 + d * 0.42, d);
    this.camera.lookAt(this.cx + 0.5, 0.6, 0);
  }

  demo() {
    const P = (name, color, x) => ({ name, color, x, v: 3 });
    this.setState({ phase: 'run', players: [P('Ana', '#ff3b4e', 40), P('Leo', '#2f7bff', 33), P('Mia', '#f4f4f4', 47), P('Sam', '#ffcc00', 37)] });
    this.horses.forEach(o => { o.x = o.target; });
    this.frame(0.016, 0); this.cx = xOf(42);
  }
}
