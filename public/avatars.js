// Original 3D-looking avatars, drawn as SVG: a glossy body, a face and one accessory.
// Players store a short id ('a00'…'a35'); bots use 'bot'. Old emoji avatars map to one of these.

const C = {
  red: '#ef4444', orange: '#f97316', amber: '#f5b400', lime: '#84cc16', green: '#22c55e', teal: '#14b8a6',
  sky: '#38bdf8', blue: '#3b6cf6', indigo: '#6366f1', violet: '#a855f7', pink: '#ec4899', rose: '#fb7185',
  mint: '#5eead4', cream: '#f3e2c0', brown: '#a0623a', slate: '#64748b', coal: '#3a3a44', snow: '#e8edf5',
};
// [shape, colour, eyes, mouth, extra, cheeks]
const LIST = [
  ['ball', 'red', 'round', 'smile', 'antenna', 1], ['blob', 'teal', 'big', 'open', 'sprout', 0],
  ['squircle', 'amber', 'glasses', 'grin', 'cap', 0], ['ghost', 'snow', 'round', 'o', 'none', 1],
  ['ball', 'blue', 'cyclops', 'smile', 'horns', 0], ['cube', 'orange', 'round', 'grin', 'none', 0],
  ['capsule', 'violet', 'sleepy', 'smile', 'headphones', 1], ['ball', 'cream', 'round', 'cat', 'catEars', 1],
  ['blob', 'pink', 'wink', 'open', 'bow', 1], ['ball', 'brown', 'round', 'smile', 'bearEars', 1],
  ['drop', 'sky', 'big', 'o', 'none', 0], ['squircle', 'green', 'round', 'fangs', 'horns', 0],
  ['ball', 'coal', 'big', 'grin', 'crown', 0], ['capsule', 'lime', 'cyclops', 'open', 'antenna', 0],
  ['blob', 'orange', 'round', 'smile', 'flame', 1], ['cube', 'indigo', 'glasses', 'smile', 'none', 0],
  ['ball', 'rose', 'sleepy', 'cat', 'bunnyEars', 1], ['ghost', 'mint', 'wink', 'open', 'none', 0],
  ['squircle', 'slate', 'round', 'grin', 'propeller', 0], ['ball', 'amber', 'big', 'open', 'bearEars', 1],
  ['drop', 'red', 'round', 'fangs', 'none', 0], ['capsule', 'teal', 'glasses', 'grin', 'cap', 0],
  ['ball', 'violet', 'wink', 'smile', 'partyHat', 1], ['blob', 'blue', 'sleepy', 'o', 'sprout', 0],
  ['cube', 'green', 'cyclops', 'grin', 'antenna', 0], ['ball', 'snow', 'round', 'smile', 'catEars', 1],
  ['squircle', 'pink', 'big', 'cat', 'headphones', 1], ['capsule', 'brown', 'round', 'open', 'crown', 0],
  ['ghost', 'violet', 'big', 'smile', 'none', 1], ['ball', 'lime', 'glasses', 'open', 'propeller', 0],
  ['drop', 'indigo', 'wink', 'grin', 'none', 0], ['blob', 'red', 'round', 'fangs', 'horns', 0],
  ['cube', 'sky', 'sleepy', 'smile', 'partyHat', 1], ['ball', 'orange', 'cyclops', 'o', 'bunnyEars', 0],
  ['squircle', 'mint', 'wink', 'smile', 'bow', 1], ['capsule', 'coal', 'big', 'grin', 'flame', 0],
];
export const AVATAR_IDS = LIST.map((_, i) => 'a' + String(i).padStart(2, '0'));

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f).toString(16).padStart(2, '0')).join('');
};
const bodyPath = {
  ball: '<circle cx="50" cy="56" r="36"/>',
  blob: '<path d="M50 20 C74 18 88 38 86 58 C84 80 70 92 50 92 C28 92 14 80 14 58 C14 36 28 22 50 20Z"/>',
  squircle: '<rect x="15" y="22" width="70" height="70" rx="26"/>',
  ghost: '<path d="M18 92 V54 C18 32 32 20 50 20 C68 20 82 32 82 54 V92 L72 84 L61 92 L50 84 L39 92 L28 84Z"/>',
  capsule: '<rect x="22" y="14" width="56" height="80" rx="28"/>',
  drop: '<path d="M50 14 C62 34 84 46 84 64 C84 82 68 94 50 94 C32 94 16 82 16 64 C16 46 38 34 50 14Z"/>',
};
const EYE_Y = { ball: 52, blob: 52, squircle: 54, ghost: 50, capsule: 48, drop: 60, cube: 56 };

