// Chinos: a bar counter with everyone's closed fist; each guess pops up over its player, and when the hands open
// the coins drop on the wood and the total is counted.
import { THREE, BaseView, animate, ease, labelSprite, woodTexture } from './common.js';
import { turnHud, flash } from './hud.js';

const seat = (i, n) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * 4.6, 0, Math.sin(a) * 3.4); };
const coinMat = new THREE.MeshStandardMaterial({ color: '#d9b44a', metalness: 0.9, roughness: 0.25 });

export default class ChinosView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => p.out ? `😎 #${p.place}` : p.guess != null ? `🗣 ${p.guess}` : p.hid ? '✊' : '…'), score: s.said.length ? `<div class="ppscore"><div class="ppside"><span>🗣</span><b>${s.said.join(' · ')}</b></div></div>` : null }; }
  constructor(engine) {
    super(engine, { felt: '#5a2d14' });
    this.camBase = { dist: 9, height: 10, angle: 0 };
    this.coinGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24);
    this.fists = []; this.coins = []; this.labels = []; this.roundId = -1; this.revealKey = '';
  }
  fist(i, p, n) {
    let f = this.fists[i];
    if (!f) {
      f = new THREE.Group();
      const skin = new THREE.MeshStandardMaterial({ color: '#e0a77a', roughness: 0.7 });
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), skin); palm.scale.set(1, 0.8, 1.1); palm.castShadow = true; f.add(palm);
      for (let k = 0; k < 4; k++) { const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 4, 8), skin); fg.rotation.z = Math.PI / 2; fg.position.set(0, 0.1 - k * 0.15, 0.5); f.add(fg); }
      const name = labelSprite(p.name, { size: 0.8, color: p.color }); name.position.set(0, 1.4, 0); f.add(name);
      f.position.copy(seat(i, n)).setY(0.45); f.lookAt(0, 0.45, 0); this.scene.add(f); this.fists[i] = f;
    }
    return f;
  }
  bubble(i, text, n) {
    if (this.labels[i]) this.scene.remove(this.labels[i]);
    this.labels[i] = null; if (text == null) return;
    const l = labelSprite(String(text), { size: 1.4, bg: 'rgba(255,255,255,.92)', color: '#1a1030' }); l.position.copy(seat(i, n).multiplyScalar(0.7)).setY(2.4); this.scene.add(l); this.labels[i] = l;
  }
  setState(s) {
    const n = s.players.length;
    s.players.forEach((p, i) => { const f = this.fist(i, p, n); f.visible = !p.out || (s.reveal && s.reveal.by === i); this.bubble(i, p.out ? null : p.guess, n); });
    if (s.roundId !== this.roundId) { this.roundId = s.roundId; for (const c of this.coins) this.scene.remove(c); this.coins = []; }
    const rk = s.reveal ? `${s.roundId}:${s.reveal.total}` : '';
    if (rk && rk !== this.revealKey) {
      this.revealKey = rk;
      s.reveal.hands.forEach((h, i) => {
        if (h == null) return;
        for (let k = 0; k < h; k++) {
          const c = new THREE.Mesh(this.coinGeo, coinMat); c.castShadow = true; this.scene.add(c); this.coins.push(c);
          const at = seat(i, n).multiplyScalar(0.62), to = at.clone().add(new THREE.Vector3((k - (h - 1) / 2) * 0.5, 0.04, 0)), from = to.clone().setY(1.2);
          if (this.isGame) animate(420, e => c.position.lerpVectors(from, to, e), { delay: i * 120 + k * 60, easing: ease.out }); else c.position.copy(to);
        }
      });
      if (this.isGame) setTimeout(() => flash(this, `= ${s.reveal.total}`, s.reveal.by >= 0 ? 'gold' : ''), 300 + n * 120);
    }
  }
  demo() {
    const ps = [{ name: 'Ana', color: '#ff3b4e', guess: 5 }, { name: 'Leo', color: '#2f7bff', guess: 3 }, { name: 'Mia', color: '#22c55e', guess: 7 }, { name: 'Sam', color: '#ffcc00', guess: null }];
    this.setState({ players: ps, roundId: 1, reveal: { total: 5, by: 0, hands: [2, 0, 3, 0] }, said: [5, 3, 7] });
    this.camBase = { dist: 7, height: 8, angle: 0.2 };
  }
}
