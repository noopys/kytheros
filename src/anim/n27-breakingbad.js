// Nov 27 (Kytheros Day 18) answer animation: "Periodic Episodes" (How many episodes of Breaking Bad were made?).
// Dusk in the New Mexico desert: a voxel Walter White (black pork-pie hat, round glasses, goatee, yellow hazmat suit with the respirator
// hanging at his chest) stands beside a roadside billboard wall of green periodic-table tiles (Br / Ba). Each tile is an episode: as the count
// climbs the tiles pop in one by one (bottom row up) with a blue-crystal sparkle and Walt nods along; when the count lands the last tile snaps in,
// the board flashes green, blue crystals burst and Walt hops with both fists up. The wall fills relative to the guess, so nothing hints at the answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';

export const UNIT = 'EPISODES';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.7, outStart: 3.32 };

const C = {
  skin: '#e8ac84', skinD: '#c98c66', hat: '#17171d', hatL: '#2a2a34', band: '#55555f', glass: '#101018', lens: '#bfe0f4', brow: '#2c2420', goatee: '#4a3b34', goateeG: '#8a8680',
  mouth: '#7a3a36', suit: '#f3cf2c', suitD: '#d8aa1a', suitL: '#ffe36a', seam: '#b88810', boot: '#18181e', glove: '#1c1c24', mask: '#6c717c', maskD: '#4a4e58', filter: '#8d939e',
  green: '#1f8c3e', greenD: '#176a2f', greenL: '#3cb862', white: '#f2fbf3', slot: '#1d2552', slotL: '#2a3470', frame: '#3b3f68', frameD: '#2a2e52', post: '#52422f',
  sand: '#c07a50', sandD: '#a4633f', sandL: '#d3905f', mesa: '#7c4466', mesaD: '#5f3358', mesaL: '#955579', cactus: '#3f8a52', cactusD: '#2f6e40',
  rv: '#e9e2cb', rvD: '#c8bf9c', rvStripe: '#8d6a3a', rvWin: '#2c4a8a', wheel: '#1a1a22', crystal: '#58d8ff',
};

