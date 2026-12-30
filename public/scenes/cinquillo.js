// Cinquillo: four rows of cards, one per suit, growing left and right from the fives in the middle of the baize.
// Each played card flies in from its player; a pass shows a little "paso" bubble over them.
import { THREE, BaseView, animate, ease, labelSprite } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud } from './hud.js';
import { Hands, seat } from './eights.js';
import { RANKS } from '../games/spanish.js';

const SC = 0.72;
const slot = (s, i) => new THREE.Vector3((i - 4) * 0.78, 0.04 + i * 0.002, -2.4 + s * 1.6);

export default class CinquilloView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `🂠 ${p.cards}`) }; }
  constructor(engine) {
    super(engine, { felt: '#1c5a2e' });
    this.camBase = { dist: 8, height: 13, angle: 0 };
    this.hands = new Hands(this.scene); this.cards = new Map(); this.playId = -1;
  }
  setState(s) {
    this.hands.set(s.players);
    const anim = this.isGame && this.playId !== -1 && s.playId !== this.playId; this.playId = s.playId;
    s.rows.forEach((row, su) => {
      if (!row) return;
      for (let i = row.lo; i <= row.hi; i++) {
        const k = `${su}.${i}`; if (this.cards.has(k)) continue;
        const m = cardMesh({ r: RANKS[i], s: su, es: 1 }); m.scale.setScalar(SC); this.scene.add(m); this.cards.set(k, m);
        const to = slot(su, i);
        if (anim && s.last?.c && s.last.c.s === su && RANKS.indexOf(s.last.c.r) === i) {
          const from = seat(s.last.by, s.players.length).setY(1);
          animate(420, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI) * 1.2; }, { easing: ease.out });
        } else m.position.copy(to);
      }
    });
    if (anim && s.last?.pass) {
      const b = labelSprite('🙅 paso', { size: 0.9, bg: 'rgba(255,255,255,.92)', color: '#1a1030' });
      b.position.copy(seat(s.last.by, s.players.length, 4.4)).setY(1.8); this.scene.add(b);
      setTimeout(() => this.scene.remove(b), 1300);
    }
  }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 8 }, { name: 'Leo', color: '#2f7bff', cards: 9 }, { name: 'Mia', color: '#22c55e', cards: 7 }],
      rows: [{ lo: 1, hi: 7 }, { lo: 3, hi: 5 }, null, { lo: 4, hi: 6 }], playId: 0, last: null });
    this.camBase = { dist: 6.5, height: 10, angle: 0.12 };
  }
}
