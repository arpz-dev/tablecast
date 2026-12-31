// Colour Clash: hands face down round the table, the pile in the middle and a big ring of the colour to follow that
// spins the way play goes round.
import { THREE, BaseView, animate, ease } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud } from './hud.js';
import { Hands, seat } from './eights.js';

const CCOL = ['#e5484d', '#f5c518', '#2fb36b', '#2f7bff', '#16161c'];
const SYM = { skip: '⊘', rev: '⇄', p2: '+2', wild: '✦', p4: '+4' };
export const colorFace = c => ({ key: 'cc' + c.c + c.v + (c.was ?? ''), paint(g, w, h) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.fillStyle = CCOL[c.was ?? c.c]; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 18); g.fill();
  if (c.was != null) { g.fillStyle = CCOL[c.c]; g.beginPath(); g.arc(w / 2, h / 2, 92, 0, 7); g.fill(); }
  g.save(); g.translate(w / 2, h / 2); g.rotate(-0.35); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 78, 118, 0, 0, 7); g.fill(); g.restore();
  g.fillStyle = CCOL[c.c === 4 ? 4 : c.c]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 96px Inter, system-ui, sans-serif'; g.fillText(SYM[c.v] ?? c.v, w / 2, h / 2 + 4);
  g.fillStyle = '#fff'; g.font = '900 40px Inter, system-ui, sans-serif'; g.fillText(SYM[c.v] ?? c.v, 44, 46);
} });

export default class ColorsView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `🂠 ${p.cards}`), score: `<div class="ppscore"><div class="ppside"><span>${s.dir > 0 ? '↻' : '↺'}</span><b style="color:${CCOL[s.colour]}">●</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#1e293b' });
    this.camBase = { dist: 10, height: 13, angle: 0 };
    this.hands = new Hands(this.scene); this.pile = []; this.playId = -1;
    this.stock = new THREE.Group(); for (let k = 0; k < 10; k++) { const c = cardMesh(null); c.position.y = k * 0.025; this.stock.add(c); } this.stock.position.set(-1.7, 0.03, 0); this.scene.add(this.stock);
    this.ringMat = new THREE.MeshStandardMaterial({ color: CCOL[0], emissive: CCOL[0], emissiveIntensity: 0.6 });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 8, 64, Math.PI * 1.7), this.ringMat); this.ring.rotation.x = -Math.PI / 2; this.ring.position.set(0.5, 0.05, 0); this.scene.add(this.ring);
    this.dir = 1;
  }
  setState(s) {
    this.hands.set(s.players); this.stock.visible = s.stock > 0; this.dir = s.dir;
    this.ringMat.color.set(CCOL[s.colour]); this.ringMat.emissive.set(CCOL[s.colour]);
    if (s.playId === this.playId) return;
    const first = this.playId === -1; this.playId = s.playId;
    this.pile.forEach(m => this.scene.remove(m)); this.pile = [];
    s.pile.forEach((c, k) => {
      const m = cardMesh(colorFace(c)); m.scale.setScalar(1.15); m.position.set(0.5 + (k % 3 - 1) * 0.08, 0.03 + k * 0.03, (k % 2) * 0.1); m.rotation.y = (k * 0.7) % 0.5 - 0.25; this.scene.add(m); this.pile.push(m);
      if (k === s.pile.length - 1 && !first && this.isGame) {
        const n = s.players.length, from = seat(((s.turn - s.dir) % n + n) % n, n).setY(1), to = m.position.clone();
        animate(420, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI) * 1.5; }, { easing: ease.out });
      }
    });
  }
  frame(dt) { this.ring.rotation.z += dt * 0.8 * this.dir; }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 4 }, { name: 'Leo', color: '#2f7bff', cards: 6 }, { name: 'Mia', color: '#22c55e', cards: 1 }, { name: 'Sam', color: '#ffcc00', cards: 5 }],
      pile: [{ c: 0, v: 5 }, { c: 0, v: 'p2' }, { c: 2, v: 'p2' }, { c: 3, v: 'wild', was: 4 }], colour: 3, dir: -1, stock: 30, playId: 1, turn: 1 });
    this.camBase = { dist: 8, height: 10, angle: 0.2 };
  }
}
