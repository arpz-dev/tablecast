// How the big screen and the phones talk to each other. There are two modes:
//  - 'server': the Node server (npm start) hosts the rooms and everyone connects to it over WebSocket.
//  - 'p2p': there is no server (for example on GitHub Pages). The big screen's browser hosts the room itself
//    and phones connect straight to it with WebRTC. PeerJS's free public broker is only used to find each other.
// config.js sets the mode: the Node server answers 'server', the static file in public/ says 'p2p'.
import { Room, makeCode } from './core/room.js';

export const MODE = window.TABLECAST?.mode === 'server' ? 'server' : 'p2p';
const PEER_PREFIX = 'tablecast-v1-';
const SAVE_KEY = 'tablecast-p2p-room';
const PEER_OPTS = { debug: 1 };

const scripts = {};
function loadScript(src) {
  return scripts[src] ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error('Could not load ' + src));
    document.head.appendChild(s);
  });
}
const loadPeer = () => loadScript('vendor/peerjs/peerjs.min.js');
const wsUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;

// ---------------------------------------------------------------- big screen
// onMessage receives exactly what the server would send; onStatus receives 'reconnecting' or an error key.
export function hostConnection({ onMessage, onStatus, lang }) {
  return MODE === 'server' ? hostOverWebSocket(onMessage, onStatus, lang) : hostPeerToPeer(onMessage, onStatus, lang);
}

function hostOverWebSocket(onMessage, onStatus, lang) {
  let ws;
  const open = () => {
    ws = new WebSocket(wsUrl());
    ws.onopen = () => ws.send(JSON.stringify({ t: 'host', code: sessionStorage.getItem('tablecast-room'), lang: lang() }));
    ws.onmessage = e => onMessage(JSON.parse(e.data));
    ws.onclose = () => { onStatus('reconnecting'); setTimeout(open, 1500); };
  };
  open();
  return { send: m => ws?.readyState === 1 && ws.send(JSON.stringify(m)) };
}

function hostPeerToPeer(onMessage, onStatus, lang) {
  // the browser hosts the room; the big screen itself is a local client
  const hostClient = { send: m => queueMicrotask(() => onMessage(m)) };
  let room = null, peer = null;
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(SAVE_KEY)); } catch { return null; } })();

  async function start(code, attempt = 0) {
    await Promise.all([loadPeer(), loadScript('vendor/qrcode-generator/qrcode.js')]);
    peer = new window.Peer(PEER_PREFIX + code, PEER_OPTS);
    peer.on('open', () => {
      const joinUrl = new URL(`play.html?r=${code}`, location.href).href;
      room = new Room({ code, joinUrl, qr: makeQr(joinUrl), lang: lang(), onChange: r => sessionStorage.setItem(SAVE_KEY, JSON.stringify(r.snapshot())) });
      if (saved?.code === code) room.restore(saved);
      room.attachHost(hostClient);
    });
    peer.on('connection', conn => acceptPhone(conn));
    // lost the broker (phones already connected keep playing): try to get back on it
    peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.reconnect(), 2000));
    peer.on('error', err => {
      if (err.type === 'unavailable-id' && !room) {
        // after a reload the broker can hold on to our old id for a few seconds: wait for it, then give up and use a new code
        peer.destroy();
        return attempt < 5 && saved?.code === code ? setTimeout(() => start(code, attempt + 1), 2500) : start(makeCode());
      }
      if (err.type === 'peer-unavailable') return; // a phone that went away
      console.warn('peer error', err.type, err);
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) onStatus('reconnecting');
      if (!room && ['network', 'server-error', 'browser-incompatible', 'ssl-unavailable'].includes(err.type)) {
        onStatus('e.p2p');
        setTimeout(() => { peer.destroy(); start(code); }, 4000);
      }
    });
  }

  function acceptPhone(conn) {
    const client = { send: m => conn.open && conn.send(m), close: () => conn.close() };
    conn.on('data', m => {
      if (!room || !m || typeof m !== 'object') return;
      if (m.t === 'join') {
        if (String(m.code || '').toUpperCase() !== room.code) return client.send({ t: 'error', msg: 'e.noRoom' });
        return room.join(client, m);
      }
      if (client.room) room.handle(client, m);
    });
    conn.on('close', () => room?.disconnect(client));
    conn.on('error', () => room?.disconnect(client));
  }

  start(saved?.code || makeCode());
  return { send: m => room && room.handle(hostClient, m) };
}

function makeQr(text) {
  const q = window.qrcode(0, 'M');
  q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 1, scalable: true }).replace('fill="black"', 'fill="#0b0b24"');
}

// ---------------------------------------------------------------- phone
// One connection attempt to a room. Calls onOpen once it can send, onClose when it drops, onError(key) if it cannot connect.
export function playerConnection({ code, onOpen, onMessage, onClose, onError }) {
  return MODE === 'server' ? playerOverWebSocket(onOpen, onMessage, onClose) : playerPeerToPeer(code, onOpen, onMessage, onClose, onError);
}

function playerOverWebSocket(onOpen, onMessage, onClose) {
  const ws = new WebSocket(wsUrl());
  ws.onopen = onOpen;
  ws.onmessage = e => onMessage(JSON.parse(e.data));
  ws.onclose = onClose;
  return { send: m => ws.readyState === 1 && ws.send(JSON.stringify(m)), close: () => ws.close() };
}

let phonePeer = null;
function getPhonePeer() {
  if (phonePeer && !phonePeer.destroyed) {
    if (phonePeer.disconnected) phonePeer.reconnect();
    return Promise.resolve(phonePeer);
  }
  return loadPeer().then(() => new Promise((ok, fail) => {
    const p = new window.Peer(PEER_OPTS);
    p.once('open', () => { phonePeer = p; ok(p); });
    p.once('error', e => { p.destroy(); fail(e); });
  }));
}

function playerPeerToPeer(code, onOpen, onMessage, onClose, onError) {
  let conn = null, closed = false, opened = false;
  const fail = key => { if (closed) return; closed = true; conn?.close(); onError(key); };
  const timer = setTimeout(() => !opened && fail('e.connect'), 15000);
  getPhonePeer().then(peer => {
    if (closed) return;
    const onPeerError = e => { if (e.type === 'peer-unavailable' && !opened) fail('e.noRoom'); };
    peer.on('error', onPeerError);
    conn = peer.connect(PEER_PREFIX + code, { serialization: 'json', reliable: true });
    conn.on('open', () => { opened = true; clearTimeout(timer); peer.off('error', onPeerError); onOpen(); });
    conn.on('data', onMessage);
    conn.on('close', () => { if (!closed) { closed = true; clearTimeout(timer); peer.off('error', onPeerError); onClose(); } });
  }, () => fail('e.p2p'));
  return {
    send: m => conn?.open && conn.send(m),
    close: () => { closed = true; clearTimeout(timer); conn?.close(); },
  };
}
