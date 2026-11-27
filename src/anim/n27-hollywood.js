// Nov 27 (Kytheros Day 18) answer animation: "Sprout the Sign" (How tall is each letter of the Hollywood Sign, in feet?).
// Night on Mount Lee: the nine white HOLLYWOOD letters sprout out of the chaparral hillside with the count while searchlights sweep the
// starry sky. A growth-chart pole (red tick every nice number of feet) and a tiny 6-ft director in a beret stand beside the H as the yardstick.
// The scale is always relative to the guess (letters reach full size at the guess), so nothing hints at the real answer.
// When the count lands the letters hop in a wave, sparkles pop across the sign and the searchlights lock into a crossed V over it.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';

export const UNIT = 'FT';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.7, outStart: 3.32 };

const LH = 40, S = 5, LT = 4;                      // letter height, stroke, thickness (voxels)
const WORD = [['H', 15], ['O', 15], ['L', 12], ['L', 12], ['Y', 15], ['W', 24], ['O', 15], ['O', 15], ['D', 15]];
const GAP = 3, SIGN_CX = 8;
const C = {
  white: '#f6f4ec', whiteD: '#e4e1d6', whiteL: '#ffffff', steel: '#4a5070', steelD: '#363b58',
  grass: ['#6b6a3e', '#5f5d38', '#77744a', '#65613c'], dirt: '#7e6e4c', dirtD: '#6a5c40', shrub: ['#2c4a30', '#35563a', '#27402c'], rock: '#7a7a8a',
  path: '#9a8860', ridge: '#2c2c66', ridge2: '#262658', cream: '#efdfae', creamD: '#c8b47e', tick: '#d8322c',
  pants: '#2a2d48', shirt: '#3b82f6', shirtD: '#2d64c4', skin: '#f0b98a', beret: '#d8322c', black: '#14141c', mega: '#ffb020',
};

// ------------------------------------------------------------------ letters
function inRR(px, py, x0, y0, x1, y1, rl, rr) {
  if (px < x0 || px > x1 || py < y0 || py > y1) return false;
  const left = px < (x0 + x1) / 2; const r = left ? rl : rr; if (r <= 0) return true;
  const cx = left ? x0 + r : x1 - r; if (left ? px >= cx : px <= cx) return true;
  const cy = py < y0 + r ? y0 + r : py > y1 - r ? y1 - r : py; return Math.hypot(px - cx, py - cy) <= r;
}
function letterOn(ch, w, x, y) {
  const px = x + 0.5, py = y + 0.5, h = LH;
  switch (ch) {
    case 'H': return x < S || x >= w - S || (py >= h / 2 - 3 && py < h / 2 + 3);
    case 'O': return inRR(px, py, 0, 0, w, h, 6.5, 6.5) && !inRR(px, py, S, S, w - S, h - S, 1.5, 1.5);
    case 'L': return x < S || y < S + 1;
    case 'Y': { const cx = w / 2, mid = h * 0.46; if (py <= mid) return Math.abs(px - cx) <= S / 2 + 0.2;
      const t = (py - mid) / (h - mid); const off = t * (w / 2 - S / 2 - 0.2); return Math.abs(px - (cx - off)) <= S / 2 + 0.9 || Math.abs(px - (cx + off)) <= S / 2 + 0.9; }
    case 'W': { const t = py / h; const hw = S / 2 + 0.55;
      return [0.24 * w * (1 - t) + 0.0 * w, 0.24 * w + 0.26 * w * t, 0.76 * w - 0.26 * w * t, 0.76 * w + 0.24 * w * t].some((c, i) => Math.abs(px - (i === 0 ? 0.5 * S + (0.25 * w - 0.5 * S) * (1 - t) : i === 3 ? w - 0.5 * S - (0.25 * w - 0.5 * S) * (1 - t) : c)) <= hw); }
    case 'D': return inRR(px, py, 0, 0, w, h, 0, 11) && !inRR(px, py, S, S, w - S, h - S, 0, 5);
    default: return false;
  }
}
function letterVox(ch, w, seed) {
  const v = new Vox(); const x0 = -Math.floor(w / 2);
  for (let x = 0; x < w; x++) for (let y = 0; y < LH; y++) { if (!letterOn(ch, w, x, y)) continue;
    for (let z = 0; z < LT; z++) { const hh = hash3(x + seed * 7, y, z); v.set(x0 + x, y, z - 2, z === LT - 1 ? (hh > 0.9 ? C.whiteD : hh < 0.04 ? C.whiteL : C.white) : C.whiteD); } }
  // steel scaffold behind: two posts, a cross brace and a rake leg to the ground
  const bx = [x0 + Math.floor(w * 0.3), x0 + Math.floor(w * 0.72)];
  bx.forEach((x) => { v.box(x, 0, -3, x, Math.floor(LH * 0.55), -3, C.steel); });
  v.line([bx[0], 3, -3], [bx[1], Math.floor(LH * 0.5), -3], C.steelD);
  v.line([x0 + Math.floor(w / 2), 6, -3], [x0 + Math.floor(w / 2), -2, -15], C.steel); v.line([x0 + Math.floor(w / 2) + 1, 6, -3], [x0 + Math.floor(w / 2) + 1, -2, -15], C.steelD);
  return v;
}

