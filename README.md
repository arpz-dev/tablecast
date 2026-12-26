# TableCast 🎲

**3D board games on the big screen. Everyone's phone is the controller.**

Put TableCast on a TV, laptop or projector and the board appears in 3D. Players scan a QR code with their phones and play from there. No app to install, no accounts: 1 to 10 players, and bots fill any empty seats.

## Games

**Board games**

| Game | Players | Highlights |
|------|---------|------------|
| Parcheesi | 2-4 | Spanish *parchís* rules: roll a 5 to leave home, a 6 rolls again (and counts as 7 once all tokens are out), three sixes are punished, blockades, safe squares, capture for +20 steps and reach the goal for +10. |
| Dominoes | 2-4 | Double six. With 4 players you play in pairs. Drawing and passing happen automatically, first to 100 points wins. |
| Chess | 1-10 | Full rules (castling, en passant, promotion, checkmate, draws). Alone you face the computer; with more people, players split into White and Black teams and take turns. |
| Goose Race | 1-10 | The classic Game of the Goose: geese, bridges, the inn, dice, the well, the maze, jail and death. You must land exactly on 63. |
| Four in a Row | 1-10 | Drop discs into a 7×6 frame and line up four. Teams or against the computer. |
| Checkers | 1-10 | English draughts: compulsory captures, multi-jumps and kings. |
| Reversi | 1-10 | Flip your rival's discs by trapping them; passes and a corner-loving computer. |
| Sea Battle | 1-10 | Two hidden fleets. Fire from your phone, which also shows your own fleet; a hit fires again. |
| Yacht | 1-8 | Five dice, three rolls, 13 boxes, upper bonus and the 50-point Yacht. |

**Sports** (split screen)

| Game | Players | Highlights |
|------|---------|------------|
| Bowling | 1-8 | Ten-pin with full scoring. Up to four lanes at once, each in its own part of the screen. Swipe up on the phone to bowl; curve the swipe for hook. |
| Ping Pong | 1-4 | Real time, singles or doubles. Slide your finger to move the paddle. With people at both ends the screen splits and each half shows the table from that end. |
| Darts 301 | 1-8 | Aim on a dartboard on your phone (your hand sways a little) and lift your finger to throw. Bust rule. |

**Solitaires** (play alone, or race with friends on the same puzzle in split screen)

| Game | Players | Highlights |
|------|---------|------------|
| Peg Solitaire | 1-6 | The 33-hole English cross, with undo. |
| Code Breaker | 1-6 | Guess the 4-colour code in 10 tries from the black and white pegs. |
| 15 Puzzle | 1-6 | Slide the tiles back into order; everyone gets the same shuffle. |

If more people join than a game can seat, the rest watch from their phones.

## Play online

**▶ https://arpz-dev.github.io/tablecast/**

Open it on the TV or computer, then players scan the QR code. Phones can be on any network, even mobile data. There is no game server: the big screen's browser runs the room and phones connect straight to it with WebRTC. The free [PeerJS](https://peerjs.com) broker is only used so the devices can find each other.

Some networks (mobile data, hotel or office Wi-Fi) block direct connections. When a phone can't reach the big screen directly within a few seconds, it switches to a relay through a public MQTT broker (HiveMQ, with EMQX as a backup) and keeps playing. Add `?via=relay` or `?via=direct` to the phone's URL to force one route.

The room lives in the big screen's tab. If that tab is reloaded, the room and its players come back, but the game in progress starts over.

1. Open the page on the big screen (use the ⛶ button for full screen).
2. Players scan the QR code, or open `play.html` and type the 4-letter code.
3. The first player to join is the host 👑: they pick a game and press *Start game* on their phone. You can also pick and start from the big screen with the mouse, or with ← → and Enter like a TV remote.

## Run it on your own network

You need Node.js 18 or newer. In this mode a small Node server hosts the rooms, so no internet connection is needed. Phones must be on the same Wi-Fi as the computer.

```bash
npm install
npm start
```

Then open `http://localhost:3000` on the big screen.

If the QR code points to the wrong IP (for example, on a machine with several network cards), set it by hand:

```bash
HOST_IP=192.168.1.50 npm start
```

To build the static peer-to-peer site yourself, run `npm run build` and serve the `dist/` folder with any static web server. A GitHub Actions workflow publishes it to GitHub Pages on every push to `main`.

## Languages

The interface is available in Spanish (default), English, French, Portuguese and Italian. Pick a language from the top bar on the big screen. Phones follow the big screen's language until a player picks their own on the phone, so everyone at the table can play in a different language. To add a language, copy the `en` block in `public/i18n.js`, translate it and add it to `LANGS`.

## How it works

- `public/core/room.js`: rooms, players, lobby and bots. The same code runs on the Node server and in the big-screen browser.
- `public/games/`: the rules of each game. Whoever hosts the room (server or big screen) is the source of truth, so nobody can cheat from their phone. Real-time games (ping pong) also have a `tick()` that the room runs 30 times a second.
- `public/net.js`: the connection layer, WebSocket in server mode and WebRTC (PeerJS) in peer-to-peer mode. `config.js` picks the mode.
- `server.js`: the local server. It serves the files and hosts rooms over WebSocket.
- `public/index.html`, `host.js`, `host.css`: the big-screen app.
- `public/scenes/`: the 3D scenes built with Three.js (boards, pieces, dice, animations). A scene can return several cameras from `viewports()` to split the screen.
- `public/pads/`: the phone controllers of the newer games, one file per game.
- `public/text/`: the translations of the newer games, one file per game.
- `public/relay.js`: a tiny MQTT-over-WebSocket client for the relay fallback.
- `public/play.html`, `play.js`, `play.css`: the phone controller.
- `public/i18n.js`: translations. The host sends message keys and every screen renders them in its own language.
- `scripts/build-pages.js`: builds the static site into `dist/`.

To add a game, write its rules in `public/games/`, its scene in `public/scenes/`, its controller in `public/pads/` and its text in `public/text/`, then list it in `core/room.js` and the `index.js` files of those folders.
