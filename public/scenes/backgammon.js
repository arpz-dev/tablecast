// Backgammon: a wooden case with 24 painted points, a bar down the middle and trays for borne-off checkers.
// Checkers slide to their new place; the two dice roll in the right-hand half.
import { THREE, BaseView, Die, plastic, canvasTex, RoundedBoxGeometry } from './common.js';
import { sidesHud, sideTitle } from './hud.js';

const COL = 0.95, R = 0.42, EDGE = 4.35;
const colX = c => c < 6 ? 3.45 + (2.5 - c) * COL : -3.45 + (2.5 - (c - 6)) * COL;
// where the k-th checker of point i sits (index 0 = point 1, bottom right)
export function spot(i, k) {
  const bottom = i < 12, c = bottom ? i : 23 - i, row = k % 5, layer = Math.floor(k / 5);
  return new THREE.Vector3(colX(c), 0.32 + layer * 0.17, (bottom ? 1 : -1) * (EDGE - R - row * R * 2 - layer * 0.2));
}
const pip = (s, side) => { let n = s.bar[side] * 25; s.pts.forEach((v, i) => { if (side === 'w' && v > 0) n += v * (i + 1); if (side === 'b' && v < 0) n += -v * (24 - i); }); return n; };

export default class BackgammonView extends BaseView {
  static hud(s, ui) {
    return { chips: sidesHud(s, ui, { w: `⚪ ${ui.t('white')} · ${s.off.w}/15`, b: `⚫ ${ui.t('black')} · ${s.off.b}/15` }),
      score: `<div class="ppscore"><div class="ppside"><span>⚪ pip</span><b>${pip(s, 'w')}</b></div><div class="ppside"><span>⚫ pip</span><b>${pip(s, 'b')}</b></div></div>` };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { w: ui.t('white'), b: ui.t('black') }); }

  constructor(engine) {
    super(engine, { felt: '#1d3b2f' });
    this.camBase = { dist: 10, height: 14, angle: 0 };
    this.camTarget.set(0, 0, 0.4);
    const wood = new THREE.MeshStandardMaterial({ color: '#5b3416', roughness: 0.55 });
    const frame = new THREE.Mesh(new RoundedBoxGeometry(15.6, 0.5, 10, 3, 0.12), wood); frame.position.y = -0.05; frame.receiveShadow = true; this.scene.add(frame);
    const face = canvasTex(1560, 900, (g, w, h) => {
      g.fillStyle = '#e8d3a6'; g.fillRect(0, 0, w, h);
      const sx = w / 15.6, cx = x => (x + 7.8) * sx, tri = (x, top, col) => { g.fillStyle = col; g.beginPath(); const y0 = top ? 0 : h, y1 = top ? h * 0.42 : h * 0.58; g.moveTo(cx(x - COL / 2), y0); g.lineTo(cx(x + COL / 2), y0); g.lineTo(cx(x), y1); g.fill(); };
      for (let c = 0; c < 12; c++) { tri(colX(c), false, c % 2 ? '#2f4f7a' : '#a8322c'); tri(colX(c), true, c % 2 ? '#a8322c' : '#2f4f7a'); }
      g.fillStyle = '#5b3416'; g.fillRect(cx(-0.55), 0, 1.1 * sx, h);
      g.fillRect(cx(6.85), 0, 0.95 * sx, h);
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 9), new THREE.MeshStandardMaterial({ map: face, roughness: 0.8 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.205; top.receiveShadow = true; this.scene.add(top);
    const cg = new THREE.CylinderGeometry(R, R, 0.16, 32);
    this.checkers = { w: [], b: [] };
    for (const side of ['w', 'b']) for (let k = 0; k < 15; k++) {
      const m = new THREE.Mesh(cg, plastic(side === 'w' ? '#f3ece0' : '#2a2230', { clearcoat: 1 })); m.castShadow = true;
      m.position.set(0, 0.3, 0); m.userData.to = m.position.clone(); this.scene.add(m); this.checkers[side].push(m);
    }
    this.dice = [new Die(this.scene, 0.65), new Die(this.scene, 0.65)];
    this.dice.forEach((d, k) => d.mesh.position.set(2.6 + k * 1.1, 0.53, 0));
    this.rollId = -1;
  }
  setState(s) {
    const used = { w: 0, b: 0 }, place = (side, v) => { const m = this.checkers[side][used[side]++]; m.userData.to.copy(v); };
    s.pts.forEach((v, i) => { const side = v > 0 ? 'w' : 'b'; for (let k = 0; k < Math.abs(v); k++) place(side, spot(i, k)); });
    for (const side of ['w', 'b']) {
      for (let k = 0; k < s.bar[side]; k++) place(side, new THREE.Vector3(0, 0.32 + k * 0.17, (side === 'w' ? 1 : -1) * (0.7 + k * 0.05)));
      for (let k = 0; k < s.off[side]; k++) place(side, new THREE.Vector3(7.3, 0.3 + k * 0.165, (side === 'w' ? 1 : -1) * 2.8));
    }
    if (s.rollId !== this.rollId && s.rolled) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      const x0 = s.side === 'w' ? 2.6 : -4.6;
      s.rolled.forEach((v, k) => this.dice[k].roll(v, new THREE.Vector3(x0 + k * 1.2, 0, (Math.random() - 0.5) * 1.2), first ? null : new THREE.Vector3(x0 + k, 2, 3.5)));
    }
  }
  frame(dt) {
    const k = 1 - Math.pow(0.0005, dt);
    for (const side of ['w', 'b']) for (const m of this.checkers[side]) {
      const to = m.userData.to, d = m.position.distanceTo(to);
      if (d < 0.002) continue;
      m.position.lerp(to, k); m.position.y = Math.max(m.position.y, to.y + Math.min(0.6, d * 0.25));
    }
  }
  demo() {
    const pts = Array(24).fill(0); Object.assign(pts, { 23: 2, 12: 4, 7: 2, 5: 4, 4: 2, 0: -2, 11: -5, 16: -3, 18: -4, 19: -1 });
    this.setState({ pts, bar: { w: 0, b: 0 }, off: { w: 1, b: 0 }, side: 'w', rolled: [6, 3], rollId: 1 });
    for (const side of ['w', 'b']) for (const m of this.checkers[side]) m.position.copy(m.userData.to);
    this.camBase = { dist: 9, height: 11, angle: 0.15 };
  }
}
