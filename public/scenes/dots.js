// Dots and Boxes: metal pegs on a board; each line drawn is a glowing bar in its player's colour, and a closed
// box fills with that colour and the player's avatar.
import { THREE, BaseView, animate, labelSprite, ease, RoundedBoxGeometry } from './common.js';
import { avatarURL } from '../avatars.js';
const avTexCache = {};
const avTex = v => avTexCache[v] ||= (() => { const tx = new THREE.Texture(); tx.colorSpace = THREE.SRGBColorSpace; avatarURL(v).then(u => { const im = new Image(); im.onload = () => { tx.image = im; tx.needsUpdate = true; }; im.src = u; }); return tx; })();
import { turnHud } from './hud.js';

export default class DotsView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.boxes} ▢`) }; }

  constructor(engine) {
    super(engine, { felt: '#18304d' });
    this.camBase = { dist: 9, height: 12, angle: 0 };
    this.camTarget.set(0, 0, 0.4);
    this.items = new Map(); this.built = false;
  }
  build(s) {
    const R = s.R, C = s.C, S = Math.min(1.6, 9 / C);
    this.S = S; this.ox = -C * S / 2; this.oz = -R * S / 2;
    const board = new THREE.Mesh(new RoundedBoxGeometry(C * S + 1.2, 0.4, R * S + 1.2, 3, 0.15), new THREE.MeshStandardMaterial({ color: '#f1ede4', roughness: 0.7 }));
    board.position.y = 0.2; board.receiveShadow = true; this.scene.add(board);
    const peg = new THREE.CylinderGeometry(0.13, 0.13, 0.3, 16), mat = new THREE.MeshStandardMaterial({ color: '#2a2a3a', metalness: 0.6, roughness: 0.3 });
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { const m = new THREE.Mesh(peg, mat); m.position.set(this.ox + c * S, 0.5, this.oz + r * S); m.castShadow = true; this.scene.add(m); }
    this.hGeo = new THREE.BoxGeometry(S - 0.26, 0.14, 0.14); this.vGeo = new THREE.BoxGeometry(0.14, 0.14, S - 0.26);
    this.boxGeo = new THREE.BoxGeometry(S - 0.3, 0.05, S - 0.3);
    this.built = true;
  }
  mat(color) { this.mc ||= {}; return this.mc[color] ||= new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4 }); }
  setState(s) {
    if (!this.built) this.build(s);
    const S = this.S, add = (key, mesh, y) => { this.items.set(key, mesh); this.scene.add(mesh); if (this.isGame) animate(260, e => { mesh.position.y = y + (1 - e) * 1.2; mesh.scale.setScalar(0.4 + e * 0.6); }, { easing: ease.out }); };
    s.h.forEach((row, r) => row.forEach((p, c) => { const k = `h:${r}:${c}`; if (p == null || this.items.has(k)) return; const m = new THREE.Mesh(this.hGeo, this.mat(s.players[p].color)); m.position.set(this.ox + (c + 0.5) * S, 0.5, this.oz + r * S); add(k, m, 0.5); }));
    s.v.forEach((row, r) => row.forEach((p, c) => { const k = `v:${r}:${c}`; if (p == null || this.items.has(k)) return; const m = new THREE.Mesh(this.vGeo, this.mat(s.players[p].color)); m.position.set(this.ox + c * S, 0.5, this.oz + (r + 0.5) * S); add(k, m, 0.5); }));
    s.box.forEach((row, r) => row.forEach((p, c) => {
      const k = `b:${r}:${c}`; if (p == null || this.items.has(k)) return;
      const g = new THREE.Group(); const tile = new THREE.Mesh(this.boxGeo, new THREE.MeshStandardMaterial({ color: s.players[p].color, roughness: 0.6, transparent: true, opacity: 0.75 })); g.add(tile);
      const av = new THREE.Sprite(new THREE.SpriteMaterial({ map: avTex(s.players[p].avatar), transparent: true })); av.scale.setScalar(S * 0.85); av.position.y = 0.45; g.add(av);
      g.position.set(this.ox + (c + 0.5) * S, 0.43, this.oz + (r + 0.5) * S); add(k, g, 0.43);
    }));
  }
  demo() {
    const R = 4, C = 5, h = Array.from({ length: R + 1 }, () => new Array(C).fill(null)), v = Array.from({ length: R }, () => new Array(C + 1).fill(null)), box = Array.from({ length: R }, () => new Array(C).fill(null));
    [[0, 0, 0], [1, 0, 0], [0, 1, 1], [2, 3, 1], [4, 2, 0], [1, 1, 1], [3, 4, 0]].forEach(([r, c, p]) => h[r][c] = p);
    [[0, 0, 1], [0, 1, 0], [1, 2, 1], [2, 4, 0], [3, 5, 1], [0, 2, 1]].forEach(([r, c, p]) => v[r][c] = p);
    box[0][0] = 0; box[0][1] = 1;
    this.setState({ R, C, h, v, box, players: [{ color: '#ff3b4e', avatar: 'a07' }, { color: '#2f7bff', avatar: 'a09' }] });
    this.camBase = { dist: 7, height: 9, angle: 0.3 };
  }
}
