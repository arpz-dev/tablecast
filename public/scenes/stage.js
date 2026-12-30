// A TV-show studio for the party and word games: a glowing stage, one podium per player (taller the more points
// they have) and a big screen at the back. The game's own content (drawing, word, timer...) goes in an HTML panel
// over the 3D view, crisp at any size.
import { THREE, BaseView, labelSprite, plastic, canvasTex, animate, ease } from './common.js';
import { turnHud } from './hud.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMOJI_FONT = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';

export class StageView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score ?? 0} ${ui.t('y.pts')}`) }; }

  constructor(engine, { icon = '🎤', accent = '#ff5fb7', base = '#2a1660', title = '' } = {}) {
    super(engine, { table: false });
    this.accent = accent;
    const s = this.scene;
    s.background = new THREE.Color('#0a0820');
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.4, 0.4, 64), new THREE.MeshStandardMaterial({ color: base, roughness: 0.35, metalness: 0.2 }));
    floor.position.y = -0.2; floor.receiveShadow = true; s.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(13.1, 0.12, 8, 96), new THREE.MeshBasicMaterial({ color: accent }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; s.add(ring);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(6, 0.08, 8, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }));
    inner.rotation.x = Math.PI / 2; inner.position.y = 0.02; s.add(inner);
    // back wall: a big screen framed by light strips
    this.screenCv = document.createElement('canvas'); this.screenCv.width = 1024; this.screenCv.height = 576;
    this.screenTex = new THREE.CanvasTexture(this.screenCv); this.screenTex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: this.screenTex }));
    scr.position.set(0, 6.2, -9); s.add(scr);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(16.8, 9.8, 0.3), new THREE.MeshStandardMaterial({ color: '#15102e', roughness: 0.6 }));
    frame.position.set(0, 6.2, -9.25); s.add(frame);
    for (const x of [-9, 9]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 10, 0.25), new THREE.MeshBasicMaterial({ color: accent })); strip.position.set(x, 5, -9); s.add(strip); }
    const spot = new THREE.PointLight(accent, 30, 30); spot.position.set(0, 8, 4); s.add(spot);
    this.icon = icon; this.title = title;
    this.drawScreen();
    this.podiums = []; this.ids = '';
    this.camBase = { dist: 15, height: 6.5, angle: 0 };
    this.camTarget.set(0, 3, -1);
  }

  // the big screen: an icon on a gradient, or whatever draw(g, w, h) paints
  drawScreen(draw) {
    const g = this.screenCv.getContext('2d'), w = 1024, h = 576;
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b1a6e'); gr.addColorStop(1, this.accent); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (draw) draw(g, w, h);
    else {
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `300px ${EMOJI_FONT}`; g.fillText(this.icon, w / 2, h / 2 + 20);
    }
    this.screenTex.needsUpdate = true;
  }

  // podiums in an arc at the front of the stage; `turn` is the index to light up
  setPlayers(players, turn = -1) {
    const ids = players.map(p => p.id || p.name).join();
    if (ids !== this.ids) {
      this.ids = ids; this.podiums.forEach(p => this.scene.remove(p.g)); this.podiums = [];
      const n = players.length, span = Math.min(16, 2.4 * n);
      players.forEach((p, i) => {
        const x = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1), z = 3.2 - Math.abs(x) * 0.12;
        const g = new THREE.Group(); g.position.set(x, 0, z); this.scene.add(g);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1, 32), plastic(p.color)); col.castShadow = true; g.add(col);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 32), new THREE.MeshBasicMaterial({ color: '#ffffff' })); g.add(cap);
        const name = labelSprite(p.name, { size: n > 7 ? 0.55 : 0.7, color: p.color }); g.add(name);
        this.podiums.push({ g, col, cap, name, h: 1, score: null, label: null, p });
      });
    }
    const max = Math.max(1, ...players.map(p => p.score || 0));
    players.forEach((p, i) => {
      const pd = this.podiums[i]; if (!pd) return;
      const h = 0.8 + ((p.score || 0) / max) * 2.2;
      if (Math.abs(h - pd.h) > 0.01) { const h0 = pd.h; animate(500, e => this.sizePodium(pd, h0 + (h - h0) * e), { easing: ease.out }); pd.h = h; }
      else this.sizePodium(pd, pd.h);
      if (pd.score !== p.score) {
        pd.score = p.score; if (pd.label) pd.g.remove(pd.label);
        pd.label = labelSprite(String(p.score ?? 0), { size: 0.6, bg: 'rgba(255,255,255,.92)', color: '#15102e' }); pd.g.add(pd.label); this.sizePodium(pd, pd.h);
      }
      pd.turn = i === turn;
    });
  }
  sizePodium(pd, h) {
    pd.col.scale.y = h; pd.col.position.y = h / 2; pd.cap.position.y = h + 0.04;
    pd.name.position.set(0, 0.45, 1.05);
    if (pd.label) pd.label.position.set(0, h + 0.7, 0);
  }

  // the HTML panel over the 3D view (game screen only; thumbnails show just the studio)
  panel(html, cls = '') {
    if (!this.isGame) return null;
    if (!this.pn) { this.pn = document.createElement('div'); this.getOverlay().appendChild(this.pn); }
    this.pn.className = 'sp-panel ' + cls;
    if (this.lastHtml !== html) { this.pn.innerHTML = html; this.lastHtml = html; }
    return this.pn;
  }
  // keep every [data-left] countdown in the panel running between states
  timer(s) { this.end = s.left ? performance.now() + s.left : 0; }

  frame(dt, t) {
    for (const pd of this.podiums) {
      const k = pd.turn ? 1 + Math.sin(t * 6) * 0.06 : 1;
      pd.cap.scale.set(k, 1, k); pd.cap.material.color.set(pd.turn ? this.accent : '#ffffff');
    }
    if (this.pn) {
      const el = this.pn.querySelector('.sp-time');
      if (el) { const sec = this.end ? Math.max(0, Math.ceil((this.end - performance.now()) / 1000)) : 0; const txt = sec ? `⏱ ${sec}` : ''; if (el.textContent !== txt) { el.textContent = txt; el.classList.toggle('hurry', sec > 0 && sec <= 5); } }
    }
    this.frame2?.(dt, t);
  }
}
