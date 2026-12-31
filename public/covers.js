// Box-art covers for the home screen: one small vector illustration per game, drawn from a shared kit (cards, dice,
// pieces, balls, boards) on its own colours and background pattern, so every game looks different at a glance.
// They are plain SVG strings, built once and used as CSS background images: no 3D rendering on the home screen.
// Canvas: 320 x 200. The bottom third sits under the title, so the art lives mostly above it.

let uid = 0;
const F = 'font-family="Inter,Segoe UI,Roboto,system-ui,sans-serif"';
const txt = (x, y, s, size, fill = '#fff', { w = 800, a = 'middle', extra = '' } = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${a}" dominant-baseline="central" ${F} ${extra}>${s}</text>`;
const emo = (x, y, e, size) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${e}</text>`;
const rot = (x, y, deg, inner) => `<g transform="translate(${x} ${y}) rotate(${deg})">${inner}</g>`;
const shadow = 'filter="url(#sh)"';

// ---- backgrounds ----
function pattern(kind, c) {
  const id = 'p' + (++uid), o = `fill="${c}"`;
  const P = (w, h, body, extra = '') => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" ${extra}>${body}</pattern>`;
  const defs = {
    dots: P(18, 18, `<circle cx="9" cy="9" r="2.4" ${o}/>`),
    stripes: P(22, 22, `<rect width="11" height="22" ${o}/>`, 'patternTransform="rotate(35)"'),
    checks: P(40, 40, `<rect width="20" height="20" ${o}/><rect x="20" y="20" width="20" height="20" ${o}/>`),
    grid: P(24, 24, `<path d="M24 0H0V24" fill="none" stroke="${c}" stroke-width="1.5"/>`),
    waves: P(60, 24, `<path d="M0 12 Q15 0 30 12 T60 12" fill="none" stroke="${c}" stroke-width="3"/>`),
    zig: P(30, 20, `<path d="M0 15 L7.5 5 L15 15 L22.5 5 L30 15" fill="none" stroke="${c}" stroke-width="3"/>`),
    diamonds: P(28, 28, `<path d="M14 2 L26 14 L14 26 L2 14Z" ${o}/>`),
    rings: P(46, 46, `<circle cx="23" cy="23" r="14" fill="none" stroke="${c}" stroke-width="3"/>`),
    plus: P(30, 30, `<path d="M13 7h4v6h6v4h-6v6h-4v-6H7v-4h6z" ${o}/>`),
    stars: P(50, 50, `<path d="M25 13l3 8h8l-6.5 5 2.5 8-7-5-7 5 2.5-8-6.5-5h8z" ${o}/>`),
    tri: P(36, 32, `<path d="M18 4 L32 28 H4Z" ${o}/>`),
    bricks: P(40, 20, `<path d="M0 0H40M0 10H40M0 20H40M10 0V10M30 10V20" stroke="${c}" stroke-width="2" fill="none"/>`),
    confetti: P(70, 70, `<rect x="8" y="10" width="8" height="4" ${o} transform="rotate(30 12 12)"/><circle cx="45" cy="18" r="3" ${o}/><rect x="30" y="45" width="9" height="4" ${o} transform="rotate(-40 34 47)"/><circle cx="60" cy="55" r="2.5" ${o}/><rect x="12" y="55" width="4" height="9" ${o}/>`),
  };
  return { defs: defs[kind] || defs.dots, fill: `url(#${id})` };
}
function bg(a, b, kind, pc = 'rgba(255,255,255,.12)', angle = 0) {
  const id = 'g' + (++uid), p = pattern(kind, pc);
  return { defs: `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>${p.defs}`,
    body: `<rect width="320" height="200" fill="url(#${id})"/><rect width="320" height="200" fill="${p.fill}"/>` };
}
const glow = (x, y, r, c, o = 0.55) => { const id = 'r' + (++uid); return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`; };

// ---- pieces ----
const SUIT = { s: ['♠', '#1b1b2a'], h: ['♥', '#e0213a'], d: ['♦', '#e0213a'], c: ['♣', '#1b1b2a'] };
function face(rank, suit) {
  const [sym, col] = SUIT[suit];
  return `<rect x="-27" y="-39" width="54" height="78" rx="6" fill="#fffdf6" stroke="#d9d2c0" stroke-width="1.2"/>` + txt(-16, -26, rank, 15, col) + txt(-16, -12, sym, 11, col) + txt(0, 6, sym, 34, col);
}
const card = (x, y, deg, rank, suit, s = 1) => rot(x, y, deg, `<g transform="scale(${s})" ${shadow}>${face(rank, suit)}</g>`);
function back(x, y, deg, c = '#5b3df5', s = 1) {
  return rot(x, y, deg, `<g transform="scale(${s})" ${shadow}><rect x="-27" y="-39" width="54" height="78" rx="6" fill="#fff"/><rect x="-23" y="-35" width="46" height="70" rx="4" fill="${c}"/><path d="M-15 -25 L15 25 M15 -25 L-15 25 M0 -30 V30" stroke="rgba(255,255,255,.35)" stroke-width="3"/><circle r="9" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2.5"/></g>`);
}
// Spanish suits: 0 oros, 1 copas, 2 espadas, 3 bastos
function palo(s, k = 1) {
  if (s === 0) return `<g transform="scale(${k})"><circle r="11" fill="#f3c11b" stroke="#b07d00" stroke-width="2"/><circle r="6" fill="none" stroke="#b07d00" stroke-width="1.6"/></g>`;
  if (s === 1) return `<g transform="scale(${k})"><path d="M-10 -10 H10 Q10 2 2 4 V9 H6 V12 H-6 V9 H-2 V4 Q-10 2 -10 -10Z" fill="#e0213a" stroke="#8d0f20" stroke-width="1.4"/></g>`;
  if (s === 2) return `<g transform="scale(${k})"><path d="M0 -14 L3 6 H-3Z" fill="#9fb3d8" stroke="#2a4a8f" stroke-width="1.2"/><rect x="-8" y="6" width="16" height="3" rx="1.5" fill="#2a4a8f"/><rect x="-1.6" y="9" width="3.2" height="6" fill="#7a4a1a"/></g>`;
  return `<g transform="scale(${k})"><path d="M-3 14 L-5 -8 Q0 -16 5 -8 L3 14Z" fill="#3f8f2f" stroke="#1d5214" stroke-width="1.4"/><circle cx="-1" cy="-4" r="1.6" fill="#1d5214"/><circle cx="1.5" cy="3" r="1.6" fill="#1d5214"/></g>`;
}
const ESR = { 10: 'S', 11: 'C', 12: 'R' };
function es(x, y, deg, r, s, k = 1) {
  const col = ['#b07d00', '#c41a2e', '#2a4a8f', '#2f7a22'][s];
  return rot(x, y, deg, `<g transform="scale(${k})" ${shadow}><rect x="-27" y="-39" width="54" height="78" rx="5" fill="#fffaf0" stroke="${col}" stroke-width="2"/>${txt(-17, -27, ESR[r] || r, 14, col)}<g transform="translate(0 6)">${palo(s, 1.35)}</g>${txt(17, 29, ESR[r] || r, 11, col)}</g>`);
}
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function die(x, y, n, deg = 0, sz = 40, fill = '#fffdf6', pip = '#1b1b2a') {
  const h = sz / 2, q = sz * 0.26;
  return rot(x, y, deg, `<g ${shadow}><rect x="${-h}" y="${-h}" width="${sz}" height="${sz}" rx="${sz * 0.2}" fill="${fill}" stroke="rgba(0,0,0,.15)"/>${PIPS[n].map(([a, b]) => `<circle cx="${a * q}" cy="${b * q}" r="${sz * 0.09}" fill="${n === 1 ? '#e0213a' : pip}"/>`).join('')}</g>`);
}
const disc = (x, y, r, fill, stroke = 'rgba(0,0,0,.25)', extra = '') => `<g ${shadow}><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${r * 0.12}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="none" stroke="${stroke}" stroke-width="${r * 0.08}"/>${extra}</g>`;
const stone = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${shadow}/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="rgba(255,255,255,.35)"/>`;
const pawn = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" ${shadow}><path d="M-13 22 Q-14 12 -6 4 Q-12 -2 -9 -10 Q-6 -18 0 -18 Q6 -18 9 -10 Q12 -2 6 4 Q14 12 13 22Z" fill="${fill}" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/><ellipse cx="-3" cy="-11" rx="3" ry="2" fill="rgba(255,255,255,.5)"/></g>`;
const shine = (x, y, r) => `<circle cx="${x - r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.28}" fill="rgba(255,255,255,.55)"/>`;
const ball = (x, y, r, fill, extra = '') => `<g ${shadow}><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>${extra}${shine(x, y, r)}</g>`;
const POOLC = ['#fff', '#f7c600', '#1d4ed8', '#e11d2a', '#6b21a8', '#f97316', '#15803d', '#7f1d1d', '#111'];
function poolBall(x, y, n, r = 13) {
  const c = POOLC[n > 8 ? n - 8 : n], id = 'c' + (++uid);
  const band = n > 8 ? `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><rect x="${x - r}" y="${y - r * 0.5}" width="${r * 2}" height="${r}" fill="${c}" clip-path="url(#${id})"/>` : '';
  return ball(x, y, r, n > 8 ? '#fbfaf2' : c, band + (n ? `<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#fff"/>${txt(x, y + 0.5, n, r * 0.55, '#111')}` : ''));
}
const tile = (x, y, s, label, fill = '#fffaf0', col = '#2a2140', deg = 0) => rot(x, y, deg, `<g ${shadow}><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.16}" fill="${fill}"/>${txt(0, 1, label, s * 0.55, col)}</g>`);
const star = (x, y, r, fill) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; d += (k ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return `<path d="${d}Z" fill="${fill}" ${shadow}/>`; };
const face2 = (x, y, r, skin, hair) => `<g ${shadow}><circle cx="${x}" cy="${y}" r="${r}" fill="${skin}"/><path d="M${x - r} ${y - 2} Q${x} ${y - r * 1.6} ${x + r} ${y - 2} Q${x} ${y - r * 0.6} ${x - r} ${y - 2}Z" fill="${hair}"/><circle cx="${x - r * 0.35}" cy="${y + r * 0.05}" r="${r * 0.12}" fill="#1b1b2a"/><circle cx="${x + r * 0.35}" cy="${y + r * 0.05}" r="${r * 0.12}" fill="#1b1b2a"/><path d="M${x - r * 0.35} ${y + r * 0.45} Q${x} ${y + r * 0.7} ${x + r * 0.35} ${y + r * 0.45}" stroke="#1b1b2a" stroke-width="2" fill="none"/></g>`;
const bubble = (x, y, w, h, fill, inner = '') => `<g ${shadow}><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h * 0.3}" fill="${fill}"/><path d="M${x - w * 0.2} ${y + h / 2 - 1} l-8 12 l16 -12z" fill="${fill}"/>${inner}</g>`;
const stick = (x1, y1, x2, y2, c, w = 5) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

