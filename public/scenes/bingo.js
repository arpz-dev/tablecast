// Bingo on the big screen: a spinning wire cage full of balls; each call pops a ball out with its number, and the
// board of 1-90 lights up the numbers already called.
import { THREE, BaseView, animate, ease, canvasTex, plastic } from './common.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

const ballTex = {};
function numberTex(n) {
  return ballTex[n] ||= canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#15102e'; g.font = '900 64px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(n, w * 0.25, h / 2 + 4); g.fillText(n, w * 0.75, h / 2 + 4);
  });
}
const COLS = ['#ff3b4e', '#2f7bff', '#22c55e', '#ffcc00', '#a855f7', '#ff8a00'];

export default class BingoView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${ui.t('bi.togo', { n: p.togo })}${p.line ? ' · 📏' : ''}`) }; }
  constructor(engine) {
    super(engine, { felt: '#5a1630' });
    this.cage = new THREE.Group(); this.cage.position.set(-3, 3.4, 0); this.scene.add(this.cage);
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 2), new THREE.MeshStandardMaterial({ color: '#ffd76a', wireframe: true, metalness: 0.8, roughness: 0.3 }));
    this.cage.add(wire);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 12), plastic('#c9a227')); stand.position.set(-3, 1.7, -0.2); this.scene.add(stand);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.4, 32), plastic('#3b2a10')); base.position.set(-3, 0.2, 0); this.scene.add(base);
    this.balls = [];
    for (let k = 0; k < 26; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), plastic(COLS[k % COLS.length]));
      b.position.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3).clampLength(0, 2); b.userData.v = new THREE.Vector3(); this.cage.add(b); this.balls.push(b);
    }
    // the called ball, big, in front of the cage
    this.out = new THREE.Mesh(new THREE.SphereGeometry(1.1, 40, 30), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }));
    this.out.position.set(0, 2.4, 2.5); this.out.visible = false; this.scene.add(this.out);
    this.camBase = { dist: 13, height: 6.5, angle: 0 }; this.camTarget.set(1.6, 2.6, 0);
    this.last = null;
  }
  setState(s) {
    if (s.last !== this.last) {
      const fresh = this.last !== null; this.last = s.last;
      if (s.last) {
        this.out.material.map = numberTex(s.last); this.out.material.color.set(COLS[s.last % COLS.length]); this.out.material.needsUpdate = true; this.out.visible = true;
        this.out.material.color.lerp(new THREE.Color('#ffffff'), 0.55);
        if (fresh && this.isGame) { this.spin = 1; animate(700, e => { this.out.position.set(-3 + 3 * e, 3.4 - 1 * e + Math.sin(e * Math.PI) * 1.2, 2.5 * e); this.out.scale.setScalar(0.3 + 0.7 * e); }, { easing: ease.out }); }
      }
    }
    if (s.claim && s.claim.id !== this.claimId) { if (this.claimId !== undefined) flash(this, s.claim.kind === 'bingo' ? `🎉 BINGO! ${s.claim.name}` : `📏 ${t('bi.lineBtn')} · ${s.claim.name}`); this.claimId = s.claim.id; }
    if (this.claimId === undefined) this.claimId = s.claim?.id ?? null;
    if (!this.isGame) return;
    const set = new Set(s.called);
    const board = Array.from({ length: 90 }, (_, k) => `<i class="${set.has(k + 1) ? 'on' : ''} ${k + 1 === s.last ? 'last' : ''}">${k + 1}</i>`).join('');
    const o = this.getOverlay();
    if (!this.pn) { this.pn = document.createElement('div'); this.pn.className = 'bi-board'; o.appendChild(this.pn); }
    this.pn.innerHTML = `<div class="bi-last">${s.last ?? '—'}</div><div class="bi-n">${s.called.length} / 90</div><div class="bi-grid">${board}</div>`;
  }
  frame(dt, tm) {
    this.spin = Math.max(0, (this.spin || 0) - dt * 0.6);
    this.cage.rotation.z += dt * (0.4 + this.spin * 4); this.cage.rotation.y += dt * 0.2;
    for (const b of this.balls) {
      const v = b.userData.v; v.y -= dt * 4; v.addScaledVector(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), dt * (3 + this.spin * 30));
      b.position.addScaledVector(v, dt);
      if (b.position.length() > 2.2) { b.position.setLength(2.2); v.multiplyScalar(-0.6); }
    }
    if (this.out.visible) this.out.rotation.y = Math.sin(tm * 1.5) * 0.5;
  }
  demo() { this.setState({ called: [12, 45, 7, 88], last: 88, claim: null }); this.camBase = { dist: 10, height: 5, angle: 0.15 }; }
}
