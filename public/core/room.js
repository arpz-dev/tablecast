// A TableCast room: players, lobby, the running game and its bots.
// It knows nothing about the network. Each connection is a "client" object with a send(msg) method,
// so the same code runs on the Node server (WebSocket clients) and in the big-screen browser (peer-to-peer clients).
import Parcheesi from '../games/parcheesi.js';
import Domino from '../games/domino.js';
import Chess from '../games/chess.js';
import Goose from '../games/goose.js';
import Connect4 from '../games/connect4.js';
import Checkers from '../games/checkers.js';
import Reversi from '../games/reversi.js';
import Battleship from '../games/battleship.js';
import Yacht from '../games/yacht.js';
import Bowling from '../games/bowling.js';
import PingPong from '../games/pingpong.js';
import Darts from '../games/darts.js';
import Peg from '../games/peg.js';
import CodeBreak from '../games/codebreak.js';
import Fifteen from '../games/fifteen.js';
import TicTacToe from '../games/tictactoe.js';
import Mancala from '../games/mancala.js';
import Blackjack from '../games/blackjack.js';
import Memory from '../games/memory.js';
import Pig from '../games/pig.js';
import Reflex from '../games/reflex.js';
import Horses from '../games/horses.js';
import Penalty from '../games/penalty.js';
import Ur from '../games/ur.js';
import Morris from '../games/morris.js';
import Gomoku from '../games/gomoku.js';
import Dots from '../games/dots.js';
import Liar from '../games/liar.js';
import HiLo from '../games/hilo.js';
import Snakes from '../games/snakes.js';
import Hockey from '../games/hockey.js';
import Hoops from '../games/hoops.js';
import Mines from '../games/mines.js';
import Tower from '../games/tower.js';
import Backgammon from '../games/backgammon.js';
import Go from '../games/go.js';
import Nim from '../games/nim.js';
import Farkle from '../games/farkle.js';
import ShutBox from '../games/shutbox.js';
import Market from '../games/market.js';
import Eights from '../games/eights.js';
import Seven from '../games/seven.js';
import Hearts from '../games/hearts.js';
import Golf from '../games/golf.js';
import Archery from '../games/archery.js';
import Bocce from '../games/bocce.js';
import RPS from '../games/rps.js';
import Sketch from '../games/sketch.js';
import { Blind } from '../games/sketch.js';
import Telephone from '../games/telephone.js';
import Forehead from '../games/forehead.js';
import Rounds from '../games/rounds.js';
import Wheel from '../games/wheel.js';
import Basta from '../games/basta.js';
import Secret from '../games/secret.js';
import Bluff from '../games/bluff.js';
import Phrases from '../games/phrases.js';
import Karaoke from '../games/karaoke.js';
import Bingo from '../games/bingo.js';
import Faces from '../games/faces.js';
import Brisca from '../games/brisca.js';
import Chinchon from '../games/chinchon.js';
import Poker from '../games/poker.js';
import Sticks from '../games/sticks.js';
import CardHouse from '../games/cardhouse.js';
import Marbles from '../games/marbles.js';
import Carrom from '../games/carrom.js';
import Frog from '../games/frog.js';
import Senet from '../games/senet.js';
import Escoba from '../games/escoba.js';
import Tute from '../games/tute.js';
import Chinos from '../games/chinos.js';
import Gobble from '../games/gobble.js';
import Pool from '../games/pool.js';
import Cinquillo from '../games/cinquillo.js';
import Burro from '../games/burro.js';
import Simon from '../games/simon.js';
import Potato from '../games/potato.js';
import Blocks from '../games/blocks.js';
import Tiles from '../games/tiles.js';
import Shark from '../games/shark.js';
import Sneak from '../games/sneak.js';
import Estate from '../games/estate.js';
import Tapas from '../games/tapas.js';
import Robots from '../games/robots.js';
import Colors from '../games/colors.js';

