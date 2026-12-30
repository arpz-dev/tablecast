// Brisca on the big screen: the deck with the trump card under it, the trick in the middle (it slides to whoever
// takes it) and each player's three cards face down.
import { THREE, BaseView, animate, ease, labelSprite } from './common.js';
import { cardMesh, CARD } from './cardmesh.js';
import { turnHud } from './hud.js';
import { Hands, seat } from './eights.js';
import { PALO_SYM } from '../games/spanish.js';

export default class BriscaView extends BaseView {
  static hud(s, ui) {
    const chips = turnHud(s, ui, p => `${p.pts} ${ui.t('y.pts')}${s.teams ? ` · ${ui.t('team', { x: p.team ? 'B' : 'A' })}` : ''}`);
    return { chips, score: `<div class="ppscore"><div class="ppside"><span>${ui.t('br.trump')}</span><b>${PALO_SYM[s.trump]}</b></div></div>` };
  }
  constructor(engine) {
    super(engine, { felt: '#7a1f1f' });
    this.camBase = { dist: 9, height: 12, angle: 0 };
    this.hands = new Hands(this.scene);
    this.stock = new THREE.Group(); this.stock.position.set(-2.2, 0.03, 0); this.scene.add(this.stock);
    for (let k = 0; k < 8; k++) { const c = cardMesh(null); c.position.y = 0.05 + k * CARD.t; this.stock.add(c); }
    this.trick = []; this.trickKey = ''; this.lastId = null;
  }
  setState(s) {
    this.hands.set(s.players);
    this.stock.visible = s.stock > 1;
    const tk = s.trumpCard ? `${s.trumpCard.r}${s.trumpCard.s}` : '';
    if (tk !== this.tk) { this.tk = tk; if (this.tc) this.scene.remove(this.tc); this.tc = null; if (s.trumpCard) { this.tc = cardMesh(s.trumpCard); this.tc.position.set(-2.2, 0.03, 0.7); this.tc.rotation.y = Math.PI / 2; this.scene.add(this.tc); } }
    const key = s.trick.map(t => `${t.c.r}${t.c.s}`).join();
    if (key !== this.trickKey) {
      this.trickKey = key;
      const keep = this.trick.length <= s.trick.length;
      if (!keep || !s.trick.length) {
        // the trick was taken: slide it to the winner
        const old = this.trick; this.trick = [];
        if (old.length && s.lastTrick && this.isGame) { const to = seat(s.lastTrick.by, s.players.length); old.forEach(m => { const from = m.position.clone(); animate(500, e => m.position.lerpVectors(from, to, e), { easing: ease.inOut, delay: 600 }); }); setTimeout(() => old.forEach(m => this.scene.remove(m)), 1200); }
        else old.forEach(m => this.scene.remove(m));
      }
      s.trick.slice(this.trick.length).forEach((t, k) => {
        const i = this.trick.length, m = cardMesh(t.c); m.scale.setScalar(1.15);
        const to = new THREE.Vector3(0.4 + (i - (s.players.length - 1) / 2) * 1.6, 0.05 + i * 0.02, 0.2);
        this.scene.add(m); this.trick.push(m);
        if (this.isGame) { const from = seat(t.by, s.players.length).setY(1); animate(380, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI); }, { easing: ease.out }); } else m.position.copy(to);
      });
    }
  }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 3 }, { name: 'Leo', color: '#2f7bff', cards: 2 }, { name: 'Mia', color: '#22c55e', cards: 3 }, { name: 'Sam', color: '#ffcc00', cards: 3 }],
      trick: [{ c: { r: 1, s: 0, es: 1 }, by: 0 }, { c: { r: 12, s: 2, es: 1 }, by: 1 }], trumpCard: { r: 3, s: 1, es: 1 }, stock: 20, trump: 1 });
    this.camBase = { dist: 7, height: 9, angle: 0.15 };
  }
}
