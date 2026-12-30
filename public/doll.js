// The avatar doll: one character that every player dresses up.
// public/doll/NN.webp holds the doll in each costume (boy and girl), drawn with magenta hair, peach skin and a grey
// background, so the browser can recolour skin, hair and background on the fly.
// A doll is stored as a short code: "d" + skin + sex (m/f) + hair colour + costume (base 36), e.g. "d2f3a" or "d2f31c".

export const SKINS = ['#f6d2b8', '#ecb78f', '#d29466', '#b0703f', '#84502f', '#5a3522'];
export const HAIRS = ['#2a1f1b', '#5b3a25', '#9b6034', '#e6b65e', '#d8642f', '#e7e2da', '#ef6fae', '#5f86e8', '#8a5ad6', '#3fae74'];
// [name, background, image index for the boy, image index for the girl]
export const COSTUMES = [
  ['casual', '#bcd4ff', 0, 1], ['hoodie', '#ffd5c0', 2, 3], ['knight', '#cfd8e6', 4, 5], ['wizard', '#dccdfb', 6, 7],
  ['pirate', '#bfe6f2', 8, 9], ['astronaut', '#2b3566', 10, 11], ['ninja', '#f6c9c0', 12, 13], ['viking', '#fde3a3', 14, 15],
  ['chef', '#ffd1d8', 16, 17], ['royal', '#f1dcff', 18, 19], ['cowboy', '#ffe0b0', 20, 21], ['witch', '#cdeedb', 22, 23],
  ['hero', '#fff0a8', 24, 25], ['firefighter', '#ffd8b8', 26, 27], ['detective', '#dde5ee', 28, 29], ['dino', '#d6f1c6', 30, 31],
  ['gamer', '#d9d0ff', 32, 33], ['king', '#fff3b0', 34, 35], ['cat', '#ffd9ea', 36, 37], ['scientist', '#cfefff', 38, 39],
  ['beanie', '#d8e9ff', 40, 41], ['cap', '#ffe2c6', 42, 43],
  ['alien', '#24305c', 44, 45], ['samurai', '#ffe2b8', 46, 47], ['elf', '#fff1b8', 48, 49], ['vampire', '#d6c6ff', 50, 51],
  ['zombie', '#e3d4ff', 52, 53], ['mummy', '#ffd9a0', 54, 55, { skinS: 0.26, skinY: 138 }], ['ice', '#d6e8ff', 56, 57], ['explorer', '#c9f0c4', 58, 59],
  ['dj', '#2a2440', 60, 61], ['punk', '#ffd166', 62, 63], ['pharaoh', '#7fd3e8', 64, 65], ['gladiator', '#ffd3c2', 66, 67],
  ['jester', '#fff0b0', 68, 69], ['cyborg', '#bfe8ff', 70, 71], ['druid', '#e6f5c8', 72, 73], ['painter', '#ffe0f0', 74, 75],
  ['racer', '#d9d9e3', 76, 77], ['farmer', '#d0f2c4', 78, 79], ['diver', '#9fe3e8', 80, 81], ['denim', '#ffe9c4', 82, 83],
  ['glasses', '#e4f0d8', 84, 85], ['sailor', '#c6e2ff', 86, 87],
];

const b36 = n => n.toString(36), n36 = s => parseInt(s, 36);
export const dollCode = ({ skin = 1, sex = 'm', hair = 1, costume = 0 }) => 'd' + b36(skin) + sex + b36(hair) + b36(costume);
export function parseDoll(code) {
  const m = /^d([0-9a-z])([mf])([0-9a-z])([0-9a-z]{1,2})$/.exec(code || '');
  if (!m || n36(m[1]) >= SKINS.length || n36(m[3]) >= HAIRS.length || n36(m[4]) >= COSTUMES.length) return null;
  return { skin: n36(m[1]), sex: m[2], hair: n36(m[3]), costume: n36(m[4]) };
}
// a stable random doll for any other value (old avatars from earlier versions)
export function dollFrom(seed) {
  let h = 7; for (const c of String(seed)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  const r = k => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) % k; };
  return dollCode({ skin: r(SKINS.length), sex: r(2) ? 'f' : 'm', hair: r(6), costume: r(COSTUMES.length) });
}

const BASE = new URL('./doll/', import.meta.url).href, N = 192;
const imgs = {}, cache = {};
const loadImg = i => imgs[i] ||= new Promise((ok, err) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = err; im.src = BASE + String(i).padStart(2, '0') + '.webp'; });
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1e-6;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360;
  return [h, mx ? (mx - mn) / mx : 0, mx / 255];
}
const SKIN = 1, HAIR = 2, BG = 3;