// ------------------------------------------------------------------ terrain (Mount Lee), world units = voxels
const NZ = [-50, 108], NX = [-104, 104];
const noise2 = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi; const s = (k) => k * k * (3 - 2 * k);
  const a = hash3(xi, 3, zi), b = hash3(xi + 1, 3, zi), c = hash3(xi, 3, zi + 1), d = hash3(xi + 1, 3, zi + 1);
  return lerp(lerp(a, b, s(fx)), lerp(c, d, s(fx)), s(fz)); };
const shelfH = (x) => 2.0 * Math.sin(x * 0.045 + 0.6) + 1.2 * Math.sin(x * 0.11);
const roadZ = (x) => 27 + 3 * Math.sin(x * 0.05 + 0.4);
function hf(x, z) {
  const dz = Math.abs(z - roadZ(x)); const b = hfBase(x, z); if (dz >= 6) return b;
  const k = 1 - smooth(clamp01((dz - 3.2) / 2.8)); return lerp(b, hfBase(x, roadZ(x)), k);
}
function hfBase(x, z) {
  const sh = shelfH(x);
  if (z >= -8 && z <= 10) return sh;
  if (z < -8) { const u = -8 - z; const ramp = Math.min(1, u / 14);
    const hump = 16 * Math.exp(-((x - 68) ** 2) / 520) * Math.min(1, u / 8) + 12 * Math.exp(-((x + 82) ** 2) / 900) * Math.min(1, u / 8);
    return Math.min(52, sh + 0.55 * u + hump + (noise2(x * 0.07, z * 0.07) - 0.5) * 9 * ramp + (noise2(x * 0.25, z * 0.25) - 0.5) * 2 * ramp); }
  const u = z - 10; const ramp = Math.min(1, u / 10); const basin = clamp01((z - 38) / 18);
  return sh - 0.55 * Math.min(u, 28) - 1.55 * clamp01((z - 38) / 18) * 18 - (noise2(x * 0.06 + 9, z * 0.06) - 0.5) * 7 * ramp * (1 - basin) - (noise2(x * 0.3, z * 0.3) - 0.5) * 1.6 * ramp * (1 - basin) - 0.0;
}
const pathZ = (x) => -10 - (x - 28) * 0.55 + 3.5 * Math.sin(x * 0.22);
function terrainVox() {
  const v = new Vox(); const H = new Map(); const key = (x, z) => x * 1000 + z;
  for (let x = NX[0]; x <= NX[1]; x++) for (let z = NZ[0]; z <= NZ[1]; z++) H.set(key(x, z), Math.round(hf(x, z)));
  for (let x = NX[0]; x <= NX[1]; x++) for (let z = NZ[0]; z <= NZ[1]; z++) {
    const h = H.get(key(x, z)); const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => H.get(key(x + a, z + b)) ?? h); const lo = Math.min(h, ...nb) - 1;
    const slope = Math.max(...nb.map((q) => Math.abs(q - h))); const r = hash3(x, 5, z);
    const onPath = x > 26 && x < 76 && Math.abs(z - pathZ(x)) < 2.3 && z < -6;
    const patch = noise2(x * 0.11 + 3, z * 0.11 + 7); let top = C.grass[Math.floor(r * 4) % 4]; if (patch > 0.64) top = r > 0.5 ? '#8a7a4c' : '#7c6f46'; else if (patch < 0.3) top = r > 0.5 ? '#56633a' : '#4e5a36'; if (slope >= 2 && r > 0.35) top = r > 0.7 ? C.dirtD : C.dirt; if (r > 0.94 && slope < 2 && !(z > -9 && z < 9)) top = C.shrub[Math.floor(r * 100) % 3];
    if (hash3(x, 9, z) > 0.992 && z < -9) top = C.rock; if (onPath) top = r > 0.5 ? C.path : '#8a7a54';
    if (Math.abs(z - roadZ(x)) < 3.4) top = Math.abs(z - roadZ(x)) < 0.7 && x % 6 < 3 ? '#e8d27a' : (r > 0.5 ? '#4a4c64' : '#42445c');
    if (z > 56) top = r > 0.5 ? '#2a2f58' : '#242850';
    for (let y = h; y >= lo; y--) v.set(x, y, z, y === h ? top : (y >= h - 1 ? C.dirtD : '#4a4030'));
    if (!onPath && r > 0.955 && slope < 2 && (z < -10 || z > 14)) { const sh = 1 + Math.floor(hash3(x, 11, z) * 2); for (let k = 1; k <= sh; k++) v.set(x, h + k, z, C.shrub[Math.floor(r * 1000) % 3]); }
  }
  return v;
}
function cityVox() { // the LA basin glittering below the sign
  const v = new Vox(); const WIN = ['#ffd27a', '#ffe9b0', '#ffb25a', '#9ad0ff', '#fff4d0'];
  for (let x = -104; x <= 104; x++) for (let z = 58; z <= 108; z++) { const h = Math.round(hf(x, z)); const gx = ((x % 8) + 8) % 8, gz = ((z % 8) + 8) % 8; const street = gx < 2 || gz < 2; const r = hash3(x, 21, z);
    if (street) { if (r > 0.52 && (x + z) % 2 === 0) v.set(x, h + 1, z, r > 0.9 ? '#ffffff' : '#ffb84a', true); continue; }
    const bx = Math.floor((x + 200) / 8), bz = Math.floor((z + 200) / 8); const hb = 1 + Math.floor(hash3(bx, 5, bz) ** 1.6 * 3);
    for (let y = 1; y <= hb; y++) v.set(x, h + y, z, hash3(x, y, z) > 0.9 ? '#3a4078' : '#2a2f5e');
    if (r > 0.86) v.set(x, h + hb, z, WIN[Math.floor(r * 53) % 5], true);
    if (r < 0.06 && hb > 1) v.set(x, h + hb, z, WIN[Math.floor(r * 91) % 5], true); }
  return v;
}
function ridgeVox(z0, z1, base, amp, col, seed) {
  const v = new Vox();
  for (let x = -110; x <= 110; x++) { const h = Math.round(base + amp * (0.55 * Math.sin(x * 0.037 + seed) + 0.3 * Math.sin(x * 0.091 + seed * 2) + 0.15 * Math.sin(x * 0.2 + seed * 3)) + 4 * noise2(x * 0.1, seed));
    for (let z = z0; z <= z1; z++) for (let y = h - 16 - Math.floor(10 * noise2(x * 0.09, seed + 5)); y <= h; y++) v.set(x, y, z, y < h - 12 ? (hash3(x, y, z) > 0.5 ? '#6a4c9a' : '#7a5aa4') : y < h - 8 ? '#4a4284' : hash3(x, y, z) > 0.88 ? '#3c3d7a' : col); }
  return v;
}
function towerVox() { // lattice radio mast on the Mount Lee knoll
  const v = new Vox(); const Ht = 54;
  for (let y = 0; y <= Ht; y++) { const w = Math.max(1, Math.round(4 - y * 0.06)); for (const sx of [-w, w]) for (const sz of [-w, w]) v.set(sx, y, sz, C.steel);
    if (y % 6 === 0) { for (let k = -w; k <= w; k++) { v.set(k, y, -w, C.steelD); v.set(k, y, w, C.steelD); v.set(-w, y, k, C.steelD); v.set(w, y, k, C.steelD); } } }
  v.box(-1, Ht + 1, -1, 1, Ht + 3, 1, C.steelD); v.set(0, Ht + 4, 0, '#ff3a2a', true);
  return v;
}
function carVox(body, roof) { const v = new Vox();
  v.box(0, 1, -2, 10, 2, 2, body); v.box(2, 3, -2, 7, 4, 2, roof); v.box(3, 3, -2, 6, 3, 2, '#9ad0ff'); v.box(1, 1, -2, 1, 2, 2, body);
  for (const x of [2, 8]) for (const z of [-3, 2]) v.box(x, 0, z, x + 1, 1, z + 1, '#14141c');
  v.set(11, 2, -2, '#fff6c8', true); v.set(11, 2, 2, '#fff6c8', true); v.set(-1, 2, -2, '#ff2a2a', true); v.set(-1, 2, 2, '#ff2a2a', true);
  return v; }
