// Helpers shared by the game rules.

// Messages are sent as { k: key, p: params } and translated on each screen (see public/i18n.js).
export const msg = (k, p = {}) => ({ k, p });

// What every screen may know about a player
export const pub = p => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, bot: !!p.bot });

export const rnd = n => Math.floor(Math.random() * n);
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// normal-ish noise (sum of uniforms)
export const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 1.15;

// Two-sided games played by teams: seats alternate between sides and team-mates take turns on their side's moves.
export class Sides {
  constructor(seats, names = [0, 1]) {
    this.names = names;
    this.players = seats.map((s, i) => ({ ...s, side: names[i % 2] }));
    this.ptr = Object.fromEntries(names.map(n => [n, 0]));
  }
  team(side) { return this.players.filter(p => p.side === side); }
  current(side) { const t = this.team(side); return t[this.ptr[side] % t.length]; }
  advance(side) { this.ptr[side]++; }
  of(pid) { return this.players.find(p => p.id === pid); }
}
