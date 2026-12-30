// Burro: everyone's four cards face down round the table; at every pass a card slides to the next player. When
// someone shouts, the hands pile up in the middle, one on top of the other, in the order they slapped.
import { THREE, BaseView, animate, ease } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud, flash } from './hud.js';
import { Hands, seat } from './eights.js';

const skin = new THREE.MeshStandardMaterial({ color: '#e3ad84', roughness: 0.7 });

export default class BurroView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `🐴 ${s.word.split('').map((c, i) => i < p.letters ? c : '·').join('')}${s.phase === 'pass' && p.picked ? ' ✓' : ''}`) };
  }
  constructor(engine) {
    super(engine, { felt: '#7a2e1d' });
    this.camBase = { dist: 9, height: 12, angle: 0 };
    this.hands = new Hands(this.scene); this.passId = -1; this.pile = []; this.stackKey = '';
    this.palmGeo = new THREE.SphereGeometry(0.75, 20, 14);
  }
  setState(s) {
    const n = s.players.length;
    this.hands.set(s.players);
    if (this.isGame && this.passId !== -1 && s.passId !== this.passId) {
      for (let i = 0; i < n; i++) {
        const m = cardMesh(null); m.scale.setScalar(0.7); this.scene.add(m);
        const from = seat(i, n, 5).setY(0.4), to = seat((i + 1) % n, n, 5).setY(0.4);
        animate(520, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI) * 1.2; m.rotation.y = e * 3; }, { easing: ease.inOut });
        setTimeout(() => this.scene.remove(m), 560);
      }
    }
    this.passId = s.passId;
    const key = s.phase === 'pass' ? '' : s.stack.join();
    if (key !== this.stackKey) {
      if (this.isGame && s.phase === 'slap' && !this.stackKey) flash(this, '🐴 ¡BURRO!', 'gold');
      this.stackKey = key;
      this.pile.forEach(m => this.scene.remove(m)); this.pile = [];
      s.stack.forEach((id, k) => {
        const i = s.players.findIndex(p => p.id === id); if (i < 0) return;
        const g = new THREE.Group();
        const palm = new THREE.Mesh(this.palmGeo, skin); palm.scale.set(1, 0.32, 1.25); palm.castShadow = true; g.add(palm);
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.9, 16), new THREE.MeshStandardMaterial({ color: s.players[i].color })); cuff.rotation.x = Math.PI / 2; cuff.position.z = 1.2; g.add(cuff);
        const dir = seat(i, n, 1); g.position.set(dir.x * 0.25, 0.3 + k * 0.28, dir.z * 0.25); g.lookAt(seat(i, n, 10).setY(g.position.y)); this.scene.add(g); this.pile.push(g);
        if (this.isGame) { const to = g.position.clone(), from = seat(i, n, 5).setY(1.5); animate(220, e => g.position.lerpVectors(from, to, e), { easing: ease.out }); }
      });
    }
  }
  demo() {
    const ps = ['#ff3b4e', '#2f7bff', '#22c55e', '#ffcc00'].map((color, i) => ({ id: 'd' + i, name: ['Ana', 'Leo', 'Mia', 'Sam'][i], color, cards: 4, letters: i }));
    this.setState({ players: ps, phase: 'slap', stack: ['d2', 'd0', 'd3'], passId: 0, word: 'BURRO' });
    this.camBase = { dist: 7, height: 9, angle: 0.2 };
  }
}