function eyes(kind, y) {
  const one = (x, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * .15}" cy="${y + r * .1}" r="${r * .58}" fill="#17171f"/><circle cx="${x + r * .38}" cy="${y - r * .3}" r="${r * .22}" fill="#fff"/>`;
  switch (kind) {
    case 'big': return one(37, 9.5) + one(63, 9.5);
    case 'cyclops': return one(50, 13);
    case 'sleepy': return `<path d="M30 ${y} Q37 ${y + 6} 44 ${y} M56 ${y} Q63 ${y + 6} 70 ${y}" stroke="#17171f" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
    case 'wink': return one(37, 7.5) + `<path d="M56 ${y + 1} Q63 ${y - 5} 70 ${y + 1}" stroke="#17171f" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
    case 'glasses': return one(37, 6.5) + one(63, 6.5) +
      `<g fill="none" stroke="#17171f" stroke-width="3"><circle cx="37" cy="${y}" r="11"/><circle cx="63" cy="${y}" r="11"/><path d="M48 ${y} H52"/></g>`;
    default: return one(37, 7.5) + one(63, 7.5);
  }
}
function mouth(kind, y) {
  const k = 'stroke="#17171f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"';
  switch (kind) {
    case 'open': return `<path d="M40 ${y} Q50 ${y + 16} 60 ${y}Z" fill="#5a1220"/><path d="M44 ${y + 6} Q50 ${y + 12} 56 ${y + 6}" fill="#ff7a90"/>`;
    case 'grin': return `<path d="M36 ${y} Q50 ${y + 14} 64 ${y}Z" fill="#fff" ${k}/>`;
    case 'o': return `<ellipse cx="50" cy="${y + 4}" rx="5" ry="6" fill="#5a1220"/>`;
    case 'cat': return `<path d="M40 ${y} Q45 ${y + 6} 50 ${y} Q55 ${y + 6} 60 ${y}" fill="none" ${k}/>`;
    case 'fangs': return `<path d="M38 ${y} Q50 ${y + 10} 62 ${y}" fill="none" ${k}/><path d="M42 ${y + 2} l3 6 l3 -5Z M52 ${y + 3} l3 5 l3 -6Z" fill="#fff"/>`;
    default: return `<path d="M40 ${y} Q50 ${y + 10} 60 ${y}" fill="none" ${k}/>`;
  }
}
// accessories: [behind the body, on top of the body]
function extra(kind, col) {
  const dk = shade(col, -0.35), lt = shade(col, 0.25);
  switch (kind) {
    case 'antenna': return ['', `<path d="M50 22 V8" stroke="${dk}" stroke-width="4"/><circle cx="50" cy="8" r="6" fill="url(#acc)"/>`];
    case 'sprout': return ['', `<path d="M50 22 C50 14 50 10 52 6" stroke="#3f8f2f" stroke-width="3.5" fill="none"/><path d="M52 8 C60 0 70 4 68 10 C62 14 56 12 52 8Z M50 10 C42 2 32 6 34 12 C40 16 46 14 50 10Z" fill="#5cc24a"/>`];
    case 'cap': return ['', `<path d="M22 36 C24 16 76 16 78 36Z" fill="url(#acc)"/><path d="M70 34 Q92 34 94 40 Q80 42 70 40Z" fill="${shade('#3b6cf6', -0.3)}"/>`];
    case 'horns': return [`<path d="M26 34 C16 22 18 10 22 6 C26 16 34 22 38 26Z M74 34 C84 22 82 10 78 6 C74 16 66 22 62 26Z" fill="#f3ead8" stroke="#c9b991" stroke-width="2"/>`, ''];
    case 'headphones': return ['', `<path d="M18 54 C18 22 82 22 82 54" stroke="#26262e" stroke-width="6" fill="none"/><rect x="10" y="46" width="14" height="22" rx="6" fill="#e5484d"/><rect x="76" y="46" width="14" height="22" rx="6" fill="#e5484d"/>`];
    case 'catEars': return [`<path d="M22 40 L24 12 L44 26Z M78 40 L76 12 L56 26Z" fill="${dk}"/><path d="M27 32 L28 19 L38 26Z M73 32 L72 19 L62 26Z" fill="#ffb3c4"/>`, ''];
    case 'bearEars': return [`<circle cx="24" cy="28" r="12" fill="${dk}"/><circle cx="76" cy="28" r="12" fill="${dk}"/><circle cx="24" cy="28" r="6" fill="${lt}"/><circle cx="76" cy="28" r="6" fill="${lt}"/>`, ''];
    case 'bunnyEars': return [`<ellipse cx="36" cy="14" rx="8" ry="20" fill="${dk}" transform="rotate(-12 36 14)"/><ellipse cx="64" cy="14" rx="8" ry="20" fill="${dk}" transform="rotate(12 64 14)"/><ellipse cx="36" cy="16" rx="3.5" ry="13" fill="#ffc2d1" transform="rotate(-12 36 16)"/><ellipse cx="64" cy="16" rx="3.5" ry="13" fill="#ffc2d1" transform="rotate(12 64 16)"/>`, ''];
    case 'bow': return ['', `<path d="M50 26 L34 16 Q28 26 34 36Z M50 26 L66 16 Q72 26 66 36Z" fill="#ff4f8b"/><circle cx="50" cy="26" r="5" fill="#d61f63"/>`];
    case 'crown': return ['', `<path d="M30 30 L32 10 L41 20 L50 6 L59 20 L68 10 L70 30Z" fill="url(#gold)" stroke="#b98200" stroke-width="1.5"/><circle cx="50" cy="20" r="3" fill="#e5484d"/>`];
    case 'flame': return [`<path d="M50 2 C60 14 70 18 66 34 C62 26 58 28 56 24 C52 32 44 30 42 22 C38 28 34 26 34 34 C30 18 44 14 50 2Z" fill="#ff8a1f"/><path d="M50 12 C56 20 60 24 56 32 C52 28 48 28 46 32 C42 26 46 18 50 12Z" fill="#ffd23f"/>`, ''];
    case 'propeller': return ['', `<path d="M28 30 C30 16 70 16 72 30Z" fill="#ffd23f"/><path d="M50 18 V10" stroke="#26262e" stroke-width="3"/><path d="M50 10 C40 4 30 6 28 10 C34 12 42 12 50 10 C58 12 66 12 72 10 C70 6 60 4 50 10Z" fill="#e5484d"/>`];
    case 'partyHat': return ['', `<path d="M36 28 L52 0 L64 26Z" fill="url(#acc)"/><path d="M42 18 L60 16 M39 24 L62 22" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="52" cy="2" r="5" fill="#ffd23f"/>`];
    default: return ['', ''];
  }
}

