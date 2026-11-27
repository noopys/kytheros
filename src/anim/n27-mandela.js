// Nov 27 (Kytheros Day 18) answer animation: "The Long Wait" (Nelson Mandela's years in prison before his release in 1990).
// A cutaway Robben Island cell: a voxel Nelson Mandela (silver cropped hair, beaming smile, prison khaki) scratches one tally stroke on the wall per
// year while the sun and moon race past the barred window, so the shaft of light and the bar shadows sweep the floor. The count is the tally. When the
// count lands on the guess a big golden key floats into the lock and turns, the cell door swings open onto a rainbow, a burst of colour pops and Mandela
// is in his famous bright Madiba shirt with his fist raised high.
// The wall only holds a fixed grid of tallies (scaled when the guess is big), so nothing hints at the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';

export const UNIT = 'YEARS';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 1.5; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.5, outStart: 3.32 };

const C = {
  skin: '#6d4733', skinD: '#523425', skinL: '#835a42', hair: '#eeeef4', hairD: '#b9bacb', teeth: '#ffffff', mouth: '#6c2a2a', eye: '#1c120e',
  brow: '#cfd0dc', khaki: '#a28d55', khakiD: '#85733f', khakiL: '#b6a066', sandal: '#5a4630',
  suit: '#2c3044', shoe: '#14141c',
  mad: ['#f4b21e', '#12a4a0', '#e2512a', '#6b34a6', '#2f9b4b'], madL: '#fff1c8',
  wall: ['#454e72', '#3f4868', '#4b5578', '#394262'], mortar: '#2c3352', floor: '#3a4268', floorD: '#2f3658', floorL: '#485078',
  iron: '#3a3f58', ironL: '#5a6280', ironD: '#262a3e', brass: '#e8b83a', brassD: '#b88a20',
  gold: '#ffd23a', goldD: '#e0a31c', goldL: '#fff3a0', chalk: '#ece5cc',
  mat: '#8a7a52', matD: '#6e6040', blanket: '#a8453a', blanketD: '#7e302a', blanketL: '#c9645a', bucket: '#8d97b8', bucketD: '#6a7394', bucketL: '#b3bcd6',
  grass: '#46a04a', grassD: '#388a3e', hill: '#5cc060', trunk: '#6a4a2c', leaf: '#2f8a3a', leafL: '#58b84a',
};
const RAINBOW = ['#e8402a', '#ff8a1c', '#ffd21e', '#3fbf4a', '#2f8fe0', '#6a3fc0'];

// ---------------------------------------------------------------- models (1 voxel = 1 unit, floor top at y=0)
const WALL_Z0 = -18, WALL_Z1 = -16;     // wall thickness (front face at z=-15.5)
const DOOR = { x0: 10, x1: 26, y0: 0, y1: 48 };
function wallVox() {
  const v = new Vox();
  for (let x = -48; x <= 48; x++) for (let y = 0; y <= 80; y++) {
    const inDoor = x >= DOOR.x0 && x <= DOOR.x1 && y >= DOOR.y0 && y <= DOOR.y1;
    if (inDoor) continue;
    const row = Math.floor(y / 3), off = (row & 1) * 4; const bx = Math.floor((x + off + 100) / 8);
    const mortar = y % 3 === 0 || (x + off + 100) % 8 === 0;
    for (let z = WALL_Z0; z <= WALL_Z1; z++) {
      let c;
      if (mortar) c = C.mortar; else { const h = hash3(bx, row, 5); c = C.wall[Math.floor(h * 4) % 4]; if (hash3(x, y, z) > 0.9) c = C.wall[1]; }
      v.set(x, y, z, c);
    }
  }
  // door frame + lintel (dark concrete)
  for (let x = DOOR.x0 - 1; x <= DOOR.x1 + 1; x++) for (let y = 0; y <= DOOR.y1 + 1; y++) { const edge = x < DOOR.x0 || x > DOOR.x1 || y > DOOR.y1; if (!edge) continue; for (let z = WALL_Z0; z <= WALL_Z1 + 1; z++) v.set(x, y, z, C.mortar); }
  return v;
}
function floorVox() {
  const v = new Vox();
  for (let x = -48; x <= 48; x++) for (let z = -16; z <= 130; z++) { const h = hash3(x, z, 9); const tile = ((Math.floor((x + 100) / 8) + Math.floor((z + 100) / 8)) & 1);
    let c = tile ? C.floor : C.floorD; if (h > 0.9) c = C.floorL; if ((x + 100) % 8 === 0 || (z + 100) % 8 === 0) c = C.mortar; v.set(x, -1, z, c); v.set(x, -2, z, C.floorD); }
  return v;
}
function matVox() { // thin straw mat with a folded red blanket and a rolled pillow
  const v = new Vox();
  for (let x = 0; x < 20; x++) for (let z = 0; z < 9; z++) v.set(x, 0, z, hash3(x, z, 2) > 0.5 ? C.mat : C.matD);
  for (let x = 4; x < 20; x++) for (let z = 1; z < 8; z++) { const s = (Math.floor(x / 2) & 1) ? C.blanket : C.blanketD; v.set(x, 1, z, hash3(x, z, 4) > 0.85 ? C.blanketL : s); }
  v.box(1, 1, 2, 3, 2, 6, '#d9d2b8'); v.box(1, 1, 3, 3, 1, 5, '#cbc4aa');
  return v;
}
function bucketVox() { const v = new Vox(); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = x * x + z * z; if (d > 10) continue; for (let y = 0; y <= 6; y++) v.set(x, y, z, y === 6 ? C.bucketD : (d > 6 ? C.bucketL : C.bucket)); if (d < 7) v.set(x, 6, z, '#3a4060'); } v.box(-3, 3, 0, 3, 3, 0, C.bucketD); return v; }
function slabVox() { const v = new Vox(); v.box(0, 0, 0, 20, 0, 4, C.floorL); return v; }

