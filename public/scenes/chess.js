import { THREE, BaseView, canvasTex, woodTexture, hop, animate, latheFromPoints, ease } from './common.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const S = 1.3;           // square size
const SCALE = 1.05;
const base = [[0, 0], [0.44, 0], [0.45, 0.06], [0.4, 0.12], [0.33, 0.16], [0.3, 0.2]];
const PROFILES = {
  P: [...base, [0.17, 0.32], [0.13, 0.55], [0.23, 0.6], [0.23, 0.64], [0.13, 0.68], [0.2, 0.76], [0.22, 0.86], [0.18, 0.96], [0.1, 1.02], [0, 1.04]],
  R: [...base, [0.26, 0.3], [0.24, 0.9], [0.32, 0.95], [0.33, 1.2], [0.25, 1.2], [0.25, 1.12], [0, 1.12]],
  B: [...base, [0.18, 0.34], [0.14, 0.8], [0.25, 0.85], [0.25, 0.9], [0.15, 0.94], [0.22, 1.08], [0.21, 1.22], [0.13, 1.36], [0.05, 1.42], [0.08, 1.47], [0.06, 1.52], [0, 1.53]],
  Q: [...base, [0.2, 0.36], [0.15, 1.0], [0.3, 1.06], [0.3, 1.1], [0.18, 1.14], [0.22, 1.2], [0.33, 1.45], [0.22, 1.47], [0.13, 1.55], [0.09, 1.62], [0, 1.64]],
  K: [...base, [0.2, 0.36], [0.16, 1.05], [0.31, 1.1], [0.31, 1.14], [0.2, 1.18], [0.27, 1.45], [0.27, 1.5], [0, 1.52]],
  N: [...base, [0.28, 0.3], [0.27, 0.42], [0, 0.42]],
};
const geoCache = {};
function pieceGeo(t) {
  if (geoCache[t]) return geoCache[t];
  let g = latheFromPoints(PROFILES[t], 48);
  if (t === 'K') {
    const v = new THREE.BoxGeometry(0.08, 0.34, 0.08); v.translate(0, 1.66, 0);
    const h = new THREE.BoxGeometry(0.26, 0.08, 0.08); h.translate(0, 1.7, 0);
    g = mergeGeometries([g.toNonIndexed(), v.toNonIndexed(), h.toNonIndexed()]);
  }
  if (t === 'Q') {
    const parts = [g.toNonIndexed()];
    for (let i = 0; i < 8; i++) { const b = new THREE.SphereGeometry(0.045, 10, 8); const a = i / 8 * Math.PI * 2; b.translate(Math.cos(a) * 0.3, 1.48, Math.sin(a) * 0.3); parts.push(b.toNonIndexed()); }
    const top = new THREE.SphereGeometry(0.075, 14, 10); top.translate(0, 1.7, 0); parts.push(top.toNonIndexed());
    g = mergeGeometries(parts);
  }
  if (t === 'R') {
    const parts = [g.toNonIndexed()];
    for (let i = 0; i < 6; i++) { const b = new THREE.BoxGeometry(0.1, 0.14, 0.1); const a = i / 6 * Math.PI * 2; b.rotateY(-a); b.translate(Math.cos(a) * 0.29, 1.27, Math.sin(a) * 0.29); parts.push(b.toNonIndexed()); }
    g = mergeGeometries(parts);
  }
  if (t === 'N') {
    const sh = new THREE.Shape();
    const pts = [[-0.25, 0], [0.28, 0], [0.24, 0.35], [0.12, 0.62], [0.32, 0.6], [0.4, 0.68], [0.38, 0.8], [0.2, 0.98], [0.0, 1.12], [-0.04, 1.24], [-0.12, 1.12], [-0.28, 0.98], [-0.32, 0.7], [-0.3, 0.35]];
    sh.moveTo(...pts[0]); pts.slice(1).forEach(p => sh.lineTo(...p)); sh.closePath();
    const head = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 4 });
    head.translate(0, 0.32, -0.15);
    head.rotateY(Math.PI / 2);
    g = mergeGeometries([g.toNonIndexed(), head.toNonIndexed()]);
  }
  g.computeVertexNormals();
  g.scale(SCALE, SCALE, SCALE);
  g.userData.shared = true;
  return (geoCache[t] = g);
}
const mats = {
  w: new THREE.MeshPhysicalMaterial({ color: '#f1e7d0', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.1, sheen: 0.2 }),
  b: new THREE.MeshPhysicalMaterial({ color: '#23202e', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.1 }),
};
mats.w.userData.shared = mats.b.userData.shared = true;

function boardTex() {
  return canvasTex(2048, 2048, (g, w) => {
    const m = 120, s = (w - 2 * m) / 8;
    g.fillStyle = '#3a2112'; g.fillRect(0, 0, w, w);
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const light = (r + f) % 2 === 1;
      g.fillStyle = light ? '#ead6b0' : '#8a5530';
      g.fillRect(m + f * s, m + (7 - r) * s, s, s);
      // wood grain
      for (let k = 0; k < 6; k++) {
        g.strokeStyle = light ? 'rgba(160,110,60,0.12)' : 'rgba(40,20,5,0.18)'; g.lineWidth = 2;
        g.beginPath(); const y = m + (7 - r) * s + Math.random() * s;
        g.moveTo(m + f * s, y); g.bezierCurveTo(m + f * s + s / 3, y + 8, m + f * s + 2 * s / 3, y - 8, m + (f + 1) * s, y + 3); g.stroke();
      }
    }
    g.strokeStyle = '#c9a25a'; g.lineWidth = 8; g.strokeRect(m - 6, m - 6, w - 2 * m + 12, w - 2 * m + 12);
    g.fillStyle = '#e8c98a'; g.font = '600 56px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      g.fillText('abcdefgh'[i], m + i * s + s / 2, w - m / 2);
      g.fillText(String(i + 1), m / 2, m + (7 - i) * s + s / 2);
    }
  });
}

