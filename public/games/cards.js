// A French deck for the card games. A card is { r: 1..13, s: 0..3 } (s: ♠ ♥ ♦ ♣).
import { shuffle } from './common.js';
export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const red = c => c.s === 1 || c.s === 2;
export const label = c => RANKS[c.r] + SUITS[c.s];
export function deck(n = 1) {
  const d = [];
  for (let k = 0; k < n; k++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ r, s });
  return shuffle(d);
}
