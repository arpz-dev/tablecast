import { Engine } from './scenes/common.js';
import ParcheesiView from './scenes/parcheesi.js';
import DominoView from './scenes/domino.js';
import ChessView from './scenes/chess.js';
import GooseView from './scenes/goose.js';
import { t, fmt, formatSan, gameName, setLang, getLang, onLangChange, applyDom, langSelect, DEFAULT_LANG } from './i18n.js';

const VIEWS = { parcheesi: ParcheesiView, domino: DominoView, chess: ChessView, goose: GooseView };
const ORDER = ['parcheesi', 'domino', 'chess', 'goose'];
const $ = id => document.getElementById(id);
const canvas = $('gl');
const engine = new Engine(canvas);

let ws, lobby = null, gameKey = null, view = null, focus = 0, lastMsg = '', overShown = false, lastState = null;
setLang(localStorage.getItem('tc-lang') || DEFAULT_LANG);
const thumbs = {};

// ---------- connection ----------
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'host', code: sessionStorage.getItem('tablecast-room'), lang: getLang() }));
  ws.onmessage = e => onMsg(JSON.parse(e.data));
  ws.onclose = () => { toast(t('reconnecting')); setTimeout(connect, 1500); };
}
const send = m => ws?.readyState === 1 && ws.send(JSON.stringify(m));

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
  if (first || !lobby.playing) {
    const idx = ORDER.indexOf(lobby.selected);
    if (idx >= 0 && idx !== focus) setFocus(idx, false);
    else if (first) setFocus(idx < 0 ? 0 : idx, false, true);
  }
  updatePlayBtn();
}

function updatePlayBtn() {
  const n = lobby?.players.length || 0;
  const k = ORDER[focus], g = lobby?.games[k];
  $('playBtn').disabled = n === 0;
  $('startHint').textContent = n === 0
    ? t('hintJoin')
    : g && n > g.max ? t('seatsLimited', { game: gameName(k), max: g.max }) : n === 1 ? t('readyOne') : t('readyMany', { n });
}

function buildCards() {
  const wrap = $('cards'); wrap.innerHTML = '';
  ORDER.forEach((k, i) => {
    const meta = lobby?.games?.[k] || { name: k, players: '' };
    const b = document.createElement('button');
    b.className = 'card'; b.dataset.i = i;
    if (thumbs[k]) b.style.backgroundImage = `url(${thumbs[k]})`;
    b.innerHTML = `<div class="ct"><b>${gameName(k)}</b><span>${t('nPlayers', { n: meta.players })}</span></div>${k === 'goose' ? `<span class="tag">${t('upTo10')}</span>` : ''}`;
    b.onmouseenter = () => setFocus(i);
    b.onfocus = () => setFocus(i);
    b.onclick = () => { setFocus(i); start(); };
    wrap.appendChild(b);
  });
  highlightCard();
}
function highlightCard() { [...$('cards').children].forEach((c, i) => c.classList.toggle('focus', i === focus)); }

let demoTimer;
function setFocus(i, notify = true, force = false) {
  if (i === focus && !force) return;
  focus = i;
  const k = ORDER[i];
  const meta = lobby?.games?.[k];
  if (meta) { $('heroTitle').textContent = gameName(k); $('heroDesc').textContent = t('desc.' + k); $('heroPlayers').textContent = t('nPlayers', { n: meta.players }); }
  highlightCard(); updatePlayBtn();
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
  send({ t: 'start', game: ORDER[focus] });
}

// ---------- game ----------
function enterGame(k) {
  gameKey = k; overShown = false;
  clearTimeout(demoTimer);
  document.body.classList.add('in-game');
  $('home').classList.add('hidden'); $('game').classList.remove('hidden'); $('over').classList.add('hidden');
  $('hudGame').textContent = gameName(k);
  canvas.classList.add('fade');
  const v = new VIEWS[k](engine); v.isGame = true;
  engine.setView(v); view = v;
  setTimeout(() => canvas.classList.remove('fade'), 50);
}

function leaveGame() {
  gameKey = null;
  document.body.classList.remove('in-game');
  $('game').classList.add('hidden'); $('home').classList.remove('hidden');
  setFocus(focus, false, true);
}

function chip(p, { turn, sub, small } = {}) {
  return `<div class="pchip${turn ? ' turn' : ''}${small ? ' small' : ''}" style="--c:${p.color}"><div class="av">${p.avatar || '🙂'}</div><div><div class="nm">${esc(p.name)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div></div>`;
}