// --- Mandela. Faces +x. Heads, bodies and arms share one skeleton; the "free" outfit swaps in on release.
function headVox() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 8; y++) for (let z = -3; z <= 3; z++) {
    if ((Math.abs(x) === 3 && Math.abs(z) === 3) || (y === 0 && (Math.abs(x) === 3 || Math.abs(z) === 3)) || (y === 8 && Math.abs(x) === 3 && Math.abs(z) >= 2)) continue;
    v.set(x, y, z, hash3(x, y, z) > 0.88 ? C.skinL : C.skin); }
  // short, cropped silver hair: a close cap on the crown, a thin band round the back and temples; high forehead
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (v.has(x, 8, z)) v.set(x, 8, z, hash3(x, 8, z) > 0.5 ? C.hair : C.hairD); if (v.has(x, 7, z) && x <= 0) v.set(x, 7, z, (x + z) & 1 ? C.hair : C.hairD); }

  for (let y = 5; y <= 7; y++) for (const z of [-3, 3]) for (let x = -3; x <= -1; x++) if (v.has(x, y, z)) v.set(x, y, z, (x + y) & 1 ? C.hair : C.hairD);
  for (let y = 4; y <= 8; y++) for (let z = -3; z <= 3; z++) if (v.has(-3, y, z)) v.set(-3, y, z, (y + z) & 1 ? C.hair : C.hairD);
  v.box(0, -1, -1, 1, 0, 1, C.skinD);                                                                  // neck
  // eyes (white + dark), silver brows, broad nose
  for (const sg of [-1, 1]) { v.set(3, 5, sg * 2, C.teeth); v.set(3, 5, sg * 1, C.eye); v.set(3, 7, sg * 2, C.brow); v.set(3, 7, sg * 1, C.brow); v.set(3, 6, sg * 2, C.skinD); v.set(3, 4, sg * 2, C.skinL); v.set(3, 4, sg * 1, C.skinL); }
  v.set(4, 4, 0, C.skinD); v.set(4, 3, 0, C.skinD); v.set(3, 4, 0, C.skinD); v.set(3, 3, -1, C.skinD); v.set(3, 3, 1, C.skinD);
  // the grin: wide and white, with warm cheeks
  v.box(3, 2, -2, 3, 2, 2, C.teeth); v.set(3, 1, 0, C.mouth); v.set(3, 1, -2, C.skinD); v.set(3, 1, 2, C.skinD); v.set(3, 3, -2, C.skinL); v.set(3, 3, 2, C.skinL);
  v.set(2, 2, -3, C.skinD); v.set(2, 2, 3, C.skinD); v.set(2, 3, -3, C.skinL); v.set(2, 3, 3, C.skinL);
  v.box(-1, 3, -4, 0, 5, -4, C.skinD); v.box(-1, 3, 4, 0, 5, 4, C.skinD);                             // ears
  return v;
}
const madColor = (x, y, z) => { const h = hash3(x, y, z); if (h > 0.9) return C.madL; const k = Math.floor((y * 0.9 + (x + z) * 0.8 + 400) / 3.4) % 5; return C.mad[k]; };
function bodyVox(free) {
  const v = new Vox();
  const shoe = free ? C.shoe : C.sandal;
  v.box(-2, 0, -3, 3, 1, -1, shoe); v.box(-2, 0, 1, 3, 1, 3, shoe);
  if (free) { v.box(-1, 2, -3, 1, 10, -1, C.suit); v.box(-1, 2, 1, 1, 10, 3, C.suit); }
  else { v.box(-1, 2, -3, 1, 6, -1, C.skin); v.box(-1, 2, 1, 1, 6, 3, C.skin); v.box(0, 3, -3, 0, 5, -3, C.skinD); v.box(0, 3, 3, 0, 5, 3, C.skinD);
    v.box(-1, 7, -3, 1, 10, -1, C.khakiD); v.box(-1, 7, 1, 1, 10, 3, C.khakiD); }
  v.box(-1, 9, -3, 1, 10, 3, free ? C.suit : C.khakiD);
  for (let x = -4; x <= 4; x++) for (let y = 11; y <= 24; y++) for (let z = -4; z <= 4; z++) {
    const belly = y <= 16; if (belly && x > 4) continue; if (!belly && x > 3) continue;
    if (y === 11 && (Math.abs(z) === 4 || x === -4 || x === 4)) continue;
    const h = hash3(x, y, z); let c;
    if (free) c = madColor(x, y, z); else c = h > 0.82 ? C.khakiL : h < 0.2 ? C.khakiD : C.khaki;
    v.set(x, y, z, c); }
  if (free) { v.box(3, 21, -1, 3, 24, 1, C.skin); v.box(3, 22, -1, 4, 24, -1, C.madL); v.box(3, 22, 1, 4, 24, 1, C.madL); }      // open collar
  else { v.box(3, 22, -1, 3, 24, 1, C.skin); v.set(4, 20, -3, C.khakiD); v.set(4, 20, 3, C.khakiD); v.box(4, 17, -2, 4, 19, -2, C.khakiD); }
  v.box(-1, 24, -3, 2, 24, 3, free ? C.mad[1] : C.khakiD);
  return v;
}
function armVox(free) {
  const v = new Vox(); const len = free ? 9 : 4;
  for (let y = -len; y <= 0; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, free ? madColor(x + 20, y, z) : (hash3(x, y, z) > 0.8 ? C.khakiL : C.khaki));
  for (let y = -12; y < -len; y++) v.box(-1, y, -1, 1, y, 1, y > -11 ? C.skin : C.skinL);
  v.box(-1, -12, -1, 1, -11, 1, C.skin); v.set(1, -12, 1, C.skinL);
  if (free) v.box(-1, -10, -1, 1, -10, 1, C.madL);
  return v;
}

