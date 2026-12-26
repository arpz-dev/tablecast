# MesaPlay · Juegos de mesa en 3D con el móvil como mando

Una pantalla grande (TV, portátil, proyector) muestra la mesa en 3D y cada jugador usa su móvil como mando escaneando un QR. De 1 a 10 jugadores; si faltan, los huecos se rellenan con bots.

## Juegos

| Juego    | Jugadores | Notas |
|----------|-----------|-------|
| Parchís  | 2-4       | Reglas españolas: sale con 5, el 6 repite (y cuenta 7 sin fichas en casa), tres seises castigan, barreras, seguros, se come y se cuentan 20, llegar a meta cuenta 10. |
| Dominó   | 2-4       | Doble seis. Con 4 jugadores, por parejas. Robo y paso automáticos, partida a 100 puntos. |
| Ajedrez  | 1-10      | Reglas completas (enroque, al paso, coronación a dama, jaque mate, tablas). Con 1 jugador juegas contra la máquina; con más se forman equipos de blancas y negras que se turnan. |
| La Oca   | 1-10      | Ocas, puentes, posada, dados, pozo, laberinto, cárcel y muerte. Hay que llegar exacto a la 63. |

Si hay más jugadores de los que admite un juego, el resto mira la partida desde el móvil.

## Cómo arrancarlo

Necesitas Node.js 18 o superior.

```bash
cd mesaplay
npm install
npm start
```

1. Abre `http://localhost:3000` en el ordenador o la tele (mejor a pantalla completa con el botón ⛶).
2. Los móviles escanean el QR. **Tienen que estar en la misma red wifi** que el ordenador.
3. El primero que entra es el anfitrión (👑): elige el juego y pulsa «Empezar» desde su móvil. También se puede elegir y empezar desde la pantalla (con el ratón, o con las flechas ← → e Intro, como con un mando de TV).

Si el QR apunta a una IP que no es la buena (por ejemplo, con varias tarjetas de red), indícala a mano:

```bash
HOST_IP=192.168.1.50 npm start
```

Para jugar con gente fuera de casa, expón el puerto 3000 con un túnel (ngrok, Cloudflare Tunnel…) y arranca con `PUBLIC_URL=https://tu-tunel.example npm start` para que el QR apunte allí.

## Estructura

- `server.js`: servidor HTTP y WebSocket, salas con código de 4 letras, QR, bots.
- `games/`: lógica de cada juego (el servidor manda, así nadie hace trampas).
- `public/index.html`, `host.js` y `host.css`: la pantalla principal.
- `public/scenes/`: escenas 3D con Three.js (tablero, fichas, dado, animaciones).
- `public/play.html`, `play.js` y `play.css`: el mando del móvil.
