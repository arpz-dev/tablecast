import { playerConnection } from './net.js';
import { setupSettings, settingsButton } from './settings.js';
import { av, avatarId, avatarURL } from './avatars.js';
import { SKINS, HAIRS, COSTUMES, parseDoll, dollCode, dollFrom } from './doll.js';
import { cover } from './covers.js';
import { PADS } from './pads/index.js';
import { motion, Swing } from './pads/motion.js';
import { t, fmt, gameName, setLang, onLangChange, applyDom, DEFAULT_LANG } from './i18n.js';

const $ = id => document.getElementById(id);
const PIPS = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const GLYPH = { wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙', bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟' };

const params = new URLSearchParams(location.search);
let conn = null, connOpen = false, pid = null, code = (params.get('r') || localStorage.getItem('tc-code') || '').toUpperCase();
let name = localStorage.getItem('tc-name') || '', avatar = avatarId(localStorage.getItem('tc-avatar') || String(Math.random()));
if (avatar === 'bot') avatar = dollFrom(Math.random());
let lobby = null, game = null, st = null, pub = null, wasMyTurn = false, lastRoll = -1, chessSel = null, errKey = '';

// ---------- language ----------
// a language picked on this phone wins; otherwise follow the big screen's language (Spanish by default)
const savedLang = localStorage.getItem('tc-lang');
setLang(savedLang || DEFAULT_LANG);
setupSettings({ onLang: code => { localStorage.setItem('tc-lang', code); setLang(code); }, howKeys: ['set.how1', 'set.how2', 'set.how3', 'set.how4'] });
for (const slot of ['langJoin', 'langGame']) $(slot).appendChild(settingsButton());
onLangChange(() => { applyDom(); rerender(); });
function rerender() {
  if (errKey) showErr(errKey);
  if (game && st) renderGame(); else if (lobby && pid) renderLobby();
}

// ---------- join screen ----------
applyDom();
$('code').value = code; $('name').value = name;
const avWrap = $('avatars');
// avatar editor: one doll, pick sex, skin, hair colour and costume
const doll = parseDoll(avatar);
const swatches = (el, list, key) => list.forEach((c, i) => {
  const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', key + ' ' + (i + 1));
  b.onclick = () => { doll[key] = i; updateDoll(); }; $(el).appendChild(b);
});
swatches('dSkin', SKINS, 'skin'); swatches('dHair', HAIRS, 'hair');
for (const b of $('dSex').children) b.onclick = () => { doll.sex = b.dataset.v; updateDoll(); };
COSTUMES.forEach((c, i) => {
  const b = document.createElement('button'); b.setAttribute('aria-label', c[0]);
  b.onclick = () => { doll.costume = i; updateDoll(); }; avWrap.appendChild(b);
});
let shownLook = '';
function updateDoll() {
  avatar = dollCode(doll);
  avatarURL(avatar).then(u => { if (avatar === dollCode(doll)) $('dollPrev').src = u; });
  [...$('dSex').children].forEach(b => b.classList.toggle('sel', b.dataset.v === doll.sex));
  [...$('dSkin').children].forEach((b, i) => b.classList.toggle('sel', i === doll.skin));
  [...$('dHair').children].forEach((b, i) => b.classList.toggle('sel', i === doll.hair));
  [...avWrap.children].forEach((b, i) => b.classList.toggle('sel', i === doll.costume));
  // costume thumbnails show the doll as it looks now
  const look = doll.skin + doll.sex + doll.hair;
  if (look !== shownLook) { shownLook = look; [...avWrap.children].forEach((b, i) => { b.innerHTML = av(dollCode({ ...doll, costume: i })); }); }
}
updateDoll();
$('joinBtn').onclick = () => {
  code = $('code').value.trim().toUpperCase(); name = $('name').value.trim();
  if (code.length !== 4) return showErr('codeLen');
  if (!name) return showErr('typeName');
  localStorage.setItem('tc-code', code); localStorage.setItem('tc-name', name); localStorage.setItem('tc-avatar', avatar);
  setJoining(true); showErr('');
  join();
};
function setJoining(on) { const b = $('joinBtn'); b.disabled = on; b.textContent = t(on ? 'connecting' : 'join'); }
function showErr(key) { errKey = key; $('err').textContent = key ? t(key) : ''; }

