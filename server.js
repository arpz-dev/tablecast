// TableCast — room server: serves the web app, manages rooms over WebSocket and runs the game logic.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const GAMES = {
  parcheesi: require('./games/parcheesi'),
  domino: require('./games/domino'),
  chess: require('./games/chess'),
  goose: require('./games/goose'),
};

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const THREE_DIR = path.join(__dirname, 'node_modules', 'three');
const MAX_PLAYERS = 10;
const LANGS = ['es', 'en', 'fr', 'pt', 'it'];

// LAN IP so the QR code points somewhere phones can reach.
function lanIP() {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const n of list || []) {
      if (n.family !== 'IPv4' || n.internal) continue;
      if (/^(docker|br-|veth|virbr|vmnet|tun|tap)/.test(name)) continue;
      candidates.push(n.address);
    }
  }
  return candidates.find(a => a.startsWith('192.168.')) || candidates.find(a => a.startsWith('10.')) || candidates[0] || 'localhost';
}
const PUBLIC_URL = process.env.PUBLIC_URL || `http://${lanIP()}:${PORT}`;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

function sendFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p === '/') return sendFile(res, path.join(PUBLIC, 'index.html'));
  if (p === '/play' || p === '/j') return sendFile(res, path.join(PUBLIC, 'play.html'));
  let base = PUBLIC;
  if (p.startsWith('/vendor/three/')) { base = THREE_DIR; p = p.slice('/vendor/three'.length); }
  const file = path.normalize(path.join(base, p));
  if (!file.startsWith(base)) { res.writeHead(403); res.end(); return; }
  sendFile(res, file);
});

// ---------------- Rooms ----------------
const rooms = new Map();
const COLORS = ['#ffcc00', '#2f7bff', '#ff3b4e', '#22c55e', '#a855f7', '#ff8a00', '#14d3e0', '#ff5fb7', '#f5f5f5', '#8b5a2b'];
const BOT_NAMES = ['Botley', 'Sparky', 'Gizmo', 'Turbo', 'Pixel', 'Nano', 'Widget', 'Bolt'];

function makeCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (rooms.has(c));
  return c;
}
const uid = () => Math.random().toString(36).slice(2, 10);
const send = (ws, msg) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); };

function lobbyInfo(room) {
  return {
    t: 'lobby', code: room.code, joinUrl: room.joinUrl, qr: room.qr, selected: room.selected, fillBots: room.fillBots, lang: room.lang,
    players: room.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, online: !!p.ws, vip: p.id === room.vip })),
    playing: !!room.game, games: Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, g.meta])),
  };
}

function broadcastLobby(room) {
  const info = lobbyInfo(room);
  send(room.host, info);
  for (const p of room.players) send(p.ws, { ...info, you: p.id });
}

function seatsFor(room) {
  const G = GAMES[room.selected];
  const humans = room.players.slice(0, G.meta.max).map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: false }));
  let target = Math.max(G.meta.min, humans.length);
  if (room.fillBots) target = Math.max(target, G.meta.botFill || G.meta.min);
  target = Math.min(target, G.meta.max);
  const used = new Set(humans.map(h => h.color));
  let b = 0;
  while (humans.length < target) {
    const color = COLORS.find(c => !used.has(c)); used.add(color);
    humans.push({ id: 'bot-' + uid(), name: BOT_NAMES[b++ % BOT_NAMES.length], color, avatar: '🤖', bot: true });
  }
  return humans;
}

function startGame(room) {
  if (!room.players.length) return;
  const G = GAMES[room.selected];
  room.game = new G(seatsFor(room));
  room.gameKey = room.selected;
  pushState(room);
  scheduleBots(room);
}

function pushState(room) {
  if (!room.game) return;
  send(room.host, { t: 'state', game: room.gameKey, state: room.game.publicState() });
  for (const p of room.players) send(p.ws, { t: 'you', game: room.gameKey, state: room.game.privateState(p.id), pub: room.game.publicState() });
}

function scheduleBots(room) {
  clearTimeout(room.botTimer);
  const g = room.game;
  if (!g || g.over) return;
  const who = g.botToAct ? g.botToAct() : null;
  if (!who) return;
  room.botTimer = setTimeout(() => {
    if (room.game !== g) return;
    try { g.botStep(who); } catch (e) { console.error('bot', e); }
    pushState(room);
    scheduleBots(room);
  }, g.botDelay ? g.botDelay() : 1100);
}

