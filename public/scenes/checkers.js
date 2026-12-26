// Checkers: classic wooden board, ridged discs that hop along their path and stack into kings.
import { THREE, BaseView, plastic, hop, animate, latheFromPoints } from './common.js';
import { squareBoard, marker } from './boardkit.js';
import { sidesHud, sideTitle } from './hud.js';

const CELL = 1.25;
const COL = { w: '#f3ead7', b: '#a3172a' };
let pieceGeo;

export default class CheckersView extends BaseView {
  static hud(s, ui) {
    return { chips: sidesHud(s, ui, { w: `⚪ ${ui.t('whiteS')}`, b: `🔴 ${ui.t('ck.reds')}` }, p => `${s.count[p.side]} ${ui.t('ck.pieces')}`) };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { w: ui.t('whiteS'), b: ui.t('ck.reds') }); }

  constructor(engine) {
    super(engine, { felt: '#203a2c' });
    this.camBase = { dist: 13, height: 14, angle: 0 };
    this.board = squareBoard(this.scene, { n: 8, cell: CELL, light: '#efdcb6', dark: '#4b2a16' });
    pieceGeo ||= Object.assign(latheFromPoints([[0, 0], [0.5, 0], [0.52, 0.04], [0.52, 0.16], [0.46, 0.2], [0.42, 0.2], [0.42, 0.24], [0, 0.24]], 48), { userData: { shared: true } });
    this.pieces = new Map(); // id -> { mesh, crown }
    this.lastFrom = marker(this.scene, CELL); this.lastTo = marker(this.scene, CELL, '#7cf0a0');
    this.moveId = -1;
    this.queue = Promise.resolve();
  }

  makePiece(p) {
    const g = new THREE.Group();
    const mat = plastic(COL[p.s], { roughness: 0.35 });
    const a = new THREE.Mesh(pieceGeo, mat); a.castShadow = true; g.add(a);
    const crown = new THREE.Mesh(pieceGeo, mat); crown.position.y = 0.24; crown.castShadow = true; crown.visible = p.k; g.add(crown);
    this.scene.add(g);
    return { mesh: g, crown, king: p.k };
  }
  at(i) { return this.board.pos(i >> 3, i & 7); }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  async apply(s) {
    const seen = new Set();
    const animateMove = s.last && s.moveId !== this.moveId && this.pieces.has(s.last.id);
    if (animateMove) {
      this.moveId = s.moveId;
      const pc = this.pieces.get(s.last.id), path = s.last.path;
      for (let k = 1; k < path.length; k++) {
        await hop(pc.mesh, this.at(path[k]), { height: s.last.caps.length ? 1 : 0.45, duration: 320 });
        // pieces jumped over vanish as we pass them
        const capSq = s.last.caps[k - 1];
        if (capSq != null) for (const [id, other] of this.pieces) {
          if (id === s.last.id) continue;
          if (other.mesh.position.distanceTo(this.at(capSq)) < 0.1) {
            const m = other.mesh; this.pieces.delete(id);
            animate(300, e => { m.scale.setScalar(1 - e); m.position.y = this.board.surface + e * 0.8; }).then(() => this.scene.remove(m));
          }
        }
      }
    } else if (s.last) this.moveId = s.moveId;
    // sync every piece with the board
    s.board.forEach((p, i) => {
      if (!p) return;
      seen.add(p.id);
      let pc = this.pieces.get(p.id);
      if (!pc) { pc = this.makePiece(p); this.pieces.set(p.id, pc); pc.mesh.position.copy(this.at(i)); }
      else if (pc.mesh.position.distanceTo(this.at(i)) > 0.05) pc.mesh.position.copy(this.at(i));
      if (p.k && !pc.king) { pc.king = true; pc.crown.visible = true; pc.crown.scale.setScalar(0.01); animate(400, e => pc.crown.scale.setScalar(e), { easing: t => 1 - (1 - t) ** 3 }); }
      if (!p.k) { pc.king = false; pc.crown.visible = false; }
    });
    for (const [id, pc] of this.pieces) if (!seen.has(id)) { this.scene.remove(pc.mesh); this.pieces.delete(id); }
    for (const [m, i] of [[this.lastFrom, s.last?.from], [this.lastTo, s.last?.to]]) {
      m.visible = i != null; if (i != null) { m.position.copy(this.at(i)); m.position.y += 0.01; }
    }
  }

  demo() {
    const b = new Array(64).fill(null); let id = 0;
    const put = (r, c, s, k = false) => { b[r * 8 + c] = { id: id++, s, k }; };
    [[0, 1], [0, 5], [1, 2], [1, 6], [2, 1], [2, 3], [3, 4], [1, 0]].forEach(([r, c]) => put(r, c, 'w'));
    [[7, 0], [7, 4], [6, 1], [6, 5], [5, 2], [5, 6], [4, 5]].forEach(([r, c]) => put(r, c, 'b'));
    put(4, 1, 'w', true);
    this.apply({ board: b, last: null });
    this.camBase = { dist: 11, height: 9, angle: -0.5 };
  }
}
