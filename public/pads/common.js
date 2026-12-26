// Helpers for the phone controllers in this folder.
// A controller exports { mount(area, ctx), update(area, ctx) }: mount builds the screen once, update refreshes it on every state.

// A square grid of tappable cells. cell(i) returns { cls, html }. Taps call onTap(i).
export function gridHTML(cols, rows, cell, { cls = '' } = {}) {
  let h = `<div class="pgrid ${cls}" style="--cols:${cols};--rows:${rows}">`;
  for (let i = 0; i < cols * rows; i++) { const c = cell(i) || {}; h += `<button class="pc ${c.cls || ''}" data-i="${i}">${c.html || ''}</button>`; }
  return h + '</div>';
}
export function onGridTap(root, fn) {
  root.addEventListener('click', e => {
    const b = e.target.closest('.pc'); if (!b || !root.contains(b)) return;
    fn(Number(b.dataset.i), b);
  });
}

// A one-line hint under the board
export const hint = text => `<div class="phint">${text}</div>`;

// Swipe-up gesture area (bowling, darts). Reports { dx, dy, speed, curve, x0 } normalised to the area size.
export function swipeArea(el, onSwipe) {
  let pts = null;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts = [{ x: e.clientX, y: e.clientY, t: performance.now() }]; el.classList.add('touch'); });
  el.addEventListener('pointermove', e => { if (pts) pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); });
  const end = () => {
    el.classList.remove('touch');
    if (!pts || pts.length < 3) { pts = null; return; }
    const r = el.getBoundingClientRect(), a = pts[0], b = pts[pts.length - 1];
    const dy = (a.y - b.y) / r.height, dx = (b.x - a.x) / r.width;
    // speed from the last part of the gesture, in area heights per second
    const tail = pts.filter(p => p.t > b.t - 120); const ta = tail[0] || a;
    const speed = ((ta.y - b.y) / r.height) / Math.max(0.016, (b.t - ta.t) / 1000);
    // curve: how far the middle of the path bends away from the straight line
    const mid = pts[Math.floor(pts.length / 2)];
    const lineX = a.x + (b.x - a.x) * ((a.y - mid.y) / Math.max(1, a.y - b.y));
    const curve = (mid.x - lineX) / r.width;
    pts = null;
    if (dy > 0.12) onSwipe({ dx, dy, speed, curve, x0: (a.x - r.left) / r.width });
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { pts = null; el.classList.remove('touch'); });
}
