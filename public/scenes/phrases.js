// Silly Phrases on the big screen: the prompt card, then every answer filled into the gap for the judge (and the
// room) to read out; the winner is highlighted with its author.
import { StageView, esc } from './stage.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

export default class PhrasesView extends StageView {
  static hud(s, ui) { return { chips: turnHud(s, ui, (p, i) => `${p.score}/${s.goal}${i === s.judge ? ' · ⚖️' : s.phase === 'pick' ? (p.picked ? ' · ✅' : ' · 🤔') : ''}`) }; }
  constructor(engine) { super(engine, { icon: '😜', accent: '#a855f7' }); this.phaseId = null; }
  setState(s) {
    this.setPlayers(s.players, s.judge); this.timer(s);
    if (s.phase === 'reveal' && this.phaseId !== s.phaseId) { const b = s.subs?.find(x => x.best); if (b) flash(this, `🏅 ${b.by}`, 'small'); }
    this.phaseId = s.phaseId;
    const card = `<div class="ph-card">${esc(s.prompt).replace('___', '<u>_____</u>')}</div>`;
    const subs = s.subs ? `<div class="ph-subs">${s.subs.map(x => `<div class="ph-s ${x.best ? 'best' : ''}">${esc(s.prompt).replace('___', `<u>${esc(x.text)}</u>`)}${x.by ? `<small>${x.best ? '🏅 ' : ''}${esc(x.by)}</small>` : ''}</div>`).join('')}</div>` : `<div class="sp-big">${t('ph.picking')}</div>`;
    this.panel(`<div class="sp-head"><div class="sp-big">⚖️ ${esc(s.players[s.judge].name)}</div><div class="sp-time big"></div></div>${card}${subs}`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => {
      g.fillStyle = '#15102e'; g.beginPath(); g.roundRect(120, 90, 360, 420, 24); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(560, 130, 340, 400, 24); g.fill();
      g.fillStyle = '#fff'; g.font = '900 60px Inter, sans-serif'; g.fillText('___ ?', 170, 300);
      g.font = '170px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('😜', 730, 330);
    });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 3 }, { name: 'Leo', color: '#2f7bff', score: 1 }, { name: 'Mia', color: '#22c55e', score: 4 }, { name: 'Sam', color: '#ffcc00', score: 2 }], 0);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
