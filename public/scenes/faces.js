// Face Detective on the big screen: both teams' boards side by side (faces still in play and the ones turned down),
// the last questions with their answers, and the secret people when a round ends.
import { THREE, BaseView, plastic, canvasTex } from './common.js';
import { sidesHud, flash } from './hud.js';
import { faceURL, drawFace } from '../pads/face.js';
import { t } from '../i18n.js';
import { esc } from './stage.js';

export default class FacesView extends BaseView {
  static hud(s, ui) { return { chips: sidesHud(s, ui, { A: `${ui.t('team', { x: 'A' })} · ${s.wins.A}`, B: `${ui.t('team', { x: 'B' })} · ${s.wins.B}` }) }; }
  static overTitle(s, ui) { return s.winner ? ui.t('teamWins', { x: s.winner }) : null; }
  constructor(engine) {
    super(engine, { felt: '#1f3d6b' });
    // two little 3D boards of flip-up cards on the table, one per team
    this.boards = ['A', 'B'].map((side, k) => {
      const g = new THREE.Group(); g.position.set(k ? 4.2 : -4.2, 0, 0); g.rotation.y = k ? -0.25 : 0.25; this.scene.add(g);
      const base = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 5.4), plastic(k ? '#2f7bff' : '#ff3b4e')); base.position.y = 0.15; g.add(base);
      return { g, cards: [] };
    });
    this.camBase = { dist: 12, height: 10, angle: 0 }; this.camTarget.set(0, 0.6, 0.5);
    this.key = ''; this.rev = null;
  }
  build(faces) {
    for (const b of this.boards) {
      b.cards.forEach(c => b.g.remove(c)); b.cards = [];
      faces.forEach((f, i) => {
        const tex = canvasTex(128, 128, (g, w) => drawFace(g, f, w));
        const card = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.06), [0, 0, 0, 0, 1, 0].map(k => k ? new THREE.MeshStandardMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ color: '#f3efe2' })));
        const x = (i % 6) - 2.5, z = Math.floor(i / 6) - 1.5;
        card.position.set(x * 1.18, 0.85, z * 1.22); card.rotation.x = -0.35; b.g.add(card); b.cards.push(card);
      });
    }
  }
  setState(s) {
    const key = s.faces.map(f => f.name).join();
    if (key !== this.key) { this.key = key; this.build(s.faces); }
    ['A', 'B'].forEach((side, k) => { const down = new Set(s.down[side]); this.boards[k].cards.forEach((c, i) => { const d = down.has(i); c.rotation.x = d ? Math.PI / 2 : -0.35; c.position.y = d ? 0.36 : 0.85; }); });
    if (s.reveal && s.reveal !== this.rev && JSON.stringify(s.reveal) !== JSON.stringify(this.rev)) { if (this.rev !== null) flash(this, s.reveal.right ? '🎯' : '❌', 'small'); this.rev = s.reveal; }
    if (this.rev === null) this.rev = s.reveal;
    if (!this.isGame) return;
    const o = this.getOverlay();
    if (!this.pn) { this.pn = document.createElement('div'); this.pn.className = 'fd-panel'; o.appendChild(this.pn); }
    const log = s.log.slice().reverse().map(l => `<div class="fd-l ${l.side}"><b>${esc(l.by)}</b> ${t('fd.q.' + l.q)} <i>${l.yes ? t('fd.y') : t('fd.n')}</i></div>`).join('');
    const sec = s.reveal && s.phase === 'reveal' ? `<div class="fd-sec">${['A', 'B'].map(x => `<div><small>${t('team', { x })}</small><img src="${faceURL(s.faces[s.reveal.secrets[x]], 120)}"><b>${esc(s.faces[s.reveal.secrets[x]].name)}</b></div>`).join('')}</div>` : '';
    this.pn.innerHTML = `<div class="fd-up"><span>${t('team', { x: 'A' })}: ${24 - s.down.A.length}</span><span>${t('team', { x: 'B' })}: ${24 - s.down.B.length}</span></div>${sec}${log}`;
  }
  demo() {
    const f = (hair, o = {}) => ({ hair, long: false, glasses: false, hat: false, beard: false, moustache: false, earrings: false, skin: 1, name: 'X', ...o });
    const faces = Array.from({ length: 24 }, (_, i) => f(i % 6, { glasses: i % 3 === 0, hat: i % 5 === 1, beard: i % 4 === 2, long: i % 2 === 1 && i % 6 !== 5, skin: i % 4, earrings: i % 7 === 3, name: 'N' + i }));
    this.setState({ faces, down: { A: [1, 4, 7, 9, 13], B: [2, 3, 8] }, log: [], wins: { A: 0, B: 0 }, reveal: null, phase: 'play' });
    this.camBase = { dist: 9, height: 8, angle: 0 };
  }
}