// (re)connects to the room and sends the join message; once joined, a dropped connection retries on its own
function join() {
  conn?.close(); connOpen = false;
  const c = conn = playerConnection({
    code,
    onOpen: () => { if (conn !== c) return; connOpen = true; c.send({ t: 'join', code, name, avatar, pid: localStorage.getItem('tc-pid-' + code) }); },
    onMessage: m => conn === c && onMsg(m),
    onClose: () => { if (conn !== c) return; connOpen = false; if (pid) { toast(t('reconnecting')); setTimeout(() => conn === c && join(), 1500); } },
    onError: key => {
      if (conn !== c) return;
      connOpen = false;
      if (pid) return setTimeout(() => conn === c && join(), 2500); // the big screen may be reloading
      showErr(key); show('sJoin'); setJoining(false);
    },
  });
}
const send = m => connOpen && conn.send(m);

function onMsg(m) {
  if (m.t === 'error') { setJoining(false); showErr(m.msg); if (!pid) show('sJoin'); return; }
  if (m.t === 'joined') { setJoining(false); pid = m.pid; localStorage.setItem('tc-pid-' + m.code, pid); showErr(''); requestWake(); return; }
  if (m.t === 'toast') return toast(t(m.msg));
  if (m.t === 'lobby') {
    lobby = m;
    if (!localStorage.getItem('tc-lang') && m.lang) setLang(m.lang);
    if (!m.playing) { game = null; st = null; renderLobby(); }
    return;
  }
  if (m.t === 'you') { game = m.game; st = m.state; pub = m.pub; renderGame(); }
}

function show(id) { for (const s of ['sJoin', 'sLobby', 'sGame']) $(s).classList.toggle('hidden', s !== id); }
function me() { return lobby?.players.find(p => p.id === pid); }
function setMeColor() { const p = me(); if (p) document.documentElement.style.setProperty('--me', p.color); }

// ---------- lobby ----------
function renderLobby() {
  show('sLobby'); setMeColor();
  const p = me(); if (!p) return;
  $('meCard').innerHTML = `<div class="av">${av(p.avatar)}</div><div><b>${esc(p.name)}</b><span>${t('youreIn', { code: lobby.code })}${p.vip ? ` · 👑 ${t('host')}` : ''}</span></div>`;
  const vip = p.vip;
  $('vipBox').classList.toggle('hidden', !vip);
  $('waitBox').classList.toggle('hidden', vip);
  if (vip) {
    const cats = ['board', 'cards', 'dice', 'party', 'words', 'sports', 'solo'];
    $('gpick').innerHTML = cats.map(c => `<div class="gcat">${t('cat.' + c)}</div>` + Object.entries(lobby.games).filter(([, g]) => (g.cat || 'board') === c)
      .map(([k, g]) => `<button data-k="${k}" class="${k === lobby.selected ? 'sel' : ''}" style="--art:${cover(k) || 'none'}"><b>${gameName(k)}</b><span>${t('nPlayers', { n: g.players })}</span></button>`).join('')).join('');
    $('gpick').querySelectorAll('button').forEach(b => b.onclick = () => send({ t: 'select', game: b.dataset.k }));
    $('bots').checked = lobby.fillBots;
  } else {
    const host = lobby.players.find(x => x.vip);
    $('waitBox').innerHTML = t('waitingHost', { game: gameName(lobby.selected), host: esc(host?.name || t('theHost')) });
  }
  $('plist').innerHTML = lobby.players.map(x => `<div style="--c:${x.color}"><i>${av(x.avatar)}</i>${esc(x.name)}${x.vip ? ' 👑' : ''}</div>`).join('');
}
$('bots').onchange = e => send({ t: 'fillBots', value: e.target.checked });
$('startBtn').onclick = () => send({ t: 'start' });
$('leaveBtn').onclick = () => { send({ t: 'leave' }); localStorage.removeItem('tc-pid-' + code); pid = null; conn?.close(); conn = null; connOpen = false; show('sJoin'); };
$('endBtn').onclick = () => { if (confirm(t('confirmEndAll'))) send({ t: 'end' }); };

