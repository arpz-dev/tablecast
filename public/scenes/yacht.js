// Yacht: a felt dice tray. Rolled dice tumble in, held ones line up at the front edge.
import { THREE, BaseView, Die, animate, woodTexture, feltTexture, wait } from './common.js';
import { CATS } from '../games/yacht.js';
import { turnHud } from './hud.js';

const HOLD_Z = 3.3;

export default class YachtView extends BaseView {
  static hud(s, ui) {
    const cols = s.players.map((p, i) => `<th style="color:${p.color}">${ui.esc(p.name.slice(0, 8))}</th>`).join('');
    const row = c => `<tr><td>${ui.t('y.c.' + c)}</td>${s.players.map((p, i) => `<td class="${i === s.turn && !s.over ? 'cur' : ''}">${p.sheet[c] ?? ''}</td>`).join('')}</tr>`;
    const score = `<h4>${ui.t('round', { n: Math.min(s.round, 13) })} / 13</h4><table class="sheet-table"><tr><th></th>${cols}</tr>` +
      CATS.slice(0, 6).map(row).join('') +
      `<tr><td>${ui.t('y.bonus')}</td>${s.players.map(p => `<td>${p.bonus ? 35 : `${p.upper}/63`}</td>`).join('')}</tr>` +
      CATS.slice(6).map(row).join('') +
      `<tr class="tot"><td>${ui.t('total')}</td>${s.players.map(p => `<td>${p.total}</td>`).join('')}</tr></table>`;
    return { chips: turnHud(s, ui, p => `${p.total} ${ui.t('y.pts')}`), score };
  }

  constructor(engine) {
    super(engine, { felt: '#3b1f52' });
    this.camBase = { dist: 11, height: 13, angle: 0 };
    this.camTarget.set(0, 0, 0.6);
    // tray
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture('#7a4524'), roughness: 0.5 });
    const felt = new THREE.MeshStandardMaterial({ map: feltTexture('#0f6a45'), roughness: 0.95 });
    const W = 10, D = 7.5, H = 0.7, T = 0.35;
    const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), felt); base.position.y = -0.04; base.receiveShadow = true; this.scene.add(base);
    for (const [w, d, x, z] of [[W + T * 2, T, 0, -D / 2 - T / 2], [W + T * 2, T, 0, D / 2 + T / 2], [T, D, -W / 2 - T / 2, 0], [T, D, W / 2 + T / 2, 0]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wood); wall.position.set(x, H / 2, z); wall.castShadow = wall.receiveShadow = true; this.scene.add(wall);
    }
    this.dice = Array.from({ length: 5 }, () => new Die(this.scene, 1.05));
    this.dice.forEach((d, i) => d.mesh.position.set((i - 2) * 1.6, 0.53, -0.5));
    this.rollId = -1; this.heldKey = '';
    this.queue = Promise.resolve();
  }

  holdPos(i) { return new THREE.Vector3((i - 2) * 1.45, 0.53, HOLD_Z); }

  // states queue up so animations play in order; when several are waiting, skip ahead without animating
  setState(state) { this.pending = (this.pending || 0) + 1; this.queue = this.queue.then(() => this.apply(state)).catch(e => console.error(e)).finally(() => this.pending--); return this.queue; }
  get hurry() { return this.pending > 1; }

  async apply(s) {
    if (s.rollId !== this.rollId && s.rollsLeft < 3) {
      this.rollId = s.rollId;
      // free dice tumble to new spots in the tray
      const spots = [], tries = 60;
      await Promise.all(this.dice.map((d, i) => {
        if (s.held[i]) return null;
        let p;
        for (let k = 0; k < tries; k++) {
          p = new THREE.Vector3((Math.random() - 0.5) * 7.5, 0, -2.6 + Math.random() * 4.2);
          if (spots.every(q => q.distanceTo(p) > 1.5)) break;
        }
        spots.push(p);
        return d.roll(s.dice[i], p, new THREE.Vector3(5.5, 2.5, 3.5));
      }));
      this.heldKey = '';
    }
    const key = s.held.join() + s.rollId;
    if (key !== this.heldKey) {
      this.heldKey = key;
      await Promise.all(this.dice.map((d, i) => {
        if (!s.held[i] && Math.abs(d.mesh.position.z - HOLD_Z) > 0.1) return null;
        const to = s.held[i] ? this.holdPos(i) : new THREE.Vector3((i - 2) * 1.6, 0.53, -0.5);
        const from = d.mesh.position.clone();
        return animate(280, (e, t) => { d.mesh.position.lerpVectors(from, to, e); d.mesh.position.y = 0.53 + Math.sin(t * Math.PI) * 0.6; });
      }));
    }
    this.held = s.held;
    if (s.lastScore && s.lastScore.id === s.rollId && s.rollsLeft === 3) await wait(400);
  }

  frame(dt, t) {
    this.dice.forEach((d, i) => {
      const glow = this.held?.[i];
      d.mesh.material.forEach(m => { m.emissive?.set(glow ? '#4b2a8a' : '#000'); m.emissiveIntensity = glow ? 0.35 + Math.sin(t * 4) * 0.1 : 0; });
    });
  }

  demo() {
    this.dice.forEach((d, i) => {
      d.mesh.position.set((i - 2) * 1.7 + (i % 2) * 0.3, 0.55, -0.4 + (i % 2) * 1.3);
      d.mesh.rotation.set(...[[0, 0, 0], [0, 0.6, 0], [0, 1.1, 0], [-Math.PI / 2, 0.3, Math.PI / 2], [-Math.PI / 2, 0.9, Math.PI / 2]][i]);
    });
    this.camBase = { dist: 8, height: 8, angle: 0.35 };
  }
}
