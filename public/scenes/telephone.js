// Broken Telephone on the big screen: while everyone works, who has finished; then each chain is played back, one
// step at a time, from the first word to the last guess.
import { StageView, esc } from './stage.js';
import { av } from '../avatars.js';
import { drawInk, ASPECT } from '../pads/ink.js';
import { turnHud } from './hud.js';
import { t } from '../i18n.js';

export default class TelephoneView extends StageView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')}${s.phase !== 'show' && !s.over ? (p.done ? ' · ✅' : ' · ✏️') : ''}`) }; }
  constructor(engine) { super(engine, { icon: '📞', accent: '#14d3e0' }); this.key = ''; }
  setState(s) {
    this.setPlayers(s.players); this.timer(s);
    if (s.show) {
      const items = s.show.items, last = items[items.length - 1];
      const strip = items.slice(0, -1).map(x => `<div class="tp-mini">${x.kind === 'draw' ? '<canvas></canvas>' : `<span>${esc(x.text)}</span>`}</div>`).join('<i>➜</i>');
      const big = last.kind === 'draw' ? '<div class="sp-board"><canvas></canvas></div>' : `<div class="tp-text ${last.hit ? 'hit' : ''}">${last.kind === 'word' ? `<small>${t('tp.started')}</small>` : ''}${esc(last.text)}${last.hit ? ' ✅' : ''}</div>`;
      const key = `${s.show.c}:${s.show.i}`;
      const pn = this.panel(`<div class="sp-head"><div class="sp-big">${t('tp.chainOf', { name: esc(s.players[s.show.c].name) })}</div></div>
        <div class="tp-by">${last.by ? esc(last.by) + (last.kind === 'draw' ? ' ✏️' : ' 💬') : ''}</div>${big}<div class="tp-strip">${strip}</div>`, 'wide');
      if (pn && this.key !== key) {
        this.key = key;
        const minis = [...pn.querySelectorAll('.tp-mini canvas')], draws = items.slice(0, -1).filter(x => x.kind === 'draw');
        minis.forEach((cv, k) => { cv.width = 240; cv.height = 180; drawInk(cv.getContext('2d'), draws[k].ink, 240, 180); });
        const bigCv = pn.querySelector('.sp-board canvas');
        if (bigCv) { const w = Math.round(bigCv.parentElement.getBoundingClientRect().width || 800); bigCv.width = w; bigCv.height = Math.round(w / ASPECT); drawInk(bigCv.getContext('2d'), last.ink, bigCv.width, bigCv.height); }
      }
    } else if (!s.over) {
      this.key = '';
      this.panel(`<div class="sp-head"><div class="sp-big">${t(s.kind === 'draw' ? 'tp.drawing' : 'tp.writing')} · ${s.step + 1}/${s.steps}</div><div class="sp-time"></div></div>
        <div class="tp-grid">${s.players.map(p => `<div class="tp-who ${p.done ? 'done' : ''}" style="--c:${p.color}"><b>${av(p.avatar)}</b><span>${esc(p.name)}</span><i>${p.done ? '✅' : s.kind === 'draw' ? '✏️' : '💬'}</i></div>`).join('')}</div>
        <div class="sp-foot">${t('tp.secret')}</div>`, 'wide');
    }
  }
  demo() {
    this.drawScreen((g, w, h) => {
      g.fillStyle = '#fdfcf7'; g.fillRect(60, 120, 380, 300); g.fillRect(584, 120, 380, 300);
      drawInk(g, [], 0, 0);
      g.font = '170px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🐘', 250, 280); g.fillText('🐭', 774, 280);
      g.fillStyle = '#fff'; g.font = '900 90px Inter, sans-serif'; g.fillText('➜', 512, 270);
    });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 4 }, { name: 'Leo', color: '#2f7bff', score: 2 }, { name: 'Mia', color: '#22c55e', score: 6 }, { name: 'Sam', color: '#ffcc00', score: 2 }, { name: 'Eva', color: '#a855f7', score: 0 }]);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
