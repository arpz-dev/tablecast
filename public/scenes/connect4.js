// Connect Four: an upright blue frame with discs that drop and bounce into place.
import { THREE, BaseView, plastic, animate, ease, wait } from './common.js';
import { W, H } from '../games/connect4.js';
import { sidesHud, sideTitle } from './hud.js';

const S = 1.25;                    // cell size
const R = 0.5;                     // disc radius
const COLORS = { r: '#ff3b4e', y: '#ffcc00' };
const colX = c => (c - (W - 1) / 2) * S;
const rowY = r => 1.1 + r * S;

let discGeo;
function frameGeometry() {
  const w = W * S + 0.7, h = H * S + 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0.3); shape.lineTo(w / 2, 0.3); shape.lineTo(w / 2, 0.3 + h); shape.lineTo(-w / 2, 0.3 + h); shape.closePath();
  for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) {
    const hole = new THREE.Path(); hole.absarc(colX(c), rowY(r), R + 0.05, 0, Math.PI * 2, true); shape.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 24 });
  return g;
}

export default class ConnectFourView extends BaseView {
  static hud(s, ui) {
    return { chips: sidesHud(s, ui, { r: `🔴 ${ui.t('red')}`, y: `🟡 ${ui.t('yellow')}` }) };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { r: ui.t('red'), y: ui.t('yellow') }); }

  constructor(engine) {
    super(engine, { felt: '#1b2f63' });
    this.camBase = { dist: 15, height: 7.5, angle: 0 };
    this.camTarget.set(0, 4.2, 0);
    discGeo ||= Object.assign(new THREE.CylinderGeometry(R, R, 0.34, 40).rotateX(Math.PI / 2), { userData: { shared: true } });
    const blue = new THREE.MeshPhysicalMaterial({ color: '#2457e6', roughness: 0.3, clearcoat: 0.7 });
    const geo = frameGeometry();
    for (const z of [-0.47, 0.25]) {
      const f = new THREE.Mesh(geo, blue); f.position.z = z; f.castShadow = f.receiveShadow = true; this.scene.add(f);
    }
    // feet
    for (const x of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 3), blue);
      foot.position.set(x * (W * S / 2 + 0.2), 0.18, -0.1); foot.castShadow = true; this.scene.add(foot);
    }
    this.discs = new Map(); // cell -> mesh
    this.moveId = -1;
    this.queue = Promise.resolve();
  }

  addDisc(c, r, side, animated) {
    const m = new THREE.Mesh(discGeo, plastic(COLORS[side]));
    m.castShadow = true;
    m.position.set(colX(c), animated ? rowY(H) + 1.2 : rowY(r), -0.11);
    this.scene.add(m);
    this.discs.set(r * W + c, m);
    if (!animated) return;
    const from = m.position.y, to = rowY(r);
    return animate(380 + (H - r) * 60, e => { m.position.y = from + (to - from) * e; }, { easing: t => {
      // fall with a small bounce at the end
      if (t < 0.8) return (t / 0.8) ** 2;
      const u = (t - 0.8) / 0.2; return 1 - Math.sin(u * Math.PI) * 0.06;
    } });
  }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  async apply(s) {
    // sync with the grid (new game, or joining mid-game)
    for (const [cell, m] of this.discs) if (!s.grid[cell]) { this.scene.remove(m); this.discs.delete(cell); }
    const last = s.last && s.moveId !== this.moveId ? s.last.r * W + s.last.c : -1;
    for (let i = 0; i < s.grid.length; i++) if (s.grid[i] && !this.discs.has(i) && i !== last) this.addDisc(i % W, Math.floor(i / W), s.grid[i], false);
    if (last >= 0) { this.moveId = s.moveId; await this.addDisc(s.last.c, s.last.r, s.last.side, true); }
    this.line = s.line; this.side = s.side; this.over = s.over;
    if (s.line) await wait(200);
  }

  frame(dt, t) {
    const pulse = this.line ? 1 + Math.sin(t * 6) * 0.12 : 1;
    for (const [cell, m] of this.discs) {
      const on = this.line?.includes(cell);
      m.scale.setScalar(on ? pulse : 1);
    }
  }

  demo() {
    const g = [[3, 'r'], [3, 'y'], [2, 'r'], [4, 'y'], [4, 'r'], [5, 'y'], [3, 'r'], [2, 'y'], [1, 'r'], [5, 'y'], [5, 'r'], [6, 'y']];
    const h = new Array(W).fill(0);
    for (const [c, side] of g) this.addDisc(c, h[c]++, side, false);
    this.autoOrbit = 0;
    this.camBase = { dist: 13, height: 6, angle: -0.45 };
  }
}
