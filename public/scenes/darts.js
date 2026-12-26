// Darts: a board on a pub wall. Each throw flies in from the oche and sticks where it landed.
import { THREE, BaseView, canvasTex, animate, woodTexture, labelSprite } from './common.js';
import { drawBoard } from '../pads/dartboard.js';
import { turnHud } from './hud.js';

const SIZE = 0.62;          // world radius of the double ring
const CY = 1.73;            // bullseye height

export default class DartsView extends BaseView {
  static hud(s, ui) {
    return {
      chips: turnHud(s, ui, p => `<b>${p.left}</b>${p.history.length ? ` · ${p.history[p.history.length - 1].bust ? 'BUST' : p.history[p.history.length - 1].darts.join(' ')}` : ''}`),
      score: `<h4>301 · ${ui.t('round', { n: s.round })}</h4><div class="dtturn">${[0, 1, 2].map(k => `<span class="${s.darts[k]?.bust ? 'bust' : ''}">${s.darts[k] ? s.darts[k].label : '·'}</span>`).join('')}</div>`,
    };
  }

  constructor(engine) {
    super(engine, { table: false });
    this.noOrbit = true;
    const s = this.scene;
    s.background = new THREE.Color('#140d12'); s.fog = new THREE.Fog('#140d12', 8, 20);
    this.key.position.set(0.8, 3.5, 3.2); this.key.target.position.set(0, CY, 0); s.add(this.key.target);
    const sc = this.key.shadow.camera; sc.left = sc.bottom = -2; sc.right = sc.top = 2; sc.updateProjectionMatrix();
    // wall and floor
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#3a1e22'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = `hsl(${4 + Math.random() * 8},${30 + Math.random() * 15}%,${18 + Math.random() * 8}%)`; g.fillRect(x + 1, y + 1, 30, 14); }
    }, { repeat: [3, 2] }), roughness: 0.95 }));
    wall.position.set(0, 3, -0.05); wall.receiveShadow = true; s.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: woodTexture('#4a2a17', '#2b170c'), roughness: 0.7 }));
    floor.rotation.x = -Math.PI / 2; floor.position.z = 4.5; floor.receiveShadow = true; s.add(floor);
    // the board (cabinet + sisal)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(SIZE * 3.2, SIZE * 3.2, 0.06), new THREE.MeshStandardMaterial({ map: woodTexture('#2a160b', '#160b05'), roughness: 0.5 }));
    cab.position.set(0, CY, -0.02); cab.castShadow = cab.receiveShadow = true; s.add(cab);
    const boardTex = canvasTex(1024, 1024, (g, w) => drawBoard(g, w));
    const board = new THREE.Mesh(new THREE.CylinderGeometry(SIZE * 1.32, SIZE * 1.32, 0.05, 64), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.8 }));
    board.rotation.x = Math.PI / 2; board.position.set(0, CY, 0.03); board.castShadow = true; s.add(board);
    // the face: a flat disc facing us, so the drawing maps 1:1 (x right, y up)
    const face = new THREE.Mesh(new THREE.CircleGeometry(SIZE * 1.32, 96), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }));
    face.position.set(0, CY, 0.056); face.receiveShadow = true; s.add(face);
    const spot = new THREE.SpotLight('#ffe2b0', 25, 6, 0.5, 0.5, 1.4); spot.position.set(0, CY + 1.6, 1.4); spot.target = board; s.add(spot);
    // oche line
    const oche = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.05), new THREE.MeshStandardMaterial({ color: '#c9a227', metalness: 0.7, roughness: 0.3 }));
    oche.position.set(0, 0.01, 2.37); s.add(oche);
    this.darts = []; this.seen = new Set();
    this.camTarget.set(0, CY - 0.05, 0);
    this.camBase = { dist: 3.3, height: CY + 0.1, angle: 0 };
    this.queue = Promise.resolve();
  }

  // the camera stays in front of the board and only breathes a little
  updateCamera(t) {
    const b = this.camBase, sw = Math.sin(t * 0.2) * 0.05;
    this.camera.position.set(sw + (b.angle || 0), b.height, b.dist);
    this.camera.lookAt(this.camTarget);
  }

  makeDart(color) {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: '#c7c9d1', metalness: 0.9, roughness: 0.25 });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.035, 8), metal); tip.rotation.x = -Math.PI / 2; tip.position.z = 0.017; g.add(tip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0055, 0.05, 12), metal); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.06; g.add(barrel);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 8), new THREE.MeshStandardMaterial({ color: '#222' })); shaft.rotation.x = Math.PI / 2; shaft.position.z = 0.105; g.add(shaft);
    const flightMat = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.5 });
    const fin = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.022, 0.012), new THREE.Vector2(0.022, 0.045), new THREE.Vector2(0, 0.04)]));
    for (let k = 0; k < 4; k++) {
      const holder = new THREE.Group(); holder.rotation.z = k * Math.PI / 2; holder.position.z = 0.09;
      const f = new THREE.Mesh(fin, flightMat); f.rotation.x = Math.PI / 2; holder.add(f); g.add(holder);
    }
    g.traverse(o => { o.castShadow = true; });
    // the dart points along -z (towards the board)
    g.scale.setScalar(2.6);
    return g;
  }

  // states queue up so animations play in order; when several are waiting, skip ahead without animating
  setState(st) { this.pending = (this.pending || 0) + 1; this.queue = this.queue.then(() => this.apply(st)).catch(e => console.error(e)).finally(() => this.pending--); return this.queue; }
  get hurry() { return this.pending > 1; }

  async apply(st) {
    const color = st.players.find(p => p.id === st.turnId)?.color || '#fff';
    const fresh = st.darts.filter(d => !this.seen.has(d.id));
    // a new turn clears the board (after the last turn's darts were seen landing)
    const last = st.lastTurn?.darts?.filter(d => !this.seen.has(d.id)) || [];
    for (const d of last) await this.fly(d, st.players.find(p => p.id === st.lastTurn.pid)?.color || color);
    if (!st.darts.length && this.darts.length) {
      if (!this.hurry) await new Promise(r => setTimeout(r, 900));
      for (const g of this.darts) this.scene.remove(g);
      this.darts = [];
    }
    for (const d of fresh) await this.fly(d, color);
  }

  async fly(d, color) {
    this.seen.add(d.id);
    const g = this.makeDart(color);
    const to = new THREE.Vector3(d.x * SIZE, CY + d.y * SIZE, Math.hypot(d.x, d.y) > 1.32 ? 0.0 : 0.057);
    const from = new THREE.Vector3(0.15, CY - 0.25, 2.3);
    this.scene.add(g); this.darts.push(g);
    if (!this.hurry) await animate(420, (e, t) => {
      const p = from.clone().lerp(to, t); p.y += Math.sin(t * Math.PI) * 0.12;
      g.position.copy(p); g.rotation.set(-0.08 + t * 0.12, 0.05, t * 6);
    }, { easing: t => t });
    g.rotation.set(0.12 + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.15, Math.random() * 6);
    // label of the hit
    const lab = labelSprite(d.bust ? 'BUST' : d.label === 'OUT' ? '✗' : `${d.label}`, { color: d.bust ? '#ff5d6c' : '#fff', size: 0.5 });
    lab.position.set(to.x, to.y + 0.12, 0.2); this.scene.add(lab);
    animate(900, (e, t) => { lab.position.y = to.y + 0.12 + t * 0.15; lab.material.opacity = 1 - t * t; }).then(() => this.scene.remove(lab));
  }

  demo() {
    for (const [x, y, c] of [[0.02, 0.6, '#ff4fb4'], [-0.05, 0.57, '#ff4fb4'], [0.3, -0.2, '#3ba7ff']]) {
      const g = this.makeDart(c); g.position.set(x * SIZE, CY + y * SIZE, 0.057); g.rotation.set(0.12, 0.05, x * 9); this.scene.add(g);
    }
    this.camBase = { dist: 1.6, height: CY + 0.15, angle: 0.35 };
  }
}
