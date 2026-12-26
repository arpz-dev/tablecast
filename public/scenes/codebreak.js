// Code breaker: a long decoding board with 10 rows of holes. Guesses appear as coloured pegs,
// small black and white pegs give the answer, and a shield hides the code until the end.
import { THREE, plastic, animate, RoundedBoxGeometry } from './common.js';
import { RaceView } from './race.js';
import { PEGS, TRIES } from '../games/codebreak.js';

export const PEG_COLORS = ['#ff3b4e', '#2f7bff', '#22c55e', '#ffcc00', '#a855f7', '#ff8a00'];
const ROW = 0.78;

export default class CodeBreakView extends RaceView {
  constructor(engine) { super(engine, { felt: '#173b2c' }); this.view = { dist: 6.4, height: 9.6 }; }

  build() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#2a2440', roughness: 0.5 });
    const board = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.35, TRIES * ROW + 2.2, 4, 0.12), wood);
    board.position.set(0, 0.18, -0.2); board.castShadow = board.receiveShadow = true; g.add(board);
    const hole = new THREE.MeshStandardMaterial({ color: '#0e0b1c' });
    for (let r = 0; r < TRIES; r++) {
      const z = this.rowZ(r);
      for (let k = 0; k < PEGS; k++) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), hole); h.rotation.x = -Math.PI / 2; h.position.set(this.pegX(k), 0.356, z); g.add(h); }
      for (let k = 0; k < PEGS; k++) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), hole); h.rotation.x = -Math.PI / 2; h.position.set(1.38 + (k % 2) * 0.24, 0.356, z - 0.12 + Math.floor(k / 2) * 0.24); g.add(h); }
    }
    // the shield over the secret code
    const shield = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.5, 0.75, 3, 0.1), new THREE.MeshStandardMaterial({ color: '#4b3aa8', roughness: 0.35, metalness: 0.3 }));
    shield.position.set(-0.35, 0.6, this.rowZ(-1.15)); shield.castShadow = true; g.add(shield);
    g.userData = { shield, rows: 0, code: null, pegs: [] };
    return g;
  }
  rowZ(r) { return (TRIES - 1) / 2 * ROW - r * ROW + 0.4; }
  pegX(k) { return -1.4 + k * 0.62; }

  peg(color, big = true) {
    const m = new THREE.Mesh(big ? new THREE.SphereGeometry(0.2, 20, 14) : new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12), plastic(color, { roughness: 0.25 }));
    m.castShadow = true;
    return m;
  }

  update(g, p, i, first) {
    const rows = p.b.rows, u = g.userData;
    rows.slice(u.rows).forEach((row, j) => {
      const r = u.rows + j, z = this.rowZ(r), delay = first ? 0 : 1;
      (row.g || [0, 0, 0, 0].map(() => null)).forEach((c, k) => {
        const m = this.peg(c == null ? '#8a8aa0' : PEG_COLORS[c]);
        m.position.set(this.pegX(k), 2, z); g.add(m); u.pegs.push(m);
        animate(260 * delay + 1, e => { m.position.y = 2 - e * 1.55; }, { delay: k * 90 * delay });
      });
      const keys = [...Array(row.black).fill('#111'), ...Array(row.white).fill('#f4f4f4')];
      keys.forEach((c, k) => {
        const m = this.peg(c, false); m.position.set(1.38 + (k % 2) * 0.24, 0.42, z - 0.12 + Math.floor(k / 2) * 0.24); g.add(m); u.pegs.push(m);
        m.scale.setScalar(0.01); animate(200, e => m.scale.setScalar(Math.max(0.01, e)), { delay: 450 * delay + k * 70 });
      });
    });
    u.rows = rows.length;
    // other players' guesses are hidden until they finish: recolour them when revealed
    if (rows.some(r => r.g) && !u.revealed) {
      u.revealed = true;
      let n = 0;
      for (const m of u.pegs) if (m.geometry.type === 'SphereGeometry') { const row = rows[Math.floor(n / PEGS)]; if (row?.g) m.material = plastic(PEG_COLORS[row.g[n % PEGS]], { roughness: 0.25 }); n++; }
    }
    if (p.b.code && !u.code) {
      u.code = p.b.code;
      p.b.code.forEach((c, k) => { const m = this.peg(PEG_COLORS[c]); m.position.set(this.pegX(k), 0.55, this.rowZ(-1.15)); g.add(m); });
      animate(700, e => { u.shield.position.y = 0.6 + e * 1.2; u.shield.rotation.x = -e * 1.2; u.shield.position.z = this.rowZ(-1.15) - e * 0.9; });
    }
  }

  demo() {
    this.ensureBoards(1);
    this.update(this.boards[0].g, { b: { rows: [{ g: [0, 1, 2, 3], black: 1, white: 1 }, { g: [0, 4, 3, 5], black: 2, white: 1 }, { g: [0, 3, 4, 1], black: 2, white: 2 }] } }, 0, true);
    this.camBase = { dist: 5.5, height: 6.5, angle: 0.35 };
  }
}
