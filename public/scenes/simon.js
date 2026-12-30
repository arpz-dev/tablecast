// Echo: a big round toy with four coloured pads that light up (with a tone) to show the sequence; everyone's
// progress pebbles sit round it. The lights are timed locally from the moment the round arrives.
import { THREE, BaseView, plastic, labelSprite } from './common.js';
import { turnHud } from './hud.js';
import { STEP, LEAD } from '../games/simon.js';

export const ECHO_COL = ['#22c55e', '#ef4444', '#facc15', '#3b82f6'];
const TONES = [392, 330, 262, 196];
let actx = null;
function beep(c) {
  try {
    actx ||= new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'triangle'; o.frequency.value = TONES[c]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + STEP / 1000 * 0.7);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + STEP / 1000);
  } catch {}
}

export default class SimonView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => p.out ? '✖' : s.phase === 'input' ? (p.state === 'ok' ? '✔' : p.state === 'fail' ? '✖' : `${p.got}/${s.len}`) : `🧠 ${p.best}`),
    score: `<div class="ppscore"><div class="ppside"><span>${ui.t('sm.len')}</span><b>${s.len}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#1b1446' });
    this.camBase = { dist: 6, height: 11, angle: 0 };
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 0.5, 64), plastic('#16131f')); base.position.y = 0.25; base.castShadow = true; this.scene.add(base);
    this.pads = ECHO_COL.map((col, c) => {
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.45), emissive: col, emissiveIntensity: 0, roughness: 0.35 });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.3, 32, 1, false, c * Math.PI / 2 + 0.05, Math.PI / 2 - 0.1), mat);
      m.position.y = 0.6; m.castShadow = true; this.scene.add(m); return m;
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.42, 48), plastic('#0f0c18')); cap.position.y = 0.72; this.scene.add(cap);
    this.label = null; this.round = -1; this.lit = -1; this.show = null;
  }
  setLabel(text) {
    if (this.label) this.scene.remove(this.label);
    this.label = labelSprite(text, { size: 0.9, bg: 'rgba(0,0,0,0)' }); this.label.position.set(0, 1.1, 0); this.scene.add(this.label);
  }
  light(c) { this.pads.forEach((m, k) => { m.material.emissiveIntensity = k === c ? 1.6 : 0; m.position.y = k === c ? 0.55 : 0.6; }); }
  setState(s) {
    if (s.phase === 'show' && s.seq && s.round !== this.round) { this.round = s.round; this.show = { seq: s.seq, t0: performance.now() }; }
    if (s.phase !== 'show') this.show = null;
    const text = String(s.len || '');
    if (text !== this.labelText) { this.labelText = text; this.setLabel(text); }
  }
  frame() {
    if (!this.show) { if (this.lit !== -1) { this.lit = -1; this.light(-1); } return; }
    const el = performance.now() - this.show.t0 - LEAD, k = Math.floor(el / STEP), inStep = el - k * STEP;
    const c = el >= 0 && k < this.show.seq.length && inStep < STEP * 0.7 ? this.show.seq[k] : -1;
    const id = c < 0 ? -1 : k * 4 + c;
    if (id !== this.lit) { this.lit = id; this.light(c); if (c >= 0 && this.isGame) beep(c); }
  }
  demo() { this.setState({ phase: 'input', len: 7, round: 7 }); this.light(1); this.camBase = { dist: 5, height: 8, angle: 0.2 }; }
}
