// Text for the "even more games" update: tower, backgammon, go, nim, farkle, shut the box, market, crazy eights,
// seven and a half, hearts, mini golf, archery, bocce and rock-paper-scissors.
export default {
  en: {
    'game.tower': 'Tower', 'desc.tower': 'The wooden block tower everyone knows. Pull a block from below and keep your hand steady — with motion controls you really have to hold still. Whoever brings it down loses.',
    'game.backgammon': 'Backgammon', 'desc.backgammon': '5,000 years of dice and strategy. Race your 15 checkers home, hit lone rivals onto the bar and bear off first.',
    'game.go': 'Go 9×9', 'desc.go': 'The ancient game of surrounding territory, on a quick 9×9 board. Capture stones by taking their last liberty; the most area wins.',
    'game.nim': 'Nim', 'desc.nim': 'A pure logic duel: take as many sticks as you like from one row. Whoever takes the last stick loses. First to 3 games.',
    'game.farkle': 'Farkle', 'desc.farkle': 'Push-your-luck with six dice: set aside 1s, 5s and triples, then risk the rest or bank. A roll with nothing loses the lot. First to 5,000.',
    'game.shutbox': 'Shut the Box', 'desc.shutbox': 'Pub classic: roll two dice and shut tiles that add up to the roll. When you can’t, the open tiles are your score. Lowest after 3 rounds wins.',
    'game.market': 'Fruit Market', 'desc.market': 'A pick-and-pass card game: keep one fruit card, pass the rest on. Collect grape bunches, win the watermelon race and keep the worms off your stall.',
    'game.eights': 'Crazy Eights', 'desc.eights': 'Match the suit or the number; eights are wild and change the suit. First to empty their hand wins.',
    'game.seven': 'Seven and a Half', 'desc.seven': 'The Spanish deck’s favourite: get as close to 7½ as you can without going over. Face cards are worth ½. Beat the bank!',
    'game.hearts': 'Hearts', 'desc.hearts': 'The four-player trick game: avoid hearts (1 point each) and the queen of spades (13) — or take them all to shoot the moon.',
    'game.golf': 'Mini Golf', 'desc.golf': '6 holes with walls, slopes of wood and stone. Aim on the phone and swing it like a putter. Fewest strokes wins.',
    'game.archery': 'Archery', 'desc.archery': 'Raise the phone like a bow, aim against the wind and release. 6 arrows, the 10 is the yellow centre.',
    'game.bocce': 'Bocce', 'desc.bocce': 'Throw your balls underarm as close to the jack as you can, knock rivals away. Red against blue, first to 9.',
    'game.rps': 'Rock Paper Scissors', 'desc.rps': 'Everybody at once! Pick in secret — or shake your fist three times with the phone — and score a point for every hand you beat.',

    'tw.first': '{name} pulls first', 'tw.pulled': '{name} pulled a block · {n} so far', 'tw.clean': '✨ {name}: a clean pull! · {n} so far',
    'tw.fell': '💥 {name} knocked the tower down!', 'tw.soloEnd': 'The tower fell after {n} blocks', 'tw.crash': 'CRASH!', 'tw.levels': 'Levels',
    'tw.pick': 'Choose a block (red ones are risky)', 'tw.holdStill': 'Hold the phone still…', 'tw.holdPull': 'Hold to pull',
    'tw.moHint': 'Hold the button and keep the phone completely still until it’s out', 'tw.touchHint': 'Hold the button while the needle is in the green, let go to pull',
    'tw.holdLonger': 'Hold it longer',

    'bg.first': '{name} starts', 'bg.rolled': '{name} rolled {a} and {b}', 'bg.blocked': '{name} rolled {a} and {b} — no moves',
    'bg.hit': '{name} hits a checker!', 'bg.off': '{name} bears off · {n}/15', 'bg.moved': '{name} moves',
    'bg.win': '🏆 {side} win!', 'bg.gammon': '🏆 {side} win with a gammon!',
    'bg.roll': 'Roll', 'bg.bar': 'Bar', 'bg.bearOff': 'Bear off', 'bg.hintRoll': 'Roll the dice', 'bg.hintFrom': 'Choose a checker to move', 'bg.hintTo': 'Choose where to move it',

    'go.first': '{name} plays first', 'go.caught': '{name} captures {n}!', 'go.placed': '{name} plays', 'go.pass': '{name} passes',
    'go.end': 'Game over · ⚫ {b} – {w} ⚪', 'go.moves': 'Move {n}', 'go.pass_': 'Pass', 'go.hint': 'Tap a point to place a stone. Two passes end the game.',

    'nim.start': 'Game {n} · {name} starts', 'nim.took': '{name} takes {n} from row {r}', 'nim.lost': '{name} took the last stick · point to {w}',
    'nim.champ': '🏆 {name} wins the match!', 'nim.soloLost': 'You took the last stick!', 'nim.game': 'Game {n}', 'nim.to': 'first to {n}',
    'nim.take': 'Take {n}', 'nim.hint': 'Tap sticks in one row to take them. Don’t take the last one!',

    'fk.first': '{name} rolls first', 'fk.rolled': '{name} · pot {n}', 'fk.farkle': '💥 FARKLE! {name} loses {n}', 'fk.bank': '💰 {name} banks {n} · {total}',
    'fk.win': '🏆 {name} wins with {n}!', 'fk.solo': '{n} points in 15 turns', 'fk.pick': 'Those dice don’t score',
    'fk.hint': 'Tap scoring dice to set them aside, then roll or bank', 'fk.hintStart': 'Roll the six dice', 'fk.roll6': 'Roll 6 dice', 'fk.rollN': 'Roll {n}', 'fk.bank_': 'Bank {n}',

    'sb.first': '{name} starts', 'sb.rolled': '{name} rolled {n}', 'sb.shut': '{name} shuts {t}', 'sb.closed': '📦 {name} shut the box!',
    'sb.stuck': '{name} can’t make {roll} · {n} points', 'sb.turn': 'Round {r} · {name}', 'sb.win': '🏆 {name} wins with {n}', 'sb.solo': 'Best: {n} points',
    'sb.bad': 'Those tiles don’t add up', 'sb.shutAll': 'BOX SHUT!', 'sb.hint': 'Tap tiles that add up to {n}', 'sb.hintRoll': 'Roll the dice',

    'mk.round': 'Round {n} of {of}', 'mk.passed': 'Hands passed · {n} cards left', 'mk.scored': 'Round scored · {name} +{n}', 'mk.win': '🏆 {name} wins with {n}!',
    'mk.hint': 'Keep one card, the rest go to your neighbour', 'mk.picked': 'Picked! Waiting for the others…', 'mk.scoring': 'Scoring…', 'mk.stall': 'Your stall',
    'mk.rules': '🍎 2 · 🧺 +1 per 🍎 · 🍇🍇🍇 9 · 🍉 most +8 · 🍌 1 per fruit kind · 🐛 −3 · 🐦 eats 2 🐛 (+1 each)',
    'mk.apple': 'Apple', 'mk.basket': 'Basket', 'mk.grape': 'Grapes', 'mk.melon': 'Watermelon', 'mk.banana': 'Banana', 'mk.worm': 'Worm', 'mk.bird': 'Bird',

    'e8.first': '{name} starts', 'e8.eight': '{name} plays an eight and changes the suit!', 'e8.last': '⚠ {name}: last card!', 'e8.played': '{name} plays',
    'e8.drew': '{name} draws', 'e8.pass': '{name} passes', 'e8.win': '🏆 {name} is out of cards!', 'e8.canPlay': 'You have a card you can play',
    'e8.suit': 'Suit', 'e8.draw': 'Draw', 'e8.pass_': 'Pass', 'e8.pickSuit': 'Choose the new suit', 'e8.hint': 'Match the suit or number. Eights are wild.',

    'ht.deal': 'Hand {n} · {name} leads', 'ht.played': '{name} plays', 'ht.takes': '{name} takes the trick', 'ht.takesPts': '{name} takes {n} point(s)',
    'ht.moon': '🌙 {name} shot the moon!', 'ht.win': '🏆 {name} wins with {n}', 'ht.cant': 'You must follow suit',
    'ht.hand': 'Hand {n}', 'ht.to': 'ends at {n}', 'ht.hint': 'Follow suit if you can. Avoid ♥ and the ♠Q.', 'ht.thisHand': 'This hand',

    'gf.hole': 'Hole {n} · par {par}', 'gf.ace': '⛳ HOLE IN ONE by {name}!', 'gf.in': '{name} holes out in {n}', 'gf.max': '{name} picks up after {n}',
    'gf.putt': '{name} · stroke {n}', 'gf.turn': '{name} · stroke {n}', 'gf.win': '🏆 {name} wins with {n} strokes', 'gf.solo': 'Finished in {n} strokes',
    'gf.holeN': 'Hole', 'gf.par': 'Par', 'gf.inFlash': 'IN!', 'gf.strokes': 'strokes', 'gf.shotN': 'stroke {n}',
    'gf.drag': 'Drag back from your ball like a slingshot and let go', 'gf.done': 'In the hole! Waiting for the others',
    'gf.moHint': 'Tap the map to aim, then hold the button and swing the phone like a putter', 'gf.moHold': 'Hold & swing',

    'ar.first': '{name} shoots first', 'ar.ten': '🎯 TEN! {name}', 'ar.hit': '{name} scores {n}', 'ar.miss': '{name} misses the target',
    'ar.turn': '{name} · arrow {n}/{of}', 'ar.win': '🏆 {name} wins with {n}', 'ar.solo': '{n} points',
    'ar.drag': 'Drag to aim (the sight sways), lift your finger to shoot', 'ar.moHint': 'Hold the button, aim by tilting the phone and let go to shoot', 'ar.moHold': 'Hold to draw',

    'bc.end': 'End {n} · {name} throws the jack', 'bc.point': '{name} takes the point!', 'bc.short': '{name} throws',
    'bc.turn': '{name} · {n} ball(s) left', 'bc.scored': '{side} score {n}', 'bc.win': '🏆 {side} win with {n}!',
    'bc.red': 'Red', 'bc.blue': 'Blue', 'bc.drag': 'Drag down to set the strength, sideways to aim, and let go', 'bc.moHint': 'Hold the button and swing your arm forward underarm, then let go',

    'rp.round': 'Round {n} of {of} · choose!', 'rp.best': '{name} beats {n} with {h}!', 'rp.none': 'Nobody wins this round', 'rp.win': '🏆 {name} wins with {n}',
    'rp.rock': 'Rock', 'rp.paper': 'Paper', 'rp.scissors': 'Scissors', 'rp.hint': 'Pick your hand before time runs out', 'rp.locked': 'Locked in!',
    'rp.moPick': 'Choose your hand', 'rp.moShake': 'Now shake the phone three times: rock… paper… scissors!',
  },
  es: {
    'game.tower': 'La Torre', 'desc.tower': 'La torre de bloques de madera de toda la vida. Saca un bloque de abajo sin que tiemble el pulso: con controles de movimiento tienes que quedarte quieto de verdad. Quien la tira, pierde.',
    'game.backgammon': 'Backgammon', 'desc.backgammon': '5.000 años de dados y estrategia. Lleva tus 15 fichas a casa, manda a la barra las fichas solas del rival y sácalas antes que nadie.',
    'game.go': 'Go 9×9', 'desc.go': 'El antiguo juego de rodear territorio, en un tablero rápido de 9×9. Captura piedras quitándoles su última libertad; gana quien tenga más área.',
    'game.nim': 'Nim', 'desc.nim': 'Un duelo de pura lógica: quita los palillos que quieras de una fila. Quien coge el último, pierde. Al mejor de 3 partidas.',
    'game.farkle': 'Farkle', 'desc.farkle': 'Arriesga con seis dados: aparta unos, cincos y tríos, y tira el resto o planta. Una tirada sin nada te deja sin el bote. Gana quien llegue a 5.000.',
    'game.shutbox': 'Cierra la Caja', 'desc.shutbox': 'Clásico de taberna: tira dos dados y baja fichas que sumen la tirada. Cuando no puedas, las fichas abiertas son tus puntos. Gana el que menos tenga tras 3 rondas.',
    'game.market': 'Mercado', 'desc.market': 'Cartas de elegir y pasar: quédate una fruta y pasa el resto. Junta racimos de uvas, gana la carrera de sandías y que no se te llene el puesto de gusanos.',
    'game.eights': 'Ocho Loco', 'desc.eights': 'Echa carta del mismo palo o número; los ochos son comodines y cambian el palo. Gana quien se quede sin cartas.',
    'game.seven': 'Siete y Media', 'desc.seven': 'El clásico de la baraja española: acércate a 7½ sin pasarte. Las figuras valen ½. ¡Gánale a la banca!',
    'game.hearts': 'Corazones', 'desc.hearts': 'Juego de bazas para cuatro: evita los corazones (1 punto) y la dama de picas (13)… o llévatelos todos para dar la vuelta a la luna.',
    'game.golf': 'Minigolf', 'desc.golf': '6 hoyos con paredes y obstáculos. Apunta en el móvil y muévelo como un putter. Gana quien haga menos golpes.',
    'game.archery': 'Tiro con Arco', 'desc.archery': 'Levanta el móvil como un arco, apunta contra el viento y suelta. 6 flechas; el 10 es el centro amarillo.',
    'game.bocce': 'Petanca', 'desc.bocce': 'Lanza tus bolas por debajo lo más cerca del boliche que puedas y aparta las del rival. Rojos contra azules, a 9 puntos.',
    'game.rps': 'Piedra, Papel o Tijera', 'desc.rps': '¡Todos a la vez! Elige en secreto (o agita el puño tres veces con el móvil) y suma un punto por cada mano que ganes.',

    'tw.first': 'Empieza sacando {name}', 'tw.pulled': '{name} saca un bloque · van {n}', 'tw.clean': '✨ ¡{name} lo saca limpio! · van {n}',
    'tw.fell': '💥 ¡{name} ha tirado la torre!', 'tw.soloEnd': 'La torre cayó tras {n} bloques', 'tw.crash': '¡CRASH!', 'tw.levels': 'Pisos',
    'tw.pick': 'Elige un bloque (los rojos son arriesgados)', 'tw.holdStill': 'Mantén el móvil quieto…', 'tw.holdPull': 'Mantén para sacar',
    'tw.moHint': 'Mantén el botón y deja el móvil totalmente quieto hasta que salga', 'tw.touchHint': 'Mantén el botón mientras la aguja esté en verde y suelta para sacar',
    'tw.holdLonger': 'Mantenlo más tiempo',

    'bg.first': 'Empieza {name}', 'bg.rolled': '{name} saca {a} y {b}', 'bg.blocked': '{name} saca {a} y {b}: no puede mover',
    'bg.hit': '¡{name} come una ficha!', 'bg.off': '{name} saca ficha · {n}/15', 'bg.moved': '{name} mueve',
    'bg.win': '🏆 ¡Ganan las {side}!', 'bg.gammon': '🏆 ¡Ganan las {side} con gammon!',
    'bg.roll': 'Tirar', 'bg.bar': 'Barra', 'bg.bearOff': 'Sacar', 'bg.hintRoll': 'Tira los dados', 'bg.hintFrom': 'Elige una ficha para mover', 'bg.hintTo': 'Elige adónde moverla',

    'go.first': 'Empieza {name}', 'go.caught': '¡{name} captura {n}!', 'go.placed': 'Juega {name}', 'go.pass': '{name} pasa',
    'go.end': 'Fin · ⚫ {b} – {w} ⚪', 'go.moves': 'Jugada {n}', 'go.pass_': 'Pasar', 'go.hint': 'Toca un punto para poner piedra. Dos pases seguidos acaban la partida.',

    'nim.start': 'Partida {n} · empieza {name}', 'nim.took': '{name} quita {n} de la fila {r}', 'nim.lost': '{name} cogió el último palillo · punto para {w}',
    'nim.champ': '🏆 ¡{name} gana el duelo!', 'nim.soloLost': '¡Te has llevado el último palillo!', 'nim.game': 'Partida {n}', 'nim.to': 'a {n}',
    'nim.take': 'Quitar {n}', 'nim.hint': 'Toca palillos de una misma fila para quitarlos. ¡No te quedes el último!',

    'fk.first': 'Empieza tirando {name}', 'fk.rolled': '{name} · bote {n}', 'fk.farkle': '💥 ¡FARKLE! {name} pierde {n}', 'fk.bank': '💰 {name} planta {n} · {total}',
    'fk.win': '🏆 ¡{name} gana con {n}!', 'fk.solo': '{n} puntos en 15 turnos', 'fk.pick': 'Esos dados no puntúan',
    'fk.hint': 'Toca los dados que puntúan para apartarlos y luego tira o planta', 'fk.hintStart': 'Tira los seis dados', 'fk.roll6': 'Tirar 6 dados', 'fk.rollN': 'Tirar {n}', 'fk.bank_': 'Plantar {n}',

    'sb.first': 'Empieza {name}', 'sb.rolled': '{name} saca {n}', 'sb.shut': '{name} baja {t}', 'sb.closed': '📦 ¡{name} ha cerrado la caja!',
    'sb.stuck': '{name} no puede sumar {roll} · {n} puntos', 'sb.turn': 'Ronda {r} · {name}', 'sb.win': '🏆 Gana {name} con {n}', 'sb.solo': 'Mejor: {n} puntos',
    'sb.bad': 'Esas fichas no suman', 'sb.shutAll': '¡CAJA CERRADA!', 'sb.hint': 'Toca fichas que sumen {n}', 'sb.hintRoll': 'Tira los dados',

    'mk.round': 'Ronda {n} de {of}', 'mk.passed': 'Se pasan las manos · quedan {n} cartas', 'mk.scored': 'Ronda puntuada · {name} +{n}', 'mk.win': '🏆 ¡{name} gana con {n}!',
    'mk.hint': 'Quédate una carta; el resto pasa a tu vecino', 'mk.picked': '¡Elegida! Esperando a los demás…', 'mk.scoring': 'Contando puntos…', 'mk.stall': 'Tu puesto',
    'mk.rules': '🍎 2 · 🧺 +1 por 🍎 · 🍇🍇🍇 9 · 🍉 quien más +8 · 🍌 1 por tipo de fruta · 🐛 −3 · 🐦 se come 2 🐛 (+1 cada uno)',
    'mk.apple': 'Manzana', 'mk.basket': 'Cesta', 'mk.grape': 'Uvas', 'mk.melon': 'Sandía', 'mk.banana': 'Plátano', 'mk.worm': 'Gusano', 'mk.bird': 'Pájaro',

    'e8.first': 'Empieza {name}', 'e8.eight': '¡{name} echa un ocho y cambia el palo!', 'e8.last': '⚠ ¡{name}: última carta!', 'e8.played': 'Echa {name}',
    'e8.drew': '{name} roba', 'e8.pass': '{name} pasa', 'e8.win': '🏆 ¡{name} se ha quedado sin cartas!', 'e8.canPlay': 'Tienes una carta que puedes echar',
    'e8.suit': 'Palo', 'e8.draw': 'Robar', 'e8.pass_': 'Pasar', 'e8.pickSuit': 'Elige el nuevo palo', 'e8.hint': 'Mismo palo o mismo número. Los ochos son comodines.',

    'ht.deal': 'Mano {n} · sale {name}', 'ht.played': 'Echa {name}', 'ht.takes': '{name} se lleva la baza', 'ht.takesPts': '{name} se lleva {n} punto(s)',
    'ht.moon': '🌙 ¡{name} ha dado la vuelta a la luna!', 'ht.win': '🏆 Gana {name} con {n}', 'ht.cant': 'Tienes que seguir el palo',
    'ht.hand': 'Mano {n}', 'ht.to': 'acaba a {n}', 'ht.hint': 'Sigue el palo si puedes. Evita los ♥ y la ♠Q.', 'ht.thisHand': 'Esta mano',

    'gf.hole': 'Hoyo {n} · par {par}', 'gf.ace': '⛳ ¡HOYO EN UNO de {name}!', 'gf.in': '{name} la mete en {n}', 'gf.max': '{name} recoge tras {n}',
    'gf.putt': '{name} · golpe {n}', 'gf.turn': '{name} · golpe {n}', 'gf.win': '🏆 Gana {name} con {n} golpes', 'gf.solo': 'Terminado en {n} golpes',
    'gf.holeN': 'Hoyo', 'gf.par': 'Par', 'gf.inFlash': '¡DENTRO!', 'gf.strokes': 'golpes', 'gf.shotN': 'golpe {n}',
    'gf.drag': 'Arrastra hacia atrás desde tu bola como un tirachinas y suelta', 'gf.done': '¡En el hoyo! Esperando a los demás',
    'gf.moHint': 'Toca el mapa para apuntar; luego mantén el botón y mueve el móvil como un putter', 'gf.moHold': 'Mantén y golpea',

    'ar.first': 'Empieza tirando {name}', 'ar.ten': '🎯 ¡DIEZ! {name}', 'ar.hit': '{name} hace {n}', 'ar.miss': '{name} falla la diana',
    'ar.turn': '{name} · flecha {n}/{of}', 'ar.win': '🏆 Gana {name} con {n}', 'ar.solo': '{n} puntos',
    'ar.drag': 'Arrastra para apuntar (el visor se mueve) y levanta el dedo para disparar', 'ar.moHint': 'Mantén el botón, apunta inclinando el móvil y suelta para disparar', 'ar.moHold': 'Mantén para tensar',

    'bc.end': 'Tanda {n} · {name} lanza el boliche', 'bc.point': '¡{name} se pone a punto!', 'bc.short': 'Lanza {name}',
    'bc.turn': '{name} · le quedan {n} bola(s)', 'bc.scored': '{side}: +{n}', 'bc.win': '🏆 ¡Ganan los {side} con {n}!',
    'bc.red': 'Rojos', 'bc.blue': 'Azules', 'bc.drag': 'Arrastra hacia abajo para la fuerza, de lado para apuntar, y suelta', 'bc.moHint': 'Mantén el botón y balancea el brazo hacia delante por debajo; luego suelta',

    'rp.round': 'Ronda {n} de {of} · ¡elige!', 'rp.best': '¡{name} gana a {n} con {h}!', 'rp.none': 'Nadie gana esta ronda', 'rp.win': '🏆 Gana {name} con {n}',
    'rp.rock': 'Piedra', 'rp.paper': 'Papel', 'rp.scissors': 'Tijera', 'rp.hint': 'Elige tu mano antes de que acabe el tiempo', 'rp.locked': '¡Elegido!',
    'rp.moPick': 'Elige tu mano', 'rp.moShake': 'Ahora agita el móvil tres veces: piedra… papel… ¡tijera!',
  },
  fr: {
    'game.tower': 'La Tour', 'desc.tower': 'La tour de blocs en bois que tout le monde connaît. Retire un bloc du bas sans trembler — avec les contrôles de mouvement, il faut vraiment rester immobile. Qui la fait tomber perd.',
    'game.backgammon': 'Backgammon', 'desc.backgammon': '5 000 ans de dés et de stratégie. Ramène tes 15 pions, envoie les pions isolés adverses sur la barre et sors-les en premier.',
    'game.go': 'Go 9×9', 'desc.go': 'L’ancien jeu d’encerclement du territoire, sur un plateau rapide de 9×9. Capture les pierres en leur ôtant leur dernière liberté ; le plus de territoire gagne.',
    'game.nim': 'Nim', 'desc.nim': 'Un duel de pure logique : retire autant d’allumettes que tu veux d’une rangée. Qui prend la dernière perd. En 3 manches gagnantes.',
    'game.farkle': 'Farkle', 'desc.farkle': 'Tente ta chance avec six dés : mets de côté les 1, les 5 et les brelans, relance le reste ou encaisse. Un lancer sans rien et tu perds tout. Premier à 5 000.',
    'game.shutbox': 'Ferme la Boîte', 'desc.shutbox': 'Classique de pub : lance deux dés et abaisse des tuiles dont la somme fait le lancer. Quand tu ne peux plus, les tuiles ouvertes sont tes points. Le plus bas après 3 manches gagne.',
    'game.market': 'Marché', 'desc.market': 'Un jeu de cartes à choisir et passer : garde un fruit, passe le reste. Fais des grappes de raisin, gagne la course aux pastèques et évite les vers.',
    'game.eights': 'Huit Américain', 'desc.eights': 'Joue la même couleur ou la même valeur ; les huit sont des jokers qui changent la couleur. Le premier sans cartes gagne.',
    'game.seven': 'Sept et Demi', 'desc.seven': 'Le grand classique du jeu espagnol : approche-toi de 7½ sans dépasser. Les figures valent ½. Bats la banque !',
    'game.hearts': 'Dame de Pique', 'desc.hearts': 'Le jeu de plis à quatre : évite les cœurs (1 point) et la dame de pique (13) — ou prends tout pour faire le grand chelem.',
    'game.golf': 'Minigolf', 'desc.golf': '6 trous avec murs et obstacles. Vise sur le téléphone et balance-le comme un putter. Le moins de coups gagne.',
    'game.archery': 'Tir à l’Arc', 'desc.archery': 'Lève le téléphone comme un arc, vise contre le vent et lâche. 6 flèches, le 10 est le centre jaune.',
    'game.bocce': 'Pétanque', 'desc.bocce': 'Lance tes boules par en dessous au plus près du cochonnet et chasse celles de l’adversaire. Rouges contre bleus, en 9 points.',
    'game.rps': 'Pierre-Feuille-Ciseaux', 'desc.rps': 'Tout le monde en même temps ! Choisis en secret — ou secoue le poing trois fois avec le téléphone — et marque un point par main battue.',

    'tw.first': '{name} commence', 'tw.pulled': '{name} retire un bloc · {n} au total', 'tw.clean': '✨ {name} : retrait parfait ! · {n} au total',
    'tw.fell': '💥 {name} a fait tomber la tour !', 'tw.soloEnd': 'La tour est tombée après {n} blocs', 'tw.crash': 'CRAC !', 'tw.levels': 'Étages',
    'tw.pick': 'Choisis un bloc (les rouges sont risqués)', 'tw.holdStill': 'Garde le téléphone immobile…', 'tw.holdPull': 'Maintiens pour retirer',
    'tw.moHint': 'Maintiens le bouton et garde le téléphone parfaitement immobile jusqu’à ce qu’il sorte', 'tw.touchHint': 'Maintiens le bouton quand l’aiguille est dans le vert, relâche pour retirer',
    'tw.holdLonger': 'Maintiens plus longtemps',

    'bg.first': '{name} commence', 'bg.rolled': '{name} fait {a} et {b}', 'bg.blocked': '{name} fait {a} et {b} — aucun coup',
    'bg.hit': '{name} frappe un pion !', 'bg.off': '{name} sort un pion · {n}/15', 'bg.moved': '{name} joue',
    'bg.win': '🏆 Les {side} gagnent !', 'bg.gammon': '🏆 Les {side} gagnent par gammon !',
    'bg.roll': 'Lancer', 'bg.bar': 'Barre', 'bg.bearOff': 'Sortir', 'bg.hintRoll': 'Lance les dés', 'bg.hintFrom': 'Choisis un pion à déplacer', 'bg.hintTo': 'Choisis où le poser',

    'go.first': '{name} commence', 'go.caught': '{name} capture {n} !', 'go.placed': '{name} joue', 'go.pass': '{name} passe',
    'go.end': 'Fin · ⚫ {b} – {w} ⚪', 'go.moves': 'Coup {n}', 'go.pass_': 'Passer', 'go.hint': 'Touche une intersection pour poser une pierre. Deux passes terminent la partie.',

    'nim.start': 'Manche {n} · {name} commence', 'nim.took': '{name} prend {n} dans la rangée {r}', 'nim.lost': '{name} a pris la dernière · point pour {w}',
    'nim.champ': '🏆 {name} remporte le duel !', 'nim.soloLost': 'Tu as pris la dernière allumette !', 'nim.game': 'Manche {n}', 'nim.to': 'en {n}',
    'nim.take': 'Prendre {n}', 'nim.hint': 'Touche des allumettes d’une même rangée pour les prendre. Ne prends pas la dernière !',

    'fk.first': '{name} commence', 'fk.rolled': '{name} · cagnotte {n}', 'fk.farkle': '💥 FARKLE ! {name} perd {n}', 'fk.bank': '💰 {name} encaisse {n} · {total}',
    'fk.win': '🏆 {name} gagne avec {n} !', 'fk.solo': '{n} points en 15 tours', 'fk.pick': 'Ces dés ne marquent pas',
    'fk.hint': 'Touche les dés qui marquent pour les garder, puis relance ou encaisse', 'fk.hintStart': 'Lance les six dés', 'fk.roll6': 'Lancer 6 dés', 'fk.rollN': 'Lancer {n}', 'fk.bank_': 'Encaisser {n}',

    'sb.first': '{name} commence', 'sb.rolled': '{name} fait {n}', 'sb.shut': '{name} abaisse {t}', 'sb.closed': '📦 {name} a fermé la boîte !',
    'sb.stuck': '{name} ne peut pas faire {roll} · {n} points', 'sb.turn': 'Manche {r} · {name}', 'sb.win': '🏆 {name} gagne avec {n}', 'sb.solo': 'Meilleur : {n} points',
    'sb.bad': 'Ces tuiles ne font pas le compte', 'sb.shutAll': 'BOÎTE FERMÉE !', 'sb.hint': 'Touche des tuiles qui font {n}', 'sb.hintRoll': 'Lance les dés',

    'mk.round': 'Manche {n} sur {of}', 'mk.passed': 'Mains passées · reste {n} cartes', 'mk.scored': 'Manche comptée · {name} +{n}', 'mk.win': '🏆 {name} gagne avec {n} !',
    'mk.hint': 'Garde une carte, le reste passe à ton voisin', 'mk.picked': 'Choisi ! On attend les autres…', 'mk.scoring': 'Décompte…', 'mk.stall': 'Ton étal',
    'mk.rules': '🍎 2 · 🧺 +1 par 🍎 · 🍇🍇🍇 9 · 🍉 le plus +8 · 🍌 1 par sorte de fruit · 🐛 −3 · 🐦 mange 2 🐛 (+1 chacun)',
    'mk.apple': 'Pomme', 'mk.basket': 'Panier', 'mk.grape': 'Raisin', 'mk.melon': 'Pastèque', 'mk.banana': 'Banane', 'mk.worm': 'Ver', 'mk.bird': 'Oiseau',

    'e8.first': '{name} commence', 'e8.eight': '{name} joue un huit et change la couleur !', 'e8.last': '⚠ {name} : dernière carte !', 'e8.played': '{name} joue',
    'e8.drew': '{name} pioche', 'e8.pass': '{name} passe', 'e8.win': '🏆 {name} n’a plus de cartes !', 'e8.canPlay': 'Tu as une carte jouable',
    'e8.suit': 'Couleur', 'e8.draw': 'Piocher', 'e8.pass_': 'Passer', 'e8.pickSuit': 'Choisis la nouvelle couleur', 'e8.hint': 'Même couleur ou même valeur. Les huit sont des jokers.',

    'ht.deal': 'Donne {n} · {name} entame', 'ht.played': '{name} joue', 'ht.takes': '{name} remporte le pli', 'ht.takesPts': '{name} prend {n} point(s)',
    'ht.moon': '🌙 {name} a fait le grand chelem !', 'ht.win': '🏆 {name} gagne avec {n}', 'ht.cant': 'Tu dois fournir la couleur',
    'ht.hand': 'Donne {n}', 'ht.to': 'fin à {n}', 'ht.hint': 'Fournis la couleur si tu peux. Évite les ♥ et la ♠D.', 'ht.thisHand': 'Cette donne',

    'gf.hole': 'Trou {n} · par {par}', 'gf.ace': '⛳ TROU EN UN pour {name} !', 'gf.in': '{name} rentre en {n}', 'gf.max': '{name} ramasse après {n}',
    'gf.putt': '{name} · coup {n}', 'gf.turn': '{name} · coup {n}', 'gf.win': '🏆 {name} gagne en {n} coups', 'gf.solo': 'Terminé en {n} coups',
    'gf.holeN': 'Trou', 'gf.par': 'Par', 'gf.inFlash': 'DEDANS !', 'gf.strokes': 'coups', 'gf.shotN': 'coup {n}',
    'gf.drag': 'Tire en arrière depuis ta balle comme un lance-pierre et relâche', 'gf.done': 'Dans le trou ! On attend les autres',
    'gf.moHint': 'Touche la carte pour viser, puis maintiens le bouton et balance le téléphone comme un putter', 'gf.moHold': 'Maintiens et frappe',

    'ar.first': '{name} tire en premier', 'ar.ten': '🎯 DIX ! {name}', 'ar.hit': '{name} marque {n}', 'ar.miss': '{name} rate la cible',
    'ar.turn': '{name} · flèche {n}/{of}', 'ar.win': '🏆 {name} gagne avec {n}', 'ar.solo': '{n} points',
    'ar.drag': 'Glisse pour viser (le viseur bouge), lève le doigt pour tirer', 'ar.moHint': 'Maintiens le bouton, vise en inclinant le téléphone et relâche pour tirer', 'ar.moHold': 'Maintiens pour bander',

    'bc.end': 'Mène {n} · {name} lance le cochonnet', 'bc.point': '{name} prend le point !', 'bc.short': '{name} lance',
    'bc.turn': '{name} · {n} boule(s) restante(s)', 'bc.scored': '{side} : +{n}', 'bc.win': '🏆 Les {side} gagnent avec {n} !',
    'bc.red': 'Rouges', 'bc.blue': 'Bleus', 'bc.drag': 'Tire vers le bas pour la force, sur le côté pour viser, et relâche', 'bc.moHint': 'Maintiens le bouton et balance le bras vers l’avant par en dessous, puis relâche',

    'rp.round': 'Manche {n} sur {of} · choisis !', 'rp.best': '{name} bat {n} joueur(s) avec {h} !', 'rp.none': 'Personne ne gagne cette manche', 'rp.win': '🏆 {name} gagne avec {n}',
    'rp.rock': 'Pierre', 'rp.paper': 'Feuille', 'rp.scissors': 'Ciseaux', 'rp.hint': 'Choisis ta main avant la fin du temps', 'rp.locked': 'Validé !',
    'rp.moPick': 'Choisis ta main', 'rp.moShake': 'Secoue le téléphone trois fois : pierre… feuille… ciseaux !',
  },
  pt: {
    'game.tower': 'A Torre', 'desc.tower': 'A torre de blocos de madeira de sempre. Tira um bloco de baixo sem tremer — com controlos de movimento tens mesmo de ficar quieto. Quem a deitar abaixo perde.',
    'game.backgammon': 'Gamão', 'desc.backgammon': '5000 anos de dados e estratégia. Leva as tuas 15 peças para casa, manda as peças sozinhas do rival para a barra e tira-as primeiro.',
    'game.go': 'Go 9×9', 'desc.go': 'O antigo jogo de cercar território, num tabuleiro rápido de 9×9. Captura pedras tirando-lhes a última liberdade; ganha quem tiver mais área.',
    'game.nim': 'Nim', 'desc.nim': 'Um duelo de pura lógica: tira os paus que quiseres de uma fila. Quem tirar o último perde. À melhor de 3 partidas.',
    'game.farkle': 'Farkle', 'desc.farkle': 'Arrisca com seis dados: põe de lado uns, cincos e trios, e lança o resto ou guarda. Um lançamento sem nada perde tudo. Ganha quem chegar a 5000.',
    'game.shutbox': 'Fecha a Caixa', 'desc.shutbox': 'Clássico de taberna: lança dois dados e baixa peças que somem o lançamento. Quando não conseguires, as peças abertas são os teus pontos. Ganha o mais baixo após 3 rondas.',
    'game.market': 'Mercado', 'desc.market': 'Cartas de escolher e passar: fica com uma fruta e passa o resto. Junta cachos de uvas, ganha a corrida das melancias e não deixes os bichos encher a banca.',
    'game.eights': 'Oito Maluco', 'desc.eights': 'Joga o mesmo naipe ou o mesmo número; os oitos são curingas e mudam o naipe. Ganha quem ficar sem cartas.',
    'game.seven': 'Sete e Meio', 'desc.seven': 'O clássico do baralho espanhol: chega o mais perto de 7½ sem passar. As figuras valem ½. Vence a banca!',
    'game.hearts': 'Copas', 'desc.hearts': 'O jogo de vazas a quatro: evita as copas (1 ponto) e a dama de espadas (13) — ou leva tudo para disparar à lua.',
    'game.golf': 'Minigolfe', 'desc.golf': '6 buracos com paredes e obstáculos. Aponta no telemóvel e balança-o como um putter. Ganha quem der menos tacadas.',
    'game.archery': 'Tiro com Arco', 'desc.archery': 'Levanta o telemóvel como um arco, aponta contra o vento e solta. 6 flechas, o 10 é o centro amarelo.',
    'game.bocce': 'Petanca', 'desc.bocce': 'Lança as tuas bolas por baixo o mais perto possível do bolim e afasta as do rival. Vermelhos contra azuis, a 9 pontos.',
    'game.rps': 'Pedra, Papel, Tesoura', 'desc.rps': 'Todos ao mesmo tempo! Escolhe em segredo — ou agita o punho três vezes com o telemóvel — e ganha um ponto por cada mão que venceres.',

    'tw.first': '{name} começa', 'tw.pulled': '{name} tira um bloco · vão {n}', 'tw.clean': '✨ {name}: tirado na perfeição! · vão {n}',
    'tw.fell': '💥 {name} deitou a torre abaixo!', 'tw.soloEnd': 'A torre caiu após {n} blocos', 'tw.crash': 'CRASH!', 'tw.levels': 'Andares',
    'tw.pick': 'Escolhe um bloco (os vermelhos são arriscados)', 'tw.holdStill': 'Mantém o telemóvel quieto…', 'tw.holdPull': 'Mantém para tirar',
    'tw.moHint': 'Mantém o botão e deixa o telemóvel totalmente quieto até sair', 'tw.touchHint': 'Mantém o botão enquanto a agulha estiver no verde e solta para tirar',
    'tw.holdLonger': 'Mantém mais tempo',

    'bg.first': '{name} começa', 'bg.rolled': '{name} tira {a} e {b}', 'bg.blocked': '{name} tira {a} e {b} — sem jogadas',
    'bg.hit': '{name} come uma peça!', 'bg.off': '{name} tira uma peça · {n}/15', 'bg.moved': '{name} joga',
    'bg.win': '🏆 Ganham as {side}!', 'bg.gammon': '🏆 Ganham as {side} com gammon!',
    'bg.roll': 'Lançar', 'bg.bar': 'Barra', 'bg.bearOff': 'Tirar', 'bg.hintRoll': 'Lança os dados', 'bg.hintFrom': 'Escolhe uma peça para mover', 'bg.hintTo': 'Escolhe para onde',

    'go.first': '{name} começa', 'go.caught': '{name} captura {n}!', 'go.placed': '{name} joga', 'go.pass': '{name} passa',
    'go.end': 'Fim · ⚫ {b} – {w} ⚪', 'go.moves': 'Jogada {n}', 'go.pass_': 'Passar', 'go.hint': 'Toca num ponto para pôr uma pedra. Dois passes seguidos acabam o jogo.',

    'nim.start': 'Partida {n} · começa {name}', 'nim.took': '{name} tira {n} da fila {r}', 'nim.lost': '{name} tirou o último pau · ponto para {w}',
    'nim.champ': '🏆 {name} ganha o duelo!', 'nim.soloLost': 'Tiraste o último pau!', 'nim.game': 'Partida {n}', 'nim.to': 'a {n}',
    'nim.take': 'Tirar {n}', 'nim.hint': 'Toca em paus de uma só fila para os tirar. Não fiques com o último!',

    'fk.first': '{name} começa', 'fk.rolled': '{name} · pote {n}', 'fk.farkle': '💥 FARKLE! {name} perde {n}', 'fk.bank': '💰 {name} guarda {n} · {total}',
    'fk.win': '🏆 {name} ganha com {n}!', 'fk.solo': '{n} pontos em 15 turnos', 'fk.pick': 'Esses dados não pontuam',
    'fk.hint': 'Toca nos dados que pontuam para os pôr de lado e depois lança ou guarda', 'fk.hintStart': 'Lança os seis dados', 'fk.roll6': 'Lançar 6 dados', 'fk.rollN': 'Lançar {n}', 'fk.bank_': 'Guardar {n}',

    'sb.first': '{name} começa', 'sb.rolled': '{name} tira {n}', 'sb.shut': '{name} baixa {t}', 'sb.closed': '📦 {name} fechou a caixa!',
    'sb.stuck': '{name} não consegue somar {roll} · {n} pontos', 'sb.turn': 'Ronda {r} · {name}', 'sb.win': '🏆 {name} ganha com {n}', 'sb.solo': 'Melhor: {n} pontos',
    'sb.bad': 'Essas peças não somam', 'sb.shutAll': 'CAIXA FECHADA!', 'sb.hint': 'Toca em peças que somem {n}', 'sb.hintRoll': 'Lança os dados',

    'mk.round': 'Ronda {n} de {of}', 'mk.passed': 'Mãos passadas · restam {n} cartas', 'mk.scored': 'Ronda contada · {name} +{n}', 'mk.win': '🏆 {name} ganha com {n}!',
    'mk.hint': 'Fica com uma carta; o resto passa ao teu vizinho', 'mk.picked': 'Escolhida! À espera dos outros…', 'mk.scoring': 'A contar…', 'mk.stall': 'A tua banca',
    'mk.rules': '🍎 2 · 🧺 +1 por 🍎 · 🍇🍇🍇 9 · 🍉 quem tiver mais +8 · 🍌 1 por tipo de fruta · 🐛 −3 · 🐦 come 2 🐛 (+1 cada)',
    'mk.apple': 'Maçã', 'mk.basket': 'Cesto', 'mk.grape': 'Uvas', 'mk.melon': 'Melancia', 'mk.banana': 'Banana', 'mk.worm': 'Bicho', 'mk.bird': 'Pássaro',

    'e8.first': '{name} começa', 'e8.eight': '{name} joga um oito e muda o naipe!', 'e8.last': '⚠ {name}: última carta!', 'e8.played': '{name} joga',
    'e8.drew': '{name} compra', 'e8.pass': '{name} passa', 'e8.win': '🏆 {name} ficou sem cartas!', 'e8.canPlay': 'Tens uma carta que podes jogar',
    'e8.suit': 'Naipe', 'e8.draw': 'Comprar', 'e8.pass_': 'Passar', 'e8.pickSuit': 'Escolhe o novo naipe', 'e8.hint': 'Mesmo naipe ou mesmo número. Os oitos são curingas.',

    'ht.deal': 'Mão {n} · {name} abre', 'ht.played': '{name} joga', 'ht.takes': '{name} leva a vaza', 'ht.takesPts': '{name} leva {n} ponto(s)',
    'ht.moon': '🌙 {name} disparou à lua!', 'ht.win': '🏆 {name} ganha com {n}', 'ht.cant': 'Tens de seguir o naipe',
    'ht.hand': 'Mão {n}', 'ht.to': 'acaba aos {n}', 'ht.hint': 'Segue o naipe se puderes. Evita as ♥ e a ♠Q.', 'ht.thisHand': 'Esta mão',

    'gf.hole': 'Buraco {n} · par {par}', 'gf.ace': '⛳ HOLE IN ONE de {name}!', 'gf.in': '{name} mete em {n}', 'gf.max': '{name} desiste após {n}',
    'gf.putt': '{name} · tacada {n}', 'gf.turn': '{name} · tacada {n}', 'gf.win': '🏆 {name} ganha com {n} tacadas', 'gf.solo': 'Acabaste em {n} tacadas',
    'gf.holeN': 'Buraco', 'gf.par': 'Par', 'gf.inFlash': 'DENTRO!', 'gf.strokes': 'tacadas', 'gf.shotN': 'tacada {n}',
    'gf.drag': 'Puxa para trás a partir da bola como uma fisga e solta', 'gf.done': 'No buraco! À espera dos outros',
    'gf.moHint': 'Toca no mapa para apontar; depois mantém o botão e balança o telemóvel como um putter', 'gf.moHold': 'Mantém e bate',

    'ar.first': '{name} atira primeiro', 'ar.ten': '🎯 DEZ! {name}', 'ar.hit': '{name} faz {n}', 'ar.miss': '{name} falha o alvo',
    'ar.turn': '{name} · flecha {n}/{of}', 'ar.win': '🏆 {name} ganha com {n}', 'ar.solo': '{n} pontos',
    'ar.drag': 'Arrasta para apontar (a mira mexe) e levanta o dedo para disparar', 'ar.moHint': 'Mantém o botão, aponta inclinando o telemóvel e solta para disparar', 'ar.moHold': 'Mantém para esticar',

    'bc.end': 'Jogada {n} · {name} lança o bolim', 'bc.point': '{name} fica com o ponto!', 'bc.short': '{name} lança',
    'bc.turn': '{name} · faltam {n} bola(s)', 'bc.scored': '{side}: +{n}', 'bc.win': '🏆 Ganham os {side} com {n}!',
    'bc.red': 'Vermelhos', 'bc.blue': 'Azuis', 'bc.drag': 'Arrasta para baixo para a força, para o lado para apontar, e solta', 'bc.moHint': 'Mantém o botão e balança o braço para a frente por baixo; depois solta',

    'rp.round': 'Ronda {n} de {of} · escolhe!', 'rp.best': '{name} vence {n} com {h}!', 'rp.none': 'Ninguém ganha esta ronda', 'rp.win': '🏆 {name} ganha com {n}',
    'rp.rock': 'Pedra', 'rp.paper': 'Papel', 'rp.scissors': 'Tesoura', 'rp.hint': 'Escolhe a tua mão antes que o tempo acabe', 'rp.locked': 'Escolhido!',
    'rp.moPick': 'Escolhe a tua mão', 'rp.moShake': 'Agora agita o telemóvel três vezes: pedra… papel… tesoura!',
  },
  it: {
    'game.tower': 'La Torre', 'desc.tower': 'La classica torre di blocchi di legno. Sfila un blocco da sotto senza tremare: con i controlli di movimento devi stare davvero fermo. Chi la fa cadere perde.',
    'game.backgammon': 'Backgammon', 'desc.backgammon': '5000 anni di dadi e strategia. Porta a casa le tue 15 pedine, manda sulla barra quelle isolate dell’avversario ed escile per primo.',
    'game.go': 'Go 9×9', 'desc.go': 'L’antico gioco del territorio, su un rapido goban 9×9. Cattura le pietre togliendo loro l’ultima libertà; vince chi ha più area.',
    'game.nim': 'Nim', 'desc.nim': 'Un duello di pura logica: togli quanti bastoncini vuoi da una fila. Chi prende l’ultimo perde. Al meglio di 3 partite.',
    'game.farkle': 'Farkle', 'desc.farkle': 'Sfida la fortuna con sei dadi: metti da parte 1, 5 e tris, poi rilancia il resto o incassa. Un tiro senza niente e perdi tutto. Vince chi arriva a 5000.',
    'game.shutbox': 'Chiudi la Scatola', 'desc.shutbox': 'Classico da pub: lancia due dadi e abbassa tessere che sommino il tiro. Quando non puoi più, le tessere aperte sono i tuoi punti. Vince il più basso dopo 3 round.',
    'game.market': 'Mercato', 'desc.market': 'Un gioco di carte scegli-e-passa: tieni un frutto e passa il resto. Fai grappoli d’uva, vinci la gara dei cocomeri e tieni lontani i vermi.',
    'game.eights': 'Otto Matto', 'desc.eights': 'Gioca lo stesso seme o lo stesso numero; gli otto sono jolly e cambiano il seme. Vince chi resta senza carte.',
    'game.seven': 'Sette e Mezzo', 'desc.seven': 'Il classico delle carte spagnole: avvicinati a 7½ senza sballare. Le figure valgono ½. Batti il banco!',
    'game.hearts': 'Cuori', 'desc.hearts': 'Il gioco di prese a quattro: evita i cuori (1 punto) e la donna di picche (13) — oppure prendili tutti per fare cappotto.',
    'game.golf': 'Minigolf', 'desc.golf': '6 buche con sponde e ostacoli. Mira sul telefono e muovilo come un putter. Vince chi fa meno colpi.',
    'game.archery': 'Tiro con l’Arco', 'desc.archery': 'Alza il telefono come un arco, mira contro il vento e scocca. 6 frecce, il 10 è il centro giallo.',
    'game.bocce': 'Bocce', 'desc.bocce': 'Lancia le tue bocce dal basso il più vicino possibile al boccino e bocciale quelle avversarie. Rossi contro blu, a 9 punti.',
    'game.rps': 'Sasso, Carta, Forbici', 'desc.rps': 'Tutti insieme! Scegli in segreto — o agita il pugno tre volte col telefono — e fai un punto per ogni mano battuta.',

    'tw.first': 'Inizia {name}', 'tw.pulled': '{name} sfila un blocco · siamo a {n}', 'tw.clean': '✨ {name}: sfilato pulito! · siamo a {n}',
    'tw.fell': '💥 {name} ha fatto crollare la torre!', 'tw.soloEnd': 'La torre è crollata dopo {n} blocchi', 'tw.crash': 'CRASH!', 'tw.levels': 'Piani',
    'tw.pick': 'Scegli un blocco (quelli rossi sono rischiosi)', 'tw.holdStill': 'Tieni fermo il telefono…', 'tw.holdPull': 'Tieni premuto per sfilare',
    'tw.moHint': 'Tieni premuto il pulsante e il telefono perfettamente fermo finché non esce', 'tw.touchHint': 'Tieni premuto mentre l’ago è nel verde e rilascia per sfilare',
    'tw.holdLonger': 'Tieni premuto più a lungo',

    'bg.first': 'Inizia {name}', 'bg.rolled': '{name} fa {a} e {b}', 'bg.blocked': '{name} fa {a} e {b}: nessuna mossa',
    'bg.hit': '{name} colpisce una pedina!', 'bg.off': '{name} esce una pedina · {n}/15', 'bg.moved': '{name} muove',
    'bg.win': '🏆 Vincono i {side}!', 'bg.gammon': '🏆 Vincono i {side} con gammon!',
    'bg.roll': 'Lancia', 'bg.bar': 'Barra', 'bg.bearOff': 'Esci', 'bg.hintRoll': 'Lancia i dadi', 'bg.hintFrom': 'Scegli una pedina da muovere', 'bg.hintTo': 'Scegli dove spostarla',

    'go.first': 'Inizia {name}', 'go.caught': '{name} cattura {n}!', 'go.placed': 'Gioca {name}', 'go.pass': '{name} passa',
    'go.end': 'Fine · ⚫ {b} – {w} ⚪', 'go.moves': 'Mossa {n}', 'go.pass_': 'Passa', 'go.hint': 'Tocca un incrocio per posare una pietra. Due passaggi di fila chiudono la partita.',

    'nim.start': 'Partita {n} · inizia {name}', 'nim.took': '{name} toglie {n} dalla fila {r}', 'nim.lost': '{name} ha preso l’ultimo · punto a {w}',
    'nim.champ': '🏆 {name} vince il duello!', 'nim.soloLost': 'Hai preso l’ultimo bastoncino!', 'nim.game': 'Partita {n}', 'nim.to': 'a {n}',
    'nim.take': 'Togli {n}', 'nim.hint': 'Tocca bastoncini della stessa fila per toglierli. Non prendere l’ultimo!',

    'fk.first': 'Inizia {name}', 'fk.rolled': '{name} · piatto {n}', 'fk.farkle': '💥 FARKLE! {name} perde {n}', 'fk.bank': '💰 {name} incassa {n} · {total}',
    'fk.win': '🏆 {name} vince con {n}!', 'fk.solo': '{n} punti in 15 turni', 'fk.pick': 'Quei dadi non fanno punti',
    'fk.hint': 'Tocca i dadi che fanno punti per tenerli, poi rilancia o incassa', 'fk.hintStart': 'Lancia i sei dadi', 'fk.roll6': 'Lancia 6 dadi', 'fk.rollN': 'Lancia {n}', 'fk.bank_': 'Incassa {n}',

    'sb.first': 'Inizia {name}', 'sb.rolled': '{name} fa {n}', 'sb.shut': '{name} abbassa {t}', 'sb.closed': '📦 {name} ha chiuso la scatola!',
    'sb.stuck': '{name} non può fare {roll} · {n} punti', 'sb.turn': 'Round {r} · {name}', 'sb.win': '🏆 Vince {name} con {n}', 'sb.solo': 'Migliore: {n} punti',
    'sb.bad': 'Quelle tessere non tornano', 'sb.shutAll': 'SCATOLA CHIUSA!', 'sb.hint': 'Tocca tessere che sommino {n}', 'sb.hintRoll': 'Lancia i dadi',

    'mk.round': 'Round {n} di {of}', 'mk.passed': 'Mani passate · restano {n} carte', 'mk.scored': 'Round contato · {name} +{n}', 'mk.win': '🏆 {name} vince con {n}!',
    'mk.hint': 'Tieni una carta, il resto passa al vicino', 'mk.picked': 'Scelta! Si aspettano gli altri…', 'mk.scoring': 'Conteggio…', 'mk.stall': 'Il tuo banco',
    'mk.rules': '🍎 2 · 🧺 +1 per 🍎 · 🍇🍇🍇 9 · 🍉 chi ne ha di più +8 · 🍌 1 per tipo di frutto · 🐛 −3 · 🐦 mangia 2 🐛 (+1 ciascuno)',
    'mk.apple': 'Mela', 'mk.basket': 'Cesto', 'mk.grape': 'Uva', 'mk.melon': 'Cocomero', 'mk.banana': 'Banana', 'mk.worm': 'Verme', 'mk.bird': 'Uccellino',

    'e8.first': 'Inizia {name}', 'e8.eight': '{name} gioca un otto e cambia seme!', 'e8.last': '⚠ {name}: ultima carta!', 'e8.played': 'Gioca {name}',
    'e8.drew': '{name} pesca', 'e8.pass': '{name} passa', 'e8.win': '🏆 {name} ha finito le carte!', 'e8.canPlay': 'Hai una carta che puoi giocare',
    'e8.suit': 'Seme', 'e8.draw': 'Pesca', 'e8.pass_': 'Passa', 'e8.pickSuit': 'Scegli il nuovo seme', 'e8.hint': 'Stesso seme o stesso numero. Gli otto sono jolly.',

    'ht.deal': 'Mano {n} · apre {name}', 'ht.played': 'Gioca {name}', 'ht.takes': '{name} prende la presa', 'ht.takesPts': '{name} prende {n} punto/i',
    'ht.moon': '🌙 {name} ha fatto cappotto!', 'ht.win': '🏆 Vince {name} con {n}', 'ht.cant': 'Devi rispondere al seme',
    'ht.hand': 'Mano {n}', 'ht.to': 'si chiude a {n}', 'ht.hint': 'Rispondi al seme se puoi. Evita i ♥ e la ♠Q.', 'ht.thisHand': 'Questa mano',

    'gf.hole': 'Buca {n} · par {par}', 'gf.ace': '⛳ BUCA IN UNO di {name}!', 'gf.in': '{name} imbuca in {n}', 'gf.max': '{name} raccoglie dopo {n}',
    'gf.putt': '{name} · colpo {n}', 'gf.turn': '{name} · colpo {n}', 'gf.win': '🏆 Vince {name} con {n} colpi', 'gf.solo': 'Finito in {n} colpi',
    'gf.holeN': 'Buca', 'gf.par': 'Par', 'gf.inFlash': 'DENTRO!', 'gf.strokes': 'colpi', 'gf.shotN': 'colpo {n}',
    'gf.drag': 'Trascina indietro dalla pallina come una fionda e rilascia', 'gf.done': 'In buca! Si aspettano gli altri',
    'gf.moHint': 'Tocca la mappa per mirare, poi tieni premuto e muovi il telefono come un putter', 'gf.moHold': 'Tieni e colpisci',

    'ar.first': 'Tira per primo {name}', 'ar.ten': '🎯 DIECI! {name}', 'ar.hit': '{name} fa {n}', 'ar.miss': '{name} manca il bersaglio',
    'ar.turn': '{name} · freccia {n}/{of}', 'ar.win': '🏆 Vince {name} con {n}', 'ar.solo': '{n} punti',
    'ar.drag': 'Trascina per mirare (il mirino oscilla), solleva il dito per scoccare', 'ar.moHint': 'Tieni premuto, mira inclinando il telefono e rilascia per scoccare', 'ar.moHold': 'Tieni per tendere',

    'bc.end': 'Giocata {n} · {name} lancia il boccino', 'bc.point': '{name} prende il punto!', 'bc.short': 'Lancia {name}',
    'bc.turn': '{name} · {n} boccia/e rimaste', 'bc.scored': '{side}: +{n}', 'bc.win': '🏆 Vincono i {side} con {n}!',
    'bc.red': 'Rossi', 'bc.blue': 'Blu', 'bc.drag': 'Trascina in giù per la forza, di lato per mirare, e rilascia', 'bc.moHint': 'Tieni premuto e fai oscillare il braccio in avanti dal basso, poi rilascia',

    'rp.round': 'Round {n} di {of} · scegli!', 'rp.best': '{name} batte {n} con {h}!', 'rp.none': 'Nessuno vince questo round', 'rp.win': '🏆 Vince {name} con {n}',
    'rp.rock': 'Sasso', 'rp.paper': 'Carta', 'rp.scissors': 'Forbici', 'rp.hint': 'Scegli la tua mano prima che scada il tempo', 'rp.locked': 'Fatto!',
    'rp.moPick': 'Scegli la tua mano', 'rp.moShake': 'Ora agita il telefono tre volte: sasso… carta… forbici!',
  },
};
