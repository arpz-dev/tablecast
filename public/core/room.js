// A TableCast room: players, lobby, the running game and its bots.
// It knows nothing about the network. Each connection is a "client" object with a send(msg) method,
// so the same code runs on the Node server (WebSocket clients) and in the big-screen browser (peer-to-peer clients).
import Parcheesi from '../games/parcheesi.js';
import Domino from '../games/domino.js';
import Chess from '../games/chess.js';
import Goose from '../games/goose.js';

export const GAMES = { parcheesi: Parcheesi, domino: Domino, chess: Chess, goose: Goose };
export const LANGS = ['es', 'en', 'fr', 'pt', 'it'];
export const MAX_PLAYERS = 10;
const COLORS = ['#ffcc00', '#2f7bff', '#ff3b4e', '#22c55e', '#a855f7', '#ff8a00', '#14d3e0', '#ff5fb7', '#f5f5f5', '#8b5a2b'];
const BOT_NAMES = ['Botley', 'Sparky', 'Gizmo', 'Turbo', 'Pixel', 'Nano', 'Widget', 'Bolt'];
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export const makeCode = () => Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
const uid = () => Math.random().toString(36).slice(2, 10);
const send = (client, msg) => { try { client?.send(msg); } catch (e) { console.warn('send failed', e); } };

export class Room {
  // onChange is called whenever the lobby changes (the browser host uses it to survive a page reload)
  constructor({ code, joinUrl, qr, lang, onChange }) {
    Object.assign(this, { code, joinUrl, qr, onChange });
    this.lang = LANGS.includes(lang) ? lang : 'es';
    this.players = []; // { id, name, avatar, color, client }
    this.selected = 'parcheesi';
    this.fillBots = true;
    this.vip = null;
    this.game = null;
    this.host = null;
    this.hostGoneAt = null;
  }

  // ---- saving and restoring the lobby (not the game in progress) ----
  snapshot() {
    return { code: this.code, lang: this.lang, selected: this.selected, fillBots: this.fillBots, vip: this.vip,
      players: this.players.map(({ id, name, avatar, color }) => ({ id, name, avatar, color })) };
  }
  restore(s) {
    if (!s) return;
    this.players = (s.players || []).map(p => ({ ...p, client: null }));
    if (GAMES[s.selected]) this.selected = s.selected;
    this.fillBots = s.fillBots !== false;
    this.vip = s.vip || this.players[0]?.id || null;
    if (LANGS.includes(s.lang)) this.lang = s.lang;
  }

  // ---- connections ----
  attachHost(client) {
    this.host = client; client.room = this; client.isHost = true; this.hostGoneAt = null;
    this.broadcastLobby();
    if (this.game) this.pushState();
  }

  join(client, m) {
    let p = m.pid && this.players.find(x => x.id === m.pid);
    if (!p) {
      if (this.players.length >= MAX_PLAYERS) return send(client, { t: 'error', msg: 'e.full' });
      const used = new Set(this.players.map(x => x.color));
      p = { id: uid(), name: String(m.name || 'Player').slice(0, 14), avatar: String(m.avatar || '😀').slice(0, 4), color: COLORS.find(c => !used.has(c)) };
      this.players.push(p);
      if (!this.vip) this.vip = p.id;
    } else if (m.name) {
      p.name = String(m.name).slice(0, 14);
      if (m.avatar) p.avatar = String(m.avatar).slice(0, 4);
    }
    if (p.client && p.client !== client) try { p.client.close?.(); } catch {}
    p.client = client; client.room = this; client.pid = p.id;
    send(client, { t: 'joined', pid: p.id, code: this.code });
    this.broadcastLobby();
    if (this.game) this.pushState();
  }

  disconnect(client) {
    if (client.isHost) { if (this.host === client) { this.host = null; this.hostGoneAt = Date.now(); } return; }
    const p = this.players.find(x => x.client === client);
    if (p) { p.client = null; this.broadcastLobby(); if (this.game) this.pushState(); }
  }

