// Karaoke on the big screen: a glittering stage with the singer's podium in the spotlight and their voice drawn live
// as a line - higher notes higher up, louder thicker - with the voice score and the stars at the end.
import { StageView, esc } from './stage.js';
import { flash } from './hud.js';
import { t } from '../i18n.js';

export default class KaraokeView extends StageView {
  constructor(engine) { super(engine, { icon: '🎤', accent: '#ff5fb7' }); this.phaseId = null; }
  setState(s) {
    this.setPlayers(s.players, s.cur); this.timer(s);
    const who = s.players[s.cur];
    if (s.phase === 'result' && s.phaseId !== this.phaseId && s.result) flash(this, `🎤 ${s.result.total}`);
    this.phaseId = s.phaseId;
    const stats = s.phase === 'sing' ? `<div class="ka-live">🎵 ${s.mic ? s.live : '—'} / 50</div>` : s.result ? `<div class="ka-res"><span>🎵 ${s.result.machine ?? '—'}</span><span>⭐ ${s.result.stars}</span><b>= ${s.result.total}</b></div>` : '';
    const pn = this.panel(`<div class="sp-head"><div class="sp-big">🎤 ${esc(who?.name)} · ${t(s.phase === 'ready' ? 'ka.getReady' : s.phase === 'vote' ? 'ka.voting' : 'ka.onStage')}</div><div class="sp-time big"></div></div>
      <div class="ka-wave"><canvas></canvas></div>${stats}<div class="sp-foot">${t('round', { n: s.turn })} / ${s.turns} · ${t('ka.tip')}</div>`, 'wide');
    this.s = s; const cv = pn?.querySelector('canvas'); if (cv) this.cv = cv;
    this.paint();
  }
  paint() {
    const cv = this.cv, s = this.s; if (!cv || !s) return;
    const r = cv.parentElement.getBoundingClientRect(); if (!r.width) return;
    if (cv.width !== Math.round(r.width)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); }
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, tr = s.trail || [];
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
    for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, h * k / 6); g.lineTo(w, h * k / 6); g.stroke(); }
    const y = f => h - (Math.log2(f / 70) / Math.log2(1000 / 70)) * h;
    const step = w / 300, x0 = w - tr.length * step;
    g.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) {
      const [v, f] = tr[i], [, f0] = tr[i - 1];
      if (!f || !f0) continue;
      g.strokeStyle = `hsl(${300 + (f % 200) / 3}, 95%, 65%)`; g.lineWidth = 3 + v * 18;
      g.beginPath(); g.moveTo(x0 + (i - 1) * step, y(f0)); g.lineTo(x0 + i * step, y(f)); g.stroke();
    }
  }
  demo() {
    this.drawScreen((g, w, h) => {
      g.lineCap = 'round';
      for (let i = 0; i < 60; i++) { const x = 40 + i * 16, yy = h / 2 - Math.sin(i / 5) * 120 - Math.floor(i / 8) * 8; g.strokeStyle = `hsl(${300 + i * 2}, 95%, 65%)`; g.lineWidth = 10 + Math.sin(i) * 6; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 16, yy - Math.cos(i / 5) * 24); g.stroke(); }
      g.font = '170px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎤', w * 0.85, h * 0.68);
    });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 82 }, { name: 'Leo', color: '#2f7bff', score: 64 }, { name: 'Mia', color: '#22c55e', score: 0 }], 2);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
