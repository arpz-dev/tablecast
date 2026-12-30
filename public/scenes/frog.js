// Frog toss: a painted wooden tavern table with holes, a little bridge, a mill and a brass frog with its mouth
// open on top, on a tiled floor. Coins fly in an arc from the thrower and drop into a hole or bounce off.
import { THREE, BaseView, canvasTex, animate, ease, woodTexture, labelSprite } from './common.js';
import { turnHud, flash } from './hud.js';
import { HOLES } from '../games/frog.js';

const S = 3.2, TOP = 1.6;
const w = (x, z) => new THREE.Vector3(x * S, TOP, -(z - 0.5) * S);
const brass = new THREE.MeshStandardMaterial({ color: '#c9a13b', metalness: 0.9, roughness: 0.3 });

export default class FrogView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `⭐ ${p.score}`), score: `<div class="ppscore"><div class="ppside"><span>🪙</span><b>${s.left}</b></div><div class="ppside"><span>${ui.t('fr.round')}</span><b>${Math.min(s.round, s.rounds)}/${s.rounds}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#2a1a12'); this.scene.fog = new THREE.Fog('#2a1a12', 18, 40);
    const tiles = canvasTex(512, 512, (g, s) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#b5643a' : '#9b5230'; g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = '#5a2c18'; g.strokeRect(x * 64, y * 64, 64, 64); } }, { repeat: [6, 6] });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 1 })); wall.position.set(0, 7, -6); this.scene.add(wall);
    // the box: a painted top with holes
    const paint = canvasTex(512, 512, (g, s) => {
      g.fillStyle = '#2f6f4f'; g.fillRect(0, 0, s, s); g.strokeStyle = '#f2d16b'; g.lineWidth = 10; g.strokeRect(8, 8, s - 16, s - 16);
      g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const H of HOLES) {
        const x = (H.x + 0.5) * s, y = (1 - H.z) * s;
        g.fillStyle = '#120a05'; g.beginPath(); g.arc(x, y, H.r * s, 0, 7); g.fill();
        g.fillStyle = '#f2d16b'; if (!H.frog) g.fillText(H.v, x, y + H.r * s + 26);
      }
    });
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture('#6b3d1f', '#3e2210'), roughness: 0.6 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(S, TOP, S), [wood, wood, new THREE.MeshStandardMaterial({ map: paint, roughness: 0.6 }), wood, wood, wood]);
    box.position.y = TOP / 2; box.castShadow = box.receiveShadow = true; this.scene.add(box);
    // the frog sits on its hole, mouth open towards the thrower
    const fr = HOLES[0], frog = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), brass); body.scale.set(1.2, 0.8, 1.1); body.castShadow = true; frog.add(body);
    for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), brass); eye.position.set(sx * 0.18, 0.28, 0.12); frog.add(eye); const leg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), brass); leg.scale.set(1, 0.5, 1.4); leg.position.set(sx * 0.33, -0.14, -0.05); frog.add(leg); }
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ color: '#120a05' })); mouth.position.set(0, 0.02, 0.37); frog.add(mouth);
    frog.position.copy(w(fr.x, fr.z + 0.06)).setY(TOP + 0.25); this.scene.add(frog); this.frog = frog;
    // the mill and the bridges
    const mill = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.02), brass); b.rotation.z = k * Math.PI / 4; mill.add(b); }
    mill.position.copy(w(HOLES[1].x, HOLES[1].z + 0.07)).setY(TOP + 0.24); this.scene.add(mill); this.mill = mill;
    for (const H of HOLES.filter(h => h.bridge)) { const br = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 20, Math.PI), brass); br.position.copy(w(H.x, H.z)).setY(TOP); this.scene.add(br); }
    this.coinGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.018, 20);
    this.coins = []; this.tossId = 0;
    this.camBase = { dist: 6, height: 4.4, angle: 0 }; this.camTarget.set(0, TOP * 0.8, 0);
  }
  updateCamera(t) { this.camera.position.set(Math.sin(t * 0.13) * 0.4, 4.1, 5.6); this.camera.lookAt(this.camTarget); }
  frame(dt) { this.mill.rotation.z += dt * 2.5; }
  clearCoins() { for (const c of this.coins) this.scene.remove(c); this.coins = []; }
  setState(s) {
    if (!s.coins.length && this.coins.length) this.clearCoins();
    if (!s.toss || s.toss.id === this.tossId) return;
    const first = this.tossId === 0; this.tossId = s.toss.id;
    if (first || !this.isGame) { this.clearCoins(); for (const c of s.coins) this.rest(c); return; }
    const c = s.toss, m = new THREE.Mesh(this.coinGeo, brass); m.castShadow = true; this.scene.add(m); this.coins.push(m);
    const from = new THREE.Vector3(0, 1.9, 4.5), to = c.out ? w(Math.max(-0.8, Math.min(0.8, c.x)), Math.max(-0.4, Math.min(1.3, c.z))).setY(0.01) : w(c.x, c.z).setY(TOP + 0.01);
    animate(650, (e) => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI) * 1.4; m.rotation.x = e * 14; }, { easing: ease.linear });
    setTimeout(() => {
      m.rotation.set(0, 0, 0);
      if (c.hole != null) { animate(250, e => { m.position.y = TOP + 0.01 - e * 0.3; }); setTimeout(() => { m.visible = false; }, 260); flash(this, c.v === 50 ? '🐸 50!' : `+${c.v}`, c.v === 50 ? 'gold' : ''); if (c.v === 50) animate(500, (e, t) => { this.frog.position.y = TOP + 0.25 + Math.sin(t * Math.PI) * 0.25; }); }
    }, 660);
  }
  rest(c) {
    if (c.hole != null) return;
    const m = new THREE.Mesh(this.coinGeo, brass); m.position.copy(c.out ? w(Math.max(-0.8, Math.min(0.8, c.x)), Math.max(-0.4, Math.min(1.3, c.z))).setY(0.01) : w(c.x, c.z).setY(TOP + 0.01)); this.scene.add(m); this.coins.push(m);
  }
  demo() { this.rest({ x: 0.12, z: 0.62 }); this.rest({ x: -0.2, z: 0.3 }); this.rest({ x: 0.4, z: 0.9 }); this.camBase = { dist: 5, height: 4, angle: 0.2 }; }
}
