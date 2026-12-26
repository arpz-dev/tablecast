// A square wooden board with an N x N grid, shared by checkers, reversi and others.
import { THREE, canvasTex, woodTexture } from './common.js';

// light/dark: square colours (dark === light gives a plain grid with lines)
export function squareBoard(scene, { n = 8, cell = 1.2, light = '#ecd9b4', dark = '#7a4a2a', lines = null, frame = '#5a3218', y = 0.025, border = 0.7 } = {}) {
  const size = n * cell, total = size + border * 2;
  const tex = canvasTex(1024, 1024, (g, w) => {
    const pad = w * border / total, cs = (w - pad * 2) / n;
    g.fillStyle = frame; g.fillRect(0, 0, w, w);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      g.fillStyle = (r + c) % 2 ? dark : light;
      g.fillRect(pad + c * cs, pad + r * cs, cs + 0.5, cs + 0.5);
    }
    if (lines) {
      g.strokeStyle = lines; g.lineWidth = 3;
      for (let i = 0; i <= n; i++) {
        g.beginPath(); g.moveTo(pad + i * cs, pad); g.lineTo(pad + i * cs, w - pad); g.stroke();
        g.beginPath(); g.moveTo(pad, pad + i * cs); g.lineTo(w - pad, pad + i * cs); g.stroke();
      }
    }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6; g.strokeRect(pad, pad, w - pad * 2, w - pad * 2);
  });
  const side = new THREE.MeshStandardMaterial({ map: woodTexture('#6d4020'), roughness: 0.5 });
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const h = 0.4;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(total, h, total), [side, side, top, side, side, side]);
  mesh.position.y = y + h / 2; mesh.receiveShadow = mesh.castShadow = true;
  scene.add(mesh);
  const surface = y + h;
  // row 0 is nearest the camera
  const pos = (r, c) => new THREE.Vector3((c - (n - 1) / 2) * cell, surface, ((n - 1) / 2 - r) * cell);
  return { mesh, surface, pos, size };
}

// A flat marker to highlight a square (last move, selection)
export function marker(scene, cell, color = '#ffe066') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(cell * 0.96, cell * 0.96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
  return m;
}
