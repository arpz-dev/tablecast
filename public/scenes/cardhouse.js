// House of Cards on the big screen: the castle of real playing cards grows level by level; each new card slides
// into place, and if it falls every card tumbles off the table.
import { THREE, BaseView, animate, ease } from './common.js';
import { cardMesh, CARD } from './cardmesh.js';
import { turnHud, flash } from './hud.js';
import { PLAN } from '../games/cardhouse.js';

const LEAN = 0.32, H = CARD.h * Math.cos(LEAN), W = CARD.h * Math.sin(LEAN) * 2 + 0.06, SC = 1.25;
function spot(step) {
  const tents = 5 - step.l, x0 = -(tents - 1) / 2 * W;
  const x = x0 + step.k * W + (step.kind === 'flat' ? W / 2 : 0);
  const y = step.l * (H + CARD.t);
  if (step.kind === 'flat') return { pos: new THREE.Vector3(x, y + H + CARD.t / 2, 0), rot: new THREE.Euler(0, Math.PI / 2, 0) };
  return { pos: new THREE.Vector3(x + step.side * CARD.h * Math.sin(LEAN) / 2, y + H / 2, 0), rot: new THREE.Euler(Math.PI / 2, Math.PI / 2, step.side * LEAN, 'ZYX') };
}
const SUITS = [0, 1, 2, 3];
export default class CardHouseView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `🃏 ${p.placed}`), score: `<h4>${ui.t('ch2.level', { n: s.level })}</h4><div class="row"><span>🃏</span><span>${s.n} / ${s.total}</span></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#5b2a86' });
    this.house = new THREE.Group(); this.house.scale.setScalar(SC); this.scene.add(this.house);
    this.cards = []; this.lastId = null;
    this.camBase = { dist: 13, height: 6, angle: 0 }; this.camTarget.set(0, 4, 0);
  }
  add(i, animateIn) {
    const st = PLAN[i], { pos, rot } = spot(st);
    const m = cardMesh({ r: 1 + (i * 7) % 13, s: SUITS[i % 4] });
    m.position.copy(pos); m.rotation.copy(rot); this.house.add(m); this.cards.push(m);
    if (animateIn) { const from = pos.clone().add(new THREE.Vector3(0, 2.5, 3)); animate(500, e => m.position.lerpVectors(from, pos, e), { easing: ease.out }); }
  }
  setState(s) {
    while (this.cards.length < s.n) this.add(this.cards.length, this.isGame && this.lastId !== null);
    if (s.last && s.last.id !== this.lastId) {
      if (this.lastId !== null && s.last.fell && this.isGame) this.collapse();
      this.lastId = s.last.id;
    }
    if (this.lastId === null) this.lastId = s.last?.id ?? 0;
    this.camTarget.y = 1.5 + Math.min(s.n, PLAN.length) / PLAN.length * 4;
  }
  collapse() {
    flash(this, '💥');
    this.cards.forEach(m => { m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4); m.userData.w = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6); });
    this.falling = true;
  }
  frame(dt) {
    if (!this.falling) return;
    for (const m of this.cards) {
      const v = m.userData.v; v.y -= 9.8 * dt; m.position.addScaledVector(v, dt);
      if (m.position.y < CARD.t) { m.position.y = CARD.t; v.multiplyScalar(0.5); v.y = Math.abs(v.y) * 0.3; m.userData.w.multiplyScalar(0.9); }
      m.rotation.x += m.userData.w.x * dt; m.rotation.z += m.userData.w.z * dt;
    }
  }
  demo() { this.setState({ n: 31, last: null }); this.camBase = { dist: 10, height: 5, angle: 0.25 }; this.camTarget.set(0, 4.2, 0); }
}
