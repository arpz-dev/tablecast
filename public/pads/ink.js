// Drawings for the drawing games, shared by the phone (where you draw) and the big screen (where it shows).
// A drawing is a list of strokes { c: colour index, w: width 1-3, p: [x0, y0, x1, y1...] } with coordinates
// from 0 to 1000 on a 4:3 sheet, or { e: emoji } for what a bot "draws".
export const INK = ['#16162a', '#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#9333ea', '#8b5a2b', '#ffffff'];
export const WIDTHS = [0, 6, 14, 30]; // in sheet units (of 1000)
export const ASPECT = 4 / 3;

// draw strokes on a 2D canvas context of size w×h. progress (0-1) reveals a bot's emoji from top to bottom.
export function drawInk(g, strokes, w, h, { bg = '#fdfcf7', progress = 1 } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const sx = w / 1000, sy = h / 1000;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of strokes || []) {
    if (!s) continue;
    if (s.e) {
      g.save(); g.beginPath(); g.rect(0, 0, w, h * Math.min(1, progress)); g.clip();
      g.font = `${Math.round(h * 0.62)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.e, w / 2, h / 2 + h * 0.04); g.restore();
      continue;
    }
    const p = s.p; if (!p || p.length < 2) continue;
    g.strokeStyle = INK[s.c] || INK[0]; g.fillStyle = g.strokeStyle; g.lineWidth = Math.max(1.5, (WIDTHS[s.w] || 6) * sx);
    if (p.length === 2) { g.beginPath(); g.arc(p[0] * sx, p[1] * sy, g.lineWidth / 2, 0, Math.PI * 2); g.fill(); continue; }
    g.beginPath(); g.moveTo(p[0] * sx, p[1] * sy);
    for (let k = 2; k < p.length; k += 2) g.lineTo(p[k] * sx, p[k + 1] * sy);
    g.stroke();
  }
}

// a stroke as received from a phone, made safe to keep
export function cleanStroke(s) {
  if (!s || typeof s !== 'object') return null;
  if (typeof s.e === 'string') return { e: s.e.slice(0, 8) };
  if (!Array.isArray(s.p)) return null;
  const p = s.p.slice(0, 800).map(v => Math.max(0, Math.min(1000, Math.round(Number(v) || 0))));
  if (p.length % 2) p.pop();
  return p.length ? { c: Math.max(0, Math.min(INK.length - 1, s.c | 0)), w: Math.max(1, Math.min(3, s.w | 0 || 1)), p } : null;
}

// The drawing sheet on the phone. send(stroke, live) is called while drawing (live) and when a stroke ends.
// blind: the strokes are not shown on the phone (only on the big screen) - for blind drawing.
export class InkPad {
  constructor(el, { send, blind = false }) {
    this.el = el; this.send = send; this.blind = blind; this.strokes = []; this.c = 0; this.w = 1;
    el.innerHTML = `<div class="inksheet"><canvas></canvas>${blind ? '<div class="inkblind">🙈</div>' : ''}</div>
      <div class="inktools">${INK.map((c, i) => `<button class="inkc ${i === 0 ? 'sel' : ''}" data-c="${i}" style="--k:${c}"></button>`).join('')}
      <button class="inkw" data-w="1">•</button><button class="inkw sel" data-w="2">●</button><button class="inkw" data-w="3">⬤</button>
      <button class="inkx" data-x="undo">↶</button><button class="inkx" data-x="clear">🗑</button></div>`;
    this.cv = el.querySelector('canvas'); this.g = this.cv.getContext('2d'); this.w = 2;
    el.querySelector('.inktools').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) { this.c = +b.dataset.c; el.querySelectorAll('.inkc').forEach(x => x.classList.toggle('sel', x === b)); }
      if (b.dataset.w) { this.w = +b.dataset.w; el.querySelectorAll('.inkw').forEach(x => x.classList.toggle('sel', x === b)); }
      if (b.dataset.x === 'undo') { this.strokes.pop(); this.redraw(); this.send(null, false, 'undo'); }
      if (b.dataset.x === 'clear') { this.strokes = []; this.redraw(); this.send(null, false, 'clear'); }
    });
    this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el.querySelector('.inksheet'));
    let cur = null, lastLive = 0;
    const pt = e => { const r = this.cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 1000)].map(v => Math.max(0, Math.min(1000, v))); };
    this.cv.addEventListener('pointerdown', e => { if (this.locked) return; e.preventDefault(); this.cv.setPointerCapture(e.pointerId); cur = { c: this.c, w: this.w, p: pt(e) }; this.strokes.push(cur); this.drawing = true; this.redraw(); });
    this.cv.addEventListener('pointermove', e => {
      if (!cur) return;
      const [x, y] = pt(e), p = cur.p;
      if (Math.abs(x - p[p.length - 2]) + Math.abs(y - p[p.length - 1]) < 6) return;
      if (p.length >= 798) { this.end(cur); cur = { c: this.c, w: this.w, p: [p[p.length - 2], p[p.length - 1]] }; this.strokes.push(cur); }
      cur.p.push(x, y); this.redraw();
      if (performance.now() - lastLive > 250) { lastLive = performance.now(); this.send(cur, true); }
    });
    const up = () => { if (cur) this.end(cur); cur = null; this.drawing = false; this.redraw(); };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
  }
  end(s) { this.send(s, false); }
  resize() {
    const box = this.el.querySelector('.inksheet'), r = box.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.width / ASPECT * dpr);
    this.redraw();
  }
  redraw() {
    const { g, cv } = this;
    if (this.blind) {
      // only a dot where the finger is: the drawing itself is on the big screen
      g.fillStyle = '#1d1840'; g.fillRect(0, 0, cv.width, cv.height);
      const s = this.strokes[this.strokes.length - 1];
      if (s?.p && this.drawing) { const p = s.p; g.fillStyle = INK[s.c] === '#ffffff' ? '#aaa' : INK[s.c]; g.beginPath(); g.arc(p[p.length - 2] / 1000 * cv.width, p[p.length - 1] / 1000 * cv.height, 10, 0, 7); g.fill(); }
      return;
    }
    drawInk(g, this.strokes, cv.width, cv.height);
  }
  reset() { this.strokes = []; this.redraw(); }
  stop() { this.ro?.disconnect(); }
}
