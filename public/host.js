import { Engine } from './scenes/common.js';
import { VIEWS } from './scenes/index.js';
import { hostConnection } from './net.js';
import { t, fmt, formatSan, gameName, setLang, getLang, onLangChange, applyDom, langSelect, DEFAULT_LANG } from './i18n.js';

const CATS = ['board', 'cards', 'dice', 'party', 'words', 'sports', 'solo'];
const $ = id => document.getElementById(id);
const canvas = $('gl');
const engine = new Engine(canvas);
engine.setMode('home');

let lobby = null, gameKey = null, view = null, focus = 0, lastMsg = '', overShown = false, lastState = null;
setLang(localStorage.getItem('tc-lang') || DEFAULT_LANG);
// thumbnails are kept between visits (bump THUMB_V when the scenes change) so the menu fills in at once
const THUMB_V = 'tc-thumbs-v11';
const thumbs = (() => { try { return JSON.parse(localStorage.getItem(THUMB_V)) || {}; } catch { return {}; } })();
const saveThumbs = () => { try { Object.keys(localStorage).filter(k => k.startsWith('tc-thumbs-') && k !== THUMB_V).forEach(k => localStorage.removeItem(k)); localStorage.setItem(THUMB_V, JSON.stringify(thumbs)); } catch {} };

// every game, grouped by category (one row each on the home screen), in catalogue order inside a row
const catOf = k => lobby?.games?.[k]?.cat || 'board';
const inCat = c => Object.keys(VIEWS).filter(k => catOf(k) === c);
const rows = () => CATS.map(inCat).filter(r => r.length);
const list = () => rows().flat();

// ---------- connection ----------
let conn = null;
function connect() {
  conn = hostConnection({ onMessage: onMsg, onStatus: key => toast(t(key)), lang: getLang });
}
const send = m => conn?.send(m);

function onMsg(m) {
  if (m.t === 'lobby') {
    const first = !lobby;
    lobby = m;
    sessionStorage.setItem('tablecast-room', m.code);
    renderLobby(first);
    if (!m.playing && gameKey) leaveGame();
  } else if (m.t === 'state') {
    if (gameKey !== m.game || !view?.isGame) enterGame(m.game);
    lastState = m.state;
    view.setState(m.state);
    renderHud(m.state);
  } else if (m.t === 'toast') toast(t(m.msg));
}

// ---------- home screen ----------
function renderLobby(first) {
  $('roomCode').textContent = lobby.code;
  $('joinCode').textContent = lobby.code;
  $('miniCode').textContent = lobby.code;
  $('joinUrl').textContent = lobby.joinUrl.replace(/^https?:\/\//, '');
  if ($('qr').dataset.code !== lobby.code) { $('qr').innerHTML = lobby.qr; $('miniQr').innerHTML = lobby.qr; $('qr').dataset.code = lobby.code; }
  $('botsChk').checked = lobby.fillBots;
  const grid = $('playersGrid');
  const prev = new Set([...grid.querySelectorAll('.pslot.on')].map(e => e.dataset.id));
  grid.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const p = lobby.players[i];
    const d = document.createElement('div');
    d.className = 'pslot' + (p ? ' on' + (p.online ? '' : ' off') : '');
    if (p) {
      d.dataset.id = p.id; d.style.setProperty('--c', p.color);
      d.innerHTML = `${p.avatar}<span class="nm">${esc(p.name)}</span>${p.vip ? '<span class="crown">👑</span>' : ''}`;
      if (prev.has(p.id)) d.style.animation = 'none';
    }
    grid.appendChild(d);
  }
  $('pCount').textContent = `${lobby.players.length}/10`;
  if (first) buildCards();
  if (first || !lobby.playing) {
    // follow a game picked on a phone
    const sel = lobby.selected;
    const idx = list().indexOf(sel);
    if (idx >= 0 && (idx !== focus || first)) setFocus(idx, false, first);
    else if (first) setFocus(0, false, true);
  }
  updatePlayBtn();
}

function updatePlayBtn() {
  const n = lobby?.players.length || 0;
  const k = list()[focus], g = lobby?.games[k];
  $('playBtn').disabled = n === 0;
  $('startHint').textContent = n === 0
    ? t('hintJoin')
    : g && n > g.max ? t('seatsLimited', { game: gameName(k), max: g.max }) : n === 1 ? t('readyOne') : t('readyMany', { n });
}

