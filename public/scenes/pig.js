// Pig: one big die on the felt and a column per player that grows towards 100; the turn's points glow on top of
// the current player's column until they bank them (or roll a 1 and lose them).
import { THREE, BaseView, Die, plastic, labelSprite } from './common.js';
import { turnHud } from './hud.js';

const H = 6; // column height at 100 points

export default class PigView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `${p.score} / ${s.goal}`), score: `<div class="ppscore"><div class="ppside"><span>${ui.t('pig.pot')}</span><b>${s.pot}</b></div></div>` };
  }

  constructor(engine) {
    super(engine, { felt: '#5a1f3a' });
    this.camBase = { dist: 13, height: 9, angle: 0 };
    this.camTarget.set(0, 2.2, 0);
    this.die = new Die(this.scene, 1.6);
    this.die.mesh.position.set(0, 0.8, 3.2);
    this.cols = []; this.rollId = -1;
    this.potMat = new THREE.MeshStandardMaterial({ color: '#ffd84d', emissive: '#ffb020', emissiveIntensity: 0.6, transparent: true, opacity: 0.75 });
  }

  build(players) {
    const n = players.length, w = Math.min(1.4, 11 / n);
    players.forEach((p, i) => {
      const x = (i - (n - 1) / 2) * w * 1.25;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.55, 0.2, 32), plastic('#2a2440'));
      base.position.set(x, 0.1, -1.6); this.scene.add(base);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.42, H, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.05, side: THREE.DoubleSide }));
      glass.position.set(x, 0.2 + H / 2, -1.6); this.scene.add(glass);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.38, w * 0.38, 1, 32), plastic(p.color)); bar.position.set(x, 0.2, -1.6); bar.scale.y = 0.001; this.scene.add(bar);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.38, w * 0.38, 1, 32), this.potMat); pot.position.set(x, 0.2, -1.6); pot.scale.y = 0.001; this.scene.add(pot);
      const name = labelSprite(p.name, { size: Math.min(0.6, w * 0.45), color: p.color }); name.position.set(x, -0.2, -0.6); this.scene.add(name);
      this.cols.push({ bar, pot, x, h: 0, ph: 0, label: null, score: -1 });
    });
  }

  setState(s) {
    if (!this.cols.length) this.build(s.players);
    s.players.forEach((p, i) => {
      const c = this.cols[i]; if (!c) return;
      c.target = Math.min(1, p.score / s.goal) * H;
      c.potTarget = i === s.turn && !s.over ? Math.min(1, s.pot / s.goal) * H : 0;
      if (c.score !== p.score) {
        c.score = p.score;
        if (c.label) this.scene.remove(c.label);
        c.label = labelSprite(String(p.score), { size: 0.55 }); this.scene.add(c.label);
      }
    });
    this.turn = s.turn;
    if (s.rollId !== this.rollId) {
      const first = this.rollId === -1; this.rollId = s.rollId;
      if (!first && this.isGame) this.die.roll(s.die, new THREE.Vector3((Math.random() - 0.5) * 3, 0, 3 + Math.random()), new THREE.Vector3(6, 3, 6));
      else this.die.roll(s.die, new THREE.Vector3(0, 0, 3.2));
    }
    this.bust = s.bust && s.rollId;
  }

  frame(dt, t) {
    const k = 1 - Math.pow(0.002, dt);
    this.cols.forEach((c, i) => {
      c.h += ((c.target || 0) - c.h) * k; c.ph += ((c.potTarget || 0) - c.ph) * k;
      c.bar.scale.y = Math.max(0.001, c.h); c.bar.position.y = 0.2 + c.h / 2;
      c.pot.scale.y = Math.max(0.001, c.ph); c.pot.position.y = 0.2 + c.h + c.ph / 2;
      if (c.label) c.label.position.set(c.x, 0.7 + c.h + c.ph, -1.6);
      c.bar.material.emissive?.set(i === this.turn ? '#333' : '#000');
    });
    this.potMat.emissiveIntensity = 0.5 + Math.sin(t * 6) * 0.2;
  }

  demo() {
    const P = (name, color, score) => ({ name, color, score });
    this.setState({ players: [P('Ana', '#ff3b4e', 72), P('Leo', '#2f7bff', 45), P('Mia', '#22c55e', 88), P('Sam', '#ffcc00', 30)], turn: 1, pot: 18, goal: 100, die: 5, rollId: 1 });
    this.cols.forEach(c => { c.h = c.target; c.ph = c.potTarget; });
    this.frame(0, 0);
    this.camBase = { dist: 10, height: 6, angle: 0.25 };
  }
}
