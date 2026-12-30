// Original avatars: little people built from mix-and-match face parts (head, hair, eyes, brows, nose, mouth,
// glasses, beard) with soft shading, drawn as SVG on a round colour badge.
// Players store a short id ('a00'…'a35'); bots use 'bot'. Old emoji avatars map to one of these.

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f).toString(16).padStart(2, '0')).join('');
};
const sym = s => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;

const SKIN = ['#fbe0cc', '#f3c7a5', '#e5aa80', '#c98a5c', '#9c6542', '#6e4430'];
const HAIR = { k: '#2a2220', d: '#4a3024', b: '#7b4a2a', y: '#e8bb5c', r: '#c75a28', g: '#bdbcc2', p: '#e86aa6', u: '#4f7be8', w: '#f2efe8' };
const INK = '#2a1f1c';

// ---------- heads ----------
const HEAD = {
  round: '<ellipse cx="50" cy="48" rx="22" ry="24"/>',
  oval: '<ellipse cx="50" cy="48" rx="20" ry="26"/>',
  square: '<rect x="28" y="23" width="44" height="50" rx="17"/>',
  wide: '<ellipse cx="50" cy="49" rx="24" ry="23"/>',
};

// ---------- hair: [behind the head, over the head] ----------
function hair(kind, c) {
  const h = (d, f = 'url(#h)') => `<path d="${d}" fill="${f}"/>`;
  const curls = (n, r, cy, ry, rad) => Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (1 + i / (n - 1)); return `<circle cx="${(50 + Math.cos(a) * rad).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="${r}" fill="url(#h)"/>`;
  }).join('');
  switch (kind) {
    case 'short': return ['', h('M27 46 Q24 21 50 19 Q76 21 73 46 Q71 33 61 30 Q50 35 39 30 Q30 34 27 46Z')];
    case 'side': return ['', h('M27 49 Q23 19 50 18 Q77 19 73 49 Q72 33 66 29 Q53 37 34 28 Q29 36 27 49Z') + `<path d="M36 27 Q46 33 62 29" stroke="${shade(c, -0.3)}" stroke-width="1.2" fill="none" opacity=".6"/>`];
    case 'spiky': return ['', h('M27 47 L25 31 L31 27 L31 16 L39 22 L43 11 L50 19 L57 10 L61 21 L68 15 L68 26 L75 31 L73 47 Q69 33 50 32 Q31 33 27 47Z')];
    case 'curly': return [curls(9, 8, 44, 24, 25), curls(7, 7.5, 40, 18, 18)];
    case 'afro': return [`<circle cx="50" cy="38" r="31" fill="url(#h)"/>`, curls(7, 7, 34, 10, 18)];
    case 'bob': return [h('M24 44 Q21 72 31 72 L69 72 Q79 72 76 44Z'), h('M26 56 Q21 17 50 17 Q79 17 74 56 L70 57 Q70 34 63 30 Q50 39 36 30 Q30 36 30 57Z')];
    case 'long': return [h('M23 42 Q19 84 31 90 L69 90 Q81 84 77 42Z'), h('M27 52 Q22 17 50 17 Q78 17 73 52 Q72 33 66 29 Q52 38 33 29 Q29 38 27 52Z')];
    case 'wavy': return [h('M23 42 Q16 62 24 72 Q18 82 30 88 L70 88 Q82 82 76 72 Q84 62 77 42Z'), h('M27 50 Q22 17 50 17 Q78 17 73 50 Q70 36 62 33 Q56 29 50 33 Q44 29 38 33 Q30 36 27 50Z')];
    case 'pony': return [h('M70 30 Q88 34 84 58 Q82 70 76 74 Q80 56 72 44Z'), h('M27 46 Q24 19 50 18 Q76 19 73 46 Q71 33 61 30 Q50 35 39 30 Q30 34 27 46Z') + `<circle cx="72" cy="31" r="3.5" fill="#e5484d"/>`];
    case 'buns': return [`<circle cx="32" cy="22" r="9" fill="url(#h)"/><circle cx="68" cy="22" r="9" fill="url(#h)"/>`, h('M27 47 Q24 20 50 19 Q76 20 73 47 Q71 33 61 30 Q50 35 39 30 Q30 34 27 47Z')];
    case 'mohawk': return ['', h('M43 31 Q41 10 50 7 Q59 10 57 31 Q50 28 43 31Z') + sym(`<path d="M27 50 Q26 40 29 34 Q30 42 31 50Z" fill="url(#h)" opacity=".55"/>`)];
    case 'bald': return ['', sym(`<path d="M27.5 54 Q26 43 30 37 Q31 46 32 54Z" fill="url(#h)"/>`)];
    case 'cap': return ['', `<path d="M27 42 Q26 17 50 17 Q74 17 73 42Z" fill="url(#cap)"/><path d="M27 41 Q50 36 73 41 L73 44 Q50 39 27 44Z" fill="${shade(c, -0.35)}"/><path d="M50 40 Q80 37 88 45 Q72 47 50 44Z" fill="${shade(c, -0.2)}"/><circle cx="50" cy="18" r="2.2" fill="${shade(c, -0.3)}"/>`];
    case 'beanie': return ['', `<path d="M26 44 Q24 14 50 14 Q76 14 74 44Z" fill="url(#cap)"/><rect x="25" y="38" width="50" height="8" rx="4" fill="${shade(c, -0.25)}"/><circle cx="50" cy="12" r="5" fill="#fff"/>`];
    default: return ['', ''];
  }
}