// classify every pixel once per costume image: skin, hair, background or costume
const kinds = {};
function classify(i, p, opt = {}) {
  if (kinds[i]) return kinds[i];
  const n = N * N, k = new Uint8Array(n), hsvs = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) { const [h, s, v] = hsv(p[j * 4], p[j * 4 + 1], p[j * 4 + 2]); hsvs[j * 3] = h; hsvs[j * 3 + 1] = s; hsvs[j * 3 + 2] = v; }
  const isHair = j => { const h = hsvs[j * 3], s = hsvs[j * 3 + 1], v = hsvs[j * 3 + 2]; return h > 282 && h < 348 && s > 0.38 && v > 0.18; };
  const isSkin = j => { const h = hsvs[j * 3], s = hsvs[j * 3 + 1], v = hsvs[j * 3 + 2]; return h > 4 && h < 42 && s > (opt.skinS || 0.12) && s < 0.64 && v > 0.48; };
  const flood = (seeds, ok, kind) => {
    const st = seeds.slice();
    while (st.length) {
      const j = st.pop(); if (k[j] || !ok(j)) continue; k[j] = kind;
      const x = j % N, y = (j / N) | 0;
      if (x > 0) st.push(j - 1); if (x < N - 1) st.push(j + 1); if (y > 0) st.push(j - N); if (y < N - 1) st.push(j + N);
    }
  };
  // background: flat light grey, reached from the corners
  const v0 = hsvs[2];
  flood([0, N - 1, n - 1, n - N], j => hsvs[j * 3 + 1] < 0.07 && Math.abs(hsvs[j * 3 + 2] - v0) < 0.045, BG);
  for (let j = 0; j < n; j++) if (!k[j] && isHair(j)) k[j] = HAIR;
  // skin: only what is connected to the face, so peach-ish clothes and armour reflections stay as they are
  const seeds = []; for (let x = 60; x < 132; x += 4) for (const y of [96, 108, 118]) seeds.push(y * N + x);
  flood(seeds, j => isSkin(j) && (!opt.skinY || j / N < opt.skinY), SKIN);
  // grow hair and skin by two pixels into their soft anti-aliased edges
  for (let pass = 0; pass < 2; pass++) {
    const add = [];
    for (let j = 0; j < n; j++) {
      if (k[j]) continue;
      const x = j % N, y = (j / N) | 0, nb = [x > 0 && k[j - 1], x < N - 1 && k[j + 1], y > 0 && k[j - N], y < N - 1 && k[j + N]];
      const h = hsvs[j * 3], s = hsvs[j * 3 + 1];
      if (nb.includes(HAIR) && (h > 260 || h < 15) && s > 0.14) add.push([j, HAIR]);
      else if (nb.includes(SKIN) && h < 45 && s > 0.08 && hsvs[j * 3 + 2] > 0.4) add.push([j, SKIN]);
    }
    for (const [j, t] of add) k[j] = t;
  }
  return kinds[i] = k;
}

async function render(code) {
  const o = parseDoll(code) || parseDoll(dollFrom(code));
  const [, bg, mi, fi, opt] = COSTUMES[o.costume], idx = o.sex === 'f' ? fi : mi;
  const im = await loadImg(idx);
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, N, N);
  const D = x.getImageData(0, 0, N, N), p = D.data, k = classify(idx, p, opt);
  // reference brightness of the original skin and hair
  const ref = { [SKIN]: [], [HAIR]: [] };
  for (let j = 0; j < N * N; j++) if (k[j] === SKIN || k[j] === HAIR) ref[k[j]].push(0.299 * p[j * 4] + 0.587 * p[j * 4 + 1] + 0.114 * p[j * 4 + 2]);
  const med = a => a.length ? (a.sort((q, w) => q - w), a[a.length >> 1]) : 128;
  const T = { [SKIN]: [rgb(SKINS[o.skin]), med(ref[SKIN])], [HAIR]: [rgb(HAIRS[o.hair]), med(ref[HAIR]) * 1.08] }, B = rgb(bg);
  for (let j = 0; j < N * N; j++) {
    const t = k[j]; if (!t) continue; const q = j * 4;
    if (t === BG) { const v = (p[q] + p[q + 1] + p[q + 2]) / 3 / 205; for (let a = 0; a < 3; a++) p[q + a] = Math.min(255, B[a] * v); continue; }
    const [col, r] = T[t], L = (0.299 * p[q] + 0.587 * p[q + 1] + 0.114 * p[q + 2]) / r;
    for (let a = 0; a < 3; a++) p[q + a] = Math.min(255, L <= 1 ? col[a] * L : col[a] + (255 - col[a]) * (L - 1) * 0.7);
  }
  x.putImageData(D, 0, 0);
  // round avatar
  const out = document.createElement('canvas'); out.width = out.height = N;
  const y = out.getContext('2d'); y.beginPath(); y.arc(N / 2, N / 2, N / 2, 0, Math.PI * 2); y.clip(); y.drawImage(c, 0, 0);
  return out.toDataURL('image/png');
}

const urls = {};
// Promise of a data URL for the doll; dollNow() gives it straight away once it has been drawn
export const dollURL = code => cache[code] ||= render(code).then(u => (urls[code] = u));
export const dollNow = code => (dollURL(code), urls[code]);