function draw([shape, colour, eyeK, mouthK, extraK, cheeks]) {
  const col = C[colour], hi = shade(col, 0.55), lo = shade(col, -0.45), y = EYE_Y[shape];
  const [back, front] = extra(extraK, col);
  let body;
  if (shape === 'cube') {
    body = `<path d="M16 34 L32 20 H88 L72 34Z" fill="${shade(col, 0.4)}"/><path d="M72 34 L88 20 V76 L72 90Z" fill="${lo}"/>` +
      `<rect x="16" y="34" width="56" height="56" rx="6" fill="url(#body)"/><ellipse cx="30" cy="44" rx="9" ry="5" fill="#fff" opacity=".35"/>`;
  } else {
    body = `<g fill="url(#body)">${bodyPath[shape]}</g><g fill="url(#rim)">${bodyPath[shape]}</g>` +
      `<ellipse cx="36" cy="${shape === 'capsule' ? 28 : 36}" rx="13" ry="8" fill="#fff" opacity=".42" transform="rotate(-24 36 34)"/>`;
  }
  const face = shape === 'cube'
    ? `<g transform="translate(-6 0)">${eyes(eyeK, y)}${mouth(mouthK, y + 14)}</g>`
    : eyes(eyeK, y) + mouth(mouthK, y + 14) + (cheeks ? `<ellipse cx="27" cy="${y + 12}" rx="6" ry="3.5" fill="#ff6b8a" opacity=".55"/><ellipse cx="73" cy="${y + 12}" rx="6" ry="3.5" fill="#ff6b8a" opacity=".55"/>` : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><defs>
<radialGradient id="body" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
<radialGradient id="rim" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>
<linearGradient id="acc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col, 0.5)}"/><stop offset="1" stop-color="${shade(col, -0.25)}"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#e0a100"/></linearGradient></defs>
<ellipse cx="50" cy="95" rx="28" ry="4.5" fill="#000" opacity=".28"/>${back}${body}${face}${front}</svg>`;
}

function robot() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><defs>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f4f8"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#7d8796"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f3a"/><stop offset="1" stop-color="#11141a"/></linearGradient></defs>
<ellipse cx="50" cy="95" rx="28" ry="4.5" fill="#000" opacity=".28"/><path d="M50 22 V10" stroke="#7d8796" stroke-width="4"/><circle cx="50" cy="9" r="6" fill="#e5484d"/>
<rect x="8" y="46" width="10" height="20" rx="4" fill="#7d8796"/><rect x="82" y="46" width="10" height="20" rx="4" fill="#7d8796"/>
<rect x="16" y="22" width="68" height="68" rx="18" fill="url(#m)"/><rect x="24" y="34" width="52" height="34" rx="10" fill="url(#s)"/>
<rect x="33" y="44" width="10" height="12" rx="4" fill="#5eead4"/><rect x="57" y="44" width="10" height="12" rx="4" fill="#5eead4"/>
<path d="M38 78 H62" stroke="#7d8796" stroke-width="4" stroke-linecap="round" stroke-dasharray="4 4"/><ellipse cx="32" cy="30" rx="10" ry="4" fill="#fff" opacity=".6"/></svg>`;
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