// ------------------------------------------------------------------ models
function bodyVox() { // facing +x, feet y=0
  const v = new Vox();
  v.box(-2, 0, -3, 3, 1, -1, C.boot); v.box(-2, 0, 1, 3, 1, 3, C.boot); v.box(-2, 2, -3, 2, 3, -1, C.boot); v.box(-2, 2, 1, 2, 3, 3, C.boot);
  for (let y = 4; y <= 12; y++) for (const z0 of [-3, 1]) for (let x = -2; x <= 2; x++) for (let z = z0; z <= z0 + 2; z++) { const h = hash3(x, y, z); v.set(x, y, z, y === 4 ? C.suitD : h > 0.85 ? C.suitL : h < 0.2 ? C.suitD : C.suit); }
  for (let x = -4; x <= 4; x++) for (let y = 11; y <= 24; y++) for (let z = -4; z <= 4; z++) {
    if (Math.abs(x) === 4 && (Math.abs(z) === 4 || y < 13 || y > 22)) continue; if (Math.abs(z) === 4 && (y < 12 || y > 23) && Math.abs(x) >= 3) continue; if (y === 11 && (Math.abs(x) === 4 || Math.abs(z) === 4)) continue;
    const h = hash3(x, y, z); v.set(x, y, z, h > 0.84 ? C.suitL : h < 0.2 ? C.suitD : C.suit); }
  v.box(4, 12, 0, 4, 22, 0, C.seam); v.box(-1, 24, -3, 2, 24, 3, C.suitD);                 // zip seam + collar
  v.box(-4, 18, -3, 4, 18, 3, C.seam); v.box(-3, 12, -3, 3, 12, 3, C.seam);               // belt line / hip fold
  v.box(4, 18, -4, 4, 19, -3, C.suitD); v.box(4, 18, 3, 4, 19, 4, C.suitD);
  // respirator hanging on the chest: mask + two filters
  v.box(4, 15, -2, 5, 20, 2, C.mask); v.box(5, 15, -1, 5, 17, 1, C.maskD); v.box(5, 18, -2, 5, 20, 2, C.filter);
  v.box(5, 16, -3, 5, 18, -3, C.maskD); v.box(5, 16, 3, 5, 18, 3, C.maskD); v.set(5, 17, -4, C.filter); v.set(5, 17, 4, C.filter);
  v.box(2, 24, -2, 3, 25, -2, C.maskD); v.box(2, 24, 2, 3, 25, 2, C.maskD);               // straps over the shoulders
  return v;
}
function headVox() { // origin at neck, face +x
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 8; y++) for (let z = -3; z <= 3; z++) {
    if ((Math.abs(x) === 3 && Math.abs(z) === 3) || (y === 0 && (Math.abs(x) === 3 || Math.abs(z) === 3))) continue; v.set(x, y, z, C.skin); }
  v.box(0, -1, -1, 1, 0, 1, C.skin);
  // pork-pie hat: brim, crown with a pinched top and a pale band
  for (let x = -5; x <= 7; x++) for (let z = -6; z <= 6; z++) { if (Math.abs(z) === 6 && Math.abs(x - 1) > 3) continue; if ((Math.abs(x - 0.5) > 6 && Math.abs(z) > 3) || (Math.abs(x - 0.5) > 5 && Math.abs(z) > 3) || (Math.abs(x - 0.5) >= 5 && Math.abs(z) === 5) || (Math.abs(z) === 5 && Math.abs(x - 0.5) > 3.5)) continue; v.set(x, 8, z, C.hat); }
  for (let y = 9; y <= 11; y++) for (let x = -3; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(z) === 3 && (x === -3 || x === 4)) continue; v.set(x, y, z, y === 9 ? C.band : hash3(x, y, z) > 0.85 ? C.hatL : C.hat); }
  v.box(-2, 12, -2, 3, 12, 2, C.hat); v.box(0, 12, -1, 1, 12, 1, C.hatL); v.set(0, 11, 0, C.hat);
  v.box(-3, 7, -3, -3, 7, 3, C.skin);
  // thin round glasses
  for (const zc of [-2, 2]) { for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) if (dy || dz) v.set(4, 4 + dy, zc + dz, C.glass); v.set(3, 4, zc, C.glass); v.set(4, 4, zc, C.lens); }
  v.set(4, 4, 0, C.glass); v.set(3, 4, 0, C.glass);
  for (let x = -1; x <= 3; x++) for (const z of [-3, 3]) v.set(x, 4, z, C.glass);
  v.box(4, 6, -3, 4, 6, -1, C.brow); v.box(4, 6, 1, 4, 6, 3, C.brow); v.set(4, 5, -1, C.brow); v.set(4, 5, 1, C.brow);       // stern brows
  v.set(4, 3, 0, C.skinD); v.set(4, 2, 0, C.skinD); v.set(3, 3, 0, C.skinD);                                                 // nose
  v.box(3, 1, -1, 3, 1, 1, C.mouth);                                                                                         // flat, serious mouth
  v.box(4, 2, -2, 4, 2, -1, C.goatee); v.box(4, 2, 1, 4, 2, 2, C.goatee);                                                    // moustache
  v.box(3, 0, -2, 4, 0, 2, C.goatee); v.box(4, -1, -1, 4, 0, 1, C.goatee); v.box(3, 0, -3, 3, 1, -3, C.goateeG); v.box(3, 0, 3, 3, 1, 3, C.goateeG); // goatee + grey sides
  v.set(4, 1, -2, C.goatee); v.set(4, 1, 2, C.goatee);
  v.box(-1, 3, -4, 0, 4, -4, C.skinD); v.box(-1, 3, 4, 0, 4, 4, C.skinD);                                                   // ears
  return v;
}
function armVox() { const v = new Vox(); v.box(-1, -9, -1, 1, 0, 1, C.suit); v.box(-1, -9, -1, 1, -9, 1, C.suitD); v.set(1, -4, 0, C.suitL); v.set(0, -5, 1, C.suitD); v.box(-1, -13, -1, 1, -10, 1, C.glove); return v; }

