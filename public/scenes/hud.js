// Helpers for the big-screen HUD of the newer games.

// Players grouped by side, with a heading per side. labels: { sideKey: 'heading html' }
export function sidesHud(s, ui, labels, sub = () => '') {
  return Object.entries(labels).map(([side, label]) => {
    const team = s.players.filter(p => p.side === side);
    return `<div class="sub side-h">${label}</div>` + team.map(p => ui.chip(p, { turn: p.id === s.turnId && !s.over, small: team.length > 2, sub: [sub(p), p.bot ? 'bot' : ''].filter(Boolean).join(' · ') })).join('');
  }).join('');
}

// One chip per player, the one whose turn it is highlighted
export function turnHud(s, ui, sub = () => '') {
  const small = s.players.length > 5;
  return s.players.map((p, i) => ui.chip(p, { turn: (s.turnId ? p.id === s.turnId : i === s.turn) && !s.over, small, sub: [sub(p, i), p.bot ? 'bot' : ''].filter(Boolean).join(' · ') })).join('');
}

// The winning side's team, for the game-over title
export function sideTitle(s, ui, names) {
  if (!s.winner) return ui.t('draw');
  return ui.t('sideWinsX', { side: names[s.winner] });
}

// A big word over the 3D view for a moment (GOAL!, SWISH!...). Only on the real game screen, not in thumbnails.
export function flash(view, text, cls = '') {
  if (!view.isGame) return;
  const el = document.createElement('div'); el.className = 'bigflash ' + cls; el.textContent = text;
  view.getOverlay().appendChild(el); setTimeout(() => el.remove(), 1800);
}
