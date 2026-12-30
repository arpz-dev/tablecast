// Ping pong: a table in an arena. When both ends have people playing, the screen splits and
// each half shows the table from behind that player's paddle. The ball is extrapolated between state updates.
import { THREE, BaseView, Engine, canvasTex, plastic, RoundedBoxGeometry } from './common.js';
import { av } from '../avatars.js';
import { TABLE } from '../games/pingpong.js';

const H = 0.76; // table height
const NET_H = 0.1525;

export default class PingPongView extends BaseView {
  static hud(s, ui) {
    const name = side => s.players.filter(p => p.side === side).map(p => ui.esc(p.name)).join(' & ');
    const box = side => `<div class="ppside ${s.server === side && !s.over ? 'srv' : ''}"><span>${name(side)}</span><b>${s.score[side]}</b></div>`;
    return { chips: `<div class="ppscore">${box('a')}${box('b')}</div>` };
  }
  static overTitle(s, ui) { return ui.t('pp.wins', { name: s.players.filter(p => p.side === s.winner).map(p => p.name).join(' & ') }); }

  constructor(engine) {
    super(engine, { table: false });
    this.noOrbit = true;
    const s = this.scene;
    s.background = new THREE.Color('#0a0b22'); s.fog = new THREE.Fog('#0a0b22', 12, 30);
    this.key.position.set(1.5, 6, 2.5); this.key.intensity = 2.6;
    const sc = this.key.shadow.camera; sc.left = sc.bottom = -3; sc.right = sc.top = 3; sc.updateProjectionMatrix();
    // floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w) => {
      g.fillStyle = '#5a1f2e'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.03)'; g.fillRect(i * w / 16, 0, w / 16, w); }
    }, { repeat: [3, 3] }), roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    // court barriers
    const barrierMat = new THREE.MeshStandardMaterial({ color: '#1d2a6b', roughness: 0.6 });
    for (const [w, x, z, ry] of [[6, 0, -4.2, 0], [6, 0, 4.2, 0], [8.4, -3, 0, Math.PI / 2], [8.4, 3, 0, Math.PI / 2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, 0.05), barrierMat); b.position.set(x, 0.35, z); b.rotation.y = ry; s.add(b);
    }
    // table
    const top = new THREE.Mesh(new RoundedBoxGeometry(TABLE.half * 2, 0.03, TABLE.end * 2, 2, 0.01), new THREE.MeshStandardMaterial({ map: canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#1a4fa8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; const b = 6; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h); g.fillRect(w / 2 - 1.5, 0, 3, h);
    }), roughness: 0.75, metalness: 0 }));
    top.position.y = H - 0.015; top.castShadow = top.receiveShadow = true; s.add(top);
    const legMat = new THREE.MeshStandardMaterial({ color: '#222', metalness: 0.6, roughness: 0.4 });
    for (const x of [-0.6, 0.6]) for (const z of [-1.1, 1.1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, H - 0.03, 10), legMat); l.position.set(x, (H - 0.03) / 2, z); l.castShadow = true; s.add(l); }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(TABLE.half * 2 + 0.3, NET_H), new THREE.MeshStandardMaterial({ map: canvasTex(256, 32, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, 4);
    }), transparent: true, side: THREE.DoubleSide, roughness: 0.9 }));
    net.position.set(0, H + NET_H / 2, 0); s.add(net);
    // paddles and ball
    this.paddles = {};
    for (const side of ['a', 'b']) {
      const g = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 28), plastic(side === 'a' ? '#e8283c' : '#1b1b1b', { roughness: 0.6, clearcoat: 0.2 }));
      blade.rotation.x = Math.PI / 2; blade.castShadow = true; g.add(blade);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.1, 0.022), new THREE.MeshStandardMaterial({ color: '#b88552', roughness: 0.6 }));
      handle.position.y = -0.12; g.add(handle);
      g.position.set(0, H + 0.12, (side === 'a' ? 1 : -1) * (TABLE.paddleZ + 0.02));
      s.add(g); this.paddles[side] = g;
    }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ff9b3d', emissiveIntensity: 0.25, roughness: 0.3 }));
    this.ball.castShadow = true; s.add(this.ball);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35 }));
    this.shadow.rotation.x = -Math.PI / 2; s.add(this.shadow);
    const lamp = new THREE.PointLight('#fff3dd', 8, 8, 1.5); lamp.position.set(0, 3, 0); s.add(lamp);
    this.cams = { a: new THREE.PerspectiveCamera(50, 1, 0.02, 40), b: new THREE.PerspectiveCamera(50, 1, 0.02, 40) };
    this.camX = { a: 0, b: 0 };
    this.state = null; this.recvAt = 0;
    this.camTarget.set(0, H, 0);
    this.camBase = { dist: 3.4, height: 2.2, angle: 0 };
  }

  setState(s) {
    this.state = s; this.recvAt = performance.now() / 1000;
    if (!this.isGame) return;
    // split only when both ends have people
    const human = side => s.players.some(p => p.side === side && !p.bot);
    this.split = human('a') && human('b');
    this.single = this.split ? null : human('b') ? 'b' : 'a';
    const key = `${this.split}|${s.score.a}|${s.score.b}|${s.server}|${s.phase}|${s.active.a}|${s.active.b}`;
    if (key !== this.ovKey) { this.ovKey = key; this.renderOverlay(); }
  }

  renderOverlay() {
    const s = this.state, ov = this.getOverlay();
    const nameOf = side => { const p = s.players.find(x => x.id === s.active[side]); return p ? `${av(p.avatar)} ${this.esc(p.name)}` : ''; };
    const panes = this.split ? [['a', Engine.splitRects(2)[0]], ['b', Engine.splitRects(2)[1]]] : [[this.single, [0, 0, 1, 1]]];
    ov.innerHTML = panes.map(([side, [x, y, w, h]]) => {
      const p = s.players.find(q => q.id === s.active[side]);
      const other = side === 'a' ? 'b' : 'a';
      return `<div class="pane" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%"><div class="tagline" style="--c:${p?.color || '#fff'}">🏓 ${nameOf(side)} <b>${s.score[side]} – ${s.score[other]}</b>${s.server === side && s.phase === 'serve' ? ' · 🎾' : ''}</div></div>`;
    }).join('');
  }
  esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }

  viewports() {
    if (!this.isGame || !this.state) return null;
    if (this.split) { const r = Engine.splitRects(2); return [{ camera: this.cams.a, rect: r[0] }, { camera: this.cams.b, rect: r[1] }]; }
    return [{ camera: this.cams[this.single || 'a'], rect: [0, 0, 1, 1] }];
  }

  // the ball's height: rises off the paddle, clears the net, bounces once on the far half and comes up again
  height(z, vz) {
    const d = Math.sign(vz) || 1, from = -d * TABLE.paddleZ, bounce = d * TABLE.end * 0.55;
    const u = (z - from) / (bounce - from);
    if (u <= 1) return H + 0.14 * (1 - u) + Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) * 0.22 + 0.02;
    const v = (z - bounce) / (d * TABLE.paddleZ - bounce);
    return H + 0.02 + Math.sin(Math.min(1, v) * Math.PI * 0.6) * 0.18;
  }

  frame(dt, t) {
    const s = this.state; if (!s) return;
    const el = Math.max(0, Math.min(0.15, performance.now() / 1000 - this.recvAt));
    const b = s.ball, playing = s.phase === 'play';
    const x = b.x + (playing ? b.vx * el : 0), z = b.z + (playing ? b.vz * el : 0);
    let y = playing ? this.height(z, b.vz) : H + 0.15 + Math.abs(Math.sin(t * 4)) * 0.12;
    if (s.phase === 'point') y = Math.max(0.02, y - 0.3);
    this.ball.position.set(x, y, z);
    const onTable = Math.abs(x) < TABLE.half && Math.abs(z) < TABLE.end;
    this.shadow.position.set(x, onTable ? H + 0.002 : 0.002, z);
    for (const side of ['a', 'b']) {
      const p = this.paddles[side], tx = s.pad[side];
      p.position.x += (tx - p.position.x) * Math.min(1, dt * 20);
      // tilt towards the ball a little
      p.rotation.z = (x - p.position.x) * -1.2;
      const c = this.cams[side], d = side === 'a' ? 1 : -1;
      this.camX[side] += (p.position.x * 0.55 - this.camX[side]) * Math.min(1, dt * 4);
      c.position.set(this.camX[side], H + 0.95, d * (TABLE.paddleZ + 1.55));
      c.lookAt(this.camX[side] * 0.3, H - 0.1, -d * 0.45);
    }
  }

  demo() {
    this.state = { ball: { x: 0.15, z: 0.4, vx: 0, vz: -1 }, phase: 'play', pad: { a: 0.1, b: -0.2 }, score: { a: 0, b: 0 } };
    this.recvAt = 1e12;
    this.frame(0.016, 0);
    this.paddles.a.position.x = 0.1; this.paddles.b.position.x = -0.2;
    this.camTarget.set(0, H, -0.2);
    this.camBase = { dist: 2.6, height: 1.7, angle: 0.55 };
  }
}
