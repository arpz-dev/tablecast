import { once, countdown, escH } from './kit.js';

// Stop!: six boxes for the letter, then a list of everyone's answers to reject the ones that don't count.
export default {
  mount(area) { area.innerHTML = '<div class="kinfo"></div><div class="kbanner"></div><div class="kmain"></div>'; },
  update(area, ctx) {
    const st = ctx.st, t = ctx.t, main = area.querySelector('.kmain');
    area.querySelector('.kinfo').innerHTML = `<div class="ppbig"><b>${escH(st.letter)}</b><span>${t('round', { n: st.round })}/${st.rounds}</span></div><div class="score">${st.score} ${t('y.pts')} · <span class="ktime"></span></div>`;
    countdown(area.querySelector('.ktime'), st.left);
    area.querySelector('.kbanner').innerHTML = st.phase === 'write' && st.stopped ? `<div class="bsstop">✋ ${t('bs.stopNow')}</div>` : '';
    const names = Object.fromEntries((ctx.pub?.players || []).map(p => [p.id, p]));
    once(main, st.key, () => {
      if (st.phase === 'write') {
        main.innerHTML = `<div class="bsform">${st.cats.map((c, k) => `<label><span>${t('bs.' + c)}</span><input data-k="${k}" maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="${escH(st.letter)}…" value="${escH(st.ans[k])}"></label>`).join('')}</div><button class="btn primary big bsgo">✋ ${t('bs.stopBtn')}</button>`;
        const timers = {};
        const push = i => { clearTimeout(timers[i.dataset.k]); ctx.send({ t: 'act', a: 'fill', k: +i.dataset.k, v: i.value }); };
        const check = () => { main.querySelector('.bsgo').disabled = [...main.querySelectorAll('input')].some(i => !i.value.trim()); };
        main.querySelectorAll('input').forEach(i => {
          i.addEventListener('input', () => { clearTimeout(timers[i.dataset.k]); timers[i.dataset.k] = setTimeout(() => push(i), 500); check(); });
          i.addEventListener('change', () => push(i));
          i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const n = main.querySelector(`input[data-k="${+i.dataset.k + 1}"]`); (n || i).focus(); if (!n) i.blur(); } });
        });
        main.querySelector('.bsgo').onclick = () => { main.querySelectorAll('input').forEach(push); ctx.vibrate(60); ctx.send({ t: 'act', a: 'stop' }); };
        check();
      } else if (st.phase === 'review' && st.table) {
        main.innerHTML = `<p class="kp">${t('bs.reviewHint')}</p><div class="bsrev"></div><button class="btn primary big bsready">✔ ${t('bs.ready')}</button>`;
        main.querySelector('.bsrev').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; b.classList.toggle('no'); ctx.send({ t: 'act', a: 'veto', pid: b.dataset.p, k: +b.dataset.k }); });
        main.querySelector('.bsready').onclick = e => { e.target.disabled = true; ctx.send({ t: 'act', a: 'ready' }); };
      } else main.innerHTML = '<div class="bsrev"></div>';
    });
    const rev = main.querySelector('.bsrev');
    if (rev && st.table) rev.innerHTML = st.cats.map((c, k) => `<h4>${t('bs.' + c)}</h4>` + st.table.map(r => {
      const p = names[r.id] || {}, a = r.ans[k];
      if (!a) return '';
      const mine = r.id === st.me, pts = r.got ? ` <i>+${r.got[k]}</i>` : '';
      return `<button class="bsa ${st.veto[`${r.id}:${k}`] ? 'no' : ''} ${r.ok[k] ? '' : 'bad'}" ${mine || st.phase !== 'review' ? 'disabled' : ''} data-p="${r.id}" data-k="${k}" style="--c:${p.color}"><b>${escH(a)}</b><span>${escH(p.name || '')}</span>${pts}</button>`;
    }).join('')).join('');
  },
};
