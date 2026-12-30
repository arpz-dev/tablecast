// Rock, Paper, Scissors: every player has a podium round the table with a big hand above it. While picking the
// hands bob as fists; on the count of three they all open at once.
import { THREE, BaseView, animate, ease, labelSprite, plastic, canvasTex } from './common.js';
import { flash } from './hud.js';
import { t } from '../i18n.js';

import { EMOJI } from '../games/rps.js';

const HS = 2.2; // hand size on screen
const cache = {};
// a square sprite with one big emoji on it (textures cached: there are only four faces)
function handSprite(txt) {
  const tex = cache[txt] ||= canvasTex(256, 256, (g, w) => { g.font = '200px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, w / 2 + 12); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(HS, HS, 1); return sp;
}

export default class RPSView extends BaseView {
  static hud(s, ui) {
    const small = s.players.length > 5;
    return { chips: s.players.map(p => ui.chip(p, { small, sub: `${p.score} ${ui.t('y.pts')}${s.phase === 'show' ? ` · ${EMOJI[p.pick] || ''} +${p.got}` : p.picked ? ' · ✔' : ' · …'}` })).join(''), score: `<h4>${ui.t('round', { n: s.round })} / ${s.rounds}</h4>` };
  }
  constructor(engine) {
    super(engine, { felt: '#2d1b4e' });
    this.camBase = { dist: 13, height: 9, angle: 0 };
    this.camTarget.set(0, 1.5, 0);
    this.seats = []; this.revealId = -1;
  }
  build(players) {
    const n = players.length, r = n <= 4 ? 4 : 5.5;
    this.seats = players.map((p, i) => {
      const a = Math.PI / 2 + (i / n) * Math.PI * 2 + (n % 2 ? 0 : Math.PI / n), pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.75);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.5, 32), plastic(p.color)); pod.position.copy(pos).setY(0.25); pod.castShadow = true; this.scene.add(pod);
      const name = labelSprite(p.name, { size: 0.9, color: p.color }); name.position.copy(pos).setY(0.9).add(new THREE.Vector3(0, 0, 0.9)); this.scene.add(name);
      return { pos, hand: null, k: '' };
    });
  }
  show(i, txt) {
    const s = this.seats[i]; if (s.k === txt) return; s.k = txt;
    if (s.hand) this.scene.remove(s.hand);
    s.hand = handSprite(txt); s.hand.position.copy(s.pos).setY(2); this.scene.add(s.hand);
  }
  setState(s) {
    if (!this.seats.length) this.build(s.players);
    const reveal = s.phase === 'show' || s.over;
    s.players.forEach((p, i) => this.show(i, reveal && p.pick ? EMOJI[p.pick] : p.picked ? '✊' : '❔'));
    if (reveal && s.revealId !== this.revealId) {
      const fresh = this.revealId !== -1; this.revealId = s.revealId;
      if (fresh && this.isGame) {
        this.seats.forEach(st => { const h = st.hand; animate(500, e => { h.scale.setScalar(HS * (0.4 + e * 0.6)); }, { easing: ease.out }); });
        const top = s.players.slice().sort((a, b) => b.got - a.got)[0];
        if (top?.got) setTimeout(() => flash(this, `${EMOJI[top.pick]} ${top.name}`, 'small'), 500);
      }
    }
    this.picking = !reveal;
  }
  frame(dt, tm) { if (this.picking) this.seats.forEach((s, i) => { if (s.hand) s.hand.position.y = 2 + Math.abs(Math.sin(tm * 5 + i)) * 0.3; }); }
  demo() {
    const P = (name, color, pick) => ({ name, color, pick, picked: true, got: 0, score: 0 });
    this.setState({ phase: 'show', revealId: 1, players: [P('Ana', '#ff3b4e', 'rock'), P('Leo', '#2f7bff', 'paper'), P('Mia', '#22c55e', 'scissors'), P('Sam', '#ffcc00', 'paper')] });
    this.camBase = { dist: 10, height: 7, angle: 0.2 };
  }
}
