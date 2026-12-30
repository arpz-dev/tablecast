// Letter Wheel: one wheel of letters for the whole table. On your turn you get a clue for the next letter: answers
// either start with it or contain it. Right: a point and you carry on. Wrong: the letter is lost and the turn passes.
// "Pass" keeps the letter for later (three passes and it is lost). Most points when the wheel is done wins.
import { msg } from './common.js';
import { Timed } from './party.js';
import { norm } from './words.js';

// [letter, starts (s) or contains (c), clue, answers separated by |]
export const CLUES = {
  es: [
    ['A', 's', 'Insecto que fabrica miel', 'abeja'], ['B', 's', 'Embarcación para navegar', 'barco|barca'], ['C', 's', 'Edificio con torres y murallas donde vivían los reyes', 'castillo'],
    ['D', 's', 'Mamífero marino muy listo que salta entre las olas', 'delfin'], ['E', 's', 'El animal terrestre más grande, con trompa', 'elefante'], ['F', 's', 'Fruta roja pequeña con las semillas por fuera', 'fresa'],
    ['G', 's', 'Animal doméstico que maúlla', 'gato'], ['H', 's', 'Postre frío que se toma en verano, a menudo en cucurucho', 'helado'], ['I', 's', 'Porción de tierra rodeada de agua', 'isla'],
    ['J', 's', 'Animal africano con el cuello más largo', 'jirafa'], ['L', 's', 'Satélite natural de la Tierra', 'luna'], ['M', 's', 'Animal que trepa a los árboles y come plátanos', 'mono'],
    ['N', 's', 'Agua helada que cae del cielo en copos', 'nieve'], ['Ñ', 'c', 'Elevación del terreno muy alta', 'montaña'], ['O', 's', 'Mamífero grande y peludo que hiberna en invierno', 'oso'],
    ['P', 's', 'Ave que no vuela y vive en el hielo de la Antártida', 'pinguino'], ['Q', 's', 'Alimento que se hace con leche cuajada', 'queso'], ['R', 's', 'Aparato que sirve para saber la hora', 'reloj'],
    ['S', 's', 'Estrella que ilumina la Tierra durante el día', 'sol'], ['T', 's', 'Reptil con caparazón que camina muy despacio', 'tortuga'], ['U', 's', 'Fruta pequeña que crece en racimos y con la que se hace vino', 'uva|uvas'],
    ['V', 's', 'Montaña que puede expulsar lava', 'volcan'], ['X', 'c', 'Coche con conductor al que pagas por llevarte', 'taxi'], ['Y', 'c', 'Lugar con arena junto al mar', 'playa'],
    ['Z', 's', 'Hortaliza naranja y alargada', 'zanahoria'],
  ],
  en: [
    ['A', 's', 'Red or green fruit that keeps the doctor away', 'apple'], ['B', 's', 'Insect that makes honey', 'bee'], ['C', 's', 'Big building with towers where kings and queens lived', 'castle'],
    ['D', 's', 'Clever sea mammal that jumps out of the waves', 'dolphin'], ['E', 's', 'The biggest land animal, with a trunk', 'elephant'], ['F', 's', 'Small green animal that croaks and jumps', 'frog'],
    ['G', 's', 'African animal with the longest neck', 'giraffe'], ['H', 's', 'Animal you can ride that neighs', 'horse'], ['I', 's', 'Piece of land surrounded by water', 'island'],
    ['J', 's', 'Sweet spread made from fruit and sugar', 'jam'], ['K', 's', 'Toy that flies in the wind on a long string', 'kite'], ['L', 's', 'Yellow, sour fruit', 'lemon'],
    ['M', 's', 'Earth’s natural satellite', 'moon'], ['N', 's', 'The part of your face you smell with', 'nose'], ['O', 's', 'Sea animal with eight arms', 'octopus'],
    ['P', 's', 'Bird that cannot fly and lives on the Antarctic ice', 'penguin'], ['Q', 's', 'The wife of a king', 'queen'], ['R', 's', 'Arc of colours in the sky after the rain', 'rainbow'],
    ['S', 's', 'Star that lights up the Earth during the day', 'sun'], ['T', 's', 'Reptile with a shell that walks very slowly', 'tortoise|turtle'], ['U', 's', 'You open it when it rains', 'umbrella'],
    ['V', 's', 'Mountain that can erupt with lava', 'volcano'], ['W', 's', 'The biggest animal on Earth, it lives in the sea', 'whale'], ['X', 'c', 'Container with a lid to keep things in', 'box'],
    ['Y', 's', 'The colour of a banana', 'yellow'], ['Z', 's', 'African animal with black and white stripes', 'zebra'],
  ],
  fr: [
    ['A', 's', 'Insecte qui fabrique le miel', 'abeille'], ['B', 's', 'Engin qui navigue sur l’eau', 'bateau'], ['C', 's', 'Animal domestique qui miaule', 'chat'],
    ['D', 's', 'Mammifère marin très intelligent qui saute dans les vagues', 'dauphin'], ['E', 's', 'Le plus grand animal terrestre, avec une trompe', 'elephant'], ['F', 's', 'Petit fruit rouge avec les graines dehors', 'fraise'],
    ['G', 's', 'Animal vert qui coasse et saute', 'grenouille'], ['H', 's', 'Oiseau de nuit aux grands yeux', 'hibou'], ['I', 's', 'Terre entourée d’eau', 'ile'],
    ['J', 's', 'La couleur de la banane', 'jaune'], ['K', 'c', 'Sport d’hiver qui se pratique sur deux planches', 'ski'], ['L', 's', 'Satellite naturel de la Terre', 'lune'],
    ['M', 's', 'Très grande élévation de terrain', 'montagne'], ['N', 's', 'Eau gelée qui tombe du ciel en flocons', 'neige'], ['O', 's', 'Gros animal poilu qui hiberne', 'ours'],
    ['P', 's', 'Oiseau qui ne vole pas et vit sur la glace', 'pingouin|manchot'], ['Q', 'c', 'Endroit où l’on dépose son argent', 'banque'], ['R', 's', 'Animal rusé à la queue touffue', 'renard'],
    ['S', 's', 'Étoile qui éclaire la Terre le jour', 'soleil'], ['T', 's', 'Reptile avec une carapace qui marche lentement', 'tortue'], ['U', 'c', 'La couleur du ciel par beau temps', 'bleu'],
    ['V', 's', 'Montagne qui peut cracher de la lave', 'volcan'], ['Z', 's', 'Animal d’Afrique rayé noir et blanc', 'zebre'],
  ],
  pt: [
    ['A', 's', 'Inseto que produz mel', 'abelha'], ['B', 's', 'Embarcação para navegar', 'barco'], ['C', 's', 'Animal doméstico que ladra', 'cao|cachorro'],
    ['D', 's', 'Animal pré-histórico gigante que já se extinguiu', 'dinossauro'], ['E', 's', 'O maior animal terrestre, com tromba', 'elefante'], ['F', 's', 'Chamas e calor que queimam', 'fogo'],
    ['G', 's', 'Animal doméstico que mia', 'gato'], ['H', 's', 'Lugar onde se tratam os doentes', 'hospital'], ['I', 's', 'Porção de terra rodeada de água', 'ilha'],
    ['J', 's', 'Abertura na parede por onde entra a luz', 'janela'], ['L', 's', 'Satélite natural da Terra', 'lua'], ['M', 's', 'Fruta redonda, vermelha ou verde', 'maca'],
    ['N', 's', 'Água gelada que cai do céu em flocos', 'neve'], ['O', 's', 'Põe-no a galinha e tem gema', 'ovo'], ['P', 's', 'Ave que não voa e vive no gelo da Antártida', 'pinguim'],
    ['Q', 's', 'Alimento feito de leite coalhado', 'queijo'], ['R', 's', 'Aparelho que serve para ver as horas', 'relogio'], ['S', 's', 'Estrela que ilumina a Terra de dia', 'sol'],
    ['T', 's', 'Réptil com carapaça que anda muito devagar', 'tartaruga'], ['U', 's', 'Animal grande e peludo que hiberna no inverno', 'urso'], ['V', 's', 'Montanha que pode expelir lava', 'vulcao'],
    ['Z', 's', 'Animal africano com riscas pretas e brancas', 'zebra'],
  ],
  it: [
    ['A', 's', 'Insetto che produce il miele', 'ape'], ['B', 's', 'Piccola imbarcazione per navigare', 'barca'], ['C', 's', 'Animale domestico che abbaia', 'cane'],
    ['D', 's', 'Mammifero marino intelligente che salta tra le onde', 'delfino'], ['E', 's', 'Il più grande animale terrestre, con la proboscide', 'elefante'], ['F', 's', 'Piccolo frutto rosso con i semi fuori', 'fragola'],
    ['G', 's', 'Animale domestico che miagola', 'gatto'], ['I', 's', 'Terra circondata dall’acqua', 'isola'], ['L', 's', 'Satellite naturale della Terra', 'luna'],
    ['M', 's', 'Frutto rotondo, rosso o verde', 'mela'], ['N', 's', 'Acqua ghiacciata che cade dal cielo in fiocchi', 'neve'], ['O', 's', 'Grande animale peloso che va in letargo', 'orso'],
    ['P', 's', 'Uccello che non vola e vive sul ghiaccio', 'pinguino'], ['Q', 's', 'Fogli rilegati su cui si scrive a scuola', 'quaderno'], ['R', 's', 'Anfibio verde che gracida', 'rana'],
    ['S', 's', 'Stella che illumina la Terra di giorno', 'sole'], ['T', 's', 'Rettile con il guscio che cammina piano', 'tartaruga'], ['U', 's', 'Lo fa la gallina e ha il tuorlo', 'uovo'],
    ['V', 's', 'Montagna che erutta lava', 'vulcano'], ['Z', 's', 'Animale africano a strisce bianche e nere', 'zebra'],
  ],
};
const ANSWER = 25000, SHOW = 2600;

