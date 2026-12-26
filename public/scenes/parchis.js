import { THREE, BaseView, canvasTex, woodTexture, plastic, Die, hop, animate, latheFromPoints, labelSprite, wait, ease } from './common.js';

const C = 0.8;                         // tamaño de casilla en unidades del mundo
const BOARD = 19 * C;
const CLASSIC = ['#ffcc00', '#2f7bff', '#ff3b4e', '#22c55e'];
const exitOf = arm => 17 * arm + 13;
const rot = ([x, y], k) => { for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [x, y]; };
function trackCell(i) {
  const k = Math.floor(i / 17), j = i % 17;
  const b = j < 8 ? [-1, -2 - j] : j === 8 ? [0, -9] : [1, -9 + (j - 9)];
  return rot(b, k);
}
const corridorCell = (arm, j) => rot([0, -8 + j], arm);
const goalSpot = (arm, k) => rot([(k - 1.5) * 0.5, -0.95], arm);
const homeSpot = (arm, k) => rot([5.5 + (k % 2 ? 1.15 : -1.15), -5.5 + (k < 2 ? -1.15 : 1.15)], arm);
const homeCenter = arm => rot([5.5, -5.5], arm);
const isSafe = i => [3, 8, 13].includes(i % 17);

function boardTexture(armColors) {
  const W = 2048, u = W / 19;
  const P = (x, y) => [(x + 9.5) * u, (9.5 - y) * u];
  return canvasTex(W, W, g => {
    g.fillStyle = '#f6eedd'; g.fillRect(0, 0, W, W);
    // casas en las esquinas
    for (let arm = 0; arm < 4; arm++) {
      const col = armColors[arm];
      const [cx, cy] = P(...homeCenter(arm));
      g.fillStyle = col; g.fillRect(cx - 4 * u, cy - 4 * u, 8 * u, 8 * u);
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.beginPath(); g.arc(cx, cy, 3.3 * u, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 6; g.stroke();
      g.fillStyle = col + '55';
      for (let k = 0; k < 4; k++) { const [x, y] = P(...homeSpot(arm, k)); g.beginPath(); g.arc(x, y, 0.42 * u, 0, Math.PI * 2); g.fill(); }
    }
    // centro: triángulos hacia cada brazo
    const center = [[-1.5, -1.5], [1.5, -1.5]];
    for (let arm = 0; arm < 4; arm++) {
      const [a, b] = center.map(p => P(...rot(p, arm)));
      g.fillStyle = armColors[arm];
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...P(0, 0)); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4; g.stroke();
    }
    const cell = (x, y, fill, stroke = 'rgba(40,30,20,0.55)') => {
      const [px, py] = P(x, y);
      g.fillStyle = fill; g.fillRect(px - u / 2, py - u / 2, u, u);
      g.strokeStyle = stroke; g.lineWidth = 3; g.strokeRect(px - u / 2, py - u / 2, u, u);
    };
    // pasillos
    for (let arm = 0; arm < 4; arm++) for (let j = 0; j < 7; j++) {
      cell(...corridorCell(arm, j), armColors[arm]);
      const [px, py] = P(...corridorCell(arm, j));
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(px, py, u * 0.3, 0, Math.PI * 2); g.fill();
    }
    // recorrido
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 68; i++) {
      const [x, y] = trackCell(i);
      const arm = Math.floor(i / 17), j = i % 17;
      let fill = '#fffaf0';
      if (j === 13) fill = armColors[arm];
      if (j === 8) fill = '#e9dfc8';
      cell(x, y, fill);
      const [px, py] = P(x, y);
      if (isSafe(i)) {
        g.strokeStyle = j === 13 ? 'rgba(255,255,255,0.9)' : 'rgba(60,50,40,0.55)'; g.lineWidth = 6;
        g.beginPath(); g.arc(px, py, u * 0.33, 0, Math.PI * 2); g.stroke();
      }
      const num = ((i - 8 + 68) % 68) || 68;
      g.fillStyle = j === 13 ? 'rgba(255,255,255,0.95)' : 'rgba(60,50,40,0.6)';
      g.font = `600 ${u * 0.26}px Inter, system-ui, sans-serif`;
      g.fillText(num, px, py + u * 0.02);
    }
    g.strokeStyle = '#5a3b1e'; g.lineWidth = 18; g.strokeRect(9, 9, W - 18, W - 18);
  });
}