// one row per category; the whole page scrolls down
function buildCards() {
  const rail = $('rail'); rail.innerHTML = '';
  let i = 0;
  for (const c of CATS) {
    const keys = inCat(c); if (!keys.length) continue;
    const row = document.createElement('section'); row.className = 'row'; row.dataset.c = c;
    row.innerHTML = `<h2>${t('cat.' + c)} <i>${keys.length}</i></h2><div class="cards"></div>`;
    const wrap = row.querySelector('.cards');
    for (const k of keys) {
      const idx = i++;
      const meta = lobby?.games?.[k] || { players: '' };
      const b = document.createElement('button');
      b.className = 'card'; b.dataset.k = k;
      if (thumbs[k] && thumbs[k] !== 'none') b.style.backgroundImage = `url(${thumbs[k]})`;
      const tag = meta.tag ? `<span class="tag">${t('tag.' + meta.tag)}</span>` : '';
      b.innerHTML = `<div class="ct"><b>${gameName(k)}</b><span>${t('nPlayers', { n: meta.players })}</span></div>${tag}`;
      b.onmouseenter = () => setFocus(idx, true, false, false);
      b.onfocus = () => setFocus(idx);
      b.onclick = () => { setFocus(idx); start(); };
      wrap.appendChild(b);
    }
    rail.appendChild(row);
  }
  highlightCard();
  queueThumbs();
}
function highlightCard(scroll = true) {
  const cards = [...$('rail').querySelectorAll('.card')];
  cards.forEach((c, i) => c.classList.toggle('focus', i === focus));
  const c = cards[focus]; if (!c || !scroll) return;
  // keep the focused card in the page's view (the first line of cards keeps the hero above it visible)
  const home = $('home');
  if (Math.abs(c.getBoundingClientRect().top - cards[0].getBoundingClientRect().top) < 8) home.scrollTo({ top: 0, behavior: 'smooth' });
  else c.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
// arrow keys move to the nearest card on screen in that direction (the rows wrap into a grid)
function moveFocus(dx, dy) {
  const cards = [...$('rail').querySelectorAll('.card')], cur = cards.find(c => c.dataset.k === list()[focus]);
  if (!cur) return setFocus(0);
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestD = Infinity;
  for (const c of cards) {
    if (c === cur) continue;
    const b = c.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay;
    const along = dx ? x * dx : y * dy, across = dx ? Math.abs(y) : Math.abs(x);
    if (along < 4) continue;
    const d = along + across * (dx ? 4 : 1.5);
    if (d < bestD) { bestD = d; best = c; }
  }
  // past the end of a line, wrap to the next or previous card in reading order
  if (!best && dx) best = cards[(cards.indexOf(cur) + dx + cards.length) % cards.length];
  if (best) setFocus(list().indexOf(best.dataset.k));
}

// real 3D thumbnails, rendered one at a time when the machine is idle
let thumbBusy = false;
function queueThumbs() {
  if (thumbBusy) return;
  const k = list().find(x => !thumbs[x]) || Object.keys(VIEWS).find(x => !thumbs[x]);
  if (!k) return;
  thumbBusy = true;
  (window.requestIdleCallback || (f => setTimeout(f, 30)))(() => {
    try { const v = new VIEWS[k](engine); v.demo(); thumbs[k] = engine.snapshot(v, 400, 250); v.dispose(); } catch (e) { console.warn('thumb', k, e); thumbs[k] = 'none'; }
    const card = $('rail').querySelector(`[data-k="${k}"]`);
    if (card && thumbs[k] !== 'none') card.style.backgroundImage = `url(${thumbs[k]})`;
    thumbBusy = false;
    if (!Object.keys(VIEWS).some(x => !thumbs[x])) saveThumbs();
    queueThumbs();
  }, { timeout: 250 });
}

let demoTimer;
function setFocus(i, notify = true, force = false, scroll = true) {
  const keys = list();
  i = Math.max(0, Math.min(keys.length - 1, i));
  if (i === focus && !force) return;
  focus = i;
  const k = keys[i];
  const meta = lobby?.games?.[k];
  if (meta) { $('heroTitle').textContent = gameName(k); $('heroDesc').textContent = t('desc.' + k); $('heroPlayers').textContent = t('nPlayers', { n: meta.players }); }
  highlightCard(scroll); updatePlayBtn();
  if (notify) send({ t: 'select', game: k });
  if (gameKey) return;
  clearTimeout(demoTimer);
  canvas.classList.add('fade');
  demoTimer = setTimeout(() => {
    const v = new VIEWS[k](engine); v.demo(); engine.setView(v); view = v;
    canvas.classList.remove('fade');
  }, force ? 0 : 280);
}

function start() {
  if (!lobby?.players.length) { toast(t('joinFirst')); return; }
  send({ t: 'start', game: list()[focus] });
}

// ---------- game ----------
function enterGame(k) {
  gameKey = k; overShown = false; lastMsg = null;
  clearTimeout(demoTimer);
  document.body.classList.add('in-game');
  document.body.dataset.game = k;
  $('home').classList.add('hidden'); $('game').classList.remove('hidden'); $('over').classList.add('hidden');
  $('hudGame').textContent = gameName(k);
  canvas.classList.add('fade');
  const v = new VIEWS[k](engine); v.isGame = true;
  engine.setMode('game'); engine.setView(v); view = v;
  setTimeout(() => canvas.classList.remove('fade'), 50);
}

function leaveGame() {
  gameKey = null; engine.setMode('home');
  document.body.classList.remove('in-game');
  delete document.body.dataset.game;
  $('game').classList.add('hidden'); $('home').classList.remove('hidden');
  setFocus(focus, false, true);
}

function chip(p, { turn, sub, small } = {}) {
  return `<div class="pchip${turn ? ' turn' : ''}${small ? ' small' : ''}" style="--c:${p.color}"><div class="av">${p.avatar || '🙂'}</div><div><div class="nm">${esc(p.name)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div></div>`;
}
const ui = { chip, t, esc, fmt, gameName };

function renderHud(s) {
  const k = gameKey;
  const text = fmt(s.msg);
  if (text !== lastMsg) { lastMsg = text; const el = $('msg'); el.textContent = text; el.classList.toggle('hidden', !text); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  let html = '', score = null;
  const sb = $('scorebox');
  if (VIEWS[k].hud) {
    ({ chips: html = '', score = null } = VIEWS[k].hud(s, ui) || {});
  } else if (k === 'parcheesi') {
    html = s.players.map((p, i) => chip(p, { turn: i === s.turn && !s.over, sub: `🏠 ${p.pieces.filter(x => x === -1).length} · 🏁 ${p.pieces.filter(x => x === 71).length}/4${p.bot ? ' · bot' : ''}` })).join('');
  } else if (k === 'domino') {
    html = s.players.map((p, i) => chip(p, { turn: i === s.turn && s.phase === 'play', sub: `${t('tiles', { n: p.count })}${s.teams ? ` · ${t('team', { x: p.team ? 'B' : 'A' })}` : ''}${p.bot ? ' · bot' : ''}` })).join('');
    const rows = s.teams ? [[t('team', { x: 'A' }), s.scores[0]], [t('team', { x: 'B' }), s.scores[1]]] : s.players.map((p, i) => [p.name, s.scores[i]]);
    score = `<h4>${t('pointsTo', { n: s.target })}</h4>${rows.map(([n, v]) => `<div class="row"><span>${esc(n)}</span><span>${v}</span></div>`).join('')}<h4 style="margin-top:10px">${t('roundInfo', { n: s.round, b: s.boneyard })}</h4>`;
  } else if (k === 'chess') {
    const team = c => s.players.filter(p => p.side === c);
    html = ['w', 'b'].map(c => `<div class="sub side-h">${c === 'w' ? '♔ ' + t('white') : '♚ ' + t('black')}</div>` +
      team(c).map(p => chip(p, { turn: p.id === s.turnId && !s.over, small: team(c).length > 2, sub: p.bot ? 'bot' : '' })).join('')).join('');
    const h = s.history; let txt = '';
    for (let i = 0; i < h.length; i++) txt += (i % 2 === 0 ? '<br>' : ' ') + formatSan(h[i]);
    score = `<h4>${t('recentMoves')}</h4><div class="hist">${txt.replace(/^<br>/, '') || '—'}</div>`;
  } else if (k === 'goose') {
    const small = s.players.length > 5;
    html = s.players.map((p, i) => chip(p, { turn: i === s.turn && !s.over, small, sub: `${t('square', { n: p.pos })}${p.skip ? ` · ${t('skips', { n: p.skip })}` : ''}` })).join('');
  }
  $('phud').innerHTML = html;
  sb.classList.toggle('hidden', !score);
  if (score) sb.innerHTML = score;
  if (s.over && !overShown) {
    overShown = true;
    Promise.resolve(view.queue).then(() => setTimeout(() => showOver(s), 600));
  }
  if (!s.over) { overShown = false; $('over').classList.add('hidden'); }
}

function showOver(s) {
  if (!s.over || !gameKey) return;
  let title = t('gameOver'), sub = fmt(s.msg).replace('🏆 ', '');
  const custom = VIEWS[gameKey].overTitle?.(s, ui);
  if (custom) title = custom;
  else if (gameKey === 'chess') title = s.winner ? t('sideWins', { side: t(s.winner === 'w' ? 'white' : 'black') }) : t('draw');
  else if (gameKey === 'domino' && s.teams) title = t('teamWins', { x: s.winnerTeam ? 'B' : 'A' });
  else if (s.winner != null && s.players[s.winner]) title = t('playerWins', { name: s.players[s.winner].name });
  $('overTitle').textContent = title; $('overSub').textContent = sub;
  $('over').classList.remove('hidden');
  confetti();
}

// ---------- extras ----------
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
let toastT;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }

function confetti() {
  const c = $('confetti'), g = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#ffcc00', '#ff3b4e', '#2f7bff', '#22c55e', '#a855f7', '#ff5fb7'];
  const parts = Array.from({ length: 220 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, col: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  (function f(now) {
    g.clearRect(0, 0, c.width, c.height);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    if (now - t0 < 5000) requestAnimationFrame(f); else g.clearRect(0, 0, c.width, c.height);
  })(t0);
}

// darken the 3D backdrop as the list scrolls up over it
$('home').addEventListener('scroll', () => { $('shade2').style.opacity = Math.min(1, $('home').scrollTop / (innerHeight * 0.45)); }, { passive: true });

// ---------- QR on or off ----------
function setQr(hidden) { document.body.classList.toggle('qr-hidden', hidden); localStorage.setItem('tc-qr-hidden', hidden ? '1' : ''); }
setQr(!!localStorage.getItem('tc-qr-hidden'));
const toggleQr = () => setQr(!document.body.classList.contains('qr-hidden'));
$('qrToggle').onclick = toggleQr;
$('miniJoin').onclick = toggleQr;
document.querySelector('.room-pill')?.addEventListener('click', toggleQr);
addEventListener('keydown', e => { if (e.key === 'q' || e.key === 'Q') toggleQr(); });

// ---------- controls ----------
$('playBtn').onclick = start;
$('botsChk').onchange = e => send({ t: 'fillBots', value: e.target.checked });
$('exitBtn').onclick = () => { if (confirm(t('confirmEnd'))) send({ t: 'end' }); };
$('againBtn').onclick = () => { $('over').classList.add('hidden'); send({ t: 'again' }); };
$('menuBtn').onclick = () => send({ t: 'end' });
$('fsBtn').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
addEventListener('keydown', e => {
  if (gameKey || !lobby) return;
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
  if (dir) { e.preventDefault(); moveFocus(...dir); }
  if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') start();
});
// drag to orbit the camera a little
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: view?.dragYaw || 0, pitch: view?.dragPitch || 0 }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', e => {
  if (!drag || !view || view.noOrbit) return;
  view.dragYaw = drag.yaw - (e.clientX - drag.x) * 0.005;
  view.dragPitch = Math.max(-0.45, Math.min(0.5, drag.pitch + (e.clientY - drag.y) * 0.002));
});
addEventListener('wheel', e => { if (view && !view.noOrbit) view.camBase.dist = Math.max(6, Math.min(30, view.camBase.dist * (1 + Math.sign(e.deltaY) * 0.06))); }, { passive: true });

