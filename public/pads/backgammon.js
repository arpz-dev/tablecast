import { hint } from './common.js';

// The board from your side (your home board bottom right), counts on each point. Tap a point with a checker
// that can move, then one of the lit destinations (or "bear off").
export default {
  mount(area, ctx) {
    this.ctx = ctx; this.from = null;
    area.innerHTML = '<div class="bginfo"></div><div class="bgboard"></div><div class="bgbtns"></div><div class="bghint"></div>';
    area.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !this.st?.myTurn) return;
      if (b.dataset.a === 'roll') { ctx.vibrate(30); return ctx.send({ t: 'act', a: 'roll' }); }
      const p = b.dataset.p; if (p == null) return;
      const key = p === 'bar' ? 'bar' : p === 'off' ? 'off' : +p;
      const ms = this.st.moves || [];
      if (this.from != null && ms.some(m => m.from === this.from && m.to === key)) { ctx.vibrate(20); ctx.send({ t: 'act', a: 'move', from: this.from, to: key }); this.from = null; return; }
      this.from = ms.some(m => m.from === key) ? key : null;
      this.draw();
    });
  },
  draw() {
    const st = this.st, t = this.ctx.t, area = this.area, me = st.side, sign = me === 'w' ? 1 : -1;
    const ms = st.moves || [];
    if (this.from != null && !ms.some(m => m.from === this.from)) this.from = null;
    // with only the bar to move from, pick it straight away
    if (this.from == null && ms.length && ms.every(m => m.from === 'bar')) this.from = 'bar';
    const dests = new Set(ms.filter(m => m.from === this.from).map(m => m.to)), froms = new Set(ms.map(m => m.from));
    // my point numbers 1..24 (1 = my last point); index i for white is n-1, for black 24-n
    const idx = n => me === 'w' ? n - 1 : 24 - n;
    const cell = n => {
      const i = idx(n), v = st.pts[i] * sign, cls = [v > 0 ? 'mine' : v < 0 ? 'theirs' : '', froms.has(i) ? 'can' : '', this.from === i ? 'sel' : '', dests.has(i) ? 'to' : ''].join(' ');
      return `<button data-p="${i}" class="${cls}"><small>${n}</small><b>${v ? Math.abs(v) : ''}</b></button>`;
    };
    const top = [], bot = [];
    for (let n = 13; n <= 24; n++) top.push(cell(n));
    for (let n = 12; n >= 1; n--) bot.push(cell(n));
    area.querySelector('.bgboard').innerHTML = `<div class="bgrow">${top.slice(0, 6).join('')}<i class="bar"></i>${top.slice(6).join('')}</div><div class="bgrow bot">${bot.slice(0, 6).join('')}<i class="bar"></i>${bot.slice(6).join('')}</div>`;
    const bar = st.bar[me], off = st.off[me];
    let btns = '';
    if (st.myTurn && !st.rolled) btns = `<button class="btn primary big" data-a="roll">🎲 ${t('bg.roll')}</button>`;
    else {
      const dice = (st.dice || []).map(d => this.ctx.dieHTML(d)).join('');
      btns = `<div class="bgdice">${dice}</div>`;
      if (bar) btns += `<button class="btn ${this.from === 'bar' ? 'primary' : 'ghost'}" data-p="bar" ${froms.has('bar') ? '' : 'disabled'}>⛔ ${t('bg.bar')} (${bar})</button>`;
      if (dests.has('off')) btns += `<button class="btn primary" data-p="off">🏁 ${t('bg.bearOff')}</button>`;
    }
    area.querySelector('.bgbtns').innerHTML = btns;
    area.querySelector('.bginfo').innerHTML = `<div class="score">${me === 'w' ? '⚪' : '⚫'} ${t('ur.you')} · 🏁 <b>${off}/15</b>${bar ? ` · ⛔ ${bar}` : ''}</div>`;
    area.querySelector('.bghint').innerHTML = hint(!st.myTurn ? t('waitTurn') : !st.rolled ? t('bg.hintRoll') : this.from == null ? t('bg.hintFrom') : t('bg.hintTo'));
  },
  update(area, ctx) { this.st = ctx.st; this.ctx = ctx; this.area = area; this.draw(); },
};
