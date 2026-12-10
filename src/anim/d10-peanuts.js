// Dec 10 (Kytheros Day 31) Q4 answer animation: "Peanuts strips" (Charles Schulz drew every Peanuts strip himself for five
// decades. To the nearest thousand, how many strips did he draw?)
// Charles Schulz (affectionate caricature: bald crown with a neat fringe of white hair at the sides and back, broad nose,
// kind eyes, light-blue shirt, pocket pens) sits at his big slanted drawing table in his studio, inking a four-panel Peanuts
// daily strip (Charlie Brown in the yellow zig-zag shirt, Snoopy on his red doghouse). As the count climbs, finished strips
// lift off the board and glide up onto a growing stack of newspaper strips on the table's right end (stack height follows the
// count, capped at 10 meshes; the gold number runs to the real guess). At the guess he lifts his pen, Snoopy does his happy
// dance on the board, and ink-drop sparkles pop. Nothing depends on the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const max0 = (k) => Math.max(0, k);
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'THOUSAND STRIPS';
export const UNIT1 = 'THOUSAND STRIPS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Qa']]; let i = n >= 1e15 ? 3 : n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0;
  const r1 = (x) => x >= 100 ? Math.round(x) : Math.round(x * 10) / 10; let r = r1(n / U[i][0]);
  if (r >= 1000 && i < 3) { i++; r = r1(n / U[i][0]); } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, PI = Math.PI;

// ---------------- palette ----------------
const INK = '#1b1a1f', PAPER = '#f8f4e8', PAPER_D = '#e6dfcc', PAPER_S = '#d2c9b2';
const SKIN = '#f3c6a2', SKIN_D = '#dca57f', SKIN_L = '#f9d8bb', CHEEK = '#ee9d8c', HAIR = '#f1f0ec', HAIR_D = '#cfcfcb', HAIR_M = '#e2e1dc';
const SHIRT = '#a9cbe8', SHIRT_D = '#86aed2', SHIRT_L = '#c4dcf0', POCKET = '#8fb4d8';
const PLAID = '#8fb3d6', PLAID_D = '#7499c0';
const WOOD = '#b07a45', WOOD_D = '#8a5a30', WOOD_L = '#c8925a', WOOD_DD = '#6b4424';
const CB_Y = '#f6cf2e', CB_SKIN = '#fbe3c4', SNOOPY = '#fbfaf6', RED = '#d8342c', RED_D = '#a8261f', ROOF = '#7a2a22';

// ---------------- comic-strip pixel art ----------------
// Fine voxels (0.5 world units). Legend per char.
const PAL = { k: INK, w: PAPER, y: CB_Y, s: CB_SKIN, n: SNOOPY, r: RED, d: RED_D, g: '#7fb35a', b: '#8fb6dc', o: '#e8923a', p: '#f2a6b8', e: '#e9e2cf' };
function paint(v, rows, x0, y0, z, pal = PAL) {   // rows: top row first; y0 = bottom row's y
  const H = rows.length; rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (c) v.set(x0 + i, y0 + H - 1 - j, z, c); } }); }

