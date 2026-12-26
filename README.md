# TableCast 🎲

**3D board games on the big screen. Everyone's phone is the controller.**

Put TableCast on a TV, laptop or projector and the board appears in 3D. Players scan a QR code with their phones and play from there. No app to install, no accounts: 1 to 10 players, and bots fill any empty seats.

## Games

| Game        | Players | Highlights |
|-------------|---------|------------|
| Parcheesi   | 2-4     | Spanish *parchís* rules: roll a 5 to leave home, a 6 rolls again (and counts as 7 once all tokens are out), three sixes are punished, blockades, safe squares, capture for +20 steps and reach the goal for +10. |
| Dominoes    | 2-4     | Double six. With 4 players you play in pairs. Drawing and passing happen automatically, first to 100 points wins. |
| Chess       | 1-10    | Full rules (castling, en passant, promotion, checkmate, draws). Alone you face the computer; with more people, players split into White and Black teams and take turns. |
| Goose Race  | 1-10    | The classic Game of the Goose: geese, bridges, the inn, dice, the well, the maze, jail and death. You must land exactly on 63. |

If more people join than a game can seat, the rest watch from their phones.

## Play online

**▶ https://arpz-dev.github.io/tablecast/**

Open it on the TV or computer, then players scan the QR code. Phones can be on any network, even mobile data. There is no game server: the big screen's browser runs the room and phones connect straight to it with WebRTC. The free [PeerJS](https://peerjs.com) broker is only used so the devices can find each other.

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
- `public/games/`: the rules of each game. Whoever hosts the room (server or big screen) is the source of truth, so nobody can cheat from their phone.
- `public/net.js`: the connection layer, WebSocket in server mode and WebRTC (PeerJS) in peer-to-peer mode. `config.js` picks the mode.
- `server.js`: the local server. It serves the files and hosts rooms over WebSocket.
- `public/index.html`, `host.js`, `host.css`: the big-screen app.
- `public/scenes/`: the 3D scenes built with Three.js (boards, pieces, dice, animations).
- `public/play.html`, `play.js`, `play.css`: the phone controller.
- `public/i18n.js`: translations. The host sends message keys and every screen renders them in its own language.
- `scripts/build-pages.js`: builds the static site into `dist/`.
