// Letter Wheel on the big screen: the ring of letters (blue to play, green right, red lost, yellow now), the clue in
// the middle and the timer.
import { StageView, esc } from './stage.js';
import { flash } from './hud.js';
import { t } from '../i18n.js';

export default class WheelView extends StageView {
  constructor(engine) { super(engine, { icon: '🔤', accent: '#2f7bff' }); this.lastId = null; }
  setState(s) {
    this.setPlayers(s.players, s.turn); this.timer(s);
    if (s.last && s.last.id !== this.lastId) { if (this.lastId !== null && !s.last.pass) flash(this, s.last.ok ? `✅ ${s.last.l}` : `❌ ${s.last.ans}`, 'small'); this.lastId = s.last.id; }
    const n = s.letters.length;
    const ring = s.letters.map((x, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return `<b class="wh-l ${x.st} ${i === s.at && !s.over ? 'now' : ''}" style="left:${50 + Math.cos(a) * 44}%;top:${50 + Math.sin(a) * 44}%">${esc(x.l)}</b>`;
    }).join('');
    const c = s.clue, who = s.players[s.turn];
    this.panel(`<div class="wh-ring">${ring}<div class="wh-mid">${c ? `<div class="wh-k">${t(c.kind === 'c' ? 'wh.has' : 'wh.starts', { l: esc(c.l) })}</div><div class="wh-c">${esc(c.clue)}</div><div class="wh-who" style="--c:${who.color}">${who.avatar} ${esc(who.name)}</div><div class="sp-time big"></div>` : ''}</div></div>`, 'wide');
  }
  demo() {
    this.drawScreen((g, w, h) => {
      const L = 'ABCDEFGHIJLMNOPQRSTUVZ'.split(''); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 34px Inter, sans-serif';
      L.forEach((l, i) => { const a = -Math.PI / 2 + i / L.length * Math.PI * 2, x = w / 2 + Math.cos(a) * 220, y = h / 2 + Math.sin(a) * 220; g.fillStyle = i < 6 ? '#22c55e' : i === 6 ? '#ff3b4e' : i === 7 ? '#ffcc00' : '#2f7bff'; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(l, x, y + 2); });
      g.font = '900 120px Inter, sans-serif'; g.fillText('H', w / 2, h / 2);
    });
    this.setPlayers([{ name: 'Ana', color: '#ff3b4e', score: 6 }, { name: 'Leo', color: '#2f7bff', score: 4 }, { name: 'Mia', color: '#22c55e', score: 5 }], 0);
    this.camBase = { dist: 12, height: 5.5, angle: 0 };
  }
}