function endGame(room) {
  clearTimeout(room.botTimer);
  room.game = null;
  broadcastLobby(room);
}

// ---------------- WebSocket ----------------
const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  ws.on('message', async raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    try { await handle(ws, m); } catch (e) { console.error(e); send(ws, { t: 'error', msg: 'e.internal' }); }
  });
  ws.on('close', () => {
    const room = ws.room; if (!room) return;
    if (ws.isHost) { room.host = null; room.hostGoneAt = Date.now(); return; }
    const p = room.players.find(x => x.ws === ws);
    if (p) { p.ws = null; broadcastLobby(room); if (room.game) pushState(room); }
  });
});

async function handle(ws, m) {
  if (m.t === 'host') {
    let room = m.code && rooms.get(m.code);
    if (!room) {
      const code = makeCode();
      const joinUrl = `${PUBLIC_URL}/play?r=${code}`;
      const qr = await QRCode.toString(joinUrl, { type: 'svg', margin: 1, color: { dark: '#0b0b24', light: '#ffffff' } });
      room = { code, joinUrl, qr, players: [], selected: 'parcheesi', fillBots: true, game: null, vip: null, lang: LANGS.includes(m.lang) ? m.lang : 'es' };
      rooms.set(code, room);
    }
    room.host = ws; ws.room = room; ws.isHost = true;
    broadcastLobby(room);
    if (room.game) pushState(room);
    return;
  }

  if (m.t === 'join') {
    const room = rooms.get(String(m.code || '').toUpperCase());
    if (!room) return send(ws, { t: 'error', msg: 'e.noRoom' });
    let p = m.pid && room.players.find(x => x.id === m.pid);
    if (!p) {
      if (room.players.length >= MAX_PLAYERS) return send(ws, { t: 'error', msg: 'e.full' });
      const used = new Set(room.players.map(x => x.color));
      p = { id: uid(), name: String(m.name || 'Player').slice(0, 14), avatar: String(m.avatar || '😀').slice(0, 4),
        color: COLORS.find(c => !used.has(c)) };
      room.players.push(p);
      if (!room.vip) room.vip = p.id;
    } else if (m.name) {
      p.name = String(m.name).slice(0, 14); if (m.avatar) p.avatar = String(m.avatar).slice(0, 4);
    }
    if (p.ws && p.ws !== ws) try { p.ws.close(); } catch {}
    p.ws = ws; ws.room = room; ws.pid = p.id;
    send(ws, { t: 'joined', pid: p.id, code: room.code });
    broadcastLobby(room);
    if (room.game) pushState(room);
    return;
  }

  const room = ws.room; if (!room) return;
  const isVip = ws.isHost || ws.pid === room.vip;

  switch (m.t) {
    case 'select':
      if (isVip && GAMES[m.game] && !room.game) { room.selected = m.game; broadcastLobby(room); }
      break;
    case 'lang':
      if (ws.isHost && LANGS.includes(m.lang)) { room.lang = m.lang; broadcastLobby(room); }
      break;
    case 'fillBots':
      if (isVip && !room.game) { room.fillBots = !!m.value; broadcastLobby(room); }
      break;
    case 'start':
      if (isVip && !room.game) { if (m.game && GAMES[m.game]) room.selected = m.game; startGame(room); broadcastLobby(room); }
      break;
    case 'end':
      if (isVip) endGame(room);
      break;
    case 'again':
      if (isVip) { clearTimeout(room.botTimer); startGame(room); }
      break;
    case 'leave': {
      const i = room.players.findIndex(x => x.id === ws.pid);
      if (i >= 0 && !room.game) {
        room.players.splice(i, 1);
        if (room.vip === ws.pid) room.vip = room.players[0]?.id || null;
        broadcastLobby(room);
      }
      break;
    }
    case 'act':
      if (room.game && ws.pid) {
        const res = room.game.action(ws.pid, m);
        if (res && res.error) send(ws, { t: 'toast', msg: res.error });
        pushState(room);
        scheduleBots(room);
      }
      break;
  }
}

// Clean up abandoned rooms
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    const anyone = r.host || r.players.some(p => p.ws);
    if (!anyone && r.hostGoneAt && now - r.hostGoneAt > 30 * 60 * 1000) { clearTimeout(r.botTimer); rooms.delete(code); }
  }
}, 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  TableCast is ready`);
  console.log(`  Big screen (TV/computer): http://localhost:${PORT}`);
  console.log(`  Phones join at:           ${PUBLIC_URL}/play\n`);
});