function doorVox() { // leaf: hinge at x=0 extending to -x (width 17), height 43
  const v = new Vox(); const W = 16;
  v.box(-W, 0, 0, 0, 1, 1, C.iron); v.box(-W, 46, 0, 0, 47, 1, C.iron); v.box(-W, 0, 0, -W + 1, 47, 1, C.iron); v.box(-1, 0, 0, 0, 47, 1, C.iron);
  v.box(-W, 23, 0, 0, 24, 1, C.iron); v.box(-W, 6, 0, 0, 6, 0, C.ironD); v.box(-W, 38, 0, 0, 38, 0, C.ironD);
  for (let x = -W + 4; x < -1; x += 3) v.box(x, 2, 0, x, 46, 0, C.ironL);
  for (let y = 4; y < 47; y += 11) { v.box(-2, y, 1, 0, y + 1, 2, C.ironD); v.set(-1, y, 2, C.ironL); }   // hinges
  return v;
}
function lockVox() { const v = new Vox(); v.box(0, 0, 0, 5, 8, 2, C.ironD); v.box(1, 1, 3, 4, 7, 3, C.ironL); v.box(2, 3, 4, 3, 5, 4, C.brassD); v.set(2, 4, 4, '#07080f'); v.set(3, 4, 4, '#07080f'); v.set(2, 3, 4, '#07080f'); return v; }
function keyVox() { // big golden key; ring faces +z (camera), shaft points -z into the lock
  const v = new Vox();
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d <= 6.2 && d >= 3.2) for (let z = 0; z <= 1; z++) v.set(x, y, z, d > 5.2 ? C.goldD : d < 4.0 ? C.goldL : C.gold); }
  v.box(-1, -6, 0, 1, -8, 1, C.goldD); v.set(0, 5, 1, C.goldL);
  v.box(-1, -1, -1, 1, 1, -12, C.gold); v.box(0, 1, -1, 0, 1, -12, C.goldL);
  v.box(-1, -1, -12, 3, -1, -13, C.goldD); v.box(-1, -1, -9, 2, -1, -9, C.goldD); v.box(-1, 1, -12, 2, 1, -13, C.gold);
  return v;
}
const glowTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.0; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };
const shaftTex = (bars) => { const w = 64, h = 32, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const along = y / (h - 1); let a = (1 - along) ** 1.2; const stripe = (Math.floor(x / (w / (bars * 2 - 1)))) & 1 ? 0.0 : 1.0; a *= 0.25 + 0.75 * stripe; const edge = Math.min(x, w - 1 - x) / 5; a *= Math.min(1, edge + 0.3); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * clamp01(a)); } const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };

