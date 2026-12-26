const $ = id => document.getElementById(id);
const AVATARS = ['😀', '😎', '🤠', '🥳', '🤖', '👽', '🐱', '🐶', '🦊', '🐼', '🐸', '🦁', '🐯', '🐵', '🦄', '🐙', '🐲', '👻', '🎃', '🍕', '⚽', '🚀', '👑', '🌈'];
const PIPS = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const GLYPH = { wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙', bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟' };
const NAMES = { parchis: 'Parchís', domino: 'Dominó', ajedrez: 'Ajedrez', oca: 'La Oca' };

const params = new URLSearchParams(location.search);
let ws, pid = null, code = (params.get('r') || localStorage.getItem('mp-code') || '').toUpperCase();
let name = localStorage.getItem('mp-name') || '', avatar = localStorage.getItem('mp-avatar') || AVATARS[Math.floor(Math.random() * 12)];
let lobby = null, game = null, st = null, pub = null, wasMyTurn = false, lastRoll = -1, chessSel = null;

// ---------- pantalla de unión ----------
$('code').value = code; $('name').value = name;
const avWrap = $('avatars');
AVATARS.forEach(a => {
  const b = document.createElement('button'); b.textContent = a;
  if (a === avatar) b.classList.add('sel');
  b.onclick = () => { avatar = a; [...avWrap.children].forEach(c => c.classList.toggle('sel', c === b)); };
  avWrap.appendChild(b);
});
$('joinBtn').onclick = () => {
  code = $('code').value.trim().toUpperCase(); name = $('name').value.trim();
  if (code.length !== 4) return showErr('El código tiene 4 letras');
  if (!name) return showErr('Escribe tu nombre');
  localStorage.setItem('mp-code', code); localStorage.setItem('mp-name', name); localStorage.setItem('mp-avatar', avatar);
  join();
};
function showErr(m) { $('err').textContent = m; }

function connect(onOpen) {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  ws.onopen = onOpen;
  ws.onmessage = e => onMsg(JSON.parse(e.data));
  ws.onclose = () => { if (pid) setTimeout(() => connect(join), 1200); };
}
function join() {
  const go = () => ws.send(JSON.stringify({ t: 'join', code, name, avatar, pid: localStorage.getItem('mp-pid-' + code) }));
  if (!ws || ws.readyState > 1) connect(go); else if (ws.readyState === 1) go(); else ws.onopen = go;
}
const send = m => ws?.readyState === 1 && ws.send(JSON.stringify(m));

function onMsg(m) {
  if (m.t === 'error') { showErr(m.msg); if (!pid) show('sJoin'); return; }
  if (m.t === 'joined') { pid = m.pid; localStorage.setItem('mp-pid-' + m.code, pid); $('err').textContent = ''; requestWake(); return; }
  if (m.t === 'toast') return toast(m.msg);
  if (m.t === 'lobby') { lobby = m; if (!m.playing) { game = null; renderLobby(); } return; }
  if (m.t === 'you') { game = m.game; st = m.state; pub = m.pub; renderGame(); }
}

function show(id) { for (const s of ['sJoin', 'sLobby', 'sGame']) $(s).classList.toggle('hidden', s !== id); }
function me() { return lobby?.players.find(p => p.id === pid); }
function setMeColor() { const p = me(); if (p) document.documentElement.style.setProperty('--me', p.color); }

// ---------- sala ----------
function renderLobby() {
  show('sLobby'); setMeColor();
  const p = me(); if (!p) return;
  $('meCard').innerHTML = `<div class="av">${p.avatar}</div><div><b>${esc(p.name)}</b><span>¡Estás dentro! Sala ${lobby.code}${p.vip ? ' · 👑 Anfitrión' : ''}</span></div>`;
  const vip = p.vip;
  $('vipBox').classList.toggle('hidden', !vip);
  $('waitBox').classList.toggle('hidden', vip);
  if (vip) {
    $('gpick').innerHTML = Object.entries(lobby.games).map(([k, g]) => `<button data-k="${k}" class="${k === lobby.selected ? 'sel' : ''}"><b>${g.name}</b><span>${g.players} jugadores</span></button>`).join('');
    [...$('gpick').children].forEach(b => b.onclick = () => send({ t: 'select', game: b.dataset.k }));
    $('bots').checked = lobby.fillBots;
  } else {
    const host = lobby.players.find(x => x.vip);
    $('waitBox').innerHTML = `Juego elegido: <b style="color:#fff">${lobby.games[lobby.selected].name}</b><br>Esperando a que ${esc(host?.name || 'el anfitrión')} empiece la partida…<br><small>También se puede empezar desde la pantalla.</small>`;
  }
  $('plist').innerHTML = lobby.players.map(x => `<div style="--c:${x.color}"><i>${x.avatar}</i>${esc(x.name)}${x.vip ? ' 👑' : ''}</div>`).join('');
}
$('bots').onchange = e => send({ t: 'fillBots', value: e.target.checked });
$('startBtn').onclick = () => send({ t: 'start' });
$('leaveBtn').onclick = () => { send({ t: 'leave' }); localStorage.removeItem('mp-pid-' + code); pid = null; ws.close(); show('sJoin'); };
$('endBtn').onclick = () => { if (confirm('¿Terminar la partida para todos?')) send({ t: 'end' }); };

