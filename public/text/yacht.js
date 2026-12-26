const cats = {
  en: ['Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Three of a kind', 'Four of a kind', 'Full house', 'Small straight', 'Large straight', 'Yacht', 'Chance'],
  es: ['Unos', 'Doses', 'Treses', 'Cuatros', 'Cincos', 'Seises', 'Trío', 'Póker', 'Full', 'Escalera corta', 'Escalera larga', 'Yacht', 'Libre'],
  fr: ['As', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Brelan', 'Carré', 'Full', 'Petite suite', 'Grande suite', 'Yacht', 'Chance'],
  pt: ['Uns', 'Dois', 'Três', 'Quatros', 'Cincos', 'Seis', 'Trio', 'Quadra', 'Full house', 'Sequência curta', 'Sequência longa', 'Yacht', 'Livre'],
  it: ['Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Tris', 'Poker', 'Full', 'Scala corta', 'Scala lunga', 'Yacht', 'Chance'],
};
const keys = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'three', 'four', 'full', 'small', 'large', 'yacht', 'chance'];
const withCats = (lang, d) => ({ ...d, ...Object.fromEntries(keys.map((k, i) => ['y.c.' + k, cats[lang][i]])) });
export default {
  en: withCats('en', { 'game.yacht': 'Yacht', 'desc.yacht': 'The classic five-dice game. Roll up to three times, hold the dice you like and fill your scorecard: full house, straights and the mighty Yacht.',
    'y.first': '{name} rolls first', 'y.rolled': '{name}: roll {n} of 3', 'y.scored': '{name} scores {n} in {c}', 'y.yacht': '⛵ YACHT! {name} scores 50', 'y.win': '🏆 {name} wins with {n} points',
    'y.bonus': 'Bonus', 'y.pts': 'pts', 'y.held': 'HELD', 'y.rollsLeft': '{n} left', 'y.hint': 'Tap dice to hold them, or pick a box below' }),
  es: withCats('es', { 'game.yacht': 'Yacht (dados)', 'desc.yacht': 'El clásico de cinco dados. Tira hasta tres veces, guarda los que te gusten y rellena tu hoja: full, escaleras y el gran Yacht.',
    'y.first': 'Empieza {name}', 'y.rolled': '{name}: tirada {n} de 3', 'y.scored': '{name} apunta {n} en {c}', 'y.yacht': '⛵ ¡YACHT! {name} se lleva 50', 'y.win': '🏆 Gana {name} con {n} puntos',
    'y.bonus': 'Bonus', 'y.pts': 'pts', 'y.held': 'GUARDADO', 'y.rollsLeft': 'quedan {n}', 'y.hint': 'Toca los dados para guardarlos o elige una casilla' }),
  fr: withCats('fr', { 'game.yacht': 'Yacht (dés)', 'desc.yacht': 'Le classique à cinq dés. Lance jusqu’à trois fois, garde les dés qui te plaisent et remplis ta feuille : full, suites et le grand Yacht.',
    'y.first': '{name} commence', 'y.rolled': '{name} : lancer {n} sur 3', 'y.scored': '{name} marque {n} en {c}', 'y.yacht': '⛵ YACHT ! {name} marque 50', 'y.win': '🏆 {name} gagne avec {n} points',
    'y.bonus': 'Bonus', 'y.pts': 'pts', 'y.held': 'GARDÉ', 'y.rollsLeft': 'reste {n}', 'y.hint': 'Touche les dés pour les garder ou choisis une case' }),
  pt: withCats('pt', { 'game.yacht': 'Yacht (dados)', 'desc.yacht': 'O clássico de cinco dados. Lança até três vezes, guarda os que quiseres e preenche a tua folha: full house, sequências e o grande Yacht.',
    'y.first': 'Começa {name}', 'y.rolled': '{name}: lançamento {n} de 3', 'y.scored': '{name} marca {n} em {c}', 'y.yacht': '⛵ YACHT! {name} marca 50', 'y.win': '🏆 Ganha {name} com {n} pontos',
    'y.bonus': 'Bónus', 'y.pts': 'pts', 'y.held': 'GUARDADO', 'y.rollsLeft': 'faltam {n}', 'y.hint': 'Toca nos dados para os guardar ou escolhe uma casa' }),
  it: withCats('it', { 'game.yacht': 'Yacht (dadi)', 'desc.yacht': 'Il classico dei cinque dadi. Tira fino a tre volte, tieni i dadi che vuoi e riempi la scheda: full, scale e il grande Yacht.',
    'y.first': 'Inizia {name}', 'y.rolled': '{name}: tiro {n} di 3', 'y.scored': '{name} segna {n} in {c}', 'y.yacht': '⛵ YACHT! {name} fa 50', 'y.win': '🏆 Vince {name} con {n} punti',
    'y.bonus': 'Bonus', 'y.pts': 'pt', 'y.held': 'TENUTO', 'y.rollsLeft': 'ne restano {n}', 'y.hint': 'Tocca i dadi per tenerli o scegli una casella' }),
};
