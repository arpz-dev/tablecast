import { THREE, BaseView, canvasTex, RoundedBoxGeometry, hop, animate, labelSprite, ease } from './common.js';

const W = 1, L = 2, H = 0.28, GAP = 0.06, MAXX = 6.6, ROW = 2.3;
const PIP = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const geo = new RoundedBoxGeometry(W, H, L, 3, 0.08); geo.userData.shared = true;
const ivory = new THREE.MeshPhysicalMaterial({ color: '#f7f3e8', roughness: 0.32, clearcoat: 0.7 }); ivory.userData.shared = true;
const back = new THREE.MeshPhysicalMaterial({ color: '#1d1840', roughness: 0.35, clearcoat: 0.7 }); back.userData.shared = true;
const faceCache = new Map();
function faceMat(a, b) {
  const key = a + '' + b;
  if (!faceCache.has(key)) {
    const tex = canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b8b2a0'; g.fillRect(12, h / 2 - 3, w - 24, 6);
      g.fillStyle = '#c9a43b'; g.beginPath(); g.arc(w / 2, h / 2, 7, 0, Math.PI * 2); g.fill();
      [[a, h * 0.25], [b, h * 0.75]].forEach(([n, cy]) => {
        for (const [x, y] of PIP[n]) {
          g.fillStyle = '#15122b'; g.beginPath(); g.arc(w / 2 + x * w * 0.27, cy + y * w * 0.27, w * 0.085, 0, Math.PI * 2); g.fill();
        }
      });
    });
    const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.32, clearcoat: 0.7 }); m.userData.shared = true;
    faceCache.set(key, m);
  }
  return faceCache.get(key);
}
// caras: +x,-x,+y,-y,+z,-z — la superior (+y) muestra la ficha; "a" queda hacia -z
const tileMats = (a, b) => [ivory, ivory, faceMat(a, b), back, ivory, ivory];
const hiddenMats = [ivory, ivory, back, back, ivory, ivory];

// Calcula posición y rotación de cada ficha de la cadena (forma de serpiente)
function layoutChain(root, left, right) {
  const out = [];
  if (!root) return out;
  const rootDouble = root.a === root.b;
  out.push({ id: root.id, a: root.a, b: root.b, x: 0, z: 0, rot: rootDouble ? 0 : Math.PI / 2 });
  const half = rootDouble ? W / 2 : L / 2;
  for (const [arm, dir0, side] of [[right, 1, -1], [left, -1, 1]]) {
    let dir = dir0, x = dir * (half + GAP), z = 0;
    for (const t of arm) {
      const dbl = t.inner === t.outer;
      const len = dbl ? W : L;
      if (Math.abs(x + dir * len) > MAXX) {
        // esquina: ficha en vertical que enlaza con la siguiente fila
        out.push({ id: t.id, a: t.inner, b: t.outer, x: x + dir * W / 2, z: z + side * ROW / 2, rot: side === 1 ? 0 : Math.PI });
        z += side * ROW; dir = -dir; x += dir * GAP;
        continue;
      }
      const cx = x + dir * len / 2;
      out.push({ id: t.id, a: t.inner, b: t.outer, x: cx, z, rot: dbl ? 0 : dir * Math.PI / 2 });
      x += dir * (len + GAP);
    }
  }
  return out;
}

export default class DominoView extends BaseView {
  constructor(engine) {
    super(engine, { felt: '#0f5a3c', tableRadius: 16 });
    this.camBase = { dist: 15, height: 19, angle: 0 };
    this.tiles = new Map();     // id -> mesh en la mesa
    this.hands = [];            // por jugador, fichas de espaldas
    this.labels = [];
    this.queue = Promise.resolve();
    this.playId = -1; this.key = '';
    this.surface = this.tableTop;
  }

  seatPos(i, n) {
    const ang = n === 2 ? [0, Math.PI][i] : n === 3 ? [0, Math.PI * 0.6, -Math.PI * 0.6][i] : [0, Math.PI / 2, Math.PI, -Math.PI / 2][i];
    return { ang, x: Math.sin(ang) * 9, z: Math.cos(ang) * 9 };
  }

  setupPlayers(players) {
    const key = players.map(p => p.id).join();
    if (key === this.key) return;
    this.key = key;
    for (const l of this.labels) this.scene.remove(l);
    this.labels = [];
    players.forEach((p, i) => {
      const s = this.seatPos(i, players.length);
      const lab = labelSprite(`${p.avatar || ''} ${p.name}`, { border: p.color, size: 0.75 });
      lab.position.set(Math.sin(s.ang) * 10.8, 2.6, Math.cos(s.ang) * 10.8);
      this.scene.add(lab); this.labels.push(lab);
    });
  }

