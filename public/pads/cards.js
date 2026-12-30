// Small CSS playing cards for the phone controllers
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
import { PALO_SYM } from '../games/spanish.js';
export const cardHTML = c => c?.es ? `<span class="pcard es s${c.s}"><b>${c.r}</b><i>${PALO_SYM[c.s]}</i></span>` : c ? `<span class="pcard ${c.s === 1 || c.s === 2 ? 'red' : ''}"><b>${RANKS[c.r]}</b><i>${SUITS[c.s]}</i></span>` : '<span class="pcard back"></span>';
