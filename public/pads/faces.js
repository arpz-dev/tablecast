import { hint } from './common.js';
import { faceURL, HAIR } from './face.js';
import { QS } from '../games/faces.js';
import { escH } from './kit.js';

// Face Detective: your board (people already ruled out are dimmed), the questions you can ask, and a tap on a
// face to name your guess.
const ICON = { hair0: '⚫', hair1: '🟤', hair2: '🟡', hair3: '🟠', hair4: '⚪', bald: '🥚', long: '💇', glasses: '👓', hat: '🧢', beard: '🧔', moustache: '👨', earrings: '💍' };
export default {
  mount(area, ctx) {
    area.innerHTML = '<div class="fdme"></div><div class="fdgrid"></div><div class="fdqs"></div><div class="fdhint"></div>';
    area.querySelector('.fdqs').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b || b.disabled) return; ctx.vibrate(15); ctx.send({ t: 'act', a: 'ask', q: b.dataset.q }); });
    area.querySelector('.fdgrid').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled || !ctx.st.myTurn) return;
      const f = ctx.st.faces[+b.dataset.i];
      ctx.sheet(`<h3>${ctx.t('fd.isIt', { name: escH(f.name) })}</h3><img class="fdbig" src="${faceURL(f, 200)}"><button class="btn primary big" data-s="y">✔ ${ctx.t('fd.guessBtn')}</button><button class="btn ghost" data-s="">${ctx.t('cancel')}</button>`,
        s => s && ctx.send({ t: 'act', a: 'guess', i: +b.dataset.i }));
    });
  },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, down = new Set(st.down);
    const me = st.faces[st.mine];
    area.querySelector('.fdme').innerHTML = `<img src="${faceURL(me, 120)}"><div><small>${t('fd.youAre')}</small><b>${escH(me.name)}</b><span>${t('team', { x: st.side })} · ${st.wins.A}–${st.wins.B}</span></div>`;
    area.querySelector('.fdgrid').innerHTML = st.faces.map((f, i) => `<button data-i="${i}" class="${down.has(i) ? 'down' : ''}" ${down.has(i) || !st.myTurn ? 'disabled' : ''}><img src="${faceURL(f, 120)}"><span>${escH(f.name)}</span></button>`).join('');
    area.querySelector('.fdqs').innerHTML = QS.map(q => `<button data-q="${q}" ${st.myTurn ? '' : 'disabled'}>${ICON[q]} ${t('fd.q.' + q)}</button>`).join('');
    const last = st.log[st.log.length - 1];
    area.querySelector('.fdhint').innerHTML = hint(st.phase === 'reveal' ? escH(ctx.fmt(st.msg)) : st.myTurn ? t('fd.hint') : last ? `${escH(last.by)}: ${t('fd.q.' + last.q)} → ${last.yes ? t('fd.y') : t('fd.n')}` : t('waitTurn'));
  },
};