// ---------- partida ----------
function renderGame() {
  show('sGame'); setMeColor();
  const p = me();
  if (p) $('who').innerHTML = `<div class="av">${p.avatar}</div>${esc(p.name)}`;
  $('gname').textContent = NAMES[game] || '';
  $('vipFoot').classList.toggle('hidden', !p?.vip);
  const status = $('status'), area = $('area');
  if (st.spectator) {
    status.className = 'status'; status.innerHTML = `${esc(st.msg)}<small>La mesa está completa: estás mirando la partida.</small>`;
    area.innerHTML = `<div class="bigmsg"><span class="emoji">👀</span>Disfruta de la partida en la pantalla</div>`;
    return;
  }
  if (st.myTurn && !wasMyTurn) { navigator.vibrate?.([60, 40, 60]); }
  wasMyTurn = st.myTurn;
  status.className = 'status' + (st.myTurn ? ' mine' : '');
  status.innerHTML = `${st.myTurn ? '¡Te toca!' : `Turno de ${esc(st.turnName || '')}`}<small>${esc(st.msg || '')}</small>`;
  if (st.over) return renderOver(area);
  ({ parchis: renderParchis, domino: renderDomino, ajedrez: renderChess, oca: renderOca })[game]?.(area);
}

function renderOver(area) {
  const vip = me()?.vip;
  area.innerHTML = `<div class="bigmsg"><span class="emoji">🏆</span>${esc(st.msg)}</div>` +
    (vip ? `<button class="btn primary big" id="again">↻ Otra partida</button><button class="btn ghost" id="menu">Volver al menú</button>` : '<div class="wait">El anfitrión decidirá si jugáis otra.</div>');
  if (vip) { $('again').onclick = () => send({ t: 'again' }); $('menu').onclick = () => send({ t: 'end' }); }
}

function dieHTML(n, spin) { return `<div class="die${n === 1 ? ' one' : ''}${spin ? ' spin' : ''}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n || 0].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`; }

function rollUI(area, canRoll, extra = '') {
  const spin = st.rollId !== lastRoll; lastRoll = st.rollId;
  area.innerHTML = `<button class="rollbtn" id="roll" ${canRoll ? '' : 'disabled'}>${st.die ? dieHTML(st.die, spin) : '<span style="font-size:70px">🎲</span>'}<span>${canRoll ? 'Tirar dado' : st.myTurn ? 'Esperando…' : 'Espera tu turno'}</span></button>${extra}`;
  if (canRoll) $('roll').onclick = () => { navigator.vibrate?.(30); $('roll').disabled = true; send({ t: 'act', a: 'roll' }); };
}

function renderParchis(area) {
  const pieces = `<div class="mypieces">${st.pieces.map((p, i) => `<div><b>${i + 1}</b>${p === -1 ? '🏠 casa' : p === 71 ? '🏁 meta' : p >= 64 ? `pasillo ${p - 63}/7` : `${p} / 64`}</div>`).join('')}</div>`;
  if (st.myTurn && (st.phase === 'move' || st.phase === 'bonus')) {
    const title = st.phase === 'bonus' ? `Cuentas ${st.bonus}: elige ficha` : `Has sacado ${st.steps}: elige ficha`;
    area.innerHTML = `<div class="dieWrap">${st.phase === 'bonus' ? `<div class="die" style="display:grid;place-items:center;font-size:34px;font-weight:900;color:#111;padding:0">+${st.bonus}</div>` : dieHTML(st.die)}</div>
      <div class="lbl">${title}</div><div class="opts">${st.options.map(o => `<button class="opt${o.capture ? ' cap' : ''}" data-k="${o.k}"><span class="tok">${o.k + 1}</span><span>${o.from === -1 ? 'Sacar de casa' : o.to === 71 ? '¡Entrar en meta!' : o.to >= 64 ? `Avanzar al pasillo (${o.to - 63}/7)` : `Avanzar a ${o.to}/64`}${o.capture ? '<small>¡Te comes una ficha! +20</small>' : `<small>Ficha ${o.k + 1} · ${o.from === -1 ? 'en casa' : o.from + '/64'}</small>`}</span></button>`).join('')}</div>${pieces}`;
    area.querySelectorAll('.opt').forEach(b => b.onclick = () => { area.querySelectorAll('.opt').forEach(x => x.disabled = true); send({ t: 'act', a: 'move', k: Number(b.dataset.k) }); });
  } else rollUI(area, st.myTurn && st.phase === 'roll', `<div class="lbl">Tus fichas (casillas recorridas)</div>${pieces}`);
}

