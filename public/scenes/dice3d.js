// Small dice that share their materials, for games with many dice on the table at once.
import { THREE, pipFace, RoundedBoxGeometry } from './common.js';

const FACE_VALUES = [2, 5, 1, 6, 3, 4];
const UP = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [0, 0, Math.PI / 2], 5: [0, 0, -Math.PI / 2], 3: [-Math.PI / 2, 0, 0], 4: [Math.PI / 2, 0, 0] };
let mats = null, geo = null;
export function dieMesh(size = 0.6) {
  mats ||= FACE_VALUES.map(v => { const m = new THREE.MeshStandardMaterial({ map: pipFace(v), roughness: 0.35 }); m.userData.shared = true; return m; });
  geo ||= Object.assign(new RoundedBoxGeometry(1, 1, 1, 3, 0.14), {});
  geo.userData.shared = true;
  const m = new THREE.Mesh(geo, mats); m.scale.setScalar(size); m.castShadow = true;
  return m;
}
// turn a die so `value` faces up, with a yaw
export function showFace(m, value, yaw = 0) {
  const [x, y, z] = UP[value] || UP[1];
  m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)));
}
