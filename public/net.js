// How the big screen and the phones talk to each other. There are two modes:
//  - 'server': the Node server (npm start) hosts the rooms and everyone connects to it over WebSocket.
//  - 'p2p': there is no server (for example on GitHub Pages). The big screen's browser hosts the room itself.
//    Phones first try a direct WebRTC connection (PeerJS's free broker is only used to find each other).
//    If that does not open within a few seconds (strict routers, mobile data...), they switch to a relay
//    through a public MQTT broker over WebSocket (see relay.js). The big screen listens on both routes.
// config.js sets the mode: the Node server answers 'server', the static file in public/ says 'p2p'.
import { Room, makeCode } from './core/room.js';
import { Mqtt, BROKERS } from './relay.js';

export const MODE = window.TABLECAST?.mode === 'server' ? 'server' : 'p2p';
const PEER_PREFIX = 'tablecast-v1-';
const TOPIC = code => `tablecast/v1/${code}`;
const SAVE_KEY = 'tablecast-p2p-room';
const PEER_OPTS = { debug: 1 };
const DIRECT_WAIT = 4500; // how long a phone waits for the direct route before trying the relay
// ?via=relay or ?via=direct forces one route (handy for testing)
const VIA = new URLSearchParams(location.search).get('via');

const scripts = {};
function loadScript(src) {
  return scripts[src] ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => { delete scripts[src]; fail(new Error('Could not load ' + src)); };
    document.head.appendChild(s);
  });
}
const loadPeer = () => loadScript('vendor/peerjs/peerjs.min.js');
const wsUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
const log = (...a) => console.info('[tablecast]', ...a);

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

  // a phone message, from either route
  function fromPhone(client, m) {
    if (!room || !m || typeof m !== 'object') return;
    if (m.t === 'join') {
      if (String(m.code || '').toUpperCase() !== room.code) return client.send({ t: 'error', msg: 'e.noRoom' });
      return room.join(client, m);
    }
    if (client.room) room.handle(client, m);
  }

  function createRoom(code) {
    if (room) return;
    const joinUrl = new URL(`play.html?r=${code}`, location.href).href;
    room = new Room({ code, joinUrl, qr: makeQr(joinUrl), lang: lang(), onChange: r => sessionStorage.setItem(SAVE_KEY, JSON.stringify(r.snapshot())) });
    if (saved?.code === code) room.restore(saved);
    room.attachHost(hostClient);
    startRelayHost(code);
  }

  // ---- direct route (WebRTC through PeerJS) ----
  // a phone that is closed or loses signal does not always close the channel: phones ping, forget the silent ones
  const direct = new Set();
  setInterval(() => {
    const now = Date.now();
    for (const c of direct) if (c.pings && now - c.seen > 16000) { direct.delete(c); room?.disconnect(c); try { c.conn.close(); } catch {} }
  }, 4000);
  async function start(code, attempt = 0) {
    await loadScript('vendor/qrcode-generator/qrcode.js');
    // if the PeerJS broker is slow or down, open the room anyway: phones will come through the relay
    const fallback = setTimeout(() => { log('PeerJS not ready, relay only for now'); createRoom(code); }, 6000);
    try { await loadPeer(); } catch { clearTimeout(fallback); return createRoom(code); }
    peer = new window.Peer(PEER_PREFIX + code, PEER_OPTS);
    peer.on('open', () => { clearTimeout(fallback); log('direct route ready'); createRoom(code); });
    peer.on('connection', conn => {
      const client = { via: 'direct', send: m => conn.open && conn.send(m), close: () => conn.close() };
      direct.add(client); client.conn = conn;
      conn.on('data', m => {
        client.seen = Date.now();
        if (m?.t === '_ping') { client.pings = true; return client.send({ t: '_pong' }); }
        if (m?.t === '_bye') return conn.close();
        fromPhone(client, m);
      });
      conn.on('close', () => direct.delete(client));
      conn.on('close', () => room?.disconnect(client));
      conn.on('error', () => room?.disconnect(client));
    });
    // lost the broker (phones already connected keep playing): try to get back on it
    peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.reconnect(), 3000));
    peer.on('error', err => {
      if (err.type === 'unavailable-id' && !room) {
        // after a reload the broker can hold on to our old id for a few seconds: wait for it, then give up and use a new code
        clearTimeout(fallback); peer.destroy();
        return attempt < 5 && saved?.code === code ? setTimeout(() => start(code, attempt + 1), 2500) : start(makeCode());
      }
      if (err.type === 'peer-unavailable') return; // a phone that went away
      console.warn('peer error', err.type, err);
    });
  }

  // ---- relay route (MQTT) ----
  function startRelayHost(code) {
    const clients = new Map(); // phone id -> client
    const base = TOPIC(code);
    for (const url of BROKERS) {
      const open = async () => {
        let mq;
        try { mq = await new Mqtt(url).connect(); } catch { return setTimeout(open, 8000); }
        log('relay ready on', url);
        mq.onclose = () => setTimeout(open, 3000);
        mq.subscribe(base + '/h', raw => {
          let env; try { env = JSON.parse(raw); } catch { return; }
          const id = String(env.c || ''); if (!id || !env.m) return;
          let client = clients.get(id);
          if (!client || client.mq !== mq) {
            client = { via: 'relay', mq, id, seen: Date.now(), send: m => mq.publish(`${base}/p/${id}`, JSON.stringify(m)), close() {} };
            clients.set(id, client);
          }
          client.seen = Date.now();
          const m = env.m;
          if (m.t === '_ping') return client.send({ t: '_pong' });
          if (m.t === '_bye') { clients.delete(id); return room?.disconnect(client); }
          fromPhone(client, m);
        });
      };
      open();
    }
    // phones on the relay ping every few seconds; forget the silent ones
    setInterval(() => {
      const now = Date.now();
      for (const [id, c] of clients) if (now - c.seen > 20000) { clients.delete(id); room?.disconnect(c); }
    }, 5000);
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

let phonePeer = null, lastVia = null; // after using the relay once, go straight to it on reconnect
function getPhonePeer() {
  if (phonePeer && !phonePeer.destroyed && !phonePeer.disconnected) return Promise.resolve(phonePeer);
  if (phonePeer && !phonePeer.destroyed) { phonePeer.reconnect(); return new Promise((ok, fail) => { phonePeer.once('open', () => ok(phonePeer)); setTimeout(() => fail(new Error('timeout')), 5000); }); }
  return loadPeer().then(() => new Promise((ok, fail) => {
    const p = new window.Peer(PEER_OPTS);
    const t = setTimeout(() => { p.destroy(); fail(new Error('timeout')); }, 6000);
    p.once('open', () => { clearTimeout(t); phonePeer = p; ok(p); });
    p.once('error', e => { clearTimeout(t); p.destroy(); fail(e); });
  }));
}
const relayId = (() => { let id = sessionStorage.getItem('tc-relay-id'); if (!id) sessionStorage.setItem('tc-relay-id', id = 'p' + Math.random().toString(36).slice(2, 12)); return id; })();

function playerPeerToPeer(code, onOpen, onMessage, onClose, onError) {
  let route = null;            // the route in use once open: { send, close }
  let done = false;            // closed or failed: ignore everything after
  const attempts = [];         // close functions of routes still being tried
  let directFailed = false, relayFailed = false, relayStarted = false;

  const use = r => {
    if (done || route) return r.close();
    route = r; lastVia = r.via; log('connected via', r.via);
    attempts.forEach(close => close !== r.close && close());
    onOpen();
  };
  const dropped = r => { if (done || route !== r) return; done = true; onClose(); };
  const failed = which => {
    if (which === 'direct') directFailed = true; else relayFailed = true;
    if (which === 'direct' && !relayStarted && VIA !== 'direct') return tryRelay();
    if (route || done) return;
    if ((directFailed || VIA === 'relay') && (relayFailed || VIA === 'direct')) { done = true; onError('e.connect'); }
  };

  // ---- direct ----
  function tryDirect() {
    let conn = null, open = false;
    let beat = null, lastPong = 0;
    const r = { via: 'direct', send: m => conn?.open && conn.send(m), close: () => { clearInterval(beat); if (conn?.open) try { conn.send({ t: '_bye' }); } catch {} conn?.close(); } };
    attempts.push(r.close);
    const timer = setTimeout(() => !open && VIA !== 'direct' && tryRelay(), DIRECT_WAIT);
    const giveUp = setTimeout(() => !open && failed('direct'), 15000);
    getPhonePeer().then(peer => {
      if (done || route) return;
      const onPeerError = e => { if (e.type === 'peer-unavailable' && !open) { clearTimeout(giveUp); peer.off('error', onPeerError); failed('direct'); } };
      peer.on('error', onPeerError);
      conn = peer.connect(PEER_PREFIX + code, { serialization: 'json', reliable: true });
      conn.on('open', () => {
        open = true; clearTimeout(timer); clearTimeout(giveUp); peer.off('error', onPeerError); use(r);
        // keep telling the big screen we are here; no answer for a while means the link is dead
        lastPong = Date.now();
        beat = setInterval(() => {
          if (Date.now() - lastPong > 16000) { clearInterval(beat); conn.close(); return dropped(r); }
          r.send({ t: '_ping' });
        }, 5000);
        r.send({ t: '_ping' });
      });
      conn.on('data', m => { if (m?.t === '_pong') { lastPong = Date.now(); return; } route === r && onMessage(m); });
      conn.on('close', () => { clearInterval(beat); peer.off('error', onPeerError); dropped(r); });
    }, () => { clearTimeout(timer); clearTimeout(giveUp); failed('direct'); });
  }

  // ---- relay ----
  async function tryRelay() {
    if (relayStarted || done || route) return;
    relayStarted = true; log('trying relay');
    const base = TOPIC(code);
    for (const url of BROKERS) {
      if (done || route) return;
      let mq;
      try { mq = await new Mqtt(url, { will: { topic: base + '/h', payload: JSON.stringify({ c: relayId, m: { t: '_bye' } }) } }).connect(); }
      catch { continue; }
      // the big screen must answer a ping on this broker, otherwise try the next one
      let lastPong = 0, r = null;
      const ok = await new Promise(res => {
        const t = setTimeout(() => res(false), 5000);
        mq.subscribe(`${base}/p/${relayId}`, raw => {
          let m; try { m = JSON.parse(raw); } catch { return; }
          if (m.t === '_pong') { lastPong = Date.now(); clearTimeout(t); res(true); return; }
          if (route === r) onMessage(m);
        });
        mq.publish(base + '/h', JSON.stringify({ c: relayId, m: { t: '_ping' } }));
      });
      if (!ok) { mq.close(); continue; }
      const out = m => mq.publish(base + '/h', JSON.stringify({ c: relayId, m }));
      r = { via: 'relay', send: out, close: () => { clearInterval(beat); out({ t: '_bye' }); mq.close(); } };
      attempts.push(r.close);
      const beat = setInterval(() => {
        if (Date.now() - lastPong > 16000) { clearInterval(beat); mq.close(); return dropped(r); }
        out({ t: '_ping' });
      }, 5000);
      mq.onclose = () => { clearInterval(beat); dropped(r); };
      return use(r);
    }
    failed('relay');
  }
  if (VIA === 'relay' || (lastVia === 'relay' && VIA !== 'direct')) { directFailed = true; tryRelay(); } else tryDirect();

  return {
    send: m => route?.send(m),
    close: () => { done = true; route?.close(); attempts.forEach(c => c()); },
  };
}
