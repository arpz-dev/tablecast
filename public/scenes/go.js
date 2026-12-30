// Go 9×9: a wooden board, black and white stones on the crossings. Captured stones vanish; at the end the
// territory of each colour is marked with small squares.
import { THREE, BaseView, animate, canvasTex, RoundedBoxGeometry, ease } from './common.js';
import { sidesHud, sideTitle } from './hud.js';
import { N } from '../games/go.js';

const S = 1.0;
const at = i => [((i % N) - (N - 1) / 2) * S, (Math.floor(i / N) - (N - 1) / 2) * S];

export default class GoView extends BaseView {
  static hud(s, ui) { return { chips: sidesHud(s, ui, { b: `⚫ ${ui.t('black')} · ✋ ${s.caps.b}`, w: `⚪ ${ui.t('white')} · ✋ ${s.caps.w}` }), score: s.final ? `<div class="ppscore"><div class="ppside"><span>⚫</span><b>${s.final.b}</b></div><div class="ppside"><span>⚪</span><b>${s.final.w}</b></div></div>` : `<h4>${ui.t('go.moves', { n: s.moves })}</h4>` }; }
  static overTitle(s, ui) { return sideTitle(s, ui, { b: ui.t('black'), w: ui.t('white') }); }

  constructor(engine) {
    super(engine, { felt: '#2b2440' });
    this.camBase = { dist: 9, height: 13, angle: 0 };
    this.camTarget.set(0, 0, 0.4);
    const tex = canvasTex(1024, 1024, (g, w) => {
      g.fillStyle = '#e3b56b'; g.fillRect(0, 0, w, w);
      for (let k = 0; k < 80; k++) { g.strokeStyle = `rgba(140,80,20,${0.04 + Math.random() * 0.06})`; g.lineWidth = 1 + Math.random() * 4; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 30, w / 3, x - 30, w * 2 / 3, x + 10, w); g.stroke(); }
      const m = w / (N + 1);
      g.strokeStyle = '#3a2410'; g.lineWidth = 5;
      for (let k = 1; k <= N; k++) { g.beginPath(); g.moveTo(m, k * m); g.lineTo(N * m, k * m); g.stroke(); g.beginPath(); g.moveTo(k * m, m); g.lineTo(k * m, N * m); g.stroke(); }
      g.fillStyle = '#3a2410'; for (const [x, y] of [[3, 3], [7, 3], [5, 5], [3, 7], [7, 7]]) { g.beginPath(); g.arc(x * m, y * m, 11, 0, Math.PI * 2); g.fill(); }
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
      const m0 = this.stones[i];
      if (m0 && (!v || m0.userData.v !== v)) { this.scene.remove(m0); this.stones[i] = null; }
      if (!v || this.stones[i]) return;
      const m = new THREE.Mesh(this.geo, this.mats[v]); m.castShadow = true; m.userData.v = v;
      const [x, z] = at(i); m.position.set(x, 0.69, z); this.scene.add(m); this.stones[i] = m;
      if (this.isGame && s.last?.i === i) animate(300, e => { m.position.y = 0.69 + (1 - e) * 2; }, { easing: ease.in });
    });
    this.mark.visible = !!s.last && s.last.i != null;
    if (this.mark.visible) { const [x, z] = at(s.last.i); this.mark.position.set(x, 0.8, z); this.mark.material.color.set(s.last.side === 'b' ? '#ff6b7a' : '#d6202f'); }
    if (s.final && !this.terr) {
      this.terr = true;
      const g = new THREE.BoxGeometry(S * 0.3, 0.04, S * 0.3);
      s.final.owner.forEach((o, i) => { if (!o || s.board[i]) return; const q = new THREE.Mesh(g, this.mats[o]); const [x, z] = at(i); q.position.set(x, 0.62, z); this.scene.add(q); });
    }
  }
  frame() {}
  demo() {
    const b = new Array(N * N).fill(null), c = (x, y) => y * N + x;
    [[2, 2], [3, 2], [2, 3], [6, 6], [5, 6], [4, 4], [6, 2]].forEach(([x, y]) => b[c(x, y)] = 'b');
    [[3, 3], [4, 3], [6, 5], [5, 5], [2, 6], [3, 6]].forEach(([x, y]) => b[c(x, y)] = 'w');
    this.setState({ board: b, last: { i: c(3, 6), side: 'w' }, caps: { b: 0, w: 0 } });
    this.camBase = { dist: 7, height: 9, angle: 0.35 };
  }
}
