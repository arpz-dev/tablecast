// Hoops: a backboard and rim over a wooden court; the camera stands behind the shooter's spot and the ball
// flies in an arc: through the net, off the rim, or wide.
import { THREE, BaseView, animate, canvasTex, plastic, ease, wait } from './common.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

const RIM = new THREE.Vector3(0, 3.05, 0.45), BALL = 0.12;
const spotPos = sp => new THREE.Vector3(Math.sin(sp.a) * sp.d, 0, RIM.z + Math.cos(sp.a) * sp.d);

export default class HoopsView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')} · ${p.made}/${p.shots}${p.streak >= 2 ? ' 🔥' : ''}`), score: `<h4>${ui.t('hp.shots', { n: s.shots })}</h4>` }; }

  constructor(engine) {
    super(engine, { table: false });
    this.scene.fog = new THREE.Fog('#0a0a0a', 18, 45);
    const court = canvasTex(1024, 1024, (g, w) => {
      for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(32, 55%, ${48 + Math.random() * 8}%)`; g.fillRect(x, 0, 32, w); }
      g.strokeStyle = '#fff'; g.lineWidth = 8;
      g.beginPath(); g.arc(w / 2, 120, 6.75 * 64, 0, Math.PI); g.stroke();
      g.strokeRect(w / 2 - 2.45 * 64, 0, 4.9 * 64, 5.8 * 64);
      g.beginPath(); g.arc(w / 2, 5.8 * 64, 1.8 * 64, 0, Math.PI); g.stroke();
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: court, roughness: 0.4 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 8 - 1.4); floor.receiveShadow = true; this.scene.add(floor);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.9, 12), plastic('#333')); pole.position.set(0, 1.95, -1.1); this.scene.add(pole);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 0.05), new THREE.MeshStandardMaterial({ color: '#f4f6ff', roughness: 0.3 }));
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.76, 1.01)), new THREE.LineBasicMaterial({ color: '#ff3b4e' })); frame.position.set(0, 3.4, 0.03); this.scene.add(frame);
    board.position.set(0, 3.4, 0); this.scene.add(board);
    const sq = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.59, 0.45)), new THREE.LineBasicMaterial({ color: '#ff3b4e' })); sq.position.set(0, 3.27, 0.03); this.scene.add(sq);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.1), plastic('#333')); arm.position.set(0, 3.4, -0.55); this.scene.add(arm);
    this.rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.018, 8, 40), new THREE.MeshStandardMaterial({ color: '#ff5a1f', metalness: 0.5, roughness: 0.3 }));
    this.rim.rotation.x = Math.PI / 2; this.rim.position.copy(RIM); this.scene.add(this.rim);
    this.net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.15, 0.42, 16, 4, true), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.8 }));
    this.net.position.copy(RIM).add(new THREE.Vector3(0, -0.21, 0)); this.scene.add(this.net);
    const ballTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8661f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1206'; g.lineWidth = 4; for (const x of [w / 4, w / 2, w * 3 / 4]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.6 }));
    this.ball.castShadow = true; this.scene.add(this.ball);
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 32), new THREE.MeshBasicMaterial({ color: '#ffcc00', side: THREE.DoubleSide }));
    this.marker.rotation.x = -Math.PI / 2; this.marker.position.y = 0.01; this.scene.add(this.marker);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#0a0a0a'); r.addColorStop(0.7, '#2a1650'); r.addColorStop(1, '#4b2a7a'); g.fillStyle = r; g.fillRect(0, 0, w, h); for (let k = 0; k < 400; k++) { g.fillStyle = `hsla(${Math.random() * 360}, 70%, 70%, ${Math.random() * 0.5})`; g.fillRect(Math.random() * w, h * 0.55 + Math.random() * h * 0.4, 3, 3); } }) }));
    wall.position.set(0, 6, -5); this.scene.add(wall);
    this.key.position.set(4, 12, 8);
    this.cam = new THREE.Vector3(0, 3, 8); this.camWant = this.cam.clone();
    this.shotId = -1; this.queue = Promise.resolve();
  }
  updateCamera() {
    this.cam.lerp(this.camWant, 0.05);
    this.camera.position.copy(this.cam);
    this.camera.lookAt(0, 2.2, RIM.z);
  }
  aimAt(sp, color) {
    const p = spotPos(sp), back = p.clone().sub(RIM).setY(0).normalize();
    this.camWant.copy(p).addScaledVector(back, 4.2).setY(3.1);
    this.marker.position.set(p.x, 0.01, p.z); if (color) this.marker.material.color.set(color);
    return p;
  }
  holdBall(p) { this.ball.position.set(p.x, 1.9, p.z); }
  setState(s) {
    const cur = s.players[s.turn];
    if (s.last && s.last.id !== this.shotId && this.isGame && this.shotId !== -1) {
      const last = s.last; this.shotId = last.id;
      this.queue = this.queue.then(() => this.shoot(last, s.players.find(p => p.id === last.pid))).then(() => { if (!s.over) this.holdBall(this.aimAt(s.spot, cur.color)); });
      return;
    }
    if (s.last) this.shotId = s.last.id; else this.shotId = 0;
    const place = () => { this.holdBall(this.aimAt(s.spot, cur.color)); this.cam.copy(this.camWant); };
    if (!this.isGame) place(); else this.queue = this.queue.then(place);
  }
  async shoot(last, who) {
    const from = spotPos(last.spot).setY(1.9), toward = RIM.clone().sub(from).setY(0).normalize(), side = new THREE.Vector3(toward.z, 0, -toward.x);
    let end = RIM.clone(), after = null;
    const off = (l, s) => end.addScaledVector(toward, l).addScaledVector(side, s);
    if (last.result === 'swish') after = RIM.clone().setY(0.2);
    else if (last.result === 'in') { off(0.1 * Math.sign(last.long || 1), 0.06 * Math.sign(last.side || 1)); after = RIM.clone().setY(0.2); }
    else if (last.result === 'rim') { off(0.2 * Math.sign(last.long || 1), 0.18 * Math.sign(last.side || 1)); after = end.clone().addScaledVector(toward, 0.8 * Math.sign(last.long || -1)).addScaledVector(side, 1.2 * Math.sign(last.side || 1)).setY(BALL); }
    else { off(Math.max(-1.5, Math.min(1.2, last.long * 0.25)), last.side * 0.25); end.y = BALL; }
    const peak = Math.max(from.y, end.y) + 1.1 + last.spot.d * 0.18, a = from.clone(), b = end.clone();
    await animate(900 + last.spot.d * 50, (e, tt) => {
      this.ball.position.lerpVectors(a, b, tt);
      const lin = a.y + (b.y - a.y) * tt; this.ball.position.y = lin + (peak - Math.max(a.y, b.y)) * 4 * tt * (1 - tt);
      this.ball.rotation.x -= 0.2;
    }, { easing: x => x });
    if (after) {
      const c = this.ball.position.clone();
      if (last.result !== 'rim') this.net.scale.set(0.9, 1.25, 0.9);
      await animate(last.result === 'rim' ? 600 : 450, (e, tt) => { this.ball.position.lerpVectors(c, after, tt); if (last.result === 'rim') this.ball.position.y += Math.sin(tt * Math.PI) * 0.6; }, { easing: ease.in });
      this.net.scale.set(1, 1, 1);
    }
    flash(this, last.result === 'swish' ? t('hp.swishF') : last.result === 'in' ? `+${last.pts}` : last.result === 'rim' ? t('hp.rimF') : t('hp.missF'), last.result === 'swish' || last.result === 'in' ? '' : 'small');
    await wait(500);
  }
  demo() {
    this.setState({ players: [{ id: 'a', name: 'Ana', color: '#ff3b4e' }], turn: 0, spot: { d: 5.2, a: -0.5 }, last: null });
    this.ball.position.set(0.05, 3.2, RIM.z + 0.05);
  }
}