export default class Wheel extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Letter Wheel', min: 1, max: 10, botFill: 2, players: '1-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.letters = (CLUES[this.lang] || CLUES.en).map(([l, kind, clue, ans]) => ({ l, kind, clue, ans: ans.split('|'), st: 'todo', passes: 0, by: null }));
    this.turn = 0; this.at = 0; this.last = null;
    this.ask();
  }
  get cur() { return this.players[this.turn]; }
  pending() { return this.letters.filter(x => x.st === 'todo'); }
  ask() {
    const todo = this.pending(); if (!todo.length) return this.finish('wh.win');
    // the next letter still to play, going round the wheel from where we are
    for (let k = 0; k < this.letters.length; k++) { const i = (this.at + k) % this.letters.length; if (this.letters[i].st === 'todo') { this.at = i; break; } }
    this.setPhase('answer', ANSWER); this.clearBots();
    if (this.cur.bot) this.cur.botAt = this.now + 3000 + Math.random() * 4000;
  }
  get letter() { return this.letters[this.at]; }
  nextPlayer() { this.turn = (this.turn + 1) % this.players.length; }
  answer(text) {
    const f = s => norm(s).replace(/ñ/g, 'n').replace(/ /g, ''), L = this.letter, ok = L.ans.some(a => f(a) === f(text));
    L.by = this.turn; this.last = { l: L.l, ok, text: String(text).slice(0, 30), ans: L.ans[0], id: (this.last?.id || 0) + 1 };
    if (ok) { L.st = 'ok'; this.cur.score++; this.msg = msg('wh.ok', { name: this.cur.name, l: L.l }); }
    else { L.st = 'bad'; this.msg = msg('wh.bad', { name: this.cur.name, w: L.ans[0] }); this.nextPlayer(); }
    this.at++; this.ask();
  }
  pass() {
    const L = this.letter; L.passes++;
    this.last = { l: L.l, pass: true, id: (this.last?.id || 0) + 1 };
    if (L.passes >= 3) { L.st = 'bad'; this.msg = msg('wh.lost', { l: L.l, w: L.ans[0] }); } else this.msg = msg('wh.pass', { name: this.cur.name });
    this.at++; if (this.players.length > 1) this.nextPlayer(); this.ask();
  }
  timeout() { this.pass(); }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over) return;
    if (p !== this.cur) return { error: 'e.notTurn' };
    if (m.a === 'answer' && String(m.text || '').trim()) return void this.answer(m.text);
    if (m.a === 'pass') return void this.pass();
  }
  botAct(b) {
    if (b !== this.cur) return;
    const r = Math.random();
    if (r < 0.58) this.answer(this.letter.ans[0]); else if (r < 0.82) this.pass(); else this.answer('…');
  }
  publicState() {
    return { ...this.base(), players: this.players.map(p => this.pubPlayer(p)), turn: this.turn, turnId: this.cur.id,
      letters: this.letters.map(x => ({ l: x.l, st: x.st, by: x.by })), at: this.at, clue: this.over ? null : { l: this.letter.l, kind: this.letter.kind, clue: this.letter.clue }, last: this.last };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    return { ...this.base(), myTurn: !this.over && p === this.cur, turnName: this.cur.name, score: p.score, clue: this.over ? null : { l: this.letter.l, kind: this.letter.kind, clue: this.letter.clue },
      left_: this.pending().length, key: `${this.at}:${this.phaseId}` };
  }
}
