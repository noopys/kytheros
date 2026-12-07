// Dec 8 (Kytheros Day 29) Q4 answer animation: "President's yearly salary" (To the nearest thousand dollars, what is the US president's yearly salary?).
// The Oval Office at night: gold curtains over three moonlit windows, a US flag and a navy presidential flag, the seal rug, the Resolute desk.
// A silver-haired president in a navy suit and red tie sits behind the desk signing his paycheck while bundles of cash thump down onto the desk
// in two neat piles (one bundle per step of the count). The pile is a FIXED size (12 bundles), so nothing hints at the real number; the counter
// just runs to the real guess. At the guess the last bundle lands, the windows flare and he throws both arms up while confetti bursts.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'THOUSAND $';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- palette ----------------
const WALL = ['#eadfc2', '#e6dabb', '#ede3c9'], WAIN = ['#c9b68a', '#c2ae80'], GOLD = '#d9a728', GOLD_D = '#b0821a', GOLD_L = '#f3cf5c';
const WOOD = ['#6a4426', '#62401f', '#704a2a'], WOOD_D = '#4a2d17', WOOD_L = '#8a5e36';
const SKIN = '#f0b48c', SKIN_D = '#d99a74', HAIR = '#d6d6dc', HAIR_D = '#b4b4be', SUIT = '#1f2c63', SUIT_L = '#2b3a7c', RED = '#d4262b';
const BILL = ['#58b05a', '#4fa653', '#63ba64'], BILL_D = '#3a8a46', BAND = '#f4ead0';

