// Archery: seen from behind the shooting line, a straw target down a grassy range, with a windsock that shows
// the breeze. Arrows fly in an arc and stick where they hit; each archer's arrows stay until their end is over.
import { THREE, BaseView, animate, canvasTex, labelSprite, plastic } from './common.js';
import { turnHud, flash } from './hud.js';
import { FACE } from '../games/archery.js';

const SC = 2.2, Z = -9, Y = 1.5; // the face is drawn twice its size so it reads on the TV
const RINGS = ['#f5f5f5', '#f5f5f5', '#1d1d1f', '#1d1d1f', '#2f7bff', '#2f7bff', '#e0262f', '#e0262f', '#ffd400', '#ffd400'];

export default class ArcheryView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} · ${p.arrows.length}/${s.arrows}`), score: `<div class="ppscore"><div class="ppside"><span>💨</span><b>${s.wind.x > 0 ? '→' : s.wind.x < 0 ? '←' : '·'} ${Math.abs(s.wind.x)}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#a9d8ff'); this.scene.fog = new THREE.Fog('#a9d8ff', 25, 60);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#2f6b27', roughness: 1 }));
    grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; this.scene.add(grass);
    const face = canvasTex(512, 512, (g, w) => { for (let k = 0; k < 10; k++) { g.fillStyle = RINGS[k]; g.beginPath(); g.arc(w / 2, w / 2, w / 2 * (1 - k / 10), 0, Math.PI * 2); g.fill(); g.strokeStyle = k === 2 || k === 3 ? '#777' : '#222'; g.lineWidth = 1.5; g.stroke(); } g.fillStyle = '#222'; g.fillRect(w / 2 - 3, w / 2 - 0.5, 6, 1); g.fillRect(w / 2 - 0.5, w / 2 - 3, 1, 6); });
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(FACE * SC * 1.12, FACE * SC * 1.12, 0.45, 48), new THREE.MeshStandardMaterial({ color: '#d8b46a', roughness: 1 }));
    boss.rotation.x = Math.PI / 2; boss.position.set(0, Y, Z - 0.25); boss.castShadow = true; this.scene.add(boss);
    const target = new THREE.Mesh(new THREE.CircleGeometry(FACE * SC, 64), new THREE.MeshStandardMaterial({ map: face, roughness: 0.9 })); target.position.set(0, Y, Z + 0.01); this.scene.add(target);
    for (const x of [-0.9, 0.9]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3, 0.1), plastic('#6b4a2a')); leg.position.set(x, 1.2, Z - 0.6); leg.rotation.x = 0.2; this.scene.add(leg); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8), plastic('#ddd')); pole.position.set(3.4, 1.6, Z + 1.5); this.scene.add(pole);
    this.sock = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ff6a00', side: THREE.DoubleSide })); this.sock.position.set(3.4, 3.1, Z + 1.5); this.scene.add(this.sock);
    this.arrowGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8); this.arrowGeo.rotateX(Math.PI / 2); this.arrowGeo.translate(0, 0, 0.45);
    this.arrows = []; this.shotId = 0; this.shooter = null; this.windLbl = null;
  }
  updateCamera(tm) { this.camera.position.set(Math.sin(tm * 0.2) * 0.15, 1.75, 3.2); this.camera.lookAt(0, Y - 0.1, Z); }
  arrow(color, x, y) {
    const g = new THREE.Group(), shaft = new THREE.Mesh(this.arrowGeo, plastic('#333')), fl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.26), plastic(color));
    fl.position.z = 0.78; const fl2 = fl.clone(); fl2.rotation.z = Math.PI / 2; g.add(shaft, fl, fl2); g.position.set(x * SC, Y + y * SC, Z + 0.02); this.scene.add(g); this.arrows.push(g); return g;
  }
  setState(s) {
    const cur = s.shot ? s.players.find(p => p.id === s.shot.pid) : s.players.find(p => p.id === s.turnId);
    if (cur && cur.id !== this.shooter && (!s.shot || s.shot.pid !== this.shooter)) {
      this.shooter = cur.id; this.arrows.forEach(a => this.scene.remove(a)); this.arrows = [];
      cur.arrows.slice(-((cur.arrows.length - 1) % 3 + 1)).forEach(a => this.arrow(cur.color, a.x, a.y));
      if (s.shot?.id) this.shotId = s.shot.id;
    }
    if (s.shot && s.shot.id !== this.shotId) {
      this.shotId = s.shot.id;
      const p = s.players.find(x => x.id === s.shot.pid), g = this.arrow(p.color, s.shot.x, s.shot.y), to = g.position.clone(), from = new THREE.Vector3(0.3, 1.6, 2.6);
      if (this.isGame) {
        animate(650, (e, tt) => { g.position.lerpVectors(from, to, e); g.position.y += Math.sin(tt * Math.PI) * 0.9; }, { easing: x => x }).then(() => flash(this, s.shot.pts ? String(s.shot.pts) : '✕', 'small'));
      }
    }
    // the windsock points downwind and stands out more in a strong breeze
    const w = s.wind || { x: 0 };
    this.sock.rotation.set(0, 0, -Math.PI / 2 * Math.sign(w.x || 0.01) * Math.min(1, 0.3 + Math.abs(w.x) / 3));
    if (this.windN !== w.x) { this.windN = w.x; if (this.windLbl) this.scene.remove(this.windLbl); this.windLbl = labelSprite(`💨 ${w.x > 0 ? '→' : w.x < 0 ? '←' : ''} ${Math.abs(w.x)} m/s`, { size: 0.5 }); this.windLbl.position.set(3.4, 3.75, Z + 1.5); this.scene.add(this.windLbl); }
  }
  demo() { this.setState({ players: [{ id: 'a', color: '#ff3b4e', arrows: [{ x: 0.05, y: -0.03 }, { x: -0.12, y: 0.09 }] }], turnId: 'a', wind: { x: 1.4, y: 0 }, shot: null }); }
}