// ---------- language ----------
function applyLang() {
  applyDom();
  document.title = 'TableCast · ' + t('tagline');
  document.documentElement.style.setProperty('--their-turn', `' · ${t('theirTurn')}'`);
  if (!lobby) return;
  // thumbnails with text on the board are redrawn in the new language
  for (const k of Object.keys(thumbs)) if (VIEWS[k].prototype.relabel) delete thumbs[k];
  buildCards(); setFocus(focus, false, true); updatePlayBtn();
  if (gameKey && lastState) { $('hudGame').textContent = gameName(gameKey); view.relabel?.(); lastMsg = null; renderHud(lastState); }
}
const sel = langSelect('lang-select');
$('langSlot').appendChild(sel);
sel.onchange = () => { setLang(sel.value); localStorage.setItem('tc-lang', sel.value); send({ t: 'lang', lang: sel.value }); };
onLangChange(applyLang);

// ---------- boot ----------
(async function boot() {
  applyDom();
  document.title = 'TableCast · ' + t('tagline');
  document.documentElement.style.setProperty('--their-turn', `' · ${t('theirTurn')}'`);
  await document.fonts?.ready;
  connect();
  const wait = setInterval(() => {
    if (!lobby) return;
    clearInterval(wait);
    buildCards();
    $('loader').classList.add('done');
  }, 50);
})();
