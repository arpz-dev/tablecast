// Texas Hold'em on the big screen: a green table with the five shared cards in the middle, every player's two
// cards and chip count round the edge, their bets in front of them, the pot, and the hands shown at the showdown.
import { THREE, BaseView, labelSprite, animate, ease, plastic } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud } from './hud.js';
import { seat } from './eights.js';

export default class PokerView extends BaseView {
  static hud(s, ui) {
    const chips = turnHud(s, ui, (p, i) => p.out ? '—' : `🪙 ${p.chips}${p.bet ? ` · ${ui.t('pk.bet')} ${p.bet}` : ''}${p.folded ? ' · ✋' : p.allin ? ' · 🔥' : ''}${i === s.button ? ' · Ⓓ' : ''}`);
    return { chips, score: `<h4>${ui.t('pk.handN', { n: s.hand, of: s.hands })}</h4><div class="row"><span>${ui.t('pk.blinds')}</span><span>${s.blinds[0]}/${s.blinds[1]}</span></div><div class="row"><span>${ui.t('pk.pot')}</span><span>${s.pot}</span></div>` };
  }
  constructor(engine) {
    super(engine, { felt: '#0d6b3a' });
    this.camBase = { dist: 10, height: 13, angle: 0 };
    this.board = []; this.boardKey = ''; this.seats = []; this.potLabel = null;
    this.chipMat = plastic('#ffcc00');
  }
  build(players) {
    this.seats.forEach(s => this.scene.remove(s.g)); this.seats = [];
    players.forEach((p, i) => {
      const g = new THREE.Group(), at = seat(i, players.length, 6.3); g.position.copy(at); g.lookAt(0, 0, 0); this.scene.add(g);
      const name = labelSprite(p.name, { size: 0.75, color: p.color }); name.position.set(0, 0.35, -1.5); g.add(name);
      this.seats.push({ g, cards: [], key: '', stack: null, chipsKey: '' });
    });
  }
  setState(s) {
    if (this.seats.length !== s.players.length) this.build(s.players);
    s.players.forEach((p, i) => {
      const st = this.seats[i], key = p.show ? p.show.map(c => c.r + '' + c.s).join() : `${p.cards}${p.folded}`;
      if (key !== st.key) {
        st.key = key; st.cards.forEach(c => st.g.remove(c)); st.cards = [];
        const cards = p.show || (p.cards ? [null, null] : []);
        cards.forEach((c, k) => { const m = cardMesh(c); m.scale.setScalar(0.8); m.position.set((k - 0.5) * 1.1, 0.05 + k * 0.01, 0.2); m.rotation.y = (k - 0.5) * -0.15; if (p.folded && !p.show) { m.position.y = 0.04; m.material = m.material.map(x => x); m.visible = false; } st.g.add(m); st.cards.push(m); });
      }
      const ck = `${p.chips}:${p.bet}`;
      if (ck !== st.chipsKey) {
        st.chipsKey = ck; if (st.stack) st.g.remove(st.stack);
        st.stack = new THREE.Group(); st.g.add(st.stack);
        const n = Math.min(12, Math.ceil(p.chips / 150));
        for (let k = 0; k < n; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), this.chipMat); c.position.set(1.6, 0.05 + k * 0.085, 0.3); st.stack.add(c); }
        if (p.bet) { const b = labelSprite(String(p.bet), { size: 0.5, bg: 'rgba(255,204,0,.95)', color: '#15102e' }); b.position.set(0, 0.5, 1.5); st.stack.add(b); }
      }
    });
    const bk = s.board.map(c => c.r + '' + c.s).join();
    if (bk !== this.boardKey) {
      const fresh = bk.startsWith(this.boardKey) && this.boardKey !== '';
      this.boardKey = bk; const old = this.board.length;
      if (!fresh) { this.board.forEach(m => this.scene.remove(m)); this.board = []; }
      s.board.slice(this.board.length).forEach(c => {
        const i = this.board.length, m = cardMesh(c), to = new THREE.Vector3((i - 2) * 1.5, 0.05, -0.2);
        this.scene.add(m); this.board.push(m);
        if (this.isGame && fresh) { m.position.set(0, 3, 0); animate(420, e => { m.position.lerpVectors(new THREE.Vector3(0, 3, 0), to, e); }, { easing: ease.out, delay: (i - old) * 160 }); } else m.position.copy(to);
      });
    }
    const pk = `${s.pot}`;
    if (pk !== this.pk) { this.pk = pk; if (this.potLabel) this.scene.remove(this.potLabel); this.potLabel = labelSprite(`🪙 ${s.pot}`, { size: 0.8 }); this.potLabel.position.set(0, 0.8, -2.1); this.scene.add(this.potLabel); }
  }
  demo() {
    const P = (name, color, chips, bet, show) => ({ name, color, chips, bet, cards: 2, show });
    this.setState({ players: [P('Ana', '#ff3b4e', 900, 40, [{ r: 1, s: 0 }, { r: 13, s: 0 }]), P('Leo', '#2f7bff', 1200, 40), P('Mia', '#22c55e', 600, 0), P('Sam', '#ffcc00', 1500, 40), P('Eva', '#a855f7', 800, 0)],
      board: [{ r: 10, s: 0 }, { r: 12, s: 0 }, { r: 11, s: 0 }, { r: 4, s: 1 }], pot: 320 });
    this.camBase = { dist: 8, height: 10, angle: 0.1 };
  }
}
