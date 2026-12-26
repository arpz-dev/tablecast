// Builds the static, peer-to-peer version of TableCast into dist/ (this is what GitHub Pages serves).
// Usage: npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const NM = path.join(ROOT, 'node_modules');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); };

fs.rmSync(DIST, { recursive: true, force: true });
copy(path.join(ROOT, 'public'), DIST); // public/config.js already selects peer-to-peer mode

// only the third-party files the pages load
const vendor = {
  'three/build/three.module.js': 'three/build/three.module.js',
  'three/build/three.core.js': 'three/build/three.core.js',
  'three/examples/jsm/environments/RoomEnvironment.js': 'three/examples/jsm/environments/RoomEnvironment.js',
  'three/examples/jsm/geometries/RoundedBoxGeometry.js': 'three/examples/jsm/geometries/RoundedBoxGeometry.js',
  'three/examples/jsm/utils/BufferGeometryUtils.js': 'three/examples/jsm/utils/BufferGeometryUtils.js',
  'three/LICENSE': 'three/LICENSE',
  'peerjs/dist/peerjs.min.js': 'peerjs/peerjs.min.js',
  'peerjs/LICENSE': 'peerjs/LICENSE',
  'qrcode-generator/qrcode.js': 'qrcode-generator/qrcode.js',
  'qrcode-generator/LICENSE': 'qrcode-generator/LICENSE',
};
for (const [from, to] of Object.entries(vendor)) {
  const src = path.join(NM, from);
  if (fs.existsSync(src)) copy(src, path.join(DIST, 'vendor', to));
  else if (!from.endsWith('LICENSE')) throw new Error('Missing ' + src + ' (run npm install)');
}
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
console.log('Static site ready in dist/');
