// Tapas Round: everyone sits round the table with their hand face down; the tapas they keep pile up face up in
// front of them, flipped over all at once when the last player has picked. A tick floats over those who have picked.
import { THREE, BaseView, animate, labelSprite } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud } from './hud.js';
import { Hands, seat } from './eights.js';
import { TAPAS } from '../games/tapas.js';

const BORDER = { cq: '#b45309', to: '#facc15', br: '#ef4444', j1: '#be123c', j2: '#be123c', j3: '#be123c', p1: '#65a30d', p2: '#94a3b8', p3: '#a855f7', sa: '#e5e7eb', fl: '#f59e0b' };
const EMO = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
export const tapaFace = k => { const key = k.replace('*', ''), x3 = k.endsWith('*'); return { key: 'tp' + k, paint(g, w, h) {
  g.fillStyle = '#fff7ed'; g.fillRect(0, 0, w, h);
  g.strokeStyle = BORDER[key]; g.lineWidth = 22; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 20); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `130px ${EMO}`; g.fillText(TAPAS[key].e, w / 2, h / 2 - 10);
  const tag = TAPAS[key].ham ? '×' + TAPAS[key].ham : TAPAS[key].v ? TAPAS[key].v + (x3 ? ' ×3' : '') : '';
  if (tag) { g.fillStyle = '#431407'; g.font = '900 46px Inter, system-ui, sans-serif'; g.fillText(tag, w / 2, h - 62); }
} }; };

export default class TapasView extends BaseView {
  static hud(s, ui) { return { chips: turnHud({ ...s, turnId: null, turn: -1 }, ui, p => `⭐ ${p.score}${p.flan ? ' · 🍮' + p.flan : ''}${s.phase === 'pick' && p.picked ? ' · ✔' : ''}`),
    score: `<div class="ppscore"><div class="ppside"><span>${ui.t('tp.roundLbl')}</span><b>${s.round}/${s.rounds}</b></div></div>` }; }
  constructor(engine) {
    super(engine, { felt: '#7c2d12' });
    this.camBase = { dist: 10, height: 13.5, angle: 0 };
    this.hands = new Hands(this.scene); this.tables = []; this.ticks = [];
  }
  setState(s) {
    const n = s.players.length; this.hands.set(s.players);
    s.players.forEach((p, i) => {
      let tb = this.tables[i];
      if (!tb) { const g = new THREE.Group(); g.position.copy(seat(i, n, 3.3)); g.lookAt(0, 0, 0); g.rotateY(Math.PI); this.scene.add(g); tb = this.tables[i] = { g, key: '' };
        const tk = labelSprite('✔', { size: 0.7, bg: 'rgba(34,197,94,.9)' }); tk.position.copy(seat(i, n, 6)).setY(2.4); this.scene.add(tk); this.ticks[i] = tk; }
      this.ticks[i].visible = s.phase === 'pick' && p.picked;
      const key = p.played.join(',');
      if (tb.key === key) return;
      const grew = p.played.length > (tb.key ? tb.key.split(',').length : 0);
      tb.key = key; tb.g.clear();
      const cols = 6, sc = n > 5 ? 0.6 : 0.8, step = 1.32 * sc;
      p.played.forEach((k, j) => {
        const m = cardMesh(tapaFace(k)); m.scale.setScalar(sc); m.position.set(((j % cols) - (Math.min(p.played.length, cols) - 1) / 2) * step, 0.03 + Math.floor(j / cols) * 0.02, Math.floor(j / cols) * 1.0 * sc); tb.g.add(m);
        if (grew && j === p.played.length - 1 && this.isGame) { m.rotation.z = Math.PI; animate(420, e => { m.rotation.z = Math.PI * (1 - e); m.position.y = 0.03 + Math.sin(e * Math.PI) * 0.8; }); }
      });
    });
  }
  demo() {
    const P = (name, color, played) => ({ name, color, played, cards: 5, score: 12, flan: 1, picked: true });
    this.setState({ players: [P('Ana', '#ff3b4e', ['cq', 'cq', 'to', 'sa', 'p3*']), P('Leo', '#2f7bff', ['br', 'j2', 'fl', 'p1']), P('Mia', '#22c55e', ['to', 'to', 'j3', 'cq']), P('Sam', '#ffcc00', ['p2', 'br', 'br', 'fl'])], phase: 'pick', round: 1, rounds: 3 });
    this.camBase = { dist: 7, height: 9, angle: 0.2 };
  }
}
