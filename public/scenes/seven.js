// Seven and a Half: the blackjack table with a Spanish felt, a 7½ limit and its own demo hands.
import BlackjackView from './blackjack.js';

export default class SevenView extends BlackjackView {
  static FELT = { color: '#7a1630', line1: 'SIETE Y MEDIO', line2: 'LA BANCA PIDE HASTA 5½' };
  static LIMIT = 7.5;
  demoState() {
    const C = (r, s) => ({ r, s });
    return { round: 1, dealer: [C(5, 1), null], dealerValue: null, turnId: 'a',
      players: [{ id: 'a', name: 'Ana', color: '#ff3b4e', hand: [C(7, 0), C(12, 2)], value: 7.5, status: 'bj', bet: 50, inRound: true }, { id: 'b', name: 'Leo', color: '#2f7bff', hand: [C(4, 3), C(2, 1)], value: 6, bet: 20, inRound: true }, { id: 'c', name: 'Mia', color: '#22c55e', hand: [C(3, 2), C(13, 0), C(1, 3)], value: 4.5, bet: 30, inRound: true }] };
  }
}
