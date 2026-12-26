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

## Getting started

You need Node.js 18 or newer.

```bash
npm install
npm start
```

1. Open `http://localhost:3000` on the computer or TV (use the ⛶ button for full screen).
2. Players scan the QR code. **Phones must be on the same Wi-Fi network** as the computer.
3. The first player to join is the host 👑: they pick a game and press *Start game* on their phone. You can also pick and start from the big screen with the mouse, or with ← → and Enter like a TV remote.

If the QR code points to the wrong IP (for example, on a machine with several network cards), set it by hand:

```bash
HOST_IP=192.168.1.50 npm start
```

To play with people outside your home, expose port 3000 through a tunnel (ngrok, Cloudflare Tunnel…) and start with `PUBLIC_URL=https://your-tunnel.example npm start` so the QR code points there.

## Languages

The interface is available in Spanish (default), English, French, Portuguese and Italian. Pick a language from the top bar on the big screen. Phones follow the big screen's language until a player picks their own on the phone, so everyone at the table can play in a different language. To add a language, copy the `en` block in `public/i18n.js`, translate it and add it to `LANGS`.

## How it works

- `server.js`: HTTP and WebSocket server, rooms with a 4-letter code, QR codes and bots.
- `games/`: the rules of each game. The server is the source of truth, so nobody can cheat from their phone.
- `public/index.html`, `host.js`, `host.css`: the big-screen app.
- `public/scenes/`: the 3D scenes built with Three.js (boards, pieces, dice, animations).
- `public/play.html`, `play.js`, `play.css`: the phone controller.
- `public/i18n.js`: translations. The server sends message keys and every screen renders them in its own language.
