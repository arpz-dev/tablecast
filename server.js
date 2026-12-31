// tablerov local server: serves the web app and hosts rooms over WebSocket on your own network.
// The room and game logic lives in public/core/room.js and is shared with the peer-to-peer mode used on GitHub Pages.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Room, makeCode } from './public/core/room.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(ROOT, 'public');
// third-party browser libraries, served from node_modules (the GitHub Pages build copies them instead)
const VENDOR = {
  '/vendor/three/': path.join(ROOT, 'node_modules', 'three'),
  '/vendor/peerjs/': path.join(ROOT, 'node_modules', 'peerjs', 'dist'),
  '/vendor/qrcode-generator/': path.join(ROOT, 'node_modules', 'qrcode-generator'),
};

// LAN IP so the QR code points somewhere phones can reach.
function lanIP() {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const candidates = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const n of list || []) {
      if (n.family !== 'IPv4' || n.internal) continue;
      if (/^(docker|br-|veth|virbr|vmnet|tun|tap)/.test(name)) continue;
      candidates.push(n.address);
    }
  }
  return candidates.find(a => a.startsWith('192.168.')) || candidates.find(a => a.startsWith('10.')) || candidates[0] || 'localhost';
}
const PUBLIC_URL = process.env.PUBLIC_URL || `http://${lanIP()}:${PORT}`;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json' };

function sendFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  if (p === '/play' || p === '/j') p = '/play.html';
  // tells the pages to talk to this server instead of going peer-to-peer
  if (p === '/config.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-cache' });
    return res.end("window.TABLECAST = { mode: 'server' };\n");
  }
  let base = PUBLIC;
  for (const [prefix, dir] of Object.entries(VENDOR)) if (p.startsWith(prefix)) { base = dir; p = p.slice(prefix.length - 1); break; }
  const file = path.normalize(path.join(base, p));
  if (!file.startsWith(base)) { res.writeHead(403); res.end(); return; }
  sendFile(res, file);
});

// ---------------- Rooms over WebSocket ----------------
const rooms = new Map();

const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  const client = { send: m => ws.readyState === 1 && ws.send(JSON.stringify(m)), close: () => ws.close() };
  ws.on('message', async raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    try { await handle(client, m); } catch (e) { console.error(e); client.send({ t: 'error', msg: 'e.internal' }); }
  });
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  ws.on('close', () => client.room?.disconnect(client));
});
// a phone that vanished without closing its socket (no signal, battery) stops answering pings
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 10000);

async function handle(client, m) {
  if (m.t === 'host') {
    let room = m.code && rooms.get(m.code);
    if (!room) {
      let code; do code = makeCode(); while (rooms.has(code));
      const joinUrl = `${PUBLIC_URL}/play.html?r=${code}`;
      const qr = await QRCode.toString(joinUrl, { type: 'svg', margin: 1, color: { dark: '#0b0b24', light: '#ffffff' } });
      room = new Room({ code, joinUrl, qr, lang: m.lang });
      rooms.set(code, room);
    }
    return room.attachHost(client);
  }
  if (m.t === 'join') {
    const room = rooms.get(String(m.code || '').toUpperCase());
    if (!room) return client.send({ t: 'error', msg: 'e.noRoom' });
    return room.join(client, m);
  }
  client.room?.handle(client, m);
}

// Clean up rooms nobody has used for 30 minutes
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) if (r.abandonedFor(now) > 30 * 60 * 1000) { r.close(); rooms.delete(code); }
}, 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  tablerov is ready`);
  console.log(`  Big screen (TV/computer): http://localhost:${PORT}`);
  console.log(`  Phones join at:           ${PUBLIC_URL}/play.html\n`);
});
