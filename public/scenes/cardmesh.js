// Playing-card meshes shared by the card games: a thin rounded slab with a printed face and a patterned back.
import { THREE, RoundedBoxGeometry, canvasTex } from './common.js';
import { SUITS, RANKS, red } from '../games/cards.js';
import { PALO_SYM, PALO_COL } from '../games/spanish.js';

export const CARD = { w: 1.25, h: 1.75, t: 0.025 };
let geo, backMat, sideMat;
const faces = new Map();

function backTexture() {
  return canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, '#6d28d9'); r.addColorStop(1, '#db2777');
    g.fillStyle = r; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 18); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3;
    for (let k = -h; k < w + h; k += 22) { g.beginPath(); g.moveTo(k, 14); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k + h, 14); g.lineTo(k, h); g.stroke(); }
    // a symmetric emblem, so the back looks the same whichever way up the card lies
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w / 2, h / 2 - 46); g.lineTo(w / 2 + 34, h / 2); g.lineTo(w / 2, h / 2 + 46); g.lineTo(w / 2 - 34, h / 2); g.closePath(); g.fill();
    g.fillStyle = '#db2777'; g.beginPath(); g.arc(w / 2, h / 2, 12, 0, Math.PI * 2); g.fill();
  });
}
// face(text, color) or a French card { r, s }; the newer games pass { key, paint(g, w, h) } to draw their own face
function faceTexture(card) {
  return canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ddd6c8'; g.lineWidth = 4; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 16); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (card.paint) { card.paint(g, w, h); return; }
    if (card.sym) { g.font = '150px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.fillText(card.sym, w / 2, h / 2 + 8); return; }
    if (card.es) {
      // Spanish deck: the suit's colour as a frame, the number in the corners, the suit (and the figure) in the middle
      const col = PALO_COL[card.s], emo = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      g.strokeStyle = col; g.lineWidth = 10; g.beginPath(); g.roundRect(22, 22, w - 44, h - 44, 12); g.stroke();
      g.fillStyle = col; g.font = '900 56px Inter, system-ui, sans-serif'; g.fillText(card.r, 52, 58);
      g.save(); g.translate(w - 52, h - 58); g.rotate(Math.PI); g.fillText(card.r, 0, 0); g.restore();
      if (card.r > 7) { g.font = `100px ${emo}`; g.fillText(card.r === 12 ? '👑' : card.r === 11 ? '🐴' : '🧒', w / 2, h / 2 - 50); g.font = `86px ${emo}`; g.fillText(PALO_SYM[card.s], w / 2, h / 2 + 70); }
      else { g.font = `${card.r === 1 ? 150 : 110}px ${emo}`; g.fillText(PALO_SYM[card.s], w / 2, h / 2 + 8); if (card.r > 1) { g.font = '800 40px Inter, sans-serif'; g.fillText('×' + card.r, w / 2, h - 70); } }
      return;
    }
    const col = red(card) ? '#d01c32' : '#15152a', rank = RANKS[card.r], suit = SUITS[card.s];
    g.fillStyle = col;
    g.font = '800 58px Inter, system-ui, sans-serif'; g.fillText(rank, 46, 50);
    g.font = '52px serif'; g.fillText(suit, 46, 104);
    g.save(); g.translate(w - 46, h - 50); g.rotate(Math.PI); g.font = '800 58px Inter, system-ui, sans-serif'; g.fillText(rank, 0, 0); g.font = '52px serif'; g.fillText(suit, 0, -54); g.restore();
    g.font = card.r > 10 ? '800 120px Inter, system-ui, sans-serif' : '150px serif';
    g.fillText(card.r > 10 ? rank : suit, w / 2, h / 2 + 6);
  });
}
const keyOf = c => c.key || c.sym || `${c.es ? 'es' : ''}${c.r}${c.s}`;
function faceMat(card) {
  const k = keyOf(card);
  if (!faces.has(k)) { const m = new THREE.MeshStandardMaterial({ map: faceTexture(card), roughness: 0.5 }); m.userData.shared = true; faces.set(k, m); }
  return faces.get(k);
}

// A card lying flat, face up (y+) showing `card`, or face down when card is null.
export function cardMesh(card) {
  geo ||= Object.assign(new RoundedBoxGeometry(CARD.w, CARD.t, CARD.h, 2, 0.01), { userData: { shared: true } });
  if (!backMat) { backMat = new THREE.MeshStandardMaterial({ map: backTexture(), roughness: 0.5 }); backMat.userData.shared = true; sideMat = new THREE.MeshStandardMaterial({ color: '#f2efe6' }); sideMat.userData.shared = true; }
  // BoxGeometry groups: +x,-x,+y,-y,+z,-z. The top (+y) is the face, the bottom (-y) the back.
  const m = new THREE.Mesh(geo, [sideMat, sideMat, card ? faceMat(card) : backMat, backMat, sideMat, sideMat]);
  m.castShadow = true;
  m.userData.card = card;
  return m;
}
// Change what a card shows (a hidden card turned over, for instance)
export function setFace(m, card) { m.material[2] = card ? faceMat(card) : backMat; m.userData.card = card; }
// The back pattern, face up: for cards you can't see yet
export function faceDown(m) { m.rotation.z = Math.PI; }
