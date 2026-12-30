// Bocce: a long gravel court with timber boards, seen from behind the throwing line. The metal balls (red and
// blue teams) and the small jack replay the paths the rules side simulated.
import { THREE, BaseView, canvasTex } from './common.js';
import { sidesHud, sideTitle } from './hud.js';
import { COURT, R, JACK } from '../games/bocce.js';

const VIS = 2.4; // balls drawn a bit bigger than life so they read on the TV
const w = (x, z) => new THREE.Vector3(x, 0, -z);
const metal = c => new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.28 });
const MATS = { a: metal('#d04a4a'), b: metal('#4a72d0'), jack: new THREE.MeshStandardMaterial({ color: '#ffd400', roughness: 0.4 }) };

export default class BocceView extends BaseView {
  static hud(s, ui) { return { chips: sidesHud(s, ui, { a: `🔴 ${ui.t('bc.red')} · ${s.left.a}●`, b: `🔵 ${ui.t('bc.blue')} · ${s.left.b}●` }), score: `<div class="ppscore"><div class="ppside"><span>🔴</span><b>${s.points.a}</b></div><div class="ppside"><span>🔵</span><b>${s.points.b}</b></div></div>` }; }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('bc.red'), b: ui.t('bc.blue') }); }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#ffd9a8'); this.scene.fog = new THREE.Fog('#ffd9a8', 25, 60);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#355f26', roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.03; this.scene.add(grass);
    const gravel = canvasTex(256, 1024, (g, ww, h) => { g.fillStyle = '#cdb38a'; g.fillRect(0, 0, ww, h); for (let k = 0; k < 9000; k++) { g.fillStyle = `hsl(35, 30%, ${55 + Math.random() * 25}%)`; g.fillRect(Math.random() * ww, Math.random() * h, 2, 2); } });
    const court = new THREE.Mesh(new THREE.PlaneGeometry(COURT.w, COURT.l), new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 }));
    court.rotation.x = -Math.PI / 2; court.position.z = -COURT.l / 2; court.receiveShadow = true; this.scene.add(court);
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.7 });
    for (const [bw, bd, x, z] of [[0.15, COURT.l, COURT.w / 2 + 0.07, -COURT.l / 2], [0.15, COURT.l, -COURT.w / 2 - 0.07, -COURT.l / 2], [COURT.w + 0.3, 0.15, 0, -COURT.l - 0.07]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.25, bd), wood); m.position.set(x, 0.12, z); m.castShadow = true; this.scene.add(m); }
    const line = new THREE.Mesh(new THREE.PlaneGeometry(COURT.w, 0.04), new THREE.MeshBasicMaterial({ color: '#fff' })); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.005, -0.6); this.scene.add(line);
    this.balls = []; this.throwId = 0; this.anim = null;
  }
  updateCamera(tm) { this.camera.position.set(Math.sin(tm * 0.15) * 0.3, 3.6, 2.8); this.camera.lookAt(0, 0, -7.5); }
  mesh(k, o) {
    let m = this.balls[k];
    const kind = o.jack ? 'jack' : o.side;
    if (!m || m.userData.kind !== kind) {
      if (m) this.scene.remove(m);
      m = new THREE.Mesh(new THREE.SphereGeometry((o.jack ? JACK * 2.4 : R) * VIS, 24, 16), MATS[kind]); m.castShadow = true; m.userData.kind = kind; this.scene.add(m); this.balls[k] = m;
    }
    return m;
  }
  setState(s) {
    if (s.anim && s.anim.id !== this.throwId) { const fresh = this.throwId !== 0; this.throwId = s.anim.id; if (fresh && this.isGame) this.anim = { frames: s.anim.frames, t: 0 }; }
    s.balls.forEach((o, k) => { const m = this.mesh(k, o); m.visible = true; if (!this.anim) m.position.copy(w(o.x, o.z)).setY(m.geometry.parameters.radius); });
    for (let k = s.balls.length; k < this.balls.length; k++) if (this.balls[k]) this.balls[k].visible = false;
    this.last = s.balls;
  }
  frame(dt) {
    const a = this.anim; if (!a) return;
    a.t += dt * 30;
    const i = Math.min(a.frames.length - 1, Math.floor(a.t)), fr = a.frames[i];
    fr.forEach(([x, z], k) => { const m = this.balls[k]; if (!m) return; const p = w(x, z); m.position.set(p.x, m.geometry.parameters.radius, p.z); m.rotation.x -= dt * 4; });
    if (i >= a.frames.length - 1) this.anim = null;
  }
  demo() {
    this.setState({ balls: [{ jack: true, x: 0.1, z: 8 }, { side: 'a', x: -0.2, z: 7.7 }, { side: 'b', x: 0.35, z: 8.3 }, { side: 'a', x: 0.6, z: 9.4 }, { side: 'b', x: -0.5, z: 6.6 }], anim: null });
  }
}
