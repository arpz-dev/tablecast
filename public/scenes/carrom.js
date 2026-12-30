// Carrom: a square plywood board with a raised frame and four net pockets, white and black coins around the red
// queen, and the heavy striker. Shots replay the paths the rules side simulated.
import { THREE, BaseView, canvasTex, woodTexture } from './common.js';
import { sidesHud, sideTitle, flash } from './hud.js';
import { BOARD, COIN, STRIKER, BASE, BASE_X, POCKETS } from '../games/carrom.js';

const S = 4.2, W = BOARD * S;
const w = (x, z) => new THREE.Vector3((x - BOARD / 2) * S, 0.12, -(z - BOARD / 2) * S);
const MATS = { w: new THREE.MeshStandardMaterial({ color: '#f5ead2', roughness: 0.4 }), b: new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.4 }), q: new THREE.MeshStandardMaterial({ color: '#d01b1b', roughness: 0.35 }), s: new THREE.MeshStandardMaterial({ color: '#4aa3ff', roughness: 0.3, metalness: 0.2 }) };

export default class CarromView extends BaseView {
  static hud(s, ui) { return { chips: sidesHud(s, ui, { w: `⚪ ${ui.t('cr.w')}`, b: `⚫ ${ui.t('cr.b')}` }), score: `<div class="ppscore"><div class="ppside"><span>⚪</span><b>${s.points.w}</b></div><div class="ppside"><span>⚫</span><b>${s.points.b}</b></div></div>` }; }
  static overTitle(s, ui) { return sideTitle(s, ui, { w: ui.t('cr.w'), b: ui.t('cr.b') }); }
  constructor(engine) {
    super(engine, { felt: '#3b2a4f' });
    const ply = canvasTex(1024, 1024, (g, s) => {
      g.fillStyle = '#efd7a2'; g.fillRect(0, 0, s, s);
      for (let k = 0; k < 120; k++) { g.strokeStyle = `rgba(150,100,40,${0.05 + Math.random() * 0.06})`; g.lineWidth = 2 + Math.random() * 4; g.beginPath(); const y = Math.random() * s; g.moveTo(0, y); g.bezierCurveTo(s / 3, y + 20, s * 2 / 3, y - 20, s, y + 5); g.stroke(); }
      const u = s / BOARD; g.strokeStyle = '#7a1f1f'; g.lineWidth = 5;
      g.beginPath(); g.arc(s / 2, s / 2, 0.3 * u, 0, 7); g.stroke(); g.beginPath(); g.arc(s / 2, s / 2, 0.035 * u, 0, 7); g.stroke();
      // four baselines with their circles
      for (let k = 0; k < 4; k++) { g.save(); g.translate(s / 2, s / 2); g.rotate(k * Math.PI / 2); g.translate(-s / 2, -s / 2);
        g.strokeRect(BASE_X[0] * u, s - (BASE + 0.05) * u, (BASE_X[1] - BASE_X[0]) * u, 0.1 * u);
        for (const x of BASE_X) { g.fillStyle = '#b52222'; g.beginPath(); g.arc(x * u, s - BASE * u, 0.05 * u, 0, 7); g.fill(); }
        g.restore(); }
      g.fillStyle = '#111'; for (const H of POCKETS) { g.beginPath(); g.arc(H.x * u, s - H.z * u, H.r * u, 0, 7); g.fill(); }
    });
    const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, W), [0, 0, 0, 0, 0, 0].map((_, i) => i === 2 ? new THREE.MeshStandardMaterial({ map: ply, roughness: 0.35 }) : new THREE.MeshStandardMaterial({ color: '#c79c5c' })));
    top.receiveShadow = true; this.scene.add(top);
    const frameMat = new THREE.MeshStandardMaterial({ map: woodTexture('#3a1f0e', '#1d0f06'), roughness: 0.45 });
    for (const [bw, bd, x, z] of [[W + 1.2, 0.6, 0, W / 2 + 0.3], [W + 1.2, 0.6, 0, -W / 2 - 0.3], [0.6, W, W / 2 + 0.3, 0], [0.6, W, -W / 2 - 0.3, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.45, bd), frameMat); m.position.set(x, 0.2, z); m.castShadow = m.receiveShadow = true; this.scene.add(m); }
    this.cg = new THREE.CylinderGeometry(COIN * S, COIN * S, 0.09, 28); this.sg = new THREE.CylinderGeometry(STRIKER * S, STRIKER * S, 0.11, 32);
    this.meshes = []; this.shotId = 0; this.anim = null; this.prev = null;
    this.camBase = { dist: 8.5, height: 11, angle: 0 };
  }
  body(k, kind) {
    let m = this.meshes[k];
    if (!m || m.userData.kind !== kind) { if (m) this.scene.remove(m); m = new THREE.Mesh(kind === 's' ? this.sg : this.cg, MATS[kind]); m.castShadow = true; m.userData.kind = kind; this.scene.add(m); this.meshes[k] = m; }
    m.visible = true; return m;
  }
  show(list) { list.forEach((o, k) => this.body(k, o.kind).position.copy(w(o.x, o.z)).setY(0.15)); for (let k = list.length; k < this.meshes.length; k++) if (this.meshes[k]) this.meshes[k].visible = false; }
  setState(s) {
    if (s.anim && s.anim.id !== this.shotId) {
      const fresh = this.shotId !== 0 && this.prev; this.shotId = s.anim.id;
      if (fresh && this.isGame) {
        const before = [...this.prev, { kind: 's', x: s.anim.x, z: BASE }];
        this.show(before); this.anim = { frames: s.anim.frames, t: 0 };
        if (s.msg?.k === 'cr.got') setTimeout(() => flash(this, `+${s.msg.p.n}`), s.anim.ms * 0.8);
      }
    }
    this.now = s.coins; this.prev = s.coins.map(c => ({ ...c }));
    if (!this.anim) this.show(s.coins);
  }
  frame(dt) {
    const a = this.anim; if (!a) return;
    a.t += dt * 30;
    const i = Math.min(a.frames.length - 1, Math.floor(a.t));
    a.frames[i].forEach((p, k) => { const m = this.meshes[k]; if (!m) return; if (!p) { m.visible = false; return; } m.position.copy(w(p[0], p[1])).setY(0.15); });
    if (i >= a.frames.length - 1) { this.anim = null; this.show(this.now); }
  }
  demo() {
    const c = BOARD / 2, coins = [{ kind: 'q', x: c, z: c }];
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; coins.push({ kind: k % 2 ? 'b' : 'w', x: c + Math.cos(a) * 0.125, z: c + Math.sin(a) * 0.125 }); }
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.5; coins.push({ kind: k % 2 ? 'w' : 'b', x: c + Math.cos(a) * 0.3, z: c + Math.sin(a) * 0.32 }); }
    coins.push({ kind: 's', x: 0.9, z: BASE });
    this.show(coins); this.camBase = { dist: 6.5, height: 8, angle: 0.25 };
  }
}
