// Secret Word: everybody races to find the same hidden five-letter word on their own phone, in six tries. After each
// try every letter is coloured: green - right place, yellow - in the word elsewhere, grey - not in it. The big screen
// shows everyone's colours (never the letters). Three words; fewer tries and being first score more.
import { msg, shuffle } from './common.js';
import { Timed } from './party.js';
import { norm } from './words.js';

export const LISTS = {
  es: 'perro playa arbol libro mundo fuego nieve queso silla campo lapiz huevo leche fresa limon mango pulpo cebra burro tigre raton rueda barco avion radio piano carta reloj cielo plato tarta torre nubes monte lunes verde negro dulce salsa arroz pasta pizza gafas botas falda gorra bolso jugar comer suelo calle banco',
  en: 'apple beach bread chair cloud dance earth fruit grape green heart horse house juice knife lemon light money mouse music night ocean paper party piano pizza plant queen radio river robot shirt smile snake sugar table tiger train water whale world zebra sweet happy clock dream flame ghost honey magic',
  fr: 'arbre livre monde neige plage pomme poire table chien tigre zebre piano radio fleur herbe soupe sucre route ville porte lampe verre tasse salle musee avion train jouer danse rouge jaune blanc heure temps froid chaud glace melon poule lapin singe cygne nuage pluie carte photo stylo crabe sable plume',
  pt: 'praia livro mundo arroz pizza piano radio carta barco nuvem verde preto festa tigre zebra pombo porco burro cobra folha campo prato garfo leite manga limao fruta praca ponte torre porta chave cinto botas jogar comer nadar danca sorte tempo noite tarde manha verao lapis papel banco sinal chuva bolsa',
  it: 'mondo libro pizza piano radio gatto tigre zebra pesce fiore torre ponte porta sedia letto pasta latte pesca notte monte campo fuoco acqua verde rosso dolce treno barca aereo carta penna gomma festa gioco ballo canto tempo borsa cuore amico cielo pollo volpe cervo mucca capra tazza vetro forno tetto',
};
const ROUNDS = 3, TRIES = 6, TIME = 150000, SHOW = 6500;

// colours for a guess: 2 green, 1 yellow, 0 grey (repeated letters counted properly)
export function colour(guess, answer) {
  const g = [...guess], a = [...answer], out = g.map(() => 0), left = {};
  g.forEach((c, i) => { if (c === a[i]) out[i] = 2; else left[a[i]] = (left[a[i]] || 0) + 1; });
  g.forEach((c, i) => { if (out[i] !== 2 && left[c]) { out[i] = 1; left[c]--; } });
  return out;
}
const clean = w => norm(w).replace(/[^a-zñ]/g, '');

export default class Secret extends Timed {
  static meta = { cat: 'words', tag: 'new', name: 'Secret Word', min: 1, max: 10, botFill: 2, players: '1-10' };
  constructor(seats, opts) {
    super(seats, opts);
    this.list = (LISTS[this.lang] || LISTS.en).split(' ');
    this.answers = shuffle(this.list.slice()).slice(0, ROUNDS); this.round = 0;
    this.startRound();
  }
  startRound() {
    this.round++; this.answer = this.answers[this.round - 1]; this.firstDone = false;
    for (const p of this.players) { p.rows = []; p.solved = false; p.gain = 0; }
    this.setPhase('play', TIME); this.msg = msg('sw.round', { n: this.round, of: ROUNDS });
    this.clearBots(); this.planBots(this.players, 6000, 14000);
  }
  finished(p) { return p.solved || p.rows.length >= TRIES; }
  guess(p, w) {
    if (this.finished(p)) return;
    const word = clean(w);
    if ([...word].length !== 5) return { error: 'sw.five' };
    const c = colour(word, this.answer);
    p.rows.push({ w: word, c });
    if (c.every(x => x === 2)) {
      p.solved = true; p.gain = 10 + (TRIES - p.rows.length) * 3 + (this.firstDone ? 0 : 5); p.score += p.gain;
      this.msg = msg(this.firstDone ? 'sw.solved' : 'sw.first', { name: p.name, n: p.rows.length });
      this.firstDone = true;
    }
    if (this.players.every(x => this.finished(x))) this.endRound();
    return { push: true };
  }
  endRound() { this.clearBots(); this.setPhase('show', SHOW); this.msg = msg('sw.was', { w: this.answer.toUpperCase() }); }
  timeout() { if (this.phase === 'play') this.endRound(); else if (this.round >= ROUNDS) this.finish('sw.win'); else this.startRound(); }
  action(pid, m) {
    const p = this.of(pid); if (!p || this.over || this.phase !== 'play') return;
    if (m.a === 'guess') return this.guess(p, m.w);
  }
  // bots keep only the words that fit every colour so far and pick one of them
  botAct(b) {
    if (this.phase !== 'play' || this.finished(b)) return;
    let cands = this.list.filter(w => b.rows.every(r => colour(r.w, w).join() === r.c.join()));
    if (Math.random() < 0.15 || !cands.length) cands = this.list;
    this.guess(b, cands[Math.floor(Math.random() * cands.length)]);
    if (!this.finished(b)) b.botAt = this.now + 7000 + Math.random() * 9000;
  }
  publicState() {
    const show = this.phase === 'show' || this.over;
    return { ...this.base(), players: this.players.map(p => ({ ...this.pubPlayer(p), rows: p.rows.map(r => r.c), solved: p.solved, gain: p.gain })), round: this.round, rounds: ROUNDS, answer: show ? this.answer : null, turnId: null };
  }
  privateState(pid) {
    const p = this.of(pid); if (!p) return { spectator: true, msg: this.msg };
    return { ...this.base(), myTurn: this.phase === 'play' && !this.finished(p), turnName: '', rows: p.rows, solved: p.solved, gain: p.gain, score: p.score, round: this.round, rounds: ROUNDS,
      answer: this.phase === 'show' || this.over ? this.answer : null, lang: this.lang, key: `${this.round}` };
  }
}
