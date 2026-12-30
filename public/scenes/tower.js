// Tower: wooden blocks stacked in crossed levels of three. A pulled block slides out and is laid on top;
// when the tower falls, every block tumbles onto the table.
import { THREE, BaseView, animate, ease, canvasTex, RoundedBoxGeometry } from './common.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

const L = 1.5, W = 0.5, H = 0.3;
const woods = ['#d9b27c', '#cfa26a', '#e2bf8c', '#c99a5e'].map((c, k) => new THREE.MeshStandardMaterial({
  color: c, roughness: 0.7, map: canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,50,20,.18)'; for (let y = 3 + k; y < h; y += 5 + (y % 3)) { g.lineWidth = 1 + (y % 2); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 3, w * 0.6, y - 3, w, y + 1); g.stroke(); } }) }));
woods.forEach(m => { m.userData.shared = true; });
const geo = new RoundedBoxGeometry(L, H * 0.96, W * 0.96, 2, 0.03); geo.userData.shared = true;

export function slot(l, i) {
  const y = l * H + H / 2, off = (i - 1) * W;
  return l % 2 ? { pos: new THREE.Vector3(off, y, 0), rot: Math.PI / 2 } : { pos: new THREE.Vector3(0, y, off), rot: 0 };
}

export default class TowerView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `🧱 ${p.pulls}`), score: `<div class="ppscore"><div class="ppside"><span>🧱</span><b>${s.moves}</b></div><div class="ppside"><span>${ui.t('tw.levels')}</span><b>${s.levels.length}</b></div></div>` }; }
  static overTitle(s, ui) { return s.players.length === 1 ? ui.t('tw.soloEnd', { n: s.players[0].pulls }) : ui.t('tw.fell', { name: s.players[s.loser]?.name || '' }); }

  constructor(engine) {
    super(engine, { felt: '#2c3d5a' });
    this.camBase = { dist: 11, height: 7, angle: 0.5 };
    this.camTarget.set(0, 2.6, 0);
    this.autoOrbit = 0.06;
    this.blocks = new Map(); this.lastId = 0; this.fallen = false;
  }
  mesh(l, i) {
    const m = new THREE.Mesh(geo, woods[(l * 3 + i) % woods.length]); m.castShadow = m.receiveShadow = true;
    const s = slot(l, i); m.position.copy(s.pos); m.rotation.y = s.rot; this.scene.add(m); return m;
  }
  setState(s) {
    const want = new Set();
    s.levels.forEach((row, l) => row.forEach((b, i) => { if (b) want.add(`${l}:${i}`); }));
    const gone = [...this.blocks.keys()].filter(k => !want.has(k)), added = [...want].filter(k => !this.blocks.has(k));
    // one block moved from the middle to the top: slide it out and lay it on top
    if (this.blocks.size && gone.length === 1 && added.length === 1 && this.isGame) {
      const m = this.blocks.get(gone[0]); this.blocks.delete(gone[0]); this.blocks.set(added[0], m);
      const [l, i] = added[0].split(':').map(Number), to = slot(l, i), from = m.position.clone(), r0 = m.rotation.y;
      const out = from.clone().add(new THREE.Vector3(Math.cos(r0), 0, -Math.sin(r0)).multiplyScalar(L * 1.1));
      const up = to.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
      animate(1300, (e, tt) => {
        if (tt < 0.4) m.position.lerpVectors(from, out, ease.inOut(tt / 0.4));
        else if (tt < 0.75) { m.position.lerpVectors(out, up, ease.inOut((tt - 0.4) / 0.35)); m.rotation.y = r0 + (to.rot - r0) * ((tt - 0.4) / 0.35); }
        else { m.position.lerpVectors(up, to.pos, ease.out((tt - 0.75) / 0.25)); m.rotation.y = to.rot; }
      }, { easing: x => x });
    } else {
      for (const k of gone) { this.scene.remove(this.blocks.get(k)); this.blocks.delete(k); }
      for (const k of added) { const [l, i] = k.split(':').map(Number); this.blocks.set(k, this.mesh(l, i)); }
    }
    this.camTarget.y = Math.max(2.2, s.levels.length * H * 0.5);
    this.camBase.height = Math.max(6, s.levels.length * H + 1.5);
    if (s.fell && !this.fallen) {
      this.fallen = true;
      // each block topples outwards with a random spin
      this.fly = [...this.blocks.values()].map(m => ({ m, v: new THREE.Vector3((Math.random() - 0.5) * 3 + m.position.x, Math.random() * 2, (Math.random() - 0.5) * 3 + m.position.z).multiplyScalar(0.9 + m.position.y * 0.12), w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(6) }));
      flash(this, t('tw.crash'));
      this.engine.renderer.domElement.classList.add('shake'); setTimeout(() => this.engine.renderer.domElement.classList.remove('shake'), 600);
    }
  }
  frame(dt) {
    if (!this.fly) return;
    for (const f of this.fly) {
      if (f.rest) continue;
      f.v.y -= 9.8 * dt; f.m.position.addScaledVector(f.v, dt);
      f.m.rotation.x += f.w.x * dt; f.m.rotation.z += f.w.z * dt;
      if (f.m.position.y < H / 2) { f.m.position.y = H / 2; f.v.multiplyScalar(0.35); f.v.y = Math.abs(f.v.y) * 0.3; f.w.multiplyScalar(0.5); if (f.v.length() < 0.3) { f.rest = true; f.m.rotation.x = Math.round(f.m.rotation.x / (Math.PI / 2)) * Math.PI / 2; f.m.rotation.z = Math.round(f.m.rotation.z / (Math.PI / 2)) * Math.PI / 2; } }
    }
  }
  demo() {
    const levels = Array.from({ length: 18 }, (_, l) => l === 17 ? [1, 1, 0] : l === 6 || l === 11 ? [1, 0, 1] : l === 9 ? [0, 1, 1] : l === 3 ? [1, 0, 1] : [1, 1, 1]);
    this.setState({ levels, fell: false });
    this.camBase = { dist: 9, height: 6.5, angle: 0.6 }; this.camTarget.set(0, 2.4, 0);
  }
}