export const GAMES = {
  parcheesi: Parcheesi, domino: Domino, chess: Chess, goose: Goose, connect4: Connect4, checkers: Checkers, reversi: Reversi, battleship: Battleship, tictactoe: TicTacToe, mancala: Mancala,
  ur: Ur, senet: Senet, carrom: Carrom, morris: Morris, gomoku: Gomoku, dots: Dots, tower: Tower, backgammon: Backgammon, go: Go, nim: Nim, faces: Faces, sticks: Sticks, cardhouse: CardHouse,
  blackjack: Blackjack, memory: Memory, hilo: HiLo, market: Market, eights: Eights, seven: Seven, hearts: Hearts, poker: Poker, brisca: Brisca, tute: Tute, escoba: Escoba, cinquillo: Cinquillo, burro: Burro, chinchon: Chinchon,
  yacht: Yacht, pig: Pig, liar: Liar, snakes: Snakes, farkle: Farkle, shutbox: ShutBox,
  reflex: Reflex, horses: Horses, rps: RPS, chinos: Chinos, gobble: Gobble, simon: Simon, potato: Potato, blocks: Blocks, tiles: Tiles, shark: Shark, sneak: Sneak, estate: Estate, tapas: Tapas, robots: Robots, colors: Colors, karaoke: Karaoke, bingo: Bingo,
  sketch: Sketch, blind: Blind, telephone: Telephone, forehead: Forehead, rounds: Rounds, wheel: Wheel, basta: Basta, secret: Secret, bluff: Bluff, phrases: Phrases,
  bowling: Bowling, pool: Pool, pingpong: PingPong, darts: Darts, penalty: Penalty, hockey: Hockey, hoops: Hoops, golf: Golf, archery: Archery, bocce: Bocce, marbles: Marbles, frog: Frog,
  peg: Peg, codebreak: CodeBreak, fifteen: Fifteen, mines: Mines,
};
export const LANGS = ['es', 'en', 'fr', 'pt', 'it', 'de', 'nl', 'pl', 'ro', 'ca', 'gl', 'eu'];
export const MAX_PLAYERS = 10;
const COLORS = ['#ffcc00', '#2f7bff', '#ff3b4e', '#22c55e', '#a855f7', '#ff8a00', '#14d3e0', '#ff5fb7', '#f5f5f5', '#8b5a2b'];
const BOT_NAMES = ['Botley', 'Sparky', 'Gizmo', 'Turbo', 'Pixel', 'Nano', 'Widget', 'Bolt'];
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export const makeCode = () => Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
const uid = () => Math.random().toString(36).slice(2, 10);
// a phone that reloads or loses signal for a moment keeps its place; after that it leaves the room,
// and in the middle of a game a bot plays for it until it comes back
const GRACE = 20000, BOT_AFTER = 25000;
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
    this.sweeper = setInterval(() => this.sweep(), 3000);
  }

  // ---- saving and restoring the lobby (not the game in progress) ----
  snapshot() {
    return { code: this.code, lang: this.lang, selected: this.selected, fillBots: this.fillBots, vip: this.vip,
      players: this.players.map(({ id, name, avatar, color }) => ({ id, name, avatar, color })) };
  }
  restore(s) {
    if (!s) return;
    this.players = (s.players || []).map(p => ({ ...p, client: null, goneAt: Date.now() + GRACE })); // phones need a while to find the reloaded screen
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
      p = { id: uid(), name: String(m.name || 'Player').slice(0, 14), avatar: String(m.avatar || 'd1m10').slice(0, 8), color: COLORS.find(c => !used.has(c)) };
      this.players.push(p);
      if (!this.vip) this.vip = p.id;
    } else if (m.name) {
      p.name = String(m.name).slice(0, 14);
      if (m.avatar) p.avatar = String(m.avatar).slice(0, 8);
    }
    if (p.client && p.client !== client) try { p.client.close?.(); } catch {}
    p.client = client; p.goneAt = null; client.room = this; client.pid = p.id;
    this.unbotify(p);
    send(client, { t: 'joined', pid: p.id, code: this.code });
    this.broadcastLobby();
    if (this.game) this.pushState();
  }

  disconnect(client) {
    if (client.isHost) { if (this.host === client) { this.host = null; this.hostGoneAt = Date.now(); } return; }
    const p = this.players.find(x => x.client === client);
    if (p) { p.client = null; p.goneAt = Date.now(); this.broadcastLobby(); if (this.game) this.pushState(); }
  }

  // drop the phones that went away for good; in a game, hand their seat to a bot
  sweep(now = Date.now()) {
    let changed = false;
    for (const p of [...this.players]) {
      if (p.client || !p.goneAt) continue;
      const away = now - p.goneAt;
      if (this.game && !this.game.over) { if (away > BOT_AFTER && !p.botObjs) { this.botify(p); changed = true; } }
      else if (away > GRACE) { this.remove(p); changed = true; }
    }
    if (changed) { this.broadcastLobby(); if (this.game) { this.pushState(); this.scheduleBots(); } }
  }
  remove(p) {
    this.players = this.players.filter(x => x !== p);
    if (this.vip === p.id) this.vip = this.players.find(x => x.client)?.id || this.players[0]?.id || null;
  }
  // games keep their own copies of the seats: find this player's and mark them as bots
  botify(p) {
    const objs = [], seen = new Set();
    const visit = (v, depth) => {
      if (!v || typeof v !== 'object' || seen.has(v) || depth > 3) return;
      seen.add(v);
      if (Array.isArray(v)) { if (v.length < 200) v.forEach(x => visit(x, depth + 1)); return; }
      if (v.id === p.id && v.bot === false) { objs.push(v); return; }
      if (depth < 3) for (const k of Object.keys(v)) visit(v[k], depth + 1);
    };
    for (const k of Object.keys(this.game)) visit(this.game[k], 1);
    objs.forEach(o => { o.bot = true; });
    p.botObjs = objs;
  }
  unbotify(p) {
    if (!p.botObjs) return;
    if (this.game && !this.game.over) p.botObjs.forEach(o => { o.bot = false; });
    p.botObjs = null;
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
        if (i >= 0) {
          const p = this.players[i];
          if (this.game && !this.game.over) this.botify(p);
          this.remove(p);
          if (p.client === client) p.client = null;
          this.broadcastLobby();
          if (this.game) { this.pushState(); this.scheduleBots(); }
        }
        break;
      }
      case 'act':
        if (this.game && client.pid) {
          const res = this.game.action(client.pid, m);
          if (res && res.error) send(client, { t: 'toast', msg: res.error });
          // in real-time games the ticker sends the new state; only push now if the game asks for it
          if (!this.game.tick || res?.push) this.pushState();
          this.scheduleBots();
        }
        break;
    }
  }

  // ---- lobby and game ----
  lobbyInfo() {
    return {
      t: 'lobby', code: this.code, joinUrl: this.joinUrl, selected: this.selected, fillBots: this.fillBots, lang: this.lang,
      players: this.players.map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, online: !!p.client, bot: !!p.botObjs?.length, vip: p.id === this.vip })),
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
    const seats = this.players.filter(p => p.client).slice(0, G.meta.max).map(p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: false }));
    let target = Math.max(G.meta.min, seats.length);
    if (this.fillBots) target = Math.max(target, G.meta.botFill || G.meta.min);
    target = Math.min(target, G.meta.max);
    const used = new Set(seats.map(h => h.color));
    let b = 0;
    while (seats.length < target) {
      const color = COLORS.find(c => !used.has(c)); used.add(color);
      seats.push({ id: 'bot-' + uid(), name: BOT_NAMES[b++ % BOT_NAMES.length], color, avatar: 'bot', bot: true });
    }
    return seats;
  }

  startGame() {
    if (!this.players.some(p => p.client)) return;
    clearInterval(this.ticker);
    this.players.forEach(p => { p.botObjs = null; });
    const G = GAMES[this.selected];
    this.game = new G(this.seats(), { lang: this.lang });
    this.gameKey = this.selected;
    this.pushState();
    this.scheduleBots();
    if (this.game.tick) this.startTicker();
  }

  // real-time games (ping pong...) advance 30 times a second. The big screen gets every frame,
  // phones only when the game flags something they need to see (a point, the end...).
  startTicker() {
    const g = this.game;
    let last = Date.now();
    this.ticker = setInterval(() => {
      if (this.game !== g) return clearInterval(this.ticker);
      const now = Date.now();
      try { g.tick(Math.min(0.1, (now - last) / 1000)); } catch (e) { console.error('tick', e); }
      last = now;
      if (g.over) { clearInterval(this.ticker); return this.pushState(); }
      send(this.host, { t: 'state', game: this.gameKey, state: g.publicState() });
      if (g.phoneDirty) { g.phoneDirty = false; this.pushPhones(); }
    }, 1000 / 30);
  }

  pushState() {
    if (!this.game) return;
    send(this.host, { t: 'state', game: this.gameKey, state: this.game.publicState() });
    this.pushPhones();
  }
  pushPhones() {
    // games with bulky public state (drawings) can send phones a lighter copy
    const pub = this.game.phonePublic ? this.game.phonePublic() : this.game.publicState();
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
    clearTimeout(this.botTimer); clearInterval(this.ticker);
    this.game = null;
    this.players.forEach(p => { p.botObjs = null; });
    this.broadcastLobby();
  }

  close() { clearTimeout(this.botTimer); clearInterval(this.ticker); clearInterval(this.sweeper); }
}
