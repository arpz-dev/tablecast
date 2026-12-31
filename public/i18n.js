// Translations for the big screen and the phone controller.
// The server sends game messages as { k, p } and every screen renders them in its own language.
// To add a language, copy the `en` block, translate it and add it to LANGS.

import EXTRA from './text/index.js';
import SETTINGS from './lang/settings.js';
import NAMES from './lang/names.js';
import ca from './lang/ca.js';
import gl from './lang/gl.js';
import eu from './lang/eu.js';
import de from './lang/de.js';
import nl from './lang/nl.js';
import pl from './lang/pl.js';
import ro from './lang/ro.js';

export const LANGS = [
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'pt', label: 'Português', flag: '🇵🇹' },
  { code: 'it', label: 'Italiano', flag: '🇮🇹' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'nl', label: 'Nederlands', flag: '🇳🇱' },
  { code: 'pl', label: 'Polski', flag: '🇵🇱' },
  { code: 'ro', label: 'Română', flag: '🇷🇴' },
  { code: 'ca', label: 'Català', flag: '' },
  { code: 'gl', label: 'Galego', flag: '' },
  { code: 'eu', label: 'Euskara', flag: '' },
];
// languages with only the interface translated borrow the rest from a close language
const FALLBACK = { ca: 'es', gl: 'es', eu: 'es' };
export const DEFAULT_LANG = 'es';