function tileHTML(t, cls = '') {
  const half = n => `<div class="half">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`;
  return `<button class="tile ${cls}" data-id="${t.id}">${half(t.a)}<div class="mid"></div>${half(t.b)}</button>`;
}
function renderDomino(area) {
  const e = st.ends;
  const sc = st.teams ? `Pareja A ${st.scores[0]} · Pareja B ${st.scores[1]} · Tú: pareja ${st.team ? 'B' : 'A'}` : (pub?.players || []).map((p, i) => `${esc(p.name)} ${st.scores[i]}`).join(' · ');
  area.innerHTML = `<div class="ends">${e ? `<div>Izquierda <b>${e.L}</b></div><div>Derecha <b>${e.R}</b></div>` : '<div>Mesa vacía: sale cualquier ficha</div>'}</div>
    <div class="hand">${st.hand.map(t => tileHTML(t, st.myTurn ? (t.sides.length ? 'ok' : 'no') : '')).join('')}</div>
    <div class="score">${sc}</div>${st.phase === 'roundEnd' ? '<div class="wait">Fin de la ronda. La siguiente empieza en unos segundos…</div>' : ''}`;
  area.querySelectorAll('.tile.ok').forEach(b => b.onclick = () => {
    const t = st.hand.find(x => x.id === Number(b.dataset.id));
    if (t.sides.length === 2 && e && e.L !== e.R) {
      sheet(`<h3>¿Dónde la colocas?</h3><button class="btn primary big" data-s="L">⬅ Izquierda (${e.L})</button><button class="btn primary big" data-s="R">Derecha (${e.R}) ➡</button><button class="btn ghost" data-s="">Cancelar</button>`,
        s => s && send({ t: 'act', a: 'play', id: t.id, side: s }));
    } else send({ t: 'act', a: 'play', id: t.id, side: t.sides[0] });
  });
}

function renderChess(area) {
  const flip = st.side === 'b';
  const moves = st.moves || [];
  const targets = chessSel != null ? moves.filter(m => m[0] === chessSel).map(m => m[1]) : [];
  const kingSq = st.check && st.myTurn ? st.board.findIndex(p => p === st.side + 'K') : -1;
  let cells = '';
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const r = flip ? row : 7 - row, f = flip ? 7 - col : col, s = r * 8 + f;
    const p = st.board[s];
    const cls = [(r + f) % 2 ? 'l' : 'd', p ? 'p' + p[0] : '', st.lastMove && (st.lastMove.from === s || st.lastMove.to === s) ? 'last' : '',
      chessSel === s ? 'sel' : '', targets.includes(s) ? 'tg' + (p ? ' cap' : '') : '', s === kingSq ? 'chk' : ''].join(' ');
    cells += `<div class="${cls}" data-s="${s}">${p ? GLYPH[p] : ''}</div>`;
  }
  const team = st.teammates.length > 1 ? `<div class="score">Tu equipo: ${st.teammates.map(esc).join(', ')}</div>` : '';
  area.innerHTML = `<div class="score">Juegas con ${st.side === 'w' ? '♔ blancas' : '♚ negras'}</div><div class="board">${cells}</div>${team}`;
  area.querySelectorAll('.board div').forEach(d => d.onclick = () => {
    if (!st.myTurn) return;
    const s = Number(d.dataset.s);
    if (chessSel != null && targets.includes(s)) { send({ t: 'act', a: 'move', from: chessSel, to: s }); chessSel = null; navigator.vibrate?.(20); return; }
    chessSel = moves.some(m => m[0] === s) ? (chessSel === s ? null : s) : null;
    renderChess(area);
  });
}

function renderOca(area) {
  const info = st.skip ? `<div class="wait">Estás castigado: pierdes ${st.skip} turno${st.skip > 1 ? 's' : ''}</div>` : '';
  rollUI(area, st.myTurn, `<div class="ends"><div>Tu casilla <b>${st.pos}</b></div><div>Meta <b>63</b></div></div>${info}
    <div class="wait" style="text-align:left;font-size:13.5px">🪿 Oca: saltas a la siguiente y repites · 🌉 Puente 6↔12 · 🏨 Posada 19 · 🎲 Dados 26↔53 · 🕳 Pozo 31 · 🌀 Laberinto 42 · 🔒 Cárcel 56 · ☠ Muerte 58 · Hay que llegar exacto a la 63</div>`);
}

// ---------- utilidades ----------
function sheet(html, cb) {
  $('sheetCard').innerHTML = html; $('sheet').classList.remove('hidden');
  $('sheetCard').querySelectorAll('button').forEach(b => b.onclick = () => { $('sheet').classList.add('hidden'); cb(b.dataset.s); });
}
$('sheet').onclick = e => { if (e.target.id === 'sheet') $('sheet').classList.add('hidden'); };
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }
let wake; async function requestWake() { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && pid) requestWake(); });

// entrar directamente si ya estábamos en esta sala
if (code && name && localStorage.getItem('mp-pid-' + code)) join();