// outdoors seen through the window and the open door: rolling green hills, trees and a rainbow
function rainbowVox() { // concentric rings, centre below the horizon so the arch rises behind the doorway
  const v = new Vox(); const cx = 18, cy = -6;
  for (let x = -20; x <= 70; x++) for (let y = 8; y <= 80; y++) { const d = Math.hypot(x - cx, y - cy); const band = Math.floor((d - 34) / 2.2); if (band >= 0 && band < 6) v.set(x, y, 0, RAINBOW[band], true); }
  return v;
}
function outdoorVox() {
  const v = new Vox();
  for (let x = -70; x <= 70; x++) { const h = 6 + Math.round(5 * Math.sin(x * 0.07 + 1) + 3 * Math.sin(x * 0.19)); for (let y = -4; y <= h; y++) v.set(x, y, 0, y === h ? (hash3(x, y, 1) > 0.5 ? C.hill : C.grass) : C.grassD); }
  for (let x = -70; x <= 70; x++) { const h = 1 + Math.round(3 * Math.sin(x * 0.11 + 4)); for (let y = -4; y <= h; y++) v.set(x, y, 8, y === h ? C.grass : C.grassD); }
  const tree = (tx, th) => { v.box(tx, 4, 2, tx, 4 + th, 2, C.trunk); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = 0; c <= 4; c++) if (a * a + b * b + (c - 2) ** 2 * 1.6 <= 9) v.set(tx + a, 4 + th + c, 2 + Math.round(b * 0.3), hash3(a, b, c) > 0.5 ? C.leaf : C.leafL); };
  tree(2, 8); tree(36, 7); tree(-18, 9); tree(50, 8);
  return v;
}

