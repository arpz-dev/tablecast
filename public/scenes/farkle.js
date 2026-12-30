// Farkle: six dice tumble on the felt; the ones set aside line up at the front. A roll with nothing to score
// flashes FARKLE!. Shut the Box (below) shares the dice handling.
import { THREE, BaseView, Die, labelSprite } from './common.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

export default class FarkleView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} / ${s.goal}`), score: `<div class="ppscore"><div class="ppside"><span>${ui.t('pig.pot')}</span><b>${s.pot}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#3b1f5a' });
    this.camBase = { dist: 10, height: 10, angle: 0 };
    this.camTarget.set(0, 0, 0.8);
    this.dice = Array.from({ length: 6 }, () => new Die(this.scene, 1));
    this.dice.forEach((d, k) => d.mesh.position.set((k - 2.5) * 1.4, 0.5, -1));
    this.rollId = -1; this.potLabel = null;
  }
  setState(s) {
    const kept = s.kept || [], live = s.dice || [];
    if (s.rollId !== this.rollId) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      live.forEach((v, k) => {
        const d = this.dice[k], to = new THREE.Vector3((Math.random() - 0.5) * 6, 0, -2 + (Math.random() - 0.5) * 2.5);
        if (first || !this.isGame) { d.roll(v, new THREE.Vector3((k - 2.5) * 1.4, 0, -1.5)); return; }
        d.roll(v, to, new THREE.Vector3(to.x * 0.3, 3, 5));
      });
      if (s.farkle && this.isGame) setTimeout(() => flash(this, 'FARKLE!'), 900);
    }
    // the dice set aside this turn wait in a row near the players
    const kk = s.rollId + ':' + kept.join('');
    if (kk !== this.keptKey) { this.keptKey = kk; kept.forEach((v, k) => { const d = this.dice[live.length + k]; if (!d) return; d.roll(v, new THREE.Vector3((k - (kept.length - 1) / 2) * 1.15, 0, 3.2)); d.mesh.scale.setScalar(0.85); }); }
    this.dice.forEach((d, k) => { d.mesh.visible = k < live.length + kept.length; if (k < live.length) d.mesh.scale.setScalar(1); });
    if (this.potLabel && this.potN !== s.pot) { this.scene.remove(this.potLabel); this.potLabel = null; }
    this.potN = s.pot;
    if (s.pot && !this.potLabel) { this.potLabel = labelSprite(`+${s.pot}`, { size: 0.8, color: '#ffd84d' }); this.potLabel.position.set(0, 1.4, 3.2); this.scene.add(this.potLabel); }
  }
  demo() { this.setState({ dice: [1, 5, 3, 3, 6], kept: [1], pot: 100, rollId: 1 }); this.camBase = { dist: 8, height: 7, angle: 0.25 }; }
}
