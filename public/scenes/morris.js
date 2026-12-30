// Nine Men's Morris: a carved board with three nested squares, white and black stones; pieces still in hand wait at the sides.
import { THREE, BaseView, plastic, hop, animate, canvasTex, RoundedBoxGeometry, ease } from './common.js';
import { sidesHud, sideTitle } from './hud.js';
import { POINTS, MILLS } from '../games/morris.js';

const S = 1.35;
const at = i => new THREE.Vector3((POINTS[i][0] - 3) * S, 0.62, (POINTS[i][1] - 3) * S);
const COLORS = { w: '#f3efe6', b: '#24202c' };

export default class MorrisView extends BaseView {
  static hud(s, ui) {
    const n = side => s.board.filter(x => x === side).length;
    return { chips: sidesHud(s, ui, { w: `⚪ ${ui.t('white')} · ${n('w')} + ${s.hand.w}`, b: `⚫ ${ui.t('black')} · ${n('b')} + ${s.hand.b}` }) };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { w: ui.t('white'), b: ui.t('black') }); }

  constructor(engine) {
    super(engine, { felt: '#233a2a' });
    this.camBase = { dist: 10, height: 13, angle: 0 };
    this.camTarget.set(0, 0, 0.5);
    const tex = canvasTex(1024, 1024, (g, w) => {
      g.fillStyle = '#d7a86e'; g.fillRect(0, 0, w, w);
      for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(110,60,20,${0.05 + Math.random() * 0.08})`; g.lineWidth = 2 + Math.random() * 5; g.beginPath(); const y = Math.random() * w; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + 20, w * 2 / 3, y - 20, w, y + 8); g.stroke(); }
      const u = w / (8 - 0.3 / S), p = i => [w / 2 + (POINTS[i][0] - 3) * u, w / 2 + (POINTS[i][1] - 3) * u];
      g.strokeStyle = '#3b2210'; g.lineWidth = 12; g.lineCap = 'round';
      for (const m of MILLS) { const [a, b] = [p(m[0]), p(m[2])]; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
      g.fillStyle = '#3b2210'; POINTS.forEach((_, i) => { g.beginPath(); g.arc(...p(i), 22, 0, Math.PI * 2); g.fill(); });
    });
    const wood = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.6 });
    const board = new THREE.Mesh(new RoundedBoxGeometry(8 * S, 0.5, 8 * S, 4, 0.2), wood);
    board.position.y = 0.25; board.castShadow = board.receiveShadow = true; this.scene.add(board);
    // the rounded box stretches its top UVs, so the lines go on a plane of their own
    const top = new THREE.Mesh(new THREE.PlaneGeometry(8 * S - 0.3, 8 * S - 0.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.502; top.receiveShadow = true; this.scene.add(top);
    this.geo = new THREE.CylinderGeometry(0.45, 0.48, 0.22, 32);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffd84d' }));
    this.ring.rotation.x = Math.PI / 2; this.ring.visible = false; this.scene.add(this.ring);
    this.on = new Array(24).fill(null);
    this.hand = { w: [], b: [] };
    for (const side of ['w', 'b']) for (let k = 0; k < 9; k++) {
      const m = this.stone(side); m.position.copy(this.handSpot(side, k)); this.scene.add(m); this.hand[side].push(m);
    }
  }
  stone(side) { const m = new THREE.Mesh(this.geo, plastic(COLORS[side])); m.castShadow = true; m.userData.side = side; return m; }
  handSpot(side, k) { return new THREE.Vector3((k - 4) * 1.05, 0.11, (side === 'w' ? 1 : -1) * 6.6); }

  setState(s) {
    const anim = this.isGame && this.ready;
    // a slide or a flight: move the stone that left `from`
    if (s.last?.from != null && this.on[s.last.from] && !this.on[s.last.to] && s.board[s.last.to] === s.last.side) {
      const m = this.on[s.last.from]; this.on[s.last.from] = null; this.on[s.last.to] = m;
      anim ? hop(m, at(s.last.to), { height: 0.8, duration: 380 }) : m.position.copy(at(s.last.to));
    }
    s.board.forEach((v, i) => {
      const m = this.on[i];
      if (m && m.userData.side !== v) {
        this.on[i] = null;
        if (anim) animate(400, e => { m.position.y = 0.62 + e * 2; m.scale.setScalar(1 - e); }, { easing: ease.in }).then(() => this.scene.remove(m)); else this.scene.remove(m);
      }
      if (v && !this.on[i]) {
        const pile = this.hand[v], m = pile.length > s.hand[v] ? pile.pop() : this.stone(v);
        if (!m.parent) this.scene.add(m);
        this.on[i] = m; anim ? hop(m, at(i), { height: 1.5, duration: 450 }) : m.position.copy(at(i));
      }
    });
    while (this.hand.w.length > s.hand.w) this.scene.remove(this.hand.w.pop());
    while (this.hand.b.length > s.hand.b) this.scene.remove(this.hand.b.pop());
    this.ring.visible = s.last != null;
    if (s.last) this.ring.position.copy(at(s.last.to)).setY(0.52);
    this.ready = true;
  }
  frame(dt, t) { this.ring.material.color.setHSL(0.13, 1, 0.5 + Math.sin(t * 5) * 0.15); }
  demo() {
    const b = new Array(24).fill(null);
    [0, 1, 2, 10, 13, 19].forEach(i => b[i] = 'w'); [4, 9, 14, 16, 22].forEach(i => b[i] = 'b');
    this.setState({ board: b, hand: { w: 3, b: 4 }, last: { from: null, to: 2, side: 'w' } });
    this.camBase = { dist: 8, height: 10, angle: 0.3 };
  }
}