// ---------- game ----------
function renderGame() {
  show('sGame'); setMeColor();
  const p = me();
  if (p) $('who').innerHTML = `<div class="av">${av(p.avatar)}</div>${esc(p.name)}`;
  $('gname').textContent = gameName(game);
  $('vipFoot').classList.toggle('hidden', !p?.vip);
  const status = $('status');
  let area = $('area');
  const msg = esc(fmt(st.msg));
  if (st.spectator) {
    status.className = 'status'; status.innerHTML = `${msg}<small>${t('spectating')}</small>`;
    area.innerHTML = `<div class="bigmsg"><span class="emoji">👀</span>${t('enjoyBig')}</div>`;
    area.dataset.pad = '';
    return;
  }
  if (st.myTurn && !wasMyTurn) navigator.vibrate?.([60, 40, 60]);
  wasMyTurn = st.myTurn;
  status.className = 'status' + (st.myTurn ? ' mine' : '');
  status.innerHTML = `${st.myTurn ? t('yourTurn') : st.turnName ? t('turnOf', { name: esc(st.turnName) }) : t('waiting')}<small>${msg}</small>`;
  if (st.over) { area.dataset.pad = ''; return renderOver(area); }
  const pad = PADS[game];
  renderMotion(pad);
  if (pad) {
    // plugin controllers build their screen once and then only update it (keeps touch gestures alive)
    const c = padCtx();
    if (area.dataset.pad !== game) {
      // a fresh element each time: listeners a previous controller put on the area itself go away with it
      const fresh = area.cloneNode(false); area.replaceWith(fresh); area = fresh;
      area.dataset.pad = game; pad.mount?.(area, c);
    }
    return pad.update(area, c);
  }
  area.dataset.pad = '';
  ({ parcheesi: renderParcheesi, domino: renderDomino, chess: renderChess, goose: renderGoose })[game]?.(area);
}

function renderOver(area) {
  const vip = me()?.vip;
  area.innerHTML = `<div class="bigmsg"><span class="emoji">🏆</span>${esc(fmt(st.msg).replace('🏆 ', ''))}</div>` +
    (vip ? `<button class="btn primary big" id="again">↻ ${t('playAgain')}</button><button class="btn ghost" id="menu">${t('backToMenu')}</button>` : `<div class="wait">${t('hostDecides')}</div>`);
  if (vip) { $('again').onclick = () => send({ t: 'again' }); $('menu').onclick = () => send({ t: 'end' }); }
}

function dieHTML(n, spin) { return `<div class="die${n === 1 ? ' one' : ''}${spin ? ' spin' : ''}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n || 0].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`; }

function rollUI(area, canRoll, extra = '') {
  const spin = st.rollId !== lastRoll; lastRoll = st.rollId;
  area.innerHTML = `<button class="rollbtn" id="roll" ${canRoll ? '' : 'disabled'}>${st.die ? dieHTML(st.die, spin) : '<span style="font-size:70px">🎲</span>'}<span>${canRoll ? t('rollDie') : st.myTurn ? t('waiting') : t('waitTurn')}</span></button>${extra}`;
  if (canRoll) $('roll').onclick = () => { navigator.vibrate?.(30); $('roll').disabled = true; send({ t: 'act', a: 'roll' }); };
}