const LET = { B: ['110', '101', '110', '101', '110'], r: ['011', '100', '100'], a: ['110', '011', '111'] };
/** Periodic-table tile: 8x8x2 green with white border and a "Br" or "Ba" symbol; front faces +z. */
function tileVox(sym) {
  const v = new Vox(); const N = 9;
  v.box(0, 0, 0, N, N, 1, C.green); v.box(0, 0, 0, N, 0, 1, C.greenD); v.box(0, 0, 0, 0, N, 1, C.greenD);
  v.box(0, N, 1, N, N, 1, C.white); v.box(N, 0, 1, N, N, 1, C.white); v.box(0, 0, 1, N, 0, 1, C.white); v.box(0, 0, 1, 0, N, 1, C.white);
  v.box(1, 1, 1, N - 1, N - 1, 1, C.green); v.set(2, N - 1, 1, C.white); v.set(3, N - 1, 1, C.white);                 // tiny atomic number
  LET.B.forEach((row, ri) => { for (let ci = 0; ci < 3; ci++) if (row[ci] === '1') v.set(2 + ci, 6 - ri, 1, C.white); });
  const L = LET[sym[1]]; L.forEach((row, ri) => { for (let ci = 0; ci < 3; ci++) if (row[ci] === '1') v.set(6 + ci - (L[0].length === 2 ? 0 : 0), 4 - ri, 1, C.white); });
  return v;
}
function slotVox() { const v = new Vox(); v.box(0, 0, 0, 9, 9, 0, C.slot); v.box(0, 0, 0, 9, 0, 0, C.slotL); v.box(0, 9, 0, 9, 9, 0, C.slotL); v.box(0, 0, 0, 0, 9, 0, C.slotL); v.box(9, 0, 0, 9, 9, 0, C.slotL); return v; }
const COLS = 3, ROWS = 5, PITCH = 11, NT = COLS * ROWS;
function boardVox() {
  const w = COLS * PITCH + 3, h = ROWS * PITCH + 3; const v = new Vox();
  v.box(0, 0, 0, w - 1, h - 1, 2, C.frameD); v.box(1, 1, 3, w - 2, h - 2, 3, C.frame);
  v.box(0, 0, 3, w - 1, 0, 3, C.frame); v.box(0, h - 1, 3, w - 1, h - 1, 3, C.frame); v.box(0, 0, 3, 0, h - 1, 3, C.frame); v.box(w - 1, 0, 3, w - 1, h - 1, 3, C.frame);
  v.box(0, 0, 3, 0, h - 1, 4, C.frame); v.box(w - 1, 0, 3, w - 1, h - 1, 4, C.frame); v.box(0, 0, 4, w - 1, 0, 4, C.frame); v.box(0, h - 1, 4, w - 1, h - 1, 4, C.frame);
  return { v, w, h };
}
function postVox(h) { const v = new Vox(); v.box(0, 0, 0, 2, h, 2, C.post); for (let y = 0; y <= h; y += 3) v.box(0, y, 0, 2, y, 2, '#3e3224'); return v; }
function rvVox() { // facing +x
  const v = new Vox();
  for (let x = 0; x <= 29; x++) for (let y = 3; y <= 17; y++) for (let z = 0; z <= 11; z++) {
    if (x >= 24 && y > 11) continue; if ((x === 0 || x === 29) && (y === 17 || y === 3)) continue; if (y === 17 && (z === 0 || z === 11)) continue;
    v.set(x, y, z, hash3(x, y, z) > 0.9 ? C.rvD : C.rv); }
  v.box(0, 8, 0, 29, 9, 0, C.rvStripe); v.box(0, 8, 11, 29, 9, 11, C.rvStripe); v.box(0, 5, 0, 29, 5, 0, C.rvD); v.box(0, 5, 11, 29, 5, 11, C.rvD);
  for (const z of [-1, 12]) for (const x0 of [4, 11, 18]) { v.box(x0, 11, z < 0 ? 0 : 11, x0 + 4, 14, z < 0 ? 0 : 11, C.rvWin); v.box(x0, 11, z < 0 ? 0 : 11, x0 + 4, 11, z < 0 ? 0 : 11, '#1d3266'); }
  v.box(25, 12, 11, 28, 12, 11, C.rvWin); v.box(25, 13, 0, 28, 13, 0, C.rvWin); v.box(29, 10, 2, 29, 12, 9, C.rvWin);
  v.box(29, 5, 1, 29, 6, 2, '#ffe9a8', true); v.box(29, 5, 9, 29, 6, 10, '#ffe9a8', true); v.box(-1, 4, 2, -1, 15, 9, C.rvD);
  for (const x0 of [4, 22]) for (const z0 of [-1, 11]) v.box(x0, 0, z0 + 1, x0 + 4, 4, z0 + 1, C.wheel);
  v.box(1, 18, 4, 9, 19, 7, C.rvD);
  return v;
}
function cactusVox(h = 18, arms = true) { const v = new Vox(); v.box(0, 0, 0, 2, h, 2, C.cactus); for (let y = 0; y <= h; y += 1) v.set(1, y, 3, y % 2 ? C.cactusD : C.cactus); v.box(1, h + 1, 0, 1, h + 1, 2, C.cactus);
  if (arms) { v.box(-4, 8, 0, -1, 10, 2, C.cactus); v.box(-4, 10, 0, -2, 15, 2, C.cactus); v.box(3, 6, 0, 6, 8, 2, C.cactus); v.box(5, 8, 0, 7, 12, 2, C.cactus); } return v; }
