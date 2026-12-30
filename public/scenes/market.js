// Market: every player's stall is a little group of fruit cards on the table, piled by kind. When everybody has
// picked, the new cards pop onto the stalls together.
import { THREE, BaseView, hop, labelSprite } from './common.js';
import { cardMesh, CARD } from './cardmesh.js';
import { KINDS } from '../games/market.js';

const ORDER = Object.keys(KINDS), K = 0.95;

export default class MarketView extends BaseView {
  static hud(s, ui) {
    const small = s.players.length > 5;
    return { chips: s.players.map(p => ui.chip(p, { small, sub: `${p.score} ${ui.t('y.pts')}${s.phase === 'score' ? ` · +${p.last}` : p.picked ? ' · ✔' : ' · …'}` })).join(''),
      score: `<h4>${ui.t('round', { n: s.round })} / ${s.rounds}</h4>` };
  }
  constructor(engine) {
    super(engine, { felt: '#7a4f1d' });
    this.camBase = { dist: 11, height: 13, angle: 0 };
    this.camTarget.set(0, 0, 0.4);
    this.stalls = []; this.key = '';
  }
  layout(n) {
    // two rows facing each other for up to 8 stalls
    const cols = Math.ceil(n / 2), w = 5.6;
    if (this.isGame) { this.camBase = { dist: 5 + cols * 3.2, height: 6 + cols * 3.6, angle: 0 }; }
    return Array.from({ length: n }, (_, i) => { const row = i < cols ? 0 : 1, c = row ? i - cols : i, nc = row ? n - cols : cols; return new THREE.Vector3((c - (nc - 1) / 2) * w, 0, row ? 3.4 : -3.4); });
  }
  build(players) {
    const at = this.layout(players.length);
    this.stalls = players.map((p, i) => {
      const g = new THREE.Group(); g.position.copy(at[i]); this.scene.add(g);
      const name = labelSprite(p.name, { size: 1, color: p.color }); name.position.set(0, 0.3, i < Math.ceil(players.length / 2) ? -2.1 : 2.4); g.add(name);
      return { g, cards: [] };
    });
  }
  setState(s) {
    if (!this.stalls.length) this.build(s.players);
    const key = s.round + ':' + s.players.map(p => p.stall.length).join(',');
    if (key === this.key) return;
    this.key = key;
    s.players.forEach((p, i) => {
      const st = this.stalls[i]; if (!st) return;
      if (p.stall.length < st.cards.length) { st.cards.forEach(c => st.g.remove(c)); st.cards = []; }
      const counts = {};
      p.stall.forEach((k, j) => {
        const col = ORDER.indexOf(k), n = counts[k] = (counts[k] || 0) + 1;
        const to = new THREE.Vector3((col - 3) * CARD.w * K * 0.62, 0.05 + n * 0.02, (n - 1) * 0.36 - 0.8);
        let m = st.cards[j];
        if (!m) {
          m = cardMesh({ sym: KINDS[k] }); m.scale.setScalar(K); st.g.add(m); st.cards[j] = m;
          if (this.isGame) { m.position.set(0, 2, 0); hop(m, to, { height: 1.2, duration: 450 }); } else m.position.copy(to);
        } else m.position.copy(to);
      });
    });
  }
  demo() {
    const P = (name, color, stall) => ({ name, color, stall, score: 0 });
    this.setState({ round: 1, players: [P('Ana', '#ff3b4e', ['apple', 'apple', 'grape', 'grape', 'melon', 'basket']), P('Leo', '#2f7bff', ['banana', 'worm', 'bird', 'grape', 'apple']), P('Mia', '#22c55e', ['melon', 'melon', 'banana', 'apple']), P('Sam', '#ffcc00', ['grape', 'grape', 'grape', 'worm', 'banana'])] });
    this.camBase = { dist: 8, height: 9, angle: 0.2 };
  }
}
