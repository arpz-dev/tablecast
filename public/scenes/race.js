// Shared big-screen view for the solitaire races: one board per player, each in its own split-screen pane.
// A subclass implements build(i) -> THREE.Group and update(board, playerState, i, firstTime).
import { THREE, BaseView, Engine, woodTexture, feltTexture } from './common.js';
import { av } from '../avatars.js';
import { fmt } from '../i18n.js';
import { turnHud } from './hud.js';

const GAP = 12;

export class RaceView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `${ui.fmt(p.score)}${p.done ? (p.solved ? ' · ✅' : ' · ⛔') : ''} · ⏱ ${p.secs}s`) };
  }
  static overTitle(s, ui) {
    if (s.players.length === 1) return ui.fmt(s.msg).replace('🏆 ', '');
    return ui.t('race.wins', { name: s.players[s.winner].name });
  }

  constructor(engine, opts = {}) {
    super(engine, { table: false, ...opts });
    this.woodMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55 });
    this.feltMat = new THREE.MeshStandardMaterial({ map: feltTexture(opts.felt || '#1d3f6e'), roughness: 0.95 });
    this.noOrbit = true;
    this.boards = [];
    this.camBase = { dist: 9, height: 10, angle: 0 };
    this.view = { dist: 7.5, height: 9 }; // per-pane camera
  }

  ensureBoards(n) {
    while (this.boards.length < n) {
      const i = this.boards.length, g = this.build(i);
      g.position.x = i * GAP; this.scene.add(g);
      // each board sits on its own little round table
      const t = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.2, 0.8, 64), this.woodMat); t.position.set(i * GAP, -0.42, 0); t.receiveShadow = true; this.scene.add(t);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.3, 0.04, 64), this.feltMat); f.position.set(i * GAP, 0, 0); f.receiveShadow = true; this.scene.add(f);
      const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
      this.boards.push({ g, cam, seen: false });
    }
  }

  setState(s) {
    this.state = s;
    this.ensureBoards(this.isGame ? s.players.length : 1);
    s.players.forEach((p, i) => { const B = this.boards[i]; if (!B) return; this.update(B.g, p, i, !B.seen); B.seen = true; });
    if (this.isGame) this.renderOverlay();
  }

  renderOverlay() {
    const s = this.state, ov = this.getOverlay(), rects = Engine.splitRects(s.players.length);
    const rank = s.rank || [];
    ov.innerHTML = s.players.map((p, i) => {
      const [x, y, w, h] = rects[i], pos = rank.indexOf(p.id);
      return `<div class="pane" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%">
        ${p.done ? `<div class="bigflash small">${p.solved ? '✅' : '⛔'} ${pos >= 0 ? `#${pos + 1}` : ''}</div>` : ''}
        <div class="tagline" style="--c:${p.color}">${av(p.avatar)} ${this.esc(p.name)} <small>· ${this.esc(fmt(p.score))}</small></div></div>`;
    }).join('');
  }
  esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }

  viewports() {
    if (!this.isGame || !this.state || this.state.players.length < 2) return null;
    const rects = Engine.splitRects(this.state.players.length);
    return this.boards.slice(0, this.state.players.length).map((B, i) => ({ camera: B.cam, rect: rects[i] }));
  }

  frame(dt, t) {
    const v = this.view;
    this.boards.forEach((B, i) => {
      const x = i * GAP, sw = Math.sin(t * 0.25 + i) * 0.4;
      // narrow panes (split screen) need the camera further back to fit the board
      const k = Math.max(1, 1.25 / (B.cam.aspect || 1));
      B.cam.position.set(x + sw, v.height * k, v.dist * k);
      B.cam.lookAt(x, 0, 0.3);
    });
    // single player: the main camera frames board 0
    this.camTarget.set(0, 0, 0.3);
    this.animate?.(dt, t);
  }
}
