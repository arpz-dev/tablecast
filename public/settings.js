// The settings button (top right) and its panel: language, a short how-to and, on the big screen, the categories.
import { t, LANGS, getLang, onLangChange } from './i18n.js';
import { flag } from './flags.js';

const CSS = `
.set-btn { width: 42px; height: 42px; border-radius: 50%; border: 1px solid var(--line); background: var(--panel); color: var(--text); display: inline-grid; place-items: center; cursor: pointer; padding: 0; flex: none; }
.set-btn svg { width: 22px; height: 22px; } .set-btn .flag { position: absolute; }
.set-btn:hover, .set-btn:focus-visible { border-color: #fff; outline: none; }
.set-ov { position: fixed; inset: 0; z-index: 80; background: rgba(0,0,6,.6); backdrop-filter: blur(6px); display: flex; justify-content: flex-end; animation: setfade .2s; }
.set-ov.hidden { display: none; }
@keyframes setfade { from { opacity: 0; } }
.set-panel { width: min(460px, 100vw); height: 100%; overflow-y: auto; background: #121217; border-left: 1px solid var(--line); padding: 22px 22px 40px; box-sizing: border-box; display: flex; flex-direction: column; gap: 22px; animation: setin .25s cubic-bezier(.2,.9,.3,1); }
@keyframes setin { from { transform: translateX(40px); opacity: 0; } }
.set-head { display: flex; align-items: center; justify-content: space-between; } .set-head h2 { margin: 0; font-size: 24px; }
.set-x { width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--line); background: rgba(255,255,255,.08); color: var(--text); font-size: 16px; cursor: pointer; }
.set-sec h3 { margin: 0 0 10px; font-size: 13px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--muted); }
.set-langs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.set-langs button { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,.06); color: var(--text); font: inherit; font-weight: 600; font-size: 15px; cursor: pointer; text-align: left; }
.set-langs button.on { border-color: #e5484d; background: rgba(229,72,77,.16); box-shadow: 0 0 0 2px rgba(229,72,77,.35); }
.set-langs .flag { width: 34px; height: 24px; flex: none; border-radius: 5px; }
.set-how { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
.set-how li { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,.06); border: 1px solid var(--line); line-height: 1.45; font-size: 15px; }
.set-how b { flex: none; width: 26px; height: 26px; border-radius: 50%; background: #e5484d; color: #fff; display: grid; place-items: center; font-size: 14px; }
.set-cats { display: flex; flex-wrap: wrap; gap: 8px; }
.set-cats button { padding: 9px 14px; border-radius: 99px; border: 1px solid var(--line); background: rgba(255,255,255,.06); color: var(--text); font: inherit; font-weight: 700; font-size: 15px; cursor: pointer; }
.set-cats button.on { background: linear-gradient(100deg, #d93a40, #f2665a); border-color: transparent; }
.set-cats i { font-style: normal; opacity: .65; font-size: 12px; margin-left: 4px; }
.flag { display: inline-block; }
`;
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

let ov = null, opts = null;
export const settingsOpen = () => !!ov && !ov.classList.contains('hidden');
export function closeSettings() { ov?.classList.add('hidden'); }
export function openSettings() { render(); ov.classList.remove('hidden'); ov.querySelector('.set-langs .on, .set-x')?.focus(); }

// opts: { onLang(code), cats: () => [{ key, label, n, on }] | null, onCat(key), howKeys: ['set.how1', …] }
export function setupSettings(o) {
  opts = o;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  ov = document.createElement('div'); ov.className = 'set-ov hidden'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="set-panel"></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', e => {
    if (e.target === ov || e.target.closest('.set-x')) return closeSettings();
    const l = e.target.closest('[data-lang]'); if (l) { opts.onLang(l.dataset.lang); return; }
    const c = e.target.closest('[data-cat]'); if (c) { opts.onCat?.(c.dataset.cat); render(); }
  });
  addEventListener('keydown', e => { if (settingsOpen() && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeSettings(); } }, true);
  onLangChange(() => { if (settingsOpen()) render(); document.querySelectorAll('.set-btn').forEach(b => { b.title = t('set.title'); b.setAttribute('aria-label', t('set.title')); }); });
}
export function settingsButton() {
  const b = document.createElement('button'); b.className = 'set-btn'; b.innerHTML = GEAR;
  b.title = t('set.title'); b.setAttribute('aria-label', t('set.title'));
  b.onclick = openSettings;
  return b;
}
function render() {
  const cur = getLang(), cats = opts.cats?.();
  ov.firstChild.innerHTML = `<div class="set-head"><h2>${t('set.title')}</h2><button class="set-x" aria-label="${t('close')}">✕</button></div>
    <section class="set-sec"><h3>${t('language')}</h3><div class="set-langs">${LANGS.map(l =>
      `<button data-lang="${l.code}" class="${l.code === cur ? 'on' : ''}" lang="${l.code}">${flag(l.code)}<span>${l.label}</span></button>`).join('')}</div></section>
    ${cats ? `<section class="set-sec"><h3>${t('filter.cats')}</h3><div class="set-cats">${cats.map(c =>
      `<button data-cat="${c.key}" class="${c.on ? 'on' : ''}">${c.label}<i>${c.n}</i></button>`).join('')}</div></section>` : ''}
    <section class="set-sec"><h3>${t('set.how')}</h3><ol class="set-how">${(opts.howKeys || []).map((k, i) => `<li><b>${i + 1}</b><span>${t(k)}</span></li>`).join('')}</ol></section>`;
}
