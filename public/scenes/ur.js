// The Royal Game of Ur: an inlaid board of 20 squares with rosettes, white and black pieces and four pyramid dice.
import { THREE, BaseView, plastic, hop, animate, canvasTex, RoundedBoxGeometry } from './common.js';
import { sidesHud, sideTitle } from './hud.js';
import { cell, END, ROSETTES, PIECES } from '../games/ur.js';

const S = 1.5;
const xz = (c, r) => [(c - 3.5) * S, (1 - r) * S];
const COLORS = { a: '#f2e8d0', b: '#2b2333' };
const out = side => side === 'a' ? 1 : -1;

function tileTex(kind) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#2a5d9c'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, w - 16);
    if (kind === 'rosette') {
      g.translate(w / 2, w / 2);
      for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillStyle = k % 2 ? '#c0392b' : '#2a5d9c'; g.beginPath(); g.ellipse(0, -w * 0.22, w * 0.09, w * 0.2, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#f5c542'; g.beginPath(); g.arc(0, 0, w * 0.1, 0, Math.PI * 2); g.fill();
    } else if (kind === 'eyes') {
      for (const [x, y] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7], [0.5, 0.5]]) { g.fillStyle = '#2a5d9c'; g.beginPath(); g.arc(x * w, y * w, w * 0.09, 0, Math.PI * 2); g.fill(); g.fillStyle = '#e9dcc0'; g.beginPath(); g.arc(x * w, y * w, w * 0.04, 0, Math.PI * 2); g.fill(); }
    } else {
      g.fillStyle = '#c0392b';
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2 === 0) g.fillRect(40 + x * 44, 40 + y * 44, 22, 22);
    }
  });
}

export default class UrView extends BaseView {
  static hud(s, ui) {
    const home = side => s.pos[side].filter(p => p === END).length;
    return { chips: sidesHud(s, ui, { a: `⚪ ${ui.t('ur.white')} · ${home('a')}/7`, b: `⚫ ${ui.t('ur.black')} · ${home('b')}/7` }),
      score: s.roll != null ? `<div class="ppscore"><div class="ppside"><span>🎲</span><b>${s.roll}</b></div></div>` : null };
  }
  static overTitle(s, ui) { return sideTitle(s, ui, { a: ui.t('ur.white'), b: ui.t('ur.black') }); }

  constructor(engine) {
    super(engine, { felt: '#3a2a1a' });
    this.camBase = { dist: 11, height: 12, angle: 0 };
    this.camTarget.set(0, 0, 0.3);
    const wood = new THREE.MeshStandardMaterial({ color: '#4a2c17', roughness: 0.6 });
    const mats = { rosette: new THREE.MeshStandardMaterial({ map: tileTex('rosette'), roughness: 0.5 }), eyes: new THREE.MeshStandardMaterial({ map: tileTex('eyes'), roughness: 0.5 }), dots: new THREE.MeshStandardMaterial({ map: tileTex('dots'), roughness: 0.5 }) };
    const geo = new RoundedBoxGeometry(S * 0.94, 0.4, S * 0.94, 2, 0.06);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
      if (r !== 1 && (c === 4 || c === 5)) continue;
      const p = r === 1 ? c + 5 : c < 4 ? 4 - c : 20 - c;
      const kind = ROSETTES.has(p) ? 'rosette' : (c + r) % 3 === 0 ? 'eyes' : 'dots';
      const m = new THREE.Mesh(geo, [wood, wood, mats[kind], wood, wood, wood]);
      const [x, z] = xz(c, r); m.position.set(x, 0.2, z); m.receiveShadow = m.castShadow = true; this.scene.add(m);
    }
    const pg = new THREE.CylinderGeometry(0.52, 0.56, 0.26, 32), dotGeo = new THREE.SphereGeometry(0.07, 8, 6);
    this.pieces = { a: [], b: [] };
    for (const side of ['a', 'b']) for (let i = 0; i < PIECES; i++) {
      const m = new THREE.Group();
      const body = new THREE.Mesh(pg, plastic(COLORS[side])); body.castShadow = true; m.add(body);
      for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(dotGeo, plastic(side === 'a' ? '#2b2333' : '#f2e8d0')); const a = k * Math.PI / 2; d.position.set(k === 4 ? 0 : Math.cos(a) * 0.28, 0.13, k === 4 ? 0 : Math.sin(a) * 0.28); m.add(d); }
      m.position.copy(this.spot(side, 0, i)); this.scene.add(m); this.pieces[side].push(m);
    }
    this.dice = [];
    const tg = new THREE.TetrahedronGeometry(0.42);
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Group();
      const t = new THREE.Mesh(tg, plastic('#d8c7a3')); t.rotation.set(Math.atan(Math.SQRT2), 0, Math.PI / 4); t.castShadow = true; g.add(t);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), plastic('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4 })); tip.position.y = 0.42; g.add(tip);
      g.userData.tip = tip; g.position.set(-1.5 + k * 1, 0.25, 4.1); this.scene.add(g); this.dice.push(g);
    }
    this.pos = null; this.rollId = -1;
  }

  // where piece i of a side sits when its path square is p (0 home, 15 finished)
  spot(side, p, i) {
    if (p > 0 && p < END) { const [c, r] = cell(side, p); const [x, z] = xz(c, r); return new THREE.Vector3(x, 0.53, z); }
    // waiting pieces on the left, finished ones on the right, in two little rows outside the board
    const col = i % 4, row = Math.floor(i / 4), z = out(side) * (S * 1.85 + row * 1.15);
    return new THREE.Vector3((p === 0 ? -5.6 : 2.3) + col * 1.12 + row * 0.56, 0.13, z);
  }

  setState(s) {
    for (const side of ['a', 'b']) s.pos[side].forEach((p, i) => {
      const m = this.pieces[side][i], to = this.spot(side, p, i);
      if (!this.pos || !this.isGame) { m.position.copy(to); return; }
      if (this.pos[side][i] !== p) hop(m, to, { height: p === 0 ? 2 : 1, duration: p === 0 ? 600 : 420 });
    });
    this.pos = { a: [...s.pos.a], b: [...s.pos.b] };
    if (s.rollId !== this.rollId) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      this.dice.forEach((d, k) => {
        const one = s.dice[k] === 1;
        d.userData.tip.visible = one;
        if (first || !this.isGame) return;
        const x0 = d.position.x, spin = (Math.random() - 0.5) * 12;
        animate(700, (e, t) => { d.position.y = 0.25 + Math.sin(t * Math.PI) * 1.4; d.rotation.y = x0 + spin * (1 - e); }, { delay: k * 60 });
      });
    }
    this.turnSide = s.side;
  }
  demo() {
    this.setState({ pos: { a: [0, 0, 3, 6, 8, 15, 14], b: [0, 2, 5, 10, 0, 15, 15] }, dice: [1, 0, 1, 1], rollId: 1, side: 'a' });
    this.camBase = { dist: 8, height: 8, angle: 0.35 };
  }
}
