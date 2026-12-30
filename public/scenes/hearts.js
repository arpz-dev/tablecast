// Hearts: four hands round the table and the trick in the middle; a finished trick slides to its taker.
import { THREE, BaseView, animate, ease } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud, flash } from './hud.js';
import { Hands, seat } from './eights.js';
import { t } from '../i18n.js';

export default class HeartsView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')}${p.taken ? ` · +${p.taken}` : ''}`), score: `<h4>${ui.t('ht.hand', { n: s.handNo })} · ${ui.t('ht.to', { n: s.end })}</h4>` }; }
  constructor(engine) {
    super(engine, { felt: '#5c1a2b' });
    this.camBase = { dist: 10, height: 13, angle: 0 };
    this.hands = new Hands(this.scene);
    this.trick = []; this.key = ''; this.lastId = null;
  }
  place(c, by, n, k) {
    const m = cardMesh(c); m.scale.setScalar(1.1);
    const to = seat(by, n, 1.4).setY(0.04 + k * 0.03); m.position.copy(to); m.rotation.y = -Math.atan2(to.z, to.x) + Math.PI / 2;
    this.scene.add(m); return m;
  }
  setState(s) {
    this.hands.set(s.players);
    const n = s.players.length, key = s.trick.map(x => `${x.c.r}${x.c.s}`).join(',');
    // a finished trick: the last trick's cards slide to the taker
    if (this.lastId === null) this.lastId = s.lastTrick?.id || 0;
    if (s.lastTrick && s.lastTrick.id !== this.lastId && !s.trick.length) {
      this.lastId = s.lastTrick.id;
      if (this.trick.length < n) { this.trick.forEach(m => this.scene.remove(m)); this.trick = s.lastTrick.cards.map((x, k) => this.place(x.c, x.by, n, k)); }
      const to = seat(s.lastTrick.by, n).setY(0.1), cards = this.trick; this.trick = [];
      if (this.isGame && s.lastTrick.pts >= 13) flash(this, '♠Q');
      cards.forEach(m => { const from = m.position.clone(); animate(500, e => m.position.lerpVectors(from, to, e), { easing: ease.inOut, delay: 300 }).then(() => this.scene.remove(m)); });
      this.key = '';
      return;
    }
    if (key === this.key) return;
    this.key = key;
    if (s.trick.length < this.trick.length) { this.trick.forEach(m => this.scene.remove(m)); this.trick = []; }
    s.trick.forEach((x, k) => {
      if (this.trick[k]) return;
      const m = this.place(x.c, x.by, n, k); this.trick[k] = m;
      if (this.isGame) { const to = m.position.clone(), from = seat(x.by, n).setY(1); animate(350, e => { m.position.lerpVectors(from, to, e); }, { easing: ease.out }); }
    });
  }
  demo() {
    const P = (name, color, cards) => ({ name, color, cards, score: 0 });
    this.setState({ players: [P('Ana', '#ff3b4e', 9), P('Leo', '#2f7bff', 9), P('Mia', '#22c55e', 8), P('Sam', '#ffcc00', 8)], trick: [{ c: { r: 10, s: 1 }, by: 2 }, { c: { r: 12, s: 0 }, by: 3 }, { c: { r: 1, s: 1 }, by: 0 }] });
    this.camBase = { dist: 8, height: 10, angle: 0.2 };
  }
}
