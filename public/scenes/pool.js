// Pool: a green cloth table with wooden rails and six pockets, the long side across the TV. Numbered balls (solids
// and stripes, painted on their own little textures) replay the shot frame by frame; potted balls line up beside it.
import { THREE, BaseView, canvasTex, woodTexture, plastic, RoundedBoxGeometry } from './common.js';
import { sidesHud, sideTitle, flash } from './hud.js';
import { TABLE, R, POCKETS, groupOf } from '../games/pool.js';

const S = 4.2, { w: W, h: H } = TABLE;
// table coordinates (x across, z along) to the scene: the length runs left to right
const VIS = 1.25, at = (x, z, y = R * S * VIS) => new THREE.Vector3((z - H / 2) * S, y, (x - W / 2) * S);
export const BALL_COL = ['#ffffff', '#f7c600', '#1d4ed8', '#e11d2a', '#6b21a8', '#f97316', '#15803d', '#7f1d1d', '#111111'];
const colOf = n => BALL_COL[n > 8 ? n - 8 : n];
const groupLabel = (g, ui) => g ? ui.t('pl.' + g) : ui.t('pl.open');

function ballTex(n) {
  return canvasTex(256, 128, (g, w, h) => {
    const stripe = n > 8;
    g.fillStyle = stripe ? '#fbfaf2' : colOf(n); g.fillRect(0, 0, w, h);
    if (stripe) { g.fillStyle = colOf(n); g.fillRect(0, h * 0.27, w, h * 0.46); }
    if (!n) return;
    for (const cx of [w * 0.25, w * 0.75]) {
      g.fillStyle = '#fbfaf2'; g.beginPath(); g.ellipse(cx, h / 2, 22, 20, 0, 0, 7); g.fill();
      g.fillStyle = '#111'; g.font = '800 26px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, cx, h / 2 + 1);
    }
  });
}

