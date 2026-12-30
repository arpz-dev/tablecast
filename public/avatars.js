// Original avatars: cute animal heads with a soft clay/3D look, drawn as SVG on a round colour badge.
// Players store a short id ('a00'…'a35'); bots use 'bot'. Old emoji avatars map to one of these.

const DARK = '#2b211e';
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f).toString(16).padStart(2, '0')).join('');
};
// draws a shape and its mirror image (left and right ears, cheeks…)
const sym = s => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
const F = 'url(#f)';

// ---------- building blocks ----------
const pointy = (col = F, inner = '#ffc2cf') => sym(`<path d="M22 47 Q19 26 27 14 Q39 21 47 33Z" fill="${col}"/><path d="M27 38 Q25.5 27 29 20.5 Q36 25.5 40.5 32Z" fill="${inner}"/>`);
const round = (col = F, inner = '#f0c9a4', cx = 27, cy = 36, r = 11) => sym(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/><circle cx="${cx + 0.5}" cy="${cy + 0.5}" r="${r * 0.55}" fill="${inner}"/>`);
const floppy = col => sym(`<path d="M27 35 Q13 36 11 55 Q11 69 20 71 Q29 64 31 47Z" fill="${col}"/>`);
const whiskers = (c = DARK) => sym(`<path d="M30 66 L19 64 M30 69.5 L20 71" stroke="${c}" stroke-width="1.1" stroke-linecap="round" opacity=".45"/>`);
const beak = `<path d="M44.5 63 Q50 58.5 55.5 63 Q50 69.5 44.5 63Z" fill="#ffa23a"/><path d="M45 63 Q50 64.6 55 63" stroke="#d9771a" stroke-width=".8" fill="none"/>`;

function eyes(kind, y, ex, iris, R) {
  return [50 - ex, 50 + ex].map(x => {
    switch (kind) {
      case 'happy': return `<path d="M${x - 4} ${y + 1.2} Q${x} ${y - 4} ${x + 4} ${y + 1.2}" stroke="${DARK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      case 'light': return `<circle cx="${x}" cy="${y}" r="5.4" fill="#fff"/><circle cx="${x}" cy="${y + 0.4}" r="3.8" fill="${iris || DARK}"/><circle cx="${x}" cy="${y + 0.4}" r="2" fill="#141414"/><circle cx="${x + 1.4}" cy="${y - 1.3}" r="1.3" fill="#fff"/>`;
      case 'big': return `<circle cx="${x}" cy="${y}" r="${R}" fill="#fff"/><circle cx="${x}" cy="${y + 0.5}" r="${R * 0.64}" fill="${DARK}"/><circle cx="${x + R * 0.25}" cy="${y - R * 0.25}" r="${R * 0.24}" fill="#fff"/><circle cx="${x - R * 0.2}" cy="${y + R * 0.3}" r="${R * 0.1}" fill="#fff"/>`;
      default: return `<ellipse cx="${x}" cy="${y}" rx="3.9" ry="4.7" fill="${DARK}"/><circle cx="${x + 1.3}" cy="${y - 1.7}" r="1.6" fill="#fff"/><circle cx="${x - 1.3}" cy="${y + 1.7}" r=".75" fill="#fff" opacity=".8"/>`;
    }
  }).join('');
}
function nose(kind, y, c) {
  switch (kind) {
    case 'big': return `<ellipse cx="50" cy="${y}" rx="5.6" ry="4" fill="${c}"/><ellipse cx="48.4" cy="${y - 1.2}" rx="1.8" ry="1" fill="#fff" opacity=".5"/>`;
    case 'koala': return `<ellipse cx="50" cy="${y}" rx="6" ry="7.5" fill="${c}"/><ellipse cx="48.2" cy="${y - 3}" rx="1.8" ry="2.4" fill="#fff" opacity=".35"/>`;
    case 'dot': return `<circle cx="50" cy="${y}" r="2.8" fill="${c}"/>`;
    case 'holes': return `<ellipse cx="47.6" cy="${y}" rx="1.1" ry="1.5" fill="${c}"/><ellipse cx="52.4" cy="${y}" rx="1.1" ry="1.5" fill="${c}"/>`;
    case 'none': return '';
    default: return `<path d="M46.3 ${y - 1.8} Q50 ${y - 3.4} 53.7 ${y - 1.8} Q52.4 ${y + 1.8} 50 ${y + 2.1} Q47.6 ${y + 1.8} 46.3 ${y - 1.8}Z" fill="${c}"/><ellipse cx="49" cy="${y - 1.6}" rx="1.3" ry=".7" fill="#fff" opacity=".5"/>`;
  }
}
function mouth(kind, y, c) {
  const k = `stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round"`;
  switch (kind) {
    case 'smile': return `<path d="M45 ${y} Q50 ${y + 4.5} 55 ${y}" ${k}/>`;
    case 'wide': return `<path d="M37 ${y} Q50 ${y + 9} 63 ${y}" ${k.replace('1.7', '2.2')}/>`;
    case 'tongue': return `<path d="M47.6 ${y + 2.6} Q50 ${y + 9} 52.4 ${y + 2.6}Z" fill="#ff7d96"/><path d="M50 ${y} Q50 ${y + 3} 46.3 ${y + 3.4} M50 ${y} Q50 ${y + 3} 53.7 ${y + 3.4}" ${k}/>`;
    case 'teeth': return `<rect x="47.7" y="${y + 2.4}" width="4.6" height="4.4" rx="1.2" fill="#fff" stroke="#e2d4d4" stroke-width=".5"/><path d="M50 ${y + 2.6} V${y + 6.6}" stroke="#e2d4d4" stroke-width=".5"/><path d="M50 ${y} Q50 ${y + 3} 46.3 ${y + 3.4} M50 ${y} Q50 ${y + 3} 53.7 ${y + 3.4}" ${k}/>`;
    case 'none': return '';
    default: return `<path d="M50 ${y} Q50 ${y + 3} 46.6 ${y + 3.4} M50 ${y} Q50 ${y + 3} 53.4 ${y + 3.4}" ${k}/>`;
  }
}

