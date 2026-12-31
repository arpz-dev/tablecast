// Sneaky Raccoon: hands fanned out face down round the table, the pile of yellow raccoon cards in the middle and a
// police cap over the guard. When a card is slipped away the lights dim for a moment and the TV says something moved.
import { THREE, BaseView, animate, ease, labelSprite } from './common.js';
import { cardMesh } from './cardmesh.js';
import { turnHud, flash } from './hud.js';
import { Hands, seat } from './eights.js';

export const sneakFace = n => ({ key: 'sn' + n, paint(g, w, h) {
  const r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, '#fef3c7'); r.addColorStop(1, '#fcd34d'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3b2412'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px Inter, system-ui, sans-serif'; g.fillText(n, w / 2, h / 2 - 10);
  g.font = '64px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.fillText('🦝', w / 2, h - 60);
} });

export default class SneakView extends BaseView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.guard ? '👮 ' : ''}🂠 ${p.cards}`) }; }
  constructor(engine) {
    super(engine, { felt: '#3f2d5c' });
    this.camBase = { dist: 10, height: 13, angle: 0 };
    this.hands = new Hands(this.scene); this.pile = []; this.playId = -1; this.alertId = -1; this.eventId = -1;
    this.cap = labelSprite('👮', { size: 1.1, bg: 'rgba(0,0,0,0)' }); this.scene.add(this.cap);
  }
  setState(s) {
    const n = s.players.length; this.hands.set(s.players);
    const g = seat(s.guard, n); this.cap.position.set(g.x * 0.8, 2.6, g.z * 0.8);
    if (s.playId !== this.playId) {
      const first = this.playId === -1; this.playId = s.playId;
      this.pile.forEach(m => this.scene.remove(m)); this.pile = [];
      s.pile.forEach((c, k) => {
        const m = cardMesh(sneakFace(c)); m.scale.setScalar(1.2); m.position.set((k % 3 - 1) * 0.08, 0.03 + k * 0.03, (k % 2) * 0.1); m.rotation.y = (k * 0.7) % 0.5 - 0.25; this.scene.add(m); this.pile.push(m);
        if (k === s.pile.length - 1 && !first && this.isGame) { const from = seat(s.turn === 0 ? n - 1 : s.turn - 1, n).setY(1), to = m.position.clone(); animate(420, e => { m.position.lerpVectors(from, to, e); m.position.y += Math.sin(e * Math.PI) * 1.5; }, { easing: ease.out }); }
      });
    }
    const ev = s.event ? s.event.id : 0;
    if (this.isGame && this.seen && s.alert && s.alertId !== this.alertId) {
      flash(this, '🦝 …', 'gold');
      const k = this.key; animate(900, (e, t) => k.intensity = 2.2 - Math.sin(t * Math.PI) * 1.8);
    }
    if (this.isGame && this.seen && s.event && ev !== this.eventId) flash(this, s.event.kind === 'caught' ? '🚨 ' + s.players[s.event.who].name : s.event.kind === 'miss' ? '❌' : '🦝 ✔', 'gold');
    this.alertId = s.alertId; this.eventId = ev; this.seen = true;
  }
  frame(dt, t) { this.cap.position.y = 2.6 + Math.sin(t * 2) * 0.15; }
  demo() {
    this.setState({ players: [{ name: 'Ana', color: '#ff3b4e', cards: 5 }, { name: 'Leo', color: '#2f7bff', cards: 7 }, { name: 'Mia', color: '#22c55e', cards: 3 }, { name: 'Sam', color: '#ffcc00', cards: 6 }],
      guard: 2, turn: 0, pile: [4, 5, 6, 7], playId: 1, alertId: 0, alert: false, event: null });
    this.camBase = { dist: 8, height: 10, angle: 0.2 };
  }
}
