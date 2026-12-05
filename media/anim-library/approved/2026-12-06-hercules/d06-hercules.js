// Dec 6 (Kytheros Day 27) Q3 answer animation: "Hercules' labors" (According to Greek myth, how many labors did Hercules have to complete?).
// Hercules (lion-skin hood and cape, curly beard, red kilt, big knotted club) strides left to right down a flagstone road while the world scrolls past.
// Tall marble pillars each carry a dull stone medallion with a pictogram of one labor (lion, hydra, hind, boar, birds, stables, bull, mares, belt,
// cattle, apples, Cerberus). As he passes a pillar the medallion flips and lights gold with a sparkle burst, one per count step (capped at 15, the
// counter still runs to the real guess; the number of medallions is the guess, never a fixed 12). At the guess he plants his feet and raises the club.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'LABORS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 88, NM_MAX = 15, HX = -15;

// ---------------- palette ----------------
const SK = '#dc9f6c', SKD = '#bf7f4f', SKL = '#eeb585', HAIR = '#4a2b18', BEARD = '#5c3a22', GOLD = '#e0b02e', GOLDL = '#ffd96b';
const LION = ['#d9962c', '#c8821f', '#eab04a'], LIOND = '#9c5c18', KILT = '#c0412b', KILTD = '#a02f21', WOOD = '#8a5a2e', WOODD = '#5f3a1c';

