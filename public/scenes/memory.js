// Memory: 24 cards face down on the felt. Turned cards flip over; pairs fly to the finder's pile.
import { THREE, BaseView, animate, wait } from './common.js';
import { cardMesh, setFace, CARD } from './cardmesh.js';
import { SYMBOLS, COLS, ROWS } from '../games/memory.js';
import { turnHud } from './hud.js';

const GX = 1.55, GZ = 2.05;
const spot = i => new THREE.Vector3(((i % COLS) - (COLS - 1) / 2) * GX, 0.03, (Math.floor(i / COLS) - (ROWS - 1) / 2) * GZ - 0.6);

export default class MemoryView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `${p.pairs} ${ui.t('mm.pairs')}`), score: s.players.length === 1 ? `<h4>${ui.t('mm.turns', { n: s.turns })}</h4>` : '' };
  }

  constructor(engine) {
    super(engine, { felt: '#203a6b' });
    this.camBase = { dist: 8, height: 14, angle: 0 };
    this.camTarget.set(0, 0, 0.2);
    this.cards = Array.from({ length: COLS * ROWS }, (_, i) => { const m = cardMesh(null); m.position.copy(spot(i)); m.rotation.z = Math.PI; this.scene.add(m); return m; });
    this.state = this.cards.map(() => 'down');
    this.queue = Promise.resolve();
  }
  setState(s) { this.queue = this.queue.then(() => this.apply(s)).catch(e => console.error(e)); return this.queue; }

  pileSpot(owner, s, n) {
    const i = Math.max(0, s.players.findIndex(p => p.id === owner)), k = s.players.length;
    return new THREE.Vector3((i - (k - 1) / 2) * 2.2, 0.03 + n * 0.03, 4.4);
  }

  async apply(s) {
    const jobs = [], piles = {};
    s.cards.forEach((c, i) => {
      const m = this.cards[i];
      const want = c.owner ? 'won' : c.v != null ? 'up' : 'down';
      if (want === this.state[i]) { if (want === 'won') piles[c.owner] = (piles[c.owner] || 0) + 1; return; }
      const prev = this.state[i]; this.state[i] = want;
      if (want === 'up' || (want === 'won' && prev === 'down')) { setFace(m, { sym: SYMBOLS[c.v] }); jobs.push(this.turn(m, 0, spot(i))); }
      if (want === 'down') jobs.push(this.turn(m, Math.PI, spot(i)).then(() => setFace(m, null)));
      if (want === 'won') {
        const n = piles[c.owner] = (piles[c.owner] || 0) + 1;
        jobs.push((prev === 'down' ? jobs[jobs.length - 1] : Promise.resolve()).then(() => wait(this.isGame ? 600 : 0)).then(() => this.move(m, this.pileSpot(c.owner, s, n))));
      }
    });
    await Promise.all(jobs);
  }
  turn(m, rz, to) {
    const from = m.rotation.z;
    if (!this.isGame) { m.rotation.z = rz; return Promise.resolve(); }
    return animate(300, (e, t) => { m.rotation.z = from + (rz - from) * e; m.position.y = to.y + Math.sin(t * Math.PI) * 0.6; });
  }
  move(m, to) {
    const from = m.position.clone();
    if (!this.isGame) { m.position.copy(to); return; }
    return animate(450, (e, t) => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(t * Math.PI) * 1.2; });
  }

  demo() {
    const cards = this.cards.map((_, i) => ({ v: [3, 9, 14].includes(i) ? i % 12 : null, owner: null }));
    this.apply({ cards, players: [] });
    this.camBase = { dist: 7, height: 9, angle: 0.3 };
  }
}
