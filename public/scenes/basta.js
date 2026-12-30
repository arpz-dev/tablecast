// Stop! on the big screen: the round's letter spinning on the studio screen, how many boxes each player has filled,
// and at the end of the round the whole table of answers with their points.
import { StageView, esc } from './stage.js';
import { turnHud, flash } from './hud.js';
import { t } from '../i18n.js';

export default class BastaView extends StageView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')}${s.phase === 'write' ? ` · ✏️ ${p.filled}/${s.cats.length}` : s.phase === 'scores' ? ` · +${p.round}` : ''}`) }; }
  constructor(engine) { super(engine, { icon: '✋', accent: '#ff3b4e' }); this.letter = ''; this.stopper = null; }
  setState(s) {
    this.setPlayers(s.players); this.timer(s);
    if (s.letter !== this.letter) { this.letter = s.letter; this.drawScreen((g, w, h) => { g.fillStyle = '#fff'; g.font = '900 380px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.letter, w / 2, h / 2 + 20); }); }
    if (s.stopper && s.stopper !== this.stopper) flash(this, `✋ ${t('bs.stopBtn')}`);
    this.stopper = s.stopper;
    const names = Object.fromEntries(s.players.map(p => [p.id, p]));
    let body;
    if (s.table) {
      body = `<table class="bs-t"><tr><th></th>${s.cats.map(c => `<th>${t('bs.' + c)}</th>`).join('')}${s.phase === 'scores' || s.over ? '<th>Σ</th>' : ''}</tr>` + s.table.map(r => {
        const p = names[r.id];
        return `<tr><td style="color:${p.color}"><b>${esc(p.name)}</b></td>${r.ans.map((a, k) => `<td class="${a && !r.ok[k] ? 'bad' : ''}">${esc(a) || '—'}${r.got ? `<i>${r.got[k]}</i>` : ''}</td>`).join('')}${r.got ? `<td><b>+${p.round}</b></td>` : ''}</tr>`;
      }).join('') + '</table>';
    } else body = `<div class="sp-huge bs-l">${esc(s.letter)}</div><div class="bs-cats">${s.cats.map(c => `<span>${t('bs.' + c)}</span>`).join('')}</div>`;
    this.panel(`<div class="sp-head"><div class="sp-big">${s.phase === 'review' ? t('bs.review') : `${t('bs.letterIs')} <b>${esc(s.letter)}</b>`} · ${t('round', { n: s.round })}/${s.rounds}</div><div class="sp-time big"></div></div><div class="sp-center">${body}</div>`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => { g.fillStyle = '#fff'; g.font = '900 360px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', w * 0.38, h / 2 + 20); g.font = '200px "Noto Color Emoji", sans-serif'; g.fillText('✋', w * 0.72, h / 2); });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 60 }, { name: 'Leo', color: '#2f7bff', score: 45 }, { name: 'Mia', color: '#22c55e', score: 80 }, { name: 'Sam', color: '#ffcc00', score: 30 }]);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
