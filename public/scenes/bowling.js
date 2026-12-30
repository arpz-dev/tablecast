// Bowling alley: up to 4 lanes side by side, each with its own camera in split screen.
// Throws are replayed from the same simulation the rules used, so what you see is what scored.
import { THREE, BaseView, Engine, canvasTex, latheFromPoints, animate, plastic } from './common.js';
import { av } from '../avatars.js';
import { LANE, PINS, simulate } from '../games/bowling.js';
import { turnHud } from './hud.js';

const SPACING = 3.4;
const APPROACH = 4.5;
const PIN_H = 0.38;
let pinGeo, ringGeo;

function laneTexture() {
  return canvasTex(256, 2048, (g, w, h) => {
    // maple boards
    for (let i = 0; i < 39; i++) {
      const x = i * w / 39;
      g.fillStyle = `hsl(${32 + (i % 3) * 3}, ${48 + (i % 5) * 3}%, ${66 + ((i * 7) % 9)}%)`;
      g.fillRect(x, 0, w / 39 + 1, h);
      g.fillStyle = 'rgba(80,40,10,.25)'; g.fillRect(x, 0, 1, h);
    }
    // target arrows and dots
    g.fillStyle = '#3a2a6a';
    const arrowY = h * 0.68;
    for (let k = -3; k <= 3; k++) {
      const x = w / 2 + k * w / 8, y = arrowY + Math.abs(k) * 26;
      g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x - 8, y + 10); g.lineTo(x + 8, y + 10); g.fill();
    }
    for (let k = -4; k <= 4; k++) { g.beginPath(); g.arc(w / 2 + k * w / 10, h * 0.9, 4, 0, Math.PI * 2); g.fill(); }
    // foul line
    g.fillStyle = '#c8102e'; g.fillRect(0, h * 0.985, w, 6);
  }, { aniso: 8 });
}
function pinTexture() {
  return canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d0142c'; g.fillRect(0, h * 0.2, w, h * 0.035); g.fillRect(0, h * 0.27, w, h * 0.035);
  });
}

export default class BowlingView extends BaseView {
  static hud(s, ui) {
    const head = `<div class="nm"></div>${Array.from({ length: 10 }, (_, i) => `<div>${i + 1}</div>`).join('')}<div>Σ</div>`;
    const rows = s.players.map(p => {
      const cells = Array.from({ length: 10 }, (_, f) => {
        const fr = p.frames[f] || [];
        const marks = fr.map((v, k) => (f < 9 ? (k === 0 && v === 10 ? 'X' : k === 1 && fr[0] + v === 10 ? '/' : v || '–') : v === 10 ? 'X' : k > 0 && fr[k - 1] < 10 && fr[k - 1] + v === 10 ? '/' : v || '–')).join(' ');
        return `<div class="${f === p.fi && !s.over ? 'cur' : ''}" title="${p.totals[f] ?? ''}">${marks}<br><small>${p.totals[f] ?? ''}</small></div>`;
      }).join('');
      return `<div class="nm" style="color:${p.color}">${ui.esc(p.name)}</div>${cells}<div class="tot">${p.total}</div>`;
    }).join('');
    return { chips: '', score: `<div class="frames">${head}${rows}</div>` };
  }

  constructor(engine) {
    super(engine, { table: false });
    this.noOrbit = true;
    const s = this.scene;
    s.background = new THREE.Color('#090717'); s.fog = new THREE.Fog('#090717', 30, 60);
    this.key.position.set(4, 14, 8);
    const sc = this.key.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 24; sc.bottom = -10; sc.updateProjectionMatrix();
    pinGeo ||= Object.assign(latheFromPoints([[0, 0], [0.026, 0], [0.05, 0.04], [0.06, 0.11], [0.055, 0.17], [0.03, 0.25], [0.022, 0.28], [0.03, 0.33], [0.025, 0.37], [0, PIN_H]], 24), { userData: { shared: true } });
    this.pinMat = new THREE.MeshPhysicalMaterial({ map: pinTexture(), roughness: 0.25, clearcoat: 0.8 });
    this.laneTex = laneTexture();
    this.lanes = [];
    this.cams = [];
  }

  laneX(l) { return (l - (this.lanes.length - 1) / 2) * SPACING; }

