// Penalty shoot-out: a floodlit goal, a keeper who dives and a ball that flies where the shooter aimed.
// The camera stands just behind the penalty spot.
import { THREE, BaseView, plastic, animate, ease, canvasTex, wait } from './common.js';
import { GOAL } from '../games/penalty.js';
import { sidesHud, sideTitle } from './hud.js';
import { t } from '../i18n.js';

const SPOT = new THREE.Vector3(0, 0.11, GOAL.dist);
const DIVE = { l: -1, c: 0, r: 1 };

function person(color, shorts = '#1c1c2e') {
  const g = new THREE.Group();
  const shirt = plastic(color, { roughness: 0.6, clearcoat: 0 }), skin = plastic('#e0b48a', { roughness: 0.7, clearcoat: 0 }), dark = plastic(shorts, { roughness: 0.7, clearcoat: 0 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 4, 12), shirt); body.position.y = 1.25; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.83; g.add(head);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.6, 3, 8), dark); leg.position.set(s * 0.13, 0.45, 0); g.add(leg);
    const arm = new THREE.Group(); arm.position.set(s * 0.33, 1.48, 0);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 3, 8), shirt); a.position.y = -0.3; arm.add(a); g.add(arm);
    g.userData[s < 0 ? 'armL' : 'armR'] = arm;
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export default class PenaltyView extends BaseView {
  static hud(s, ui) {
    const row = side => [...s.kicks[side].map(g => g ? '⚽' : '❌'), ...Array(Math.max(0, 5 - s.kicks[side].length)).fill('○')].join(' ');
    const names = { a: `🔵 ${ui.t('pk.blue')}`, b: `🔴 ${ui.t('pk.red')}` };
    return {
      chips: sidesHud(s, ui, names, p => p.id === s.shooterId ? `⚽ ${ui.t('pk.shooter')}` : p.id === s.keeperId ? `🧤 ${ui.t('pk.keeper')}` : ''),
      score: `<div class="ppscore"><div class="ppside"><span>🔵 ${row('a')}</span><b>${s.kicks.a.filter(Boolean).length}</b></div><div class="ppside"><span>🔴 ${row('b')}</span><b>${s.kicks.b.filter(Boolean).length}</b></div></div>`,
    };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('pk.blue'), b: ui.t('pk.red') }); }

  constructor(engine) {
    super(engine, { table: false });
    this.noOrbit = true;
    this.scene.background = new THREE.Color('#0a1022');
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(512, 512, (g, w, h) => {
      for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? '#24722f' : '#1f6429'; g.fillRect(0, k * h / 10, w, h / 10); }
    }) }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.z = 10; pitch.receiveShadow = true; this.scene.add(pitch);
    const white = new THREE.MeshStandardMaterial({ color: '#f6f6f6', roughness: 0.4 });
    const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), white); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, z); this.scene.add(m); };
    line(40.3, 0.12, 0, 0); line(18.3, 0.12, 0, 5.5); line(0.12, 5.5, -9.15, 2.75); line(0.12, 5.5, 9.15, 2.75);
    line(40.3, 0.12, 0, 16.5); line(0.12, 16.5, -20.15, 8.25); line(0.12, 16.5, 20.15, 8.25);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), white); spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.012, GOAL.dist); this.scene.add(spot);
    // the goal: posts, bar and a see-through net
    const post = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 });
    const w = GOAL.w, h = GOAL.h;
    for (const x of [-w / 2, w / 2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 12), post); p.position.set(x, h / 2, 0); p.castShadow = true; this.scene.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, w, 12), post); bar.rotation.z = Math.PI / 2; bar.position.set(0, h, 0); this.scene.add(bar);
    const netTex = canvasTex(256, 256, (g, W, H) => { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let k = 0; k <= W; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, H); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(W, k); g.stroke(); } }, { repeat: [6, 2] });
    const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), netMat); back.position.set(0, h / 2, -1.8); this.scene.add(back);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.8), netMat); roof.rotation.x = Math.PI / 2; roof.position.set(0, h, -0.9); this.scene.add(roof);
    for (const x of [-w / 2, w / 2]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(1.8, h), netMat); side.rotation.y = Math.PI / 2; side.position.set(x, h / 2, -0.9); this.scene.add(side); }
    this.net = back;
    // floodlight
    const flood = new THREE.SpotLight('#ffffff', 90, 60, 0.6, 0.5); flood.position.set(6, 16, 18); flood.target.position.set(0, 0, 4); this.scene.add(flood, flood.target);
    this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 2), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.4, map: canvasTex(64, 64, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 7, 0, 7); g.fill(); } }) }));
    this.ball.castShadow = true; this.scene.add(this.ball);
    this.keeper = person('#ffcc00'); this.scene.add(this.keeper);
    this.shooter = person('#2f7bff'); this.scene.add(this.shooter);
    this.kickId = -1; this.queue = Promise.resolve();
    this.reset('a');
  }

  colors(side) { return side === 'a' ? ['#2f7bff', '#ff3b4e'] : ['#ff3b4e', '#2f7bff']; }
  reset(side) {
    const [sc, kc] = this.colors(side);
    this.shooter.traverse(o => { if (o.isMesh && o.material.color && o.geometry.type === 'CapsuleGeometry' && o.position.y > 0.9) o.material = plastic(sc, { roughness: 0.6, clearcoat: 0 }); });
    this.keeper.traverse(o => { if (o.isMesh && o.geometry.type === 'CapsuleGeometry' && o.position.y > 0.9) o.material = plastic(kc === '#ff3b4e' ? '#ff9a3d' : '#22c55e', { roughness: 0.6, clearcoat: 0 }); });
    this.ball.position.copy(SPOT);
    this.shooter.position.set(-1.3, 0, GOAL.dist + 1.8); this.shooter.rotation.set(0, 0.5, 0);
    this.keeper.position.set(0, 0, 0.3); this.keeper.rotation.set(0, 0, 0);
    this.keeper.userData.armL.rotation.z = -0.5; this.keeper.userData.armR.rotation.z = 0.5;
  }

  setState(s) { this.queue = this.queue.then(() => this.apply(s)).catch(e => console.error(e)); return this.queue; }
  async apply(s) {
    if (s.kickId !== this.kickId && s.last && this.kickId !== -1 && this.isGame) {
      this.kickId = s.kickId;
      await this.kick(s.last);
      this.flash(s.last.result);
      await wait(1600);
    }
    this.kickId = s.kickId;
    if (s.phase === 'aim') this.reset(s.shooting);
    this.ready = s.ready;
  }

  async kick(k) {
    const shooter = this.shooter, keeper = this.keeper;
    // run-up
    const from = shooter.position.clone(), to = new THREE.Vector3(-0.35, 0, GOAL.dist + 0.35);
    await animate(450, e => { shooter.position.lerpVectors(from, to, e); shooter.position.y = Math.abs(Math.sin(e * Math.PI * 3)) * 0.08; });
    const target = new THREE.Vector3(k.x * GOAL.w / 2, Math.max(0.11, k.y * GOAL.h), 0);
    const saved = k.result === 'saved', d = DIVE[k.dive];
    // where the ball ends: in the net, in the keeper's hands or past the post
    const end = saved ? new THREE.Vector3(target.x * 0.85, target.y, 0.6) : k.result === 'goal' ? new THREE.Vector3(target.x * 0.95, target.y * 0.9, -1.6) : new THREE.Vector3(target.x * 1.25, target.y * 1.15, -3);
    const ball = this.ball, b0 = ball.position.clone();
    const dur = 620;
    const fly = animate(dur, (e, t) => {
      ball.position.lerpVectors(b0, end, e);
      ball.position.y = THREE.MathUtils.lerp(b0.y, end.y, e) + Math.sin(t * Math.PI) * 0.6 * (1 - k.y);
      ball.rotation.x -= 0.4;
    }, { easing: t => t });
    const kx = d * 2.3, ky = d ? 0.5 : 0;
    const dive = animate(dur * 0.9, (e, t) => {
      keeper.position.x = kx * e; keeper.position.y = Math.sin(t * Math.PI) * 0.6 * Math.abs(d) + ky * e * (d ? 0 : 1);
      keeper.rotation.z = -d * e * 1.25;
      keeper.userData.armL.rotation.z = -0.5 - e * 2.4; keeper.userData.armR.rotation.z = 0.5 + e * 2.4;
    }, { delay: 80, easing: ease.out });
    await Promise.all([fly, dive]);
    if (k.result === 'goal') animate(400, (e, t) => { this.net.position.z = -1.8 - Math.sin(t * Math.PI) * 0.35; });
    if (saved) { const p = ball.position.clone(); await animate(500, e => { ball.position.set(p.x + d * 0.5 * e, Math.max(0.11, p.y - e * p.y), p.z + e * 4); }); }
  }
  flash(result) {
    if (!this.isGame) return;
    const o = this.getOverlay(); const el = document.createElement('div');
    el.className = 'bigflash'; el.textContent = t('pk.flash.' + result);
    o.appendChild(el); setTimeout(() => el.remove(), 1800);
  }

  updateCamera(t) {
    this.camera.position.set(Math.sin(t * 0.2) * 0.25, 3.6, GOAL.dist + 8);
    this.camera.lookAt(0, 0.8, 0);
  }
  frame(dt, t) {
    // the keeper bounces on his toes while waiting
    if (this.ready && !this.ready.dive) this.keeper.position.y = Math.abs(Math.sin(t * 4)) * 0.06;
  }
  demo() { this.reset('a'); this.keeper.position.x = 0.4; }
}