// ---------------- models ----------------
function roomVox() {
  const v = new Vox();
  // floor slab + carpet + seal rug
  for (let x = -35; x < 35; x++) for (let z = -17; z < 26; z++) for (let y = -3; y <= -1; y++) v.set(x, y, z, y < -1 ? '#4a3b24' : (hash3(x, z, 3) > 0.6 ? '#dccfa6' : '#d6c89c'));
  for (let x = -35; x < 35; x++) for (let z = -17; z < 26; z++) {
    const dx = (x + 0.5) / 25, dz = (z - 7 + 0.5) / 17, r = Math.hypot(dx, dz); let c = null;
    if (r < 1) c = r > 0.93 ? '#9a7418' : r > 0.86 ? GOLD_L : r > 0.8 ? '#26346b' : r > 0.74 ? GOLD : '#2c3b78';
    if (r < 0.74 && r > 0.66) c = hash3(x, z, 8) > 0.5 ? '#38498e' : '#2c3b78';
    if (c) v.set(x, -1, z, c);
  }
  // back wall + wainscot + crown
  for (let x = -35; x < 35; x++) for (let y = 0; y < 56; y++) for (let z = -19; z <= -17; z++) {
    let c = y < 10 ? WAIN[(x + y) & 1 ? 0 : 1] : WALL[hash3(x, y, 5) > 0.82 ? 2 : hash3(x, y, 6) > 0.5 ? 0 : 1];
    if (y === 10) c = GOLD_D; if (y === 9 && z === -17) c = '#a58f64'; if (y >= 53) c = y === 53 ? GOLD_L : y === 54 ? GOLD : GOLD_D;
    if (y < 10 && x % 7 === 0 && z === -17) c = '#a58f64';
    v.set(x, y, z, c);
  }
  // windows (glow glass: moonlit night), three of them
  for (const [x0, x1] of [[-17, -10], [-4, 3], [9, 16]]) {
    for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = 17; y <= 47; y++) { const edge = x === x0 - 1 || x === x1 + 1 || y === 17 || y === 47; v.set(x, y, -17, '#f6f0dc'); if (edge) v.set(x, y, -16, '#f6f0dc'); }
    for (let x = x0; x <= x1; x++) for (let y = 18; y <= 46; y++) { const mull = x === Math.round((x0 + x1) / 2) || y === 32; v.set(x, y, -17, mull ? '#efe8d0' : (y > 36 ? '#4a62b0' : y > 26 ? '#5b78c4' : '#6f8ad2'), !mull); }
  }
  // moon + stars in the centre window
  for (let x = -2; x <= 1; x++) for (let y = 38; y <= 43; y++) if (Math.hypot(x + 0.5, (y - 40.5) * 0.9) < 2.7) v.set(x, y, -17, '#fff6cf', true);
  for (const [x, y] of [[-15, 44], [-12, 39], [-6, 44], [5, 42], [11, 44], [14, 40], [-13, 36], [12, 36], [-10, 28], [2, 28]]) v.set(x, y, -16, '#ffffff', true);
  // chair rail / skirting shadow row under windows
  return v;
}
function curtainsVox() {
  const v = new Vox();
  const drape = (x0, x1) => { for (let x = x0; x <= x1; x++) for (let y = 12; y <= 52; y++) { const fold = (x - x0) % 3; const sw = y > 46 ? Math.round(Math.sin((x - x0) * 0.9) * 2) : 0; if (y > 50 + sw) continue; v.set(x, y, -15 + (fold === 0 ? 0 : 1), fold === 0 ? GOLD_D : fold === 1 ? GOLD : GOLD_L); } };
  drape(-9, -5); drape(4, 8);
  // valance swag across the top
  for (let x = -19; x <= 18; x++) { const s = Math.round(Math.abs(Math.sin((x + 19) * 0.35)) * 3); for (let y = 47 - s; y <= 52; y++) v.set(x, y, -14, ((x + y) & 3) === 0 ? GOLD_L : GOLD); v.set(x, 46 - s, -14, GOLD_D); }
  // tie-back tassels
  for (const x of [-7, 6]) { v.box(x, 27, -13, x, 28, -13, GOLD_L); v.box(x, 24, -13, x, 26, -13, GOLD_D); }
  return v;
}
function flagVox(us) {
  const v = new Vox(); const W0 = 9, H0 = 27;
  for (let x = 0; x < W0; x++) for (let y = 0; y < H0; y++) {
    const zf = Math.round(Math.sin(x * 0.9 + 0.5) * 0.9); const shade = (Math.round(Math.sin(x * 0.9 + 0.5) * 2) + 2) % 3 === 0;
    let c;
    if (us) { const stripe = Math.floor((H0 - 1 - y) / 2) % 2 === 0; c = stripe ? (shade ? '#b7202a' : RED) : (shade ? '#e4e4ea' : '#fbfbff'); if (y >= H0 - 12 && x < 5) { c = shade ? '#232f78' : '#2e3d96'; if (((x + 1) % 2 === 0) && ((H0 - y) % 2 === 1)) c = '#ffffff'; } }
    else { c = shade ? '#18255f' : '#22327a'; const dx = x - 4, dy = y - 15, r = Math.hypot(dx, dy * 0.95); if (r < 3.4) c = r > 2.6 ? '#ffffff' : GOLD; if (r < 1.5) c = '#22327a'; if (Math.abs(dx) < 0.6 && dy > -1 && dy < 2) c = GOLD_L; }
    v.set(x, y, zf, c);
  }
  for (let x = 0; x < W0; x++) { v.set(x, -1, 0, GOLD_L); v.set(x, H0, 0, GOLD_D); }
  return v;
}
function poleVox() { const v = new Vox(); v.box(0, 0, 0, 0, 44, 0, '#8a6420'); v.box(-1, 0, -1, 1, 1, 1, GOLD_D); v.box(-1, 45, -1, 1, 47, 1, GOLD_L); v.set(0, 48, 0, GOLD_L); v.box(-1, 42, 0, 1, 43, 0, GOLD); return v; }