// ---------------- Hercules (voxel units; facing +x, y up) ----------------
function headVox() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 7; y++) for (let z = -3; z <= 3; z++) v.set(x, y, z, hash3(x, y, z) > 0.88 ? SKD : SK);
  v.set(4, 3, 0, SKL); v.set(4, 2, 0, SKL); v.set(4, 3, 1, SK); v.set(4, 3, -1, SK);   // nose
  v.box(3, 5, -3, 4, 5, 3, '#3a2214');   // heavy brow
  v.set(3, 4, -2, '#ffffff'); v.set(3, 4, -1, '#1b1226'); v.set(3, 4, 1, '#1b1226'); v.set(3, 4, 2, '#ffffff');   // eyes
  for (let y = 0; y <= 1; y++) for (let x = -3; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (x === 4 && (y === 2 || Math.abs(z) > 2)) continue; v.set(x, y, z, hash3(x, y, z + 7) > 0.7 ? '#3f2514' : BEARD); }
  v.box(3, 2, -2, 4, 2, 2, BEARD); v.set(4, 1, 0, '#a3503a'); v.set(4, 1, -1, BEARD);   // moustache + mouth shadow
  v.set(4, 0, -1, BEARD); v.set(4, 0, 0, '#3f2514'); v.set(4, 0, 1, BEARD);
  for (let y = 2; y <= 3; y++) for (const z of [-4, 4]) for (let x = -2; x <= 2; x++) v.set(x, y, z, BEARD);   // sideburns
  for (let x = -4; x <= 2; x++) for (let y = 6; y <= 8; y++) for (let z = -4; z <= 4; z++) if (hash3(x, y, z) > 0.12) v.set(x, y, z, HAIR);   // curly hair
  for (let y = 0; y <= 7; y++) for (let z = -4; z <= 4; z++) v.set(-4, y, z, HAIR);
  // lion-skin hood: mane shell around the top and sides, open at the face
  for (let x = -7; x <= 5; x++) for (let y = 3; y <= 14; y++) for (let z = -7; z <= 7; z++) {
    const dx = (x + 1.2) / 6.4, dy = (y - 7.2) / 6.4, dz = z / 6.2, r = Math.hypot(dx, dy, dz); if (r > 1 || r < 0.58) continue;
    if (x >= 2 && y <= 8 && Math.abs(z) <= 4.4) continue;   // face opening
    if (y < 5 && x >= -1) continue;
    const c = hash3(x, y, z); v.set(x, y, z, c > 0.66 ? LION[2] : c > 0.3 ? LION[0] : LION[1]); }
  for (let x = 1; x <= 6; x++) for (let y = 9; y <= 12; y++) for (let z = -3; z <= 3; z++) { if (x >= 5 && (y > 11 || Math.abs(z) > 1)) continue; if (x === 6 && y < 9) continue; v.set(x, y, z, y === 12 ? LION[2] : LION[0]); }   // lion face on the forehead
  v.box(6, 9, -1, 6, 10, 1, '#e8c58a'); v.set(6, 10, 0, '#2a1a12'); v.set(6, 9, -1, '#ffffff'); v.set(6, 9, 1, '#ffffff');   // snout, nose, teeth
  v.set(5, 11, -2, '#2a1a12'); v.set(5, 11, 2, '#2a1a12'); v.set(5, 12, -2, '#fff1c8'); v.set(5, 12, 2, '#fff1c8');   // lion eyes
  v.box(1, 13, -3, 2, 14, -2, LION[1]); v.box(1, 13, 2, 2, 14, 3, LION[1]); v.set(2, 13, -3, '#f2cfa0'); v.set(2, 13, 3, '#f2cfa0');   // ears
  return v;
}
function torsoVox() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 1; y <= 12; y++) for (let z = -5; z <= 5; z++) { const edge = Math.abs(z) === 5 && y < 3; if (edge) continue; v.set(x, y, z, hash3(x, y, z) > 0.9 ? SKD : SK); }
  for (let y = 8; y <= 10; y++) for (const z of [-4, -3, -2, -1, 1, 2, 3, 4]) v.set(4, y, z, SKL);   // pecs
  for (let y = 8; y <= 10; y++) v.set(4, y, 0, SKD); v.set(4, 8, -4, SKD); v.set(4, 8, 4, SKD);
  for (let y = 3; y <= 7; y++) { v.set(4, y, 0, SKD); for (const z of [-3, -2, 2, 3]) v.set(4, y, z, y === 5 ? SKD : SKL); }   // abs
  // belt + kilt
  v.box(-4, 1, -6, 4, 2, 6, '#7a4a22'); v.box(4, 1, -1, 5, 2, 1, GOLD); v.set(5, 1, 0, GOLDL);
  for (let y = -6; y <= 0; y++) { const f = (0 - y) * 0.18; for (let x = -4; x <= 4 + (y < -3 ? 0 : 0); x++) for (let z = -6; z <= 6; z++) { const ex = Math.abs(x) > 3 + Math.floor(f * 0.6) || Math.abs(z) > 5 + Math.floor(f); if (ex) continue; if (Math.abs(x) < 4 && Math.abs(z) < 5 && y > -2) { }
    const strip = Math.floor((z + 8) / 2) % 2 === 0; v.set(x, y, z, y === -6 ? GOLD : strip ? KILT : KILTD); } }
  // lion pelt over the shoulders, tied at the chest with two paws
  for (let x = -4; x <= 4; x++) for (let y = 10; y <= 13; y++) for (let z = -6; z <= 6; z++) { const e = Math.abs(x) > 3 && y < 12 || Math.abs(z) > 5 && y < 11 || Math.abs(z) === 6 && y === 13; if (e) continue; const c = hash3(x, y, z + 3); v.set(x, y, z, c > 0.66 ? LION[2] : c > 0.3 ? LION[0] : LION[1]); }
  for (let z = -4; z <= 4; z++) { const d = Math.abs(z); v.set(5, 11 - Math.floor(d * 0.2), z, LION[0]); }   // pelt edge across the chest
  v.box(5, 8, -1, 5, 10, 1, LION[1]); v.set(6, 9, 0, '#f2cfa0'); v.set(6, 8, -1, '#f2cfa0'); v.set(6, 8, 1, '#f2cfa0');   // knotted paws
  return v;
}
function capeVox() {   // lion pelt hanging down the back: origin at the shoulders
  const v = new Vox();
  for (let y = -16; y <= 0; y++) for (let z = -5; z <= 5; z++) { const rag = Math.floor(hash3(z, 3, 9) * 5); if (y < -11 - rag + Math.abs(z) * 0.2) continue; for (let x = -1; x <= 0; x++) { const c = hash3(x, y, z); v.set(x, y, z, c > 0.66 ? LION[2] : c > 0.3 ? LION[0] : LION[1]); } }
  v.box(-1, -22, -1, 0, -17, 0, LION[1]); v.box(-1, -24, -1, 0, -23, 0, LIOND);   // tail with a dark tuft
  return v;
}
function armVox() {   // upper arm hangs from the shoulder pivot (0,0,0)
  const v = new Vox();
  for (let x = -2; x <= 2; x++) for (let y = -6; y <= 0; y++) for (let z = -2; z <= 2; z++) { if (y === 0 && (Math.abs(x) === 2 && Math.abs(z) === 2)) continue; v.set(x, y, z, hash3(x, y, z) > 0.88 ? SKD : SK); }
  v.box(2, -4, -1, 3, -2, 1, SKL);   // bicep bulge
  return v;
}
function foreVox() {   // forearm + fist: elbow pivot at (0,0,0)
  const v = new Vox();
  for (let x = -2; x <= 2; x++) for (let y = -6; y <= 0; y++) for (let z = -2; z <= 2; z++) { if (y > -1 && (Math.abs(x) === 2 && Math.abs(z) === 2)) continue; v.set(x, y, z, y >= -4 && y <= -3 ? GOLD : hash3(x, y, z + 2) > 0.88 ? SKD : SK); }
  v.box(-2, -7, -2, 2, -8, 2, SK); v.box(-2, -8, -2, 2, -8, 2, SKD); v.set(2, -7, 0, SKL);
  return v;
}
function legVox() {   // hip pivot at (0,0,0); toes to +x
  const v = new Vox();
  for (let y = -6; y <= -1; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) v.set(x, y, z, hash3(x, y, z) > 0.9 ? SKD : SK);
  for (let y = -11; y <= -7; y++) for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) v.set(x, y, z + 0, y === -7 && x === 1 ? SKL : (hash3(x, y, z) > 0.9 ? SKD : SK));
  v.box(-2, -12, -2, 4, -12, 2, '#6b3f1d');   // sandal sole
  v.box(-2, -11, -2, 3, -11, 2, SK);
  for (const y of [-9, -7]) v.box(-2, y, -2, 1, y, 1, '#8b5426');   // laces
  v.box(-2, -10, -2, 1, -10, 1, '#8b5426'); v.set(3, -11, 0, '#8b5426');
  return v;
}
function clubVox() {   // origin at the grip, axis +y
  const v = new Vox();
  for (let y = -3; y <= 30; y++) { const r = y < 14 ? 1.2 : y < 20 ? 1.2 + (y - 14) * 0.38 : y < 28 ? 3.5 : 3.5 - (y - 27) * 0.9;
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { if (Math.hypot(x, z) > r + 0.2) continue; const c = hash3(x, y, z); v.set(x, y, z, c > 0.85 ? WOODD : y > 17 && (x + y + z) % 5 === 0 ? WOODD : WOOD); } }
  for (const [x, y, z] of [[3, 22, 0], [-3, 25, 1], [0, 24, 3], [1, 20, -3], [-1, 27, -2]]) v.set(x, y, z, '#d9d3c4');   // studs
  v.box(-1, 16, 1, 1, 17, 2, WOODD);   // knot
  return v;
}

