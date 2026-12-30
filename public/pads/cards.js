// Small CSS playing cards for the phone controllers
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const cardHTML = c => c ? `<span class="pcard ${c.s === 1 || c.s === 2 ? 'red' : ''}"><b>${RANKS[c.r]}</b><i>${SUITS[c.s]}</i></span>` : '<span class="pcard back"></span>';