// ---------- the 36 animals ----------
// back: behind the head (ears, mane); deco: on the head (patches, muzzle); top: over the face (beak, horn)
const LIST = [
  { fur: '#f6a04d', bg: '#bfe6df', back: pointy(F, '#ffc7b8'), muzzle: '#fff1e0', mz: [67, 10, 7], whisk: 1,
    deco: `<path d="M50 32 V39 M43.5 33.5 L45 38.5 M56.5 33.5 L55 38.5" stroke="#c96a24" stroke-width="2.6" stroke-linecap="round"/>` }, // tabby cat
  { fur: '#a7afc0', bg: '#ffd9a8', back: pointy(F, '#ffc2d0'), muzzle: '#eef0f5', mz: [67, 10, 7], eyes: 'light', iris: '#f2b23e', whisk: 1 }, // grey cat
  { fur: '#3a3a46', bg: '#ffe08a', back: pointy(F, '#f59ab0'), eyes: 'light', iris: '#8fd94f', noseC: '#f59ab0', line: '#d8d8e2', whisk: '#e8e8f0', blush: 0 }, // black cat
  { fur: '#e2b077', bg: '#bcd8ff', deco: floppy('#8a5733'), muzzle: '#fff7ec', mz: [68, 15, 11], nose: 'big', mouth: 'tongue', ny: 63, my: 67 }, // pup
  { fur: '#f6f3ee', bg: '#ffc9d6', deco: floppy('#3a3440') + `<ellipse cx="60" cy="40" rx="6" ry="4.5" fill="#3a3440"/><circle cx="36" cy="46" r="2.6" fill="#3a3440"/>`, muzzle: '#ffffff', mz: [68, 15, 11], nose: 'big', mouth: 'tongue', ny: 63, my: 67 }, // spotted pup
  { fur: '#a8703f', bg: '#c9f0c0', back: round(F, '#e0b48a'), muzzle: '#ecd0ad', mz: [67, 12, 9] }, // bear
  { fur: '#f4f6f8', bg: '#a9d8ff', back: round(F, '#dfe5ec'), muzzle: '#ffffff', mz: [67, 12, 9] }, // polar bear
  { fur: '#f7f7f5', bg: '#bdf0d2', back: round('#2b2b33', '#2b2b33'), eyes: 'light',
    deco: sym(`<ellipse cx="39" cy="57" rx="7.5" ry="9" transform="rotate(28 39 57)" fill="#2b2b33"/>`) }, // panda
  { fur: '#f7f2f2', bg: '#d9c9ff', noseC: '#ff8fa8', mouth: 'teeth',
    back: sym(`<ellipse cx="38" cy="22" rx="8" ry="21" transform="rotate(-8 38 22)" fill="${F}"/><ellipse cx="38" cy="24" rx="3.8" ry="15" transform="rotate(-8 38 24)" fill="#ffc2d0"/>`) }, // white bunny
  { fur: '#c9a07a', bg: '#ffe7a3', noseC: '#e07a8e', mouth: 'teeth', muzzle: '#f6e8da', mz: [67, 11, 8],
    back: sym(`<ellipse cx="38" cy="22" rx="8" ry="21" transform="rotate(-8 38 22)" fill="${F}"/><ellipse cx="38" cy="24" rx="3.8" ry="15" transform="rotate(-8 38 24)" fill="#ffd0da"/>`) }, // brown bunny
  { fur: '#f08a3c', bg: '#c6ecff',
    back: sym(`<path d="M22 47 Q18 24 24 12 Q38 20 46 32Z" fill="${F}"/><path d="M24 13 Q27 12 31 16 Q28 22 23.5 22Z" fill="#3a2a22"/><path d="M27 38 Q25 27 27.5 21 Q35 26 40 32Z" fill="#fff3e6"/>`),
    deco: `<path d="M20 60 Q32 57 50 70 Q68 57 80 60 Q76 82 50 85 Q24 82 20 60Z" fill="#fffaf3"/>` }, // fox
  { fur: '#eef3f8', bg: '#b7c7ff',
    back: sym(`<path d="M22 47 Q18 24 24 12 Q38 20 46 32Z" fill="${F}"/><path d="M24 13 Q27 12 31 16 Q28 22 23.5 22Z" fill="#9aa7b8"/><path d="M27 38 Q25 27 27.5 21 Q35 26 40 32Z" fill="#dfe6ef"/>`),
    deco: `<path d="M20 60 Q32 57 50 70 Q68 57 80 60 Q76 82 50 85 Q24 82 20 60Z" fill="#ffffff"/>` }, // snow fox
  { fur: '#b9bfcc', bg: '#ffd3b5', back: round(F, '#ffb3c4', 23, 35, 15), nose: 'dot', noseC: '#ff8fa8', ny: 64, my: 66.5, whisk: 1 }, // mouse
  { fur: '#a0a7b2', bg: '#cdeccf', back: round(F, '#f1eef0', 21, 44, 15), nose: 'koala', noseC: '#3a3640', ny: 64, my: 72, mouth: 'smile' }, // koala
  { fur: '#f4bb5c', bg: '#ffd6e0', muzzle: '#fff0d6', mz: [67, 12, 9], noseC: '#8a4b2a',
    back: Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `<circle cx="${(50 + Math.cos(a) * 31).toFixed(1)}" cy="${(57 + Math.sin(a) * 29).toFixed(1)}" r="11" fill="${i % 2 ? '#c46f2c' : '#d9853a'}"/>`; }).join('') + round(F, '#e8a24a', 30, 37, 7) }, // lion
  { fur: '#f7953d', bg: '#c9f2e6', back: round(F, '#fff3e6', 29, 36, 9), muzzle: '#fff6ea', mz: [67, 13, 9.5], noseC: '#e8737f',
    deco: `<path d="M50 32 V40 M44 33.5 L46 38.5 M56 33.5 L54 38.5" stroke="#2d2420" stroke-width="3" stroke-linecap="round"/>` + sym(`<path d="M20.5 54 L28 56 M20.5 61 L27 61" stroke="#2d2420" stroke-width="2.8" stroke-linecap="round"/>`) }, // tiger
  { fur: '#ffb2c1', bg: '#bfe4ff', eyes: 'happy', ey: 54, nose: 'none', mouth: 'smile', my: 75,
    back: sym(`<path d="M23 43 Q19 26 30 19 Q38 28 40 36Z" fill="${F}"/>`),
    deco: `<ellipse cx="50" cy="66" rx="10.5" ry="7.5" fill="#f58fa5"/><ellipse cx="46" cy="66" rx="2" ry="3" fill="#b5566c"/><ellipse cx="54" cy="66" rx="2" ry="3" fill="#b5566c"/>` }, // pig
  { fur: '#72c64e', bg: '#fff0a8', head: '<ellipse cx="50" cy="61" rx="32" ry="25"/>', back: sym(`<circle cx="34" cy="40" r="11" fill="${F}"/>`),
    eyes: 'big', ey: 40, ex: 16, R: 6.6, nose: 'holes', noseC: '#3c7a2a', ny: 58, mouth: 'wide', my: 66 }, // frog
  { fur: '#a0714a', bg: '#c8e6ff', back: sym(`<path d="M23 44 Q20 24 29 15 Q34 28 41 34Z" fill="${F}"/>`), deco: sym(`<circle cx="39" cy="55" r="11.5" fill="#f6e7c8"/>`),
    eyes: 'big', ey: 55, R: 6.8, nose: 'none', mouth: 'none', top: `<path d="M45.5 63 L54.5 63 L50 71Z" fill="#f2a33a"/>` }, // owl
  { fur: '#33405a', bg: '#bfeaff', nose: 'none', mouth: 'none', top: beak,
    deco: `<path d="M50 45 Q58 34 68 40 Q80 50 76 66 Q70 83 50 84 Q30 83 24 66 Q20 50 32 40 Q42 34 50 45Z" fill="#fbfbfb"/>` }, // penguin
  { fur: '#ffd64d', bg: '#ffc9d9', nose: 'none', mouth: 'none',
    top: beak + `<path d="M50 32 Q45 22 49 17 Q52 24 50 32 Q55 21 61 22 Q56 28 50 32Z" fill="#f2b51f"/>` }, // chick
  { fur: '#8b5a3c', bg: '#c8f0d0', back: round(F, '#f2cba3', 18, 58, 10), nose: 'holes', noseC: '#6b4630', ny: 64, mouth: 'smile', my: 69,
    deco: `<path d="M50 47 Q56 39 64 41 Q74 45 72 57 Q76 66 70 74 Q62 84 50 84 Q38 84 30 74 Q24 66 28 57 Q26 45 36 41 Q44 39 50 47Z" fill="#f2cba3"/>` }, // monkey
  { fur: '#9196a1', bg: '#ffdcae', back: pointy(F, '#3a3a44'), eyes: 'light', muzzle: '#fbfbfd', mz: [68, 12, 9],
    deco: `<path d="M21 56 Q30 45 42 51 Q50 55 58 51 Q70 45 79 56 Q72 66 60 62 Q50 59 40 62 Q28 66 21 56Z" fill="#2f2f38"/><path d="M50 33 V44" stroke="#5f6370" stroke-width="4" stroke-linecap="round"/>` }, // raccoon
  { fur: '#fdf8ff', bg: '#cfe6ff', nose: 'none', mouth: 'smile', my: 68,
    back: `<circle cx="29" cy="33" r="9" fill="#f9a8d4"/><circle cx="23" cy="44" r="8" fill="#c4b5fd"/><circle cx="20.5" cy="55" r="7" fill="#93c5fd"/>` + pointy(F, '#ffd6ea'),
    top: `<path d="M45.5 35 L50 9 L54.5 35Z" fill="url(#gold)"/><path d="M46.5 29 L53.5 27 M47.5 22 L52.5 20.5 M48.5 15.5 L51.5 14.5" stroke="#d39a00" stroke-width="1.2"/><circle cx="40" cy="35" r="6" fill="#f9a8d4"/><circle cx="34" cy="38" r="4.5" fill="#c4b5fd"/>` }, // unicorn
  { fur: '#f4dcc4', bg: '#bdeacb', eyes: 'happy', ey: 57, nose: 'tri', noseC: '#c98a78',
    back: Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.05 + i * 0.112); return `<circle cx="${(50 + Math.cos(a) * 30).toFixed(1)}" cy="${(56 + Math.sin(a) * 27).toFixed(1)}" r="10.5" fill="#ffffff" stroke="#e7e9ef" stroke-width="1"/>`; }).join('') + sym(`<ellipse cx="17" cy="56" rx="9" ry="4.5" transform="rotate(15 17 56)" fill="#e6c2a2"/>`),
    top: `<circle cx="41" cy="35" r="7.5" fill="#fff"/><circle cx="50" cy="31" r="8" fill="#fff"/><circle cx="59" cy="35" r="7.5" fill="#fff"/>` }, // sheep
  { fur: '#fbfbf8', bg: '#bfe0ff', ey: 54, nose: 'none', mouth: 'none',
    back: sym(`<path d="M31 37 Q22 31 24 20 Q31 26 37 32Z" fill="#f3e3c3"/><ellipse cx="17" cy="48" rx="10" ry="5" transform="rotate(20 17 48)" fill="${F}"/>`),
    deco: `<path d="M60 34 Q72 32 76 42 Q70 50 62 46 Q56 40 60 34Z" fill="#2f2f36"/><ellipse cx="29" cy="50" rx="5.5" ry="4.5" fill="#2f2f36"/><ellipse cx="50" cy="71" rx="16" ry="10" fill="#ffc2cf"/><ellipse cx="45" cy="71" rx="2" ry="2.8" fill="#d87d90"/><ellipse cx="55" cy="71" rx="2" ry="2.8" fill="#d87d90"/>` }, // cow
  { fur: '#ffb8ca', bg: '#bff0ea', head: '<ellipse cx="50" cy="60" rx="32" ry="25"/>', ex: 15, ey: 58, nose: 'none', mouth: 'wide', my: 66,
    back: sym(`<path d="M24 50 Q14 44 8 36 M22 58 Q12 57 5 55 M24 66 Q15 70 9 76" stroke="#f06a95" stroke-width="5" stroke-linecap="round" fill="none"/>`) }, // axolotl
  { fur: '#79cf78', bg: '#ffe1b0', nose: 'holes', noseC: '#3f8a3e', ny: 62, mouth: 'smile', my: 67,
    back: `<path d="M34 36 L38 22 L44 33 L50 17 L56 33 L62 22 L66 36Z" fill="#ffb14a"/>` }, // dino
  { fur: '#a98bf5', bg: '#c7f5d8', nose: 'holes', noseC: '#6b4fc4', ny: 62, mouth: 'smile', my: 67,
    back: `<path d="M34 36 L38 22 L44 33 L50 17 L56 33 L62 22 L66 36Z" fill="#ffd35a"/>` }, // purple dino
  { fur: '#ecb26b', bg: '#d6d0ff', back: round(F, '#ffc2cf', 28, 36, 8), nose: 'dot', noseC: '#f08aa0', ny: 63, my: 65.5,
    deco: `<path d="M50 54 Q64 52 77 62 Q76 81 50 84 Q24 81 23 62 Q36 52 50 54Z" fill="#fff6ea"/>` }, // hamster
  { fur: '#c98c55', bg: '#cdeccc', muzzle: '#f6e2cc', mz: [67, 11, 8.5],
    back: sym(`<path d="M37 35 Q33 22 35 13 M35 23 Q29 21 27 16" stroke="#7a5230" stroke-width="3.2" stroke-linecap="round" fill="none"/><ellipse cx="19" cy="43" rx="11" ry="6" transform="rotate(-25 19 43)" fill="${F}"/><ellipse cx="20" cy="43" rx="6" ry="3" transform="rotate(-25 20 43)" fill="#f7cfc0"/>`),
    deco: `<circle cx="44" cy="38" r="1.8" fill="#fff6e8"/><circle cx="54" cy="36" r="1.5" fill="#fff6e8"/><circle cx="58" cy="41" r="1.8" fill="#fff6e8"/>` }, // fawn
  { fur: '#d9642c', bg: '#c5ebff', back: pointy(F, '#fff6ee'), muzzle: '#fffaf5', mz: [68, 12, 9],
    deco: sym(`<ellipse cx="38" cy="47" rx="5" ry="3" fill="#fff6ee"/><path d="M30 62 Q33 70 39 75" stroke="#9a3a14" stroke-width="3" stroke-linecap="round" fill="none"/>`) }, // red panda
  { fur: '#8e98aa', bg: '#ffe08a', back: pointy(F, '#e9edf3'), eyes: 'light', iris: '#56b6f2', nose: 'big', ny: 64, my: 68,
    deco: `<path d="M50 40 Q46 50 36 50 Q25 52 23 64 Q30 83 50 84 Q70 83 77 64 Q75 52 64 50 Q54 50 50 40Z" fill="#fbfbfd"/>` }, // husky
  { fur: '#eb9547', bg: '#c9d9ff', back: pointy(F, '#fff1dc'), nose: 'big', ny: 64, my: 68,
    deco: `<path d="M20 60 Q32 57 50 68 Q68 57 80 60 Q76 82 50 85 Q24 82 20 60Z" fill="#fff4e2"/>` + sym(`<ellipse cx="38" cy="47" rx="3" ry="2" fill="#fff4e2"/>`) }, // shiba
  { fur: '#b39474', bg: '#c8f0e2', eyes: 'light', iris: '#3a2a20', nose: 'big', noseC: '#3a2a20', ny: 64, mouth: 'smile', my: 69,
    deco: `<ellipse cx="50" cy="60" rx="24" ry="19" fill="#ead8c0"/>` + sym(`<ellipse cx="38" cy="57" rx="9" ry="5" transform="rotate(-20 38 57)" fill="#6e5340"/>`) }, // sloth
  { fur: '#fbf8f3', bg: '#d2c6ff', whisk: 1, muzzle: '#ffffff', mz: [67, 10, 7],
    back: `<path d="M22 47 Q19 26 27 14 Q39 21 47 33Z" fill="#f29a4a"/><path d="M78 47 Q81 26 73 14 Q61 21 53 33Z" fill="#3b3640"/><path d="M27 38 Q25.5 27 29 20.5 Q36 25.5 40.5 32Z" fill="#ffc7b8"/><path d="M73 38 Q74.5 27 71 20.5 Q64 25.5 59.5 32Z" fill="#f59ab0"/>`,
    deco: `<path d="M21 52 Q23 35 39 35 Q38 47 25 59Z" fill="#f29a4a"/><path d="M61 34 Q77 35 79 49 Q68 46 61 34Z" fill="#3b3640"/>` }, // calico cat
];
export const AVATAR_IDS = LIST.map((_, i) => 'a' + String(i).padStart(2, '0'));