function deskVox() {
  const v = new Vox(); const X0 = -14, X1 = 13, Z0 = -6, Z1 = 8;
  const wood = (x, y, z) => WOOD[hash3(x, y, z) > 0.8 ? 2 : hash3(x, y, z + 9) > 0.5 ? 0 : 1];
  // top slab (carved edge) y 8..9, with a trim line
  for (let x = X0 - 1; x <= X1 + 1; x++) for (let z = Z0 - 1; z <= Z1 + 1; z++) { v.set(x, 8, z, WOOD_D); v.set(x, 9, z, (x === X0 - 1 || x === X1 + 1 || z === Z0 - 1 || z === Z1 + 1) ? WOOD_L : wood(x, 9, z)); }
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) v.set(x, 10 - 1, z, (x === X0 || x === X1 || z === Z0 || z === Z1) ? '#7a4f2c' : '#2a5a45');   // green leather inlay panel
  // pedestals (drawers) left/right, kneehole between, solid modesty panel at the front
  const ped = (a, b) => { for (let x = a; x <= b; x++) for (let z = Z0 + 1; z <= Z1; z++) for (let y = 0; y <= 7; y++) v.set(x, y, z, wood(x, y, z)); for (let y = 1; y <= 6; y += 3) { for (let x = a + 1; x <= b - 1; x++) v.set(x, y, Z1, WOOD_L); v.set(Math.round((a + b) / 2), y + 1, Z1, GOLD_L); } };
  ped(X0, X0 + 7); ped(X1 - 7, X1);
  for (let x = X0 + 8; x <= X1 - 8; x++) for (let y = 0; y <= 7; y++) { v.set(x, y, Z1 - 1, wood(x, y, 4)); v.set(x, y, Z1, (x === X0 + 8 || x === X1 - 8 || y === 0 || y === 7) ? WOOD_L : wood(x, y, 7)); }
  // carved panel with a little gold seal
  for (let x = -3; x <= 2; x++) for (let y = 2; y <= 5; y++) v.set(x, y, Z1 + 1, ((x === -3 || x === 2 || y === 2 || y === 5)) ? GOLD_D : WOOD_D);
  v.box(-1, 3, Z1 + 1, 0, 4, Z1 + 1, GOLD_L);
  // paycheck (flat) and its gold border
  for (let x = -5; x <= 5; x++) for (let z = -1; z <= 5; z++) { const e = x === -5 || x === 5 || z === -1 || z === 5; v.set(x, 10, z, e ? GOLD : '#f7f0d6'); }
  for (let x = -3; x <= 0; x++) v.set(x, 10, 1, '#9aa0b8'); for (let x = -3; x <= -1; x++) v.set(x, 10, 3, '#9aa0b8');
  // $ on the check
  for (const [x, z] of [[3, 0], [4, 0], [3, 1], [3, 2], [4, 2], [4, 3], [3, 4], [4, 4]]) v.set(x, 10, z, '#2a7a40');
  v.set(3, 10, 2, '#2a7a40');
  // brass desk lamp (left-back) and little flag
  v.box(-11, 10, -4, -9, 10, -3, GOLD_D); v.box(-10, 11, -4, -10, 14, -4, GOLD); v.box(-12, 15, -5, -8, 17, -3, '#14583a'); v.box(-12, 14, -5, -8, 14, -3, GOLD_D);
  v.box(-11, 14, -4, -9, 14, -3, '#fff2b0', true);
  // ink pen set (right-back)
  v.box(10, 10, -4, 12, 11, -3, WOOD_D); v.set(11, 12, -4, '#1a1a1a'); v.set(11, 13, -4, '#1a1a1a'); v.set(12, 12, -3, '#c7c7d0');
  return v;
}
function chairVox() {
  const v = new Vox(); const L = ['#262338', '#221f33', '#2b2840'];
  for (let x = -8; x <= 7; x++) for (let y = 10; y <= 29; y++) { const w = y > 25 ? 7 - (y - 25) * 0.9 : 8; if (Math.abs(x + 0.5) > w) continue; for (let z = -9; z <= -7; z++) v.set(x, y, z, L[hash3(x, y, z) > 0.8 ? 2 : 0]); }
  v.box(-9, 10, -9, -8, 17, -6, '#1c1a2c'); v.box(7, 10, -9, 8, 17, -6, '#1c1a2c');   // armrests / wings
  for (let y = 12; y <= 27; y += 4) for (let x = -5; x <= 4; x += 4) v.set(x, y, -6, GOLD_L);   // tufting studs
  return v;
}
// the president (local origin = centre of the torso, y 0 = desk-top level; faces +z)
function presBody() {
  const v = new Vox();
  v.box(-5, 0, -2, 4, 7, 1, SUIT); v.box(-6, 6, -2, 5, 8, 1, SUIT_L); v.box(-4, 0, 1, -2, 6, 1, SUIT); v.box(1, 0, 1, 3, 6, 1, SUIT);
  v.box(-1, 2, 1, 0, 8, 1, '#ffffff'); v.box(-2, 7, 1, 1, 8, 1, '#ffffff'); v.set(-3, 7, 1, SUIT_L); v.set(2, 7, 1, SUIT_L);
  v.box(-1, 0, 2, 0, 5, 2, RED); v.box(-1, 6, 2, 0, 7, 2, '#b01c22'); v.set(-1, 7, 2, '#b01c22'); v.set(0, 7, 2, '#b01c22');
  v.set(-4, 5, 1, GOLD_L); v.set(2, 4, 1, '#ffffff');   // lapel pin
  // neck, collar, head
  v.box(-1, 8, -1, 0, 9, 0, SKIN_D);
  v.box(-4, 9, -2, 3, 16, 3, SKIN); v.box(-5, 11, -1, -5, 12, 1, SKIN_D); v.box(4, 11, -1, 4, 12, 1, SKIN_D);
  v.box(-4, 9, 3, 3, 9, 3, SKIN_D); v.set(-4, 10, 3, SKIN); v.set(3, 10, 3, SKIN);
  v.set(-3, 12, 3, '#f5a98a'); v.set(2, 12, 3, '#f5a98a');
  for (const ex of [-3, 1]) { v.set(ex, 13, 3, '#ffffff'); v.set(ex + 1, 13, 3, '#2a3a6a'); v.set(ex, 14, 3, '#7c7c86'); v.set(ex + 1, 14, 3, '#7c7c86'); v.set(ex, 14, 4, '#8a8a94'); }
  v.set(-1, 12, 4, SKIN_D); v.set(0, 12, 4, SKIN_D); v.set(-1, 11, 4, SKIN_D);
  v.box(-2, 10, 3, 1, 10, 3, '#ffffff'); v.set(-3, 11, 3, '#c47a62'); v.set(2, 11, 3, '#c47a62'); v.box(-2, 9, 3, 1, 9, 3, '#c9806a');
  // hair: silver, side-swept swoop (sweeps toward the viewer's left)
  const hc = (x, y, z) => (hash3(x, y, z) > 0.72 ? HAIR_D : hash3(x, y, z + 5) > 0.55 ? '#ececf2' : HAIR);
  v.box(-5, 16, -3, 4, 17, 3, hc); v.box(-5, 12, -3, -5, 16, 1, HAIR_D); v.box(4, 12, -3, 4, 16, 1, HAIR_D); v.box(-5, 12, -3, 4, 16, -3, HAIR_D);
  v.set(-5, 16, -3, null); v.set(4, 16, -3, null); v.set(-5, 17, 3, null); v.set(-5, 16, 3, null);
  v.box(-4, 18, -2, 3, 18, 2, hc); v.box(-5, 17, -3, -5, 17, 2, HAIR_D); v.box(4, 17, -3, 4, 17, 2, HAIR_D); v.box(-5, 17, 3, 3, 17, 4, hc); v.box(-4, 18, 3, 0, 18, 4, '#ececf2'); v.box(-6, 17, 2, -5, 18, 4, '#ececf2'); v.box(-4, 19, 1, 0, 19, 3, '#f4f4fa'); v.box(-6, 16, 3, -5, 16, 3, HAIR_D);
  v.box(-5, 16, 3, -4, 16, 3, HAIR_D); v.set(1, 17, 4, HAIR_D);
  return v;
}
function armVox(side, pose) {   // side +1 right (his right = viewer's left?) -> built at x sign; pose: 'rest' | 'write' | 'up'
  const v = new Vox(); const s = side;   // s=-1: viewer's left, s=+1: viewer's right
  const X = (a) => (s < 0 ? -a - 1 : a);   // mirror helper: a is distance from body centre (6 -> outer edge)
  if (pose === 'up') { v.box(X(6), 6, -2, X(7), 9, 0, SUIT_L); v.box(X(7), 8, -2, X(8), 14, 0, SUIT); v.box(X(7), 14, -2, X(8), 14, 0, '#ffffff'); v.box(X(7), 15, -2, X(9), 17, 0, SKIN); v.box(X(8), 18, -1, X(8), 19, -1, SKIN); }
  else { v.box(X(6), 4, -2, X(7), 8, 0, SUIT_L); v.box(X(6), 1, -1, X(7), 4, 1, SUIT); v.box(X(5), 1, 1, X(6), 1, 2, SUIT);   // upper arm down, elbow in
    v.box(X(5), 1, 2, X(6), 1, 5, SUIT); v.box(X(5), 1, 6, X(6), 1, 6, '#ffffff'); v.box(X(5), 1, 7, X(6), 1, 8, SKIN);
    if (pose === 'write') { v.set(X(4), 1, 9, '#1a1a1a'); v.set(X(4), 1, 8, '#c7c7d0'); v.set(X(5), 2, 8, '#c7c7d0'); v.set(X(4), 1, 10, '#101040'); } }
  return v;
}
function bundleVox() {
  const v = new Vox();
  for (let x = 0; x < 5; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 3; z++) { const band = x === 2; v.set(x, y, z, band ? BAND : (y === 1 && z === 1 ? BILL[2] : (z === 0 || z === 2) && y === 0 ? BILL_D : BILL[(x + y + z) % 2 ? 0 : 1])); }
  v.set(2, 1, 1, '#2a7a40'); return v;
}
function coinVox() { const v = new Vox(); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const r = Math.hypot(x, y); if (r > 3.4) continue; v.set(x, y, 0, r > 2.5 ? GOLD_D : GOLD_L); v.set(x, y, 1, r > 2.5 ? GOLD : GOLD_L); } for (const [x, y] of [[0, 2], [-1, 1], [0, 0], [1, -1], [0, -2]]) v.set(x, y, 1, '#8a6012'); v.set(0, 3, 1, '#8a6012'); return v; }

