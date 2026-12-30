// Draw & Guess / Blind Drawing on the big screen: the drawing fills a whiteboard in the middle of the studio, with
// the hidden word's letters above it and the guesses coming in beside it.
import { StageView, esc } from './stage.js';
import { drawInk, ASPECT } from '../pads/ink.js';
import { turnHud } from './hud.js';
import { flash } from './hud.js';
import { t } from '../i18n.js';

export default class SketchView extends StageView {
  static hud(s, ui) { return { chips: turnHud(s, ui, (p, i) => `${p.score} ${ui.t('y.pts')}${i === s.drawer ? ' · ✏️' : p.got ? ' · ✅' : ''}`) }; }
  constructor(engine) { super(engine, { icon: '🎨', accent: '#22c55e' }); this.inkId = -1; this.phaseId = -1; }

  setState(s) {
    this.setPlayers(s.players, s.drawer); this.timer(s);
    if (s.phaseId !== this.phaseId) {
      this.phaseId = s.phaseId; this.drawStart = performance.now();
      if (s.phase === 'reveal' && s.emoji) flash(this, `${s.emoji} ${s.word}`, 'small');
    }
    const d = s.players[s.drawer];
    const head = s.phase === 'pick' ? t('sk.picking', { name: esc(d?.name) })
      : s.phase === 'reveal' || s.over ? `${s.emoji || ''} ${esc(s.word || '')}` : `<span class="sp-mask">${esc(s.mask)}</span> <small>${t('sk.nLetters', { n: s.letters })}</small>`;
    const chat = s.chat.map(c => `<div class="sp-chat ${c.ok ? 'ok' : c.close ? 'close' : ''}" style="--c:${c.color}"><b>${esc(c.name)}</b> ${c.ok ? '✅ ' + t('sk.gotIt') : esc(c.text)}</div>`).join('');
    const pn = this.panel(`<div class="sp-head"><div class="sp-big">${head}</div><div class="sp-time"></div></div>
      <div class="sp-row"><div class="sp-board"><canvas></canvas>${s.blind ? '<div class="sp-tag">🙈 ' + t('sk.blindTag') + '</div>' : ''}</div><div class="sp-side">${chat}</div></div>
      <div class="sp-foot">${t('round', { n: s.turn })} / ${s.turns}</div>`, 'wide');
    this.s = s;
    const cv = pn?.querySelector('canvas'); if (cv && cv !== this.cv) { this.cv = cv; this.inkId = -1; }
    this.paint();
  }
  paint() {
    const s = this.s, cv = this.cv; if (!s || !cv) return;
    const box = cv.parentElement.getBoundingClientRect(); if (!box.width) return;
    const w = Math.round(box.width), h = Math.round(w / ASPECT);
    if (cv.width !== w) { cv.width = w; cv.height = h; this.inkId = -1; }
    const bot = s.strokes?.[0]?.e && s.phase === 'draw';
    if (this.inkId === s.inkId && !bot) return;
    this.inkId = s.inkId;
    const strokes = s.live ? [...(s.strokes || []), s.live] : s.strokes;
    drawInk(cv.getContext('2d'), strokes, w, h, { progress: bot ? Math.min(1, (performance.now() - this.drawStart) / 14000) : 1 });
  }
  frame2() { if (this.s?.phase === 'draw' && this.s.strokes?.[0]?.e) this.paint(); }
  demo() {
    this.drawScreen((g, w, h) => {
      drawInk(g, [{ c: 0, w: 2, p: [300, 700, 300, 400, 500, 250, 700, 400, 700, 700, 300, 700] }, { c: 1, w: 2, p: [440, 700, 440, 520, 560, 520, 560, 700] }, { c: 4, w: 3, p: [820, 200] }, { c: 2, w: 1, p: [100, 820, 900, 820] }], w, h, { bg: '#fdfcf7' });
    });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 12 }, { name: 'Leo', color: '#2f7bff', score: 7 }, { name: 'Mia', color: '#22c55e', score: 15 }, { name: 'Sam', color: '#ffcc00', score: 4 }], 2);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}

export class BlindView extends SketchView {
  demo() {
    super.demo();
    this.drawScreen((g, w, h) => {
      drawInk(g, [{ c: 5, w: 2, p: [200, 600, 350, 300, 480, 640, 600, 280, 760, 620] }, { c: 0, w: 3, p: [500, 120] }], w, h);
      g.font = '160px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.fillText('🙈', w * 0.82, h * 0.78);
    });
  }
}