// ---- the covers ----
const C = {
  blocks: () => [bg('#0f172a', '#312e81', 'grid', 'rgba(255,255,255,.06)'),
    `<rect x="96" y="6" width="128" height="160" rx="8" fill="#020617" stroke="#e5484d" stroke-width="4" ${shadow}/>`,
    ...[[0, 6, '#22d3ee'], [1, 6, '#22d3ee'], [2, 6, '#22d3ee'], [3, 6, '#22d3ee'], [4, 6, '#a855f7'], [5, 6, '#a855f7'], [6, 6, '#a855f7'], [0, 5, '#22c55e'], [1, 5, '#22c55e'], [5, 5, '#a855f7'], [6, 5, '#f97316'], [7, 6, '#f97316'], [7, 5, '#f97316'], [7, 4, '#f97316'], [0, 4, '#ef4444'], [1, 4, '#ef4444'], [3, 1, '#facc15'], [4, 1, '#facc15'], [3, 2, '#facc15'], [4, 2, '#facc15']]
      .map(([x, y, c]) => `<rect x="${102 + x * 15}" y="${30 + y * 18}" width="14" height="16" rx="3" fill="${c}"/><rect x="${104 + x * 15}" y="${32 + y * 18}" width="10" height="4" rx="2" fill="rgba(255,255,255,.35)"/>`),
    `<path d="M160 52 v20 m-8 -8 l8 8 l8 -8" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>`],
  tiles: () => [bg('#1e3a5f', '#0b1a2e', 'dots', 'rgba(255,255,255,.07)'),
    `<rect x="40" y="118" width="240" height="22" rx="6" fill="#6b4423" ${shadow}/>`,
    ...[[7, '#d62839'], [7, '#1d6fe0'], [7, '#1b1b22']].map(([n, c], k) => tile(110 + k * 36, 60, 34, n, '#fffaf0', c, -4 + k * 2)),
    ...[[10, '#e08a00'], [11, '#e08a00'], ['☺', '#d62839'], [13, '#e08a00']].map(([n, c], k) => tile(92 + k * 40, 104, 36, n, '#fffaf0', c))],
  shark: () => [bg('#0ea5e9', '#0c4a6e', 'waves', 'rgba(255,255,255,.1)'),
    `<g ${shadow}><path d="M40 110 Q60 30 160 26 Q260 30 280 110 Z" fill="#3b82c4"/><path d="M60 112 Q160 160 260 112 Z" fill="#f1f5f9"/><path d="M72 108 Q160 78 248 108 Q160 140 72 108Z" fill="#e2475d"/></g>`,
    ...Array.from({ length: 9 }, (_, i) => { const x = 88 + i * 18, y = 112 - Math.sin((i / 8) * Math.PI) * 12; return `<path d="M${x - 7} ${y} L${x} ${y - 16} L${x + 7} ${y}Z" fill="${i === 5 ? '#fde047' : '#fff'}"/>`; }),
    `<circle cx="118" cy="56" r="9" fill="#fff"/><circle cx="120" cy="56" r="4.5" fill="#111"/><circle cx="202" cy="56" r="9" fill="#fff"/><circle cx="200" cy="56" r="4.5" fill="#111"/>`, emo(258, 40, '👆', 34)],
  sneak: () => [bg('#4c1d95', '#1e1b4b', 'stars', 'rgba(255,255,255,.06)'),
    ...[3, 4, 5].map((n, k) => rot(112 + k * 34, 92, -18 + k * 18, `<g ${shadow}><rect x="-24" y="-34" width="48" height="68" rx="8" fill="#fcd34d"/>${txt(0, -4, n, 28, '#3b2412')}</g>`)),
    emo(232, 60, '🦝', 64), emo(70, 54, '👮', 40), rot(250, 120, 30, `<g ${shadow}><rect x="-14" y="-20" width="28" height="40" rx="5" fill="#fcd34d" opacity=".7"/></g>`)],
  estate: () => [bg('#14532d', '#052e16', 'grid', 'rgba(255,255,255,.05)'),
    `<g ${shadow}><rect x="60" y="14" width="200" height="140" rx="6" fill="#e9f5ec"/></g><rect x="88" y="34" width="144" height="100" fill="#123a2a"/>`,
    ...['#8b5a2b', '#38bdf8', '#e879f9', '#f97316', '#ef4444', '#facc15', '#22c55e', '#2563eb'].map((c, k) => `<rect x="${92 + k * 18}" y="18" width="16" height="10" fill="${c}"/>`),
    `<rect x="132" y="58" width="22" height="22" fill="#16a34a"/><path d="M128 60 L143 46 L158 60Z" fill="#15803d"/><rect x="166" y="64" width="18" height="16" fill="#16a34a"/><path d="M163 66 L175 55 L187 66Z" fill="#15803d"/>`,
    die(108, 108, 4, -12, 26), die(212, 104, 3, 14, 26), txt(160, 112, '$', 22, '#facc15')],
  tapas: () => [bg('#9a3412', '#431407', 'diamonds', 'rgba(255,255,255,.07)'),
    ...[['🧆', -20], ['🍳', -8], ['🍟', 4], ['🍮', 16]].map(([e, d], k) => rot(82 + k * 52, 86, d, `<g ${shadow}><rect x="-26" y="-38" width="52" height="76" rx="8" fill="#fff7ed" stroke="${['#b45309', '#facc15', '#ef4444', '#f59e0b'][k]}" stroke-width="5"/>${emo(0, 0, e, 30)}</g>`)),
    emo(270, 40, '🫒', 26), emo(50, 140, '🐙', 26)],
  robots: () => [bg('#111827', '#374151', 'bricks', 'rgba(255,255,255,.05)'),
    `<g ${shadow}><rect x="132" y="30" width="56" height="40" rx="10" fill="#ef4444"/><circle cx="148" cy="48" r="6" fill="#fff"/><circle cx="172" cy="48" r="6" fill="#fff"/><rect x="124" y="74" width="72" height="52" rx="10" fill="#3b82f6"/>
      <rect x="104" y="80" width="16" height="40" rx="8" fill="#22c55e"/><rect x="200" y="80" width="16" height="40" rx="8" fill="#22c55e" opacity=".35"/><circle cx="138" cy="138" r="14" fill="#facc15"/><circle cx="182" cy="138" r="14" fill="#facc15"/></g>`,
    `<line x1="160" y1="30" x2="160" y2="14" stroke="#e879f9" stroke-width="4"/><circle cx="160" cy="12" r="6" fill="#e879f9"/>`, emo(240, 60, '⚡', 34), emo(76, 50, '🔧', 30)],
  colors: () => [bg('#e5484d', '#2f7bff', 'confetti', 'rgba(255,255,255,.15)', 40),
    ...[['#e5484d', '7', -24], ['#f5c518', '+2', -8], ['#2fb36b', '⇄', 8], ['#16161c', '✦', 24]].map(([c, v, d], k) => rot(100 + k * 40, 88, d, `<g ${shadow}><rect x="-28" y="-42" width="56" height="84" rx="8" fill="#fff"/><rect x="-24" y="-38" width="48" height="76" rx="6" fill="${c}"/><ellipse rx="18" ry="28" fill="#fff" transform="rotate(-20)"/>${txt(0, 1, v, 20, c === '#16161c' ? '#e5484d' : c)}</g>`))],

  parcheesi: () => [bg('#ff4d4d', '#ffb21e', 'checks', 'rgba(255,255,255,.10)'),
    rot(160, 78, 45, `<g ${shadow}><rect x="-52" y="-52" width="104" height="104" rx="8" fill="#fffaf0"/><rect x="-52" y="-52" width="46" height="46" rx="6" fill="#e11d2a"/><rect x="6" y="-52" width="46" height="46" rx="6" fill="#1d4ed8"/><rect x="-52" y="6" width="46" height="46" rx="6" fill="#16a34a"/><rect x="6" y="6" width="46" height="46" rx="6" fill="#f7c600"/><circle r="10" fill="#fff" stroke="#ddd"/></g>`),
    pawn(70, 120, 1.3, '#e11d2a'), pawn(250, 118, 1.3, '#1d4ed8'), die(226, 50, 5, 18, 34)],
  domino: () => [bg('#0f2b4c', '#1a8c8c', 'dots'),
    ...[[-30, 90, 72, [6, 6]], [10, 168, 82, [3, 5]], [-8, 245, 70, [1, 4]]].map(([d, x, y, [a, b]]) => rot(x, y, d, `<g ${shadow}><rect x="-26" y="-50" width="52" height="100" rx="8" fill="#fffdf6"/><line x1="-18" y1="0" x2="18" y2="0" stroke="#bbb" stroke-width="2"/>${PIPS[a].map(([p, q]) => `<circle cx="${p * 12}" cy="${-25 + q * 12}" r="4.5" fill="#1b1b2a"/>`).join('')}${PIPS[b].map(([p, q]) => `<circle cx="${p * 12}" cy="${25 + q * 12}" r="4.5" fill="#1b1b2a"/>`).join('')}</g>`))],
  chess: () => [bg('#2c1a5e', '#0c0a1d', 'checks', 'rgba(255,255,255,.07)'), glow(160, 70, 110, '#a78bfa'),
    txt(125, 78, '♚', 110, '#14121f', { extra: 'stroke="#c9b8ff" stroke-width="2"' }), txt(200, 82, '♞', 100, '#fff', { extra: 'stroke="#2c1a5e" stroke-width="2"' })],
  goose: () => [bg('#55c271', '#0e8f8f', 'waves'),
    `<path d="M160 74 m-90 0 a90 52 0 1 0 180 0 a70 40 0 1 0 -140 0 a48 26 0 1 0 96 0 a26 14 0 1 0 -52 0" fill="none" stroke="#fffaf0" stroke-width="16" stroke-linecap="round" ${shadow}/>`,
    `<path d="M160 74 m-90 0 a90 52 0 1 0 180 0 a70 40 0 1 0 -140 0 a48 26 0 1 0 96 0 a26 14 0 1 0 -52 0" fill="none" stroke="#f59e0b" stroke-width="16" stroke-dasharray="2 14" stroke-linecap="round"/>`,
    emo(160, 70, '🦆', 44), txt(268, 34, '63', 26, '#fff')],
  connect4: () => [bg('#1d4ed8', '#312e81', 'diamonds', 'rgba(255,255,255,.07)'),
    `<rect x="70" y="18" width="180" height="140" rx="14" fill="#2563eb" ${shadow}/>`,
    ...Array.from({ length: 24 }, (_, i) => { const c = i % 6, r = Math.floor(i / 6), v = '..R.Y.' + '.RYR..' + 'RYYRY.' + 'YRRYRY'; const k = v[r * 6 + c]; return `<circle cx="${92 + c * 27}" cy="${42 + r * 30}" r="11" fill="${k === 'R' ? '#ef4444' : k === 'Y' ? '#facc15' : '#0f1b4d'}"/>`; })],
  checkers: () => [bg('#b91c1c', '#3f0d12', 'checks', 'rgba(0,0,0,.18)'),
    disc(110, 98, 34, '#1b1b2a', '#55556a'), disc(110, 84, 34, '#1b1b2a', '#55556a'), disc(200, 92, 34, '#ef4444', '#7f1d1d'), disc(200, 78, 34, '#ef4444', '#7f1d1d'), txt(200, 77, '♛', 30, '#ffd84d')],
  reversi: () => [bg('#0f6b3a', '#063a20', 'grid', 'rgba(0,0,0,.25)'),
    disc(105, 70, 30, '#111'), disc(170, 70, 30, '#f8f8f8', '#bbb'), rot(232, 74, 0, `<g ${shadow}><ellipse rx="12" ry="30" fill="#111"/><ellipse cx="3" rx="12" ry="30" fill="#f8f8f8" stroke="#bbb"/></g>`), disc(140, 128, 26, '#111'), disc(200, 132, 26, '#f8f8f8', '#bbb')],
  battleship: () => [bg('#0b3b6f', '#0891b2', 'waves'),
    `<g ${shadow}><path d="M40 104 H230 L210 128 H62Z" fill="#64748b"/><rect x="100" y="84" width="70" height="20" fill="#94a3b8"/><rect x="120" y="66" width="24" height="18" fill="#cbd5e1"/><rect x="150" y="76" width="44" height="5" fill="#475569"/></g>`,
    `<g stroke="#ff3b4e" stroke-width="4" fill="none"><circle cx="248" cy="62" r="28"/><path d="M248 24V100M210 62H286"/></g>`, emo(80, 70, '💥', 30)],
  tictactoe: () => [bg('#ff5fa2', '#ff9a3c', 'plus'),
    `<g stroke="#fff" stroke-width="9" stroke-linecap="round"><path d="M135 22V150M185 22V150M90 64H230M90 110H230"/></g>`,
    `<g stroke="#2a1252" stroke-width="10" stroke-linecap="round"><path d="M100 30l22 22M122 30l-22 22M150 120l22 22M172 120l-22 22"/></g>`, `<circle cx="207" cy="42" r="14" fill="none" stroke="#fff7c2" stroke-width="9"/><circle cx="160" cy="87" r="14" fill="none" stroke="#fff7c2" stroke-width="9"/>`],
  mancala: () => [bg('#92400e', '#f59e0b', 'bricks', 'rgba(0,0,0,.12)'),
    `<rect x="30" y="34" width="260" height="104" rx="50" fill="#6b3410" ${shadow}/>`,
    ...[0, 1, 2, 3, 4, 5].flatMap(i => [`<circle cx="${82 + i * 31}" cy="62" r="13" fill="#3b1d08"/>`, `<circle cx="${82 + i * 31}" cy="110" r="13" fill="#3b1d08"/>`]),
    `<ellipse cx="50" cy="86" rx="14" ry="36" fill="#3b1d08"/><ellipse cx="270" cy="86" rx="14" ry="36" fill="#3b1d08"/>`,
    ...[[80, 60, '#22d3ee'], [86, 64, '#f472b6'], [113, 108, '#a3e635'], [176, 62, '#facc15'], [180, 58, '#22d3ee'], [238, 110, '#f472b6'], [268, 80, '#a3e635'], [272, 92, '#facc15'], [144, 112, '#22d3ee']].map(([x, y, c]) => stone(x, y, 5, c))],
  ur: () => [bg('#1e3a8a', '#0b1640', 'diamonds', 'rgba(250,204,21,.12)'),
    ...[0, 1, 2, 3, 6, 7].flatMap(c => [0, 1, 2].map(r => `<rect x="${48 + c * 34}" y="${30 + r * 34}" width="30" height="30" rx="3" fill="${(c === 0 && r !== 1) || (c === 3 && r === 1) || (c === 6 && r !== 1) ? '#facc15' : '#e7dcc0'}" ${shadow}/>`)),
    ...[4, 5].map(c => `<rect x="${48 + c * 34}" y="64" width="30" height="30" rx="3" fill="#e7dcc0" ${shadow}/>`),
    ...[[63, 45], [63, 113], [165, 79], [267, 45], [267, 113]].map(([x, y]) => star(x, y, 10, '#b91c1c')), stone(130, 82, 9, '#111'), stone(232, 48, 9, '#fff')],
  senet: () => [bg('#f2c77d', '#c2410c', 'tri', 'rgba(255,255,255,.12)'),
    ...Array.from({ length: 30 }, (_, i) => { const r = Math.floor(i / 10), c = i % 10; return `<rect x="${30 + c * 26}" y="${34 + r * 26}" width="24" height="24" rx="2" fill="${[14, 25, 26, 27].includes(i) ? '#7dd3fc' : '#fef3c7'}" stroke="#92400e"/>`; }),
    `<path d="M56 74 l8 -16 l8 16z" fill="#1e3a8a" ${shadow}/><path d="M160 48 l8 -16 l8 16z" fill="#1e3a8a" ${shadow}/>`, stone(120, 98, 8, '#b91c1c'), stone(220, 72, 8, '#b91c1c'),
    ...[0, 1, 2, 3].map(k => `<rect x="${96 + k * 34}" y="124" width="10" height="40" rx="5" fill="${k % 2 ? '#fff' : '#7c2d12'}" transform="rotate(${k * 9 - 12} ${101 + k * 34} 144)" ${shadow}/>`)],
  carrom: () => [bg('#fde68a', '#ea580c', 'rings', 'rgba(255,255,255,.18)'),
    rot(160, 86, 8, `<g ${shadow}><rect x="-70" y="-70" width="140" height="140" rx="6" fill="#7c2d12"/><rect x="-60" y="-60" width="120" height="120" fill="#fcd9a0"/>${[[-55, -55], [55, -55], [-55, 55], [55, 55]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#1b1b2a"/>`).join('')}<circle r="22" fill="none" stroke="#7c2d12" stroke-width="2"/></g>`),
    disc(160, 86, 8, '#e11d2a'), disc(144, 74, 8, '#111'), disc(176, 74, 8, '#fef3c7'), disc(176, 100, 8, '#111'), disc(144, 100, 8, '#fef3c7'), disc(130, 136, 11, '#e0f2fe')],
  morris: () => [bg('#4d7c0f', '#1a2e05', 'dots', 'rgba(255,255,255,.08)'),
    `<g fill="none" stroke="#fef3c7" stroke-width="4" ${shadow}><rect x="80" y="14" width="160" height="140"/><rect x="108" y="38" width="104" height="92"/><rect x="136" y="62" width="48" height="44"/><path d="M160 14V62M160 106V154M80 84H136M184 84H240"/></g>`,
    stone(80, 14, 11, '#fff'), stone(160, 14, 11, '#fff'), stone(240, 14, 11, '#fff'), stone(108, 130, 11, '#111'), stone(212, 84, 11, '#111'), stone(184, 106, 11, '#111')],
  gomoku: () => [bg('#e9d8a6', '#94a26b', 'grid', 'rgba(60,40,10,.18)'),
    `<g stroke="#6b4f1d" stroke-width="1.5" opacity=".7">${Array.from({ length: 9 }, (_, i) => `<path d="M${40 + i * 30} 10V170M40 ${10 + i * 20}H280"/>`).join('')}</g>`,
    ...[0, 1, 2, 3, 4].map(k => stone(70 + k * 30, 30 + k * 20, 11, '#111')), stone(130, 30, 11, '#fafafa'), stone(190, 50, 11, '#fafafa'), stone(220, 130, 11, '#fafafa'),
    `<path d="M58 22 L202 122" stroke="#ef4444" stroke-width="4" stroke-linecap="round" opacity=".8"/>`],
  dots: () => [bg('#efe7ff', '#a78bfa', 'dots', 'rgba(80,40,160,.12)'),
    `<rect x="100" y="40" width="40" height="40" fill="#fb7185" opacity=".8"/><rect x="180" y="80" width="40" height="40" fill="#38bdf8" opacity=".8"/>`,
    `<g stroke="#2e1065" stroke-width="5" stroke-linecap="round"><path d="M100 40H140V80H100Z"/><path d="M180 80H220V120H180Z"/><path d="M140 40H180M60 120H100V160"/></g>`,
    ...Array.from({ length: 20 }, (_, i) => `<circle cx="${60 + (i % 5) * 40}" cy="${40 + Math.floor(i / 5) * 40}" r="5" fill="#2e1065"/>`)],
  tower: () => [bg('#7dd3fc', '#fb923c', 'stripes', 'rgba(255,255,255,.12)'),
    ...Array.from({ length: 8 }, (_, r) => (r % 2 ? `<rect x="122" y="${150 - r * 17}" width="76" height="15" rx="2" fill="${r === 5 ? 'none' : '#e5b47b'}" stroke="#8a5a2b" stroke-width="1.5" ${shadow}/>` : [0, 1, 2].map(k => k === 1 && r === 4 ? '' : `<rect x="${124 + k * 25}" y="${150 - r * 17}" width="22" height="15" rx="2" fill="#d9a066" stroke="#8a5a2b" stroke-width="1.5"/>`).join(''))),
    rot(232, 70, -20, `<rect x="-38" y="-7" width="76" height="15" rx="2" fill="#f2c48d" stroke="#8a5a2b" stroke-width="1.5" ${shadow}/>`)],
  backgammon: () => [bg('#5f0f12', '#2a1407', 'dots', 'rgba(255,255,255,.06)'),
    `<rect x="24" y="12" width="272" height="160" rx="8" fill="#e9d5a8" ${shadow}/>`,
    ...Array.from({ length: 12 }, (_, i) => `<path d="M${30 + i * 22} 16 l11 62 l11 -62z" fill="${i % 2 ? '#7f1d1d' : '#1f2937'}"/><path d="M${30 + i * 22} 168 l11 -62 l11 62z" fill="${i % 2 ? '#1f2937' : '#7f1d1d'}"/>`),
    ...[0, 1, 2].map(k => disc(41, 30 + k * 20, 10, '#fafafa', '#aaa')), ...[0, 1, 2, 3].map(k => disc(261, 154 - k * 20, 10, '#1b1b2a', '#555')), die(150, 90, 6, -14, 30), die(186, 96, 3, 18, 30)],
  go: () => [bg('#f3c87a', '#c08a3e', 'grid', 'rgba(60,30,0,.25)'),
    ...[[100, 60, 1], [124, 60, 0], [124, 84, 1], [148, 84, 0], [148, 108, 1], [172, 84, 1], [172, 60, 0], [196, 108, 0], [100, 108, 0], [220, 60, 1]].map(([x, y, b]) => stone(x, y, 12, b ? '#111' : '#fafafa'))],
  nim: () => [bg('#134e4a', '#042f2e', 'stripes', 'rgba(255,255,255,.05)'),
    ...[1, 3, 5, 7].flatMap((n, r) => Array.from({ length: n }, (_, k) => { const x = 160 + (k - (n - 1) / 2) * 22, y = 28 + r * 34; return `<rect x="${x - 3}" y="${y - 14}" width="6" height="28" rx="2" fill="#f5deb3" ${shadow}/><ellipse cx="${x}" cy="${y - 15}" rx="4.5" ry="5.5" fill="#dc2626"/>`; }))],
  faces: () => [bg('#7e22ce', '#ec4899', 'confetti'),
    ...[[70, 60, '#f1c27d', '#7c2d12'], [130, 60, '#8d5524', '#111'], [190, 60, '#ffdbac', '#f59e0b'], [250, 60, '#c68642', '#1e3a8a'], [100, 118, '#ffdbac', '#b91c1c'], [160, 118, '#f1c27d', '#3f3f46'], [220, 118, '#8d5524', '#a16207']].map(([x, y, s, h]) => face2(x, y, 22, s, h)),
    `<g ${shadow}><circle cx="236" cy="124" r="26" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="6"/><path d="M255 143l22 22" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g>`],
  sticks: () => [bg('#fef08a', '#fde68a', 'dots', 'rgba(0,0,0,.05)'),
    ...[[40, 140, 270, 40, '#ef4444'], [60, 40, 280, 150, '#2563eb'], [30, 90, 290, 100, '#16a34a'], [100, 20, 200, 170, '#f59e0b'], [220, 20, 120, 170, '#7c3aed'], [50, 120, 260, 70, '#0ea5e9'], [80, 160, 250, 20, '#111']].map(([a, b, c, d, col]) => stick(a, b, c, d, col, 5))],
  cardhouse: () => [bg('#1e1b4b', '#0f172a', 'stars', 'rgba(255,255,255,.08)'), glow(160, 90, 120, '#6366f1', 0.4),
    ...[[0, 3], [1, 2], [2, 1]].flatMap(([row, n]) => Array.from({ length: n }, (_, k) => { const x = 160 + (k - (n - 1) / 2) * 52, y = 140 - row * 52; return back(x - 12, y, 18, ['#ef4444', '#2563eb', '#16a34a'][row], 0.62) + back(x + 12, y, -18, ['#ef4444', '#2563eb', '#16a34a'][row], 0.62); }))],
  blackjack: () => [bg('#065f46', '#022c22', 'diamonds', 'rgba(255,255,255,.05)'),
    card(128, 82, -12, 'A', 's', 1.25), card(184, 80, 10, 'K', 'h', 1.25), ...[0, 1, 2, 3].map(k => disc(258, 136 - k * 6, 18, '#e11d2a', '#fff')), txt(66, 64, '21', 42, '#facc15')],
  memory: () => [bg('#0d9488', '#1e40af', 'grid', 'rgba(255,255,255,.08)'),
    ...Array.from({ length: 8 }, (_, i) => { const x = 70 + (i % 4) * 60, y = 50 + Math.floor(i / 4) * 72; return i === 1 || i === 6 ? rot(x, y, 0, `<g transform="scale(.8)" ${shadow}><rect x="-27" y="-39" width="54" height="78" rx="6" fill="#fffdf6"/></g>`) + star(x, y, 18, '#f59e0b') : back(x, y, 0, '#4f46e5', 0.8); })],
  hilo: () => [bg('#f97316', '#b91c1c', 'zig'),
    card(160, 80, 0, '7', 'd', 1.35), `<path d="M80 92 l24 -40 l24 40z" fill="#4ade80" ${shadow}/><path d="M192 52 l24 40 l24 -40z" fill="#60a5fa" ${shadow}/>`],
  market: () => [bg('#facc15', '#65a30d', 'stripes', 'rgba(255,255,255,.15)'),
    ...[['🍅', -20, 110], ['🧀', 0, 160], ['🐟', 20, 210]].map(([e, d, x]) => rot(x, 82, d, `<g ${shadow}><rect x="-30" y="-42" width="60" height="84" rx="7" fill="#fffdf6"/></g>${emo(0, 0, e, 34)}`)),
    disc(60, 136, 16, '#fbbf24', '#b45309'), disc(268, 134, 16, '#fbbf24', '#b45309')],
  eights: () => [bg('#db2777', '#f59e0b', 'confetti'),
    card(100, 86, -24, '8', 'c'), card(140, 76, -8, '8', 'h'), card(180, 76, 8, '8', 's'), card(220, 86, 24, '8', 'd'), `<circle cx="160" cy="26" r="0"/>`],
  seven: () => [bg('#1e3a8a', '#9f1239', 'dots'),
    es(120, 82, -10, 7, 0, 1.2), es(180, 84, 12, 10, 1, 1.2), txt(256, 54, '7½', 40, '#facc15')],
  hearts: () => [bg('#fb7185', '#9f1239', 'diamonds', 'rgba(255,255,255,.1)'),
    txt(110, 80, '♥', 130, '#fff', { extra: `opacity=".9"` }), card(210, 82, 12, 'Q', 's', 1.3)],
  poker: () => [bg('#111827', '#064e3b', 'checks', 'rgba(255,255,255,.04)'),
    card(104, 86, -22, '10', 's'), card(134, 78, -11, 'J', 's'), card(164, 74, 0, 'Q', 's'), card(194, 78, 11, 'K', 's'), card(224, 86, 22, 'A', 's'),
    ...[0, 1, 2].map(k => disc(276, 142 - k * 6, 16, '#2563eb', '#fff')), ...[0, 1].map(k => disc(44, 142 - k * 6, 16, '#111', '#facc15'))],
  brisca: () => [bg('#15803d', '#0f766e', 'diamonds', 'rgba(255,255,255,.08)'),
    es(124, 84, -12, 1, 0, 1.25), es(190, 80, 10, 3, 1, 1.25), back(258, 92, 80, '#9a3412', 0.9)],
  tute: () => [bg('#7f1d1d', '#ca8a04', 'stars', 'rgba(255,255,255,.08)'),
    es(122, 82, -10, 12, 2, 1.25), es(186, 82, 10, 11, 2, 1.25), `<g ${shadow}><circle cx="258" cy="44" r="26" fill="#facc15"/></g>`, txt(258, 45, '40', 22, '#7f1d1d')],
  escoba: () => [bg('#fb923c', '#facc15', 'zig'),
    es(92, 88, -14, 7, 0, 1.1), es(146, 80, 0, 5, 3, 1.1), es(200, 88, 14, 3, 1, 1.1), `<g ${shadow}><circle cx="268" cy="46" r="26" fill="#7c2d12"/></g>`, txt(268, 47, '15', 22, '#fff'), emo(46, 40, '🧹', 34)],
  cinquillo: () => [bg('#4338ca', '#7e22ce', 'rings', 'rgba(255,255,255,.08)'),
    ...[3, 4, 5, 6, 7].map((r, k) => es(80 + k * 40, r === 5 ? 76 : 86, 0, r, 3, r === 5 ? 1.15 : 0.95))],
  burro: () => [bg('#a16207', '#ea580c', 'bricks', 'rgba(0,0,0,.1)'),
    ...'BURRO'.split('').map((ch, k) => tile(68 + k * 46, 40, 38, ch, k < 3 ? '#fff' : 'rgba(255,255,255,.35)', '#7c2d12', (k - 2) * 4)),
    ...[0, 1, 2, 3].map(s => es(106 + s * 36, 116, (s - 1.5) * 8, 12, s, 0.8))],
  chinchon: () => [bg('#16a34a', '#a3e635', 'stripes', 'rgba(255,255,255,.12)'),
    ...[4, 5, 6, 7].map((r, k) => es(106 + k * 36, 84 + Math.abs(k - 1.5) * 6, (k - 1.5) * 10, r, 1, 1.15)), txt(270, 34, '−10', 22, '#14532d')],
  yacht: () => [bg('#0ea5e9', '#1e3a8a', 'waves'),
    ...[[70, 70, -12], [120, 94, 8], [170, 66, 20], [220, 96, -8], [262, 64, 14]].map(([x, y, d]) => die(x, y, 6, d, 42))],
  pig: () => [bg('#f9a8d4', '#f472b6', 'dots', 'rgba(255,255,255,.25)'), emo(118, 78, '🐷', 76), die(214, 66, 1, -14, 44), die(260, 104, 6, 16, 40)],
  liar: () => [bg('#3b0764', '#1e1b4b', 'stars', 'rgba(255,255,255,.07)'),
    ...[[90, 80], [230, 80]].map(([x, y]) => `<g ${shadow}><path d="M${x - 34} ${y + 30} L${x - 24} ${y - 30} H${x + 24} L${x + 34} ${y + 30}Z" fill="#7c2d12"/><rect x="${x - 36}" y="${y + 26}" width="72" height="10" rx="4" fill="#5b1f0b"/></g>`),
    die(146, 120, 5, -12, 30), die(178, 126, 5, 16, 30), txt(160, 52, '?', 60, '#facc15')],
  snakes: () => [bg('#84cc16', '#eab308', 'checks', 'rgba(255,255,255,.14)'),
    `<g ${shadow}><path d="M70 150 L110 30 M100 150 L140 30" stroke="#92400e" stroke-width="7"/>${[0, 1, 2, 3, 4].map(k => `<path d="M${74 + k * 8} ${138 - k * 24} H${104 + k * 8}" stroke="#92400e" stroke-width="5"/>`).join('')}</g>`,
    `<path d="M180 30 C250 40 170 80 240 100 S200 150 260 160" fill="none" stroke="#15803d" stroke-width="18" stroke-linecap="round" ${shadow}/><path d="M180 30 C250 40 170 80 240 100 S200 150 260 160" fill="none" stroke="#4ade80" stroke-width="6" stroke-dasharray="4 10" stroke-linecap="round"/><circle cx="178" cy="30" r="12" fill="#15803d"/><circle cx="174" cy="27" r="2.5" fill="#fff"/>`],
  farkle: () => [bg('#dc2626', '#f97316', 'diamonds', 'rgba(255,255,255,.1)'),
    ...[[60, 60, 1, -20], [108, 104, 5, 14], [150, 52, 1, 30], [196, 108, 3, -8], [238, 60, 5, 22], [276, 112, 2, -30]].map(([x, y, n, d]) => die(x, y, n, d, 40))],
  shutbox: () => [bg('#78350f', '#451a03', 'bricks', 'rgba(255,255,255,.06)'),
    `<rect x="24" y="22" width="272" height="72" rx="6" fill="#14532d" ${shadow}/>`,
    ...Array.from({ length: 9 }, (_, i) => [2, 5, 7].includes(i) ? `<rect x="${32 + i * 29.5}" y="74" width="26" height="16" rx="2" fill="#d6a25e"/>` : `<g ${shadow}><rect x="${32 + i * 29.5}" y="28" width="26" height="58" rx="3" fill="#f2d4a0"/></g>${txt(45 + i * 29.5, 58, i + 1, 18, '#78350f')}`),
    die(136, 132, 4, -10, 36), die(184, 134, 5, 12, 36)],
  reflex: () => [bg('#052e16', '#000', 'rings', 'rgba(74,222,128,.08)'), glow(160, 82, 100, '#22c55e', 0.6),
    `<g ${shadow}><rect x="128" y="14" width="64" height="150" rx="18" fill="#1f2937"/><circle cx="160" cy="44" r="18" fill="#3f1d1d"/><circle cx="160" cy="88" r="18" fill="#3f3a1d"/><circle cx="160" cy="132" r="18" fill="#4ade80"/></g>`, glow(160, 132, 40, '#4ade80', 0.9),
    `<path d="M70 40 l-18 40 h18 l-10 34 l30 -44 h-18 l12 -30z" fill="#facc15" ${shadow}/><path d="M250 40 l-18 40 h18 l-10 34 l30 -44 h-18 l12 -30z" fill="#facc15" ${shadow}/>`],
  horses: () => [bg('#65a30d', '#14532d', 'stripes', 'rgba(255,255,255,.1)'),
    ...[0, 1, 2, 3].map(k => `<path d="M0 ${42 + k * 34}H320" stroke="rgba(255,255,255,.5)" stroke-width="2" stroke-dasharray="10 8"/>`),
    emo(220, 58, '🏇', 54), emo(140, 100, '🏇', 48), `<rect x="290" y="20" width="8" height="150" fill="#fff"/><rect x="290" y="20" width="8" height="150" fill="url(#chk)"/>`],
  rps: () => [bg('#0ea5e9', '#a855f7', 'confetti'), emo(76, 84, '✊', 62), emo(160, 74, '✋', 62), emo(244, 84, '✌️', 62)],
  chinos: () => [bg('#7c2d12', '#3b1306', 'bricks', 'rgba(255,255,255,.06)'), glow(160, 90, 120, '#f59e0b', 0.3),
    emo(90, 70, '✊', 60), emo(230, 70, '✊', 60), ...[[140, 120], [160, 128], [180, 118], [168, 108]].map(([x, y]) => `<g ${shadow}><ellipse cx="${x}" cy="${y}" rx="15" ry="7" fill="#d4a72c" stroke="#8a6d0f" stroke-width="2"/></g>`), txt(160, 40, '3?', 30, '#fde68a')],
  gobble: () => [bg('#06b6d4', '#c026d3', 'dots'),
    `<circle cx="160" cy="84" r="80" fill="#57d1ff" stroke="#ff3d7f" stroke-width="10" ${shadow}/>`,
    ...[[130, 60], [150, 92], [180, 70], [196, 104], [120, 110], [166, 120], [142, 38], [204, 50], [110, 80]].map(([x, y]) => ball(x, y, 8, '#fff')),
    ...[[60, 84, '#22c55e', 0], [260, 84, '#facc15', 180], [160, 172, '#ef4444', 270]].map(([x, y, c, d]) => rot(x, y, d, `<g ${shadow}><circle r="30" fill="${c}"/><path d="M8 -14 L32 -6 L32 6 L8 14Z" fill="#7a1131"/><circle cx="-2" cy="-16" r="8" fill="#fff"/><circle cx="1" cy="-16" r="3.5" fill="#111"/><circle cx="-2" cy="16" r="8" fill="#fff"/><circle cx="1" cy="16" r="3.5" fill="#111"/></g>`))],
  simon: () => [bg('#1e1b4b', '#000', 'rings', 'rgba(255,255,255,.05)'),
    ...[['#22c55e', 0], ['#ef4444', 1], ['#facc15', 2], ['#3b82f6', 3]].map(([c, k]) => { const a0 = k * 90 + 3, a1 = k * 90 + 87, r = 78, P = a => [160 + Math.cos(a * Math.PI / 180) * r, 84 + Math.sin(a * Math.PI / 180) * r]; const [x0, y0] = P(a0), [x1, y1] = P(a1); return `<path d="M160 84 L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${c}" opacity="${k === 1 ? 1 : 0.55}" ${shadow}/>`; }),
    glow(200, 110, 60, '#ef4444', 0.7), `<circle cx="160" cy="84" r="26" fill="#111"/>`, txt(160, 85, '7', 24, '#fff')],
  potato: () => [raysBg('#f97316', '#7f1d1d'), glow(160, 90, 110, '#fde047', 0.5),
    `<g ${shadow}><path d="M100 96 C96 56 150 40 196 54 C240 66 238 122 196 132 C150 142 104 132 100 96Z" fill="#b7793d"/><circle cx="140" cy="80" r="4" fill="#7c4a1d"/><circle cx="182" cy="70" r="3" fill="#7c4a1d"/><circle cx="196" cy="108" r="4" fill="#7c4a1d"/><circle cx="150" cy="114" r="3" fill="#7c4a1d"/></g>`,
    `<path d="M196 56 q14 -20 30 -22" stroke="#3a2a1a" stroke-width="4" fill="none"/>`, star(230, 32, 14, '#fde047'), emo(70, 46, '🔥', 30), emo(264, 118, '🔥', 26)],
  karaoke: () => [bg('#6d28d9', '#db2777', 'stars', 'rgba(255,255,255,.1)'),
    `<path d="M60 0 L120 200 H0 Z" fill="rgba(255,255,255,.08)"/><path d="M260 0 L320 200 H200 Z" fill="rgba(255,255,255,.08)"/>`, emo(160, 84, '🎤', 80), txt(82, 60, '♪', 44, '#fde047'), txt(244, 52, '♫', 44, '#67e8f9'), txt(250, 120, '♪', 30, '#fff')],
  bingo: () => [bg('#facc15', '#f97316', 'dots', 'rgba(255,255,255,.2)'),
    `<g ${shadow}><rect x="40" y="26" width="130" height="122" rx="10" fill="#fff"/></g>`, ...Array.from({ length: 16 }, (_, i) => { const x = 58 + (i % 4) * 31, y = 46 + Math.floor(i / 4) * 28; return txt(x, y, [7, 23, 41, 58, 12, 30, 44, 61, 3, 19, 52, 70, 9, 27, 38, 66][i], 13, '#7c2d12') + ([0, 5, 10, 15, 6].includes(i) ? `<circle cx="${x}" cy="${y}" r="11" fill="#ef4444" opacity=".55"/>` : ''); }),
    ...[[220, 56, '#2563eb', 42], [262, 104, '#16a34a', 17], [206, 122, '#dc2626', 75]].map(([x, y, c, n]) => ball(x, y, 24, c, `<circle cx="${x}" cy="${y}" r="13" fill="#fff"/>${txt(x, y + 1, n, 13, '#111')}`))],
  sketch: () => [bg('#fefce8', '#fde68a', 'grid', 'rgba(0,0,0,.05)'),
    `<path d="M70 120 C80 60 120 50 140 90 S190 140 200 70 S250 40 260 100" fill="none" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/><path d="M60 60 q30 -30 60 0 t60 0" fill="none" stroke="#3b82f6" stroke-width="6" stroke-linecap="round"/><circle cx="240" cy="50" r="18" fill="none" stroke="#16a34a" stroke-width="6"/>`,
    rot(220, 120, 35, `<g ${shadow}><rect x="-8" y="-50" width="16" height="80" fill="#facc15"/><path d="M-8 30 L0 48 L8 30Z" fill="#f5d0a9"/><path d="M-3 41 L0 48 L3 41Z" fill="#111"/><rect x="-8" y="-58" width="16" height="10" rx="3" fill="#f472b6"/></g>`), txt(110, 154, '?', 40, '#7c3aed')],
  blind: () => [bg('#1e3a8a', '#0f172a', 'zig', 'rgba(255,255,255,.06)'),
    `<path d="M60 130 C70 70 150 140 160 80 S250 60 240 130 S120 160 90 100" fill="none" stroke="#f472b6" stroke-width="6" stroke-linecap="round" opacity=".9"/>`, emo(160, 70, '🙈', 70), `<path d="M30 40 H290" stroke="#111" stroke-width="0"/>`],
  telephone: () => [bg('#14b8a6', '#15803d', 'waves'),
    bubble(70, 58, 84, 44, '#fff', emo(70, 58, '🐱', 26)), bubble(160, 92, 84, 44, '#fef08a', emo(160, 92, '🦆', 26)), bubble(250, 58, 84, 44, '#fecaca', emo(250, 58, '🍽️', 24)),
    `<path d="M112 70 q20 20 4 26 M206 86 q20 -10 8 -24" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="4 5"/>`],
  forehead: () => [bg('#9333ea', '#4f46e5', 'plus'),
    face2(160, 112, 44, '#f1c27d', '#3f1d0b'), rot(160, 40, 0, `<g ${shadow}><rect x="-44" y="-26" width="88" height="52" rx="8" fill="#111"/><rect x="-38" y="-20" width="76" height="40" rx="4" fill="#fef08a"/></g>`), txt(160, 41, '?', 30, '#4c1d95')],
  rounds: () => [bg('#e11d48', '#7c3aed', 'stripes', 'rgba(255,255,255,.08)'),
    ...[['1', '💬', 70], ['2', '🤫', 160], ['3', '🙆', 250]].map(([n, e, x]) => `<g ${shadow}><circle cx="${x}" cy="78" r="36" fill="#fff"/></g>${emo(x, 80, e, 36)}<circle cx="${x + 26}" cy="50" r="13" fill="#facc15"/>${txt(x + 26, 51, n, 15, '#7c2d12')}`), emo(160, 150, '⏳', 26)],
  wheel: () => [bg('#1e40af', '#0c1445', 'rings', 'rgba(255,255,255,.06)'),
    ...'ABCDEFGHIJLMNOPRSTUVZ'.split('').map((ch, k, a) => { const ang = -Math.PI / 2 + k / a.length * Math.PI * 2, x = 160 + Math.cos(ang) * 74, y = 86 + Math.sin(ang) * 66; const f = k < 6 ? '#22c55e' : k === 6 ? '#ef4444' : k === 7 ? '#facc15' : '#3b82f6'; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${f}" stroke="#fff" stroke-width="1.5"/>` + txt(x.toFixed(1), y.toFixed(1), ch, 11, '#fff'); }), txt(160, 86, 'H', 46, '#fff')],
  basta: () => [bg('#dc2626', '#7f1d1d', 'diamonds', 'rgba(255,255,255,.07)'),
    `<g ${shadow}><path d="M127 20 H193 L240 67 V113 L193 160 H127 L80 113 V67Z" fill="#fff"/><path d="M130 27 H190 L233 70 V110 L190 153 H130 L87 110 V70Z" fill="#dc2626"/></g>`, txt(160, 90, 'STOP', 30, '#fff'), tile(44, 46, 40, 'M', '#facc15', '#7f1d1d', -10), tile(278, 120, 40, 'P', '#fff', '#7f1d1d', 12)],
  secret: () => [bg('#064e3b', '#022c22', 'grid', 'rgba(255,255,255,.06)'),
    ...['', 'A', '', '', 'O'].map((ch, k) => tile(70 + k * 45, 70, 40, ch || '?', ch ? '#4ade80' : '#fff', ch ? '#064e3b' : '#94a3b8')), emo(160, 136, '🔒', 34)],
  bluff: () => [bg('#facc15', '#111', 'stripes', 'rgba(0,0,0,.12)', 90), emo(160, 80, '🎭', 96), txt(64, 40, '?', 40, '#111'), txt(260, 130, '!', 40, '#facc15')],
  phrases: () => [bg('#18181b', '#3f3f46', 'dots', 'rgba(255,255,255,.06)'),
    rot(118, 82, -8, `<g ${shadow}><rect x="-50" y="-62" width="100" height="124" rx="8" fill="#0a0a0a" stroke="#555"/></g><rect x="-32" y="-40" width="60" height="6" rx="3" fill="#fff"/><rect x="-32" y="-26" width="44" height="6" rx="3" fill="#fff"/><rect x="-32" y="-6" width="56" height="3" fill="#facc15"/>`),
    rot(206, 88, 10, `<g ${shadow}><rect x="-50" y="-62" width="100" height="124" rx="8" fill="#fff"/></g><rect x="-32" y="-40" width="52" height="6" rx="3" fill="#111"/><rect x="-32" y="-26" width="62" height="6" rx="3" fill="#111"/><rect x="-32" y="-12" width="30" height="6" rx="3" fill="#111"/>`)],
  bowling: () => [bg('#78350f', '#1c1917', 'stripes', 'rgba(255,255,255,.05)', 90),
    ...[[160, 40], [144, 52], [176, 52], [128, 64], [160, 64], [192, 64]].map(([x, y]) => `<g ${shadow}><path d="M${x} ${y - 22} c-8 0 -6 10 -4 14 c-6 6 -8 18 -2 26 h12 c6 -8 4 -20 -2 -26 c2 -4 4 -14 -4 -14z" fill="#fff"/><rect x="${x - 4}" y="${y - 10}" width="8" height="3" fill="#dc2626"/></g>`),
    ball(150, 130, 30, '#7c3aed', '<circle cx="142" cy="120" r="4" fill="#1e1b4b"/><circle cx="154" cy="116" r="4" fill="#1e1b4b"/><circle cx="150" cy="128" r="4" fill="#1e1b4b"/>')],
  pool: () => [bg('#047857', '#064e3b', 'diamonds', 'rgba(0,0,0,.12)'),
    ...[[0, 0, 1], [1, -1, 9], [1, 1, 3], [2, -2, 12], [2, 0, 8], [2, 2, 5], [3, -1, 14], [3, 1, 6], [3, -3, 2], [3, 3, 11]].map(([r, k, n]) => poolBall(200 + r * 22, 80 + k * 12.5, n, 12.5)),
    poolBall(84, 96, 0, 13), stick(20, 120, 68, 102, '#c08a4a', 7), stick(-10, 132, 20, 120, '#3a1d0b', 9)],
  pingpong: () => [bg('#1d4ed8', '#0b2e8a', 'grid', 'rgba(255,255,255,.06)'),
    `<path d="M160 0 V200" stroke="#fff" stroke-width="4"/>`, rot(100, 84, -30, `<g ${shadow}><circle r="38" fill="#dc2626" stroke="#111" stroke-width="5"/><rect x="-8" y="34" width="16" height="44" rx="5" fill="#a16207"/></g>`),
    rot(226, 90, 26, `<g ${shadow}><circle r="38" fill="#111" stroke="#333" stroke-width="5"/><rect x="-8" y="34" width="16" height="44" rx="5" fill="#a16207"/></g>`), ball(166, 44, 10, '#fff7ed')],
  darts: () => [bg('#111827', '#3f0d12', 'rings', 'rgba(255,255,255,.04)'),
    `<g ${shadow}><circle cx="150" cy="84" r="72" fill="#111"/>${Array.from({ length: 20 }, (_, k) => { const a0 = k * 18 - 9, a1 = a0 + 18, P = (a, r) => [150 + Math.cos(a * Math.PI / 180) * r, 84 + Math.sin(a * Math.PI / 180) * r]; const [x0, y0] = P(a0, 62), [x1, y1] = P(a1, 62); return `<path d="M150 84 L${x0.toFixed(1)} ${y0.toFixed(1)} A62 62 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${k % 2 ? '#f5e6c8' : '#1b1b1b'}"/>`; }).join('')}<circle cx="150" cy="84" r="62" fill="none" stroke="#dc2626" stroke-width="5" stroke-dasharray="19.5 19.5"/><circle cx="150" cy="84" r="36" fill="none" stroke="#16a34a" stroke-width="4" stroke-dasharray="11.3 11.3"/><circle cx="150" cy="84" r="8" fill="#16a34a"/><circle cx="150" cy="84" r="4" fill="#dc2626"/></g>`,
    rot(176, 70, -35, `<g ${shadow}><rect x="0" y="-2.5" width="70" height="5" fill="#94a3b8"/><path d="M60 -12 L84 0 L60 12Z" fill="#facc15"/><path d="M0 -2 L-10 0 L0 2Z" fill="#555"/></g>`)],
  penalty: () => [bg('#15803d', '#166534', 'stripes', 'rgba(255,255,255,.08)', 90),
    `<g ${shadow}><path d="M60 30 H260 V130" fill="none" stroke="#fff" stroke-width="7"/><path d="M60 30 V130" stroke="#fff" stroke-width="7"/></g>`, `<path d="M66 36 H254 V128 H66Z" fill="url(#net)" opacity=".6"/>`,
    `<g stroke="rgba(255,255,255,.45)" stroke-width="1.5">${Array.from({ length: 12 }, (_, k) => `<path d="M${66 + k * 16} 36 V128"/>`).join('')}${Array.from({ length: 6 }, (_, k) => `<path d="M66 ${36 + k * 16} H254"/>`).join('')}</g>`,
    ball(214, 62, 22, '#fff', '<path d="M214 52 l9 6 -3 10 h-12 l-3 -10z" fill="#111"/>')],
  hockey: () => [bg('#e0f2fe', '#a5b4fc', 'dots', 'rgba(30,64,175,.12)'),
    `<path d="M0 100 H320" stroke="#ef4444" stroke-width="5"/><circle cx="160" cy="100" r="40" fill="none" stroke="#ef4444" stroke-width="5"/>`, glow(160, 90, 60, '#22d3ee', 0.5),
    `<g ${shadow}><circle cx="86" cy="80" r="30" fill="#2563eb"/><circle cx="86" cy="80" r="14" fill="#1e3a8a"/><circle cx="244" cy="110" r="30" fill="#ef4444"/><circle cx="244" cy="110" r="14" fill="#991b1b"/><ellipse cx="164" cy="96" rx="16" ry="8" fill="#111"/></g>`],
  hoops: () => [bg('#ea580c', '#7c2d12', 'bricks', 'rgba(0,0,0,.1)'),
    `<g ${shadow}><rect x="160" y="12" width="120" height="78" rx="4" fill="#fff"/><rect x="198" y="38" width="44" height="32" fill="none" stroke="#ef4444" stroke-width="4"/></g>`,
    `<ellipse cx="220" cy="90" rx="30" ry="7" fill="none" stroke="#ef4444" stroke-width="5"/><path d="M192 92 L200 126 H240 L248 92" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>`,
    ball(96, 70, 32, '#f97316', '<path d="M64 70 H128 M96 38 V102 M74 46 Q96 70 74 94 M118 46 Q96 70 118 94" stroke="#7c2d12" stroke-width="3" fill="none"/>')],
  golf: () => [bg('#4ade80', '#15803d', 'waves', 'rgba(255,255,255,.12)'),
    `<ellipse cx="200" cy="128" rx="90" ry="26" fill="#86efac"/><ellipse cx="214" cy="128" rx="12" ry="5" fill="#14532d"/>`, `<path d="M214 128 V30" stroke="#f5f5f5" stroke-width="4"/><path d="M214 30 L260 44 L214 58Z" fill="#ef4444" ${shadow}/>`,
    ball(100, 120, 14, '#fff', '<circle cx="96" cy="118" r="1.5" fill="#ccc"/><circle cx="104" cy="122" r="1.5" fill="#ccc"/><circle cx="100" cy="126" r="1.5" fill="#ccc"/>'), `<path d="M104 120 Q150 60 208 124" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 6"/>`],
  archery: () => [bg('#166534', '#052e16', 'tri', 'rgba(255,255,255,.05)'),
    `<g ${shadow}>${[['#fff', 70], ['#111', 58], ['#2563eb', 46], ['#dc2626', 34], ['#facc15', 20]].map(([c, r]) => `<circle cx="170" cy="84" r="${r}" fill="${c}"/>`).join('')}</g>`,
    rot(172, 82, -150, `<g ${shadow}><rect x="0" y="-2" width="120" height="4" fill="#a16207"/><path d="M100 -8 L122 0 L100 8 L106 0Z" fill="#ef4444"/></g>`)],
  bocce: () => [bg('#fcd34d', '#d97706', 'dots', 'rgba(120,53,15,.12)'),
    ball(100, 92, 30, '#dc2626', '<path d="M74 80 Q100 100 126 80" stroke="#7f1d1d" stroke-width="3" fill="none"/>'), ball(214, 100, 30, '#16a34a', '<path d="M188 88 Q214 108 240 88" stroke="#14532d" stroke-width="3" fill="none"/>'), ball(160, 58, 11, '#fffbeb'), ball(246, 46, 26, '#dc2626')],
  marbles: () => [bg('#a7784c', '#6b4423', 'dots', 'rgba(0,0,0,.12)'),
    `<ellipse cx="236" cy="68" rx="30" ry="14" fill="#2a170a"/>`,
    ...[[80, 110, '#ef4444'], [130, 80, '#3b82f6'], [184, 118, '#22c55e'], [110, 140, '#facc15'], [214, 76, '#a855f7']].map(([x, y, c]) => ball(x, y, 16, c, `<path d="M${x - 10} ${y + 4} Q${x} ${y - 10} ${x + 10} ${y + 2}" stroke="rgba(255,255,255,.8)" stroke-width="3" fill="none"/>`)),
    `<path d="M20 170 H300" stroke="#f4ead8" stroke-width="4" stroke-dasharray="14 8"/>`],
  frog: () => [bg('#a16207', '#451a03', 'bricks', 'rgba(0,0,0,.15)'),
    `<rect x="40" y="40" width="240" height="120" rx="8" fill="#7c3f12" ${shadow}/>`, ...[[80, 80], [240, 80], [80, 130], [240, 130], [160, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#2a1306"/>`),
    emo(160, 76, '🐸', 60), ...[[106, 50], [216, 120], [130, 150]].map(([x, y]) => `<g ${shadow}><ellipse cx="${x}" cy="${y}" rx="13" ry="6" fill="#d4a72c" stroke="#8a6d0f" stroke-width="2"/></g>`)],
  peg: () => [bg('#c2410c', '#7c2d12', 'dots', 'rgba(255,255,255,.08)'),
    `<circle cx="160" cy="86" r="82" fill="#e8b67a" ${shadow}/>`,
    ...Array.from({ length: 49 }, (_, i) => { const c = i % 7, r = Math.floor(i / 7); if ((c < 2 || c > 4) && (r < 2 || r > 4)) return ''; const x = 160 + (c - 3) * 20, y = 86 + (r - 3) * 20; return i === 24 ? `<circle cx="${x}" cy="${y}" r="6" fill="#6b3410"/>` : stone(x, y, 7, '#2563eb'); })],
  codebreak: () => [bg('#0f172a', '#312e81', 'grid', 'rgba(255,255,255,.05)'),
    `<rect x="70" y="16" width="180" height="150" rx="12" fill="#1e293b" ${shadow}/>`,
    ...[['#ef4444', '#facc15', '#22c55e', '#3b82f6'], ['#3b82f6', '#ef4444', '#a855f7', '#facc15'], ['#facc15', '#ef4444', '#3b82f6', '#22c55e']].flatMap((row, r) => row.map((c, k) => stone(96 + k * 30, 42 + r * 44, 10, c)).concat([0, 1, 2, 3].map(k => `<circle cx="${222 + (k % 2) * 10}" cy="${36 + r * 44 + Math.floor(k / 2) * 10}" r="3.5" fill="${k < r + 1 ? '#fff' : k < 3 ? '#111' : '#475569'}"/>`)))],
  fifteen: () => [bg('#38bdf8', '#1d4ed8', 'plus', 'rgba(255,255,255,.1)'),
    `<rect x="92" y="10" width="136" height="136" rx="10" fill="#1e3a8a" ${shadow}/>`,
    ...Array.from({ length: 15 }, (_, i) => tile(115 + (i % 4) * 30, 33 + Math.floor(i / 4) * 30, 27, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14][i], i % 2 ? '#fde68a' : '#fff', '#1e3a8a'))],
  mines: () => [bg('#64748b', '#1e293b', 'grid', 'rgba(255,255,255,.06)'),
    ...Array.from({ length: 24 }, (_, i) => { const x = 64 + (i % 8) * 25, y = 26 + Math.floor(i / 8) * 25, open = [9, 10, 11, 17, 18, 19, 13].includes(i); return `<rect x="${x}" y="${y}" width="23" height="23" rx="3" fill="${open ? '#e2e8f0' : '#94a3b8'}" ${open ? '' : shadow}/>` + (i === 10 ? txt(x + 11.5, y + 12, '2', 14, '#16a34a') : i === 18 ? txt(x + 11.5, y + 12, '1', 14, '#2563eb') : ''); }),
    emo(246, 120, '💣', 40), emo(102, 124, '🚩', 32)],
};
// a background with rays from the middle (potato), added here to keep the table above readable
const raysBg = (a, b) => { const id = 'g' + (++uid); let r = ''; for (let k = 0; k < 16; k++) { const a0 = k * 22.5, a1 = a0 + 11, P = ang => [160 + Math.cos(ang * Math.PI / 180) * 400, 90 + Math.sin(ang * Math.PI / 180) * 400]; const [x0, y0] = P(a0), [x1, y1] = P(a1); r += `<path d="M160 90 L${x0.toFixed(0)} ${y0.toFixed(0)} L${x1.toFixed(0)} ${y1.toFixed(0)}Z" fill="rgba(255,255,255,.09)"/>`; } return { defs: `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`, body: `<rect width="320" height="200" fill="url(#${id})"/>${r}` }; };

const cache = {};
export function cover(key) {
  if (cache[key]) return cache[key];
  const make = C[key]; if (!make) return null;
  uid = 0;
  const parts = make();
  const first = parts[0], defs = typeof first === 'object' ? first.defs : '', rest = typeof first === 'object' ? [first.body, ...parts.slice(1)] : parts;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200"><defs><filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".35"/></filter><pattern id="chk" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#111"/><rect x="4" y="4" width="4" height="4" fill="#111"/></pattern>${defs}</defs>${rest.join('')}</svg>`;
  return cache[key] = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}
export const hasCover = key => !!C[key];