// ---------- face parts ----------
function eyes(kind, y) {
  return sym((() => {
    const x = 41;
    switch (kind) {
      case 'smile': return `<path d="M${x - 3.5} ${y + 1} Q${x} ${y - 3} ${x + 3.5} ${y + 1}" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      case 'lash': return `<ellipse cx="${x}" cy="${y}" rx="2.7" ry="3.6" fill="${INK}"/><circle cx="${x + 0.9}" cy="${y - 1.2}" r="1" fill="#fff"/><path d="M${x - 3} ${y - 3} L${x - 5} ${y - 5}" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`;
      case 'wide': return `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="4.6" fill="#fff"/><circle cx="${x + 0.4}" cy="${y + 0.3}" r="2.6" fill="${INK}"/><circle cx="${x + 1.3}" cy="${y - 0.8}" r=".9" fill="#fff"/>`;
      case 'sleepy': return `<path d="M${x - 3.5} ${y} Q${x} ${y + 3} ${x + 3.5} ${y}" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      default: return `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="3.4" fill="${INK}"/><circle cx="${x + 0.9}" cy="${y - 1.2}" r="1" fill="#fff"/>`;
    }
  })());
}
function brows(kind, y, c) {
  const k = `stroke="${c}" stroke-linecap="round" fill="none"`;
  switch (kind) {
    case 'thick': return sym(`<path d="M36 ${y} Q41 ${y - 2.5} 46 ${y - 0.5}" ${k} stroke-width="2.8"/>`);
    case 'up': return sym(`<path d="M36.5 ${y + 0.5} Q41 ${y - 3.5} 45.5 ${y - 1.5}" ${k} stroke-width="1.8"/>`);
    case 'flat': return sym(`<path d="M36.5 ${y - 1} L45.5 ${y - 1}" ${k} stroke-width="2.2"/>`);
    default: return sym(`<path d="M36.5 ${y} Q41 ${y - 2.2} 45.5 ${y - 0.5}" ${k} stroke-width="1.8"/>`);
  }
}
function nose(kind, y, skin) {
  const d = shade(skin, -0.22);
  switch (kind) {
    case 'dot': return `<ellipse cx="50" cy="${y}" rx="2.4" ry="1.8" fill="${d}"/>`;
    case 'big': return `<path d="M47 ${y - 4} Q46 ${y + 2} 50 ${y + 2.5} Q54 ${y + 2} 53 ${y - 4}" stroke="${d}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    default: return `<path d="M50.5 ${y - 4} Q52.5 ${y + 1} 49.5 ${y + 1.5}" stroke="${d}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  }
}
function mouth(kind, y) {
  const k = `stroke="${INK}" stroke-width="1.7" fill="none" stroke-linecap="round"`;
  switch (kind) {
    case 'grin': return `<path d="M43.5 ${y - 1} Q50 ${y + 7} 56.5 ${y - 1}Z" fill="#7a2230"/><path d="M45 ${y - 0.6} H55 Q54.6 ${y + 1.6} 50 ${y + 1.8} Q45.4 ${y + 1.6} 45 ${y - 0.6}Z" fill="#fff"/><path d="M47 ${y + 3.4} Q50 ${y + 5.6} 53 ${y + 3.4}" fill="#ff8a9a"/>`;
    case 'open': return `<ellipse cx="50" cy="${y + 1}" rx="3.4" ry="3" fill="#7a2230"/>`;
    case 'smirk': return `<path d="M45 ${y + 1} Q51 ${y + 3} 55.5 ${y - 1.5}" ${k}/>`;
    case 'small': return `<path d="M47 ${y} Q50 ${y + 2.2} 53 ${y}" ${k}/>`;
    case 'lips': return `<path d="M45 ${y} Q50 ${y + 4.5} 55 ${y} Q50 ${y + 1} 45 ${y}Z" fill="#d9536b"/>`;
    default: return `<path d="M44.5 ${y - 0.5} Q50 ${y + 4.5} 55.5 ${y - 0.5}" ${k}/>`;
  }
}
function extra(kind, c) {
  switch (kind) {
    case 'glasses': return `<g fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="1.6"><circle cx="41" cy="50" r="6"/><circle cx="59" cy="50" r="6"/></g><path d="M47 50 H53 M35 49 L29 47 M65 49 L71 47" stroke="${INK}" stroke-width="1.6"/>`;
    case 'square': return `<g fill="rgba(255,255,255,.18)" stroke="#c43c48" stroke-width="1.8"><rect x="34" y="45" width="13" height="10" rx="3"/><rect x="53" y="45" width="13" height="10" rx="3"/></g><path d="M47 49.5 H53" stroke="#c43c48" stroke-width="1.8"/>`;
    case 'shades': return `<path d="M33 46 H67 V50 Q66 57 58 57 Q53 57 52 50 H48 Q47 57 42 57 Q34 57 33 50Z" fill="#1b1b22"/><path d="M36 48 L40 48" stroke="#fff" stroke-width="1.2" opacity=".6"/>`;
    case 'beard': return `<path d="M29 54 Q30 74 50 76 Q70 74 71 54 Q68 64 60 66 Q50 61 40 66 Q32 64 29 54Z" fill="url(#h)"/>`;
    case 'stache': return `<path d="M43 61 Q47 58 50 60.5 Q53 58 57 61 Q54 63 50 62 Q46 63 43 61Z" fill="url(#h)"/>`;
    case 'freckles': return sym(`<circle cx="36" cy="57" r=".8" fill="#b9714a"/><circle cx="38.5" cy="59" r=".8" fill="#b9714a"/><circle cx="34.5" cy="59.5" r=".8" fill="#b9714a"/>`);
    case 'mole': return `<circle cx="58" cy="63" r=".9" fill="#5a3a2a"/>`;
    case 'earring': return `<circle cx="27.5" cy="60" r="1.8" fill="#f2c94c"/>`;
    default: return '';
  }
}

// [skin, head, hair, hairColour, eyes, brows, nose, mouth, extra, shirt, badge]
const LIST = [
  [1, 'round', 'side', 'd', 'dot', 'arc', 'curve', 'smile', '', '#e5484d', '#ffd6a5'],
  [0, 'oval', 'long', 'y', 'lash', 'up', 'dot', 'lips', '', '#4f7be8', '#c6f0e0'],
  [3, 'square', 'short', 'k', 'dot', 'thick', 'big', 'grin', '', '#2fb67a', '#cfe0ff'],
  [4, 'round', 'afro', 'k', 'smile', 'arc', 'dot', 'grin', 'earring', '#f2a23a', '#e9d4ff'],
  [2, 'wide', 'bald', 'g', 'dot', 'flat', 'big', 'smile', 'glasses', '#6b5bd6', '#ffe08a'],
  [0, 'round', 'bob', 'r', 'wide', 'arc', 'dot', 'small', 'freckles', '#16a3a3', '#ffd0dc'],
  [5, 'oval', 'short', 'k', 'dot', 'thick', 'curve', 'smirk', 'beard', '#3b3b46', '#bfe8ff'],
  [1, 'round', 'pony', 'b', 'lash', 'arc', 'dot', 'smile', '', '#ff6b9a', '#d2f5c8'],
  [2, 'square', 'spiky', 'u', 'wide', 'up', 'curve', 'grin', '', '#f2c94c', '#ffd6a5'],
  [3, 'round', 'buns', 'k', 'smile', 'arc', 'dot', 'open', '', '#9b59d0', '#c9f1ee'],
  [0, 'wide', 'cap', '#e5484d', 'dot', 'arc', 'curve', 'grin', '', '#2d6cdf', '#fff0a8'],
  [4, 'oval', 'wavy', 'd', 'lash', 'up', 'dot', 'lips', '', '#e5484d', '#d8d0ff'],
  [1, 'round', 'curly', 'r', 'dot', 'arc', 'dot', 'smile', 'glasses', '#2fb67a', '#ffd3c2'],
  [2, 'square', 'mohawk', 'p', 'wide', 'thick', 'big', 'smirk', 'earring', '#1f1f28', '#c6ecff'],
  [5, 'round', 'beanie', '#f2a23a', 'smile', 'arc', 'dot', 'grin', '', '#4f7be8', '#d6f5d0'],
  [0, 'oval', 'side', 'y', 'dot', 'up', 'curve', 'small', 'square', '#16a3a3', '#ffe3b0'],
  [3, 'wide', 'long', 'k', 'lash', 'arc', 'dot', 'smile', 'mole', '#f2c94c', '#e2d6ff'],
  [1, 'square', 'short', 'g', 'sleepy', 'flat', 'big', 'smile', 'stache', '#7a5a3a', '#cfe8ff'],
  [2, 'round', 'bob', 'k', 'dot', 'arc', 'dot', 'grin', '', '#ff6b9a', '#c8f2dc'],
  [4, 'oval', 'spiky', 'k', 'dot', 'thick', 'curve', 'grin', '', '#e5484d', '#ffe9a0'],
  [0, 'round', 'curly', 'y', 'wide', 'up', 'dot', 'open', 'freckles', '#9b59d0', '#c4ecff'],
  [5, 'wide', 'bald', 'k', 'smile', 'thick', 'big', 'grin', 'beard', '#2fb67a', '#ffd6c8'],
  [2, 'oval', 'pony', 'k', 'lash', 'arc', 'dot', 'smile', 'square', '#4f7be8', '#fff0b8'],
  [1, 'round', 'cap', '#2fb67a', 'dot', 'arc', 'curve', 'smirk', '', '#f2a23a', '#e0d4ff'],
  [3, 'square', 'wavy', 'r', 'dot', 'up', 'dot', 'lips', 'earring', '#16a3a3', '#ffd2dd'],
  [0, 'wide', 'short', 'b', 'smile', 'arc', 'dot', 'grin', '', '#3b3b46', '#d0f2c4'],
  [4, 'round', 'buns', 'p', 'wide', 'arc', 'dot', 'smile', '', '#f2c94c', '#cde4ff'],
  [2, 'oval', 'side', 'g', 'dot', 'flat', 'big', 'smile', 'glasses', '#7a5a3a', '#ffe4b5'],
  [5, 'round', 'long', 'd', 'lash', 'arc', 'dot', 'grin', '', '#ff6b9a', '#c9f0ea'],
  [1, 'square', 'mohawk', 'r', 'dot', 'thick', 'curve', 'grin', 'shades', '#1f1f28', '#ffd6a5'],
  [3, 'round', 'afro', 'd', 'dot', 'up', 'dot', 'smile', 'glasses', '#e5484d', '#d6ecff'],
  [0, 'oval', 'beanie', '#4f7be8', 'sleepy', 'arc', 'dot', 'small', 'freckles', '#f2a23a', '#e8d8ff'],
  [2, 'wide', 'spiky', 'y', 'smile', 'up', 'curve', 'open', '', '#2d6cdf', '#d4f5d6'],
  [4, 'square', 'bob', 'w', 'dot', 'arc', 'dot', 'lips', 'square', '#9b59d0', '#ffe7a8'],
  [1, 'round', 'short', 'k', 'dot', 'thick', 'curve', 'smile', 'stache', '#16a3a3', '#ffd0d8'],
  [3, 'oval', 'curly', 'k', 'lash', 'arc', 'dot', 'grin', '', '#2fb67a', '#cfe6ff'],
];
export const AVATAR_IDS = LIST.map((_, i) => 'a' + String(i).padStart(2, '0'));

function draw([si, headK, hairK, hc, eyeK, browK, noseK, mouthK, extraK, shirt, badge]) {
  const skin = SKIN[si], hcol = HAIR[hc] || hc, head = HEAD[headK];
  const capCol = hc.startsWith('#') ? hc : '#e5484d';
  const [hb, hf] = hair(hairK, hcol);
  const browC = hairK === 'bald' || hairK === 'cap' || hairK === 'beanie' ? (HAIR[hc] ? hcol : '#4a3024') : shade(hcol, -0.15);
  const hairFill = hc.startsWith('#') ? '#4a3024' : hcol;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><defs>
<clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(badge, 0.3)}"/><stop offset="1" stop-color="${shade(badge, -0.1)}"/></linearGradient>
<radialGradient id="sk" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${shade(skin, 0.25)}"/><stop offset=".6" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin, -0.14)}"/></radialGradient>
<radialGradient id="h" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="${shade(hairFill, 0.3)}"/><stop offset=".55" stop-color="${hairFill}"/><stop offset="1" stop-color="${shade(hairFill, -0.3)}"/></radialGradient>
<linearGradient id="cap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(capCol, 0.3)}"/><stop offset="1" stop-color="${shade(capCol, -0.15)}"/></linearGradient>
<linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(shirt, 0.2)}"/><stop offset="1" stop-color="${shade(shirt, -0.2)}"/></linearGradient></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="url(#bg)"/>${hb}
<path d="M12 106 Q14 84 36 80 H64 Q86 84 88 106Z" fill="url(#sh)"/><path d="M40 80 Q50 88 60 80" stroke="${shade(shirt, -0.3)}" stroke-width="2" fill="none"/>
<path d="M43 66 H57 V80 Q50 85 43 80Z" fill="${shade(skin, -0.12)}"/>
${sym(`<ellipse cx="28" cy="51" rx="4.6" ry="6" fill="${shade(skin, -0.04)}"/><ellipse cx="28.6" cy="51" rx="2" ry="3.2" fill="${shade(skin, -0.16)}"/>`)}
<g fill="url(#sk)">${head}</g>
${sym(`<ellipse cx="35" cy="59" rx="4.4" ry="2.6" fill="#ff8f8f" opacity=".32"/>`)}
${eyes(eyeK, 50)}${brows(browK, 43.5, browC)}${nose(noseK, 57, skin)}${mouth(mouthK, 63.5)}${extra(extraK, hcol)}${hf}
<ellipse cx="40" cy="30" rx="8" ry="3.5" transform="rotate(-18 40 30)" fill="#fff" opacity=".18"/></g></svg>`;
}

function robot() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><defs>
<clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dbe3"/><stop offset="1" stop-color="#9aa2b1"/></linearGradient>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#c9d0db"/><stop offset="1" stop-color="#8a93a3"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f3a"/><stop offset="1" stop-color="#11141a"/></linearGradient></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="url(#bg)"/>
<path d="M12 106 Q14 84 36 80 H64 Q86 84 88 106Z" fill="#7d8796"/>
<path d="M50 26 V14" stroke="#7d8796" stroke-width="3.5"/><circle cx="50" cy="12" r="5" fill="#e5484d"/>
<rect x="20" y="44" width="8" height="14" rx="3.5" fill="#7d8796"/><rect x="72" y="44" width="8" height="14" rx="3.5" fill="#7d8796"/>
<rect x="26" y="25" width="48" height="50" rx="16" fill="url(#m)"/><rect x="32" y="36" width="36" height="24" rx="9" fill="url(#s)"/>
<rect x="38" y="43" width="7" height="9" rx="3" fill="#5eead4"/><rect x="55" y="43" width="7" height="9" rx="3" fill="#5eead4"/>
<path d="M42 67 H58" stroke="#7d8796" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 3"/><ellipse cx="38" cy="31" rx="8" ry="3" fill="#fff" opacity=".7"/></g></svg>`;
}

const cache = {};
const uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
// any stored value -> a valid avatar id (old emoji avatars get a stable new one)
export const avatarId = v => v === 'bot' || v === '🤖' ? 'bot' : AVATAR_IDS.includes(v) ? v : AVATAR_IDS[hash(v || 'x') % AVATAR_IDS.length];
export function avatarSrc(v) {
  const id = avatarId(v);
  return cache[id] ||= uri(id === 'bot' ? robot() : draw(LIST[+id.slice(1)]));
}
// <img> to drop into HTML wherever an avatar is shown
export const av = (v, cls = 'avi') => `<img class="${cls}" src="${avatarSrc(v)}" alt="" draggable="false">`;
