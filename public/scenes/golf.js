// Mini Golf: a green with timber borders and obstacles, the cup with its flag and every player's ball.
// A putt replays the path the rules side simulated.
import { THREE, BaseView, plastic, canvasTex, RoundedBoxGeometry } from './common.js';
import { turnHud, flash } from './hud.js';
import { HOLES, allWalls, BALL, CUP } from '../games/golf.js';
import { t } from '../i18n.js';

const VB = 1.7; // balls drawn bigger than life so they read on the TV
const w2 = (h, x, z) => new THREE.Vector3(x, 0, h.l / 2 - z); // course → world (tee near the camera)

export default class GolfView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.total}${p.done ? ' ⛳' : p.strokes ? ` · ${p.strokes}` : ''}`), score: `<div class="ppscore"><div class="ppside"><span>${ui.t('gf.holeN')}</span><b>${s.hole + 1}/${s.holes}</b></div><div class="ppside"><span>${ui.t('gf.par')}</span><b>${s.par}</b></div></div>` }; }
  static overTitle(s, ui) { return s.players.length === 1 ? ui.t('gf.solo', { n: s.players[0].total }) : null; }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#9fd4ff'); this.scene.fog = new THREE.Fog('#9fd4ff', 30, 70);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#24561f', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; this.scene.add(ground);
    this.course = new THREE.Group(); this.scene.add(this.course);
    this.balls = new Map(); this.holeNo = -1; this.shotId = 0; this.play = null;
    this.camBase = { dist: 9, height: 8, angle: 0 };
  }
  build(hi) {
    this.course.clear();
    const h = HOLES[hi];
    const turf = canvasTex(512, 512, (g, w) => { g.fillStyle = '#25913f'; g.fillRect(0, 0, w, w); for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(0, k * w / 16, w, w / 16); } });
    const green = new THREE.Mesh(new THREE.PlaneGeometry(h.w, h.l), new THREE.MeshStandardMaterial({ map: turf, roughness: 0.9 }));
    green.rotation.x = -Math.PI / 2; green.receiveShadow = true; this.course.add(green);
    const wood = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.6 }), rock = new THREE.MeshStandardMaterial({ color: '#e9e2d0', roughness: 0.5 });
    allWalls(h).forEach(([x1, z1, x2, z2], k) => {
      const a = w2(h, x1, z1), b = w2(h, x2, z2), len = a.distanceTo(b) + 0.12;
      const m = new THREE.Mesh(new RoundedBoxGeometry(len, 0.22, 0.12, 2, 0.03), k < 4 ? wood : rock);
      m.position.copy(a).add(b).multiplyScalar(0.5).setY(0.11); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = m.receiveShadow = true; this.course.add(m);
    });
    const cup = w2(h, ...h.cup);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(CUP, 32), new THREE.MeshBasicMaterial({ color: '#111' })); hole.rotation.x = -Math.PI / 2; hole.position.copy(cup).setY(0.004); this.course.add(hole);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8), plastic('#eee')); pole.position.copy(cup).setY(0.7); this.course.add(pole);
    this.flag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshStandardMaterial({ color: '#ff3b4e', side: THREE.DoubleSide })); this.flag.position.copy(cup).add(new THREE.Vector3(0.2, 1.26, 0)); this.course.add(this.flag);
    const tee = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshStandardMaterial({ color: '#1d7a3a' })); tee.rotation.x = -Math.PI / 2; tee.position.copy(w2(h, ...h.tee)).setY(0.003); this.course.add(tee);
    const size = Math.max(h.w * 1.3, h.l);
    this.camBase = { dist: size * 0.95, height: size * 0.95, angle: 0 }; this.camTarget.set(0, 0, 0.3);
  }
  ball(p) {
    if (!this.balls.has(p.id)) { const m = new THREE.Mesh(new THREE.SphereGeometry(BALL * VB, 20, 14), plastic(p.color)); m.castShadow = true; this.scene.add(m); this.balls.set(p.id, m); }
    return this.balls.get(p.id);
  }
  setState(s) {
    if (s.hole !== this.holeNo) { this.holeNo = s.hole; this.build(s.hole); this.play = null; }
    const h = HOLES[s.hole];
    if (s.shot && s.shot.id !== this.shotId) {
      const fresh = this.shotId !== 0; this.shotId = s.shot.id;
      if (fresh && this.isGame) { this.play = { pid: s.shot.pid, path: s.shot.path, t: 0, holed: s.shot.holed }; }
    }
    s.players.forEach((p, k) => {
      const m = this.ball(p);
      m.visible = !p.done || (this.play?.pid === p.id);
      if (this.play?.pid === p.id) return;
      // balls still on the tee sit side by side so they don't hide each other
      const onTee = p.strokes === 0, off = onTee ? (k - (s.players.length - 1) / 2) * 0.16 : 0;
      m.position.copy(w2(h, p.x + off, p.z)).setY(BALL * VB);
    });
  }
  frame(dt, tm) {
    if (this.flag) this.flag.rotation.y = Math.sin(tm * 2) * 0.25;
    const pl = this.play; if (!pl) return;
    const h = HOLES[this.holeNo], m = this.balls.get(pl.pid); if (!m) return;
    pl.t += dt * 30;
    const i = Math.min(pl.path.length - 1, Math.floor(pl.t)), f = pl.t - Math.floor(pl.t), a = pl.path[i], b = pl.path[Math.min(pl.path.length - 1, i + 1)];
    m.visible = true; m.position.copy(w2(h, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)).setY(BALL * VB);
    if (i >= pl.path.length - 1) {
      if (pl.holed) { m.position.y = -0.1; flash(this, t('gf.inFlash')); m.visible = false; }
      this.play = null;
    }
  }
  demo() {
    this.setState({ hole: 2, players: [{ id: 'a', color: '#ff3b4e', x: 1.2, z: 4.4, strokes: 1 }, { id: 'b', color: '#2f7bff', x: -1.1, z: 0.6, strokes: 0 }, { id: 'c', color: '#ffcc00', x: 0.6, z: 5.6, strokes: 2 }], shot: null });
    this.camBase = { dist: 6.5, height: 6, angle: 0.35 };
  }
}
