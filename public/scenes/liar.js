// Liar's Dice: a leather cup and a little pile of dice for each player around the table. During the bidding the
// cups stay down; when someone calls, they all lift and the dice of the bid face light up.
import { THREE, BaseView, animate, labelSprite, latheFromPoints, plastic, ease } from './common.js';
import { turnHud, flash } from './hud.js';
import { dieMesh, showFace } from './dice3d.js';
import { t } from '../i18n.js';

const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export default class LiarView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => p.n ? '🎲'.repeat(Math.min(5, p.n)) : '✖'),
      score: s.bid ? `<div class="ppscore"><div class="ppside"><span>${ui.t('ld.bidNow')}</span><b>${s.bid.q} × ${FACE[s.bid.f]}</b></div><div class="sub">${ui.t('ld.onTable', { n: s.total })}</div></div>` : `<h4>${ui.t('ld.onTable', { n: s.total })}</h4>` };
  }

  constructor(engine) {
    super(engine, { felt: '#4a1d1d' });
    this.camBase = { dist: 13, height: 11, angle: 0 };
    this.camTarget.set(0, 0.5, 0);
    this.cupGeo = latheFromPoints([[0, 0], [0.95, 0], [1.05, 0.1], [0.98, 0.2], [0.8, 1.6], [0.84, 1.7], [0, 1.72]]);
    this.cupMat = new THREE.MeshStandardMaterial({ color: '#5b3420', roughness: 0.7 });
    this.seats = []; this.bidKey = ''; this.revealKey = ''; this.round = -1;
  }
  build(players) {
    const n = players.length, R = Math.min(7.5, 4 + n * 0.5);
    players.forEach((p, i) => {
      const a = Math.PI / 2 + (i / n) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a - Math.PI / 2; this.scene.add(g);
      const cup = new THREE.Mesh(this.cupGeo, this.cupMat); cup.castShadow = true; g.add(cup);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.14, 32, 1, true), plastic(p.color)); band.position.y = 1.35; cup.add(band);
      const dice = [];
      for (let k = 0; k < 5; k++) { const d = dieMesh(0.42); d.position.set((k % 3 - 1) * 0.47, 0.21, k < 3 ? -0.2 : 0.25); d.visible = false; g.add(d); dice.push(d); }
      const name = labelSprite(p.name, { size: 0.55, color: p.color }); name.position.set(0, 2.6, 0); g.add(name);
      this.seats.push({ g, cup, dice, lift: 0, want: 0 });
    });
    this.bidLabel = labelSprite(' ', { size: 1.1 }); this.bidLabel.position.set(0, 2.2, 0); this.scene.add(this.bidLabel);
  }
  setBid(text) {
    if (text === this.bidText) return; this.bidText = text;
    this.scene.remove(this.bidLabel);
    this.bidLabel = labelSprite(text, { size: 1.1, border: '#ffcc00' }); this.bidLabel.position.set(0, 2.2, 0); this.scene.add(this.bidLabel);
    this.bidLabel.visible = !!text.trim();
  }
  setState(s) {
    if (!this.seats.length) this.build(s.players);
    const showing = s.phase === 'reveal' || s.over;
    s.players.forEach((p, i) => {
      const seat = this.seats[i];
      seat.want = showing ? 1 : 0;
      seat.dice.forEach((d, k) => {
        d.visible = k < p.n + (showing && s.reveal?.loser === i ? 1 : 0);
        const v = p.dice?.[k];
        if (v) { showFace(d, v, (k * 1.3) % 0.6 - 0.3); d.userData.match = showing && s.reveal && v === s.reveal.f; }
        else { showFace(d, 1 + ((k * 3 + i) % 6), k * 0.7); d.userData.match = false; }
      });
      seat.cup.visible = p.n > 0 || showing;
    });
    this.setBid(s.bid ? `${s.bid.q} × ${FACE[s.bid.f]}` : ' ');
    // shake the cups at the start of a round
    if (s.round !== this.round) {
      const first = this.round === -1; this.round = s.round;
      if (!first && this.isGame) this.seats.forEach((seat, i) => animate(700, (e, tt) => { seat.cup.position.x = Math.sin(tt * 30) * 0.12 * (1 - e); seat.cup.position.y = Math.abs(Math.sin(tt * 20)) * 0.2 * (1 - e); }, { delay: i * 40 }));
    }
    const rk = s.reveal ? `${s.round}` : '';
    if (rk && rk !== this.revealKey && showing) { this.revealKey = rk; flash(this, s.reveal.count >= s.reveal.q ? t('ld.true', { n: s.reveal.count }) : t('ld.lie', { n: s.reveal.count })); }
  }
  frame(dt, tm) {
    for (const seat of this.seats) {
      seat.lift += (seat.want - seat.lift) * Math.min(1, dt * 6);
      seat.cup.position.y = seat.lift * 2.4; seat.cup.rotation.x = seat.lift * 0.5; seat.cup.position.z = -seat.lift * 0.9;
      for (const d of seat.dice) { const glow = d.userData.match && seat.lift > 0.5; d.position.y = 0.21 + (glow ? 0.15 + Math.sin(tm * 6) * 0.08 : 0); }
    }
  }
  demo() {
    const P = (name, color, n, dice) => ({ name, color, n, dice });
    this.setState({ players: [P('Ana', '#ff3b4e', 5, [2, 3, 5, 5, 6]), P('Leo', '#2f7bff', 3, [1, 5, 4]), P('Mia', '#22c55e', 4, [5, 2, 2, 6]), P('Sam', '#ffcc00', 2, [3, 5])], bid: { q: 4, f: 5 }, phase: 'reveal', reveal: { q: 4, f: 5, count: 5, loser: 9 }, round: 1 });
    this.seats.forEach(x => x.lift = 1); this.frame(0, 0);
    this.camBase = { dist: 11, height: 8, angle: 0.2 };
  }
}
