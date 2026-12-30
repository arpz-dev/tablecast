// Five in a Row: a light wooden Go board with a 15 x 15 grid; black and white stones drop on the crossings.
import { THREE, BaseView, animate, canvasTex, RoundedBoxGeometry, ease } from './common.js';
import { sidesHud, sideTitle } from './hud.js';
import { N } from '../games/gomoku.js';

const S = 0.62;
const at = i => [((i % N) - (N - 1) / 2) * S, (Math.floor(i / N) - (N - 1) / 2) * S];

export default class GomokuView extends BaseView {
  static hud(s, ui) { return { chips: sidesHud(s, ui, { b: `⚫ ${ui.t('black')}`, w: `⚪ ${ui.t('white')}` }) }; }
  static overTitle(s, ui) { return sideTitle(s, ui, { b: ui.t('black'), w: ui.t('white') }); }

  constructor(engine) {
    super(engine, { felt: '#2b2440' });
    this.camBase = { dist: 9, height: 13, angle: 0 };
    this.camTarget.set(0, 0, 0.4);
    const tex = canvasTex(1024, 1024, (g, w) => {
      g.fillStyle = '#e3b56b'; g.fillRect(0, 0, w, w);
      for (let k = 0; k < 80; k++) { g.strokeStyle = `rgba(140,80,20,${0.04 + Math.random() * 0.06})`; g.lineWidth = 1 + Math.random() * 4; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 30, w / 3, x - 30, w * 2 / 3, x + 10, w); g.stroke(); }
      const m = w / (N + 1);
      g.strokeStyle = '#3a2410'; g.lineWidth = 3;
      for (let k = 1; k <= N; k++) { g.beginPath(); g.moveTo(m, k * m); g.lineTo(N * m, k * m); g.stroke(); g.beginPath(); g.moveTo(k * m, m); g.lineTo(k * m, N * m); g.stroke(); }
      g.fillStyle = '#3a2410'; for (const [x, y] of [[4, 4], [12, 4], [8, 8], [4, 12], [12, 12]]) { g.beginPath(); g.arc(x * m, y * m, 7, 0, Math.PI * 2); g.fill(); }
    });
    const wood = new THREE.MeshStandardMaterial({ color: '#c8924c', roughness: 0.5 });
    const size = (N + 1) * S;
    const board = new THREE.Mesh(new RoundedBoxGeometry(size, 0.6, size, 3, 0.1), wood);
    board.position.y = 0.3; board.castShadow = board.receiveShadow = true; this.scene.add(board);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.602; top.receiveShadow = true; this.scene.add(top);
    this.geo = new THREE.SphereGeometry(S * 0.46, 24, 12); this.geo.scale(1, 0.42, 1);
    this.mats = { b: new THREE.MeshPhysicalMaterial({ color: '#16141c', roughness: 0.25, clearcoat: 1 }), w: new THREE.MeshPhysicalMaterial({ color: '#f5f3ee', roughness: 0.3, clearcoat: 0.6 }) };
    this.stones = new Array(N * N).fill(null);
    this.mark = new THREE.Mesh(new THREE.TorusGeometry(S * 0.22, 0.03, 6, 24), new THREE.MeshBasicMaterial({ color: '#ff3b4e' }));
    this.mark.rotation.x = Math.PI / 2; this.mark.visible = false; this.scene.add(this.mark);
  }
  setState(s) {
    s.board.forEach((v, i) => {
      if (!v || this.stones[i]) return;
      const m = new THREE.Mesh(this.geo, this.mats[v]); m.castShadow = true;
      const [x, z] = at(i); m.position.set(x, 0.69, z); this.scene.add(m); this.stones[i] = m;
      if (this.isGame && s.last?.i === i) animate(300, e => { m.position.y = 0.69 + (1 - e) * 2; }, { easing: ease.in });
    });
    this.mark.visible = !!s.last;
    if (s.last) { const [x, z] = at(s.last.i); this.mark.position.set(x, 0.8, z); this.mark.material.color.set(s.last.side === 'b' ? '#ff6b7a' : '#d6202f'); }
    this.line = s.line;
  }
  frame(dt, t) { if (this.line) for (const i of this.line) this.stones[i] && (this.stones[i].position.y = 0.69 + Math.abs(Math.sin(t * 4 + i)) * 0.25); }
  demo() {
    const b = new Array(N * N).fill(null), c = (x, y) => y * N + x;
    [[7, 7], [8, 8], [9, 7], [6, 6], [8, 6]].forEach(([x, y]) => b[c(x, y)] = 'b');
    [[8, 7], [7, 8], [6, 8], [9, 9], [10, 5]].forEach(([x, y]) => b[c(x, y)] = 'w');
    this.setState({ board: b, last: { i: c(10, 5), side: 'w' }, line: null });
    this.camBase = { dist: 6, height: 7.5, angle: 0.35 };
  }
}
