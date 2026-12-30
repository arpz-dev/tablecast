// Shared 3D helpers: engine, table, die, animations and materials.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE, RoundedBoxGeometry };

// ---------- Animations ----------
const anims = new Set();
export const ease = {
  linear: t => t,
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
export function animate(duration, fn, { delay = 0, easing = ease.inOut } = {}) {
  return new Promise(resolve => {
    anims.add({ start: performance.now() + delay, duration, fn, easing, resolve });
  });
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
function stepAnims(now) {
  for (const a of anims) {
    if (now < a.start) continue;
    const t = Math.min(1, (now - a.start) / a.duration);
    a.fn(a.easing(t), t);
    if (t >= 1) { anims.delete(a); a.resolve(); }
  }
}

// Moves an object along an arcing hop
export function hop(obj, to, { height = 0.6, duration = 260, delay = 0 } = {}) {
  const from = obj.position.clone();
  return animate(duration, (e, t) => {
    obj.position.lerpVectors(from, to, e);
    obj.position.y = THREE.MathUtils.lerp(from.y, to.y, e) + Math.sin(t * Math.PI) * height;
  }, { delay });
}

// ---------- Procedural textures ----------
export function canvasTex(w, h, draw, { repeat, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

export function woodTexture(base = '#6b3d1f', dark = '#3e2210') {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * h, amp = 6 + Math.random() * 18, len = 0.002 + Math.random() * 0.006;
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? '30,15,5' : '150,90,50'},${0.05 + Math.random() * 0.12})`;
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * len + i) * amp);
      g.stroke();
    }
    const grd = g.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w * 0.8);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, dark + '55');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

export function feltTexture(color = '#0f5a3c') {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 18;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [6, 6] });
}

// ---------- Engine ----------
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const dpr = window.devicePixelRatio || 1;
    // a weak machine (few cores / little memory) starts with cheaper settings
    this.weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    // on dense screens the extra pixels already smooth the edges, so MSAA is not worth its cost there
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5 && !this.weak, powerPreference: 'high-performance', stencil: false });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.weak ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.shadowSize = this.weak ? 1024 : 2048;
    this.deviceDpr = Math.min(dpr, 2);
    this.maxDpr = this.dpr = this.deviceDpr;
    this.renderer.setPixelRatio(this.dpr);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.scene = null; this.view = null;
    this.frameTimes = [];
    this.clock = new THREE.Clock();
    this.size = new THREE.Vector2();
    this.fpsCap = 0; this.lastFrame = 0; this.slowStreak = 0;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop(() => this.loop());
    // nothing to draw while the tab is hidden; the clock restarts so animations don't jump on return
    document.addEventListener('visibilitychange', () => this.pause(this.paused));
  }

  // stop drawing altogether (the catalogue grid shows no 3D); also stopped while the tab is hidden
  pause(on) {
    this.paused = !!on;
    if (on || document.hidden) this.renderer.setAnimationLoop(null);
    else { this.clock.getDelta(); this.renderer.setAnimationLoop(() => this.loop()); }
  }

  // 'home': the catalogue's dimmed background demo, drawn at 30 fps and a lower resolution; 'game': full quality
  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.fpsCap = mode === 'home' ? 30 : 0;
    this.maxDpr = mode === 'home' ? Math.min(this.deviceDpr, 1.25) : this.deviceDpr;
    this.dpr = Math.min(this.dpr, this.maxDpr) || this.maxDpr;
    if (mode === 'game') this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr); this.resize();
    this.frameTimes.length = 0;
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    // keep the drawing buffer within about 2.4 million pixels (a 4K TV at 2x would be 33 million)
    const budget = Math.sqrt(2.4e6 / Math.max(1, w * h));
    if (this.dpr > budget) { this.dpr = Math.max(0.75, budget); this.renderer.setPixelRatio(this.dpr); }
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.view?.onResize?.(w / h);
  }

  setView(view) {
    if (this.view) this.view.dispose?.();
    this.view = view;
    this.scene = view ? view.scene : null;
    if (view) { view.scene.environment = this.envMap; view.onResize?.(this.camera.aspect); }
  }

  loop() {
    const now = performance.now();
    if (this.fpsCap && now - this.lastFrame < 1000 / this.fpsCap - 3) return;
    this.lastFrame = now;
    const dt = Math.min(0.05, this.clock.getDelta());
    stepAnims(now);
    if (!this.scene) return;
    this.view.tick?.(dt, now / 1000);
    const vps = this.view.viewports?.();
    if (vps && vps.length) this.renderSplit(vps);
    else this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }

  // Split screen: each viewport is { camera, rect: [x, y, w, h] } in 0..1 screen units (origin top-left)
  renderSplit(vps) {
    const r = this.renderer, size = r.getSize(this.size);
    const gap = 3;
    r.setScissorTest(false); r.setClearColor('#050505', 1); r.clear();
    r.setScissorTest(true);
    for (const vp of vps) {
      const [x, y, w, h] = vp.rect;
      const px = Math.round(x * size.x) + (x > 0 ? gap : 0), pw = Math.round(w * size.x) - (x > 0 ? gap : 0) - (x + w < 0.999 ? gap : 0);
      const pyTop = Math.round(y * size.y) + (y > 0 ? gap : 0), ph = Math.round(h * size.y) - (y > 0 ? gap : 0) - (y + h < 0.999 ? gap : 0);
      const py = size.y - pyTop - ph;
      r.setViewport(px, py, pw, ph); r.setScissor(px, py, pw, ph);
      vp.camera.aspect = pw / ph; vp.camera.updateProjectionMatrix();
      r.render(this.scene, vp.camera);
    }
    r.setScissorTest(false);
    r.setViewport(0, 0, size.x, size.y);
  }

  // Standard layouts for n split-screen panes
  static splitRects(n) {
    if (n <= 1) return [[0, 0, 1, 1]];
    if (n === 2) return [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    if (n === 3) return [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0.25, 0.5, 0.5, 0.5]];
    if (n === 4) return [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    const t = 1 / 3, r = [[0, 0, t, 0.5], [t, 0, t, 0.5], [2 * t, 0, t, 0.5]];
    if (n === 5) return [...r, [t / 2, 0.5, t, 0.5], [t * 1.5, 0.5, t, 0.5]];
    return [...r, [0, 0.5, t, 0.5], [t, 0.5, t, 0.5], [2 * t, 0.5, t, 0.5]];
  }

  // lower the resolution on slow machines to keep things smooth; if that is not enough, drop the soft shadows
  // and the blurred glass of the menus (body.lowfx)
  adapt(dt) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 60) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    const target = this.fpsCap ? 1 / this.fpsCap : 1 / 60;
    if (avg > target * 1.45) {
      if (this.dpr > 0.75) { this.dpr = Math.max(0.75, this.dpr - 0.25); this.renderer.setPixelRatio(this.dpr); this.resize(); }
      else if (++this.slowStreak >= 2 && !this.lowfx) {
        this.lowfx = true; document.body.classList.add('lowfx');
        this.renderer.shadowMap.type = THREE.BasicShadowMap; this.shadowSize = 512;
        this.scene?.traverse(o => { if (o.isLight && o.shadow?.map) { o.shadow.mapSize.set(512, 512); o.shadow.map.dispose(); o.shadow.map = null; } });
      }
    } else if (avg < target * 1.05 && this.dpr < this.maxDpr) { this.slowStreak = 0; this.dpr = Math.min(this.maxDpr, this.dpr + 0.25); this.renderer.setPixelRatio(this.dpr); this.resize(); }
  }

  // One-off render to an image (card thumbnails)
  snapshot(view, w, h) {
    const prevView = this.view, prevScene = this.scene, prevAspect = this.camera.aspect;
    const size = this.renderer.getSize(new THREE.Vector2());
    view.scene.environment = this.envMap;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    view.onResize?.(w / h);
    view.tick?.(0, 0);
    this.renderer.render(view.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/jpeg', 0.78);
    this.view = prevView; this.scene = prevScene;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(size.x, size.y, false);
    this.camera.aspect = prevAspect; this.camera.updateProjectionMatrix();
    prevView?.onResize?.(prevAspect);
    return url;
  }
}

// ---------- Base scene with table and lights ----------
export class BaseView {
  constructor(engine, { felt = '#123a5c', tableRadius = 16, table = true } = {}) {
    this.engine = engine;
    this.camera = engine.camera;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#0a0a0a');
    s.fog = new THREE.Fog('#0a0a0a', 40, 90);

    s.add(new THREE.HemisphereLight('#c9d6ff', '#2a1a3a', 0.6));
    const key = this.key = new THREE.DirectionalLight('#fff4e0', 2.2);
    key.position.set(8, 22, 12);
    key.castShadow = true;
    key.shadow.mapSize.set(engine.shadowSize || 2048, engine.shadowSize || 2048);
    const sc = key.shadow.camera; sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 1; sc.far = 60;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    s.add(key);
    const rim = new THREE.DirectionalLight('#8a6cff', 0.9); rim.position.set(-14, 8, -14); s.add(rim);

    if (table) this.buildTable(felt, tableRadius); else this.tableTop = 0;

    this.camTarget = new THREE.Vector3(0, 0, 0);
    this.camBase = { dist: 26, height: 20, angle: 0 };
    this.orbit = 0; this.autoOrbit = 0;
    this.dragYaw = 0; this.dragPitch = 0;
  }

  buildTable(felt, tableRadius) {
    const s = this.scene;
    // round wooden table with felt
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0.05 });
    const table = new THREE.Mesh(new THREE.CylinderGeometry(tableRadius + 1.2, tableRadius + 0.6, 1.2, 96), wood);
    table.position.y = -0.62; table.receiveShadow = true; s.add(table);
    const feltMat = new THREE.MeshStandardMaterial({ map: feltTexture(felt), roughness: 0.95 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(tableRadius, tableRadius, 0.05, 96), feltMat);
    top.position.y = -0.0; top.receiveShadow = true; s.add(top);
    this.tableTop = 0.025;

    // floor with a soft glow
    const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshStandardMaterial({ color: '#100c26', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -9; s.add(floor);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({
      map: canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(140,90,255,0.45)'); r.addColorStop(1, 'rgba(140,90,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
      transparent: true, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -8.9; s.add(glow);
  }

  // gently swaying camera to keep the scene alive
  updateCamera(t) {
    const b = this.camBase;
    const ang = b.angle + this.orbit + this.dragYaw + (this.autoOrbit ? t * this.autoOrbit : Math.sin(t * 0.15) * 0.06);
    const h = b.height * (1 + this.dragPitch);
    this.camera.position.set(Math.sin(ang) * b.dist, h, Math.cos(ang) * b.dist);
    this.camera.lookAt(this.camTarget);
  }

  onResize(aspect) {
    // pull the camera back on narrow screens
    this.aspectScale = aspect < 1.6 ? Math.min(1.9, 1.6 / aspect) : 1;
  }

  tick(dt, t) {
    const sc = this.aspectScale || 1;
    const b = this.camBase;
    const save = { dist: b.dist, height: b.height };
    b.dist *= sc; b.height *= sc;
    this.updateCamera(t);
    b.dist = save.dist; b.height = save.height;
    this.frame?.(dt, t);
  }

  // DOM layer drawn over the 3D view (split-screen labels, scorecards...). Only game views use it.
  getOverlay() {
    if (!this.overlay) {
      this.overlay = document.createElement('div');
      this.overlay.className = 'vp-overlay';
      document.getElementById('game')?.appendChild(this.overlay);
    }
    return this.overlay;
  }

  dispose() {
    this.overlay?.remove(); this.overlay = null;
    this.scene.traverse(o => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) { if (m.userData?.shared) continue; m.map?.dispose(); m.dispose(); }
    });
  }
}

// ---------- Token materials ----------
const matCache = new Map();
export function plastic(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.15, ...opts });
    m.userData.shared = true;
    matCache.set(key, m);
  }
  return matCache.get(key);
}

// ---------- Die ----------
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export function pipFace(n, { bg = '#fbfbf7', pip = '#16162a', red = true } = {}) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, w);
    for (const [x, y] of PIPS[n]) {
      g.fillStyle = n === 1 && red ? '#d6202f' : pip;
      g.beginPath(); g.arc(w / 2 + x * w * 0.27, w / 2 + y * w * 0.27, n === 1 ? w * 0.12 : w * 0.085, 0, Math.PI * 2); g.fill();
    }
  });
}
// BoxGeometry faces: +x,-x,+y,-y,+z,-z
const FACE_VALUES = [2, 5, 1, 6, 3, 4];
const UP_ROT = {
  1: new THREE.Euler(0, 0, 0), 6: new THREE.Euler(Math.PI, 0, 0), 2: new THREE.Euler(0, 0, Math.PI / 2),
  5: new THREE.Euler(0, 0, -Math.PI / 2), 3: new THREE.Euler(-Math.PI / 2, 0, 0), 4: new THREE.Euler(Math.PI / 2, 0, 0),
};
export class Die {
  constructor(scene, size = 1.1) {
    const mats = FACE_VALUES.map(v => new THREE.MeshPhysicalMaterial({ map: pipFace(v), roughness: 0.3, clearcoat: 0.6 }));
    this.mesh = new THREE.Mesh(new RoundedBoxGeometry(size, size, size, 4, size * 0.14), mats);
    this.mesh.castShadow = true;
    this.size = size;
    this.mesh.position.set(0, size / 2, 0);
    scene.add(this.mesh);
  }
  async roll(value, to, from) {
    const m = this.mesh, h = this.size / 2;
    const start = from ? from.clone() : m.position.clone();
    const end = to.clone(); end.y = h;
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI * 2);
    const final = yaw.multiply(new THREE.Quaternion().setFromEuler(UP_ROT[value]));
    const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    const spin = Math.PI * (6 + Math.random() * 4);
    const tmp = new THREE.Quaternion();
    await animate(1100, (e, t) => {
      m.position.lerpVectors(start, end, e);
      // two bounces
      const b = t < 0.6 ? Math.sin(t / 0.6 * Math.PI) * 2.4 : Math.sin((t - 0.6) / 0.4 * Math.PI) * 0.5;
      m.position.y = h + b;
      tmp.setFromAxisAngle(axis, spin * Math.pow(1 - e, 2));
      m.quaternion.copy(final).multiply(tmp);
    }, { easing: ease.out });
  }
}

// ---------- Lathe-turned pieces ----------
export function latheFromPoints(pts, segments = 40) {
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segments);
  g.computeVertexNormals();
  return g;
}

// Floating label (text sprite)
export function labelSprite(text, { color = '#fff', bg = 'rgba(15,12,40,0.85)', size = 1, border = null } = {}) {
  const tex = canvasTex(512, 128, (g, w, h) => {
    g.font = '700 64px Inter, system-ui, sans-serif';
    const tw = Math.min(w - 20, g.measureText(text).width + 60);
    g.fillStyle = bg;
    const x = (w - tw) / 2, r = 50;
    g.beginPath(); g.roundRect(x, 10, tw, h - 20, r); g.fill();
    if (border) { g.strokeStyle = border; g.lineWidth = 8; g.stroke(); }
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3, w - 50);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(4 * size, 1 * size, 1);
  sp.renderOrder = 10;
  return sp;
}