  syncHands(players, reveal) {
    players.forEach((p, i) => {
      const n = reveal && p.hand ? p.hand.length : p.count;
      if (!this.hands[i]) this.hands[i] = [];
      const arr = this.hands[i];
      while (arr.length > n) this.scene.remove(arr.pop());
      while (arr.length < n) { const m = new THREE.Mesh(geo, hiddenMats); m.castShadow = true; this.scene.add(m); arr.push(m); }
      const s = this.seatPos(i, players.length);
      arr.forEach((m, k) => {
        const off = (k - (n - 1) / 2) * (W + 0.12);
        const px = s.x + Math.cos(s.ang) * off, pz = s.z - Math.sin(s.ang) * off;
        if (reveal && p.hand) {
          const t = p.hand[k];
          m.material = tileMats(t.a, t.b);
          m.position.set(px, this.surface + H / 2, pz);
          m.rotation.set(0, s.ang + Math.PI, 0);
        } else {
          m.material = hiddenMats;
          m.position.set(px, this.surface + L / 2, pz);
          m.rotation.order = 'YXZ'; m.rotation.set(Math.PI / 2 - 0.12, s.ang, 0);
        }
      });
    });
  }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  async apply(state) {
    this.setupPlayers(state.players);
    // nueva ronda: limpiar mesa
    const ids = new Set([state.root?.id, ...state.left.map(t => t.id), ...state.right.map(t => t.id)].filter(x => x != null));
    for (const [id, m] of this.tiles) if (!ids.has(id)) { this.scene.remove(m); this.tiles.delete(id); }
    const layout = layoutChain(state.root, state.left, state.right);
    const anims = [];
    for (const t of layout) {
      const target = new THREE.Vector3(t.x, this.surface + H / 2, t.z);
      let m = this.tiles.get(t.id);
      if (!m) {
        m = new THREE.Mesh(geo, tileMats(t.a, t.b)); m.castShadow = true; m.receiveShadow = true;
        const lp = state.lastPlay;
        const seat = lp && lp.id === t.id ? lp.pi : 0;
        const s = this.seatPos(seat, state.players.length);
        m.position.set(s.x, this.surface + 1.5, s.z);
        m.rotation.set(0, t.rot + Math.PI, 0);
        this.scene.add(m); this.tiles.set(t.id, m);
        const r0 = t.rot + Math.PI * 1.5;
        anims.push(hop(m, target, { height: 2.2, duration: 650 }));
        anims.push(animate(650, e => { m.rotation.y = r0 + (t.rot - r0) * e; }));
      } else if (m.position.distanceTo(target) > 0.01 || Math.abs(m.rotation.y - t.rot) > 0.01) {
        const r0 = m.rotation.y;
        anims.push(hop(m, target, { height: 0.3, duration: 300 }));
        anims.push(animate(300, e => { m.rotation.y = r0 + (t.rot - r0) * e; }));
      }
    }
    this.syncHands(state.players, state.phase !== 'play');
    await Promise.all(anims);
    // centrar la cámara en la cadena
    if (layout.length) {
      const zs = layout.map(t => t.z);
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const from = this.camTarget.z;
      animate(600, e => { this.camTarget.z = from + (cz * 0.5 - from) * e; });
    }
  }

  demo() {
    const root = { id: 66, a: 6, b: 6 };
    const right = [{ id: 46, inner: 6, outer: 4 }, { id: 24, inner: 4, outer: 2 }, { id: 22, inner: 2, outer: 2 }, { id: 25, inner: 2, outer: 5 }];
    const left = [{ id: 36, inner: 6, outer: 3 }, { id: 13, inner: 3, outer: 1 }, { id: 15, inner: 1, outer: 5 }];
    for (const t of layoutChain(root, left, right)) {
      const m = new THREE.Mesh(geo, tileMats(t.a, t.b)); m.castShadow = true;
      m.position.set(t.x, this.surface + H / 2, t.z); m.rotation.y = t.rot; this.scene.add(m);
    }
    const hand = [[0, 4], [3, 3], [5, 6], [1, 2], [0, 0]];
    hand.forEach(([a, b], k) => {
      const m = new THREE.Mesh(geo, tileMats(a, b)); m.castShadow = true;
      m.position.set((k - 2) * 1.35, this.surface + L / 2 - 0.05, 5.2);
      m.rotation.set(-1.1, 0, 0); this.scene.add(m);
    });
    this.autoOrbit = 0.05;
    this.camBase = { dist: 13, height: 11, angle: 0.3 };
    this.camTarget.set(0, 0, 1);
  }
}