export default class ChessView extends BaseView {
  constructor(engine) {
    super(engine, { felt: '#2a1840' });
    this.camBase = { dist: 13, height: 13.5, angle: 0 };
    const side = new THREE.MeshStandardMaterial({ map: woodTexture('#4a2a16'), roughness: 0.45 });
    const top = new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.35, metalness: 0.02 });
    const size = 8 * S * 2048 / (2048 - 240);
    const board = new THREE.Mesh(new THREE.BoxGeometry(size, 0.5, size), [side, side, top, side, side, side]);
    board.position.y = this.tableTop + 0.25; board.receiveShadow = board.castShadow = true;
    this.scene.add(board);
    this.surface = this.tableTop + 0.5;
    this.meshes = new Map();
    this.queue = Promise.resolve();
    this.moveId = -1;
    const hl = (color, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; this.scene.add(m); return m; };
    this.hlFrom = hl('#ffd84a', 0.35); this.hlTo = hl('#ffd84a', 0.5); this.hlCheck = hl('#ff2d4a', 0.6);
    this.capCount = { w: 0, b: 0 };
  }

  sqPos(s, dy = 0) { const f = s & 7, r = s >> 3; return new THREE.Vector3((f - 3.5) * S, this.surface + dy, (3.5 - r) * S); }

  makePiece(p) {
    const m = new THREE.Mesh(pieceGeo(p.t), mats[p.c]);
    m.castShadow = true; m.receiveShadow = true;
    m.rotation.y = p.c === 'w' ? 0 : Math.PI;
    m.userData = { t: p.t, c: p.c };
    this.scene.add(m);
    return m;
  }

  trayPos(c) {
    // captured pieces sit beside the board
    const i = this.capCount[c]++;
    const x = (c === 'w' ? 1 : -1) * (6.6 + Math.floor(i / 8) * 0.9);
    const z = (c === 'w' ? -1 : 1) * ((i % 8) - 3.5) * 0.95;
    return new THREE.Vector3(x, this.tableTop, z);
  }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  async apply(state, instant = false) {
    const seen = new Set(), anims = [];
    state.board.forEach((p, s) => {
      if (!p) return;
      seen.add(p.id);
      let m = this.meshes.get(p.id);
      const target = this.sqPos(s);
      if (!m) { m = this.makePiece(p); m.position.copy(target); this.meshes.set(p.id, m); m.userData.sq = s; return; }
      if (m.userData.t !== p.t) { m.geometry = pieceGeo(p.t); m.userData.t = p.t; }
      if (m.userData.sq !== s) {
        const knight = p.t === 'N';
        const dist = m.position.distanceTo(target);
        m.userData.sq = s;
        if (instant) m.position.copy(target);
        else anims.push(hop(m, target, { height: knight ? 1.2 : 0.35 + dist * 0.05, duration: 380 + dist * 40 }));
      }
    });
    for (const [id, m] of this.meshes) if (!seen.has(id) && !m.userData.captured) {
      m.userData.captured = true;
      const tp = this.trayPos(m.userData.c);
      if (instant) m.position.copy(tp);
      else anims.push(hop(m, tp, { height: 2.5, duration: 700, delay: 250 }));
    }
    const lm = state.lastMove;
    this.hlFrom.visible = this.hlTo.visible = !!lm;
    if (lm) { this.hlFrom.position.copy(this.sqPos(lm.from, 0.005)); this.hlTo.position.copy(this.sqPos(lm.to, 0.005)); }
    this.hlCheck.visible = state.checkSq >= 0;
    if (state.checkSq >= 0) this.hlCheck.position.copy(this.sqPos(state.checkSq, 0.008));
    await Promise.all(anims);
  }

  frame(dt, t) {
    if (this.hlCheck.visible) this.hlCheck.material.opacity = 0.4 + Math.sin(t * 6) * 0.25;
  }

  demo() {
    const back = 'RNBQKBNR', board = new Array(64).fill(null); let id = 0;
    for (let f = 0; f < 8; f++) {
      board[f] = { id: id++, c: 'w', t: back[f] }; board[8 + f] = { id: id++, c: 'w', t: 'P' };
      board[48 + f] = { id: id++, c: 'b', t: 'P' }; board[56 + f] = { id: id++, c: 'b', t: back[f] };
    }
    const mv = (a, b) => { board[b] = board[a]; board[a] = null; };
    mv(12, 28); mv(52, 36); mv(6, 21); mv(57, 42); mv(5, 33);
    this.apply({ board, lastMove: { from: 5, to: 33 }, checkSq: -1 }, true);
    this.autoOrbit = 0.06;
    this.camBase = { dist: 10, height: 8, angle: 0.6 };
  }
}