function mesaVox(w, h, d, seed) { const v = new Vox();
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) { const edge = Math.min(x, w - 1 - x); const hh = Math.round(h * (0.55 + 0.45 * Math.min(1, edge / 6)) * (0.9 + 0.1 * hash3(x >> 2, z >> 2, seed)));
    for (let y = 0; y < hh; y++) v.set(x, y, z, y > hh - 3 ? C.mesaL : (y + hash3(x, y, seed) * 2) % 7 < 2 ? C.mesaD : C.mesa); }
  return v; }
const glowTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.0; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W, H, from = 0, to = 62, lite = false }) {
  to = Math.round(to); from = Math.min(Math.round(from), to);
  const span = Math.max(1, to - from);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const gTex = glowTex(); disposables.push(gTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, opts = {}, mats = { solid: solidMat, glow: glowMat }) => toObject(vox, { jitter: 0.045, ...opts }, mats);

  // ---------- dusk sky ----------
  const VW = 78; const VH = VW / aspect;
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#ffbe70'], [0.14, '#f58a62'], [0.34, '#9a4a8e'], [0.58, '#3a2e86'], [0.82, '#171d66'], [1, '#0a0e38']];
    for (let i = 0; i < hgt; i++) { const u = i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
      const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k); const r = i; d[r * 4] = Math.round(c.r * 255); d[r * 4 + 1] = Math.round(c.g * 255); d[r * 4 + 2] = Math.round(c.b * 255); d[r * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  // plane spans world y -100..300 at z=-170 -> horizon (gradient 0) around the bottom third of the view
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 100), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyMesh.position.set(0, 40, -170); bg.add(skyMesh); disposables.push(skyMesh.geometry, skyMesh.material);
  { const sv = new Vox(); for (let i = 0; i < 70; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 200), y = Math.round(34 + hash3(i, 2, 2) * 80); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 7 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -150); so.scale.setScalar(0.8); bg.add(so); }
  { const mv = new Vox(); for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = x * x + y * y; if (d <= 27 && !((x + 2) ** 2 + (y - 1) ** 2 <= 17)) mv.set(x, y, 0, '#fff4c8', true); } const mo = toObject(mv, { jitter: 0, castShadow: false }); mo.position.set(-46, 72, -140); mo.scale.setScalar(1.0); bg.add(mo); }

  // ---------- desert ----------
  const world = new THREE.Group(); scene.add(world);
  { const v = new Vox(); const X0 = -64, X1 = 64, Z0 = -40, Z1 = 44;
    for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const h = hash3(x, z, 9); const c = h > 0.9 ? C.sandL : h < 0.16 ? C.sandD : C.sand; v.set(x, -1, z, c); v.set(x, -2, z, C.sandD); }
    for (let x = X0; x <= X1; x++) for (let z = -24; z <= -17; z++) { const h = hash3(x, z, 5); v.set(x, -1, z, h > 0.8 ? '#4a4252' : h < 0.2 ? '#38323f' : '#423b4a'); } // road behind
    for (let x = X0; x <= X1; x += 6) v.box(x, -1, -21, x + 2, -1, -20, '#d8b04a');
    for (let i = 0; i < 40; i++) { const x = Math.round(X0 + hash3(i, 3, 3) * 128), z = Math.round(-14 + hash3(i, 4, 4) * 56); v.set(x, 0, z, hash3(i, 5, 5) > 0.5 ? C.sandD : '#8a5a3a'); }
    const g = obj(v, { jitter: 0.03, castShadow: false }); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(g); }
  [[-58, 34, 26, 22, 3], [-20, 30, 20, 24, 5], [34, 44, 24, 28, 8]].forEach(([x, w, h, d, s], i) => { const o = obj(mesaVox(w, h, d, s), { castShadow: false }); o.position.set(x, -1, -62 - i * 6); world.add(o); });
  { const rv = obj(rvVox(), {}); rv.position.set(-14, 0, -30); world.add(rv); }
  [[-44, -4, 20, true], [47, -2, 24, true], [44, 14, 12, false], [-50, 16, 10, false]].forEach(([x, z, h, a]) => { const c = obj(cactusVox(h, a), {}); c.position.set(x, 0, z); world.add(c); });

  // ---------- Walt ----------
  const BX = -22, BZ = 8;
  const walt = new THREE.Group(); walt.position.set(BX, 0, BZ); walt.rotation.y = -0.6; walt.scale.setScalar(1.5); world.add(walt);
  walt.add(obj(bodyVox()));
  const head = obj(headVox()); head.position.set(0, 25, 0); walt.add(head);
  const armN = obj(armVox()); armN.position.set(0, 23, 5); walt.add(armN);
  const armF = obj(armVox()); armF.position.set(0, 23, -5); walt.add(armF);

  // ---------- the billboard wall ----------
  const BoardX = 2, BoardZ = 0, BoardY = 8;
  const bd = boardVox(); const board = new THREE.Group(); board.position.set(BoardX, BoardY, BoardZ); world.add(board);
  board.add(obj(bd.v, { jitter: 0.03 }));
  for (const px of [6, bd.w - 9]) { const p = obj(postVox(BoardY), { jitter: 0.03 }); p.position.set(px, -BoardY, 0); board.add(p); }
  const slotObj = obj(slotVox(), { jitter: 0.02, castShadow: false }, { solid: solidMat, glow: glowMat });
  const tileGeo = {}; const tiles = []; const pos = []; const tileMats = [];
  const cellPos = (i) => { const r = Math.floor(i / COLS), c = i % COLS; return [2 + c * PITCH, 2 + r * PITCH]; };
  for (let i = 0; i < NT; i++) {
    const [cx, cy] = cellPos(i); const s = slotObj.clone(); s.position.set(cx, cy, 4); board.add(s);
    const sym = 'Br'; const m = solidMat.clone(); m.emissive = new THREE.Color('#9dffbc'); m.emissiveIntensity = 0; tileMats.push(m); disposables.push(m);
    const o = obj(tileVox(sym), { jitter: 0.03, center: [4.5, 4.5, 0.5] }, { solid: m, glow: glowMat }); o.position.set(cx + 4.5, cy + 4.5, 5.5); o.scale.setScalar(0.0001); board.add(o); tiles.push(o); pos.push([cx + 4.5, cy + 4.5, 5.5]);
  }
  // tiles lit in total (never more than the count span, so a tiny guess shows only a few); fill from the bottom row up
  const NL = Math.min(NT, span);
  const countAt = (t) => { const e = easeOutCubic(seg(t, TL.c0, TL.c1)); return t >= TL.c1 ? to : from + Math.floor(span * e + 1e-9); };
  const popT = []; { let k = 0; for (let t = 0; t <= TL.c1 + 1e-9 && k < NL; t += 1 / 480) { const cnt = countAt(Math.min(t, TL.c1)) - from; while (k < NL && cnt >= Math.ceil(span * (k + 1) / NL)) { popT.push(t); k++; } } while (popT.length < NL) popT.push(TL.c1); }

  // ---------- blue crystal sparkles (instanced) + final burst ----------
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const SPK = 7; const NS = NT * SPK; const sparks = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), NS); sparks.frustumCulled = false; sparks.setColorAt(0, new THREE.Color('#fff')); world.add(sparks); disposables.push(sparks.material);
  const NB = lite ? 30 : 56; const burst = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), NB); burst.frustumCulled = false; burst.setColorAt(0, new THREE.Color('#fff')); world.add(burst); disposables.push(burst.material);
  const mkGlow = (col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); return m; };
  const bCx = BoardX + bd.w / 2, bCy = BoardY + bd.h / 2;
  const halo = mkGlow('#3dff86'); halo.scale.set(86, 92, 1); halo.position.set(bCx, bCy, BoardZ - 3); world.add(halo);
  const haloFront = mkGlow('#7dffb0'); haloFront.scale.set(70, 76, 1); haloFront.position.set(bCx, bCy, BoardZ + 12); world.add(haloFront);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#9a8cf0', '#4a2a40', 0.8));
  const key = new THREE.DirectionalLight('#ffb98a', 1.7); key.position.set(-55, 70, 55); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 66, bottom: -30, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.06; key.shadow.radius = 3; scene.add(key); key.target.position.set(0, 0, 0); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#6a8aff', 0.55); rim.position.set(60, 40, -40); scene.add(rim);
  const gl = new THREE.PointLight('#44ff88', 0, 80, 1.3); gl.position.set(bCx - 6, bCy, BoardZ + 18); scene.add(gl);

  // ---------- camera ----------
  const hh = VH / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.05, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 33, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.5 + 0.8 * k, 33, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.0 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const d = new THREE.Object3D(); const col = new THREE.Color(); const c1 = TL.c1;
  const SC = ['#58d8ff', '#a8f0ff', '#ffffff', '#3dff86'];
  function update(t) {
    place(t);
    const done = t >= c1; const count = countAt(t);
    const ts = t - c1; const flare = ts > 0 ? Math.exp(-ts * 3.6) : 0;
    // tiles pop in
    let bob = 0, lastPop = -9; let lit = 0;
    for (let i = 0; i < NT; i++) {
      const tl = tiles[i]; const pt = i < NL ? popT[i] : 1e9; const age = t - pt;
      if (age < 0) { tl.scale.setScalar(0.0001); tileMats[i].emissiveIntensity = 0; continue; }
      lit++; if (age < 0.3) { bob = Math.max(bob, Math.sin(Math.min(1, age / 0.3) * Math.PI)); } lastPop = Math.max(lastPop, pt);
      const k = easeOutBack(clamp01(age / 0.28)); tl.scale.setScalar(Math.max(0.0001, k));
      tl.position.set(pos[i][0], pos[i][1], pos[i][2] + 2.5 * (1 - clamp01(age / 0.18)));
      tileMats[i].emissiveIntensity = 0.5 * Math.exp(-age * 9) + 0.12 * flare;
    }
    // sparkles per tile
    for (let i = 0; i < NT; i++) for (let s = 0; s < SPK; s++) {
      const idx = i * SPK + s; const age = (t - (i < NL ? popT[i] : 1e9)) / 0.55;
      if (age <= 0 || age >= 1) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); sparks.setMatrixAt(idx, d.matrix); continue; }
      const a = hash3(i, s, 1) * Math.PI * 2, r = (6 + 9 * hash3(i, s, 2)) * easeOutCubic(age);
      const [cx, cy] = cellPos(i); d.position.set(BoardX + cx + 4.5 + Math.cos(a) * r, BoardY + cy + 4.5 + Math.sin(a) * r - 6 * age * age, BoardZ + 8 + 6 * hash3(i, s, 3));
      d.scale.setScalar(0.7 * (1 - age) ** 0.8); d.rotation.set(age * 6, age * 5, 0); d.updateMatrix(); sparks.setMatrixAt(idx, d.matrix); col.set(SC[(i + s) % 4]); sparks.setColorAt(idx, col);
    }
    sparks.instanceMatrix.needsUpdate = true; sparks.instanceColor.needsUpdate = true;
    // final crystal burst from the board
    for (let j = 0; j < NB; j++) {
      const age = ts / 1.0; if (ts < 0 || age >= 1) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); burst.setMatrixAt(j, d.matrix); continue; }
      const a = hash3(j, 1, 9) * Math.PI * 2, sp = 20 + 30 * hash3(j, 2, 9), up = 8 + 22 * hash3(j, 3, 9);
      d.position.set(bCx + (hash3(j, 4, 9) - 0.5) * 36 + Math.cos(a) * sp * easeOutCubic(age) * 0.9, bCy + (hash3(j, 5, 9) - 0.5) * 36 + up * easeOutCubic(age) - 22 * age * age, BoardZ + 10 + Math.sin(a) * 10 * age);
      d.scale.setScalar((0.7 + 0.9 * hash3(j, 6, 9)) * (1 - age) ** 0.7); d.rotation.set(age * 8 + j, age * 6, j); d.updateMatrix(); burst.setMatrixAt(j, d.matrix); col.set(SC[j % 4]); burst.setColorAt(j, col);
    }
    burst.instanceMatrix.needsUpdate = true; burst.instanceColor.needsUpdate = true;
    const f = clamp01((count - from) / span);
    halo.material.opacity = 0.04 + 0.1 * f + 0.25 * flare; haloFront.material.opacity = 0.1 * flare;
    gl.intensity = (8 + 40 * f) * (1 + 0.8 * flare);

    // Walt: points at the wall, nods with every tile, then hops with both fists up when the count lands
    const hop = ts > 0 ? Math.max(0, Math.sin(Math.min(1, ts / 0.36) * Math.PI)) * 3.4 : 0; const cheer = ts > 0 ? smooth(seg(ts, 0, 0.2)) * (1 - 0.3 * seg(ts, 0.7, 0.95)) : 0;
    walt.position.set(BX, hop * 1.5, BZ); walt.rotation.y = (-0.6 + 0.05 * Math.sin(t * 2.0)) * (1 - cheer) - 1.25 * cheer;
    head.rotation.set(0, -0.3 - 0.12 * cheer, 0.03 * Math.sin(t * 3.4) - 0.05 * cheer + 0.07 * bob);
    head.position.y = 25 - 0.9 * bob * (1 - cheer) + 0.5 * cheer;
    armN.rotation.set(0.3 * cheer, 0, (1.3 + 0.08 * bob) * (1 - cheer) + 2.9 * cheer + 0.03 * Math.sin(t * 3));
    armF.rotation.set(-0.3 * cheer, 0, (0.12 + 0.05 * Math.sin(t * 2.2)) * (1 - cheer) + 2.9 * cheer);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((x) => x.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