// Charlie Brown (front): round head, the single curl, dot eyes, tiny smile, yellow shirt with the bold black zig-zag, black shorts
const CB = [
  '........kk........',
  '.......k..k.......',
  '......kkkkkkk.....',
  '....kkssssssskk...',
  '...ksssssssssssk..',
  '..ksssssssssssssk.',
  '..ksssssssssssssk.',
  '.kssssssssssssssk.',
  '.kssssksssssksssk.',
  '.kssssssssssssssk.',
  '.kssssssssssssssk.',
  '..kssssssssssssk..',
  '..kssskssssskssk..',
  '...ksssskkssssk...',
  '....kksssssskk....',
  '......kkkkkk......',
  '...kkyyyyyyyykk...',
  '..kyyyyyyyyyyyyk..',
  '..kykkyykkyykkyk..',
  '..kyykkyykkyykkyk.',
  '..kyyykkyykkyyyk..',
  '..kyyyyyyyyyyyyk..',
  '..kyyyyyyyyyyyyk..',
  '...kkkkkkkkkkkk...',
  '....kssskksssk....',
  '....kkkkkkkkkk....',
];
// Snoopy lying on top of his red doghouse, side view facing right: big round head, long tapering muzzle with the black nose at the tip,
// the long black ear hanging down behind his head over the left end of the doghouse
const SNOOPY_DH = [
  '....................................',
  '....................................',
  '....................................',
  '..........kkkkkk....................',
  '..kkk...kknnnnnnkk..................',
  '.kkkkk.knnnnnnnnnnk.................',
  '.kkkkkkknnnknnnnnnnkk...............',
  '..kkkkk.knnnnnnnnnnnnkk.............',
  '..kkkkk.knnnnnnnnnnnnnnkk...........',
  '...kkkk..knnnnnnnnnnnnnnnkkkkk......',
  '...kkkk..kknnnnnnnnnnnnnnnnnnnkkkk..',
  '...kkkk.....kkkkkkkkkkkkkkkkkkknnnk.',
  '...kkk..............................',
  '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
  '..krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk..',
  '..krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk..',
  '..krrrrrrrrrrrrrrrrrrrkkkkrrrrrrrrk.',
  '..krrrrrrrrrrrrrrrrrrrkddkrrrrrrrrk.',
  '..krrrrrrrrrrrrrrrrrrrkddkrrrrrrrrk.',
  '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
];
// Snoopy sitting up on his haunches, muzzle lifted, black nose, long black ear hanging down his back, front paws
const SNOOPY_SIT = [
  '.....kkkkk..........',
  '...kknnnnnkk........',
  '..knnnnnnnnnk.......',
  '.kknnnknnnnnnk......',
  'kknnnnnnnnnnnnk.....',
  'kknnnnnnnnnnnnnkk...',
  '.kknnnnnnnnnnnnnkk..',
  '..kkknnnnnnnnnnnnkk.',
  '.kkk.kknnnnnnnnnkkkk',
  '.kkk...kknnnnnnnk.kk',
  '.kkk....knnnnnnnk...',
  '.kkk...knnnnnnnnnk..',
  '..kk..knnnnnnnnnnnk.',
  '......knnnnknnnnnnk.',
  '......knnnnk.knnnnk.',
  '.......kkkk...kkkk..',
];
// speech balloon, blank, with tail
const BALLOON = [
  '..kkkkkkkkkk..',
  '.kwwwwwwwwwwk.',
  'kwwwwwwwwwwwwk',
  'kwwwwwwwwwwwwk',
  'kwwwwwwwwwwwwk',
  '.kwwwwwwwwwwk.',
  '..kkkkkkkkkk..',
  '.....kk.......',
  '....kk........',
];

// A four-panel daily strip: SW x SH fine voxels, black border and panel dividers, art inside.
const SW = 150, SH = 34;   // strip size in fine voxels (62 x 16 world units)
const PW = (SW - 2 - 3) / 4;   // panel inner width (3 divider columns)
const panelX = (p) => 1 + p * (PW + 1);   // left inner column of panel p
function stripBase() { const v = new Vox();
  for (let x = 0; x < SW; x++) for (let y = 0; y < SH; y++) v.set(x, y, 0, (x === 0 || y === 0 || x === SW - 1 || y === SH - 1) ? INK : PAPER);
  for (let p = 1; p < 4; p++) { const x = panelX(p) - 1; for (let y = 1; y < SH - 1; y++) v.set(x, y, 0, INK); }
  return v; }
const LAYOUTS = [
  ['cb', 'doghouse', 'balloon+cb', 'doghouse'],
  ['doghouse', 'cb', 'doghouse', 'balloon+cb'],
  ['cb', 'balloon+doghouse', 'cb', 'doghouse'],
];
function drawPanel(v, kind, p, z = 0, cxOff = 0) {
  const cx = Math.round(panelX(p) + PW / 2) + cxOff, pal = { ...PAL, z };
  const put = (rows, dx, y0) => paint(v, rows, cx + dx - Math.floor(rows[0].length / 2), y0, z);
  if (kind === 'cb') put(CB, 0, 3);
  else if (kind === 'sit') put(SNOOPY_SIT, 0, 8);
  else if (kind === 'doghouse') put(SNOOPY_DH, 0, 6);
  else if (kind === 'balloon+cb') { put(CB, 4, 2); put(BALLOON, -8, 20); }
  else if (kind === 'balloon+sit') { put(SNOOPY_SIT, 5, 4); put(BALLOON, -8, 21); }
  else if (kind === 'balloon+doghouse') { put(SNOOPY_DH, 3, 3); put(BALLOON, -9, 23); }
}
function stripVox({ variant = 0 } = {}) { const v = stripBase(); LAYOUTS[variant % 3].forEach((k, p) => drawPanel(v, k, p)); return v; }

