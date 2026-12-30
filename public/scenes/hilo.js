// Higher or Lower: the current card stands big in the middle, the last one beside it, and the deck waits on the right.
import { THREE, BaseView, animate, ease, labelSprite } from './common.js';
import { cardMesh, setFace, CARD } from './cardmesh.js';
import { flash } from './hud.js';
import { t } from '../i18n.js';

export default class HiLoView extends BaseView {
  static hud(s, ui) {
    const small = s.players.length > 5;
    const mark = p => s.phase === 'show' ? (p.right ? '✅' : p.right === false ? '❌' : '·') + (p.guess ? (p.guess === 'hi' ? ' ⬆' : ' ⬇') : '') : p.guessed ? '✔' : '…';
    return { chips: s.players.map(p => ui.chip(p, { small, sub: `${p.score} ${ui.t('y.pts')} · ${mark(p)}${p.streak >= 2 ? ` · 🔥${p.streak}` : ''}` })).join(''),
      score: `<div class="ppscore"><div class="ppside"><span>${ui.t('hl.card')}</span><b>${s.n}/${s.cards}</b></div></div>` };
  }
  constructor(engine) {
    super(engine, { felt: '#0f5a3c' });
    this.camBase = { dist: 10, height: 7, angle: 0 };
    this.camTarget.set(0, 1.6, 0);
    const k = 2.4;
    this.cur = cardMesh(null); this.cur.scale.setScalar(k); this.cur.position.set(0, 1.8, 0.5); this.scene.add(this.cur);
    this.prev = cardMesh(null); this.prev.scale.setScalar(k * 0.8); this.prev.position.set(-4.4, 1.45, 0.8); this.prev.visible = false; this.scene.add(this.prev);
    this.deck = new THREE.Group();
    for (let i = 0; i < 12; i++) { const c = cardMesh(null); c.scale.setScalar(k * 0.8); c.position.y = i * CARD.t * k * 0.8; c.rotation.y = (Math.random() - 0.5) * 0.05; this.deck.add(c); }
    this.deck.position.set(4.4, 0.05, 0.8); this.scene.add(this.deck);
    // stand the cards up a little so they read well from the camera
    for (const m of [this.cur, this.prev]) m.rotation.x = 0.9;
    this.key = '';
  }
  setState(s) {
    const key = `${s.n}:${s.phase}`;
    if (key === this.key) return;
    const flip = this.key && s.phase === 'show' && this.isGame;
    this.key = key;
    if (s.prev) { setFace(this.prev, s.prev); this.prev.visible = true; }
    if (flip) {
      const c = this.cur, from = this.deck.position.clone().setY(0.6), to = new THREE.Vector3(0, 1.8, 0.5);
      setFace(c, s.card); this.flying = true;
      animate(650, (e, tt) => { c.position.lerpVectors(from, to, e); c.position.y += Math.sin(tt * Math.PI) * 2; c.rotation.z = Math.PI * (1 - e); }, { easing: ease.out }).then(() => { this.flying = false; });
      flash(this, s.card.r === s.prev.r ? '=' : s.card.r > s.prev.r ? t('hl.higher') + ' ⬆' : t('hl.lower') + ' ⬇', 'small');
    } else setFace(this.cur, s.card);
  }
  frame(dt, tm) { if (!this.flying) this.cur.position.y = 1.8 + Math.sin(tm * 1.5) * 0.05; }
  demo() { this.setState({ n: 3, phase: 'guess', card: { r: 9, s: 1 }, prev: { r: 4, s: 0 } }); this.camBase = { dist: 8, height: 5.5, angle: 0.15 }; }
}
