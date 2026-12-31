// Game names as they are usually called in each country (the language's flag in LANGS), applied after
// every other translation. Brand names (for example "Quién es quién", "Mastermind", "Pictionary",
// "Connect 4", "Yahtzee" or "Hungry Hippos") are trademarks, so the closest everyday name is used instead.
const g = o => Object.fromEntries(Object.entries(o).map(([k, v]) => ['game.' + k, v]));
export default {
  es: g({ faces: '¿Quién es?', basta: 'Stop (Tutti Frutti)', sticks: 'Mikado', farkle: 'Diez mil', hockey: 'Air hockey' }),
  en: g({ battleship: 'Battleships', checkers: 'Draughts', tictactoe: 'Noughts and Crosses', golf: 'Crazy Golf', memory: 'Pairs',
    mines: 'Minesweeper', chinos: 'Spoof', bocce: 'Boules', basta: 'Categories', parcheesi: 'Ludo', goose: 'Game of the Goose', faces: 'Who Is It?' }),
  fr: g({ farkle: '10 000', parcheesi: 'Petits chevaux', faces: 'C’est qui ?' }),
  pt: g({ morris: 'Jogo do Moinho', mines: 'Campo minado', basta: 'Stop!', memory: 'Jogo da memória', goose: 'Jogo da Glória',
    parcheesi: 'Ludo', peg: 'Solitário', farkle: 'Dez mil', sticks: 'Mikado', faces: 'Quem é?' }),
  it: g({ parcheesi: 'Ludo', morris: 'Mulino', farkle: 'Diecimila', faces: 'Chi è?' }),
  de: g({ eights: 'Mau-Mau', farkle: 'Zehntausend', parcheesi: 'Ludo', mines: 'Minesweeper', faces: 'Wer ist das?' }),
  nl: g({ basta: 'Stad, land, rivier', parcheesi: 'Ludo', farkle: 'Tienduizend', faces: 'Wie is dat?' }),
  pl: g({ eights: 'Makao', blackjack: 'Oczko', farkle: 'Dziesięć tysięcy', faces: 'Kto to?' }),
  ro: g({ eights: 'Macao', basta: 'Țări, orașe, ape', farkle: 'Zece mii', faces: 'Cine e?' }),
  ca: g({ faces: 'Qui és?', basta: 'Stop', sticks: 'Mikado', farkle: 'Deu mil' }),
  gl: g({ faces: 'Quen é?', basta: 'Stop', sticks: 'Mikado', farkle: 'Dez mil' }),
  eu: g({ sticks: 'Mikado', faces: 'Nor da?' }),
};