const tokenGeo = latheFromPoints([[0, 0], [0.27, 0], [0.285, 0.03], [0.285, 0.13], [0.25, 0.17], [0.21, 0.19], [0.12, 0.2], [0.13, 0.24], [0.08, 0.28], [0, 0.29]]);
tokenGeo.userData.shared = true;

export default class ParchisView extends BaseView {
  constructor(engine) {
    super(engine, { felt: '#1b2f5e' });
    this.camBase = { dist: 13.5, height: 19, angle: 0 };
    this.boardMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    const side = new THREE.MeshStandardMaterial({ map: woodTexture('#7a4a25'), roughness: 0.5 });
    this.board = new THREE.Mesh(new THREE.BoxGeometry(BOARD + 0.6, 0.4, BOARD + 0.6), [side, side, this.boardMat, side, side, side]);
    this.board.position.y = this.tableTop + 0.2;
    this.board.receiveShadow = true; this.board.castShadow = true;
    this.scene.add(this.board);
    this.surface = this.tableTop + 0.4;
    this.die = new Die(this.scene, 0.85);
    this.die.mesh.position.set(0, this.surface + 0.43, 0);
    this.pieces = [];
    this.queue = Promise.resolve();
    this.rollId = -1; this.key = '';
    const ringGeo = new THREE.RingGeometry(0.32, 0.42, 32);
    this.ringGeo = ringGeo;
  }

  world([x, y], dy = 0) { return new THREE.Vector3(x * C, this.surface + dy, -y * C); }

  setupPlayers(players) {
    const key = players.map(p => p.arm + p.color).join();
    if (key === this.key) return;
    this.key = key;
    for (const p of this.pieces) { this.scene.remove(p.mesh); this.scene.remove(p.ring); if (p.tag) this.scene.remove(p.tag); }
    this.pieces = [];
    const armColors = ['#a4a8b5', '#a4a8b5', '#a4a8b5', '#a4a8b5'];
    players.forEach(p => { armColors[p.arm] = p.color; });
    this.boardMat.map?.dispose();
    this.boardMat.map = boardTexture(armColors); this.boardMat.needsUpdate = true;
    players.forEach((pl, pi) => {
      for (let k = 0; k < 4; k++) {
        const mesh = new THREE.Mesh(tokenGeo, plastic(pl.color));
        mesh.castShadow = true;
        mesh.position.copy(this.world(homeSpot(pl.arm, k)));
        const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
        ring.rotation.x = -Math.PI / 2; ring.visible = false;
        const tag = labelSprite(String(k + 1), { bg: 'rgba(255,255,255,0.95)', color: '#14122e', size: 0.55 });
        tag.scale.set(1.6, 0.4, 1); tag.visible = false;
        this.scene.add(mesh, ring, tag);
        this.pieces.push({ pi, k, arm: pl.arm, p: -1, mesh, ring, tag });
      }
    });
  }

  posFor(arm, p, k) {
    if (p === -1) return homeSpot(arm, k);
    if (p === 71) return goalSpot(arm, k);
    if (p >= 64) return corridorCell(arm, p - 64);
    return trackCell((exitOf(arm) + p) % 68);
  }

