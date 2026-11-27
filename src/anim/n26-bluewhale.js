// Nov 26 (Kytheros Day 17) answer animation: "Blue whale" (How many tonnes did the heaviest blue whale ever recorded weigh?).
// Underwater side view, the world scrolls past as a mottled blue whale glides left to right over a kelp-and-sand seabed under
// god rays. A tiny scuba diver (fixed size) swims along as the yardstick. The whale GROWS with the count (size ~ cube root of the
// displayed tonnes), from calf-sized to giant; it stops growing on the player's guess. Count UP from 0. Real answer never used.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutQuart = (k) => 1 - (1 - k) ** 4;
export const UNIT = 'TONNES';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.3, c1: 2.55, outStart: 3.32 };
const MAXN = 1000;
const VW = 88;
const WL = 57;            // whale body length in voxels (head at +x)
const WCX = 29;           // centre of the whale in model x
const SMAX = 1.0, SMIN = 0.2;
const sizeOf = (c) => Math.max(SMIN, Math.min(SMAX, Math.cbrt(c / 235)));   // tonnes -> linear size

// ---------------- voxel models (all inside this file) ----------------
const lerp = (a, b, k) => a + (b - a) * k;
function prof(x) {          // half-height, half-width of the body at model-x
  const sm = smooth;
  if (x <= 12) { const t = x / 12; return [1.7 + 1.9 * t, 1.3 + 1.8 * t]; }
  if (x <= 32) { const t = sm((x - 12) / 20); return [lerp(3.6, 7.5, t), lerp(3.1, 7.0, t)]; }
  if (x <= 46) { const t = (x - 32) / 14; return [lerp(7.5, 6.6, t), lerp(7.0, 7.1, t)]; }
  const t = (x - 46) / 11; return [6.6 - 2.8 * t ** 1.6, 7.1 - 2.6 * t ** 3];
}
const W = { top: '#5073a0', topA: '#44668f', topB: '#6290bb', spot: '#94b8d8', flank: '#7699c0', flankB: '#88aacb', belly: '#b9cbd8', bellyA: '#d3dfe8', pleat: '#8fa9bf', dark: '#233a57', eye: '#0a0f1c', fin: '#37567d' };
function whaleVox() {
  const v = new Vox();
  for (let x = 0; x <= WL; x++) {
    const [hy, hz] = prof(x); const end = x > WL - 1 ? 0.6 : 1;
    const Y = Math.ceil(hy) + 1, Z = Math.ceil(hz) + 1;
    for (let y = -Y; y <= Y; y++) for (let z = -Z; z <= Z; z++) {
      const hb = x > 46 ? 6.7 - 2.6 * ((x - 46) / 11) ** 2 : hy * 0.97; const yy = y > 0 ? y / (hy * end) : y / (hb * end), zz = z / (hz * end);
      if (Math.abs(yy) ** 2.5 + Math.abs(zz) ** 2.5 > 1) continue;
      const h = hash3(x >> 1, y >> 1, z >> 1), h2 = hash3(x, y, z);
      const vv = y / hy; let c;
      if (vv < -0.42) {                                            // belly: pale, with throat pleats on the head/chest
        c = x > 26 && x < 52 && Math.abs(z) < hz * 0.8 ? ((z & 1) ? W.pleat : W.bellyA) : (h > 0.5 ? W.belly : W.bellyA);
        if (x > 26 && x < 52 && Math.abs(z) < hz * 0.8 && vv < -0.55 && (x % 7) === 0) c = W.pleat;
      } else if (vv < -0.1) c = h > 0.6 ? W.flankB : W.flank;       // lower flank
      else c = h > 0.8 ? W.spot : h < 0.25 ? W.topA : h2 > 0.9 ? W.topB : W.top;     // mottled slate back
      if (vv > 0.15 && vv < 0.55 && h2 > 0.93) c = W.spot;
      v.set(x, y, z, c);
    }
  }
  // flat U-shaped rostrum ridge, splashguard + blowholes on top of the head
  for (let x = 42; x <= 53; x++) { const [hy] = prof(x); v.set(x, Math.round(hy * (x > 46 ? 0.93 : 0.97)) + 1 - (x > 50 ? 1 : 0), 0, W.topA); }
  v.set(41, 7, 1, W.dark); v.set(41, 7, -1, W.dark); v.set(40, 7, 1, W.top); v.set(40, 7, -1, W.top);
  // mouth line + eye (both flanks)
  for (let x = 44; x <= 56; x++) { const [hy, hz] = prof(x); const zz = Math.round(hz * 0.97 * (x > 54 ? 0.7 : 1)); const y = -Math.round(hy * 0.18) - (x > 52 ? 0 : 0);
    for (const s of [1, -1]) { const q = v.get(x, y, s * zz) || v.get(x, y, s * (zz - 1)); if (q) v.set(q.x, q.y, q.z, W.dark); } }
  for (const s of [1, -1]) { let zz = 0; for (let z = 9; z >= 0; z--) if (v.has(47, 0, z * s)) { zz = z; break; } v.set(47, 0, s * zz, W.eye); v.set(47, 1, s * zz, W.eye); v.set(46, 0, s * zz, W.eye); }
  // small dorsal fin far back
  { const [hy] = prof(12); const top = Math.round(hy) + 1; v.set(12, top, 0, W.fin); v.set(11, top, 0, W.fin); v.set(10, top, 0, W.fin); v.set(11, top + 1, 0, W.fin); v.set(10, top + 1, 0, W.fin); v.set(9, top + 1, 0, W.fin); }
  // long pectoral flippers, swept back and down
  for (const s of [1, -1]) for (let i = 0; i <= 16; i++) { const k = i / 16; const x = 42 - 12 * k, y = -4.2 - 4.4 * k, z = s * (6 + 7.5 * k);
    const th = i < 5 ? 2 : 1; for (let q = 0; q < th; q++) v.set(x, y - q, z, q === 0 ? W.fin : W.flank); if (i > 2 && i < 14) v.set(x - 1, y, z, W.fin); }
  // horizontal tail flukes
  for (let z = -17; z <= 17; z++) { const a = Math.abs(z); const le = -0.5 * a * 0.6, w = Math.round((5.2 * Math.max(0, 1 - (a / 17.5) ** 2) ** 0.55 + 1) * (a < 2 ? 0.55 : 1));
    for (let q = 0; q < w; q++) { const x = Math.round(le) - q; v.set(x, 0, z, q === w - 1 && w > 2 ? W.dark : (a < 7 ? W.top : W.fin)); if (a < 4 && q < w - 1) v.set(x, -1, z, W.flank); } }
  return v;
}
function diverVox() {            // faces +x; roughly horizontal swimmer, ~6 voxels long incl. fins
  const v = new Vox();
  v.box(0, 0, 0, 2, 1, 1, '#262b3a'); v.box(1, 0, 0, 1, 1, 1, '#ffcf3a');                // torso (wetsuit w/ yellow stripe)
  v.box(0, 2, 0, 1, 2, 1, '#ff7a2a'); v.box(-1, 1, 0, -1, 2, 1, '#ff7a2a');             // tank on the back
  v.box(3, 0, 0, 3, 1, 1, '#e9b48a'); v.set(4, 0, 0, '#9fe6ff', true); v.set(4, 1, 0, '#9fe6ff', true); v.set(3, 1, 0, '#e9b48a'); // head + mask
  v.box(3, 2, 0, 3, 2, 1, '#2a2f44'); v.set(3, -1, 0, '#262b3a'); v.set(4, -1, 0, '#e9b48a');     // hood + reaching arm
  v.box(-3, 0, 0, -1, 0, 1, '#262b3a'); v.set(-4, 0, 0, '#ffcf3a'); v.set(-4, 0, 1, '#ffcf3a'); v.set(-5, 1, 0, '#ffcf3a'); v.set(-5, 1, 1, '#ffcf3a'); // legs + fins
  return v;
}
function fishVox(c1, c2) { const v = new Vox(); v.box(0, 0, 0, 2, 1, 0, c1); v.set(3, 0, 0, c1); v.set(-1, 1, 0, c2); v.set(-1, 0, 0, c2); v.set(-1, -1, 0, c2); v.set(1, 2, 0, c2); v.set(3, 1, 0, '#101820'); return v; }

