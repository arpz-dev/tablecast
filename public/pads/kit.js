// Building blocks for the party-game controllers: typed answers, countdowns, screens rebuilt only when the
// phase changes (so a half-typed answer survives every state update) and the steady-hand hold.
import { motion } from './motion.js';
import { av } from '../avatars.js';

export const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// a text box with a send button; onSend(text) - the box empties itself unless keep is set
export function typeBox(el, { ph = '', btn = '➤', max = 40, onSend, keep = false, value = '' }) {
  el.innerHTML = `<form class="tbox"><input maxlength="${max}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${escH(ph)}" value="${escH(value)}"><button class="btn primary">${btn}</button></form>`;
  const f = el.querySelector('form'), i = f.querySelector('input');
  f.addEventListener('submit', e => { e.preventDefault(); const v = i.value.trim(); if (!v) return; onSend(v); if (!keep) i.value = ''; i.focus(); });
  return i;
}

// rebuild part of the screen only when `key` changes; returns true when it was rebuilt
export function once(holder, key, build) {
  if (holder._key === key) return false;
  holder._key = key; build(); return true;
}

// a countdown that keeps running between state updates: el.dataset.end is the time it reaches 0
let timerLoop = 0;
export function countdown(el, leftMs) {
  if (!el) return;
  el.dataset.end = performance.now() + leftMs;
  if (!timerLoop) {
    const tick = () => {
      const all = document.querySelectorAll('[data-end]');
      if (!all.length) { timerLoop = 0; return; }
      for (const e of all) { const s = Math.max(0, Math.ceil((+e.dataset.end - performance.now()) / 1000)); e.textContent = s ? `⏱ ${s}` : ''; e.classList.toggle('hurry', s > 0 && s <= 5); }
      timerLoop = requestAnimationFrame(tick);
    };
    timerLoop = requestAnimationFrame(tick);
  }
}

// Steady hand: hold the button. Touch: let go while the wobbling needle is in the middle. Motion: keep the phone
// still for `ms`. onDone(steady 0-1). Returns the HTML to put in `el` once (call bind after).
export function steadyHold(el, ctx, { label, onDone, ms = 1400 }) {
  const t = ctx.t;
  el.innerHTML = `<div class="twgauge"><i class="twneedle"></i></div><button class="btn primary big twbtn">✋ ${label || (ctx.useMotion ? t('tw.holdStill') : t('tw.holdPull'))}</button>`;
  const b = el.querySelector('.twbtn'), needle = el.querySelector('.twneedle');
  let hold = null, off = null;
  const release = () => {
    const h = hold; if (!h) return;
    hold = null; off?.(); off = null; b.classList.remove('held');
    if (ctx.useMotion && performance.now() - h.t0 < ms - 150) return ctx.toast(t('tw.holdLonger'));
    const steady = ctx.useMotion ? Math.max(0, 1 - (h.n ? h.jitter / h.n : 0) / 3) : Math.max(0, 1 - Math.abs(h.x || 0));
    ctx.vibrate(steady > 0.7 ? 20 : [30, 40, 60]);
    onDone(+steady.toFixed(2));
  };
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); b.setPointerCapture?.(e.pointerId);
    hold = { t0: performance.now(), jitter: 0, n: 0 }; b.classList.add('held');
    if (ctx.useMotion) off = motion.on(s => { if (hold) { hold.jitter += s.mag; hold.n++; } });
    const tick = () => {
      if (!hold) return;
      const tt = (performance.now() - hold.t0) / 1000;
      if (!ctx.useMotion) { hold.x = Math.sin(tt * 4.2) * (0.6 + tt * 0.25); needle.style.left = 50 + Math.max(-1, Math.min(1, hold.x)) * 48 + '%'; }
      else { const j = hold.n ? hold.jitter / hold.n : 0; needle.style.left = 50 + Math.min(1, j / 3) * 48 * (tt % 0.4 < 0.2 ? 1 : -1) + '%'; if (tt * 1000 > ms) return release(); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  b.addEventListener('pointerup', () => { if (!ctx.useMotion) release(); });
  b.addEventListener('pointercancel', () => { hold = null; off?.(); b.classList.remove('held'); });
}

// player chips for the phone (results, voting lists)
export const who = p => `<span class="kwho" style="--c:${p.color}">${av(p.avatar)} ${escH(p.name)}</span>`;
