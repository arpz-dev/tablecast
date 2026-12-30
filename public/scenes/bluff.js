// Truth or Bluff on the big screen: the question, then all the answers on cards; fakes that get caught are struck
// out with their author's name, and the truth is revealed at the end of the round.
import { StageView, esc } from './stage.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

export default class BluffView extends StageView {
  static hud(s, ui) { return { chips: turnHud(s, ui, (p, i) => `${p.score} ${ui.t('y.pts')}${i === s.det ? ' · 🕵️' : s.phase === 'write' ? (p.wrote ? ' · ✅' : ' · ✏️') : ''}`) }; }
  constructor(engine) { super(engine, { icon: '🐟', accent: '#14d3e0' }); this.outs = 0; }
  setState(s) {
    this.setPlayers(s.players, s.det); this.timer(s);
    const outs = s.answers ? s.answers.filter(a => a.out).length : 0;
    if (outs > this.outs && s.answers) { const last = s.answers.find(a => a.out && a.truth); flash(this, last ? '😱' : '🎣', 'small'); }
    this.outs = outs;
    const det = s.players[s.det];
    const cards = s.answers ? `<div class="bf-cards">${s.answers.map((a, i) => `<div class="bf-c ${a.out ? 'out' : ''} ${a.truth ? 'truth' : ''}"><b>${String.fromCharCode(65 + i)}</b><span>${esc(a.text)}</span>${a.by ? `<small>${a.truth ? '✅ ' : '🎭 '}${esc(a.by)}</small>` : ''}</div>`).join('')}</div>`
      : `<div class="sp-center"><div class="sp-huge">✍️</div><div class="sp-big">${t('bf.writing')}</div></div>`;
    this.panel(`<div class="sp-head"><div class="sp-big">❓ ${esc(s.q)}</div><div class="sp-time big"></div></div>
      <div class="bf-det" style="--c:${det.color}">🕵️ ${esc(det.name)} · 🎣 ${s.pot}</div>${cards}<div class="sp-foot">${t('round', { n: s.round })} / ${s.rounds}</div>`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => { g.font = '220px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎣', w * 0.3, h / 2); g.fillText('🐟', w * 0.68, h / 2 + 40); g.fillStyle = '#fff'; g.font = '900 120px Inter, sans-serif'; g.fillText('?', w * 0.86, h * 0.3); });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 3 }, { name: 'Leo', color: '#2f7bff', score: 5 }, { name: 'Mia', color: '#22c55e', score: 2 }, { name: 'Sam', color: '#ffcc00', score: 4 }], 1);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