const D = {
  en: {
    tagline: '3D board games, your phone is the controller',
    room: 'Room', fullscreen: 'Full screen', language: 'Language',
    nPlayers: '{n} players', playNow: 'Play now', fillBots: 'Fill empty seats with bots',
    hintJoin: 'Scan the QR code with your phone to join. 1 to 10 players.',
    joinTitle: 'Join from your phone', code: 'Code', players: 'Players', boardGames: 'Board games',
    leave: 'Leave', join: 'Join', playAgain: 'Play again', backToMenu: 'Back to menu',
    connecting: 'Connecting…', reconnecting: 'Reconnecting…', joinFirst: 'Join with your phone first by scanning the QR code',
    seatsLimited: '{game} seats {max} players: everyone else will watch.',
    readyOne: '1 player ready. Start whenever you like!', readyMany: '{n} players ready. Start whenever you like!',
    upTo10: 'UP TO 10', tiles: '{n} tiles', team: 'Team {x}', pointsTo: 'Points · first to {n}',
    roundInfo: 'Round {n} · Boneyard {b}', white: 'White', black: 'Black', recentMoves: 'Recent moves',
    square: 'Square {n}', skips: 'skips {n}', gameOver: 'Game over!', sideWins: '{side} wins', teamWins: 'Team {x} wins',
    playerWins: '{name} wins!', draw: 'Draw', confirmEnd: 'End the game and go back to the menu?', theirTurn: 'their turn',
    // phone
    letsPlay: 'Let’s play!', roomCode: 'Room code', yourName: 'Your name', namePh: 'What’s your name?', pickAvatar: 'Pick an avatar',
    chooseGame: 'Choose a game', startGame: 'Start game', inRoom: 'In the room', leaveRoom: 'Leave the room', endGame: 'End game',
    codeLen: 'The code has 4 letters', typeName: 'Type your name', youreIn: 'You’re in! Room {code}', host: 'Host',
    waitingHost: 'Selected game: <b>{game}</b><br>Waiting for {host} to start the game…<br><small>It can also be started from the big screen.</small>',
    theHost: 'the host', confirmEndAll: 'End the game for everyone?',
    spectating: 'The table is full: you are watching this game.', enjoyBig: 'Enjoy the game on the big screen',
    yourTurn: 'Your turn!', turnOf: '{name}’s turn', hostDecides: 'The host will decide whether to play again.',
    rollDie: 'Roll the die', waiting: 'Waiting…', waitTurn: 'Wait for your turn',
    home: 'home', goal: 'goal', lane: 'lane {n}/7', bonusPick: 'Bonus {n}: pick a token', rolledPick: 'You rolled {n}: pick a token',
    leaveHome: 'Leave home', enterGoal: 'Enter the goal!', moveLane: 'Move into the home lane ({n}/7)', moveTo: 'Move to {n}/64',
    youCapture: 'You capture a token! +20', tokenAt: 'Token {k} · {where}', atHome: 'at home', yourTokens: 'Your tokens (squares travelled)',
    you: 'You', left: 'Left', right: 'Right', emptyTable: 'Empty table: any tile can start',
    roundOver: 'Round over. The next one starts in a few seconds…', whereTile: 'Where do you place it?', cancel: 'Cancel',
    yourTeam: 'Your team: {names}', youPlay: 'You play {side}', penalty: 'Penalty: you skip {n} turn(s)',
    yourSquare: 'Your square', goalSq: 'Goal',
    gooseHelp: '🪿 Goose: jump to the next one and roll again · 🌉 Bridge 6↔12 · 🏨 Inn 19 · 🎲 Dice 26↔53 · 🕳 Well 31 · 🌀 Maze 42 · 🔒 Jail 56 · ☠ Death 58 · You must land exactly on 63',
    // games
    'game.parcheesi': 'Parcheesi', 'game.domino': 'Dominoes', 'game.chess': 'Chess', 'game.goose': 'Goose Race',
    'desc.parcheesi': 'The timeless classic: roll a 5 to leave home, capture rivals for 20 bonus steps and bring all four tokens to the goal.',
    'desc.domino': 'Double six. With four players you team up in pairs. Match the ends, block the table and race to 100 points.',
    'desc.chess': 'Head to head, against the computer or in teams: White versus Black, taking turns move by move.',
    'desc.goose': 'From goose to goose, roll again! Up to 10 players racing to square 63, dodging the inn, the well and the maze.',
    board: { start: 'START', bridge: 'BRIDGE', inn: 'INN', dice: 'DICE', well: 'WELL', maze: 'MAZE', jail: 'JAIL', death: 'DEATH', garden: 'GARDEN' },
    pieces: { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' },
    // errors
    'e.notTurn': 'It is not your turn', 'e.cantMove': 'That token cannot move', 'e.noTile': 'You do not have that tile',
    'e.noFit': 'That tile does not fit', 'e.illegal': 'Illegal move', 'e.noRoom': 'Room not found. Check the code.',
    'e.full': 'The room is full (10 players).', 'e.internal': 'Internal error',
    'e.connect': 'Could not reach the big screen. Check the code and try again.', 'e.p2p': 'Could not connect. Check your internet connection.',
    // game messages
    first: '{name} goes first', win: '🏆 {name} wins the game!', again: 'Roll again!',
    'p.six3home': 'Three sixes! {name} sends a token back home', 'p.six3lose': 'Three sixes! {name} loses the turn',
    'p.noMove': '{name} rolled a {n} and cannot move', 'p.rolled': '{name} rolled a {n}', 'p.rolled7': '{name} rolled a {n} (counts as 7)',
    'p.capture': '{name} captures {victim}! +20 steps', 'p.goal': '{name} reaches the goal! +10 steps', 'p.out': '{name} brings a token out',
    'd.round': 'Round {n}: {name} starts', 'd.play': '{name} plays {a}|{b}', 'd.draw': '{name} draws a tile', 'd.pass': '{name} passes',
    'd.blocked': 'Table blocked. {name} scores {pts} points', 'd.domino': 'Domino! {name} scores {pts} points',
    'd.win': '🏆 {name} wins the game with {pts} points!',
    'c.first': 'White moves first', 'c.move': '{name}: {san}', 'c.check': '{name}: {san} · Check!', 'c.mate': '🏆 Checkmate! {side} wins',
    'c.stalemate': 'Draw by stalemate', 'c.kings': 'Draw: only the kings are left', 'c.fifty': 'Draw by the 50-move rule',
    'g.roll': '{name} rolls a {n}', 'g.win': '🏆 {name} reaches the goose garden and wins!', 'g.goose': '{name}: From goose to goose, roll again!',
    'g.bridge': '{name}: Bridge! Float across and roll again', 'g.inn': '{name}: The Inn, miss one turn', 'g.dice': '{name}: Dice to dice, roll again',
    'g.well': '{name}: The Well, miss two turns', 'g.maze': '{name}: The Maze, back to 30', 'g.jail': '{name}: Jail, miss two turns',
    'g.death': '{name}: Death, back to the start',
  },

  es: {
    tagline: 'Juegos de mesa en 3D con el móvil como mando',
    room: 'Sala', fullscreen: 'Pantalla completa', language: 'Idioma',
    nPlayers: '{n} jugadores', playNow: 'Jugar ahora', fillBots: 'Completar con bots',
    hintJoin: 'Escanea el QR con el móvil para unirte. Mínimo 1 jugador, máximo 10.',
    joinTitle: 'Únete desde tu móvil', code: 'Código', players: 'Jugadores', boardGames: 'Juegos de mesa',
    leave: 'Salir', join: 'Únete', playAgain: 'Otra partida', backToMenu: 'Volver al menú',
    connecting: 'Conectando…', reconnecting: 'Reconectando…', joinFirst: 'Primero uníos con el móvil escaneando el QR',
    seatsLimited: '{game} admite {max} jugadores: el resto mirará la partida.',
    readyOne: '1 jugador listo. ¡Cuando quieras!', readyMany: '{n} jugadores listos. ¡Cuando queráis!',
    upTo10: 'HASTA 10', tiles: '{n} fichas', team: 'Pareja {x}', pointsTo: 'Puntos · a {n}',
    roundInfo: 'Ronda {n} · Pozo {b}', white: 'Blancas', black: 'Negras', recentMoves: 'Últimas jugadas',
    square: 'Casilla {n}', skips: 'pierde {n}', gameOver: '¡Fin de la partida!', sideWins: 'Ganan las {side}', teamWins: 'Gana la pareja {x}',
    playerWins: '¡{name} gana!', draw: 'Tablas', confirmEnd: '¿Terminar la partida y volver al menú?', theirTurn: 'su turno',
    letsPlay: '¡A jugar!', roomCode: 'Código de sala', yourName: 'Tu nombre', namePh: '¿Cómo te llamas?', pickAvatar: 'Elige avatar',
    chooseGame: 'Elige el juego', startGame: 'Empezar partida', inRoom: 'En la sala', leaveRoom: 'Salir de la sala', endGame: 'Terminar partida',
    codeLen: 'El código tiene 4 letras', typeName: 'Escribe tu nombre', youreIn: '¡Estás dentro! Sala {code}', host: 'Anfitrión',
    waitingHost: 'Juego elegido: <b>{game}</b><br>Esperando a que {host} empiece la partida…<br><small>También se puede empezar desde la pantalla.</small>',
    theHost: 'el anfitrión', confirmEndAll: '¿Terminar la partida para todos?',
    spectating: 'La mesa está completa: estás mirando la partida.', enjoyBig: 'Disfruta de la partida en la pantalla',
    yourTurn: '¡Te toca!', turnOf: 'Turno de {name}', hostDecides: 'El anfitrión decidirá si jugáis otra.',
    rollDie: 'Tirar dado', waiting: 'Esperando…', waitTurn: 'Espera tu turno',
    home: 'casa', goal: 'meta', lane: 'pasillo {n}/7', bonusPick: 'Cuentas {n}: elige ficha', rolledPick: 'Has sacado {n}: elige ficha',
    leaveHome: 'Sacar de casa', enterGoal: '¡Entrar en meta!', moveLane: 'Avanzar al pasillo ({n}/7)', moveTo: 'Avanzar a {n}/64',
    youCapture: '¡Te comes una ficha! +20', tokenAt: 'Ficha {k} · {where}', atHome: 'en casa', yourTokens: 'Tus fichas (casillas recorridas)',
    you: 'Tú', left: 'Izquierda', right: 'Derecha', emptyTable: 'Mesa vacía: sale cualquier ficha',
    roundOver: 'Fin de la ronda. La siguiente empieza en unos segundos…', whereTile: '¿Dónde la colocas?', cancel: 'Cancelar',
    yourTeam: 'Tu equipo: {names}', youPlay: 'Juegas con {side}', penalty: 'Estás castigado: pierdes {n} turno(s)',
    yourSquare: 'Tu casilla', goalSq: 'Meta',
    gooseHelp: '🪿 Oca: saltas a la siguiente y repites · 🌉 Puente 6↔12 · 🏨 Posada 19 · 🎲 Dados 26↔53 · 🕳 Pozo 31 · 🌀 Laberinto 42 · 🔒 Cárcel 56 · ☠ Muerte 58 · Hay que llegar exacto a la 63',
    'game.parcheesi': 'Parchís', 'game.domino': 'Dominó', 'game.chess': 'Ajedrez', 'game.goose': 'La Oca',
    'desc.parcheesi': 'El clásico de toda la vida: saca con un 5, come, cuenta 20 y llega a casa con tus cuatro fichas.',
    'desc.domino': 'Doble seis. Con cuatro jugadores, por parejas. Coloca tus fichas, cierra la mesa y llega a 100 puntos.',
    'desc.chess': 'Uno contra uno, contra la máquina o por equipos: blancas contra negras, turnándoos cada jugada.',
    'desc.goose': 'De oca a oca y tiro porque me toca. Hasta 10 jugadores en la carrera hacia la casilla 63.',
    board: { start: 'SALIDA', bridge: 'PUENTE', inn: 'POSADA', dice: 'DADOS', well: 'POZO', maze: 'LABERINTO', jail: 'CÁRCEL', death: 'MUERTE', garden: 'JARDÍN' },
    pieces: { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' },
    'e.notTurn': 'No es tu turno', 'e.cantMove': 'Esa ficha no puede moverse', 'e.noTile': 'No tienes esa ficha',
    'e.noFit': 'Esa ficha no encaja', 'e.illegal': 'Movimiento no válido', 'e.noRoom': 'Sala no encontrada. Revisa el código.',
    'e.full': 'La sala está llena (10 jugadores).', 'e.internal': 'Error interno',
    'e.connect': 'No se pudo conectar con la pantalla. Revisa el código e inténtalo otra vez.', 'e.p2p': 'No se pudo conectar. Revisa tu conexión a internet.',
    first: 'Empieza {name}', win: '🏆 ¡{name} gana la partida!', again: '¡Repite tirada!',
    'p.six3home': '¡Tres seises! {name} vuelve a casa una ficha', 'p.six3lose': '¡Tres seises! {name} pierde el turno',
    'p.noMove': '{name} sacó un {n} y no puede mover', 'p.rolled': '{name} sacó un {n}', 'p.rolled7': '{name} sacó un {n} (cuenta 7)',
    'p.capture': '¡{name} se come a {victim}! Cuenta 20', 'p.goal': '¡{name} llega a meta! Cuenta 10', 'p.out': '{name} saca ficha',
    'd.round': 'Ronda {n}: empieza {name}', 'd.play': '{name} coloca {a}|{b}', 'd.draw': '{name} roba ficha', 'd.pass': '{name} pasa',
    'd.blocked': 'Mesa cerrada. {name} suma {pts} puntos', 'd.domino': '¡Dominó! {name} suma {pts} puntos',
    'd.win': '🏆 ¡{name} gana la partida con {pts} puntos!',
    'c.first': 'Empiezan las blancas', 'c.move': '{name}: {san}', 'c.check': '{name}: {san} · ¡Jaque!', 'c.mate': '🏆 ¡Jaque mate! Ganan las {side}',
    'c.stalemate': 'Tablas por ahogado', 'c.kings': 'Tablas: sólo quedan los reyes', 'c.fifty': 'Tablas por la regla de 50 movimientos',
    'g.roll': '{name} saca un {n}', 'g.win': '🏆 ¡{name} llega al jardín de la oca y gana!', 'g.goose': '{name}: ¡De oca a oca y tiro porque me toca!',
    'g.bridge': '{name}: De puente a puente y tiro porque me lleva la corriente', 'g.inn': '{name}: La posada, pierde un turno',
    'g.dice': '{name}: De dado a dado y tiro porque me ha tocado', 'g.well': '{name}: El pozo, pierde dos turnos',
    'g.maze': '{name}: El laberinto, vuelve a la 30', 'g.jail': '{name}: La cárcel, pierde dos turnos', 'g.death': '{name}: La muerte, vuelve a empezar',
  },

  fr: {
    tagline: 'Jeux de société en 3D, ton téléphone sert de manette',
    room: 'Salle', fullscreen: 'Plein écran', language: 'Langue',
    nPlayers: '{n} joueurs', playNow: 'Jouer', fillBots: 'Compléter avec des bots',
    hintJoin: 'Scanne le QR code avec ton téléphone pour rejoindre. De 1 à 10 joueurs.',
    joinTitle: 'Rejoins depuis ton téléphone', code: 'Code', players: 'Joueurs', boardGames: 'Jeux de société',
    leave: 'Quitter', join: 'Rejoindre', playAgain: 'Rejouer', backToMenu: 'Retour au menu',
    connecting: 'Connexion…', reconnecting: 'Reconnexion…', joinFirst: 'Rejoignez d’abord avec votre téléphone en scannant le QR code',
    seatsLimited: '{game} accepte {max} joueurs : les autres regarderont la partie.',
    readyOne: '1 joueur prêt. Quand tu veux !', readyMany: '{n} joueurs prêts. Quand vous voulez !',
    upTo10: 'JUSQU’À 10', tiles: '{n} dominos', team: 'Équipe {x}', pointsTo: 'Points · en {n}',
    roundInfo: 'Manche {n} · Pioche {b}', white: 'Blancs', black: 'Noirs', recentMoves: 'Derniers coups',
    square: 'Case {n}', skips: 'passe {n}', gameOver: 'Partie terminée !', sideWins: 'Les {side} gagnent', teamWins: 'L’équipe {x} gagne',
    playerWins: '{name} gagne !', draw: 'Nulle', confirmEnd: 'Terminer la partie et revenir au menu ?', theirTurn: 'son tour',
    letsPlay: 'On joue !', roomCode: 'Code de la salle', yourName: 'Ton prénom', namePh: 'Comment tu t’appelles ?', pickAvatar: 'Choisis un avatar',
    chooseGame: 'Choisis le jeu', startGame: 'Lancer la partie', inRoom: 'Dans la salle', leaveRoom: 'Quitter la salle', endGame: 'Terminer la partie',
    codeLen: 'Le code a 4 lettres', typeName: 'Écris ton prénom', youreIn: 'Tu es dedans ! Salle {code}', host: 'Hôte',
    waitingHost: 'Jeu choisi : <b>{game}</b><br>En attente que {host} lance la partie…<br><small>On peut aussi la lancer depuis le grand écran.</small>',
    theHost: 'l’hôte', confirmEndAll: 'Terminer la partie pour tout le monde ?',
    spectating: 'La table est complète : tu regardes la partie.', enjoyBig: 'Profite de la partie sur le grand écran',
    yourTurn: 'À toi !', turnOf: 'Au tour de {name}', hostDecides: 'L’hôte décidera s’il y a une revanche.',
    rollDie: 'Lancer le dé', waiting: 'Patience…', waitTurn: 'Attends ton tour',
    home: 'maison', goal: 'arrivée', lane: 'couloir {n}/7', bonusPick: 'Bonus {n} : choisis un pion', rolledPick: 'Tu as fait {n} : choisis un pion',
    leaveHome: 'Sortir de la maison', enterGoal: 'Entrer à l’arrivée !', moveLane: 'Avancer dans le couloir ({n}/7)', moveTo: 'Avancer à {n}/64',
    youCapture: 'Tu manges un pion ! +20', tokenAt: 'Pion {k} · {where}', atHome: 'à la maison', yourTokens: 'Tes pions (cases parcourues)',
    you: 'Toi', left: 'Gauche', right: 'Droite', emptyTable: 'Table vide : n’importe quel domino peut ouvrir',
    roundOver: 'Fin de la manche. La suivante commence dans quelques secondes…', whereTile: 'Où le poses-tu ?', cancel: 'Annuler',
    yourTeam: 'Ton équipe : {names}', youPlay: 'Tu joues les {side}', penalty: 'Pénalité : tu passes {n} tour(s)',
    yourSquare: 'Ta case', goalSq: 'Arrivée',
    gooseHelp: '🪿 Oie : saute à la suivante et rejoue · 🌉 Pont 6↔12 · 🏨 Auberge 19 · 🎲 Dés 26↔53 · 🕳 Puits 31 · 🌀 Labyrinthe 42 · 🔒 Prison 56 · ☠ Mort 58 · Il faut tomber pile sur 63',
    'game.parcheesi': 'Parchís', 'game.domino': 'Dominos', 'game.chess': 'Échecs', 'game.goose': 'Jeu de l’oie',
    'desc.parcheesi': 'Le grand classique espagnol : sors avec un 5, mange tes rivaux pour avancer de 20 et ramène tes quatre pions.',
    'desc.domino': 'Double six. À quatre, on joue par équipes. Pose tes dominos, bloque la table et atteins 100 points.',
    'desc.chess': 'En duel, contre l’ordinateur ou par équipes : Blancs contre Noirs, chacun son tour.',
    'desc.goose': 'D’oie en oie, je rejoue ! Jusqu’à 10 joueurs dans la course vers la case 63.',
    board: { start: 'DÉPART', bridge: 'PONT', inn: 'AUBERGE', dice: 'DÉS', well: 'PUITS', maze: 'LABYRINTHE', jail: 'PRISON', death: 'MORT', garden: 'JARDIN' },
    pieces: { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' },
    'e.notTurn': 'Ce n’est pas ton tour', 'e.cantMove': 'Ce pion ne peut pas bouger', 'e.noTile': 'Tu n’as pas ce domino',
    'e.noFit': 'Ce domino ne va pas', 'e.illegal': 'Coup illégal', 'e.noRoom': 'Salle introuvable. Vérifie le code.',
    'e.full': 'La salle est pleine (10 joueurs).', 'e.internal': 'Erreur interne',
    'e.connect': 'Impossible de joindre le grand écran. Vérifie le code et réessaie.', 'e.p2p': 'Connexion impossible. Vérifie ta connexion internet.',
    first: '{name} commence', win: '🏆 {name} gagne la partie !', again: 'Rejoue !',
    'p.six3home': 'Trois six ! {name} renvoie un pion à la maison', 'p.six3lose': 'Trois six ! {name} perd son tour',
    'p.noMove': '{name} a fait {n} et ne peut pas bouger', 'p.rolled': '{name} a fait {n}', 'p.rolled7': '{name} a fait {n} (compte 7)',
    'p.capture': '{name} mange {victim} ! +20', 'p.goal': '{name} arrive au but ! +10', 'p.out': '{name} sort un pion',
    'd.round': 'Manche {n} : {name} commence', 'd.play': '{name} pose {a}|{b}', 'd.draw': '{name} pioche', 'd.pass': '{name} passe',
    'd.blocked': 'Table bloquée. {name} marque {pts} points', 'd.domino': 'Domino ! {name} marque {pts} points',
    'd.win': '🏆 {name} gagne la partie avec {pts} points !',
    'c.first': 'Les Blancs commencent', 'c.move': '{name} : {san}', 'c.check': '{name} : {san} · Échec !', 'c.mate': '🏆 Échec et mat ! Les {side} gagnent',
    'c.stalemate': 'Nulle par pat', 'c.kings': 'Nulle : il ne reste que les rois', 'c.fifty': 'Nulle par la règle des 50 coups',
    'g.roll': '{name} fait {n}', 'g.win': '🏆 {name} atteint le jardin de l’oie et gagne !', 'g.goose': '{name} : D’oie en oie, je rejoue !',
    'g.bridge': '{name} : Le pont, je traverse et je rejoue', 'g.inn': '{name} : L’auberge, passe un tour', 'g.dice': '{name} : De dé en dé, je rejoue',
    'g.well': '{name} : Le puits, passe deux tours', 'g.maze': '{name} : Le labyrinthe, retour à la 30', 'g.jail': '{name} : La prison, passe deux tours',
    'g.death': '{name} : La mort, retour au départ',
  },

  pt: {
    tagline: 'Jogos de tabuleiro em 3D, o telemóvel é o comando',
    room: 'Sala', fullscreen: 'Ecrã inteiro', language: 'Idioma',
    nPlayers: '{n} jogadores', playNow: 'Jogar agora', fillBots: 'Completar com bots',
    hintJoin: 'Lê o código QR com o telemóvel para entrar. De 1 a 10 jogadores.',
    joinTitle: 'Entra pelo telemóvel', code: 'Código', players: 'Jogadores', boardGames: 'Jogos de tabuleiro',
    leave: 'Sair', join: 'Entra', playAgain: 'Jogar outra vez', backToMenu: 'Voltar ao menu',
    connecting: 'A ligar…', reconnecting: 'A ligar de novo…', joinFirst: 'Primeiro entrem com o telemóvel lendo o código QR',
    seatsLimited: '{game} admite {max} jogadores: os restantes vão assistir.',
    readyOne: '1 jogador pronto. Quando quiseres!', readyMany: '{n} jogadores prontos. Quando quiserem!',
    upTo10: 'ATÉ 10', tiles: '{n} peças', team: 'Equipa {x}', pointsTo: 'Pontos · até {n}',
    roundInfo: 'Ronda {n} · Monte {b}', white: 'Brancas', black: 'Pretas', recentMoves: 'Últimas jogadas',
    square: 'Casa {n}', skips: 'perde {n}', gameOver: 'Fim do jogo!', sideWins: 'Ganham as {side}', teamWins: 'Ganha a equipa {x}',
    playerWins: '{name} ganha!', draw: 'Empate', confirmEnd: 'Terminar o jogo e voltar ao menu?', theirTurn: 'a sua vez',
    letsPlay: 'Vamos jogar!', roomCode: 'Código da sala', yourName: 'O teu nome', namePh: 'Como te chamas?', pickAvatar: 'Escolhe um avatar',
    chooseGame: 'Escolhe o jogo', startGame: 'Começar jogo', inRoom: 'Na sala', leaveRoom: 'Sair da sala', endGame: 'Terminar jogo',
    codeLen: 'O código tem 4 letras', typeName: 'Escreve o teu nome', youreIn: 'Estás dentro! Sala {code}', host: 'Anfitrião',
    waitingHost: 'Jogo escolhido: <b>{game}</b><br>À espera que {host} comece o jogo…<br><small>Também se pode começar no ecrã grande.</small>',
    theHost: 'o anfitrião', confirmEndAll: 'Terminar o jogo para todos?',
    spectating: 'A mesa está cheia: estás a assistir ao jogo.', enjoyBig: 'Aproveita o jogo no ecrã grande',
    yourTurn: 'É a tua vez!', turnOf: 'Vez de {name}', hostDecides: 'O anfitrião decide se jogam outra vez.',
    rollDie: 'Lançar o dado', waiting: 'À espera…', waitTurn: 'Espera pela tua vez',
    home: 'casa', goal: 'meta', lane: 'corredor {n}/7', bonusPick: 'Bónus {n}: escolhe uma peça', rolledPick: 'Tiraste {n}: escolhe uma peça',
    leaveHome: 'Sair de casa', enterGoal: 'Entrar na meta!', moveLane: 'Avançar para o corredor ({n}/7)', moveTo: 'Avançar para {n}/64',
    youCapture: 'Comes uma peça! +20', tokenAt: 'Peça {k} · {where}', atHome: 'em casa', yourTokens: 'As tuas peças (casas percorridas)',
    you: 'Tu', left: 'Esquerda', right: 'Direita', emptyTable: 'Mesa vazia: qualquer peça pode sair',
    roundOver: 'Fim da ronda. A próxima começa daqui a uns segundos…', whereTile: 'Onde a colocas?', cancel: 'Cancelar',
    yourTeam: 'A tua equipa: {names}', youPlay: 'Jogas com as {side}', penalty: 'Castigo: perdes {n} vez(es)',
    yourSquare: 'A tua casa', goalSq: 'Meta',
    gooseHelp: '🪿 Ganso: saltas para o seguinte e repetes · 🌉 Ponte 6↔12 · 🏨 Estalagem 19 · 🎲 Dados 26↔53 · 🕳 Poço 31 · 🌀 Labirinto 42 · 🔒 Prisão 56 · ☠ Morte 58 · Tens de chegar exatamente à 63',
    'game.parcheesi': 'Parchís', 'game.domino': 'Dominó', 'game.chess': 'Xadrez', 'game.goose': 'Jogo do Ganso',
    'desc.parcheesi': 'O clássico de sempre: sai com um 5, come os rivais para avançar 20 e leva as quatro peças à meta.',
    'desc.domino': 'Duplo seis. Com quatro jogadores, em equipas. Encaixa as peças, fecha a mesa e chega aos 100 pontos.',
    'desc.chess': 'Um contra um, contra o computador ou em equipas: brancas contra pretas, à vez em cada jogada.',
    'desc.goose': 'De ganso em ganso, volto a jogar! Até 10 jogadores na corrida até à casa 63.',
    board: { start: 'PARTIDA', bridge: 'PONTE', inn: 'ESTALAGEM', dice: 'DADOS', well: 'POÇO', maze: 'LABIRINTO', jail: 'PRISÃO', death: 'MORTE', garden: 'JARDIM' },
    pieces: { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' },
    'e.notTurn': 'Não é a tua vez', 'e.cantMove': 'Essa peça não se pode mover', 'e.noTile': 'Não tens essa peça',
    'e.noFit': 'Essa peça não encaixa', 'e.illegal': 'Jogada inválida', 'e.noRoom': 'Sala não encontrada. Verifica o código.',
    'e.full': 'A sala está cheia (10 jogadores).', 'e.internal': 'Erro interno',
    'e.connect': 'Não foi possível ligar ao ecrã grande. Verifica o código e tenta outra vez.', 'e.p2p': 'Não foi possível ligar. Verifica a ligação à internet.',
    first: 'Começa {name}', win: '🏆 {name} ganha o jogo!', again: 'Joga outra vez!',
    'p.six3home': 'Três seis! {name} manda uma peça para casa', 'p.six3lose': 'Três seis! {name} perde a vez',
    'p.noMove': '{name} tirou {n} e não pode mover', 'p.rolled': '{name} tirou {n}', 'p.rolled7': '{name} tirou {n} (conta 7)',
    'p.capture': '{name} come {victim}! +20', 'p.goal': '{name} chega à meta! +10', 'p.out': '{name} tira uma peça de casa',
    'd.round': 'Ronda {n}: começa {name}', 'd.play': '{name} joga {a}|{b}', 'd.draw': '{name} compra uma peça', 'd.pass': '{name} passa',
    'd.blocked': 'Mesa fechada. {name} soma {pts} pontos', 'd.domino': 'Dominó! {name} soma {pts} pontos',
    'd.win': '🏆 {name} ganha o jogo com {pts} pontos!',
    'c.first': 'Começam as brancas', 'c.move': '{name}: {san}', 'c.check': '{name}: {san} · Xeque!', 'c.mate': '🏆 Xeque-mate! Ganham as {side}',
    'c.stalemate': 'Empate por afogamento', 'c.kings': 'Empate: só restam os reis', 'c.fifty': 'Empate pela regra dos 50 lances',
    'g.roll': '{name} tira {n}', 'g.win': '🏆 {name} chega ao jardim do ganso e ganha!', 'g.goose': '{name}: De ganso em ganso, volto a jogar!',
    'g.bridge': '{name}: A ponte, atravessa e joga outra vez', 'g.inn': '{name}: A estalagem, perde uma vez', 'g.dice': '{name}: De dado em dado, joga outra vez',
    'g.well': '{name}: O poço, perde duas vezes', 'g.maze': '{name}: O labirinto, volta à 30', 'g.jail': '{name}: A prisão, perde duas vezes',
    'g.death': '{name}: A morte, volta ao início',
  },

  it: {
    tagline: 'Giochi da tavolo in 3D, il telefono è il controller',
    room: 'Stanza', fullscreen: 'Schermo intero', language: 'Lingua',
    nPlayers: '{n} giocatori', playNow: 'Gioca ora', fillBots: 'Completa con i bot',
    hintJoin: 'Inquadra il QR con il telefono per entrare. Da 1 a 10 giocatori.',
    joinTitle: 'Entra dal telefono', code: 'Codice', players: 'Giocatori', boardGames: 'Giochi da tavolo',
    leave: 'Esci', join: 'Entra', playAgain: 'Rigioca', backToMenu: 'Torna al menu',
    connecting: 'Connessione…', reconnecting: 'Riconnessione…', joinFirst: 'Prima entrate con il telefono inquadrando il QR',
    seatsLimited: '{game} accetta {max} giocatori: gli altri guarderanno la partita.',
    readyOne: '1 giocatore pronto. Quando vuoi!', readyMany: '{n} giocatori pronti. Quando volete!',
    upTo10: 'FINO A 10', tiles: '{n} tessere', team: 'Squadra {x}', pointsTo: 'Punti · a {n}',
    roundInfo: 'Mano {n} · Mazzo {b}', white: 'Bianco', black: 'Nero', recentMoves: 'Ultime mosse',
    square: 'Casella {n}', skips: 'salta {n}', gameOver: 'Partita finita!', sideWins: 'Vince il {side}', teamWins: 'Vince la squadra {x}',
    playerWins: '{name} vince!', draw: 'Patta', confirmEnd: 'Terminare la partita e tornare al menu?', theirTurn: 'il suo turno',
    letsPlay: 'Si gioca!', roomCode: 'Codice stanza', yourName: 'Il tuo nome', namePh: 'Come ti chiami?', pickAvatar: 'Scegli un avatar',
    chooseGame: 'Scegli il gioco', startGame: 'Inizia la partita', inRoom: 'Nella stanza', leaveRoom: 'Esci dalla stanza', endGame: 'Termina partita',
    codeLen: 'Il codice ha 4 lettere', typeName: 'Scrivi il tuo nome', youreIn: 'Ci sei! Stanza {code}', host: 'Host',
    waitingHost: 'Gioco scelto: <b>{game}</b><br>In attesa che {host} inizi la partita…<br><small>Si può iniziare anche dallo schermo grande.</small>',
    theHost: 'l’host', confirmEndAll: 'Terminare la partita per tutti?',
    spectating: 'Il tavolo è pieno: stai guardando la partita.', enjoyBig: 'Goditi la partita sullo schermo grande',
    yourTurn: 'Tocca a te!', turnOf: 'Turno di {name}', hostDecides: 'L’host deciderà se rigiocare.',
    rollDie: 'Tira il dado', waiting: 'In attesa…', waitTurn: 'Aspetta il tuo turno',
    home: 'casa', goal: 'arrivo', lane: 'corsia {n}/7', bonusPick: 'Bonus {n}: scegli una pedina', rolledPick: 'Hai fatto {n}: scegli una pedina',
    leaveHome: 'Esci di casa', enterGoal: 'Entra all’arrivo!', moveLane: 'Avanza nella corsia ({n}/7)', moveTo: 'Avanza a {n}/64',
    youCapture: 'Mangi una pedina! +20', tokenAt: 'Pedina {k} · {where}', atHome: 'a casa', yourTokens: 'Le tue pedine (caselle percorse)',
    you: 'Tu', left: 'Sinistra', right: 'Destra', emptyTable: 'Tavolo vuoto: può aprire qualsiasi tessera',
    roundOver: 'Mano finita. La prossima inizia tra pochi secondi…', whereTile: 'Dove la metti?', cancel: 'Annulla',
    yourTeam: 'La tua squadra: {names}', youPlay: 'Giochi con il {side}', penalty: 'Penalità: salti {n} turno/i',
    yourSquare: 'La tua casella', goalSq: 'Arrivo',
    gooseHelp: '🪿 Oca: salti alla successiva e ritiri · 🌉 Ponte 6↔12 · 🏨 Locanda 19 · 🎲 Dadi 26↔53 · 🕳 Pozzo 31 · 🌀 Labirinto 42 · 🔒 Prigione 56 · ☠ Morte 58 · Bisogna arrivare esatti al 63',
    'game.parcheesi': 'Parchís', 'game.domino': 'Domino', 'game.chess': 'Scacchi', 'game.goose': 'Gioco dell’oca',
    'desc.parcheesi': 'Il grande classico spagnolo: esci con un 5, mangia gli avversari per avanzare di 20 e porta a casa tutte e quattro le pedine.',
    'desc.domino': 'Doppio sei. In quattro si gioca a coppie. Abbina le tessere, chiudi il tavolo e arriva a 100 punti.',
    'desc.chess': 'Uno contro uno, contro il computer o a squadre: Bianco contro Nero, a turno mossa dopo mossa.',
    'desc.goose': 'Di oca in oca, ritiro! Fino a 10 giocatori nella corsa verso la casella 63.',
    board: { start: 'PARTENZA', bridge: 'PONTE', inn: 'LOCANDA', dice: 'DADI', well: 'POZZO', maze: 'LABIRINTO', jail: 'PRIGIONE', death: 'MORTE', garden: 'GIARDINO' },
    pieces: { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' },
    'e.notTurn': 'Non è il tuo turno', 'e.cantMove': 'Quella pedina non può muoversi', 'e.noTile': 'Non hai quella tessera',
    'e.noFit': 'Quella tessera non si abbina', 'e.illegal': 'Mossa non valida', 'e.noRoom': 'Stanza non trovata. Controlla il codice.',
    'e.full': 'La stanza è piena (10 giocatori).', 'e.internal': 'Errore interno',
    'e.connect': 'Impossibile raggiungere lo schermo grande. Controlla il codice e riprova.', 'e.p2p': 'Connessione non riuscita. Controlla la connessione a internet.',
    first: 'Inizia {name}', win: '🏆 {name} vince la partita!', again: 'Ritira!',
    'p.six3home': 'Tre sei! {name} rimanda a casa una pedina', 'p.six3lose': 'Tre sei! {name} perde il turno',
    'p.noMove': '{name} ha fatto {n} e non può muovere', 'p.rolled': '{name} ha fatto {n}', 'p.rolled7': '{name} ha fatto {n} (vale 7)',
    'p.capture': '{name} mangia {victim}! +20', 'p.goal': '{name} arriva al traguardo! +10', 'p.out': '{name} esce con una pedina',
    'd.round': 'Mano {n}: inizia {name}', 'd.play': '{name} gioca {a}|{b}', 'd.draw': '{name} pesca una tessera', 'd.pass': '{name} passa',
    'd.blocked': 'Tavolo chiuso. {name} fa {pts} punti', 'd.domino': 'Domino! {name} fa {pts} punti',
    'd.win': '🏆 {name} vince la partita con {pts} punti!',
    'c.first': 'Inizia il Bianco', 'c.move': '{name}: {san}', 'c.check': '{name}: {san} · Scacco!', 'c.mate': '🏆 Scacco matto! Vince il {side}',
    'c.stalemate': 'Patta per stallo', 'c.kings': 'Patta: restano solo i re', 'c.fifty': 'Patta per la regola delle 50 mosse',
    'g.roll': '{name} fa {n}', 'g.win': '🏆 {name} arriva al giardino dell’oca e vince!', 'g.goose': '{name}: Di oca in oca, ritiro!',
    'g.bridge': '{name}: Il ponte, attraversa e ritira', 'g.inn': '{name}: La locanda, salta un turno', 'g.dice': '{name}: Di dado in dado, ritira',
    'g.well': '{name}: Il pozzo, salta due turni', 'g.maze': '{name}: Il labirinto, torna al 30', 'g.jail': '{name}: La prigione, salta due turni',
    'g.death': '{name}: La morte, torna all’inizio',
  },
};

// strings of the newer games live in public/text/<game>.js
for (const [code, dict] of Object.entries(EXTRA)) Object.assign(D[code] ||= {}, dict);
for (const [code, dict] of Object.entries({ ca, gl, eu, de, nl, pl, ro })) Object.assign(D[code] ||= {}, dict);
for (const [code, dict] of Object.entries(SETTINGS)) Object.assign(D[code] ||= {}, dict);
// last: the names each country really uses for its games
for (const [code, dict] of Object.entries(NAMES)) Object.assign(D[code] ||= {}, dict);

let lang = DEFAULT_LANG;
const listeners = new Set();
export const getLang = () => lang;
export function setLang(code) {
  if (!D[code] || code === lang) return;
  lang = code;
  document.documentElement.lang = code;
  listeners.forEach(f => f(code));
}
export const onLangChange = f => listeners.add(f);

const fill = (s, p = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => p[k] ?? '');
export function t(key, p) {
  const v = D[lang][key] ?? D[FALLBACK[lang] || 'en'][key] ?? D.en[key] ?? key;
  return typeof v === 'string' ? fill(v, p) : v;
}
export const gameName = k => t('game.' + k);

// chess move notation with localised piece letters
export function formatSan(san) {
  if (!san || typeof san === 'string') return san || '';
  const L = t('pieces');
  return (san.t && san.t !== 'P' ? L[san.t] : '') + san.s + (san.promo ? '=' + L.Q : '');
}

// renders a { k, p } game message in the current language
export function fmt(m) {
  if (!m) return '';
  if (typeof m === 'string') return t(m);
  const p = { ...m.p };
  if (p.name && typeof p.name === 'object') p.name = t('team', { x: p.name.team });
  if (p.side) p.side = t(p.side === 'w' ? 'white' : 'black');
  if (p.san) p.san = formatSan(p.san);
  // any parameter given as { t: key } is itself translated (e.g. a scorecard box name)
  // and a parameter that is itself a { k, p } message is rendered too (e.g. a score line)
  for (const [k, v] of Object.entries(p)) {
    if (v && typeof v === 'object' && typeof v.t === 'string') p[k] = t(v.t);
    else if (v && typeof v === 'object' && typeof v.k === 'string') p[k] = fmt(v);
  }
  let s = t(m.k, p);
  if (m.again) s += ' · ' + t('again');
  return s;
}

// fills every element marked with data-i18n (text), data-i18n-ph (placeholder) or data-i18n-title
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
}

// <select> to switch language
export function langSelect(cls = 'lang-select') {
  const s = document.createElement('select');
  s.className = cls; s.setAttribute('aria-label', t('language'));
  s.innerHTML = LANGS.map(l => `<option value="${l.code}">${l.flag} ${l.label}</option>`).join('');
  s.value = lang;
  onLangChange(c => { s.value = c; });
  return s;
}
