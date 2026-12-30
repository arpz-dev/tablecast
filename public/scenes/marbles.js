// Marbles: a patch of packed dirt in a schoolyard with the throwing line and the gua, a small hole. Glass marbles
// in each player's colour replay the shots the rules side simulated.
import { THREE, BaseView, canvasTex, plastic, labelSprite } from './common.js';
import { turnHud, flash } from './hud.js';
import { FIELD, R, GUA, LINE } from '../games/marbles.js';

const S = 2.4, VIS = 1.8; // metres to scene units; marbles drawn a bit bigger than life
const w = (x, z) => new THREE.Vector3((x - FIELD.w / 2) * S, 0, -(z - FIELD.h / 2) * S);

export default class MarblesView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `⭐ ${p.score}/${s.win}`), score: `<div class="ppscore"><div class="ppside"><span>${ui.t('mb.turns')}</span><b>${s.turns + 1}/${s.maxTurns}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#b9d7ef'); this.scene.fog = new THREE.Fog('#b9d7ef', 30, 70);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#6f8f4a', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; this.scene.add(ground);
    const dirt = canvasTex(512, 640, (g, ww, h) => { g.fillStyle = '#a7784c'; g.fillRect(0, 0, ww, h); for (let k = 0; k < 14000; k++) { g.fillStyle = `hsla(28, 35%, ${30 + Math.random() * 35}%, .6)`; g.fillRect(Math.random() * ww, Math.random() * h, 2, 2); } });
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.w * S, FIELD.h * S), new THREE.MeshStandardMaterial({ map: dirt, roughness: 1 }));
    patch.rotation.x = -Math.PI / 2; patch.receiveShadow = true; this.scene.add(patch);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.w * S, 0.06), new THREE.MeshBasicMaterial({ color: '#f4ead8' })); line.rotation.x = -Math.PI / 2; line.position.copy(w(FIELD.w / 2, LINE - 0.1)).setY(0.01); this.scene.add(line);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(GUA.r * S, 32), new THREE.MeshBasicMaterial({ color: '#2a170a' })); hole.rotation.x = -Math.PI / 2; hole.position.copy(w(GUA.x, GUA.z)).setY(0.012); this.scene.add(hole);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(GUA.r * S, 0.04, 8, 32), new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 1 })); rim.rotation.x = Math.PI / 2; rim.position.copy(hole.position); this.scene.add(rim);
    this.geo = new THREE.SphereGeometry(R * S * VIS, 24, 16);
    this.meshes = []; this.shotId = 0; this.anim = null;
    this.camBase = { dist: 9, height: 7, angle: 0 }; this.camTarget.set(0, 0, -0.4);
  }
  updateCamera(t) { const k = this.aspectScale || 1; this.camera.position.set(Math.sin(t * 0.12) * 0.6, 12.5 * k, 11.5 * k); this.camera.lookAt(this.camTarget); }
  marble(k, color) {
    let m = this.meshes[k];
    if (!m) {
      m = new THREE.Mesh(this.geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.05, clearcoat: 1, transmission: 0, metalness: 0.1, sheen: 0.5 })); m.castShadow = true;
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(R * S * VIS * 0.55, R * S * 0.18, 6, 16), plastic('#ffffff')); m.add(swirl);
      this.scene.add(m); this.meshes[k] = m;
    }
    return m;
  }
  setState(s) {
    const r = R * S * VIS;
    s.marbles.forEach((o, k) => { const m = this.marble(k, s.players[k]?.color || '#fff'); if (!this.anim) m.position.copy(w(o.x, o.z)).setY(r); });
    if (s.anim && s.anim.id !== this.shotId) {
      const fresh = this.shotId !== 0; this.shotId = s.anim.id;
      if (fresh && this.isGame) { this.anim = { frames: s.anim.frames, t: 0, end: s.marbles }; if (s.msg?.k === 'mb.gua') setTimeout(() => flash(this, '⭐ GUA!'), s.anim.ms * 0.9); }
    }
    this.marblesNow = s.marbles;
  }
  frame(dt) {
    const a = this.anim; if (!a) return;
    a.t += dt * 30;
    const i = Math.min(a.frames.length - 1, Math.floor(a.t)), r = R * S * VIS;
    a.frames[i].forEach((p, k) => {
      const m = this.meshes[k]; if (!m) return;
      if (!p) { m.position.y = Math.max(-r * 2, m.position.y - dt * 2); return; }
      const v = w(p[0], p[1]); m.rotation.x += (v.z - m.position.z) * 4; m.rotation.z -= (v.x - m.position.x) * 4; m.position.set(v.x, r, v.z);
    });
    if (i >= a.frames.length - 1) { this.anim = null; this.marblesNow?.forEach((o, k) => this.meshes[k]?.position.copy(w(o.x, o.z)).setY(r)); }
  }
  demo() {
    const cols = ['#ff3b4e', '#2f7bff', '#22c55e', '#ffcc00'];
    this.setState({ players: cols.map(color => ({ color })), marbles: [{ x: 1.6, z: 3.5 }, { x: 2.3, z: 3.6 }, { x: 1.1, z: 1.8 }, { x: 2.9, z: 0.45 }], anim: null });
  }
}
