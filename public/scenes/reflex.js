// Reflexes: a giant arcade button in the middle of the table glows red while you wait and flashes green: tap now!
// Each player has a podium around it that pops up with their reaction time.
import { THREE, BaseView, plastic, labelSprite } from './common.js';
import { turnHud } from './hud.js';
import { t } from '../i18n.js';

export default class ReflexView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')}${p.early ? ' · ⚠' : p.ms != null ? ` · ${p.ms} ms` : ''}`), score: `<h4>${ui.t('round', { n: s.round })} / ${s.rounds}</h4>` };
  }

  constructor(engine) {
    super(engine, { felt: '#1a1838' });
    this.camBase = { dist: 13, height: 10, angle: 0 };
    this.camTarget.set(0, 1, 0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 0.9, 64), plastic('#26233f'));
    base.position.y = 0.45; base.castShadow = true; this.scene.add(base);
    this.domeMat = new THREE.MeshPhysicalMaterial({ color: '#ff2b3a', emissive: '#ff0018', emissiveIntensity: 0.6, roughness: 0.15, clearcoat: 1 });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), this.domeMat);
    this.dome.position.y = 0.9; this.dome.scale.y = 0.55; this.dome.castShadow = true; this.scene.add(this.dome);
    this.light = new THREE.PointLight('#ff2b3a', 30, 18); this.light.position.set(0, 3, 0); this.scene.add(this.light);
    this.pods = []; this.phase = 'wait'; this.flash = 0;
  }

  build(players) {
    const n = players.length;
    players.forEach((p, i) => {
      // an arc of podiums behind the button
      const th = Math.PI * (0.12 + 0.76 * (n === 1 ? 0.5 : i / (n - 1)));
      const x = -Math.cos(th) * 7, z = -Math.sin(th) * 4.6 + 0.6;
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1, 24), plastic(p.color));
      pod.position.set(x, 0.5, z); pod.castShadow = true; this.scene.add(pod);
      const name = labelSprite(p.name, { size: 0.5, color: p.color }); name.position.set(x, -0.1, z + 0.9); this.scene.add(name);
      this.pods.push({ pod, x, z, h: 1, target: 1, label: null, key: '' });
    });
  }

  setState(s) {
    if (!this.pods.length) this.build(s.players);
    if (s.phase === 'go' && this.phase !== 'go') {
      this.flash = 1;
      if (this.isGame) { const el = document.createElement('div'); el.className = 'bigflash'; el.textContent = t('rf.go'); this.getOverlay().appendChild(el); setTimeout(() => el.remove(), 1800); }
    }
    this.phase = s.phase;
    const green = s.phase === 'go', idle = s.phase === 'result' || s.phase === 'over';
    this.domeMat.color.set(green ? '#22e36b' : idle ? '#7c6cff' : '#ff2b3a');
    this.domeMat.emissive.set(green ? '#11ff66' : idle ? '#5b3cff' : '#ff0018');
    this.light.color.set(this.domeMat.emissive);
    const best = Math.max(1, ...s.players.map(p => p.score));
    s.players.forEach((p, i) => {
      const d = this.pods[i]; if (!d) return;
      d.target = 0.6 + 3.4 * Math.max(0, p.score) / best;
      const key = p.early ? '⚠' : p.ms != null ? `${p.ms} ms` : '';
      if (key !== d.key) {
        d.key = key; if (d.label) this.scene.remove(d.label); d.label = null;
        if (key) { d.label = labelSprite(key, { size: 0.55, bg: p.early ? 'rgba(220,38,38,.9)' : p.id === s.fastest ? 'rgba(34,197,94,.95)' : 'rgba(15,12,40,.85)' }); this.scene.add(d.label); }
      }
      if (p.id === s.fastest && key && d.label) d.label.material.color.set('#fff');
    });
  }

  frame(dt, t) {
    const k = 1 - Math.pow(0.01, dt);
    for (const d of this.pods) {
      d.h += (d.target - d.h) * k;
      d.pod.scale.y = d.h; d.pod.position.y = d.h / 2;
      if (d.label) d.label.position.set(d.x, d.h + 0.7, d.z);
    }
    this.flash = Math.max(0, this.flash - dt * 2);
    const pulse = this.phase === 'wait' ? 0.45 + Math.sin(t * 3) * 0.1 : this.phase === 'go' ? 1.4 + this.flash : 0.5;
    this.domeMat.emissiveIntensity = pulse;
    this.light.intensity = 20 + pulse * 30;
    this.dome.scale.y = 0.55 - this.flash * 0.12;
  }

  demo() {
    const P = (name, color, score, ms) => ({ name, color, score, ms });
    this.setState({ phase: 'go', players: [P('Ana', '#ff3b4e', 9, 241), P('Leo', '#2f7bff', 6, 305), P('Mia', '#22c55e', 12, 198), P('Sam', '#ffcc00', 3, null), P('Iris', '#a855f7', 7, 289)], fastest: null });
    this.pods.forEach(d => d.h = d.target);
    this.camBase = { dist: 10, height: 7, angle: 0.2 };
  }
}
