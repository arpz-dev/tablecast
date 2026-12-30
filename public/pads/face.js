// Cartoon faces for Face Detective, drawn on a canvas so the phone and the big screen show exactly the same people.
// A face: { hair: 0 black, 1 brown, 2 blond, 3 red, 4 grey, 5 bald; long, glasses, hat, beard, moustache, earrings; skin 0-3 }
export const HAIR = ['#1d1a1a', '#6b3d1f', '#e8c35a', '#c8461f', '#b9b9c2'];
const SKIN = ['#f6d3b3', '#e2a982', '#b97a51', '#7a4a2b'];
const cache = new Map();

export function drawFace(g, f, s) {
  const c = s / 2;
  g.save(); g.clearRect(0, 0, s, s);
  g.fillStyle = '#efe9ff'; g.beginPath(); g.roundRect(0, 0, s, s, s * 0.12); g.fill();
  const hair = HAIR[f.hair] || HAIR[0];
  // long hair behind the head
  if (f.hair !== 5 && f.long) { g.fillStyle = hair; g.beginPath(); g.roundRect(c - s * 0.3, c - s * 0.2, s * 0.6, s * 0.62, s * 0.14); g.fill(); }
  // neck and shoulders
  g.fillStyle = '#6d5bd0'; g.beginPath(); g.ellipse(c, s * 1.02, s * 0.36, s * 0.22, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = SKIN[f.skin]; g.fillRect(c - s * 0.07, c + s * 0.18, s * 0.14, s * 0.16);
  // head
  g.beginPath(); g.ellipse(c, c, s * 0.22, s * 0.27, 0, 0, Math.PI * 2); g.fill();
  // ears and earrings
  for (const d of [-1, 1]) {
    g.fillStyle = SKIN[f.skin]; g.beginPath(); g.ellipse(c + d * s * 0.22, c + s * 0.02, s * 0.04, s * 0.06, 0, 0, Math.PI * 2); g.fill();
    if (f.earrings) { g.fillStyle = '#ffcc00'; g.beginPath(); g.arc(c + d * s * 0.225, c + s * 0.1, s * 0.03, 0, Math.PI * 2); g.fill(); }
  }
  // hair on top
  if (f.hair !== 5) { g.fillStyle = hair; g.beginPath(); g.ellipse(c, c - s * 0.15, s * 0.235, s * 0.15, 0, Math.PI, 0); g.fill(); g.fillRect(c - s * 0.235, c - s * 0.16, s * 0.07, s * 0.14); g.fillRect(c + s * 0.165, c - s * 0.16, s * 0.07, s * 0.14); }
  // eyes, brows, nose, mouth
  g.fillStyle = '#1d1a2e';
  for (const d of [-1, 1]) { g.beginPath(); g.arc(c + d * s * 0.085, c - s * 0.01, s * 0.022, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = f.hair === 5 ? '#5a4030' : hair; g.lineWidth = s * 0.02; g.lineCap = 'round';
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(c + d * s * 0.05, c - s * 0.06); g.lineTo(c + d * s * 0.12, c - s * 0.07); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(c, c + s * 0.01); g.lineTo(c - s * 0.02, c + s * 0.07); g.lineTo(c + s * 0.01, c + s * 0.075); g.stroke();
  if (f.beard) { g.fillStyle = HAIR[f.hair === 5 ? 1 : f.hair]; g.beginPath(); g.ellipse(c, c + s * 0.15, s * 0.19, s * 0.13, 0, 0, Math.PI); g.fill(); }
  g.strokeStyle = '#8a2b2b'; g.lineWidth = s * 0.02; g.beginPath(); g.arc(c, c + s * 0.1, s * 0.06, 0.2, Math.PI - 0.2); g.stroke();
  if (f.moustache) { g.fillStyle = HAIR[f.hair === 5 ? 1 : f.hair] === HAIR[4] ? '#8d8d96' : HAIR[f.hair === 5 ? 1 : f.hair]; g.beginPath(); g.ellipse(c - s * 0.045, c + s * 0.1, s * 0.05, s * 0.02, 0.2, 0, Math.PI * 2); g.ellipse(c + s * 0.045, c + s * 0.1, s * 0.05, s * 0.02, -0.2, 0, Math.PI * 2); g.fill(); }
  if (f.glasses) { g.strokeStyle = '#111'; g.lineWidth = s * 0.018; for (const d of [-1, 1]) { g.beginPath(); g.arc(c + d * s * 0.085, c - s * 0.01, s * 0.055, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(c - s * 0.03, c - s * 0.01); g.lineTo(c + s * 0.03, c - s * 0.01); g.stroke(); }
  if (f.hat) { g.fillStyle = '#2b6bd6'; g.beginPath(); g.roundRect(c - s * 0.2, c - s * 0.4, s * 0.4, s * 0.2, s * 0.06); g.fill(); g.fillRect(c - s * 0.29, c - s * 0.22, s * 0.58, s * 0.05); }
  g.restore();
}
// a face as an image URL (cached), for <img> tags
export function faceURL(f, s = 160) {
  const k = JSON.stringify(f) + s;
  if (!cache.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = s; drawFace(cv.getContext('2d'), f, s); cache.set(k, cv.toDataURL()); }
  return cache.get(k);
}