// ---------------- medallions + pillars ----------------
const PAL = { Y: '#ffd23a', O: '#ee7a1c', R: '#e03a32', G: '#47c254', D: '#1f8a34', W: '#ffffff', B: '#9a6a36', K: '#2b2438', T: '#eec27a', S: '#b4bad0', P: '#a97cf4', C: '#5fd4f4', N: '#4da0ff' };
const EMB = [   // 9x9 pictograms, one per labor
  ['.OOOOOOO.', 'OOYYYYYOO', 'OYYYYYYYO', 'OYKYYYKYO', 'OYYYKYYYO', 'OYYKKKYYO', '.OYYWYWYO', '..OYYYO..', '...OOO...'],   // Nemean lion
  ['G...G...G', 'GR..GR.GR', 'G...G...G', 'GG..G..GG', '.G..G..G.', '..G.G.G..', '..GGGGG..', '.DDDDDDD.', 'DDDDDDDDD'],   // Hydra
  ['Y.Y...Y.Y', 'YYY...YYY', '.Y.Y.Y.Y.', '..YYYYY..', '..YKYKY..', '...YYY...', '...YYY...', '....K....', '.........'],   // Golden hind
  ['..B...B..', '.BBBBBBB.', 'BBBBBBBBB', 'BWBBBBBWB', 'BBBBKBBBB', '.WBBBBBW.', '..BBBBB..', '...B.B...', '.........'],   // Erymanthian boar
  ['S.......S', 'SS.....SS', '.SSS.SSS.', '..SSSSS..', '.SSSSSSS.', '..SSKSS..', '...YYY...', '....Y....', '.........'],   // Stymphalian birds
  ['....B....', '....B....', '...BBB...', '.........', 'CCCCCCCCC', '.CCWCCWC.', 'CCCCCCCCC', '.CCCWCCC.', 'CCCCCCCCC'],   // Augean stables
  ['W.......W', 'WW.....WW', '.WW...WW.', '..BBBBB..', '.BBBBBBB.', '.BYBBBYB.', '.BBBBBBB.', '..BBKBB..', '...RRR...'],   // Cretan bull
  ['..WW.....', '.WWWW....', '.WWWWW...', '.WWRWWW..', '..WWWWWW.', '..WWWWWWW', '..SWWWWW.', '..SSWWW..', '..SS.....'],   // Mares of Diomedes
  ['.YYYYYYY.', 'YYYYYYYYY', 'YY.....YY', 'YY..R..YY', 'YY.RRR.YY', 'YY..R..YY', 'YY.....YY', 'YYYYYYYYY', '.YYYYYYY.'],   // Belt of Hippolyta
  ['W.......W', 'WW.....WW', '.RRRRRRR.', 'RRRRRRRRR', 'RWWRRRWRR', 'RWWRRRRRR', '.RRRRRRR.', '.R.R.R.R.', '.W.W.W.W.'],   // Cattle of Geryon
  ['...DDD...', '..DDYDD..', '.DYDDDYD.', '.DDDYDDD.', '..DYDDYD.', '...DDD...', '....B....', '....B....', '...BBB...'],   // Apples of the Hesperides
  ['K.KK.KK.K', 'KKKKKKKKK', 'KRKKRKKRK', 'KKKKKKKKK', 'KWKKWKKWK', 'KKKKKKKKK', '.KK.K.KK.', '.........', '.........'],   // Cerberus
];
const R_DISC = 6.6;
function medalVox(i, lit) {
  const v = new Vox(); const e = EMB[i % EMB.length]; const grey = (hex) => { const c = new THREE.Color(hex); const g = new THREE.Color('#5a6384'); return '#' + c.lerp(g, 0.62).getHexString(); };
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const r = Math.hypot(x, y); if (r > R_DISC) continue; const rim = r > 5.3;
    for (let z = 0; z <= 2; z++) { if (!rim && z > 1) continue; v.set(x, y, z, rim ? (lit ? GOLD : '#8f93a6') : (lit ? '#1f2b66' : '#2c3354'), lit && rim); } }
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const ch = e[y][x]; if (ch === '.') continue; v.set(x - 4, 4 - y, 2, lit ? PAL[ch] : grey(PAL[ch]), lit); }
  if (lit) for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; v.set(Math.cos(an) * 5.9, Math.sin(an) * 5.9, 2, GOLDL, true); }
  return v;
}
function pillarVox() {
  const v = new Vox(); const M = '#eee6d3', MD = '#d3c8ae', ML = '#fbf6e8';
  for (let y = 0; y <= 52; y++) { const base = y <= 2, cap = y >= 47, r = base ? 4.2 : cap ? (y >= 50 ? 4.4 : 3.6) : 2.7;
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const rr = Math.hypot(x, z); if (y >= 50 ? (Math.abs(x) > 4 || Math.abs(z) > 4) : rr > r + 0.2) continue; const an = Math.atan2(z, x); const flute = !base && !cap && Math.round(an * 4 / Math.PI) % 2 === 0;
      v.set(x, y, z, y >= 50 ? ML : flute ? MD : (hash3(x, y, z) > 0.93 ? MD : M)); } }
  v.box(-1, 53, -1, 1, 54, 1, GOLD);   // bracket under the medallion
  return v;
}

