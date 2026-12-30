// The Spanish deck: 40 cards, suits oros, copas, espadas and bastos, ranks 1-7 and the figures sota (10),
// caballo (11) and rey (12). A card is { r, s, es: 1 }.
import { shuffle } from './common.js';
export const PALOS = ['oros', 'copas', 'espadas', 'bastos'];
export const PALO_SYM = ['🪙', '🏆', '⚔️', '🪵'];
export const PALO_COL = ['#c99a06', '#d01c32', '#1d4ed8', '#15803d'];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
export const FIGURE = { 10: 'S', 11: 'C', 12: 'R' };
export function spanishDeck() { const d = []; for (let s = 0; s < 4; s++) for (const r of RANKS) d.push({ r, s, es: 1 }); return shuffle(d); }
export const same = (a, b) => a && b && a.r === b.r && a.s === b.s;
