// Tic-tac-toe: a chunky wooden board with grooves, red crosses and blue rings that drop in.
import { THREE, BaseView, plastic, animate, ease, RoundedBoxGeometry } from './common.js';
import { sidesHud, sideTitle } from './hud.js';

const S = 2.2;
const at = i => [((i % 3) - 1) * S, (Math.floor(i / 3) - 1) * S];
const COLORS = { x: '#ff3b4e', o: '#2f7bff' };

export default class TicTacToeView extends BaseView {
  static hud(s, ui) {
    const names = { x: `✖ ${ui.t('t3.x')}`, o: `◯ ${ui.t('t3.o')}` };
    return { chips: sidesHud(s, ui, names, p => `${s.wins[p.side]} ${ui.t('t3.wins')}`), score: `<div class="ppscore"><div class="ppside"><span>✖</span><b>${s.wins.x}</b></div><div class="ppside"><span>◯</span><b>${s.wins.o}</b></div><div class="sub">${ui.t('t3.game', { n: s.game })}</div></div>` };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { x: ui.t('t3.x'), o: ui.t('t3.o') }); }

  constructor(engine) {
    super(engine, { felt: '#25204a' });
    this.camBase = { dist: 9, height: 13, angle: 0 };
    this.camTarget.set(0, 0, 0.4);
    const wood = new THREE.MeshStandardMaterial({ color: '#c58b4f', roughness: 0.45 });
    const board = new THREE.Mesh(new RoundedBoxGeometry(7.4, 0.5, 7.4, 4, 0.2), wood);
    board.position.y = 0.25; board.castShadow = board.receiveShadow = true; this.scene.add(board);
    const groove = new THREE.MeshStandardMaterial({ color: '#6b4222', roughness: 0.7 });
    for (const k of [-1, 1]) for (const rot of [0, 1]) {
      const g = new THREE.Mesh(new THREE.BoxGeometry(rot ? 0.12 : 6.8, 0.04, rot ? 6.8 : 0.12), groove);
      g.position.set(rot ? k * S / 2 : 0, 0.51, rot ? 0 : k * S / 2); this.scene.add(g);
    }
    this.pieces = new Array(9).fill(null);
    this.game = -1;
  }

  piece(side) {
    const mat = plastic(COLORS[side]);
    if (side === 'o') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.2, 20, 48), mat); m.rotation.x = Math.PI / 2; m.castShadow = true; const g = new THREE.Group(); g.add(m); return g; }
    const g = new THREE.Group();
    for (const r of [1, -1]) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.4, 0.42, 3, 0.12), mat); b.rotation.y = r * Math.PI / 4; b.castShadow = true; g.add(b); }
    return g;
  }

  setState(s) {
    if (s.game !== this.game) { this.game = s.game; for (const p of this.pieces) if (p) this.scene.remove(p); this.pieces.fill(null); }
    s.board.forEach((v, i) => {
      if (!v || this.pieces[i]) return;
      const p = this.piece(v), [x, z] = at(i);
      p.position.set(x, 3, z); this.scene.add(p); this.pieces[i] = p;
      animate(this.isGame ? 360 : 1, e => { p.position.y = 3 - e * 2.3; }, { easing: ease.out });
    });
    this.line = s.line;
  }
  frame(dt, t) {
    this.pieces.forEach((p, i) => { if (p) { const win = this.line?.includes(i); p.position.y = win ? 0.85 + Math.sin(t * 5 + i) * 0.12 : Math.min(p.position.y, 3); p.rotation.y = win ? t * 2 : 0; } });
  }
  demo() {
    this.setState({ game: 1, board: ['x', 'o', null, null, 'x', null, 'o', null, 'x'], line: null });
    this.camBase = { dist: 7, height: 9, angle: 0.4 };
  }
}
