// Who Am I? on the big screen: the guesser's podium lights up, a big countdown and the words already played
// (never the current one - the guesser can see the TV).
import { StageView, esc } from './stage.js';
import { flash } from './hud.js';
import { t } from '../i18n.js';

export default class ForeheadView extends StageView {
  constructor(engine) { super(engine, { icon: '🤔', accent: '#ffcc00' }); this.n = 0; }
  setState(s) {
    this.setPlayers(s.players, s.cur); this.timer(s);
    const g = s.players[s.cur];
    if (s.done.length !== this.n) { const last = s.done[s.done.length - 1]; if (last && s.done.length > this.n && last.ok) flash(this, '✅', 'small'); this.n = s.done.length; }
    const list = s.done.map(d => `<span class="fh-w ${d.ok ? 'ok' : ''}">${d.emoji} ${esc(d.w)}</span>`).join('');
    const center = s.phase === 'ready' ? `<div class="sp-huge">🤳</div><div class="sp-big">${t('fh.getReady', { name: esc(g?.name) })}</div>`
      : s.phase === 'play' ? `<div class="sp-huge">${s.word ? s.word.emoji : '🤔'}</div><div class="sp-big">${s.word ? esc(s.word.w) : t('fh.clues', { name: esc(g?.name) })}</div><div class="sp-score">✅ ${s.got}</div>`
        : `<div class="sp-huge">🎉</div><div class="sp-big">${t('fh.recap', { name: esc(g?.name), n: s.got })}</div>`;
    this.panel(`<div class="sp-head"><div class="sp-big">${t('round', { n: s.turn })} / ${s.turns}</div><div class="sp-time big"></div></div><div class="sp-center">${center}</div><div class="fh-list">${list}</div>`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => { g.font = '230px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🤳', w * 0.32, h / 2 + 10); g.fillStyle = '#fff'; g.font = '900 200px Inter, sans-serif'; g.fillText('?', w * 0.7, h / 2 + 10); });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 5 }, { name: 'Leo', color: '#2f7bff', score: 3 }, { name: 'Mia', color: '#22c55e', score: 7 }], 1);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