  // posiciones finales con separación cuando hay dos fichas en la misma casilla
  layout(state) {
    const groups = new Map(), out = new Map();
    state.players.forEach((pl, pi) => pl.pieces.forEach((p, k) => {
      const g = this.posFor(pl.arm, p, k);
      const key = p === -1 || p === 71 ? `${pi}-${k}-${p}` : g.join(',');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ pi, k, g });
    }));
    for (const list of groups.values()) list.forEach((it, idx) => {
      const off = list.length > 1 ? (idx === 0 ? -0.21 : 0.21) : 0;
      const v = this.world(it.g); v.x += off; v.z += off;
      out.set(it.pi * 4 + it.k, v);
    });
    return out;
  }

  async apply(state) {
    this.setupPlayers(state.players);
    this.state = state;
    if (state.rollId !== this.rollId && state.die) {
      this.rollId = state.rollId;
      const pl = state.players[state.turn] || state.players[0];
      const hc = homeCenter(pl.arm);
      const target = this.world([hc[0] * 0.38, hc[1] * 0.38]);
      const from = this.world([hc[0] * 1.6, hc[1] * 1.6], 2);
      this.hideHints();
      await this.die.roll(state.die, target, from);
    }
    const targets = this.layout(state);
    const moves = [];
    for (const pc of this.pieces) {
      const np = state.players[pc.pi].pieces[pc.k];
      const final = targets.get(pc.pi * 4 + pc.k);
      if (np === pc.p) { if (final.distanceTo(pc.mesh.position) > 0.01) moves.push(hop(pc.mesh, final, { height: 0.15, duration: 200 })); continue; }
      const old = pc.p; pc.p = np;
      if (old >= 0 && np > old && np - old <= 20) {
        moves.push((async () => {
          for (let q = old + 1; q < np; q++) await hop(pc.mesh, this.world(this.posFor(pc.arm, q, pc.k)), { height: 0.45, duration: 150 });
          await hop(pc.mesh, final, { height: 0.45, duration: 180 });
        })());
      } else {
        moves.push(hop(pc.mesh, final, { height: np === -1 ? 3 : 1.2, duration: np === -1 ? 700 : 450, delay: np === -1 ? 350 : 0 }));
      }
    }
    await Promise.all(moves);
    this.showHints(state);
  }

  hideHints() { for (const pc of this.pieces) { pc.ring.visible = false; pc.tag.visible = false; } }
  showHints(state) {
    this.hideHints();
    if (!(state.phase === 'move' || state.phase === 'bonus') || state.over) return;
    for (const k of state.movable || []) {
      const pc = this.pieces[state.turn * 4 + k]; if (!pc) continue;
      pc.ring.visible = true; pc.ring.material.color.set(state.players[state.turn].color);
      pc.tag.visible = true;
    }
  }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  tick(dt, t) {
    super.tick(dt, t);
    for (const pc of this.pieces) {
      if (pc.ring.visible) {
        pc.ring.position.set(pc.mesh.position.x, this.surface + 0.02, pc.mesh.position.z);
        const s = 1 + Math.sin(t * 5) * 0.12; pc.ring.scale.set(s, s, s);
        pc.tag.position.set(pc.mesh.position.x, pc.mesh.position.y + 0.85 + Math.sin(t * 4) * 0.06, pc.mesh.position.z);
      }
    }
  }

  demo() {
    const players = CLASSIC.map((color, i) => ({ color, arm: i, pieces: [-1, -1, -1, -1] }));
    players[0].pieces = [5, 22, -1, 66]; players[1].pieces = [12, 40, -1, -1];
    players[2].pieces = [30, 3, 71, -1]; players[3].pieces = [-1, 51, 18, -1];
    this.setupPlayers(players);
    const targets = this.layout({ players });
    for (const pc of this.pieces) { pc.p = players[pc.pi].pieces[pc.k]; pc.mesh.position.copy(targets.get(pc.pi * 4 + pc.k)); }
    this.die.mesh.position.set(1.2, this.surface + 0.43, 1.6);
    this.die.mesh.rotation.set(0, 0.5, 0);
    this.autoOrbit = 0.05;
    this.camBase = { dist: 15, height: 15, angle: 0.5 };
  }
}
