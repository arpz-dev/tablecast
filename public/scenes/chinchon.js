// Chinchón on the big screen: the deck and the discard pile in the middle, everyone's cards face down, and when a
// round closes every hand laid out in its melds with the points it scores.
import { THREE, BaseView, labelSprite } from './common.js';
import { cardMesh, CARD } from './cardmesh.js';
import { turnHud } from './hud.js';
import { Hands, seat } from './eights.js';

export default class ChinchonView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} / ${s.limit}${s.phase === 'end' && p.last != null ? ` · +${p.last}` : ''}`) }; }
  constructor(engine) {
    super(engine, { felt: '#14532d' });
    this.camBase = { dist: 9, height: 13, angle: 0 };
    this.hands = new Hands(this.scene);
    this.stock = new THREE.Group(); this.stock.position.set(-1.3, 0.03, 0); this.scene.add(this.stock);
    for (let k = 0; k < 8; k++) { const c = cardMesh(null); c.position.y = 0.05 + k * CARD.t; this.stock.add(c); }
    this.reveal = []; this.revKey = '';
  }
  setState(s) {
    this.hands.set(s.players.map(p => ({ ...p, cards: s.phase === 'end' ? 0 : p.cards })));
    this.stock.visible = s.deck > 0;
    const tk = s.top ? `${s.top.r}${s.top.s}${s.pileN}` : '';
    if (tk !== this.tk) { this.tk = tk; if (this.topM) this.scene.remove(this.topM); this.topM = null; if (s.top) { this.topM = cardMesh(s.top); this.topM.scale.setScalar(1.2); this.topM.position.set(1.3, 0.05, 0); this.scene.add(this.topM); } }
    const rk = s.phase === 'end' ? `${s.round}` : '';
    if (rk !== this.revKey) {
      this.revKey = rk; this.reveal.forEach(m => this.scene.remove(m)); this.reveal = [];
      if (s.phase === 'end') s.players.forEach((p, i) => {
        if (!p.reveal) return;
        const g = new THREE.Group(), at = seat(i, s.players.length, 5.2); g.position.copy(at); g.lookAt(0, 0, 0); g.rotateY(Math.PI); this.scene.add(g); this.reveal.push(g);
        const cards = [...p.reveal.melds.flatMap((m, k) => m.map(c => ({ c, gap: k }))), ...p.reveal.loose.map(c => ({ c, gap: 9, loose: true }))];
        let x = -cards.length * 0.42, prev = null;
        cards.forEach(({ c, gap, loose }) => { if (prev !== null && prev !== gap) x += 0.35; prev = gap; const m = cardMesh(c); m.scale.setScalar(0.72); m.position.set(x, 0.05 + (loose ? 0.02 : 0), loose ? 0.25 : 0); if (loose) m.rotation.y = 0.1; g.add(m); x += 0.82; });
        const lab = labelSprite(`${p.name}: +${p.last}`, { size: 0.7, color: p.color }); lab.position.set(0, 1.2, 0); g.add(lab);
      });
    }
  }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 7 }, { name: 'Leo', color: '#2f7bff', cards: 7 }, { name: 'Mia', color: '#22c55e', cards: 7 }], top: { r: 7, s: 2, es: 1 }, pileN: 3, deck: 20, phase: 'draw' });
    this.camBase = { dist: 7, height: 10, angle: 0.15 };
  }
}
