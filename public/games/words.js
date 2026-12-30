// Words for the word and drawing games, in every language. Each entry: [emoji, category, es, en, fr, pt, it].
// The emoji is what a bot "draws" and what the big screen shows once a word is revealed.
import { shuffle } from './common.js';

const L = { es: 2, en: 3, fr: 4, pt: 5, it: 6 };
export const WORDS = [
  // animals
  ['🐶', 'animal', 'perro', 'dog', 'chien', 'cão', 'cane'], ['🐱', 'animal', 'gato', 'cat', 'chat', 'gato', 'gatto'],
  ['🐘', 'animal', 'elefante', 'elephant', 'éléphant', 'elefante', 'elefante'], ['🦒', 'animal', 'jirafa', 'giraffe', 'girafe', 'girafa', 'giraffa'],
  ['🐧', 'animal', 'pingüino', 'penguin', 'pingouin', 'pinguim', 'pinguino'], ['🦁', 'animal', 'león', 'lion', 'lion', 'leão', 'leone'],
  ['🐍', 'animal', 'serpiente', 'snake', 'serpent', 'cobra', 'serpente'], ['🐢', 'animal', 'tortuga', 'turtle', 'tortue', 'tartaruga', 'tartaruga'],
  ['🦈', 'animal', 'tiburón', 'shark', 'requin', 'tubarão', 'squalo'], ['🐙', 'animal', 'pulpo', 'octopus', 'pieuvre', 'polvo', 'polpo'],
  ['🦋', 'animal', 'mariposa', 'butterfly', 'papillon', 'borboleta', 'farfalla'], ['🐝', 'animal', 'abeja', 'bee', 'abeille', 'abelha', 'ape'],
  ['🐴', 'animal', 'caballo', 'horse', 'cheval', 'cavalo', 'cavallo'], ['🐄', 'animal', 'vaca', 'cow', 'vache', 'vaca', 'mucca'],
  ['🐷', 'animal', 'cerdo', 'pig', 'cochon', 'porco', 'maiale'], ['🐔', 'animal', 'gallina', 'hen', 'poule', 'galinha', 'gallina'],
  ['🐒', 'animal', 'mono', 'monkey', 'singe', 'macaco', 'scimmia'], ['🐸', 'animal', 'rana', 'frog', 'grenouille', 'sapo', 'rana'],
  ['🦉', 'animal', 'búho', 'owl', 'hibou', 'coruja', 'gufo'], ['🐰', 'animal', 'conejo', 'rabbit', 'lapin', 'coelho', 'coniglio'],
  ['🐻', 'animal', 'oso', 'bear', 'ours', 'urso', 'orso'], ['🦊', 'animal', 'zorro', 'fox', 'renard', 'raposa', 'volpe'],
  ['🐺', 'animal', 'lobo', 'wolf', 'loup', 'lobo', 'lupo'], ['🐳', 'animal', 'ballena', 'whale', 'baleine', 'baleia', 'balena'],
  ['🐬', 'animal', 'delfín', 'dolphin', 'dauphin', 'golfinho', 'delfino'], ['🦀', 'animal', 'cangrejo', 'crab', 'crabe', 'caranguejo', 'granchio'],
  ['🐌', 'animal', 'caracol', 'snail', 'escargot', 'caracol', 'lumaca'], ['🦓', 'animal', 'cebra', 'zebra', 'zèbre', 'zebra', 'zebra'],
  ['🐊', 'animal', 'cocodrilo', 'crocodile', 'crocodile', 'crocodilo', 'coccodrillo'], ['🦆', 'animal', 'pato', 'duck', 'canard', 'pato', 'anatra'],
  ['🐭', 'animal', 'ratón', 'mouse', 'souris', 'rato', 'topo'], ['🐑', 'animal', 'oveja', 'sheep', 'mouton', 'ovelha', 'pecora'],
  ['🦜', 'animal', 'loro', 'parrot', 'perroquet', 'papagaio', 'pappagallo'], ['🕷️', 'animal', 'araña', 'spider', 'araignée', 'aranha', 'ragno'],
  ['🐪', 'animal', 'camello', 'camel', 'chameau', 'camelo', 'cammello'], ['🦔', 'animal', 'erizo', 'hedgehog', 'hérisson', 'ouriço', 'riccio'],
  // food
  ['🍎', 'food', 'manzana', 'apple', 'pomme', 'maçã', 'mela'], ['🍌', 'food', 'plátano', 'banana', 'banane', 'banana', 'banana'],
  ['🍕', 'food', 'pizza', 'pizza', 'pizza', 'pizza', 'pizza'], ['🍔', 'food', 'hamburguesa', 'burger', 'hamburger', 'hambúrguer', 'hamburger'],
  ['🍦', 'food', 'helado', 'ice cream', 'glace', 'gelado', 'gelato'], ['🍰', 'food', 'tarta', 'cake', 'gâteau', 'bolo', 'torta'],
  ['🍉', 'food', 'sandía', 'watermelon', 'pastèque', 'melancia', 'anguria'], ['🍇', 'food', 'uvas', 'grapes', 'raisin', 'uvas', 'uva'],
  ['🍓', 'food', 'fresa', 'strawberry', 'fraise', 'morango', 'fragola'], ['🥕', 'food', 'zanahoria', 'carrot', 'carotte', 'cenoura', 'carota'],
  ['🍞', 'food', 'pan', 'bread', 'pain', 'pão', 'pane'], ['🧀', 'food', 'queso', 'cheese', 'fromage', 'queijo', 'formaggio'],
  ['🥚', 'food', 'huevo', 'egg', 'œuf', 'ovo', 'uovo'], ['🍋', 'food', 'limón', 'lemon', 'citron', 'limão', 'limone'],
  ['🌽', 'food', 'maíz', 'corn', 'maïs', 'milho', 'mais'], ['🍩', 'food', 'dónut', 'doughnut', 'beignet', 'dónute', 'ciambella'],
  ['🍪', 'food', 'galleta', 'cookie', 'biscuit', 'bolacha', 'biscotto'], ['🍿', 'food', 'palomitas', 'popcorn', 'pop-corn', 'pipocas', 'popcorn'],
  ['🥑', 'food', 'aguacate', 'avocado', 'avocat', 'abacate', 'avocado'], ['🍍', 'food', 'piña', 'pineapple', 'ananas', 'ananás', 'ananas'],
  ['🍒', 'food', 'cereza', 'cherry', 'cerise', 'cereja', 'ciliegia'], ['🥐', 'food', 'cruasán', 'croissant', 'croissant', 'croissant', 'cornetto'],
  ['🍫', 'food', 'chocolate', 'chocolate', 'chocolat', 'chocolate', 'cioccolato'], ['🍅', 'food', 'tomate', 'tomato', 'tomate', 'tomate', 'pomodoro'],
  ['🍐', 'food', 'pera', 'pear', 'poire', 'pera', 'pera'], ['🥔', 'food', 'patata', 'potato', 'pomme de terre', 'batata', 'patata'],
  // objects
  ['☂️', 'object', 'paraguas', 'umbrella', 'parapluie', 'guarda-chuva', 'ombrello'], ['🎸', 'object', 'guitarra', 'guitar', 'guitare', 'guitarra', 'chitarra'],
  ['📱', 'object', 'teléfono', 'phone', 'téléphone', 'telefone', 'telefono'], ['🔑', 'object', 'llave', 'key', 'clé', 'chave', 'chiave'],
  ['🕶️', 'object', 'gafas', 'glasses', 'lunettes', 'óculos', 'occhiali'], ['⏰', 'object', 'reloj', 'clock', 'horloge', 'relógio', 'orologio'],
  ['💡', 'object', 'bombilla', 'light bulb', 'ampoule', 'lâmpada', 'lampadina'], ['🎈', 'object', 'globo', 'balloon', 'ballon', 'balão', 'palloncino'],
  ['✂️', 'object', 'tijeras', 'scissors', 'ciseaux', 'tesoura', 'forbici'], ['📚', 'object', 'libro', 'book', 'livre', 'livro', 'libro'],
  ['🪑', 'object', 'silla', 'chair', 'chaise', 'cadeira', 'sedia'], ['🛏️', 'object', 'cama', 'bed', 'lit', 'cama', 'letto'],
  ['🎩', 'object', 'sombrero', 'hat', 'chapeau', 'chapéu', 'cappello'], ['👟', 'object', 'zapatilla', 'sneaker', 'basket', 'ténis', 'scarpa'],
  ['🕯️', 'object', 'vela', 'candle', 'bougie', 'vela', 'candela'], ['🔨', 'object', 'martillo', 'hammer', 'marteau', 'martelo', 'martello'],
  ['🎁', 'object', 'regalo', 'present', 'cadeau', 'presente', 'regalo'], ['🪁', 'object', 'cometa', 'kite', 'cerf-volant', 'papagaio de papel', 'aquilone'],
  ['🧲', 'object', 'imán', 'magnet', 'aimant', 'íman', 'calamita'], ['🎺', 'object', 'trompeta', 'trumpet', 'trompette', 'trompete', 'tromba'],
  ['🥁', 'object', 'tambor', 'drum', 'tambour', 'tambor', 'tamburo'], ['🪥', 'object', 'cepillo de dientes', 'toothbrush', 'brosse à dents', 'escova de dentes', 'spazzolino'],
  ['🧦', 'object', 'calcetín', 'sock', 'chaussette', 'meia', 'calzino'], ['👑', 'object', 'corona', 'crown', 'couronne', 'coroa', 'corona'],
  ['⚓', 'object', 'ancla', 'anchor', 'ancre', 'âncora', 'ancora'], ['🔦', 'object', 'linterna', 'torch', 'lampe de poche', 'lanterna', 'torcia'],
  ['🎮', 'object', 'mando', 'controller', 'manette', 'comando', 'joystick'], ['🧸', 'object', 'osito de peluche', 'teddy bear', 'nounours', 'ursinho de peluche', 'orsacchiotto'],
  // vehicles and places
  ['🚲', 'object', 'bicicleta', 'bicycle', 'vélo', 'bicicleta', 'bicicletta'], ['🚀', 'object', 'cohete', 'rocket', 'fusée', 'foguetão', 'razzo'],
  ['✈️', 'object', 'avión', 'plane', 'avion', 'avião', 'aereo'], ['🚂', 'object', 'tren', 'train', 'train', 'comboio', 'treno'],
  ['🚁', 'object', 'helicóptero', 'helicopter', 'hélicoptère', 'helicóptero', 'elicottero'], ['⛵', 'object', 'barco', 'boat', 'bateau', 'barco', 'barca'],
  ['🏰', 'place', 'castillo', 'castle', 'château', 'castelo', 'castello'], ['🏖️', 'place', 'playa', 'beach', 'plage', 'praia', 'spiaggia'],
  ['🌋', 'place', 'volcán', 'volcano', 'volcan', 'vulcão', 'vulcano'], ['🏝️', 'place', 'isla', 'island', 'île', 'ilha', 'isola'],
  ['🏥', 'place', 'hospital', 'hospital', 'hôpital', 'hospital', 'ospedale'], ['🏫', 'place', 'colegio', 'school', 'école', 'escola', 'scuola'],
  ['⛪', 'place', 'iglesia', 'church', 'église', 'igreja', 'chiesa'], ['🎡', 'place', 'noria', 'Ferris wheel', 'grande roue', 'roda gigante', 'ruota panoramica'],
  ['🏠', 'place', 'casa', 'house', 'maison', 'casa', 'casa'], ['🌉', 'place', 'puente', 'bridge', 'pont', 'ponte', 'ponte'],
  // nature
  ['🌳', 'nature', 'árbol', 'tree', 'arbre', 'árvore', 'albero'], ['🌵', 'nature', 'cactus', 'cactus', 'cactus', 'cato', 'cactus'],
  ['🌙', 'nature', 'luna', 'moon', 'lune', 'lua', 'luna'], ['☀️', 'nature', 'sol', 'sun', 'soleil', 'sol', 'sole'],
  ['⭐', 'nature', 'estrella', 'star', 'étoile', 'estrela', 'stella'], ['🌈', 'nature', 'arcoíris', 'rainbow', 'arc-en-ciel', 'arco-íris', 'arcobaleno'],
  ['❄️', 'nature', 'nieve', 'snow', 'neige', 'neve', 'neve'], ['🔥', 'nature', 'fuego', 'fire', 'feu', 'fogo', 'fuoco'],
  ['🌻', 'nature', 'girasol', 'sunflower', 'tournesol', 'girassol', 'girasole'], ['⛰️', 'nature', 'montaña', 'mountain', 'montagne', 'montanha', 'montagna'],
  ['🌊', 'nature', 'ola', 'wave', 'vague', 'onda', 'onda'], ['⚡', 'nature', 'rayo', 'lightning', 'éclair', 'relâmpago', 'fulmine'],
  ['☁️', 'nature', 'nube', 'cloud', 'nuage', 'nuvem', 'nuvola'], ['🍄', 'nature', 'seta', 'mushroom', 'champignon', 'cogumelo', 'fungo'],
  // jobs and characters
  ['👨‍🚒', 'job', 'bombero', 'firefighter', 'pompier', 'bombeiro', 'pompiere'], ['👩‍⚕️', 'job', 'médico', 'doctor', 'médecin', 'médico', 'medico'],
  ['👨‍🍳', 'job', 'cocinero', 'chef', 'cuisinier', 'cozinheiro', 'cuoco'], ['👮', 'job', 'policía', 'police officer', 'policier', 'polícia', 'poliziotto'],
  ['👩‍🚀', 'job', 'astronauta', 'astronaut', 'astronaute', 'astronauta', 'astronauta'], ['👨‍🏫', 'job', 'profesor', 'teacher', 'professeur', 'professor', 'insegnante'],
  ['🧑‍🌾', 'job', 'granjero', 'farmer', 'fermier', 'agricultor', 'contadino'], ['💇', 'job', 'peluquero', 'hairdresser', 'coiffeur', 'cabeleireiro', 'parrucchiere'],
  ['🧑‍✈️', 'job', 'piloto', 'pilot', 'pilote', 'piloto', 'pilota'], ['🤡', 'job', 'payaso', 'clown', 'clown', 'palhaço', 'pagliaccio'],
  ['🧙', 'job', 'mago', 'wizard', 'magicien', 'mago', 'mago'], ['🏴‍☠️', 'job', 'pirata', 'pirate', 'pirate', 'pirata', 'pirata'],
  ['🧛', 'job', 'vampiro', 'vampire', 'vampire', 'vampiro', 'vampiro'], ['👻', 'job', 'fantasma', 'ghost', 'fantôme', 'fantasma', 'fantasma'],
  ['🤖', 'job', 'robot', 'robot', 'robot', 'robô', 'robot'], ['🧜', 'job', 'sirena', 'mermaid', 'sirène', 'sereia', 'sirena'],
  ['🦸', 'job', 'superhéroe', 'superhero', 'super-héros', 'super-herói', 'supereroe'], ['🧑‍🎤', 'job', 'cantante', 'singer', 'chanteur', 'cantor', 'cantante'],
  // actions (good for miming)
  ['🏊', 'action', 'nadar', 'swim', 'nager', 'nadar', 'nuotare'], ['😴', 'action', 'dormir', 'sleep', 'dormir', 'dormir', 'dormire'],
  ['💃', 'action', 'bailar', 'dance', 'danser', 'dançar', 'ballare'], ['🎣', 'action', 'pescar', 'fish', 'pêcher', 'pescar', 'pescare'],
  ['🧗', 'action', 'escalar', 'climb', 'grimper', 'escalar', 'arrampicare'], ['🍳', 'action', 'cocinar', 'cook', 'cuisiner', 'cozinhar', 'cucinare'],
  ['🤧', 'action', 'estornudar', 'sneeze', 'éternuer', 'espirrar', 'starnutire'], ['🧘', 'action', 'meditar', 'meditate', 'méditer', 'meditar', 'meditare'],
  ['🏄', 'action', 'surfear', 'surf', 'surfer', 'surfar', 'fare surf'], ['🚿', 'action', 'ducharse', 'take a shower', 'se doucher', 'tomar duche', 'fare la doccia'],
  ['🎤', 'action', 'cantar', 'sing', 'chanter', 'cantar', 'cantare'], ['📸', 'action', 'hacer una foto', 'take a photo', 'prendre une photo', 'tirar uma foto', 'fare una foto'],
  // sports
  ['⚽', 'sport', 'fútbol', 'football', 'football', 'futebol', 'calcio'], ['🏀', 'sport', 'baloncesto', 'basketball', 'basket', 'basquetebol', 'pallacanestro'],
  ['🎾', 'sport', 'tenis', 'tennis', 'tennis', 'ténis', 'tennis'], ['⛷️', 'sport', 'esquí', 'skiing', 'ski', 'esqui', 'sci'],
  ['🥊', 'sport', 'boxeo', 'boxing', 'boxe', 'boxe', 'pugilato'], ['🏐', 'sport', 'voleibol', 'volleyball', 'volley', 'voleibol', 'pallavolo'],
  ['⛳', 'sport', 'golf', 'golf', 'golf', 'golfe', 'golf'], ['🏓', 'sport', 'ping-pong', 'table tennis', 'ping-pong', 'pingue-pongue', 'ping pong'],
  // countries (Stop the Bus / Basta)
  ['🇪🇸', 'country', 'España', 'Spain', 'Espagne', 'Espanha', 'Spagna'], ['🇫🇷', 'country', 'Francia', 'France', 'France', 'França', 'Francia'],
  ['🇮🇹', 'country', 'Italia', 'Italy', 'Italie', 'Itália', 'Italia'], ['🇵🇹', 'country', 'Portugal', 'Portugal', 'Portugal', 'Portugal', 'Portogallo'],
  ['🇧🇷', 'country', 'Brasil', 'Brazil', 'Brésil', 'Brasil', 'Brasile'], ['🇲🇽', 'country', 'México', 'Mexico', 'Mexique', 'México', 'Messico'],
  ['🇯🇵', 'country', 'Japón', 'Japan', 'Japon', 'Japão', 'Giappone'], ['🇨🇦', 'country', 'Canadá', 'Canada', 'Canada', 'Canadá', 'Canada'],
  ['🇦🇷', 'country', 'Argentina', 'Argentina', 'Argentine', 'Argentina', 'Argentina'], ['🇩🇪', 'country', 'Alemania', 'Germany', 'Allemagne', 'Alemanha', 'Germania'],
  ['🇬🇷', 'country', 'Grecia', 'Greece', 'Grèce', 'Grécia', 'Grecia'], ['🇮🇳', 'country', 'India', 'India', 'Inde', 'Índia', 'India'],
  ['🇨🇳', 'country', 'China', 'China', 'Chine', 'China', 'Cina'], ['🇪🇬', 'country', 'Egipto', 'Egypt', 'Égypte', 'Egito', 'Egitto'],
  ['🇳🇴', 'country', 'Noruega', 'Norway', 'Norvège', 'Noruega', 'Norvegia'], ['🇵🇪', 'country', 'Perú', 'Peru', 'Pérou', 'Peru', 'Perù'],
  ['🇨🇱', 'country', 'Chile', 'Chile', 'Chili', 'Chile', 'Cile'], ['🇺🇾', 'country', 'Uruguay', 'Uruguay', 'Uruguay', 'Uruguai', 'Uruguay'],
  ['🇰🇪', 'country', 'Kenia', 'Kenya', 'Kenya', 'Quénia', 'Kenya'], ['🇹🇷', 'country', 'Turquía', 'Turkey', 'Turquie', 'Turquia', 'Turchia'],
  ['🇷🇺', 'country', 'Rusia', 'Russia', 'Russie', 'Rússia', 'Russia'], ['🇦🇺', 'country', 'Australia', 'Australia', 'Australie', 'Austrália', 'Australia'],
  ['🇸🇪', 'country', 'Suecia', 'Sweden', 'Suède', 'Suécia', 'Svezia'], ['🇻🇪', 'country', 'Venezuela', 'Venezuela', 'Venezuela', 'Venezuela', 'Venezuela'],
  // colours
  ['🔴', 'color', 'rojo', 'red', 'rouge', 'vermelho', 'rosso'], ['🔵', 'color', 'azul', 'blue', 'bleu', 'azul', 'blu'],
  ['🟢', 'color', 'verde', 'green', 'vert', 'verde', 'verde'], ['🟡', 'color', 'amarillo', 'yellow', 'jaune', 'amarelo', 'giallo'],
  ['🟣', 'color', 'morado', 'purple', 'violet', 'roxo', 'viola'], ['🟠', 'color', 'naranja', 'orange', 'orange', 'laranja', 'arancione'],
  ['⚫', 'color', 'negro', 'black', 'noir', 'preto', 'nero'], ['⚪', 'color', 'blanco', 'white', 'blanc', 'branco', 'bianco'],
  ['🟤', 'color', 'marrón', 'brown', 'marron', 'castanho', 'marrone'], ['🩷', 'color', 'rosa', 'pink', 'rose', 'cor-de-rosa', 'rosa'],
  ['🩶', 'color', 'gris', 'grey', 'gris', 'cinzento', 'grigio'], ['💛', 'color', 'dorado', 'gold', 'doré', 'dourado', 'dorato'],
];

// lower case, no accents, single spaces (ñ stays: in Spanish it is its own letter)
export function norm(s) {
  return String(s || '').toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'ñ')
    .replace(/[^a-zñ0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
export const word = (e, lang) => e[L[lang] ?? 3];
// { emoji, cat, w } entries for one language, optionally only some categories, shuffled
export function pool(lang, cats) {
  return shuffle(WORDS.filter(e => !cats || cats.includes(e[1])).map(e => ({ emoji: e[0], cat: e[1], w: word(e, lang) })));
}
// the entry for a word typed or guessed in a language, if it is one of ours
export function lookup(text, lang) {
  const n = norm(text); if (!n) return null;
  const e = WORDS.find(x => norm(word(x, lang)) === n);
  return e ? { emoji: e[0], cat: e[1], w: word(e, lang) } : null;
}
// how close a guess is: 'yes', 'close' (one letter off) or 'no'
export function closeness(guess, answer) {
  const a = norm(guess), b = norm(answer);
  if (!a) return 'no';
  if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return 'yes';
  if (Math.abs(a.length - b.length) > 1 || b.length < 4) return 'no';
  // edit distance of one
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return 'no';
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1 ? 'close' : 'no';
}