function dishVox() { const v = new Vox(); v.box(0, 0, 0, 6, 5, 4, '#cfd2e0'); v.box(1, 1, 5, 5, 4, 5, '#eceef6'); v.box(0, 0, 0, 6, 0, 4, C.steelD); return v; }
function shrubVox(seed, s = 4) { const v = new Vox(); for (let x = -s; x <= s; x++) for (let y = 0; y <= s; y++) for (let z = -s; z <= s; z++) { if (x * x + (y * 1.4) ** 2 + z * z > s * s + 1) continue; v.set(x, y, z, C.shrub[Math.floor(hash3(x + seed, y, z) * 3) % 3]); } return v; }
function palmVox(h, seed, lean) {
  const v = new Vox(); let x = 0;
  for (let y = 0; y <= h; y++) { x = Math.round(lean * (y / h) ** 2 * 5); v.set(x, y, 0, y % 2 ? '#a8763c' : '#8a5a30'); v.set(x + 1, y, 0, y % 2 ? '#8a5a30' : '#a8763c'); }
  const tx = x, ty = h + 1; v.box(tx - 1, ty - 1, -1, tx + 1, ty - 1, 1, '#6b3e1f');
  for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2 + 0.3; const dx = Math.cos(ang), dz = Math.sin(ang);
    for (let i = 1; i <= 8; i++) { const yy = ty + Math.round(2.2 - 0.1 * (i - 3) ** 2); for (const o of [0, 1]) v.set(tx + Math.round(dx * i) + o, yy, Math.round(dz * i), i > 5 ? '#4fb048' : '#2f8a3a'); if (i > 2) v.set(tx + Math.round(dx * i), yy - 1, Math.round(dz * i), '#1f6a2c'); } }
  return v;
}
/** Tiny 6-ft director: beret, shades, megaphone. Faces +z; 13 voxels tall. */
function directorVox() {
  const v = new Vox();
  v.box(-2, 0, 0, -1, 4, 1, C.pants); v.box(1, 0, 0, 2, 4, 1, C.pants); v.box(-2, 0, 1, -1, 0, 2, C.black); v.box(1, 0, 1, 2, 0, 2, C.black);
  v.box(-2, 5, 0, 2, 8, 1, C.shirt); v.box(-2, 5, 0, 2, 5, 1, C.shirtD);
  v.box(-3, 6, 0, -3, 8, 1, C.shirtD); v.box(3, 6, 0, 3, 8, 1, C.shirtD); v.set(-3, 5, 0, C.skin); v.set(-3, 5, 1, C.skin);
  v.box(-1, 9, 0, 1, 11, 1, C.skin); v.box(-1, 10, 2, 1, 10, 2, C.black);   // shades
  v.box(-2, 12, 0, 2, 12, 1, C.beret); v.box(-1, 13, 0, 1, 13, 1, C.beret); v.set(0, 14, 0, C.beret);
  v.box(3, 8, 2, 3, 8, 3, C.skin); v.box(3, 8, 4, 4, 9, 6, C.mega); v.set(4, 8, 6, '#fff0c0');   // megaphone
  return v;
}

const glowTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.0; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };
const starTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const u = (x - m / 2 + 0.5) / (m / 2), v = (y - m / 2 + 0.5) / (m / 2);
  const a = Math.max(Math.max(0, 1 - Math.abs(u) * 14) * Math.max(0, 1 - Math.abs(v)) ** 1.5, Math.max(0, 1 - Math.abs(v) * 14) * Math.max(0, 1 - Math.abs(u)) ** 1.5, Math.max(0, 1 - Math.hypot(u, v) * 2.4) ** 2); const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a)); }
  const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };
const beamTex = () => { const w = 16, h = 64, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs((x + 0.5) / w - 0.5) * 2; const a = (1 - u) ** 1.6 * (1 - y / h) ** 0.8; const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W, H, from = 0, to = 45, lite = false }) {
  to = Math.max(1, Math.round(to)); from = Math.min(Math.round(from), to);
  const span = Math.max(1, to - from);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.28; pmrem.dispose(); disposables.push(envTex);
  const gTex = glowTex(), sTex = starTex(), bTex = beamTex(); disposables.push(gTex, sTex, bTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const letterMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, emissive: new THREE.Color('#fff2d0'), emissiveIntensity: 0.0 }); disposables.push(letterMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, opts = {}, mats = { solid: solidMat, glow: glowMat }) => toObject(vox, { jitter: 0.045, ...opts }, mats);

  // ---------- camera-aligned backdrop: sky, stars, moon, searchlights ----------
  const VW = 204; const VH = VW / aspect;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, VH / 2, -VH / 2, 1, 1400);
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#080c34'], [0.3, '#141c88'], [0.55, '#3a34a0'], [0.8, '#9a4a90'], [1, '#f08c7c']];
    for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
      const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k); const q = c.getRGB({}, THREE.SRGBColorSpace); d[i * 4] = Math.round(q.r * 255); d[i * 4 + 1] = Math.round(q.g * 255); d[i * 4 + 2] = Math.round(q.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(VW * 1.4, VH * 0.5 - 6), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyMesh.position.set(0, 18 + (VH * 0.5 - 6) / 2, -1300); bg.add(skyMesh); disposables.push(skyMesh.geometry, skyMesh.material);
  { const sk2 = new THREE.Mesh(new THREE.PlaneGeometry(VW * 1.4, VH * 0.5), new THREE.MeshBasicMaterial({ color: '#f08c7c', toneMapped: false, depthWrite: false })); sk2.position.set(0, 18 - VH * 0.25 + 0.5, -1300); bg.add(sk2); disposables.push(sk2.geometry, sk2.material); }
  { const sv = new Vox(); for (let i = 0; i < 90; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * VW), y = Math.round(-VH * 0.05 + hash3(i, 2, 2) * VH * 0.55); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 7 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x - 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); sv.set(x, y - 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -1250); bg.add(so); }
  { const mv = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = x * x + y * y; if (d <= 33 && !((x + 2) ** 2 + (y - 1) ** 2 <= 22)) mv.set(x, y, 0, '#fff4c8', true); } const mo = toObject(mv, { jitter: 0, castShadow: false }); mo.position.set(66, VH * 0.5 - 30, -1240); bg.add(mo); }
  const mkGlow = (col, tex = gTex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); return m; };
  // searchlights: pivot hidden behind the ridges
  const beams = [];
  [[-62, -VH * 0.28, '#cfe4ff', 0.0], [48, -VH * 0.3, '#fff0c8', 2.0]].forEach(([x, y, col, ph]) => {
    const g = new THREE.PlaneGeometry(13, 330); g.translate(0, 165, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bTex, color: col, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.position.set(x, y, -1000); m.renderOrder = 1; bg.add(m); beams.push({ m, ph, x }); disposables.push(g, m.material); });

  // ---------- world ----------
  const world = new THREE.Group(); scene.add(world);
  { const tv = terrainVox(); const g = obj(tv, { jitter: 0.04, castShadow: false }); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(g); }
  { const cy = obj(cityVox(), { jitter: 0.03, castShadow: false }); world.add(cy); }
  { const r1 = obj(ridgeVox(-112, -110, 42, 8, C.ridge, 1.3), { jitter: 0.03, castShadow: false }); world.add(r1);
  }
  // radio mast + dish on the knoll
  { const tx = 68, tz = -34; const ty = Math.round(hf(tx, tz)); const tw = obj(towerVox(), { jitter: 0.02 }); tw.position.set(tx, ty, tz); world.add(tw);
    const dx = 58, dz = -30; const dh = obj(dishVox(), { jitter: 0.02 }); dh.position.set(dx, Math.round(hf(dx, dz)) + 1, dz); dh.rotation.y = -0.5; world.add(dh); }
  const beacon = mkGlow('#ff3a2a'); beacon.scale.setScalar(12); beacon.position.set(68, Math.round(hf(68, -34)) + 58, -34); world.add(beacon);
  // cars cruising the hillside road (left to right) with headlight glow
  const cars = [[carVox('#d8322c', '#a8231f'), 52, -120], [carVox('#ffcf2a', '#e0a81a'), 70, -170]].map(([cv, sp, x0], i) => { const g = new THREE.Group(); g.add(obj(cv, { jitter: 0.03 })); world.add(g);
    const hl = mkGlow('#ffe9a8'); hl.scale.set(24, 14, 1); hl.position.set(18, 3, 0); g.add(hl); return { g, sp, x0, hl, i }; });
  // foreground flora
  [[-88, 28, 22, 1, -1], [86, 40, 18, 2, 1], [-74, 52, 14, 3, 1]].forEach(([x, z, h, seed, lean]) => { const p = obj(palmVox(h, seed, lean), { jitter: 0.04 }); p.position.set(x, Math.round(hf(x, z)), z); world.add(p); });
  [[-40, 24, 5, 1], [30, 28, 4, 2], [70, 20, 5, 3], [-62, 10, 3, 4], [92, 8, 4, 5], [-20, 40, 4, 6], [50, 56, 5, 7], [-92, -6, 4, 8], [96, -14, 4, 9]].forEach(([x, z, s, sd]) => { const b = obj(shrubVox(sd, s), { jitter: 0.05 }); b.position.set(x, Math.round(hf(x, z)) + s * 0.2, z); world.add(b); });

  // ---------- the sign ----------
  const total = WORD.reduce((a, [, w]) => a + w, 0) + GAP * (WORD.length - 1);
  const letters = []; { let x = SIGN_CX - total / 2;
    WORD.forEach(([ch, w], i) => { const cx = x + w / 2; x += w + GAP;
      const g = new THREE.Group(); const gy = Math.round(hf(cx, 0)); g.position.set(cx, gy + 0.5, 0);
      const o = obj(letterVox(ch, w, i), { jitter: 0.03 }, { solid: letterMat, glow: glowMat }); g.add(o); world.add(g); letters.push({ g, cx, gy: gy + 0.5, w, i }); }); }
  const signL = SIGN_CX - total / 2, signR = SIGN_CX + total / 2;
  // yardstick: growth-chart pole + director, left of the H
  const PXs = signL - 9, PZs = 7; const poleY = Math.round(hf(PXs, PZs)) + 0.5;
  const pole = new THREE.Group(); pole.position.set(PXs, poleY, PZs); world.add(pole);
  const poleV = new Vox(); poleV.box(-2, 0, 0, 2, LH + 3, 1, C.cream); poleV.box(-2, 0, 0, -2, LH + 3, 1, C.creamD); poleV.box(-2, LH + 3, 0, 2, LH + 3, 1, C.creamD); poleV.box(-3, -1, -1, 3, 0, 2, C.creamD);
  const poleObj = obj(poleV, { jitter: 0.02 }); pole.add(poleObj);
  const interval = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((k) => to / k <= 12) || 1000;
  const NT = Math.min(14, Math.floor(to / interval)); const tickBox = new THREE.BoxGeometry(5.4, 0.9, 1.4); disposables.push(tickBox);
  const tickMat = new THREE.MeshBasicMaterial({ color: C.tick, toneMapped: false }); disposables.push(tickMat);
  const ticks = []; for (let k = 1; k <= NT; k++) { const m = new THREE.Mesh(tickBox, tickMat); m.position.set(0.1, 0, 2.0); pole.add(m); ticks.push(m); }
  const dirV = directorVox(); const dirGeoH = 13; const director = obj(dirV, { jitter: 0.03 }); const dirG = new THREE.Group(); dirG.position.set(PXs + 6, poleY - 0.5 + 0.5, PZs + 1); dirG.add(director); world.add(dirG);
  const dirScale = Math.min(3.2, (LH * 6 / to) / dirGeoH); const showDir = LH * 6 / to >= 3.6 || to < 10;

  // ---------- sparkles ----------
  const NS = 18; const spGeo = new THREE.PlaneGeometry(1, 1); disposables.push(spGeo);
  const spMat = new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, color: '#fff6d0' }); disposables.push(spMat);
  const sparks = new THREE.InstancedMesh(spGeo, spMat, NS); sparks.frustumCulled = false; sparks.renderOrder = 5; world.add(sparks);
  const glowSign = mkGlow('#fff0c0'); glowSign.scale.set(total * 1.25, 60, 1); glowSign.position.set(SIGN_CX, 18, -6); world.add(glowSign);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#8a9cff', '#3a3050', 0.72));
  const key = new THREE.DirectionalLight('#b4c4ff', 1.3); key.position.set(-70, 110, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -115, right: 115, top: 80, bottom: -75, near: 1, far: 420 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.08; key.shadow.radius = 3; scene.add(key); key.target.position.set(0, 0, 0); scene.add(key.target);
  const flood = new THREE.DirectionalLight('#fff0d6', 1.2); flood.position.set(30, 50, 140); scene.add(flood); flood.target.position.set(SIGN_CX, 18, 0); scene.add(flood.target);

  // ---------- camera ----------
  const dir = new THREE.Vector3(0.05, 0.4, 1).normalize(); const target = new THREE.Vector3(0, 30, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0 + 1.2 * k, 30, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.0 + 0.05 * k; cam.updateProjectionMatrix();
    bg.position.copy(cam.position); bg.quaternion.copy(cam.quaternion); bg.scale.setScalar(1 / cam.zoom * 1); bg.scale.set(1, 1, 1); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- per-frame ----------
  const d = new THREE.Object3D(); const col = new THREE.Color(); const c1 = TL.c1;
  function update(t) {
    place(t);
    const e = easeOutCubic(seg(t, TL.c0, c1)); const done = t >= c1;
    const count = done ? to : from + Math.floor(span * e + 1e-9);   // never overshoots; lands exactly on the guess
    const frac = done ? 1 : clamp01((from + span * e) / to);
    const ts = t - c1; const land = ts > 0 ? 1 : 0; const flare = ts > 0 ? Math.exp(-ts * 3.2) : 0;
    // letters sprout; a growth wave ripples left to right but every letter ends at full size
    letters.forEach((L, i) => { const f = frac >= 1 ? 1 : frac ** (1 + 0.45 * (i / 8)); const s = Math.max(0.0001, f) * (1 + (done ? 0 : 0.015 * Math.sin(t * 13 + i * 1.7) * f));
      const hop = ts > 0 ? Math.max(0, Math.sin(clamp01((ts - i * 0.045) / 0.3) * Math.PI)) * 3.6 : 0; const sq = ts > 0 ? 1 + 0.07 * Math.max(0, Math.sin(clamp01((ts - i * 0.045) / 0.3) * Math.PI)) : 1;
      L.g.scale.set(s, s * sq, s); L.g.position.y = L.gy + hop; L.g.visible = f > 0.004; });
    letterMat.emissiveIntensity = 0.1 + 0.4 * flare;
    // yardstick pole: top tracks the H, ticks every `interval` ft
    const pf = Math.max(0.0001, frac); pole.scale.set(1, pf, 1); poleObj.scale.set(1, 1, 1);
    ticks.forEach((m, k) => { const y = (k + 1) * interval * LH / to; const vis = y <= LH + 0.5; m.visible = vis; m.position.y = y; m.scale.set(1, 1 / Math.max(pf, 0.2) * 0 + 1, 1); });
    pole.scale.set(1, 1, 1);
    // the pole itself grows (it's a gauge); ticks keep their ft spacing
    const poleTop = LH * pf; poleObj.scale.set(1, pf, 1); ticks.forEach((m, k) => { const y = (k + 1) * interval * LH / to; m.visible = y <= poleTop + 0.01 && y <= LH + 0.5; m.position.y = y; });
    // director: a fixed 6-ft yardstick that cheers on landing
    dirG.visible = showDir; dirG.scale.setScalar(dirScale); dirG.rotation.y = 0.35 + 0.05 * Math.sin(t * 3); director.position.y = ts > 0 ? Math.max(0, Math.sin(clamp01(ts / 0.3) * Math.PI)) * 2.0 / dirScale : 0.0;
    // searchlights sweep, then lock into a crossed V over the sign
    const lock = smooth(seg(t, c1 - 0.5, c1 + 0.25));
    beams.forEach((b, i) => { const sweep = 0.38 * Math.sin(t * 1.9 + b.ph) * (1 - 0.0 * lock); const tgt = (i === 0 ? -1 : 1) * -0.3; b.m.rotation.z = lerp(sweep + (i === 0 ? -0.15 : 0.15), tgt + 0, lock) + 0; b.m.material.opacity = 0.17 + 0.14 * flare + 0.04 * lock; });
    cars.forEach((c) => { const x = c.x0 + (t + 0.2) * c.sp; const z = roadZ(x) + (c.i ? 1.3 : -1.0); c.g.position.set(x, hf(x, roadZ(x)) + 0.5, z); c.g.rotation.y = -0.02 - 0.5 * 0.0; c.hl.material.opacity = 0.55 + 0.1 * Math.sin(t * 9 + c.i); });
    // sign glow + beacon
    glowSign.material.opacity = 0.08 + 0.4 * flare + 0.06 * frac; beacon.material.opacity = Math.sin(t * 6.5) > 0.2 ? 0.8 : 0.1;
    // sparkles across the letters on landing, left to right
    for (let j = 0; j < NS; j++) { const t0 = ts - j * 0.035 - 0.03; const age = t0 / 0.55;
      if (ts < 0 || age <= 0 || age >= 1) { d.scale.setScalar(0); d.position.set(0, 0, 0); } else { const li = j % letters.length; const L = letters[li]; const px = L.cx + (hash3(j, 1, 5) - 0.5) * L.w * 0.8, py = L.gy + 6 + hash3(j, 2, 5) * (LH - 10);
        d.position.set(px, py + age * 3, 4); const pop = Math.sin(Math.min(1, age) * Math.PI) ** 0.8; d.scale.setScalar((7 + 7 * hash3(j, 3, 5)) * pop); }
      d.rotation.set(0, 0, 0); d.updateMatrix(); sparks.setMatrixAt(j, d.matrix); }
    sparks.instanceMatrix.needsUpdate = true;
    return { count: Math.min(to, Math.max(from, count)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((x) => x.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
