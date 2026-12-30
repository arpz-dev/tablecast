// Escoba: the cards face up in the middle of a green baize, each player's face-down hand, the stock, and the pile
// of cards each one has taken. A played card flies in; a capture sweeps the cards to the taker.
import { THREE, BaseView, animate, ease } from './common.js';
import { cardMesh, CARD } from './cardmesh.js';
import { turnHud, flash } from './hud.js';
import { Hands, seat } from './eights.js';

const key = c => `${c.r}.${c.s}`;
const slot = (i, n) => { const cols = Math.min(6, Math.max(4, n)), row = Math.floor(i / cols), col = i % cols; return new THREE.Vector3((col - (Math.min(cols, n - row * cols) - 1) / 2) * 1.45, 0.05 + row * 0.01, -0.9 + row * 1.9); };

export default class EscobaView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')} · 🧹 ${p.brooms}`), score: `<div class="ppscore"><div class="ppside"><span>${ui.t('es.handN')}</span><b>${s.hand}/${s.hands}</b></div><div class="ppside"><span>🂠</span><b>${s.stock}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#155c37' });
    this.camBase = { dist: 9, height: 12, angle: 0 };
    this.hands = new Hands(this.scene);
    this.stock = new THREE.Group(); this.stock.position.set(-4.6, 0.03, -2.2); this.scene.add(this.stock);
    for (let k = 0; k < 8; k++) { const c = cardMesh(null); c.position.y = k * CARD.t; this.stock.add(c); }
    this.table = new Map(); this.playId = -1;
  }
  setState(s) {
    this.hands.set(s.players);
    this.stock.visible = s.stock > 0;
    const anim = this.isGame && this.playId !== -1 && s.playId !== this.playId;
    const last = anim ? s.last : null; this.playId = s.playId;
    const want = new Map(s.table.map((c, i) => [key(c), { c, i }]));
    // cards that left the table go to the taker (or vanish when a new hand starts)
    for (const [k, m] of this.table) if (!want.has(k)) {
      this.table.delete(k);
      if (last?.taken?.length) { const to = seat(last.by, s.players.length).setY(0.4), from = m.position.clone(); animate(500, e => m.position.lerpVectors(from, to, e), { delay: 450, easing: ease.inOut }); setTimeout(() => this.scene.remove(m), 1000); }
      else this.scene.remove(m);
    }
    if (last?.taken?.length) {
      // the played card lands on the pile for a moment, then leaves with the rest
      const m = cardMesh(last.c); m.scale.setScalar(1.1); this.scene.add(m);
      const from = seat(last.by, s.players.length).setY(1), mid = new THREE.Vector3(0, 0.3, 0), to = seat(last.by, s.players.length).setY(0.4);
      animate(380, e => m.position.lerpVectors(from, mid, e), { easing: ease.out });
      animate(500, e => m.position.lerpVectors(mid, to, e), { delay: 450 });
      setTimeout(() => this.scene.remove(m), 1000);
      if (last.broom) setTimeout(() => flash(this, '🧹 ¡ESCOBA!', 'gold'), 400);
    }
    for (const [k, { c, i }] of want) {
      const to = slot(i, s.table.length);
      let m = this.table.get(k);
      if (!m) {
        m = cardMesh(c); m.scale.setScalar(1.1); this.scene.add(m); this.table.set(k, m);
        if (last && key(last.c) === k) { const from = seat(last.by, s.players.length).setY(1); animate(380, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI); }, { easing: ease.out }); continue; }
      }
      m.position.copy(to);
    }
  }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 3 }, { name: 'Leo', color: '#2f7bff', cards: 2 }, { name: 'Mia', color: '#22c55e', cards: 3 }],
      table: [{ r: 7, s: 0, es: 1 }, { r: 3, s: 2, es: 1 }, { r: 12, s: 1, es: 1 }, { r: 5, s: 3, es: 1 }], stock: 20, playId: 0, last: null });
    this.camBase = { dist: 7, height: 9, angle: 0.15 };
  }
}