  abandonedFor(now) {
    const anyone = this.host || this.players.some(p => p.client);
    return !anyone && this.hostGoneAt ? now - this.hostGoneAt : 0;
  }

  // ---- messages from the big screen or a phone ----
  handle(client, m) {
    const isVip = client.isHost || client.pid === this.vip;
    switch (m.t) {
      case 'select':
        if (isVip && GAMES[m.game] && !this.game) { this.selected = m.game; this.broadcastLobby(); }
        break;
      case 'lang':
        if (client.isHost && LANGS.includes(m.lang)) { this.lang = m.lang; this.broadcastLobby(); }
        break;
      case 'fillBots':
        if (isVip && !this.game) { this.fillBots = !!m.value; this.broadcastLobby(); }
        break;
      case 'start':
        if (isVip && !this.game) { if (m.game && GAMES[m.game]) this.selected = m.game; this.startGame(); this.broadcastLobby(); }
        break;
      case 'end':
        if (isVip) this.endGame();
        break;
      case 'again':
        if (isVip) { clearTimeout(this.botTimer); this.startGame(); }
        break;
      case 'leave': {
        const i = this.players.findIndex(x => x.id === client.pid);
        if (i >= 0 && !this.game) {
          this.players.splice(i, 1);
          if (this.vip === client.pid) this.vip = this.players[0]?.id || null;
          this.broadcastLobby();
        }
        break;
      }
      case 'act':
        if (this.game && client.pid) {
          const res = this.game.action(client.pid, m);
          if (res && res.error) send(client, { t: 'toast', msg: res.error });
          this.pushState();
          this.scheduleBots();
        }
        break;
    }
  }

  // ---- lobby and game ----
  lobbyInfo() {
    return {
      t: 'lobby', code: this.code, joinUrl: this.joinUrl, selected: this.selected, fillBots: this.fillBots, lang: this.lang,
      players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, online: !!p.client, vip: p.id === this.vip })),
      playing: !!this.game, games: Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, g.meta])),
    };
  }

  broadcastLobby() {
    const info = this.lobbyInfo();
    send(this.host, { ...info, qr: this.qr }); // only the big screen needs the QR code
    for (const p of this.players) send(p.client, { ...info, you: p.id });
    this.onChange?.(this);
  }

  seats() {
    const G = GAMES[this.selected];
    const seats = this.players.slice(0, G.meta.max).map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: false }));
    let target = Math.max(G.meta.min, seats.length);
    if (this.fillBots) target = Math.max(target, G.meta.botFill || G.meta.min);
    target = Math.min(target, G.meta.max);
    const used = new Set(seats.map(h => h.color));
    let b = 0;
    while (seats.length < target) {
      const color = COLORS.find(c => !used.has(c)); used.add(color);
      seats.push({ id: 'bot-' + uid(), name: BOT_NAMES[b++ % BOT_NAMES.length], color, avatar: '🤖', bot: true });
    }
    return seats;
  }

  startGame() {
    if (!this.players.length) return;
    const G = GAMES[this.selected];
    this.game = new G(this.seats());
    this.gameKey = this.selected;
    this.pushState();
    this.scheduleBots();
  }

  pushState() {
    if (!this.game) return;
    const pub = this.game.publicState();
    send(this.host, { t: 'state', game: this.gameKey, state: pub });
    for (const p of this.players) if (p.client) send(p.client, { t: 'you', game: this.gameKey, state: this.game.privateState(p.id), pub });
  }

  scheduleBots() {
    clearTimeout(this.botTimer);
    const g = this.game;
    if (!g || g.over) return;
    const who = g.botToAct ? g.botToAct() : null;
    if (!who) return;
    this.botTimer = setTimeout(() => {
      if (this.game !== g) return;
      try { g.botStep(who); } catch (e) { console.error('bot', e); }
      this.pushState();
      this.scheduleBots();
    }, g.botDelay ? g.botDelay() : 1100);
  }

  endGame() {
    clearTimeout(this.botTimer);
    this.game = null;
    this.broadcastLobby();
  }

  close() { clearTimeout(this.botTimer); }
}