// ---------------- Schulz ----------------
// Voxels (1 world unit). Seated, facing +z; origin at the seat. Affectionate caricature of the older Schulz: smooth bald crown,
// neat white hair swept around the sides and back, broad nose, heavy-lidded kind eyes with white brows, gentle smile,
// light-blue button-down shirt with pens in the breast pocket.
function schulzBody() {
  const v = new Vox();
  // torso: light-blue shirt, squared shoulders
  for (let y = 2; y <= 25; y++) for (let x = -8; x <= 8; x++) for (let z = -4; z <= 4; z++) {
    if (y >= 25 && Math.abs(x) > 6) continue; if (y >= 24 && Math.abs(x) > 7) continue;
    if ((Math.abs(x) === 8 || Math.abs(z) === 4) && y <= 3) continue;
    const h = hash3(x, y, z); let c = z >= 3 && Math.abs(x) <= 5 ? (h > 0.85 ? SHIRT_L : SHIRT) : h > 0.9 ? SHIRT_D : SHIRT;
    // soft blue plaid: thin darker stripes every 4 voxels each way (his everyday plaid shirts), kept subtle
    if (z >= 3) { const sx = ((x % 4) + 4) % 4 === 0, sy = ((y % 4) + 4) % 4 === 0; if (sx && sy) c = PLAID_D; else if (sx || sy) c = PLAID; }
    v.set(x, y, z, c); }
  // collar wings, open neck, placket, buttons, pocket with pens
  v.box(-4, 23, 4, -2, 25, 5, SHIRT_L); v.box(2, 23, 4, 4, 25, 5, SHIRT_L); v.box(-1, 22, 4, 1, 25, 4, SKIN_D);
  v.box(0, 10, 5, 0, 21, 5, SHIRT_L); for (const y of [12, 16, 20]) v.set(0, y, 5, '#f4f6fa');
  v.box(-6, 17, 4, -4, 20, 5, POCKET); v.box(-6, 20, 5, -4, 20, 5, SHIRT_D);
  v.box(-6, 20, 5, -6, 23, 5, INK); v.box(-5, 20, 5, -5, 22, 5, '#e6c24a');
  // neck
  v.box(-2, 25, -2, 2, 28, 2, SKIN_D);
  return v;
}
// Fine-voxel head group (half-size voxels), origin at the neck base (coarse y 26).
// Older Schulz (1990s photos): long oval face, high forehead, thick silver-white hair swept back off the forehead and
// brushed over the ears, big dark rectangular glasses, long straight nose with a rounded tip, wide toothy grin,
// laugh lines from nose to mouth corners, soft chin.
function schulzHead() {
  const v = new Vox(); const HC = 0.5;
  // rx 6.0, ry 8.0 (taller), rz 5.4 ; local fine units = world units
  const inside = (x, y, z, k = 0) => {
    const jaw = y < 8 ? 1 - (8 - y) * 0.035 : 1;   // slightly narrower jaw toward the chin
    return (Math.abs(x) / ((6.0 + k) * jaw)) ** 2.6 + (Math.abs(y - 9.0) / (8.0 + k)) ** 2.4 + (Math.abs(z) / (5.4 + k)) ** 2.6 <= 1; };
  // crown: gently flattened on top and a touch narrower than the jaw-to-cheek, like Schulz's long head
  for (let y = 0; y <= 38; y++) for (let x = -14; x <= 14; x++) for (let z = -12; z <= 12; z++) { const X = (x + HC) * HC, Y = (y + HC) * HC, Z = (z + HC) * HC; if (inside(X, Y, Z)) v.set(x, y, z, SKIN); }
  v.box(-4, -1, -3, 3, 4, 3, SKIN_D);   // neck
  const FZ = 11;
  // ears (partly under the side hair)
  for (const s of [-1, 1]) { const ex = s < 0 ? -13 : 12; for (let y = 13; y <= 20; y++) for (let z = -4; z <= 1; z++) { v.set(ex, y, z, SKIN); v.set(ex + s, y, z, y > 14 && y < 19 ? SKIN_D : SKIN); } }
  // nose: long straight bridge from between the brows down to a rounded, slightly wider tip; shaded sides so it reads from the front
  const NOSE = '#e9b18c', NOSE_S = '#c98a66', NOSE_D = '#a86a4c';
  for (let y = 14; y <= 21; y++) { const w = y <= 16 ? 2 : 1;
    v.box(-w, y, FZ + 1, w, y, FZ + 2, NOSE);
    v.set(-w - 1, y, FZ, NOSE_S); v.set(w + 1, y, FZ, NOSE_S); }          // contour lines down the sides of the bridge
  v.box(-3, 12, FZ + 1, 3, 15, FZ + 3, NOSE);                             // rounded tip, wider
  v.box(-3, 12, FZ + 3, 3, 15, FZ + 3, NOSE);
  v.box(-4, 12, FZ + 1, -4, 14, FZ + 2, NOSE_S); v.box(4, 12, FZ + 1, 4, 14, FZ + 2, NOSE_S);
  v.box(-1, 16, FZ + 2, 0, 20, FZ + 2, SKIN_L);                           // bridge highlight
  v.box(-3, 11, FZ + 1, 3, 11, FZ + 3, NOSE_S);                           // underside shadow
  v.set(-2, 12, FZ + 3, NOSE_D); v.set(2, 12, FZ + 3, NOSE_D);            // nostrils
  // mouth: wide grin with upper teeth, lifted corners
  v.box(-5, 8, FZ, 5, 9, FZ, '#8e443c');
  v.box(-4, 9, FZ, 4, 9, FZ, '#fbf7ee');
  v.set(-6, 9, FZ, '#8e443c'); v.set(6, 9, FZ, '#8e443c'); v.set(-6, 10, FZ, '#a8564a'); v.set(6, 10, FZ, '#a8564a');
  v.box(-4, 7, FZ, 4, 7, FZ, '#c98a72');   // lower lip shadow
  // laugh lines (nasolabial) from beside the nose down to the mouth corners
  for (const s of [-1, 1]) { v.set(s * 5, 13, FZ, '#d9a27e'); v.set(s * 6, 12, FZ, '#d9a27e'); v.set(s * 6, 11, FZ, '#d9a27e'); v.set(s * 7, 10, FZ, '#d9a27e');
    v.box(s < 0 ? -10 : 8, 12, FZ, s < 0 ? -8 : 10, 13, FZ, CHEEK); }
  // chin crease
  v.box(-1, 4, FZ, 1, 4, FZ, '#dcaa88');
  // glasses: big dark rectangular frames, two lenses, bridge, temples back to the ears
  const GF = '#2a2624', LENS = '#e3eef5';
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -11 : 3, x1 = s < 0 ? -3 : 11;     // outer..inner
    // slightly softened corners (his glasses were rounded-rectangle)
    for (let x = x0 + 1; x <= x1 - 1; x++) { v.set(x, 17, FZ + 1, GF); v.set(x, 22, FZ + 1, GF); }
    for (let y = 18; y <= 21; y++) { v.set(x0, y, FZ + 1, GF); v.set(x1, y, FZ + 1, GF); }
    for (let x = x0 + 1; x <= x1 - 1; x++) for (let y = 18; y <= 21; y++) v.set(x, y, FZ, LENS);
    v.set(x0 + 1, 17, FZ, LENS); v.set(x1 - 1, 17, FZ, LENS);
    // eye behind the lens: pale blue-grey iris, dark pupil
    const cx = Math.round((x0 + x1) / 2);
    v.box(cx - 1, 18, FZ, cx + 1, 20, FZ, '#ffffff'); v.box(cx - 1, 18, FZ, cx, 19, FZ, '#3a4658');   // iris + pupil, slightly inward (looking at his board)
    // temple arm
    for (let z = 0; z <= FZ; z++) v.set(s < 0 ? -12 : 12, 21, z, GF);
  }
  v.box(-2, 21, FZ + 1, 2, 21, FZ + 1, GF);   // bridge
  // eyebrows: light grey-white, a little bushy, just above the frames
  for (const s of [-1, 1]) { const x0 = s < 0 ? -10 : 4, x1 = s < 0 ? -4 : 10; v.box(x0, 23, FZ, x1, 23, FZ, HAIR_M); v.box(x0 + 1, 24, FZ, x1 - 1, 24, FZ, HAIR); }
  // hair: thick silver-white, swept back off a high forehead, brushed over the ears, full at the back
  const hairCol = (x, y, z) => { const streak = Math.sin(x * 0.9 + z * 0.35) ; const h = hash3(x, y, z + 3);
    return streak > 0.55 ? HAIR : h > 0.6 ? HAIR_M : h > 0.25 ? HAIR : HAIR_D; };
  for (let y = 0; y <= 40; y++) for (let x = -18; x <= 18; x++) for (let z = -16; z <= 13; z++) {
    const X = (x + HC) * HC, Y = (y + HC) * HC, Z = (z + HC) * HC;
    if (!inside(X, Y, Z, 1.1) || inside(X, Y, Z, -0.35)) continue;
    // front hairline: high in the middle (receding), comes down at the temples into side hair over the ears
    const ax = Math.abs(X);
    // front hairline: high forehead in the middle, the hair swept BACK off it (no fringe); the temples step down into
    // side hair brushed back over the ears; full at the back. Top of the crown is a little flattened, slightly wavy.
    const front = Z > 0.5;
    const hairlineMid = 13.2 - max0(ax - 3.0) * 0.5;
    const side = ax >= 4.4 && Y >= 6.5 && Y <= 15.0;
    const top = Y >= (front ? hairlineMid : 10.5);
    const back = Z <= -3.5 && Y >= 3.5;
    if (!(top || (side && Z < 3.0) || back)) continue;
    const wave = 0.35 * Math.sin(X * 1.3 + Z * 0.6);
    // swept-back volume: the hair is fullest over the crown and sweeps back, a little higher toward the back of the head
    const sweep = 0.9 * clamp01((-Z + 2.0) / 7.0) - 0.5 * clamp01((Z - 2.0) / 4.0);
    if (Y > 18.9 + wave + sweep) continue;
    v.set(x, y, z, hairCol(x, y, z));
  }
  return v;
}
// ---------------- studio set ----------------
function wallVox() { const v = new Vox();   // warm cream studio wall above walnut wainscoting with a chair rail
  for (let x = -90; x <= 90; x++) for (let y = -60; y <= 90; y++) { const h = hash3(x, y, 1);
    let c = h > 0.9 ? '#eadfc9' : h > 0.3 ? '#e4d7bf' : '#dfd1b7';
    if (y < 6) { const panel = ((x + 90) % 14); c = (panel === 0 || panel === 1) ? '#6e4526' : (y === 2) ? '#7a4e2c' : hash3(x, y, 2) > 0.7 ? '#7d4f2b' : '#875731'; }
    if (y === 6 || y === 7) c = y === 7 ? '#a9703f' : '#8a5a30';
    v.set(x, y, -40, c); }
  // studio window (upper right): wooden frame, four panes of soft blue sky with a cloud, sill
  const wx0 = 12, wx1 = 36, wy0 = 24, wy1 = 46;
  for (let x = wx0 - 2; x <= wx1 + 2; x++) for (let y = wy0 - 2; y <= wy1 + 2; y++) { const frame = x < wx0 || x > wx1 || y < wy0 || y > wy1; v.set(x, y, -39, frame ? '#8a5a30' : '#a9d3f0'); }
  for (let y = wy0; y <= wy1; y++) v.set(Math.round((wx0 + wx1) / 2), y, -39, '#8a5a30');
  for (let x = wx0; x <= wx1; x++) v.set(x, Math.round((wy0 + wy1) / 2), -39, '#8a5a30');
  for (let x = wx0 - 4; x <= wx1 + 4; x++) { v.set(x, wy0 - 3, -38, '#a9703f'); v.set(x, wy0 - 4, -38, '#8a5a30'); }
  [[19, 40], [20, 41], [21, 41], [22, 40], [21, 39], [28, 31], [29, 32], [30, 31]].forEach(([x, y]) => v.set(x, y, -39, '#eef6ff'));
  return v; }