const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

// fixed pile layout: 12 bundles, alternating left/right so both piles grow together
const SLOTS = (() => { const out = []; const pile = (x0) => { const s = []; for (const z of [-2, 1, 4]) s.push([x0, 11, z, 0]); for (const z of [-0.5, 2.5]) s.push([x0 + 0.3, 13, z, 1]); s.push([x0 - 0.2, 15, 1, 2]); return s; };
  const L = pile(-13.5), R = pile(8.5); for (let i = 0; i < 6; i++) { out.push(L[i], R[i]); } return out; })();
const NB = SLOTS.length;

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? 1 - (1 - seg(t, c0, c1)) ** 1.8 : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02, envMapIntensity: 0.6 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, cast = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, mat); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z, op = 1) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };

  const world = new THREE.Group(); scene.add(world);
  add(world, geoOf(roomVox(), { jitter: 0.04 }), false, true);
  add(world, geoOf(curtainsVox(), { jitter: 0.03 }), true, true);
  const usF = add(world, geoOf(flagVox(true), { jitter: 0.02 }), true, true); usF.position.set(-28, 14, -13);
  const prF = add(world, geoOf(flagVox(false), { jitter: 0.02 }), true, true); prF.position.set(19, 14, -13);
  const poleL = add(world, geoOf(poleVox(), { jitter: 0.01 }), true, true); poleL.position.set(-29, 0, -13); const poleR = add(world, geoOf(poleVox(), { jitter: 0.01 }), true, true); poleR.position.set(28, 0, -13);
  add(world, geoOf(chairVox(), { jitter: 0.03 }), true, true);
  add(world, geoOf(deskVox(), { jitter: 0.03 }), true, true);
  const lampGlow = mkHalo(14, '#fff0b0', -10.5, 14, 2, 0.14);
  // president (body + arms in three poses)
  const pres = new THREE.Group(); world.add(pres); pres.position.set(0, 10, -3);
  const bodyG = geoOf(presBody(), { jitter: 0.02, center: [0, 0, 0] }); const body = add(pres, bodyG, true, true);
  const mkArm = (side, pose) => { const g = add(pres, geoOf(armVox(side, pose), { jitter: 0.02 }), true, true); return g; };
  const armL = mkArm(-1, 'rest'), armR = mkArm(1, 'write'), upL = mkArm(-1, 'up'), upR = mkArm(1, 'up'); upL.visible = upR.visible = false;
  // cash bundles
  const bGeo = geoOf(bundleVox(), { jitter: 0.02, center: [2.5, 1, 1.5] }); const bundles = SLOTS.map(([x, y, z], i) => { const g = add(world, bGeo, true, true); g.visible = false; g.userData = { x: x + 2.5, y: y + 1, z: z + 1.5, yaw: (hash3(i, 1, 4) - 0.5) * 0.3 }; return g; });
  // gold coin on the desk (right of the check, stands up) – a quiet "money" cue
  const coin = add(world, geoOf(coinVox(), { jitter: 0.02 }), true, true); coin.position.set(5.2, 14.2, -0.5); coin.rotation.y = -0.35;

  // light
  scene.add(new THREE.HemisphereLight('#fff1d6', '#3a3426', 0.95));
  const key = new THREE.DirectionalLight('#ffe9cc', 2.5); key.position.set(-40, 70, 80); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 80, bottom: -20, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 25, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9bb4ff', 1.5); rim.position.set(30, 40, -60); scene.add(rim);
  const fill = new THREE.DirectionalLight('#ffd7a8', 0.55); fill.position.set(50, 20, 60); scene.add(fill);
  const lamp = new THREE.PointLight('#ffcf7a', 70, 38, 2); lamp.position.set(-10.5, 20, 2); lamp.castShadow = false; world.add(lamp);
  const moon = mkHalo(46, '#9fb4ff', 0, 40, -12, 0.3); const flare = mkHalo(80, '#ffe39a', 0, 32, -10, 0);

  // overlay sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NF = lite ? 30 : 54; const burst = mkPoints(NF, 1.9, 1, true); const COLS = ['#ff3b46', '#ffffff', '#4a6cff', '#ffd23a'];
  const bD = Array.from({ length: NF }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 10 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NS = lite ? 12 : 22; const sparks = mkPoints(NS, 1.2, 0.85);

  // dark navy vignette band across the top so the gold counter always reads
  const bandScene = new THREE.Scene(); const bandCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const j = n - 1 - i; const k = j / (n - 1); const a = Math.pow(1 - k, 1.6) * 0.8; d[i * 4] = 10; d[i * 4 + 1] = 14; d[i * 4 + 2] = 48; d[i * 4 + 3] = Math.round(255 * a); }
    const bt = new THREE.DataTexture(d, 1, n); bt.needsUpdate = true; disposables.push(bt);
    const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); const bg = new THREE.PlaneGeometry(2, 0.5); disposables.push(bm, bg);
    const bp = new THREE.Mesh(bg, bm); bp.position.set(0, 0.75, -1); bandScene.add(bp); }
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.04, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 27, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmpV = new THREE.Vector3(); const FALL = 1.7 / NB;   // each bundle falls over 1.7 steps' worth of count progress
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    const fin = any ? seg(t, c1, c1 + 0.45) : 0;           // finale 0..1
    const writing = any && lv > 0.001 && lv < 0.999;
    // bundles
    let lastLand = -1;
    bundles.forEach((g, i) => { const d = g.userData; const lvL = (i + 1) / NB; const p = any ? clamp01((lv - (lvL - FALL)) / FALL) : 0; g.visible = p > 0;
      if (p <= 0) return; const fall = 36 * (1 - p * p); const since = Math.max(0, (lv - lvL) / FALL) * 0.35;   // squash timing in "bundle units"
      const land = p >= 1; const sq = land ? Math.exp(-since * 14) * Math.sin(since * 40) * 0.12 : 0;
      g.position.set(d.x, d.y + fall, d.z); g.rotation.set(0, d.yaw + (1 - p) * (i % 2 ? 1.2 : -1.2), (1 - p) * 0.25 * (i % 2 ? 1 : -1)); g.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
      if (p < 1 || since < 0.2) lastLand = i; });
    // president: signing (right arm scribbles) -> cheer
    const cheer = fin > 0; armL.visible = armR.visible = !cheer; upL.visible = upR.visible = cheer;
    const sc = writing ? Math.sin(t * 24) : 0; armR.position.set(sc * 0.45, 0, writing ? Math.cos(t * 18) * 0.3 : 0);
    const hop = cheer ? Math.abs(Math.sin(seg(t, c1, c1 + 0.9) * Math.PI * 2)) * 1.8 * (1 - seg(t, c1 + 0.9, c1 + 1.0)) : 0;
    pres.position.y = 10 + hop + (writing ? Math.abs(Math.sin(t * 9)) * 0.25 : 0); pres.rotation.z = cheer ? Math.sin((t - c1) * 14) * 0.03 * Math.exp(-(t - c1) * 2) : (writing ? Math.sin(t * 6) * 0.015 : 0);
    const up = cheer ? smooth(seg(t, c1, c1 + 0.2)) : 0; upL.position.y = upR.position.y = (1 - up) * -3;
    coin.rotation.y = -0.35 + (any ? lv * 6.283 * 2 : 0); lamp.intensity = 70 * (0.9 + 0.1 * Math.sin(t * 3));
    flare.material.opacity = 0.7 * Math.sin(Math.PI * seg(t, c1, c1 + 0.9)) ** 1.2 * (any ? 1 : 0); moon.material.opacity = 0.3 + 0.35 * fin;
    // confetti burst
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.05, c1 + 1.0); bD.forEach((q, i) => { const tt = k0 * (0.4 + q.ph * 0.6); const r = (3 + q.sp * tt) * (1 - 0.3 * tt); const vis = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis ? Math.cos(q.a) * r * 1.1 : -999, vis ? 36 + Math.sin(q.a) * r * 0.75 - tt * tt * 14 : -999, 24); }); a.needsUpdate = true; burst.material.opacity = 0.95 * (1 - k0 * k0); }
    // gold sparks over the piles while bundles land
    { const a = sparks.geometry.attributes.position; const on = lastLand >= 0 && fin === 0; const sl = SLOTS[Math.max(0, lastLand)]; for (let i = 0; i < NS; i++) { const ph = hash3(i, 7, 33), k = (t * 2.2 + ph) % 1;
      a.setXYZ(i, on ? sl[0] + 2.5 + (ph - 0.5) * 9 : -999, on ? sl[1] + 3 + k * 9 : -999, 24); } a.needsUpdate = true; sparks.material.opacity = on ? 0.9 : 0; }
    world.position.y = -6 * (1 - kin);
    target.set(0, lerp(36, 33, smooth(seg(t, 0.1, 1.5))), 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = lerp(1.15, 1.38, smooth(seg(t, 0, 1.6))) + 0.03 * smooth(seg(t, c1, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.render(bandScene, bandCam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
