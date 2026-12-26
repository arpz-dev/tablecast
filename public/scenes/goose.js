import { THREE, BaseView, canvasTex, woodTexture, plastic, Die, hop, latheFromPoints, wait } from './common.js';
import { t } from '../i18n.js';

const S = 1.55;
const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
const SPECIAL = { 6: ['bridge', '#7cc6ff'], 12: ['bridge', '#7cc6ff'], 19: ['inn', '#ffb36b'], 26: ['dice', '#c9a7ff'], 53: ['dice', '#c9a7ff'],
  31: ['well', '#6b8cff'], 42: ['maze', '#ff9ad5'], 56: ['jail', '#b0b6c4'], 58: ['death', '#3b3446'] };
const CELLS = (() => {
  const out = []; let l = 0, r = 7, b = 0, t = 7;
  while (l <= r && b <= t) {
    for (let c = l; c <= r; c++) out.push([c, b]); b++;
    for (let y = b; y <= t; y++) out.push([r, y]); r--;
    if (b <= t) { for (let c = r; c >= l; c--) out.push([c, t]); t--; }
    if (l <= r) { for (let y = t; y >= b; y--) out.push([l, y]); l++; }
  }
  return out;
})();

function goose(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2b2b3a'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(0, 12, 30, 18, -0.15, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(18, 4); g.quadraticCurveTo(30, -10, 22, -30); g.lineTo(14, -28); g.quadraticCurveTo(20, -10, 8, 2); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(18, -32, 9, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#ff8a00'; g.beginPath(); g.moveTo(25, -34); g.lineTo(40, -30); g.lineTo(25, -27); g.closePath(); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(20, -34, 2.2, 0, Math.PI * 2); g.fill();
  g.restore();
}