function draw(o) {
  const head = o.head || '<ellipse cx="50" cy="58" rx="30" ry="27"/>';
  const ey = o.ey ?? 57, ny = o.ny ?? 64, my = o.my ?? ny + 2.1, line = o.line || DARK;
  const muzzle = o.muzzle ? `<ellipse cx="50" cy="${o.mz[0]}" rx="${o.mz[1]}" ry="${o.mz[2]}" fill="${o.muzzle}"/>` : '';
  const face = eyes(o.eyes || 'dot', ey, o.ex || 11, o.iris, o.R || 6) +
    nose(o.nose || 'tri', ny, o.noseC || DARK) + mouth(o.mouth || 'w', my, line) +
    (o.blush === 0 ? '' : sym(`<ellipse cx="${o.ex === 15 ? 27 : 30}" cy="${ey + 9}" rx="5" ry="3" fill="#ff7f9a" opacity=".45"/>`)) +
    (o.whisk ? whiskers(typeof o.whisk === 'string' ? o.whisk : DARK) : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><defs>
<clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(o.bg, 0.35)}"/><stop offset="1" stop-color="${shade(o.bg, -0.12)}"/></linearGradient>
<radialGradient id="f" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${shade(o.fur, 0.4)}"/><stop offset=".5" stop-color="${o.fur}"/><stop offset="1" stop-color="${shade(o.fur, -0.28)}"/></radialGradient>
<radialGradient id="rim" cx=".5" cy=".4" r=".62"><stop offset=".68" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#e0a100"/></linearGradient></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="url(#bg)"/><ellipse cx="50" cy="93" rx="30" ry="8" fill="#000" opacity=".12"/>
${o.back || ''}<g fill="url(#f)">${head}</g>${o.deco || ''}${muzzle}<g fill="url(#rim)">${head}</g>
<ellipse cx="38" cy="41" rx="10" ry="5" transform="rotate(-22 38 41)" fill="#fff" opacity=".28"/>${face}${o.top || ''}</g></svg>`;
}

function robot() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><defs>
<clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dbe3"/><stop offset="1" stop-color="#9aa2b1"/></linearGradient>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#c9d0db"/><stop offset="1" stop-color="#8a93a3"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f3a"/><stop offset="1" stop-color="#11141a"/></linearGradient></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="url(#bg)"/><ellipse cx="50" cy="93" rx="30" ry="8" fill="#000" opacity=".12"/>
<path d="M50 30 V16" stroke="#7d8796" stroke-width="3.5"/><circle cx="50" cy="14" r="5" fill="#e5484d"/>
<rect x="13" y="50" width="9" height="16" rx="4" fill="#7d8796"/><rect x="78" y="50" width="9" height="16" rx="4" fill="#7d8796"/>
<rect x="20" y="30" width="60" height="56" rx="18" fill="url(#m)"/><rect x="27" y="40" width="46" height="30" rx="11" fill="url(#s)"/>
<rect x="35" y="49" width="9" height="11" rx="4" fill="#5eead4"/><rect x="56" y="49" width="9" height="11" rx="4" fill="#5eead4"/>
<path d="M40 78 H60" stroke="#7d8796" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="3.5 3.5"/><ellipse cx="34" cy="37" rx="9" ry="3.5" fill="#fff" opacity=".7"/></g></svg>`;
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