export default class PoolView extends BaseView {
  static hud(s, ui) {
    return { chips: sidesHud(s, ui, { a: `① ${groupLabel(s.groups.a, ui)}`, b: `② ${groupLabel(s.groups.b, ui)}` }),
      score: `<div class="ppscore"><div class="ppside"><span>①</span><b>${s.potted.filter(n => s.groups.a && groupOf(n) === s.groups.a).length}/7</b></div><div class="ppside"><span>②</span><b>${s.potted.filter(n => s.groups.b && groupOf(n) === s.groups.b).length}/7</b></div></div>` };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('pl.team', { n: 1 }), b: ui.t('pl.team', { n: 2 }) }); }
  constructor(engine) {
    super(engine, { table: false });
    this.scene.background = new THREE.Color('#1a1020'); this.scene.fog = new THREE.Fog('#1a1020', 25, 60);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -3; this.scene.add(floor);
    const L = H * S, Wd = W * S, wood = new THREE.MeshStandardMaterial({ map: woodTexture('#5a2d12', '#2e1407'), roughness: 0.5 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(L + 1.4, 1.4, Wd + 1.4, 3, 0.25), wood); body.position.y = -0.72; body.castShadow = true; body.receiveShadow = true; this.scene.add(body);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(L, Wd), new THREE.MeshStandardMaterial({ color: '#0f7a4a', roughness: 0.95 }));
    cloth.rotation.x = -Math.PI / 2; cloth.position.y = 0.001; cloth.receiveShadow = true; this.scene.add(cloth);
    const cush = new THREE.MeshStandardMaterial({ color: '#0b5e39', roughness: 0.9 });
    for (const [sx, sz, px, pz] of [[L, 0.18, 0, -Wd / 2 - 0.09], [L, 0.18, 0, Wd / 2 + 0.09], [0.18, Wd, -L / 2 - 0.09, 0], [0.18, Wd, L / 2 + 0.09, 0]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.16, sz), cush); c.position.set(px, 0.08, pz); this.scene.add(c);
    }
    for (const [sx, sz, px, pz] of [[L + 1.4, 0.55, 0, -Wd / 2 - 0.45], [L + 1.4, 0.55, 0, Wd / 2 + 0.45], [0.55, Wd + 1.4, -L / 2 - 0.45, 0], [0.55, Wd + 1.4, L / 2 + 0.45, 0]]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.22, sz), wood); r.position.set(px, 0.11, pz); r.castShadow = true; this.scene.add(r);
    }
    const hole = new THREE.MeshBasicMaterial({ color: '#050505' });
    for (const P of POCKETS) { const m = new THREE.Mesh(new THREE.CylinderGeometry(P.r * S * 1.1, P.r * S * 1.1, 0.26, 24), hole); m.position.copy(at(P.x, P.z, 0.1)); this.scene.add(m); }
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: '#d8f5e4' })); spot.rotation.x = -Math.PI / 2; spot.position.copy(at(W / 2, H * 0.72, 0.003)); this.scene.add(spot);
    const lamp = new THREE.PointLight('#fff1d0', 30, 14, 1.6); lamp.position.set(0, 4.5, 0); this.scene.add(lamp);
    this.geo = new THREE.SphereGeometry(R * S * VIS, 24, 16);
    this.meshes = []; this.shotId = 0; this.anim = null;
    this.camBase = { dist: 7.2, height: 8.5, angle: 0 };
  }
  ball(n) {
    if (!this.meshes[n]) {
      const m = new THREE.Mesh(this.geo, new THREE.MeshPhysicalMaterial({ map: ballTex(n), roughness: 0.12, clearcoat: 1 }));
      m.castShadow = true; m.rotation.set(Math.random() * 6, Math.random() * 6, 0); this.scene.add(m); this.meshes[n] = m;
    }
    return this.meshes[n];
  }
  place(s) {
    let k = 0;
    for (const b of s.balls) {
      const m = this.ball(b.n);
      if (!b.in) { m.visible = true; m.position.copy(at(b.x, b.z)); continue; }
      // potted: a row on the near rail
      if (b.n === 0) { m.visible = false; continue; }
      m.visible = true; m.position.set(-H * S / 2 + 0.4 + (s.potted.indexOf(b.n) >= 0 ? s.potted.indexOf(b.n) : k++) * 0.42, 0.34, W * S / 2 + 0.45);
    }
  }
  setState(s) {
    this.last = s;
    if (s.anim && s.anim.id !== this.shotId) {
      const fresh = this.shotId !== 0; this.shotId = s.anim.id;
      if (fresh && this.isGame) {
        this.anim = { frames: s.anim.frames, t: 0, order: s.balls.map(b => b.n) };
        if (s.msg?.k === 'pl.win8') setTimeout(() => flash(this, '🎱 ¡8!', 'gold'), s.anim.ms * 0.9);
        else if (s.msg?.k === 'pl.foul' || s.msg?.k === 'pl.scratch') setTimeout(() => flash(this, '⚠️ FALTA'), s.anim.ms * 0.9);
        return;
      }
    }
    if (!this.anim) this.place(s);
  }
  frame(dt) {
    const a = this.anim; if (!a) return;
    a.t += dt * 30;
    const i = Math.min(a.frames.length - 1, Math.floor(a.t));
    a.frames[i].forEach((p, k) => {
      const m = this.meshes[a.order[k]]; if (!m) return;
      if (!p) { if (m.visible && m.position.y > -0.3) m.position.y -= dt * 3; else m.visible = false; return; }
      const v = at(p[0], p[1]), dx = v.x - m.position.x, dz = v.z - m.position.z, d = Math.hypot(dx, dz);
      if (d > 1e-4) m.rotateOnWorldAxis(new THREE.Vector3(dz / d, 0, -dx / d), d / (R * S * VIS));
      m.position.copy(v); m.visible = true;
    });
    if (i >= a.frames.length - 1) { this.anim = null; if (this.last) this.place(this.last); }
  }
  demo() {
    const balls = [{ n: 0, x: 0.6, z: 0.7 }];
    const spots = [[0.64, 1.86], [0.61, 1.91], [0.67, 1.91], [0.58, 1.96], [0.64, 1.96], [0.70, 1.96], [0.3, 1.3], [0.9, 1.5], [0.4, 2.3], [0.95, 2.2], [0.2, 0.9], [1.0, 0.6], [0.55, 1.55], [0.75, 2.35], [0.35, 1.75]];
    spots.forEach(([x, z], k) => balls.push({ n: k + 1, x, z }));
    this.setState({ balls, potted: [], groups: { a: null, b: null } });
    this.camBase = { dist: 6.3, height: 6.5, angle: 0.25 };
  }
}
