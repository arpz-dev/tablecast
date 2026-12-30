// Crazy Eights and Hearts: players sit round the table with their hands face down in a fan; the played cards
// land in the middle. Eights shows the pile and the stock with the suit to follow; Hearts shows the trick, which
// slides to whoever took it.
import { THREE, BaseView, animate, ease, labelSprite } from './common.js';
import { cardMesh, setFace, CARD } from './cardmesh.js';
import { turnHud } from './hud.js';
import { SUITS } from '../games/cards.js';

export const seat = (i, n, r = 6) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.8); };

// the face-down fan in front of every player, rebuilt when the number of cards changes
export class Hands {
  constructor(scene) { this.scene = scene; this.fans = []; }
  set(players) {
    players.forEach((p, i) => {
      const n = Math.min(p.cards, 14);
      let f = this.fans[i];
      if (!f) {
        f = this.fans[i] = { g: new THREE.Group(), cards: [], n: -1 };
        const at = seat(i, players.length); f.g.position.copy(at); f.g.lookAt(0, 0, 0); this.scene.add(f.g);
        const name = labelSprite(p.name, { size: 0.85, color: p.color }); name.position.set(0, 0.3, -1.7); f.g.add(name); f.name = name;
      }
      if (f.n === p.cards) return;
      f.n = p.cards; f.cards.forEach(c => f.g.remove(c)); f.cards = [];
      for (let k = 0; k < n; k++) {
        const c = cardMesh(null); c.scale.setScalar(0.7); const a = (k - (n - 1) / 2) * 0.09;
        c.position.set(Math.sin(a) * 2, 0.05 + k * 0.012, -Math.cos(a) * 0.3 + 0.3); c.rotation.y = -a; f.g.add(c); f.cards.push(c);
      }
    });
  }
}

export default class EightsView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `🂠 ${p.cards}`), score: `<div class="ppscore"><div class="ppside"><span>${ui.t('e8.suit')}</span><b class="${s.suit === 1 || s.suit === 2 ? 'redsuit' : ''}">${SUITS[s.suit]}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#0f5a3c' });
    this.camBase = { dist: 10, height: 13, angle: 0 };
    this.hands = new Hands(this.scene);
    this.stock = new THREE.Group();
    for (let k = 0; k < 10; k++) { const c = cardMesh(null); c.position.y = k * CARD.t; this.stock.add(c); }
    this.stock.position.set(-1.6, 0.03, 0); this.scene.add(this.stock);
    this.pile = []; this.playId = -1;
    this.suit = labelSprite('♠', { size: 1.1 }); this.suit.position.set(1.8, 1.6, 0); this.scene.add(this.suit);
  }
  setState(s) {
    this.hands.set(s.players);
    this.stock.visible = s.stock > 0;
    if (s.playId !== this.playId) {
      const first = this.playId === -1; this.playId = s.playId;
      this.pile.forEach(m => this.scene.remove(m)); this.pile = [];
      s.pile.forEach((c, k) => {
        const m = cardMesh(c); m.scale.setScalar(1.15); m.position.set(0.6 + (k % 3 - 1) * 0.08, 0.03 + k * 0.03, (k % 2) * 0.1); m.rotation.y = (k * 0.7) % 0.5 - 0.25; this.scene.add(m); this.pile.push(m);
        if (k === s.pile.length - 1 && !first && this.isGame) {
          const from = seat(s.turn === 0 ? s.players.length - 1 : s.turn - 1, s.players.length).setY(1), to = m.position.clone();
          animate(420, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI) * 1.5; }, { easing: ease.out });
        }
      });
    }
    if (this.suitN !== s.suit) {
      this.suitN = s.suit; this.scene.remove(this.suit);
      this.suit = labelSprite(SUITS[s.suit], { size: 1.1, color: s.suit === 1 || s.suit === 2 ? '#ff4d5e' : '#fff' }); this.suit.position.set(2, 1.6, 0); this.scene.add(this.suit);
    }
  }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 4 }, { name: 'Leo', color: '#2f7bff', cards: 6 }, { name: 'Mia', color: '#22c55e', cards: 2 }, { name: 'Sam', color: '#ffcc00', cards: 5 }],
      pile: [{ r: 3, s: 1 }, { r: 3, s: 0 }, { r: 8, s: 2 }, { r: 12, s: 2 }], suit: 2, stock: 20, playId: 1, turn: 1 });
    this.camBase = { dist: 8, height: 10, angle: 0.2 };
  }
}