// long walnut drawing table seen from the front: thick top lip, drawer row, legs down to the floor
function tableFrontVox() { const v = new Vox();
  v.box(-90, -7, -12, 90, 0, 10, WOOD); v.box(-90, 0, -12, 90, 0, 10, WOOD_L); v.box(-90, -7, 10, 90, -1, 10, WOOD_D);
  for (const x of [-18, 4, 26]) { v.box(x, -5, 10, x + 14, -2, 10, WOOD_D); v.set(x + 7, -4, 11, '#d9b24a'); }
  for (const x of [-40, 60]) v.box(x, -40, 4, x + 3, 2, 9, WOOD_D);
  return v; }
// wooden floor in front of the table (warm planks running across)
function floorVox() { const v = new Vox();
  for (let x = -90; x <= 90; x++) for (let z = -12; z <= 80; z++) { const seam = ((z + 12) % 6) === 0; const h = hash3(x, 0, z);
    v.set(x, -40, z, seam ? '#8a5a30' : h > 0.75 ? '#b07a45' : h > 0.3 ? '#a8733f' : '#9f6c3a'); }
  return v; }

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.6 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? easeOutCubic(seg(t, c0, c1)) : 0;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.45 }); disposables.push(mat);
  const paperMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.25 }); disposables.push(paperMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const mk = (vox, o = {}, m = mat, parent = scene, cast = true) => { const { solid } = geoOf(vox, o); const g = new THREE.Group(); parent.add(g);
    if (solid) { const s = new THREE.Mesh(solid, m); s.castShadow = cast; s.receiveShadow = true; g.add(s); } return g; };

  const halfW = Math.max(45, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const dir = new THREE.Vector3(0, 0.04, 1).normalize(); const target = new THREE.Vector3(0, 14, 0);

  mk(wallVox(), { jitter: 0.02 }, mat, scene, false);
  mk(tableFrontVox(), { jitter: 0.03 }, mat, scene, true);
  mk(floorVox(), { jitter: 0.03 }, mat, scene, false);
  // board: a big sheet of drawing paper on the table top, tilted back slightly, facing the camera
  const boardG = new THREE.Group(); scene.add(boardG); boardG.position.set(15, 12, -2); boardG.rotation.x = -0.04;
  { const v = new Vox(); v.box(-31, -9, -1, 31, 9, 0, '#f3efe2'); v.box(-32, -10, -2, 32, 10, -2, '#cdbf9f'); boardG.add(mk(v, { jitter: 0.01 }, paperMat, boardG, false)); }
  const board = mk(stripVox({ variant: 0 }), { scale: 0.385, jitter: 0.0, center: [SW / 2, SH / 2, -1.2] }, paperMat, boardG);

  // pile of finished strips on the front of the table, lower centre-right: a solid block of stacked newsprint whose height grows
  // with the count (capped), topped by the newest finished strip lying flat-on facing the camera.
  const STACK_CAP = lite ? 7 : 10;
  const PILE_X = 13, PILE_TOP0 = -22, PILE_Z = 16, SHEET = 1.7;   // PILE_TOP0 = top of an empty pile (front face)
  const pileW = SW * 0.33, pileMaxH = STACK_CAP * SHEET;
  const pile = new THREE.Group(); scene.add(pile); pile.position.set(PILE_X, PILE_TOP0, PILE_Z);
  { const v = new Vox();
    const Wp = Math.round(pileW), Hp = Math.round(pileMaxH / 0.5);
    // stacked newspaper strips seen edge-on: each sheet ~2 world units thick, its own slight sideways offset, a shadowed gap under it
    const SHEETF = Math.max(3, Math.round(SHEET / 0.5));
    for (let y = -Hp; y <= 0; y++) {
      const sheet = Math.floor((-y) / SHEETF), gap = ((-y) % SHEETF) === 0 && y !== 0;
      const off = [0, 2, -1, 1, -2, 1, 0, -1, 2, -2][sheet % 10];
      const tone = ['#f3eddc', '#ece4d0', '#f0e9d7'][sheet % 3];
      for (let x = off; x <= Wp * 2 + off; x++) for (let z = -3; z <= 0; z++) {
        const h = hash3(x, y, z);
        let c = z === 0 ? (gap ? '#a8987a' : h > 0.85 ? '#e4dbc6' : tone) : '#d8cfb8';
        if (z === 0 && !gap && (x === off || x === Wp * 2 + off)) c = '#cdbf9f';
        v.set(x, y, z, c); }
    }
    mk(v, { scale: 0.5, jitter: 0.015, center: [Wp, 0, 0] }, paperMat, pile); }
  const topSheet = new THREE.Group(); scene.add(topSheet);
  { const geo = geoOf(stripVox({ variant: 1 }), { scale: 0.33, jitter: 0.0, center: [SW / 2, SH / 2, 0] }); const m = new THREE.Mesh(geo.solid, paperMat); m.castShadow = true; m.receiveShadow = true; topSheet.add(m); }
  topSheet.position.set(PILE_X, PILE_TOP0 + SH * 0.33 / 2, PILE_Z + 0.6);
  // one flying finished strip (from under the board to the pile)
  const flyer = new THREE.Group(); scene.add(flyer);
  { const geo = geoOf(stripVox({ variant: 2 }), { scale: 0.33, jitter: 0.0, center: [SW / 2, SH / 2, 0] }); const m = new THREE.Mesh(geo.solid, paperMat); m.castShadow = true; flyer.add(m); }

  // Schulz seated at the left end of the table, facing the camera, turned slightly toward his board
  const schulz = new THREE.Group(); scene.add(schulz); schulz.position.set(-29, -22, 12); schulz.scale.setScalar(1.6);
  mk(schulzBody(), { jitter: 0.015, aoStrength: 0.45 }, mat, schulz);
  const headG = new THREE.Group(); schulz.add(headG); headG.position.set(0, 26, 0);
  mk(schulzHead(), { jitter: 0.015, aoStrength: 0.3, scale: 0.5 }, mat, headG);

  // drawing arm (his right = viewer's right): one straight voxel arm from the shoulder out to the right and slightly up toward the
  // board, shirt sleeve, cuff, hand, and a pen whose tip rests on the strip. Pivoted at the shoulder so the hand can scribble
  // while he draws and lift the pen off the paper at the guess (rigid rotation about the shoulder, tip moves on an arc).
  const armG = new THREE.Group(); schulz.add(armG); armG.position.set(6.8, 22.6, 5.6);
  const ARM_LEN = 13;                                                        // shoulder -> wrist, local units
  { const v = new Vox();
    for (let x = -1; x <= ARM_LEN; x++) { const k = Math.max(0, x) / ARM_LEN, r = 3.0 - 0.5 * k;
      for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) { if (x < 0 && (y * y + z * z) > 7) continue; if (y * y + z * z > r * r + 0.4) continue;
        const h = hash3(x, y, z); v.set(x, y, z, z >= 2 ? (h > 0.8 ? SHIRT_L : SHIRT) : h > 0.85 ? SHIRT_D : SHIRT); } }
    mk(v, { jitter: 0.015, aoStrength: 0.4 }, mat, armG); }
  { const v = new Vox();                                                    // fine half-size voxels: cuff, hand, pen
    const X0 = ARM_LEN * 2;
    v.box(X0 - 1, -5, -5, X0 + 3, 5, 5, SHIRT_L);                            // cuff
    for (let x = X0 + 4; x <= X0 + 11; x++) for (let y = -4; y <= 3; y++) for (let z = -4; z <= 4; z++) {
      if (y * y + z * z > 15) continue; if (x >= X0 + 10 && y * y + z * z > 10) continue;
      v.set(x, y, z, z >= 3 ? SKIN_L : SKIN); }
    v.box(X0 + 6, 2, 2, X0 + 10, 4, 4, SKIN);                               // thumb over the pen
    mk(v, { scale: 0.5, jitter: 0.01, aoStrength: 0.35 }, mat, armG); }
  // pen: its own straight voxel rod (built along +x, so no staircase), pivoted inside the fist and angled down so the nib rests on
  // the strip he is inking. Black barrel, gold band by the grip, silver nib.
  const PEN_TILT = -1.12;   // pen angle relative to the arm (radians)
  const penG = new THREE.Group(); armG.add(penG); penG.position.set(17.6, -0.4, 2.4); penG.rotation.z = PEN_TILT;
  { const v = new Vox();
    for (let x = -3; x <= 19; x++) { const c = x < 0 ? INK : x <= 1 ? '#d9b24a' : x >= 17 ? '#d5d8e0' : x >= 15 ? '#8d9099' : INK;
      for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { if (x >= 18 && (y !== 0 || z !== 0)) continue; v.set(x, y, z, c); } }
    mk(v, { scale: 0.5, jitter: 0.0, aoStrength: 0.3 }, mat, penG); }
  const ARM_BASE = 0.3;








  scene.add(new THREE.HemisphereLight('#fff1dc', '#6a4a30', 0.9));
  const key = new THREE.DirectionalLight('#fff0d6', 2.2); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 400 }); key.position.set(-40, 80, 60); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#a8c8ff', 0.8); rim.position.set(40, 50, -70); scene.add(rim);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // count -> visible strips: strips on the stack = how far the count has gone toward the guess, scaled to STACK_CAP meshes
  const delta = to - from;
  const nVis = Math.max(0, Math.min(delta, STACK_CAP));
  const easeInv = (lv) => 1 - (1 - clamp01(lv)) ** (1 / 3);
  const tOfLv = (lv) => c0 + easeInv(lv) * (c1 - c0);
  const FLIGHT = 0.26;
  const srcPos = new THREE.Vector3(PILE_X, -3.5, 30);   // fully below the board's lower edge, in front of the table front
  const sheetH = SH * 0.33;
  const dstPos = new THREE.Vector3(PILE_X, PILE_TOP0 + sheetH / 2 + 0.1, PILE_Z + 0.9);
  const tmpV = new THREE.Vector3();
  function update(t) {
    { const scr = t < c1 ? 0.035 * Math.sin(t * 19) + 0.02 * Math.sin(t * 8.7) : 0;
      const lift = smooth(seg(t, c1 + 0.04, c1 + 0.34));
      armG.rotation.z = ARM_BASE + scr + lift * 0.07; }
    const lv = lvAt(t);
    const prog = lv * nVis;                                  // 0..nVis
    const landedN = Math.min(nVis, Math.floor(prog + 1e-9));  // finished strips in the pile
    // pile height grows with landed strips; the block is scaled from its top
    const pileK = nVis > 0 ? Math.min(nVis, prog) / STACK_CAP : 0;
    pile.scale.y = Math.max(0.001, pileK);
    pile.visible = landedN > 0;
    const pileTop = PILE_TOP0;

    // flying strip: the next finished strip peels off the board's lower edge and glides down onto the pile. Its flight spans the
    // whole interval between two landings (starts just after the previous strip landed), so the motion reads at any guess.
    const next = landedN;                                    // index of the strip in flight (0-based)
    let show = false;
    if (next < nVis) {
      const tPrev = next === 0 ? c0 : tOfLv(next / nVis);
      const tLand = tOfLv((next + 1) / nVis);
      const span = tLand - tPrev;
      const k = seg(t, tPrev + span * 0.12, tLand);
      if (k > 0 && k < 1 && t >= c0) {
        show = true; const e = smooth(k);
        flyer.position.lerpVectors(srcPos, dstPos, e);
        flyer.position.z += Math.sin(PI * e) * 4;
        flyer.rotation.z = Math.sin(PI * e) * 0.05;
      }
    }
    flyer.visible = show;
    topSheet.position.copy(dstPos);
    // one illustrated strip at the pile's front: while the next strip is gliding down, it IS the flyer, so the pile shows its
    // stacked edges; once it lands the top sheet takes over at the same spot (no doubled strips).
    topSheet.visible = landedN > 0 && !show;
    pile.visible = landedN > 0 || show;
    const cnt = t >= c1 ? to : Math.min(to, Math.floor(from + delta * lv + 1e-9));
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.updateProjectionMatrix();
    const ts = t - c1;
    return { count: cnt, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
