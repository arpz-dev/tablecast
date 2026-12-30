// Blackjack: a half-moon casino table. The dealer deals from a shoe on the far side; each player has a spot on the arc
// with their cards, their bet in chips and their total.
import { THREE, BaseView, animate, ease, labelSprite, canvasTex, plastic, wait } from './common.js';
import { cardMesh, setFace, CARD } from './cardmesh.js';
import { turnHud } from './hud.js';

const SHOE = new THREE.Vector3(4.6, 0.6, -3.4);
function seat(i, n) {
  const a = n === 1 ? 0 : (-0.72 + 1.44 * i / (n - 1));
  return { x: Math.sin(a) * 5.6, z: Math.cos(a) * 4.2 - 1.2, rot: -a };
}

export default class BlackjackView extends BaseView {
  static hud(s, ui) {
    return { chips: turnHud(s, ui, p => `🪙 ${p.chips}${p.bet ? ` · ${ui.t('bj.betX', { n: p.bet })}` : ''}`), score: `<h4>${ui.t('round', { n: s.round })} / ${s.rounds}</h4>` };
  }

  // the felt's printing, the bust limit and the demo hands: Seven and a Half reuses this table with its own
  static FELT = { color: '#0d6b45', line1: 'BLACKJACK PAYS 3 TO 2', line2: 'DEALER STANDS ON 17' };
  static LIMIT = 21;
  constructor(engine) {
    super(engine, { table: false });
    this.camBase = { dist: 10.5, height: 11.5, angle: 0 };
    this.camTarget.set(0, 0, 0.6);
    const felt = new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(1024, 640, (g, w, h) => {
      const F = this.constructor.FELT;
      g.fillStyle = F.color; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,230,160,.55)'; g.lineWidth = 6;
      g.beginPath(); g.arc(w / 2, h * 0.08, h * 0.72, 0.2, Math.PI - 0.2); g.stroke();
      g.fillStyle = 'rgba(255,230,160,.7)'; g.font = '700 38px Georgia, serif'; g.textAlign = 'center';
      g.fillText(F.line1, w / 2, h * 0.5);
      g.font = '600 24px Georgia, serif'; g.fillText(F.line2, w / 2, h * 0.57);
    }) });
    // half-moon: the straight edge on the dealer's side (far), the curve towards the players
    const shape = new THREE.Shape(); shape.moveTo(-8, 4.2); shape.lineTo(8, 4.2); shape.absarc(0, 4.2, 8, 0, Math.PI, true);
    const top = new THREE.Mesh(new THREE.ShapeGeometry(shape, 64), felt);
    // shape spans x -8..8 and y -3.8..4.2 (y becomes -z)
    const uv = top.geometry.attributes.uv, pos = top.geometry.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + 8) / 16, (pos.getY(k) + 3.8) / 8);
    top.rotation.x = -Math.PI / 2; top.position.y = 0; top.receiveShadow = true; this.scene.add(top);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(8, 0.35, 16, 80, Math.PI), new THREE.MeshStandardMaterial({ color: '#3a1d0e', roughness: 0.4 }));
    rail.rotation.x = Math.PI / 2; rail.position.set(0, 0.1, -4.2); this.scene.add(rail);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(16.7, 0.5, 0.6), rail.material); edge.position.set(0, 0.05, -4.4); this.scene.add(edge);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 8.3, 1.2, 64, 1, false, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#2a140a' }));
    base.position.set(0, -0.62, -4.2); this.scene.add(base);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.4), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.3 }));
    shoe.position.copy(SHOE).setY(0.3); shoe.rotation.y = -0.5; shoe.castShadow = true; this.scene.add(shoe);
    this.cards = new Map(); this.labels = new Map(); this.chips = new Map();
    this.dealId = -1; this.round = -1;
    this.queue = Promise.resolve();
  }

  setState(s) { this.pending = (this.pending || 0) + 1; this.queue = this.queue.then(() => this.apply(s)).catch(e => console.error(e)).finally(() => this.pending--); return this.queue; }
  get hurry() { return this.pending > 1 || !this.isGame; }

  async place(key, card, to, rotY) {
    let m = this.cards.get(key);
    if (m) { if (card && !m.userData.card) { await this.flip(m, card); } return; }
    m = cardMesh(card || null); this.scene.add(m); this.cards.set(key, m);
    if (this.hurry) { m.position.copy(to); m.rotation.y = rotY; return; }
    m.position.copy(SHOE); m.rotation.y = -0.5;
    const from = SHOE.clone();
    await animate(340, (e, t) => { m.position.lerpVectors(from, to, e); m.position.y = to.y + Math.sin(t * Math.PI) * 0.8; m.rotation.y = -0.5 + (rotY + 0.5) * e; }, { easing: ease.out });
  }
  async flip(m, card) {
    if (this.hurry) { setFace(m, card); return; }
    m.rotation.z = Math.PI; setFace(m, card);
    const y = m.position.y;
    await animate(320, (e, t) => { m.rotation.z = Math.PI * (1 - e); m.position.y = y + Math.sin(t * Math.PI) * 0.5; });
  }
  label(key, text, pos, opts) {
    const old = this.labels.get(key);
    if (old?.userData.text === text) return;
    if (old) this.scene.remove(old);
    if (!text) { this.labels.delete(key); return; }
    const sp = labelSprite(text, { size: 0.55, ...opts }); sp.position.copy(pos); sp.userData.text = text; this.scene.add(sp); this.labels.set(key, sp);
  }
  stack(key, n, x, z, color) {
    const want = Math.ceil(n / 10);
    let st = this.chips.get(key);
    if (!st) { st = []; this.chips.set(key, st); }
    while (st.length > want) this.scene.remove(st.pop());
    while (st.length < want) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 24), plastic(st.length % 2 ? '#f4f4f4' : color)); c.position.set(x, 0.05 + st.length * 0.095, z); c.castShadow = true; this.scene.add(c); st.push(c); }
  }

  async apply(s) {
    if (s.round !== this.round) {
      // new round: sweep the cards away
      this.round = s.round;
      for (const m of this.cards.values()) this.scene.remove(m);
      this.cards.clear();
    }
    const n = s.players.length;
    // deal order: players' cards and the dealer's, as they appear
    for (let k = 0; k < Math.max(2, ...s.players.map(p => p.hand.length), s.dealer.length); k++) {
      for (let i = 0; i < n; i++) {
        const p = s.players[i], c = p.hand[k]; if (!c) continue;
        // fanned out left to right, turned only a little so the TV can read them
        const st = seat(i, n), r = st.rot * 0.3, off = (k - (p.hand.length - 1) / 2) * Math.min(0.8, 3 / Math.max(2, p.hand.length));
        const to = new THREE.Vector3(st.x + Math.cos(r) * off, 0.03 + k * 0.03, st.z - Math.sin(r) * off - 0.4 + k * 0.08);
        await this.place(`p${i}-${k}`, c, to, r);
      }
      if (k < s.dealer.length) await this.place(`d-${k}`, s.dealer[k], new THREE.Vector3((k - (s.dealer.length - 1) / 2) * 1.4, 0.03 + k * 0.02, -2.4), 0);
    }
    s.players.forEach((p, i) => {
      const st = seat(i, n);
      const txt = !p.inRound ? '' : p.hand.length ? `${p.value}${p.status === 'bj' ? ' ★' : p.status === 'bust' ? ' ✕' : p.status === 'win' ? ' ✓' : ''}` : '';
      const bg = p.status === 'win' || p.status === 'bj' ? 'rgba(34,197,94,.9)' : p.status === 'bust' || p.status === 'lose' ? 'rgba(220,38,38,.85)' : p.status === 'push' ? 'rgba(120,120,140,.9)' : 'rgba(15,12,40,0.85)';
      this.label('v' + i, txt, new THREE.Vector3(st.x, 1.7, st.z - 0.2), { bg, border: p.id === s.turnId ? '#fff' : null });
      this.label('n' + i, p.name, new THREE.Vector3(st.x * 1.12, 0.6, st.z + 1.15), { bg: 'rgba(15,12,40,0.6)', color: p.color });
      this.stack('c' + i, p.bet, st.x * 0.83 + 0.0, st.z - 1.5 + 0.3, p.color);
    });
    this.label('dealer', s.dealerValue != null ? `${s.dealerValue}${s.dealerValue > this.constructor.LIMIT ? ' ✕' : ''}` : s.dealer.length ? '?' : '', new THREE.Vector3(0, 1.6, -2.6), { bg: 'rgba(139,92,246,.9)' });
  }

  demoState() {
    const C = (r, s) => ({ r, s });
    return ({ round: 1, dealer: [C(10, 1), null], dealerValue: null, turnId: 'a',
      players: [{ id: 'a', name: 'Ana', color: '#ff3b4e', hand: [C(1, 0), C(13, 2)], value: 21, status: 'bj', bet: 50, inRound: true }, { id: 'b', name: 'Leo', color: '#2f7bff', hand: [C(7, 3), C(9, 1)], value: 16, bet: 20, inRound: true }, { id: 'c', name: 'Mia', color: '#22c55e', hand: [C(5, 2), C(6, 0), C(10, 3)], value: 21, bet: 30, inRound: true }] });
  }
  demo() {
    this.apply(this.demoState());
    this.camBase = { dist: 8, height: 8, angle: 0.25 };
  }
}
