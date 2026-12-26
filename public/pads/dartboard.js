// The dartboard drawing, shared by the big screen (as a texture) and the phone (as a canvas).
import { ORDER, R } from '../games/darts.js';

export function drawBoard(g, w) {
  const c = w / 2, rr = w / 2 / 1.32; // leave room for the numbers
  g.fillStyle = '#111'; g.beginPath(); g.arc(c, c, w / 2, 0, Math.PI * 2); g.fill();
  const ring = (r0, r1, colA, colB) => {
    for (let k = 0; k < 20; k++) {
      const a0 = (k * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180;
      g.fillStyle = k % 2 ? colB : colA;
      g.beginPath(); g.arc(c, c, r1 * rr, a0, a1); g.arc(c, c, r0 * rr, a1, a0, true); g.closePath(); g.fill();
    }
  };
  ring(R.outer, R.tripleIn, '#1b1b1b', '#efe3c4');
  ring(R.tripleIn, R.tripleOut, '#d21f2f', '#13874b');
  ring(R.tripleOut, R.doubleIn, '#1b1b1b', '#efe3c4');
  ring(R.doubleIn, 1, '#d21f2f', '#13874b');
  g.fillStyle = '#13874b'; g.beginPath(); g.arc(c, c, R.outer * rr, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d21f2f'; g.beginPath(); g.arc(c, c, R.bull * rr, 0, Math.PI * 2); g.fill();
  // wires
  g.strokeStyle = 'rgba(200,200,210,.75)'; g.lineWidth = w / 700;
  for (const r of [R.outer, R.tripleIn, R.tripleOut, R.doubleIn, 1]) { g.beginPath(); g.arc(c, c, r * rr, 0, Math.PI * 2); g.stroke(); }
  for (let k = 0; k < 20; k++) { const a = (k * 18 - 9 - 90) * Math.PI / 180; g.beginPath(); g.moveTo(c + Math.cos(a) * R.outer * rr, c + Math.sin(a) * R.outer * rr); g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); g.stroke(); }
  g.fillStyle = '#fff'; g.font = `700 ${w / 17}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  ORDER.forEach((n, k) => { const a = (k * 18 - 90) * Math.PI / 180; g.fillText(String(n), c + Math.cos(a) * rr * 1.16, c + Math.sin(a) * rr * 1.16); });
}
