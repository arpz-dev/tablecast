// Tute: the brisca table (see brisca.js), with a flash when somebody sings twenty or forty.
import BriscaView from './brisca.js';
import { flash } from './hud.js';
import { PALO_SYM } from '../games/spanish.js';

export default class TuteView extends BriscaView {
  static hud(s, ui) { const h = BriscaView.hud(s, ui); if (s.arrastre) h.score = h.score.replace('</div></div>', `</div><div class="ppside"><span>⚔</span><b>${ui.t('tu.drag')}</b></div></div>`); return h; }
  constructor(engine) { super(engine); this.songId = 0; }
  setState(s) {
    super.setState(s);
    if (s.song && s.song.id !== this.songId) { const fresh = this.songId !== 0 || this.isGame; this.songId = s.song.id; if (fresh) setTimeout(() => flash(this, `🎶 ${s.song.n} ${PALO_SYM[s.song.s]}`, 'gold'), 700); }
  }
}
