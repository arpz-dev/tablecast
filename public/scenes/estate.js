// City for Sale: a square board printed with 24 squares (coloured plots, luck stars, the four corners), chunky pawns
// that hop round it, a coloured marker on every plot that has an owner and little houses on the built ones.
import { THREE, BaseView, canvasTex, plastic, hop, Die, RoundedBoxGeometry } from './common.js';
import { turnHud, flash } from './hud.js';
import { BOARD, GROUPS } from '../games/estate.js';

const HALF = 5.1, STEP = 1.7;
export function squareAt(i) {
  const side = Math.floor(i / 6), k = i % 6, d = k * STEP;
  return [[HALF - d, HALF], [-HALF, HALF - d], [-HALF + d, -HALF], [HALF, -HALF + d]][side];
}
const ICON = { start: '🏁', rest: '☕', park: '🏦', tax: '💸', luck: '⭐' };

function boardTex() {
  return canvasTex(1024, 1024, (g, w) => {
    const s = w / 12.6, P = v => (v + 6.3) * s;
    g.fillStyle = '#e9f5ec'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#123a2a'; g.fillRect(P(-4.25), P(-4.25), 8.5 * s, 8.5 * s);
    g.fillStyle = '#e9f5ec'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 110px Inter, system-ui, sans-serif'; g.fillText('🏙️', w / 2, w / 2 - 40);
    g.font = '900 40px Inter, system-ui, sans-serif'; g.fillText('$ $ $', w / 2, w / 2 + 70);
    BOARD.forEach((sq, i) => {
      const [x, z] = squareAt(i), cx = P(x), cy = P(z), half = STEP * s / 2 - 3;
      g.fillStyle = '#fff'; g.fillRect(cx - half, cy - half, half * 2, half * 2);
      g.strokeStyle = '#1f2937'; g.lineWidth = 3; g.strokeRect(cx - half, cy - half, half * 2, half * 2);
      g.fillStyle = '#111';
      if (sq.t === 'plot') {
        g.fillStyle = GROUPS[sq.g]; const band = half * 0.7;
        const side = Math.floor(i / 6);
        // the colour band faces the middle of the board
        if (side === 0) g.fillRect(cx - half, cy - half, half * 2, band); else if (side === 1) g.fillRect(cx + half - band, cy - half, band, half * 2);
        else if (side === 2) g.fillRect(cx - half, cy + half - band, half * 2, band); else g.fillRect(cx - half, cy - half, band, half * 2);
        g.fillStyle = '#111'; g.font = '800 30px Inter, system-ui, sans-serif'; g.fillText(sq.price, cx, cy + (side === 2 ? -14 : side === 0 ? 18 : 0) + 2);
      } else { g.font = `${i % 6 ? 54 : 70}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; g.fillText(ICON[sq.t], cx, cy + 4); }
    });
  });
}

export default class EstateView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => p.out ? '💸' : `💰 ${p.money}`), score: `<div class="ppscore"><div class="ppside"><span>🏦</span><b>${s.pot}</b></div><div class="ppside"><span>⟳</span><b>${s.round}/${s.rounds}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#1b4d3e' });
    this.camBase = { dist: 11, height: 15, angle: 0 };
    const board = new THREE.Mesh(new RoundedBoxGeometry(12.6, 0.3, 12.6, 2, 0.1), [0, 1, 2, 3, 4, 5].map(k => k === 2 ? new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: '#d9e8dd' })));
    board.position.y = 0.15; board.receiveShadow = true; this.scene.add(board);
    this.marks = BOARD.map((sq, i) => {
      if (sq.t !== 'plot') return null;
      const [x, z] = squareAt(i), g = new THREE.Group(); g.position.set(x, 0.32, z); this.scene.add(g);
      const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20), plastic('#fff')); flag.position.set(-0.5, 0, 0.45); flag.visible = false; g.add(flag);
      return { g, flag, houses: [] };
    });
    this.pawns = []; this.dice = [new Die(this.scene, 0.7), new Die(this.scene, 0.7)]; this.dice.forEach((d, k) => d.mesh.position.set(k - 0.5, 0.65, 2)); this.rollId = -1;
  }
  pawn(i, p) {
    if (!this.pawns[i]) {
      const g = new THREE.Group(), m = plastic(p.color);
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.75, 20), m); body.position.y = 0.38; body.castShadow = true; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m); head.position.y = 0.85; head.castShadow = true; g.add(head);
      this.scene.add(g); this.pawns[i] = { g, pos: -1 };
    }
    return this.pawns[i];
  }
  spot(pos, i, n) { const [x, z] = squareAt(pos), a = (i / n) * Math.PI * 2; return new THREE.Vector3(x + Math.cos(a) * 0.4 * (n > 1), 0.3, z + Math.sin(a) * 0.4 * (n > 1)); }
  setState(s) {
    const n = s.players.length;
    s.players.forEach((p, i) => {
      const w = this.pawn(i, p); w.g.visible = !p.out;
      if (w.pos === p.pos) return;
      const to = this.spot(p.pos, i, n);
      if (this.isGame && w.pos >= 0) {
        // hop square by square along the board
        const path = []; let k = w.pos; while (k !== p.pos && path.length < 24) { k = (k + 1) % 24; path.push(k); }
        if (path.length > 12) path.splice(0, path.length - 1);
        w.pos = p.pos;
        (async () => { for (const q of path) await hop(w.g, this.spot(q, i, n), { height: 0.5, duration: 170 }); })();
      } else { w.g.position.copy(to); w.pos = p.pos; }
    });
    this.marks.forEach((mk, i) => {
      if (!mk) return;
      const o = s.owner[i]; mk.flag.visible = o >= 0; if (o >= 0) mk.flag.material = plastic(s.players[o].color);
      const h = s.houses[i];
      while (mk.houses.length < h) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), plastic('#16a34a')); b.position.set(-0.4 + mk.houses.length * 0.4, 0.17, -0.45); b.castShadow = true; mk.g.add(b); mk.houses.push(b); }
      while (mk.houses.length > h) mk.g.remove(mk.houses.pop());
    });
    if (s.rollId !== this.rollId) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      s.dice.forEach((v, k) => this.dice[k].roll(v, new THREE.Vector3(k * 1.1 - 0.55 + (first ? 0 : Math.random() * 0.4), 0.3, 1.6 + Math.random() * 0.6), first || !this.isGame ? null : new THREE.Vector3(5, 3, 6)));
      if (s.luck && this.isGame && !first) setTimeout(() => flash(this, '⭐', 'gold'), 1200);
    }
  }
  demo() {
    const owner = BOARD.map((sq, i) => sq.t === 'plot' ? [0, 1, -1, 2, -1][i % 5] : -1), houses = BOARD.map((sq, i) => owner[i] === 0 && i % 3 === 0 ? 2 : 0);
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', pos: 3, money: 900 }, { name: 'Leo', color: '#2f7bff', pos: 9, money: 1200 }, { name: 'Mia', color: '#22c55e', pos: 15, money: 700 }], owner, houses, dice: [4, 3], rollId: 1, pot: 200, round: 3, rounds: 20 });
    this.camBase = { dist: 8, height: 11, angle: 0.3 };
  }
}
