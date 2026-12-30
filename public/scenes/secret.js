// Secret Word on the big screen: one little grid of coloured squares per player (letters stay secret), the timer,
// and the word itself once the round is over.
import { StageView, esc } from './stage.js';
import { av } from '../avatars.js';
import { turnHud } from './hud.js';
import { t } from '../i18n.js';

const C = ['#3a3658', '#e9b829', '#22a559'];
export default class SecretView extends StageView {
  static hud(s, ui) { return { chips: turnHud(s, ui, p => `${p.score} ${ui.t('y.pts')}${p.solved ? ` · ✅ +${p.gain}` : p.rows.length >= 6 ? ' · ❌' : ` · ${p.rows.length}/6`}`) }; }
  constructor(engine) { super(engine, { icon: '🟩', accent: '#22a559' }); }
  setState(s) {
    this.setPlayers(s.players); this.timer(s);
    const grids = s.players.map(p => `<div class="sw-p ${p.solved ? 'won' : ''}" style="--c:${p.color}"><div class="sw-n">${av(p.avatar)} ${esc(p.name)}</div><div class="sw-g">${Array.from({ length: 6 }, (_, r) => `<div>${[0, 1, 2, 3, 4].map(i => `<i style="background:${p.rows[r] ? C[p.rows[r][i]] : 'rgba(255,255,255,.08)'}"></i>`).join('')}</div>`).join('')}</div></div>`).join('');
    this.panel(`<div class="sp-head"><div class="sp-big">${s.answer ? `${t('sw.wordWas')} <b class="sw-ans">${esc(s.answer.toUpperCase())}</b>` : t('sw.round', { n: s.round, of: s.rounds })}</div><div class="sp-time big"></div></div><div class="sw-all n${Math.min(s.players.length, 10)}">${grids}</div>`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => {
      const rows = [[0, 1, 0, 0, 2], [2, 0, 1, 0, 2], [2, 2, 2, 2, 2]];
      rows.forEach((r, y) => r.forEach((c, x) => { g.fillStyle = C[c]; g.fillRect(w / 2 - 275 + x * 112, 90 + y * 135, 100, 120); }));
    });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 21 }, { name: 'Leo', color: '#2f7bff', score: 30 }, { name: 'Mia', color: '#22c55e', score: 12 }]);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