export function createScene({ canvas, W, H, from = 0, to = 27, lite = false }) {
  to = Math.round(to); from = Math.min(Math.round(from), to);
  const span = Math.max(1, to - from);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const gTex = glowTex(); disposables.push(gTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, opts = {}, mats = { solid: solidMat, glow: glowMat }) => toObject(vox, { jitter: 0.045, ...opts }, mats);

  // ---------- outside world (behind the wall): sky gradient, stars, sun, moon, hills, rainbow ----------
  const VW = 64; const VH = VW / aspect;
  const bg = new THREE.Group(); scene.add(bg);
  const skyGrad = (() => { const hgt = 128, d = new Uint8Array(hgt * 4); for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); const g = Math.round(255 * (0.55 + 0.45 * (1 - u))); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyGrad);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyGrad, toneMapped: false, depthWrite: false, color: '#5fb8f2' });
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), skyMat); skyMesh.position.set(0, 40, -170); bg.add(skyMesh); disposables.push(skyMesh.geometry, skyMat);
  const starV = new Vox(); for (let i = 0; i < 90; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 220), y = Math.round(10 + hash3(i, 2, 2) * 110); starV.set(x, y, 0, i % 5 === 0 ? '#ffe9a8' : '#e6ebff', true); }
  const starMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0 }); disposables.push(starMat);
  const stars = toObject(starV, { jitter: 0, castShadow: false }, { glow: starMat, solid: starMat }); stars.position.set(0, 0, -150); stars.scale.setScalar(0.8); bg.add(stars);
  const orb = (r, col, hole) => { const v = new Vox(); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d = x * x + y * y; if (d <= r * r + 1 && !(hole && (x + 2) ** 2 + (y - 1) ** 2 <= (r - 1) ** 2)) v.set(x, y, 0, col, true); } return toObject(v, { jitter: 0, castShadow: false }); };
  const sun = orb(5, '#fff0a0'); bg.add(sun); const moon = orb(4, '#f4f2d0', true); bg.add(moon);
  const out = obj(outdoorVox(), { jitter: 0.02, castShadow: false }, { solid: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) });
  out.position.set(0, -14, -62); scene.add(out); const outMats = []; out.traverse((o) => { if (o.isMesh) outMats.push(o.material); });
  const rbMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(rbMat);
  const rainbow = toObject(rainbowVox(), { jitter: 0.02, castShadow: false }, { solid: rbMat, glow: rbMat }); rainbow.position.set(0, -14, -68); scene.add(rainbow);
  outMats.forEach((m) => disposables.push(m));

  // ---------- the cell ----------
  const world = new THREE.Group(); scene.add(world);
  const wall = obj(wallVox(), { jitter: 0.035 }); world.add(wall);
  { const g = obj(floorVox(), { jitter: 0.03, castShadow: false }); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(g); }
  { const m = obj(matVox(), { jitter: 0.04 }); m.position.set(-31, 0, -14); world.add(m); }
  { const b = obj(bucketVox(), { jitter: 0.04 }); b.position.set(7, 0, -12); world.add(b); }
  { const s = obj(slabVox(), { jitter: 0.02 }); s.position.set(DOOR.x0 - 1, -0.0, -16); s.scale.set(0.95, 1, 0.55); world.add(s); }
  // door: leaf pivots on the right-hand hinge, lock on the free edge
  const HINGE_X = DOOR.x1 + 0.5, DOOR_Z = -15.2;
  const doorPivot = new THREE.Group(); doorPivot.position.set(HINGE_X, 0, DOOR_Z); world.add(doorPivot);
  const leaf = obj(doorVox(), { jitter: 0.02 }); doorPivot.add(leaf);
  const lock = obj(lockVox(), { jitter: 0.02 }); lock.position.set(-16, 19, 1); doorPivot.add(lock);
  const LOCK_LOCAL = new THREE.Vector3(-16 + 2.5, 19 + 4, 1 + 4.2);

  // ---------- tally marks: a fixed grid of groups of five, never filled up ----------
  const COLS = 3, ROWS = 3, MAXM = COLS * ROWS * 5; const TX0 = -26.5, TPITCH = 5.7, TY0 = 34, TROW = 9.0, SH = 6.4, SZ = -15.35;
  const markGeo = new THREE.BoxGeometry(1, 1, 0.8); disposables.push(markGeo);
  const markMat = new THREE.MeshStandardMaterial({ color: C.chalk, roughness: 0.9, emissive: '#6a6450', emissiveIntensity: 0.35 }); disposables.push(markMat);
  const marks = new THREE.InstancedMesh(markGeo, markMat, MAXM); marks.frustumCulled = false; world.add(marks);
  const markPos = (i) => { const g = Math.floor(i / 5), k = i % 5, col = g % COLS, row = Math.floor(g / COLS); const gx = TX0 + col * TPITCH, gy = TY0 - row * TROW; return { gx, gy, k };};
  const dm = new THREE.Object3D();

  // ---------- Mandela ----------
  const brad = new THREE.Group(); brad.scale.setScalar(1.3); brad.position.set(0, 0, -7); world.add(brad);
  const head = obj(headVox()); head.position.set(0, 25, 0); brad.add(head);
  const mkOutfit = (free) => { const g = new THREE.Group(); const b = obj(bodyVox(free)); g.add(b); const an = obj(armVox(free)); an.position.set(0, 23, 5); g.add(an); const af = obj(armVox(free)); af.position.set(0, 23, -5); g.add(af); brad.add(g); return { g, an, af }; };
  const prison = mkOutfit(false), freeO = mkOutfit(true);
  const SHOULDER_N = new THREE.Vector3(0, 23, 5);
  const dnV = new THREE.Vector3(0, -1, 0); const qT = new THREE.Quaternion(); const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

  // ---------- key ----------
  const key = obj(keyVox(), { jitter: 0.02 }, { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6, emissive: '#6a4a10', emissiveIntensity: 0.5 }), glow: glowMat }); key.scale.setScalar(0.9);
  const keyPivot = new THREE.Group(); keyPivot.add(key); world.add(keyPivot);
  const mkGlow = (col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); return m; };
  const keyGlow = mkGlow('#ffd860'); world.add(keyGlow);

  // ---------- particles ----------
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const mkInst = (n, mat) => { const m = new THREE.InstancedMesh(box, mat, n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); world.add(m); return m; };
  const dustMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(dustMat); const ND = 18; const dust = mkInst(ND, dustMat);
  const confMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(confMat); const NC = lite ? 40 : 70; const conf = mkInst(NC, confMat);
  const sparkMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(sparkMat); const NS = 14; const sparks = mkInst(NS, sparkMat);

  // ---------- light shaft from the window ----------
  const shaftT = shaftTex(6); disposables.push(shaftT);
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftT, color: '#fff2c0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }); disposables.push(shaftMat);
  const shaftGeo = new THREE.BufferGeometry(); shaftGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); shaftGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); shaftGeo.setIndex([0, 1, 2, 0, 2, 3]); disposables.push(shaftGeo);
  const shaft = new THREE.Mesh(shaftGeo, shaftMat); shaft.frustumCulled = false; shaft.renderOrder = 4; world.add(shaft);
  const doorGlow = mkGlow('#fff6d0'); doorGlow.rotation.x = -Math.PI / 2; doorGlow.position.set((DOOR.x0 + DOOR.x1) / 2 - 4, 0.2, 6); world.add(doorGlow);
  const doorHalo = mkGlow('#ffffff'); doorHalo.position.set((DOOR.x0 + DOOR.x1) / 2, 24, DOOR_Z + 1.5); world.add(doorHalo);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight('#9aaaff', '#2a2a4a', 0.7); scene.add(hemi);
  const sunL = new THREE.DirectionalLight('#ffe2a8', 2.0); sunL.castShadow = true; sunL.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sunL.shadow.camera, { left: -70, right: 70, top: 80, bottom: -40, near: 1, far: 400 }); sunL.shadow.bias = -0.0005; sunL.shadow.normalBias = 0.05; sunL.shadow.radius = 2; scene.add(sunL); sunL.target.position.set(0, 0, 10); scene.add(sunL.target);
  const fill = new THREE.DirectionalLight('#fff4ea', 0.9); fill.position.set(-10, 50, 90); scene.add(fill);
  const bulb = new THREE.PointLight('#ffc67a', 380, 110, 1.4); bulb.position.set(2, 40, 14); scene.add(bulb);
  const exitL = new THREE.PointLight('#fff2c8', 0, 80, 1.4); exitL.position.set(22, 20, -5); scene.add(exitL);

  // ---------- camera ----------
  const hh = VH / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.05, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 28, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.2 * k, 28, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.04 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.5; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- per-frame ----------
  const col = new THREE.Color(); const c1 = TL.c1; const dm2 = new THREE.Object3D();
  const SKY_DAY = new THREE.Color('#62baf4'), SKY_DUSK = new THREE.Color('#f0905a'), SKY_NIGHT = new THREE.Color('#0a0f3a');
  const CONF = ['#f4b21e', '#12a4a0', '#e2512a', '#6b34a6', '#2f9b4b', '#fff1c8', '#e8402a', '#2f8fe0'];
  const TOTAL_CYCLES = 1.75;
  function update(t) {
    place(t);
    const p = easeOutCubic(seg(t, TL.c0, c1)); const done = t >= c1;
    const raw = done ? to : from + span * p;
    const count = done ? to : from + Math.floor(span * p + 1e-9);          // never overshoots; lands exactly on the guess
    const f = done ? 1 : p; const ts = t - c1;
    const scaleM = to <= MAXM ? 1 : MAXM / to; const rawM = Math.min(MAXM, raw * scaleM);
    // ---- time of day outside: night -> day -> night -> day (ends at a bright noon). u in cycles, 0..0.5 day, 0.5..1 night
    const g = done ? 1 : seg(t, TL.c0, c1); const u = 0.6 + (TOTAL_CYCLES - 0.1) * g; const ph = u % 1; const isDay = ph < 0.5; const a = Math.PI * (isDay ? ph / 0.5 : (ph - 0.5) / 0.5);
    const finalK = done ? 1 : seg(g, 0.8, 1);
    const sunH = isDay ? Math.sin(a) : -0.4; const dayW = done ? 1 : lerp(smooth(clamp01((sunH + 0.1) / 0.5)), 1, finalK);
    const ex = -Math.cos(a) * 52, ey = 14 + Math.sin(a) * 40;
    sun.position.set(isDay ? ex : -300, isDay ? ey : -50, -140); moon.position.set(isDay ? -300 : ex, isDay ? -50 : ey, -140);
    if (done) { sun.position.set(18, 57, -140); }
    skyMat.color.copy(SKY_NIGHT).lerp(SKY_DUSK, smooth(clamp01(dayW * 2.4))).lerp(SKY_DAY, smooth(clamp01((dayW - 0.35) / 0.65)));
    starMat.opacity = (1 - dayW) ** 1.5; const ob = lerp(0.18, 1, dayW); outMats.forEach((m) => m.color.setRGB(ob * lerp(0.7, 1, dayW), ob * lerp(0.8, 1, dayW), ob));
    // sun/moon light through the window
    const L = new THREE.Vector3(-Math.cos(a) * 0.9, 0.55 + 0.6 * Math.sin(a), 1).normalize(); // direction light travels FROM (toward the scene = -L...)
    sunL.position.set(L.x * 120 - 20, L.y * 120 + 10, -L.z * 100 - 20);
    sunL.color.set('#aebcff').lerp(col.set('#ffe0a4'), dayW); sunL.intensity = lerp(0.9, 2.6, dayW) * (done ? 1.15 : 1);
    hemi.intensity = lerp(0.42, 0.9, dayW); fill.intensity = lerp(0.55, 1.1, dayW);
    const flick = 0.95 + 0.05 * Math.sin(t * 29) * Math.sin(t * 13.1); bulb.intensity = lerp(520, 300, dayW) * flick;
    // shaft: parallelogram from the window opening along the light direction to the floor
    { const wy = 42, wz = WALL_Z1 + 0.5; const d = tmp.set(-(sunL.position.x - sunL.target.position.x), -(sunL.position.y - sunL.target.position.y), -(sunL.position.z - sunL.target.position.z)).normalize();
      const len = Math.min(110, wy / Math.max(0.2, -d.y)); const pa = shaftGeo.attributes.position;
      const A = [DOOR.x0 + 0.5, wy, wz], B = [DOOR.x1 + 0.5, wy, wz];
      pa.setXYZ(0, A[0], A[1] + 3, A[2]); pa.setXYZ(1, B[0], B[1] + 3, B[2]); pa.setXYZ(2, B[0] + d.x * len, 0.4, B[2] + d.z * len); pa.setXYZ(3, A[0] + d.x * len, 0.4, A[2] + d.z * len); pa.needsUpdate = true;
      shaftMat.opacity = 0.2 * (0.35 + 0.65 * dayW) * (1 - 0.5 * seg(ts, 0.1, 0.5)); shaftMat.color.set('#aab8ff').lerp(col.set('#fff0b8'), dayW); }

    // ---- tally marks: one chalk stroke per year, the newest being scratched
    const nFull = Math.floor(rawM + 1e-9), fr = done ? 0 : rawM - nFull; let nAct = 0; let handTarget = null;
    for (let i = 0; i < MAXM; i++) {
      if (i > nFull || (i === nFull && (done || fr <= 0.001))) { dm.position.set(0, -200, 0); dm.scale.setScalar(0.001); dm.updateMatrix(); marks.setMatrixAt(i, dm.matrix); continue; }
      const q = markPos(i); const grow = i === nFull ? fr : 1; dm.rotation.set(0, 0, 0);
      if (q.k < 4) { const h = SH * grow; dm.position.set(q.gx + q.k * 1.35, q.gy + SH / 2 + (SH - h) * 0.5 - SH * 0.5 + 0.0 + (SH - h) * -0.0, SZ); dm.position.y = q.gy + SH - h / 2; dm.scale.set(0.8, Math.max(0.01, h), 1); }
      else { const L2 = 7.4 * grow; dm.position.set(q.gx + 2.0 * 1.35 - 3.7 * (1 - grow) * 0 + 0.0, q.gy + SH / 2, SZ + 0.1); dm.rotation.z = -1.2; dm.scale.set(0.8, Math.max(0.01, L2), 1); dm.position.x = q.gx + 2.7 - 0.0; }
      dm.updateMatrix(); marks.setMatrixAt(i, dm.matrix);
      if (i === nFull && !done) { const topY = q.gy + SH, tipY = topY - SH * grow; handTarget = q.k < 4 ? [q.gx + q.k * 1.35, tipY] : [q.gx + 2.7 + 3.0 * (grow - 0.5), q.gy + SH / 2 - 3 * (grow - 0.5)]; }
    }
    marks.instanceMatrix.needsUpdate = true;
    if (!handTarget) { const last = markPos(Math.max(0, Math.min(MAXM - 1, nFull - 1))); handTarget = [last.gx + 4, last.gy + 2]; }

    // ---- Mandela: strafes along the tally, scratching, then turns to camera in the free shirt
    const rel = smooth(seg(ts, 0.18, 0.6)); const free = ts >= 0.18;
    const bxT = Math.min(-1, Math.max(-14, handTarget[0] + 13));
    const hop = ts > 0.2 ? Math.max(0, Math.sin(Math.min(1, (ts - 0.2) / 0.4) * Math.PI)) * 3.5 : 0;
    const bx = free ? lerp(bxT, -4, rel) : bxT;
    brad.position.set(bx, hop, -7 + 5 * rel);
    brad.rotation.y = -Math.PI / 2 - 0.25 + (free ? (0.25 + 0.12) * rel : 0) + 0.04 * Math.sin(t * 3);
    prison.g.visible = !free; freeO.g.visible = free;
    head.rotation.set(0, free ? -0.3 * (1 - rel) + 0.1 * rel : -0.2 + 0.05 * Math.sin(t * 9), free ? -0.1 * rel + 0.03 * Math.sin(t * 8) : 0.04);
    head.position.y = 25 + 0.3 * Math.abs(Math.sin(t * 7)) * (free ? 1 : 0.5);
    brad.updateMatrixWorld(true);
    const act = free ? freeO : prison;
    // near-side arm reaches the wall (points at the stroke being scratched), the far arm rests / pumps the fist
    { const tw = tmp2.set(handTarget[0], handTarget[1] + 0.6, -15.0); const tl = brad.worldToLocal(tw.clone()); const dv = tl.sub(SHOULDER_N).normalize(); qT.setFromUnitVectors(dnV, dv);
      const q2 = new THREE.Quaternion(); const raise = ts > 0 ? smooth(seg(ts, 0.18, 0.5)) : 0;
      // after release: arm up (fist pump), a little more up with the hop
      const upQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, 0.12 + 0.05 * Math.sin(t * 6)));
      // near arm rotated about local x to point up and out when raised; blend with the reach pose
      q2.copy(qT).slerp(upQ, raise); prison.an.quaternion.copy(qT); freeO.an.quaternion.copy(q2); }
    // far arm: relaxed at his side, tiny sway; fist raised after release
    { const raise = ts > 0 ? smooth(seg(ts, 0.18, 0.5)) : 0; const e = new THREE.Euler(0.12 * Math.sin(t * 2.3) * 0, 0, 0.18 + 0.1 * Math.sin(t * 2.7));
      prison.af.rotation.copy(e); freeO.af.rotation.set(0.12 + 2.7 * raise + 0.08 * Math.sin(t * 9) * raise, 0, 0.1 * (1 - raise)); }

    // dust from the scratching
    for (let i = 0; i < ND; i++) { const tick = Math.floor(rawM * 1) ; const ph2 = (hash3(i, 3, 3)); const age = ((fr * 2 + ph2) % 1); const vis = !done && fr > 0.02 && i < 6 + ((tick % 3) * 2) ? 1 : 0;
      const q = handTarget; dm2.position.set(q[0] + (hash3(i, tick, 5) - 0.5) * 3, q[1] - age * 4 - 0.5, SZ + 0.8 + age * 1.2); dm2.scale.setScalar(vis * 0.55 * (1 - age)); dm2.rotation.set(0, 0, 0); dm2.updateMatrix(); dust.setMatrixAt(i, dm2.matrix); dust.setColorAt(i, col.set(C.chalk)); }
    dust.instanceMatrix.needsUpdate = true; if (dust.instanceColor) dust.instanceColor.needsUpdate = true;

    // ---- key: hovers beside the lock from about 1.5 s, slides in and turns when the count lands
    const lockW = LOCK_LOCAL.clone(); doorPivot.updateMatrixWorld(true); lockW.applyMatrix4(doorPivot.matrixWorld);
    const arrive = easeOutCubic(seg(t, 1.3, 2.0)); const ins = smooth(seg(t, c1 - 0.42, c1 - 0.1)); const turn = smooth(seg(ts, 0.0, 0.16));
    const kx = lerp(lockW.x + 14, lockW.x, arrive * 0 + 1) * 0 + lerp(lerp(lockW.x + 15, lockW.x + 3.5, arrive), lockW.x, ins);
    const ky = lerp(lerp(lockW.y + 26, lockW.y + 7.5, arrive), lockW.y, ins) + 1.0 * Math.sin(t * 5) * (1 - ins);
    const kz = lerp(lerp(lockW.z + 12, lockW.z + 15, arrive), lockW.z + 13 * 1.15 + 0.8, ins);
    keyPivot.position.set(kx, ky, kz); keyPivot.rotation.set(0, -0.85 * (1 - ins) + 0.2 * (1 - ins) * Math.sin(t * 3.2 + 1), -turn * Math.PI / 2 + 0.12 * Math.sin(t * 4) * (1 - ins));
    const keyOn = t > 1.25 && ts < 0.32; keyPivot.visible = keyOn; keyPivot.scale.setScalar(0.001 + smooth(seg(t, 1.25, 1.55)) * (1 - smooth(seg(ts, 0.17, 0.3))));
    keyGlow.position.set(kx, ky, kz + 3); keyGlow.material.opacity = keyOn ? (0.22 + 0.08 * Math.sin(t * 9) + 0.5 * Math.exp(-Math.max(0, ts) * 8) * (ts >= 0 ? 1 : 0)) * keyPivot.scale.x : 0; keyGlow.scale.setScalar(22 + 16 * Math.exp(-Math.max(0, ts) * 8));
    // sparkles around the key (twinkle) and a click burst
    for (let i = 0; i < NS; i++) { const ph3 = hash3(i, 7, 7); const burst = ts > 0 ? seg(ts, 0.0, 0.5) : 0; const tw = ((t * 2.2 + ph3 * 4) % 1); const ang = ph3 * 6.283 * 3 + t * 1.5; const rad = (burst > 0 ? 3 + 12 * burst : 5 + 3 * Math.sin(ph3 * 20 + t * 4)); const on = keyOn && t > 1.5 ? 1 : 0;
      dm2.position.set(kx + Math.cos(ang) * rad, ky + Math.sin(ang) * rad, kz + 2); const sc = on * (burst > 0 ? (1 - burst) * 1.4 : Math.max(0, Math.sin(tw * Math.PI)) * 0.9); dm2.scale.setScalar(Math.max(0.001, sc)); dm2.rotation.set(0, 0, ang); dm2.updateMatrix(); sparks.setMatrixAt(i, dm2.matrix); sparks.setColorAt(i, col.set(i % 2 ? '#fff3a0' : '#ffd23a')); }
    sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;

    { const rk = smooth(seg(ts, 0.12, 0.7)); rainbow.visible = rk > 0.001; rainbow.scale.set(1, Math.max(0.001, rk), 1); rainbow.position.y = -14 + (1 - rk) * -10; }
    // ---- door: unlocks, swings open into the cell
    const openK = ts > 0.2 ? easeOutBack(seg(ts, 0.2, 0.75)) : 0; doorPivot.rotation.y = openK * 1.7;
    const openL = smooth(seg(ts, 0.2, 0.65));
    exitL.intensity = 900 * openL; doorGlow.material.opacity = 0.85 * openL; doorGlow.scale.set(30 + 16 * openL, 60 + 20 * openL, 1); doorHalo.material.opacity = 0.45 * openL; doorHalo.scale.setScalar(52);

    // ---- release confetti from his chest in Madiba colours
    for (let i = 0; i < NC; i++) { const h1 = hash3(i, 11, 1), h2 = hash3(i, 12, 2), h3 = hash3(i, 13, 3); const age = ts > 0.18 ? (ts - 0.18) / 0.9 : -1; const ok = age >= 0 && age < 1;
      const v0 = 14 + 26 * h1, ang = h2 * 6.283, up = 10 + 22 * h3; const tt = ts - 0.18;
      dm2.position.set(bx + Math.cos(ang) * v0 * tt * 0.6, 28 + up * tt - 40 * tt * tt, -2 + Math.sin(ang) * v0 * tt * 0.5 + 6); dm2.rotation.set(tt * 6 * h1, tt * 5 * h2, tt * 4);
      dm2.scale.setScalar(ok ? 0.95 * (1 - smooth(seg(age, 0.55, 1))) : 0.001); dm2.updateMatrix(); conf.setMatrixAt(i, dm2.matrix); conf.setColorAt(i, col.set(CONF[i % CONF.length])); }
    conf.instanceMatrix.needsUpdate = true; if (conf.instanceColor) conf.instanceColor.needsUpdate = true;

    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((x) => x.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export default createScene;
