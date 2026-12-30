// Three Rounds on the big screen: the round's rule in big letters, the two team scores, the timer and how many
// words are left in the pile.
import { StageView, esc } from './stage.js';
import { sidesHud } from './hud.js';
import { t } from '../i18n.js';

const ICON = ['', '🗣️', '☝️', '🤸'];
export default class RoundsView extends StageView {
  static hud(s, ui) { return { chips: sidesHud(s, ui, { A: `${ui.t('team', { x: 'A' })} · ${s.team.A}`, B: `${ui.t('team', { x: 'B' })} · ${s.team.B}` }) }; }
  static overTitle(s, ui) { return s.winner === 'A' || s.winner === 'B' ? ui.t('team', { x: s.winner }) + ' 🏆' : null; }
  constructor(engine) { super(engine, { icon: '🗣️', accent: '#ff8a00' }); }
  setState(s) {
    this.setPlayers(s.players.map(p => ({ ...p, score: s.team[p.side] })), s.players.findIndex(p => p.id === s.turnId)); this.timer(s);
    const giver = s.players.find(p => p.id === s.turnId);
    const done = s.done.map(d => `<span class="fh-w ok">${d.emoji} ${esc(d.w)}</span>`).join('');
    this.panel(`<div class="sp-head"><div class="sp-big">${ICON[s.round]} ${t('tr.r' + s.round)}</div><div class="sp-time big"></div></div>
      <div class="tr-teams"><div class="${s.side === 'A' ? 'on' : ''}"><small>${t('team', { x: 'A' })}</small><b>${s.team.A}</b></div><div class="${s.side === 'B' ? 'on' : ''}"><small>${t('team', { x: 'B' })}</small><b>${s.team.B}</b></div></div>
      <div class="sp-center"><div class="sp-big">${s.phase === 'play' ? t('tr.giving', { name: esc(giver?.name) }) : ''}</div><div class="sp-foot">${t('tr.how' + s.round)}</div></div>
      <div class="fh-list">${done}</div><div class="sp-foot">🃏 ${s.remaining} / ${s.total}</div>`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => { g.font = '170px "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ICON.slice(1).forEach((e, i) => g.fillText(e, w * (0.2 + i * 0.3), h / 2)); });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 9 }, { name: 'Leo', color: '#2f7bff', score: 7 }, { name: 'Mia', color: '#22c55e', score: 9 }, { name: 'Sam', color: '#ffcc00', score: 7 }], 0);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