  buildLanes(n) {
    if (this.lanes.length === n) return;
    for (const L of this.lanes) this.scene.remove(L.group);
    this.lanes = [];
    for (let l = 0; l < n; l++) this.lanes.push({ group: new THREE.Group() });
    const len = LANE.length + APPROACH + 1.2;
    const laneMat = new THREE.MeshPhysicalMaterial({ map: this.laneTex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
    const gutterMat = new THREE.MeshStandardMaterial({ color: '#2a2d3a', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
    const capMat = new THREE.MeshStandardMaterial({ color: '#1b1640', roughness: 0.7 });
    this.lanes.forEach((L, l) => {
      const g = L.group, x = this.laneX(l);
      g.position.x = x; this.scene.add(g);
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE.width, len), laneMat);
      lane.rotation.x = -Math.PI / 2; lane.position.z = (LANE.length + APPROACH - 1.2) / 2 - 0.0; lane.receiveShadow = true; g.add(lane);
      for (const side of [-1, 1]) {
        const gutter = new THREE.Mesh(new THREE.CylinderGeometry(LANE.gutter, LANE.gutter, LANE.length + 1.2, 16, 1, true, -Math.PI / 2, Math.PI), gutterMat);
        gutter.rotation.x = Math.PI / 2;
        gutter.position.set(side * (LANE.width / 2 + LANE.gutter), 0, (LANE.length - 1.2) / 2);
        g.add(gutter);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, len), capMat);
        cap.position.set(side * (LANE.width / 2 + LANE.gutter * 2 + 0.15), 0.04, lane.position.z); cap.receiveShadow = true; g.add(cap);
        const kick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 2.4), new THREE.MeshStandardMaterial({ color: '#3b2f8a', roughness: 0.5 }));
        kick.position.set(side * (LANE.width / 2 + LANE.gutter * 2 + 0.25), 0.4, -0.7); g.add(kick);
      }
      // pit and the masking panel above the pins, with the lane number
      const pit = new THREE.Mesh(new THREE.BoxGeometry(LANE.width + 0.8, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: '#0d0b1d' }));
      pit.position.set(0, 0.45, -2.1); g.add(pit);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(LANE.width + 1.1, 0.7), new THREE.MeshBasicMaterial({ map: canvasTex(512, 160, (c, w, h) => {
        const grd = c.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#7c4dff'); grd.addColorStop(1, '#ff4fb4');
        c.fillStyle = grd; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 110px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(l + 1), w / 2, h / 2 + 6);
      }) }));
      panel.position.set(0, 1.35, -1.6); g.add(panel);
      // lights along the lane
      const spot = new THREE.PointLight('#ffe9c4', 6, 6, 1.6); spot.position.set(0, 1.6, 0.2); g.add(spot);
      L.pins = PINS.map(([px, pz]) => {
        const pin = new THREE.Group();
        const body = new THREE.Mesh(pinGeo, this.pinMat); body.castShadow = true; pin.add(body);
        pin.position.set(px, 0, pz); g.add(pin);
        return pin;
      });
      L.ball = new THREE.Mesh(new THREE.SphereGeometry(LANE.ballR, 32, 24), plastic('#7c4dff', { roughness: 0.12, clearcoat: 1 }));
      L.ball.castShadow = true; L.ball.position.set(0, LANE.ballR, LANE.length + 0.6); g.add(L.ball);
      L.anim = null; L.throwId = -1; L.standing = new Array(10).fill(true);
      const cam = new THREE.PerspectiveCamera(42, 1, 0.05, 80);
      L.cam = cam; L.camZ = LANE.length + 3.2; L.lookZ = LANE.length - 6;
    });
    // floor and back wall of the alley
    if (!this.floor) {
      this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#14102c', roughness: 0.9 }));
      this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -0.02; this.floor.receiveShadow = true; this.scene.add(this.floor);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 8), new THREE.MeshStandardMaterial({ color: '#100c28', emissive: '#22104d', emissiveIntensity: 0.5 }));
      wall.position.set(0, 3, -2.3); this.scene.add(wall);
    }
  }

  setPins(L, standing) {
    L.standing = standing.slice();
    L.pins.forEach((pin, i) => { pin.visible = !!standing[i]; pin.rotation.set(0, 0, 0); pin.position.set(PINS[i][0], 0, PINS[i][1]); pin.scale.setScalar(1); });
  }

  setState(s) {
    this.buildLanes(s.lanes.length);
    this.state = s;
    s.lanes.forEach((ls, l) => {
      const L = this.lanes[l];
      if (ls.last && ls.throwId !== L.throwId) {
        L.throwId = ls.throwId;
        const color = s.players.find(x => x.id === ls.last.pid)?.color || '#7c4dff';
        L.ball.material = plastic(color, { roughness: 0.12, clearcoat: 1 });
        this.setPins(L, ls.last.before);
        const sim = simulate(ls.last.params, ls.last.before, ls.last.seed, true);
        L.anim = { frames: sim.frames, fallT: sim.fallT, t0: performance.now() / 1000, dur: sim.duration, after: ls.pins, result: ls.last.result, flashed: false };
      } else if (!L.anim) {
        this.setPins(L, ls.pins);
        L.ball.position.set(0, LANE.ballR, LANE.length + 0.6);
      }
    });
    this.renderOverlay();
  }

  renderOverlay() {
    const s = this.state; if (!s || !this.isGame) return;
    const ov = this.getOverlay(), rects = Engine.splitRects(s.lanes.length);
    ov.innerHTML = s.lanes.map((ls, l) => {
      const p = s.players.find(x => x.id === ls.cur), [x, y, w, h] = rects[l];
      const L = this.lanes[l];
      const flash = L?.flash ? `<div class="bigflash">${L.flash}</div>` : '';
      const tag = ls.done ? `🏁 ${s.players.filter(q => q.lane === l).map(q => q.name).join(', ')}` : p ? `${av(p.avatar)} ${p.name} <small>· ${p.fi + 1}/10 · ${p.total}</small>` : '';
      return `<div class="pane" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%">${flash}<div class="tagline" style="--c:${p?.color || '#fff'}">🎳 ${l + 1} · ${tag}</div></div>`;
    }).join('');
  }

  viewports() {
    if (!this.isGame || !this.lanes.length) return null;
    const rects = Engine.splitRects(this.lanes.length);
    return this.lanes.map((L, l) => ({ camera: L.cam, rect: rects[l] }));
  }

  frame(dt, t) {
    const now = performance.now() / 1000;
    this.lanes.forEach((L, l) => {
      const x = this.laneX(l);
      let ballZ = L.ball.position.z;
      if (L.anim) {
        const a = L.anim, el = now - a.t0, fr = a.frames;
        const k = Math.min(fr.length - 1, Math.floor(el * 60));
        const f = fr[k];
        if (f) {
          const [bx, bz, gutter] = f.b;
          const prev = L.ball.position.clone();
          L.ball.position.set(bx, gutter ? LANE.ballR - LANE.gutter * 0.9 : LANE.ballR, bz);
          const d = L.ball.position.distanceTo(prev);
          L.ball.rotation.x -= d / LANE.ballR;
          ballZ = bz;
          f.p.forEach(([px, pz, down], i) => {
            const pin = L.pins[i]; if (!pin.visible) return;
            pin.position.x = px; pin.position.z = pz;
            if (down) {
              // tip over towards where it is going
              const ft = a.fallT[i], tip = Math.min(1, Math.max(0, (el - ft) / 0.28));
              if (!pin.userData.axis) {
                const nf = fr[Math.min(fr.length - 1, k + 4)].p[i];
                const vx = nf[0] - px, vz = nf[1] - pz, m = Math.hypot(vx, vz) || 1;
                pin.userData.axis = new THREE.Vector3(vz / m, 0, -vx / m);
              }
              pin.quaternion.setFromAxisAngle(pin.userData.axis, tip * Math.PI / 2 * 0.98);
              pin.position.y = Math.sin(tip * Math.PI / 2) * 0.06;
            }
          });
          if (!a.flashed && el > a.dur * 0.75 && (a.result === 'strike' || a.result === 'spare')) {
            a.flashed = true; L.flash = a.result === 'strike' ? 'STRIKE!' : 'SPARE!'; this.renderOverlay();
            setTimeout(() => { L.flash = null; this.renderOverlay(); }, 1800);
          }
        }
        if (el > a.dur + 1.2) {
          // sweep away fallen pins, reset the ball
          L.anim = null;
          L.pins.forEach(p => { p.userData.axis = null; });
          const st = this.state?.lanes[l];
          this.setPins(L, st ? st.pins : a.after);
          L.ball.position.set(0, LANE.ballR, LANE.length + 0.6);
          ballZ = L.ball.position.z;
        }
      }
      // camera: behind the bowler, then chasing the ball, stopping short of the pins
      const camZ = Math.max(3.2, Math.min(LANE.length + 3.2, ballZ + 3.4));
      L.camZ += (camZ - L.camZ) * Math.min(1, dt * 3);
      const lookZ = Math.max(-0.4, Math.min(LANE.length - 6, ballZ - 7));
      L.lookZ += (lookZ - L.lookZ) * Math.min(1, dt * 3);
      L.cam.position.set(x, 1.05 + Math.max(0, (L.camZ - 3.2) / 18) * 0.6, L.camZ);
      L.cam.lookAt(x, 0.15, L.lookZ);
    });
  }

  demo() {
    this.buildLanes(1);
    this.lanes[0].ball.position.set(0.05, LANE.ballR, 2.4);
    this.lanes[0].ball.material = plastic('#ff4fb4', { roughness: 0.12, clearcoat: 1 });
    this.camTarget.set(0, 0.15, -0.3);
    this.camBase = { dist: 5.2, height: 1.1, angle: 0.08 };
  }

}