function renderParcheesi(area) {
  const where = p => p === -1 ? '🏠 ' + t('home') : p === 71 ? '🏁 ' + t('goal') : p >= 64 ? t('lane', { n: p - 63 }) : `${p} / 64`;
  const pieces = `<div class="mypieces">${st.pieces.map((p, i) => `<div><b>${i + 1}</b>${where(p)}</div>`).join('')}</div>`;
  if (st.myTurn && (st.phase === 'move' || st.phase === 'bonus')) {
    const title = st.phase === 'bonus' ? t('bonusPick', { n: st.bonus }) : t('rolledPick', { n: st.steps });
    const label = o => o.from === -1 ? t('leaveHome') : o.to === 71 ? t('enterGoal') : o.to >= 64 ? t('moveLane', { n: o.to - 63 }) : t('moveTo', { n: o.to });
    const sub = o => o.capture ? t('youCapture') : t('tokenAt', { k: o.k + 1, where: o.from === -1 ? t('atHome') : o.from + '/64' });
    area.innerHTML = `<div class="dieWrap">${st.phase === 'bonus' ? `<div class="die" style="display:grid;place-items:center;font-size:34px;font-weight:900;color:#111;padding:0">+${st.bonus}</div>` : dieHTML(st.die)}</div>
      <div class="lbl">${title}</div><div class="opts">${st.options.map(o => `<button class="opt${o.capture ? ' cap' : ''}" data-k="${o.k}"><span class="tok">${o.k + 1}</span><span>${label(o)}<small>${sub(o)}</small></span></button>`).join('')}</div>${pieces}`;
    area.querySelectorAll('.opt').forEach(b => b.onclick = () => { area.querySelectorAll('.opt').forEach(x => x.disabled = true); send({ t: 'act', a: 'move', k: Number(b.dataset.k) }); });
  } else rollUI(area, st.myTurn && st.phase === 'roll', `<div class="lbl">${t('yourTokens')}</div>${pieces}`);
}