function renderHud(s) {
  const k = gameKey;
  const text = fmt(s.msg);
  if (text !== lastMsg) { lastMsg = text; const el = $('msg'); el.textContent = text; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  let html = '';
  const sb = $('scorebox');
  sb.classList.add('hidden');
  if (k === 'parcheesi') {
    html = s.players.map((p, i) => chip(p, { turn: i === s.turn && !s.over, sub: `🏠 ${p.pieces.filter(x => x === -1).length} · 🏁 ${p.pieces.filter(x => x === 71).length}/4${p.bot ? ' · bot' : ''}` })).join('');
  } else if (k === 'domino') {
    html = s.players.map((p, i) => chip(p, { turn: i === s.turn && s.phase === 'play', sub: `${t('tiles', { n: p.count })}${s.teams ? ` · ${t('team', { x: p.team ? 'B' : 'A' })}` : ''}${p.bot ? ' · bot' : ''}` })).join('');
    sb.classList.remove('hidden');
    const rows = s.teams ? [[t('team', { x: 'A' }), s.scores[0]], [t('team', { x: 'B' }), s.scores[1]]] : s.players.map((p, i) => [p.name, s.scores[i]]);
    sb.innerHTML = `<h4>${t('pointsTo', { n: s.target })}</h4>${rows.map(([n, v]) => `<div class="row"><span>${esc(n)}</span><span>${v}</span></div>`).join('')}<h4 style="margin-top:10px">${t('roundInfo', { n: s.round, b: s.boneyard })}</h4>`;
  } else if (k === 'chess') {
    const team = c => s.players.filter(p => p.side === c);
    html = ['w', 'b'].map(c => `<div class="sub" style="margin:6px 4px 0;font-weight:800;color:#cfc8f3">${c === 'w' ? '♔ ' + t('white') : '♚ ' + t('black')}</div>` +
      team(c).map(p => chip(p, { turn: p.id === s.turnId && !s.over, small: team(c).length > 2, sub: p.bot ? 'bot' : '' })).join('')).join('');
    sb.classList.remove('hidden');
    const h = s.history; let txt = '';
    for (let i = 0; i < h.length; i++) txt += (i % 2 === 0 ? '<br>' : ' ') + formatSan(h[i]);
    sb.innerHTML = `<h4>${t('recentMoves')}</h4><div class="hist">${txt.replace(/^<br>/, '') || '—'}</div>`;
  } else if (k === 'goose') {
    const small = s.players.length > 5;
    html = s.players.map((p, i) => chip(p, { turn: i === s.turn && !s.over, small, sub: `${t('square', { n: p.pos })}${p.skip ? ` · ${t('skips', { n: p.skip })}` : ''}` })).join('');
  }
  $('phud').innerHTML = html;
  if (s.over && !overShown) {
    overShown = true;
    view.queue.then(() => setTimeout(() => showOver(s), 600));
  }
  if (!s.over) { overShown = false; $('over').classList.add('hidden'); }
}

function showOver(s) {
  if (!s.over || !gameKey) return;
  let title = t('gameOver'), sub = fmt(s.msg).replace('🏆 ', '');
  if (gameKey === 'chess') title = s.winner ? t('sideWins', { side: t(s.winner === 'w' ? 'white' : 'black') }) : t('draw');
  else if (gameKey === 'domino' && s.teams) title = t('teamWins', { x: s.winnerTeam ? 'B' : 'A' });
  else if (s.winner != null && s.players[s.winner]) title = t('playerWins', { name: s.players[s.winner].name });
  $('overTitle').textContent = title; $('overSub').textContent = sub;
  $('over').classList.remove('hidden');
  confetti();
}

// ---------- extras ----------
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
let toastT;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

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

// ---------- controls ----------
$('playBtn').onclick = start;
$('botsChk').onchange = e => send({ t: 'fillBots', value: e.target.checked });
$('exitBtn').onclick = () => { if (confirm(t('confirmEnd'))) send({ t: 'end' }); };
$('againBtn').onclick = () => { $('over').classList.add('hidden'); send({ t: 'again' }); };
$('menuBtn').onclick = () => send({ t: 'end' });
$('fsBtn').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
addEventListener('keydown', e => {
  if (gameKey) return;
  if (e.key === 'ArrowRight') setFocus((focus + 1) % ORDER.length);
  if (e.key === 'ArrowLeft') setFocus((focus + ORDER.length - 1) % ORDER.length);
  if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') start();
});
// drag to orbit the camera a little
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: view?.dragYaw || 0, pitch: view?.dragPitch || 0 }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', e => {
  if (!drag || !view) return;
  view.dragYaw = drag.yaw - (e.clientX - drag.x) * 0.005;
  view.dragPitch = Math.max(-0.45, Math.min(0.5, drag.pitch + (e.clientY - drag.y) * 0.002));
});
addEventListener('wheel', e => { if (view) view.camBase.dist = Math.max(6, Math.min(30, view.camBase.dist * (1 + Math.sign(e.deltaY) * 0.06))); }, { passive: true });

// ---------- boot ----------
// ---------- language ----------
function makeThumbs() {
  for (const k of ORDER) { const v = new VIEWS[k](engine); v.demo(); thumbs[k] = engine.snapshot(v, 560, 350); v.dispose(); }
}
function applyLang() {
  applyDom();
  document.title = 'TableCast · ' + t('tagline');
  document.documentElement.style.setProperty('--their-turn', `' · ${t('theirTurn')}'`);
  if (!lobby) return;
  makeThumbs(); buildCards(); setFocus(focus, false, true); updatePlayBtn();
  if (gameKey && lastState) { $('hudGame').textContent = gameName(gameKey); view.relabel?.(); lastMsg = ''; renderHud(lastState); }
}
const sel = langSelect('lang-select');
$('langSlot').appendChild(sel);
sel.onchange = () => { setLang(sel.value); localStorage.setItem('tc-lang', sel.value); send({ t: 'lang', lang: sel.value }); };
onLangChange(applyLang);

(async function boot() {
  applyDom();
  document.title = 'TableCast · ' + t('tagline');
  document.documentElement.style.setProperty('--their-turn', `' · ${t('theirTurn')}'`);
  await document.fonts?.ready;
  // real 3D thumbnails of each game for the cards
  makeThumbs();
  connect();
  const wait = setInterval(() => {
    if (!lobby) return;
    clearInterval(wait);
    buildCards();
    $('loader').classList.add('done');
  }, 50);
})();