function boardTex() {
  return canvasTex(2048, 2048, (g, w) => {
    const m = 40, s = (w - 2 * m) / 8;
    const bg = g.createLinearGradient(0, 0, w, w); bg.addColorStop(0, '#2f6b3f'); bg.addColorStop(1, '#1d4a2b');
    g.fillStyle = bg; g.fillRect(0, 0, w, w);
    const pastel = ['#fff4d6', '#ffe7b3', '#fde2c8', '#fff0c2'];
    CELLS.forEach(([c, r], i) => {
      const x = m + c * s, y = m + (7 - r) * s;
      let fill = pastel[i % 4], label = null;
      if (OCAS.includes(i)) fill = '#9be38a';
      if (SPECIAL[i]) { [label, fill] = SPECIAL[i]; }
      if (i === 0) { fill = '#ffffff'; label = 'start'; }
      if (i === 63) { fill = '#ffd34d'; label = 'garden'; }
      g.fillStyle = fill;
      g.beginPath(); g.roundRect(x + 6, y + 6, s - 12, s - 12, 22); g.fill();
      g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 4; g.stroke();
      g.fillStyle = i === 58 ? '#fff' : '#3a2a18';
      g.font = '800 54px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(String(i), x + 22, y + 18);
      if (OCAS.includes(i) || i === 63) goose(g, x + s / 2, y + s * 0.62, 1.45);
      if (label) {
        const key = label; label = t('board')[key] || key.toUpperCase();
        g.font = `800 ${label.length > 7 ? 30 : 36}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.fillStyle = i === 58 ? '#fff' : '#3a2a18';
        g.fillText(label, x + s / 2, y + s - 22);
        if (i === 58) { g.font = '80px serif'; g.textBaseline = 'middle'; g.fillText('☠', x + s / 2, y + s / 2 + 8); }
        if (SPECIAL[i]?.[0] === 'dice') { g.font = '86px serif'; g.textBaseline = 'middle'; g.fillText('⚄', x + s / 2, y + s / 2 + 4); }
        if (SPECIAL[i]?.[0] === 'bridge') { g.strokeStyle = '#3a2a18'; g.lineWidth = 8; g.beginPath(); g.arc(x + s / 2, y + s * 0.72, s * 0.28, Math.PI, 0); g.stroke(); }
      }
    });
  });
}

const tokenGeo = latheFromPoints([[0, 0], [0.3, 0], [0.3, 0.06], [0.22, 0.12], [0.14, 0.45], [0.2, 0.5], [0.12, 0.55], [0.2, 0.66], [0.2, 0.78], [0.13, 0.88], [0, 0.92]]);
tokenGeo.userData.shared = true;

export default class OcaView extends BaseView {
  constructor(engine) {
    super(engine, { felt: '#3a1e4d' });
    this.camBase = { dist: 14, height: 16, angle: 0 };
    const side = new THREE.MeshStandardMaterial({ map: woodTexture('#6d4020'), roughness: 0.5 });
    const top = this.topMat = new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.55 });
    const size = 8 * S * 2048 / (2048 - 80);
    const board = new THREE.Mesh(new THREE.BoxGeometry(size, 0.4, size), [side, side, top, side, side, side]);
    board.position.y = this.tableTop + 0.2; board.receiveShadow = board.castShadow = true;
    this.scene.add(board);
    this.surface = this.tableTop + 0.4;
    this.die = new Die(this.scene, 0.9);
    this.die.mesh.position.set(7.6, this.tableTop + 0.45, 3);
    this.tokens = []; this.key = '';
    this.queue = Promise.resolve();
    this.rollId = -1;
  }

  // redraw the board labels after a language change
  relabel() { this.topMat.map.dispose(); this.topMat.map = boardTex(); this.topMat.needsUpdate = true; }

  cellPos(i) { const [c, r] = CELLS[i]; return new THREE.Vector3((c - 3.5) * S, this.surface, (3.5 - r) * S); }

  setupPlayers(players) {
    const key = players.map(p => p.id).join();
    if (key === this.key) return;
    this.key = key;
    for (const t of this.tokens) this.scene.remove(t.mesh);
    this.tokens = players.map(p => {
      const mesh = new THREE.Mesh(tokenGeo, plastic(p.color)); mesh.castShadow = true;
      mesh.position.copy(this.cellPos(0)); this.scene.add(mesh);
      return { mesh, pos: 0 };
    });
  }

  layout(players) {
    const by = new Map(), out = [];
    players.forEach((p, i) => { if (!by.has(p.pos)) by.set(p.pos, []); by.get(p.pos).push(i); });
    for (const [pos, list] of by) list.forEach((pi, k) => {
      const v = this.cellPos(pos);
      if (list.length > 1) { const a = k / list.length * Math.PI * 2, rr = Math.min(0.48, 0.18 + list.length * 0.04); v.x += Math.cos(a) * rr; v.z += Math.sin(a) * rr; }
      out[pi] = v;
    });
    return out;
  }

  setState(state) { this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)); return this.queue; }

  async apply(state) {
    this.setupPlayers(state.players);
    const lm = state.lastMove;
    if (state.rollId !== this.rollId && state.die && lm) {
      this.rollId = state.rollId;
      await this.die.roll(state.die, new THREE.Vector3(7.4 + Math.random() * 0.8, 0, 2 + Math.random() * 2), new THREE.Vector3(9, 2, 6));
      const tk = this.tokens[lm.pi];
      if (tk) {
        for (const p of lm.path) await hop(tk.mesh, this.cellPos(p), { height: 0.7, duration: 230 });
        for (const p of lm.jumps) { await wait(250); await hop(tk.mesh, this.cellPos(p), { height: 2.4, duration: 700 }); }
      }
    }
    const targets = this.layout(state.players);
    await Promise.all(this.tokens.map((t, i) => { t.pos = state.players[i].pos; return t.mesh.position.distanceTo(targets[i]) > 0.01 ? hop(t.mesh, targets[i], { height: 0.2, duration: 220 }) : null; }));
    this.turn = state.turn; this.over = state.over;
  }

  frame(dt, t) {
    this.tokens.forEach((tk, i) => {
      const active = i === this.turn && !this.over;
      const s = active ? 1.12 + Math.sin(t * 5) * 0.06 : 1;
      tk.mesh.scale.set(s, s, s);
    });
  }

  demo() {
    const colors = ['#ffcc00', '#2f7bff', '#ff3b4e', '#22c55e', '#a855f7'];
    const players = colors.map((color, i) => ({ id: 'd' + i, color, pos: [9, 14, 14, 23, 31][i] }));
    this.setupPlayers(players);
    const tg = this.layout(players);
    this.tokens.forEach((t, i) => t.mesh.position.copy(tg[i]));
    this.die.mesh.rotation.set(0.3, 0.7, 0);
    this.autoOrbit = 0.05;
    this.camBase = { dist: 13, height: 12, angle: -0.4 };
  }
}