function tileHTML(tile, cls = '') {
  const half = n => `<div class="half">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`;
  return `<button class="tile ${cls}" data-id="${tile.id}">${half(tile.a)}<div class="mid"></div>${half(tile.b)}</button>`;
}
function renderDomino(area) {
  const e = st.ends;
  const sc = st.teams
    ? `${t('team', { x: 'A' })} ${st.scores[0]} · ${t('team', { x: 'B' })} ${st.scores[1]} · ${t('you')}: ${t('team', { x: st.team ? 'B' : 'A' })}`
    : (pub?.players || []).map((p, i) => `${esc(p.name)} ${st.scores[i]}`).join(' · ');
  area.innerHTML = `<div class="ends">${e ? `<div>${t('left')} <b>${e.L}</b></div><div>${t('right')} <b>${e.R}</b></div>` : `<div>${t('emptyTable')}</div>`}</div>
    <div class="hand">${st.hand.map(x => tileHTML(x, st.myTurn ? (x.sides.length ? 'ok' : 'no') : '')).join('')}</div>
    <div class="score">${sc}</div>${st.phase === 'roundEnd' ? `<div class="wait">${t('roundOver')}</div>` : ''}`;
  area.querySelectorAll('.tile.ok').forEach(b => b.onclick = () => {
    const tile = st.hand.find(x => x.id === Number(b.dataset.id));
    if (tile.sides.length === 2 && e && e.L !== e.R) {
      sheet(`<h3>${t('whereTile')}</h3><button class="btn primary big" data-s="L">⬅ ${t('left')} (${e.L})</button><button class="btn primary big" data-s="R">${t('right')} (${e.R}) ➡</button><button class="btn ghost" data-s="">${t('cancel')}</button>`,
        s => s && send({ t: 'act', a: 'play', id: tile.id, side: s }));
    } else send({ t: 'act', a: 'play', id: tile.id, side: tile.sides[0] });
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
  const team = st.teammates.length > 1 ? `<div class="score">${t('yourTeam', { names: st.teammates.map(esc).join(', ') })}</div>` : '';
  area.innerHTML = `<div class="score">${t('youPlay', { side: st.side === 'w' ? '♔ ' + t('white') : '♚ ' + t('black') })}</div><div class="board">${cells}</div>${team}`;
  area.querySelectorAll('.board div').forEach(d => d.onclick = () => {
    if (!st.myTurn) return;
    const s = Number(d.dataset.s);
    if (chessSel != null && targets.includes(s)) { send({ t: 'act', a: 'move', from: chessSel, to: s }); chessSel = null; navigator.vibrate?.(20); return; }
    chessSel = moves.some(m => m[0] === s) ? (chessSel === s ? null : s) : null;
    renderChess(area);
  });
}

function renderGoose(area) {
  const info = st.skip ? `<div class="wait">${t('penalty', { n: st.skip })}</div>` : '';
  rollUI(area, st.myTurn, `<div class="ends"><div>${t('yourSquare')} <b>${st.pos}</b></div><div>${t('goalSq')} <b>63</b></div></div>${info}
    <div class="wait" style="text-align:left;font-size:13.5px">${t('gooseHelp')}</div>`);
}

// everything a plugin controller (public/pads/) may use. useMotion: play this game by moving the phone
function padCtx() {
  return { st, pub, me: me(), send: m => send(m), t, esc, fmt, dieHTML, sheet, toast, vibrate: p => navigator.vibrate?.(p), rerender: () => { if (game && st) renderGame(); }, useMotion: useMotion() };
}

// ---------- motion controls ----------
// Games whose controller has `motion: true` are played by moving the phone; dice games roll with a shake.
const SHAKE_GAMES = new Set(['parcheesi', 'goose', 'yacht', 'pig', 'snakes', 'ur', 'liar', 'backgammon', 'farkle', 'shutbox']);
const useMotion = () => motion.enabled && motion.wanted;
let motionAsked = false, motionKey = '';
function renderMotion(pad) {
  const wants = !!pad?.motion || SHAKE_GAMES.has(game);
  const btn = $('motionBtn'), ask = $('motionAsk');
  btn.classList.toggle('hidden', !wants || !motion.available);
  btn.classList.toggle('on', useMotion());
  btn.title = t(useMotion() ? 'mo.on' : 'mo.off');
  // the first time, offer it in big: on iPhone the permission can only be asked from a tap
  const show = wants && motion.available && !motion.enabled && motion.wanted && !motionAsked;
  ask.classList.toggle('hidden', !show);
  if (show) ask.innerHTML = `<button class="btn primary" id="motionYes">🎮 ${t(pad?.motion ? 'mo.ask' : 'mo.askShake')}</button><button class="btn ghost small" id="motionNo">${t('mo.touch')}</button>`;
  if (show) { $('motionYes').onclick = () => turnMotion(true); $('motionNo').onclick = () => { motionAsked = true; motion.wanted = false; renderGame(); }; }
  // a controller built for the other mode is rebuilt
  const key = game + ':' + useMotion();
  if (motionKey && key !== motionKey && motionKey.startsWith(game + ':')) $('area').dataset.pad = '';
  motionKey = key;
}
async function turnMotion(on) {
  motionAsked = true;
  if (!on) { motion.wanted = false; return renderGame(); }
  motion.wanted = true;
  const ok = await motion.enable();
  if (!ok) { motion.wanted = false; motion.enabled = false; toast(t(motion.available ? 'mo.noSensor' : 'mo.needHttps')); }
  else { toast(t('mo.ready')); navigator.vibrate?.(40); }
  renderGame();
}
$('motionBtn').onclick = () => turnMotion(!useMotion());
// shake to roll: press whichever roll button is on screen
new Swing({ threshold: 16, cooldown: 900, onSwing: () => {
  if (!useMotion() || !SHAKE_GAMES.has(game) || PADS[game]?.motion) return;
  const b = document.querySelector('#area #roll:not([disabled]), #area [data-a="roll"]:not([disabled]), #area [data-shake]:not([disabled])');
  if (b) { navigator.vibrate?.([30, 30, 30]); b.click(); }
} });

// ---------- helpers ----------
function sheet(html, cb) {
  $('sheetCard').innerHTML = html; $('sheet').classList.remove('hidden');
  $('sheetCard').querySelectorAll('button').forEach(b => b.onclick = () => { $('sheet').classList.add('hidden'); cb(b.dataset.s); });
}
$('sheet').onclick = e => { if (e.target.id === 'sheet') $('sheet').classList.add('hidden'); };
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
let tt; function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); }
async function requestWake() { try { await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && pid) requestWake(); });

// rejoin straight away if we were already in this room
if (code && name && localStorage.getItem('tc-pid-' + code)) join();
// closing the tab or the browser: tell the big screen right away instead of letting it wait for the silence
addEventListener('pagehide', () => { if (!conn) return; conn.close(); conn = null; connOpen = false; });
addEventListener('pageshow', e => { if (e.persisted && pid && !conn) join(); });