// ---------------- scenery ----------------
function pathVox() {   // one 24-long flagstone tile of the road (x 0..23)
  const v = new Vox();
  for (let x = 0; x < 24; x++) for (let z = -24; z <= 17; z++) for (let y = -16; y <= -1; y++) {
    const pave = z >= -8 && z <= 10; const bx = Math.floor((x + (Math.floor((z + 8) / 6) % 2) * 6) / 12), seamX = ((x + (Math.floor((z + 8) / 6) % 2) * 6) % 12) === 0, seamZ = ((z + 8) % 6) === 0;
    let c; if (y < -1) c = '#6b5a45'; else if (pave) c = seamX || seamZ ? '#a08c68' : hash3(bx, Math.floor((z + 8) / 6), 5) > 0.5 ? '#dccba5' : '#d2c09a'; else c = hash3(x, 1, z) > 0.55 ? '#a2a85e' : '#8e9a50';
    if (y === -1 && !pave && hash3(x, 2, z) > 0.96) c = '#e8d9a8'; v.set(x, y, z, c); }
  return v;
}
function hillVox() { const v = new Vox(); for (let x = 0; x < 140; x++) { const h = 7 + 5 * Math.sin(x * 0.07) + 3 * Math.sin(x * 0.19 + 1) + 2 * Math.sin(x * 0.41); for (let y = 0; y < h; y++) for (let z = 0; z < 3; z++) v.set(x, y, z, hash3(x, y, 8) > 0.9 ? '#554b86' : '#4a4178'); } return v; }
function templeVox() {
  const v = new Vox(); const W = '#c9c0d8', WD = '#a9a0c2', RF = '#b8a0a6';
  for (let s = 0; s < 3; s++) v.box(-22 + s * 2, s, -7 + s, 22 - s * 2, s, 7 - s, WD);
  for (let c = 0; c < 7; c++) { const x = -18 + c * 6; for (let y = 3; y <= 22; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) v.set(x + dx, y, dz - 4, W); }
  v.box(-21, 23, -7, 21, 25, 0, WD);
  for (let y = 0; y <= 7; y++) for (let x = -(22 - y * 2.6); x <= 22 - y * 2.6; x++) for (let z = -6; z <= -1; z++) v.set(x, 26 + y, z, y === 0 ? WD : RF);
  return v;
}
function olive(seed) {
  const v = new Vox(); const TR = '#6e5136', TD = '#51391f'; const lean = hash3(seed, 1, 1) * 2 - 1;
  for (let y = 0; y <= 13; y++) { const x0 = Math.round(Math.sin(y * 0.5) * 1.3 + lean * y * 0.15); v.box(x0 - 1, y, -1, x0 + 1, y, 1, hash3(y, seed, 4) > 0.7 ? TD : TR); }
  const blobs = [[0, 17, 0, 8], [-7, 14, 2, 6], [7, 15, -2, 6], [2, 21, 1, 5]];
  for (const [bx, by, bz, br] of blobs) for (let x = -br; x <= br; x++) for (let y = -br * 0.7; y <= br * 0.7; y++) for (let z = -br; z <= br; z++) { if (Math.hypot(x, y * 1.35, z) > br) continue; const c = hash3(x + bx, y + by, z + bz + seed); v.set(Math.round(bx + x), Math.round(by + y), Math.round(bz + z), c > 0.7 ? '#b2c18c' : c > 0.3 ? '#8ea46c' : '#6f8a52'); }
  return v;
}
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const PZ = -9, MY = 63, MS = 1.22;   // pillar depth, medallion centre height

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const N = Math.min(NM_MAX, Math.max(0, to - from));
  const SP = Math.max(14, Math.min(24, 100 / Math.max(1, N)));   // pillar spacing
  const SPAN = N * SP; const MSC = Math.min(MS, (SP - 1.6) / 13.2);
  const tLit = (k) => { const lv = (k + 1) / N; return c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3)); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.55; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.03, envMapIntensity: 0.7 }); disposables.push(mat);
  const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.6 }); disposables.push(stoneMat);
  const farMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); disposables.push(farMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const mk = (geo, m = mat, cast = true, recv = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z, parent = scene) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); parent.add(h); disposables.push(h.geometry, h.material); return h; };
  const sun = mkHalo(190, '#ff9a3a', 6, 40, -70), sun2 = mkHalo(120, '#ffd890', 6, 44, -69); sun2.material.opacity = 0.7;

  // ---- world strips that scroll with the walk distance s ----
  const world = { path: [], far: [], hills: [], olives: [], pillars: [] };
  const pathG = geoOf(pathVox(), { jitter: 0.04 }).solid; const L = 24, NT = 6;
  for (let i = 0; i < NT; i++) { const o = mk(pathG, stoneMat, false, true); o.position.z = 0; scene.add(o); world.path.push(o); }
  const hillG = geoOf(hillVox(), { jitter: 0 }).solid; for (let i = 0; i < 3; i++) { const o = mk(hillG, farMat, false, false); o.position.set(0, -2, -58); scene.add(o); world.hills.push(o); }
  const templeG = geoOf(templeVox(), { jitter: 0 }).solid; const temples = [0, 1].map((i) => { const o = mk(templeG, farMat, false, false); o.position.set(0, 4, -50); o.scale.setScalar(0.82); scene.add(o); return o; });
  const oliveGs = [0, 1, 2].map((s) => geoOf(olive(s), { jitter: 0.04 }).solid);
  const OLN = 5; for (let i = 0; i < OLN; i++) { const o = mk(oliveGs[i % 3], mat, true, true); o.position.z = -26; o.scale.setScalar(0.9 + (i % 2) * 0.15); scene.add(o); world.olives.push(o); }
  // pillars + medallions
  const pillarG = geoOf(pillarVox(), { jitter: 0.03 }).solid;
  const medGeo = Array.from({ length: Math.min(12, Math.max(1, N)) }, () => null);
  const medG = (i, lit) => { const key = i % 12; medGeo[key] ||= {}; medGeo[key][lit ? 'lit' : 'dim'] ||= geoOf(medalVox(key, lit), { jitter: 0.02 }); return medGeo[key][lit ? 'lit' : 'dim']; };
  const NP = N + 2;
  for (let k = 0; k < NP; k++) {
    const g = new THREE.Group(); const p = mk(pillarG, stoneMat, true, true); g.add(p);
    let md = null, ml = null;
    if (k < N) { const d = medG(k, false), l = medG(k, true); md = new THREE.Group(); md.position.set(0, MY, PZ - PZ); const dm = mk(d.solid, stoneMat, true, false); md.add(dm); md.position.set(0, MY, 0);
      ml = new THREE.Group(); ml.position.set(0, MY, 0); if (l.solid) ml.add(mk(l.solid, stoneMat, true, false)); if (l.glow) ml.add(new THREE.Mesh(l.glow, glowMat)); g.add(md, ml); ml.visible = false; }
    const halo = k < N ? mkHalo(40, '#ffd45a', 0, MY, 3, g) : null; if (halo) halo.material.opacity = 0;
    scene.add(g); world.pillars.push({ g, md, ml, halo, k });
  }

  // ---- Hercules ----
  const H = new THREE.Group(); scene.add(H);
  const body = new THREE.Group(); H.add(body);   // yawed toward the camera (3/4 view)
  const torso = new THREE.Group(); body.add(torso); torso.add(mk(geoOf(torsoVox(), { jitter: 0.03 }).solid));
  const head = new THREE.Group(); head.position.set(0, 13, 0); torso.add(head); { const g = geoOf(headVox(), { jitter: 0.03 }).solid; head.add(mk(g)); }
  const cape = new THREE.Group(); cape.position.set(-4, 12, 0); torso.add(cape); cape.add(mk(geoOf(capeVox(), { jitter: 0.04 }).solid));
  const armG = geoOf(armVox(), { jitter: 0.03 }).solid, foreG = geoOf(foreVox(), { jitter: 0.03 }).solid;
  const mkArm = (z) => { const u = new THREE.Group(); u.position.set(0, 11, z); torso.add(u); u.add(mk(armG)); const f = new THREE.Group(); f.position.set(0, -6.5, 0); u.add(f); f.add(mk(foreG)); return { u, f }; };
  const armF = mkArm(7.5), armN = mkArm(-7.5);   // armN = far arm carrying the club (behind), armF = near arm
  const club = new THREE.Group(); club.position.set(2.5, -8, 0); armN.f.add(club); club.add(mk(geoOf(clubVox(), { jitter: 0.03 }).solid));
  const legG = geoOf(legVox(), { jitter: 0.03 }).solid; const mkLeg = (z) => { const g = new THREE.Group(); g.position.set(0, 0, z); torso.add(g); g.add(mk(legG)); return g; };
  const legN = mkLeg(3), legF = mkLeg(-3);
  // roar burst behind him
  const shock = mkHalo(70, '#fff0b8', 0, 20, -4); shock.material.opacity = 0;

  // ---- light ----
  scene.add(new THREE.HemisphereLight('#ffe0b8', '#4a3a58', 1.0));
  const key = new THREE.DirectionalLight('#fff0d0', 3.0); key.position.set(-45, 85, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 80, bottom: -30, near: 1, far: 330 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 25, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffb070', 1.7); rim.position.set(60, 35, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight('#8fa8ff', 0.55); fill.position.set(-55, 12, 45); scene.add(fill);

  // ---- sparkles (overlay) ----
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const NEV = lite ? 3 : 4, PER = lite ? 10 : 14, NB = NEV * PER;
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NB * 3), 3));
  const bm = new THREE.PointsMaterial({ size: 2.6 * pxPerUnit, sizeAttenuation: false, map: sprTex, color: '#ffe27a', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const burst = new THREE.Points(bg, bm); burst.frustumCulled = false; ov.add(burst); disposables.push(bg, bm);
  const bD = Array.from({ length: PER }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 10 + hash3(i, 2, 21) * 16, ph: 0.5 + hash3(i, 3, 21) * 0.5 }));

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.06, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 37, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const wrapX = (x, per, off) => ((((x + off) % per) + per) % per) - off;   // wrap into [-off, per-off)

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)); const any = to > from; const kin = smooth(seg(t, 0, 0.3));
    const s = any ? SPAN * lv : 0;
    // the world scrolls left as he walks right
    world.path.forEach((o, i) => { o.position.x = wrapX(i * L - s, L * NT, 62); });
    world.hills.forEach((o, i) => { o.position.x = wrapX(i * 140 - s * 0.12, 420, 190); });
    temples.forEach((o, i) => { o.position.x = wrapX(i * 150 - s * 0.22 + 30, 300, 130); });
    world.olives.forEach((o, i) => { o.position.x = wrapX(i * 40 - s * 0.6 + 8, 200, 100); o.position.y = 0; });
    // pillars + medallions
    let litEv = [];
    world.pillars.forEach((P) => { const x = HX + (P.k + 1) * SP - s; P.g.position.set(x, 0, PZ); if (!P.md) return;
      const tl = tLit(P.k); const lit = any && t >= tl; const ta = t - tl; P.md.visible = !lit || ta < 0.1; P.ml.visible = lit && ta >= 0.1; const ph = lit ? seg(ta, 0, 0.42) : 0;
      const rot = lit ? (1 - Math.pow(1 - ph, 2)) * Math.PI * 2 : 0, pop = lit ? 1 + 0.32 * Math.sin(clamp01(ta / 0.3) * Math.PI) : 1; const m = ta >= 0.1 && lit ? P.ml : P.md; m.rotation.y = rot; m.scale.setScalar(pop * MSC); m.position.y = MY + (lit ? Math.sin(clamp01(ta / 0.35) * Math.PI) * 3.5 : 0);
      P.halo.scale.setScalar(1.3); P.halo.material.opacity = lit ? 0.85 * Math.exp(-5 * Math.max(0, ta)) * seg(ta, -0.001, 0.05) : 0; P.halo.position.y = m.position.y; if (lit && ta >= 0 && ta < 0.55) litEv.push({ x, y: MY, ta, k: P.k }); });
    // Hercules: stride, plant, roar
    const stop = smooth(seg(t, c1 - 0.3, c1 + 0.02)); const fin = smooth(seg(t, c1 + 0.04, c1 + 0.42)); const ph = s * 0.34;
    const sw = Math.sin(ph) * 0.62 * (1 - stop) * (any ? 1 : 0), bob = Math.abs(Math.cos(ph)) * 1.1 * (1 - stop) * (any ? 1 : 0);
    let kick = 0; for (const e of litEv) kick = Math.max(kick, Math.exp(-10 * e.ta) * seg(e.ta, -0.001, 0.04) * (1 - fin));   // little hop each time a medallion lights
    const hop = kick * 1.3 + (fin > 0 && fin < 1 ? Math.sin(fin * Math.PI) * 2.6 : 0);
    H.position.set(HX, 12.5 + bob + hop - 8 * (1 - kin), 0); body.rotation.y = -0.38; H.scale.setScalar(1.4);
    legN.rotation.z = sw + 0.28 * fin; legF.rotation.z = -sw - 0.28 * fin; legN.position.y = legF.position.y = 0;
    torso.rotation.z = -0.1 * fin; head.rotation.z = 0.2 * fin - 0.08 * kick + Math.sin(ph * 2) * 0.02 * (1 - stop);
    // near (club) arm: club resting up on the shoulder while walking, raised overhead at the guess
    const uN = lerp(0.5 - sw * 0.2, 2.3, fin), fN = lerp(1.45, 0.3, fin); armN.u.rotation.z = uN; armN.f.rotation.z = fN; const phi = lerp(0.42, -0.9, fin); club.rotation.z = phi - (uN + fN);
    armF.u.rotation.z = lerp(-sw * 1.1 + 0.12, 1.0, fin); armF.f.rotation.z = lerp(0.35, 1.2, fin);
    cape.rotation.z = -(0.12 + 0.3 * Math.min(1, Math.abs(Math.sin(ph)) * 0.6 + 0.35) * (1 - stop)) * (any ? 1 : 0.3) - 0.2 * fin; 
    const rox = fin > 0.02 && fin < 1 ? 0 : 0; shock.position.set(HX + 0, 22, -4); shock.material.opacity = any ? 0.75 * Math.sin(seg(t, c1 + 0.05, c1 + 0.75) * Math.PI) * 0.9 : 0; shock.scale.setScalar(0.6 + 0.8 * seg(t, c1 + 0.05, c1 + 0.75) + rox);
    // sparkle bursts at the medallions that just lit
    { const a = bg.attributes.position; const ev = litEv.sort((p, q) => q.ta - p.ta).slice(0, NEV).reverse();
      for (let e = 0; e < NEV; e++) for (let i = 0; i < PER; i++) { const E = ev[e], p = bD[i]; const idx = e * PER + i; if (!E) { a.setXYZ(idx, -999, -999, 10); continue; } const k = E.ta / 0.55; const r = 4 + p.sp * k * p.ph * 1.2;
        a.setXYZ(idx, E.x + Math.cos(p.a) * r, E.y + 3 + Math.sin(p.a) * r - k * k * 6, 12); }
      a.needsUpdate = true; bm.opacity = 0.9; }
    sun.material.opacity = 0.62; 
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.95 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