// seabed tile (periodic in x with period P) + kelp + reef rocks
const P = 96;
const per = (x, k = 1) => Math.sin((x / P) * Math.PI * 2 * k);
function seabedVox(Z0, Z1, deepTint, seed) {
  const v = new Vox(); const tint = new THREE.Color(deepTint);
  for (let x = 0; x < P; x++) for (let z = Z0; z <= Z1; z++) {
    const far = clamp01((Z1 - z) / (Z1 - Z0));                     // 1 at the far edge
    const hgt = Math.round(1.6 + 1.4 * per(x + seed * 7, 2) * Math.cos(z * 0.13 + seed) + 1.1 * per(x, 3 + (seed & 1)) + 0.12 * (Z1 - z) * 0.35 + (hash3(x, z, seed) > 0.93 ? 1 : 0));
    for (let y = hgt - 2; y <= hgt; y++) { const h = hash3(x, y * 3 + z, seed + 5); let col = new THREE.Color(h > 0.8 ? '#c9b98a' : h < 0.2 ? '#9f9068' : '#b5a578');
      col.multiplyScalar(0.72); if (y < hgt) col.multiplyScalar(0.8); col.lerp(tint, Math.pow(far, 1.5) * 0.7); v.set(x, y, z, '#' + col.getHexString()); }
  }
  return v;
}
function kelpVox(seed, Z0, Z1) {
  const v = new Vox(); const G = ['#1f7a4a', '#2f9a5a', '#4fbf6c', '#7fe08a'];
  const base = (x, z) => Math.round(1.6 + 1.4 * per(x + seed * 7, 2) * Math.cos(z * 0.13 + seed) + 1.1 * per(x, 3 + (seed & 1)) + 0.12 * (Z1 - z) * 0.35);
  for (let i = 0; i < 20; i++) { const x = Math.floor(hash3(i, 1, seed) * P), z = Math.round(Z0 + 2 + hash3(i, 2, seed) * (Z1 - Z0 - 4)); const h = 12 + Math.floor(hash3(i, 3, seed) * 20); const y0 = base(x, z) + 1;
    for (let y = 0; y < h; y++) { const c = G[Math.min(3, Math.floor((y / h) * 4))]; v.set(x, y0 + y, z, c);
      if (y > 3 && y % 4 === 0) { const s = (y / 4) % 2 ? 1 : -1; v.set(x + s, y0 + y, z, c); v.set(x + s, y0 + y + 1, z, G[3]); } } }
  // coral heads and rocks
  const CO = ['#ff7a5a', '#ff9ec4', '#b07cf0', '#ffc65a']; const RO = ['#5a7690', '#4a6480', '#6a86a0'];
  for (let i = 0; i < 16; i++) { const x = Math.floor(hash3(i, 5, seed) * P), z = Math.round(Z0 + 2 + hash3(i, 6, seed) * (Z1 - Z0 - 4)); const y0 = base(x, z) + 1; const r = 1 + Math.floor(hash3(i, 7, seed) * 2.2);
    const col = i % 3 === 0 ? RO : CO; const c0 = col[i % col.length];
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let y = 0; y <= r; y++) { if (a * a + b * b + y * y * 1.3 > r * r + 0.8) continue; v.set(x + a, y0 + y, z + b, hash3(a, b, y + i) > 0.7 ? '#ffe6c8' : c0); }
    if (col === CO) { v.set(x, y0 + r + 1, z, c0); if (r > 1) { v.set(x + 1, y0 + r + 1, z, c0); v.set(x - 1, y0 + r, z + 1, c0); } } }
  return v;
}
function ridgeVox(seed, col) {    // far silhouette: rocky hills + kelp spires, periodic
  const v = new Vox(); const c = new THREE.Color(col);
  for (let x = 0; x < P; x++) { const h = Math.round(9 + 6 * per(x + seed * 11, 2) + 5 * per(x, 3) + 2.5 * per(x + 7, 5) + (hash3(x, 1, seed) > 0.9 ? 2 : 0));
    for (let y = -8; y <= h; y++) v.set(x, y, 0, '#' + c.clone().multiplyScalar(0.8 + 0.4 * hash3(x, y, seed) * (y > h - 2 ? 1 : 0.6)).getHexString());
    if (hash3(x, 9, seed) > 0.82) { const kh = 10 + Math.floor(hash3(x, 11, seed) * 14); for (let y = 0; y < kh; y++) v.set(x, h + y, 0, '#' + c.clone().multiplyScalar(1.1).getHexString()); } }
  return v;
}

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 190, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));    // continuous count

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.28; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };

  // ---------- water backdrop ----------
  const hh = VW / aspect / 2; const FLOORY = -38;
  const bgTex = gradTex([[0, '#47b4dc'], [0.16, '#2a8cc0'], [0.42, '#145f96'], [0.7, '#0b3a6e'], [1, '#06214a']]); disposables.push(bgTex);
  const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(420, 340), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bgPlane.position.set(0, 20, -110); scene.add(bgPlane); disposables.push(bgPlane.geometry, bgPlane.material);

  // far ridges (parallax) + seabed + kelp tiles
  const tiles = [];
  const mkLayer = (vox, scale, z, y, speed, opts = {}) => { const g = geoOf(vox, { jitter: 0.04, ...opts }); const grp = []; for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(g.solid, solidMat); m.scale.setScalar(scale); m.position.set(0, y, z); m.castShadow = false; m.receiveShadow = true; scene.add(m); grp.push(m); } tiles.push({ grp, speed, scale }); return g; };
  mkLayer(ridgeVox(3, '#1a5a8a'), 1.6, -84, FLOORY - 2, 0.16);
  mkLayer(ridgeVox(9, '#14497c'), 1.25, -64, FLOORY - 2, 0.3);
  const Z0 = -30, Z1 = 28;
  const sbG = mkLayer(seabedVox(Z0, Z1, '#12507f', 4), 1, 0, FLOORY, 1);
  const kelpGeo = geoOf(kelpVox(2, Z0, Z1), { jitter: 0.05 });
  const kelpBase = Float32Array.from(kelpGeo.solid.attributes.position.array); const kPos = kelpGeo.solid.attributes.position;
  { const grp = []; for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(kelpGeo.solid, solidMat); m.position.set(0, FLOORY, 0); m.castShadow = false; m.receiveShadow = true; scene.add(m); grp.push(m); } tiles.push({ grp, speed: 1, scale: 1 }); }
  // the floor must show shadows: tile meshes receive them (castShadow off for the big strips)

  // ---------- whale ----------
  const wv = whaleVox(); const wG = geoOf(wv, { center: [WCX, 0, 0], jitter: 0.045 });
  const wBase = Float32Array.from(wG.solid.attributes.position.array); const wPos = wG.solid.attributes.position;
  const whale = new THREE.Mesh(wG.solid, solidMat); whale.castShadow = true; whale.receiveShadow = true; whale.frustumCulled = false; scene.add(whale);
  const whaleGrp = whale;
  const bendWhale = (t, amp, size) => { const a = wPos.array; const ph = t * 5.4;
    for (let i = 0; i < a.length; i += 3) { const x = wBase[i], y = wBase[i + 1], z = wBase[i + 2];
      const w = Math.pow(clamp01((WCX - x) / (WCX + 22)), 2.1);           // 0 at the head .. 1 at the flukes
      const wav = Math.sin(ph + x * 0.115);
      a[i] = x; a[i + 1] = y + amp * w * 4.2 * wav + amp * 0.25 * Math.sin(ph * 0.5 + 1.0) * (1 - w) * 0.0 + (x > 20 ? (x - 20) * 0.045 * Math.sin(ph - 1.2) * 0.35 : 0); a[i + 2] = z; }
    wPos.needsUpdate = true; };

  // ---------- diver (the yardstick) ----------
  const dG = geoOf(diverVox(), { jitter: 0.03 }); const diver = new THREE.Group(); const dM = new THREE.Mesh(dG.solid, solidMat); dM.castShadow = true; dM.receiveShadow = true; diver.add(dM); if (dG.glow) diver.add(new THREE.Mesh(dG.glow, glowMat)); scene.add(diver);

  // ---------- small background fish (parallax drifters) ----------
  const fishData = []; const FC = [['#ffb84a', '#ff7a2a'], ['#9fe6ff', '#4aa8d8'], ['#ff9ec4', '#d8588a']];
  const fishMeshes = FC.map((c) => { const g = geoOf(fishVox(c[0], c[1]), { jitter: 0.03 }); return g.solid; });
  const NFISH = lite ? 7 : 12; const fish = [];
  for (let i = 0; i < NFISH; i++) { const m = new THREE.Mesh(fishMeshes[i % 3], solidMat); m.scale.setScalar(0.45 + hash3(i, 1, 9) * 0.3); scene.add(m); fish.push({ m, x0: (hash3(i, 2, 9) - 0.5) * 200, y: 12 + hash3(i, 3, 9) * 30, z: -46 + hash3(i, 4, 9) * 14, sp: 0.35 + hash3(i, 5, 9) * 0.25, ph: hash3(i, 6, 9) * 6.28 }); }

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#7fd2ff', '#0b3050', 0.95));
  const key = new THREE.DirectionalLight('#d8f4ff', 2.3); key.position.set(-26, 120, 36); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 320 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 4; key.target.position.set(0, -10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#6fa8ff', 0.9); rim.position.set(50, 30, -40); scene.add(rim);

  // ---------- overlay fx: god rays, marine snow, krill, bubbles ----------
  const rayTex = (() => { const w = 64, h = 128, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs((x + 0.5) / w - 0.5) * 2; const a = Math.pow(1 - u, 1.6) * Math.pow(1 - y / h, 0.9); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; t.flipY = false; return t; })(); disposables.push(rayTex);
  const rays = []; for (let i = 0; i < 6; i++) { const mat = new THREE.MeshBasicMaterial({ map: rayTex, color: '#bfeaff', transparent: true, opacity: 0.1, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); const w = 14 + hash3(i, 1, 3) * 16; m.scale.set(w, 150, 1); m.userData = { x: -50 + i * 20 + hash3(i, 2, 3) * 8, w, ph: hash3(i, 3, 3) * 6.28, base: 0.07 + hash3(i, 4, 3) * 0.06 }; m.rotation.z = -0.26 + (hash3(i, 5, 3) - 0.5) * 0.12; m.renderOrder = 1; ov.add(m); rays.push(m); disposables.push(m.geometry, mat); }
  const pxPerUnit = CH / (VW / aspect);
  const mkPoints = (n, size, color, opacity, tex = gTex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NSN = lite ? 40 : 70; const snow = mkPoints(NSN, 1.9, '#cfeeff', 0.55); const snowD = Array.from({ length: NSN }, (_, i) => ({ x: (hash3(i, 1, 4) - 0.5) * 120, y: -30 + hash3(i, 2, 4) * 100, z: 8 + hash3(i, 3, 4) * 10, par: 0.7 + hash3(i, 4, 4) * 0.6, ph: hash3(i, 5, 4) * 6.28 }));
  const NKR = lite ? 30 : 60; const krill = mkPoints(NKR, 2.2, '#ffb38a', 0.95); const krillD = Array.from({ length: NKR }, (_, i) => ({ x: hash3(i, 1, 6) * 90, y: (hash3(i, 2, 6) - 0.5) * 18 - 2, z: 10 + hash3(i, 3, 6) * 6, ph: hash3(i, 4, 6) * 6.28 }));
  const NB = 14; const bub = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#eaffff', transparent: true, opacity: 0.8, toneMapped: false }), NB); bub.frustumCulled = false; ov.add(bub); disposables.push(bub.geometry, bub.material);
  const NB2 = 26; const burst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#f4ffff', transparent: true, opacity: 0.9, toneMapped: false }), NB2); burst.frustumCulled = false; ov.add(burst); disposables.push(burst.geometry, burst.material);
  const bD = new THREE.Object3D();

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.46, 1).normalize(); const target = new THREE.Vector3(0, -3, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.8 * k, 0.5 - 0.8 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.18 + 0.025 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmp = new THREE.Vector3();
  let scrollNow = 0, lastT = -1;
  const speedAt = (t) => 9 + 16 * smooth(seg(t, 0, 1.6)) - 6 * smooth(seg(t, c1, 3.4));
  const scrollAt = (t) => { // integral of speedAt, numerically (cheap, deterministic)
    let s = 0; const N = 40; for (let i = 0; i < N; i++) s += speedAt((i + 0.5) / N * t) * (t / N); return s; };

  function update(t) {
    place(t);
    const cf = cntAt(t); const cnt = Math.round(cf); const size = sizeOf(cf);
    const sc = scrollAt(t);
    // world scroll (tiles wrap)
    for (const L of tiles) { const sh = -((sc * L.speed) % P) * L.scale - P * L.scale * 0.5; L.grp.forEach((m, k) => m.position.x = sh + k * P * L.scale); }
    // kelp sway (shear by height)
    { const a = kPos.array; for (let i = 0; i < a.length; i += 3) { const x = kelpBase[i], y = kelpBase[i + 1]; const sw = Math.sin(t * 2.1 + x * 0.35) * Math.min(1, y / 22) * 1.3; a[i] = x + sw * (y > 3 ? 1 : 0); a[i + 1] = y; a[i + 2] = kelpBase[i + 2]; } kPos.needsUpdate = true; }
    // whale: grows with the count, bobs, undulates
    const bob = Math.sin(t * 1.7) * 0.8; const pitch = 0.035 * Math.sin(t * 2.7 + 0.5);
    bendWhale(t, 0.55 + 0.3 * smooth(seg(t, 0, 1.2)), size);
    whale.scale.setScalar(size); whale.position.set(0.5, 2.5 + bob + 1.5 * size, 0); whale.rotation.set(0, 0, pitch + 0.02);
    // finale: a proud little lift of the head at the end of the count
    const fin = seg(t, c1, c1 + 0.5) * (1 - seg(t, 3.1, 3.5)); whale.rotation.z += 0.07 * Math.sin(fin * Math.PI);
    // diver rides alongside, fixed size, kicking
    const dx = 20 - 4 * size, dy = 6 - 8 * size + 1.5 * Math.sin(t * 2.3 + 1); diver.position.set(Math.min(34, dx + 4), Math.max(-8, dy), 13); diver.rotation.set(0, 0, 0.1 + 0.08 * Math.sin(t * 6)); diver.scale.setScalar(1.15);
    // fish
    for (const f of fish) { const x = ((((f.x0 - sc * 0.4 * f.sp * 2 + f.ph * 7) % 210) + 315) % 210) - 105; f.m.position.set(x, f.y + Math.sin(t * 2 + f.ph) * 0.6, f.z); f.m.rotation.y = Math.PI; }
    // rays
    rays.forEach((m) => { const u = m.userData; m.position.set(-24 + u.x * 0.6 + (-sc * 0.03) % 100 * 0 + Math.sin(t * 0.7 + u.ph) * 4, 18, 10); m.material.opacity = (u.base + 0.04 * Math.sin(t * 1.3 + u.ph)) * (1 + 0.5 * Math.exp(-3 * Math.max(0, t - c1)) * (t > c1 ? 1 : 0)); });
    // marine snow
    { const a = snow.geometry.attributes.position; snowD.forEach((s, i) => { const x = ((((s.x - sc * s.par * 1.1) % 130) + 195) % 130) - 65; const y = ((((s.y - t * 1.5 - 0) % 100) + 150) % 100) - 36; a.setXYZ(i, x, y + Math.sin(t * 1.4 + s.ph) * 0.8, s.z); }); a.needsUpdate = true; }
    // krill swarm drifting into the mouth: only ahead of the head (hidden behind the whale otherwise)
    { const a = krill.geometry.attributes.position; const headX = 0.5 + (WL - WCX) * size; const mouthY = 2.5 + 1.5 * size + bob - 1.6 * size;
      krillD.forEach((k, i) => { const x = ((((k.x - sc * 1.0 + 20) % 96) + 96) % 96) - 8; const wx = x + headX * 0.35; const ox = headX + 2 + (x - 8) * 1.0; const px = ox; const near = clamp01((px - headX) / 6);
        const y = mouthY + (k.y * 0.3) * (0.3 + near * 0.7) + Math.sin(t * 3 + k.ph) * 0.6; a.setXYZ(i, px > 44 ? 999 : px, y, k.z); }); a.needsUpdate = true; krill.material.opacity = 0.9 * (1 - seg(t, 3.0, 3.4)); }
    // diver bubbles
    for (let i = 0; i < NB; i++) { const ph = (t * 0.9 + i / NB) % 1; bD.position.set(diver.position.x - 5 + Math.sin(ph * 9 + i) * 0.9 - ph * 2, diver.position.y + 3 + ph * 22, 14); bD.scale.setScalar((0.6 + 0.7 * hash3(i, 1, 2)) * (1 - 0.3 * ph)); bD.updateMatrix(); bub.setMatrixAt(i, bD.matrix); }
    bub.instanceMatrix.needsUpdate = true;
    { const k = (t - c1) / 0.95; const hx = 0.5 + (WL - WCX - 6) * size, hy0 = 2.5 + 1.5 * size + bob;
      for (let i = 0; i < NB2; i++) { if (k > 0 && k < 1) { const a = i * 2.399 + 0.4, e = 1 - (1 - k) ** 3, r = (3 + 15 * e) * (0.55 + 0.45 * hash3(i, 3, 8)); const sc2 = (1 - k) ** 0.7 * (i % 4 === 0 ? 1.6 : 1.0) * 1.3;
          bD.position.set(hx + Math.cos(a) * r * 1.1, hy0 + Math.sin(a) * r * 0.8 + k * 6, 16); bD.scale.setScalar(sc2); } else bD.scale.setScalar(0); bD.updateMatrix(); burst.setMatrixAt(i, bD.matrix); }
      burst.instanceMatrix.needsUpdate = true; }
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
