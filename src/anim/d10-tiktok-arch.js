// Dec 10 (Kytheros Day 31) Q1 answer animation: "TikTok kids'-privacy money for Trump's triumphal arch".
// Trump (affectionate voxel caricature copied from the approved Nov 22 memecoin scene) stands on Memorial Bridge in front of his planned
// white-marble triumphal arch (gold winged Liberty on top, two gold eagles, gold lions on pedestals). A big TikTok musical-note logo stands on
// the left; gold $-coins stream out of it in an arc into the archway and pile up inside. At the guess the Liberty's torch flares and Trump
// throws both arms up. Fixed geometry: the coin stream and pile follow count PROGRESS, never the value.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k; const PI = Math.PI;
export const UNIT = 'MILLION $';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Qa']]; let i = n >= 1e15 ? 3 : n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0, k = n / U[i][0], r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
  if (r >= 1000 && i < U.length - 1) { i++; r = 1; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15;

// ---------------- Trump caricature (from models-n22q1.js, approved Nov 22 Q1) ----------------
export const M = {
  skin: '#f39a52', skinD: '#d97c38', skinL: '#f8b272', pale: '#fbd7a8', blush: '#f08a60',
  hair: '#f5cf6a', hairL: '#fff0b6', hairD: '#d9a43e', brow: '#d2a04a',
  lip: '#cf6a52', lipD: '#a24a3a', teeth: '#fbf7ee', ink: '#17122b', white: '#ffffff',
  suit: '#1f2a5c', suitD: '#161f48', suitL: '#2d3b78', pants: '#1a2350', shoe: '#14101e', shirt: '#f6f3ea',
  tie: '#e2302a', tieD: '#a51d18', tieL: '#f25a48',
  gold: '#ffc21a', goldD: '#c98a0e', goldL: '#ffe17a',
  red: '#c8263a', redD: '#8e1a2a', redL: '#e04a56',
  marble: '#f3ecdc', marbleD: '#ddd2ba', marbleS: '#c9bc9e',
  grass: '#4fb53a', grassD: '#3e9a2e', grassL: '#6ccc4a', green: '#7ad85a', greenD: '#5cbc44', earth: '#5a3a2a', earthD: '#432a1e',
  win: '#ffd98a', winL: '#fff1c8', door: '#ffcf5a',
  wal: [['#7a4527', '#5a3019', '#9c6038'], ['#2b2433', '#1b1622', '#433a50'], ['#a8683a', '#7e4a24', '#c88a54'], ['#5a2a3a', '#3e1a28', '#7a3e52']],
};

const face = (cells) => { const e = new Vox(); for (const [x, y, c, z = 5] of cells) e.set(x, y, z, c); return e; };

/** Trump head. Origin = neck pivot, face toward +z (face plane z = 5, nose z = 6). Hair is its own part so it can bounce.
 * Returns { head, hair, eyes: { open, squint, wide }, mouth: { pout, o, grin } }. */
export function trumpHead() {
  const v = new Vox(), S = M.skin, SD = M.skinD, SL = M.skinL;
  v.box(-2, -1, -2, 2, 0, 1, SD);                                                       // neck
  // skull: 11 wide (x -5..5), y 1..12, z -4..5; broad jaw, rounded corners
  for (let x = -5; x <= 5; x++) for (let y = 1; y <= 12; y++) for (let z = -4; z <= 5; z++) {
    const ax = Math.abs(x);
    if (ax === 5 && (z === 5 || z === -4)) continue;
    if (y === 1 && (ax >= 4 || z === 5 && ax >= 3)) continue;                            // jaw taper
    if (y === 12 && (ax === 5 || z === 5 || z === -4)) continue;
    v.set(x, y, z, (hash3(x, y, z) < 0.05) ? SL : S);
  }
  // jowls + chin shading, a hint of double chin
  v.box(-3, 1, 5, 3, 1, 5, SD); v.set(-4, 2, 5, SD); v.set(4, 2, 5, SD); v.box(-2, 0, 3, 2, 0, 4, SD);
  for (const s of [-1, 1]) { v.set(5 * s, 2, 4, SD); v.set(5 * s, 3, 4, S); }
  // ears
  for (const s of [-1, 1]) { v.box(6 * s, 5, -1, 6 * s, 8, 1, S); v.set(6 * s, 6, 0, SD); v.set(6 * s, 7, 0, SD); }
  // pale "goggle" skin round the eyes + forehead
  for (const s of [-1, 1]) for (let x = 1; x <= 4; x++) for (let y = 5; y <= 8; y++) v.set(x * s, y, 5, M.pale);
  v.box(-4, 9, 5, 4, 10, 5, SL);
  // cheeks
  for (const s of [-1, 1]) { v.set(4 * s, 4, 5, M.blush); }
  // brows: blond, low and angled (furrowed toward the middle)
  for (const s of [-1, 1]) { v.set(4 * s, 8, 6, M.brow); v.set(3 * s, 8, 6, M.brow); v.set(2 * s, 8, 6, M.hairD); v.set(1 * s, 7, 6, M.hairD); }
  // nose: broad, slightly bulbous
  v.box(0, 4, 6, 0, 6, 6, S); v.box(-1, 4, 6, 1, 4, 6, SD); v.set(0, 5, 7, SL); v.set(0, 4, 7, SD);
  // face holes (eyes + mouth) filled by the swappable parts
  for (const s of [-1, 1]) for (const x of [2, 3]) for (const y of [5, 6]) v.set(x * s, y, 5, null);
  for (let x = -2; x <= 2; x++) for (const y of [2, 3]) v.set(x, y, 5, null);
  const I = M.ink, W = M.white, PA = M.pale, L = M.lip, LD = M.lipD;
  const both = (f) => [...f(-1), ...f(1)];
  const eyes = {
    open: face(both((s) => [[2 * s, 6, I], [3 * s, 6, I], [2 * s, 5, PA], [3 * s, 5, PA]])),            // the narrow squint
    squint: face(both((s) => [[2 * s, 6, PA], [3 * s, 6, PA], [2 * s, 5, '#9a5a34'], [3 * s, 5, '#9a5a34']])),   // happy closed squint
    wide: face(both((s) => [[2 * s, 6, I], [3 * s, 6, W], [2 * s, 5, I], [3 * s, 5, W]])),
  };
  const mouth = {
    pout: face([[-2, 3, S], [-1, 3, L], [0, 3, L], [1, 3, L], [2, 3, S], [-2, 2, S], [-1, 2, LD], [0, 2, LD], [1, 2, LD], [2, 2, S], [0, 3, L, 6], [0, 2, LD, 6], [-1, 2, L, 6], [1, 2, L, 6]]),
    o: face([[-2, 3, S], [-1, 3, L], [0, 3, L], [1, 3, L], [2, 3, S], [-2, 2, S], [-1, 2, L], [0, 2, I], [1, 2, L], [2, 2, S], [0, 1, L, 5]]),
    grin: face([[-2, 3, L], [-1, 3, M.teeth], [0, 3, M.teeth], [1, 3, M.teeth], [2, 3, L], [-2, 2, LD], [-1, 2, L], [0, 2, L], [1, 2, L], [2, 2, LD]]),
  };

  // ---- the hair: a smooth blond helmet swept back on the sides, a tall wave over the brow that rises on his right
  // (viewer's left) and sweeps down across to his left temple. Shading by height (light on top, darker underneath),
  // and a few comb lines on top that show the sweep.
  const h = new Vox(), H = M.hair, HL = M.hairL, HD = M.hairD, HDD = '#b8862f';
  const sh = (x, y, z, top) => { if (top) return ((x - z + 40) % 4 === 0) ? H : HL; return y <= 9 ? HD : y >= 13 ? H : (hash3(x, y, z) < 0.1 ? HL : H); };
  for (let x = -6; x <= 6; x++) for (let y = 4; y <= 14; y++) for (let z = -5; z <= 4; z++) {
    const ax = Math.abs(x);
    const inSkull = ax <= 5 && y <= 12 && z >= -4 && z <= 5;
    if (inSkull) continue;
    if (y === 14 && (ax >= 6 || z <= -5 || (ax === 5 && (z === 4 || z === -4)))) continue;
    if (ax === 6 && (y < 8 || y > 13 || z > 2 || (y === 13 && (z <= -5 || z >= 2)))) continue;
    if (z === -5 && (y < 4 || (ax === 6 && y < 9))) continue;
    if (y < 8 && z > -5) continue;
    h.set(x, y, z, sh(x, y, z, y === 14));
  }
  for (const s2 of [-1, 1]) for (let y = 9; y <= 11; y++) for (let z = -4; z <= 0; z++) h.set(7 * s2, y, z, y === 9 ? HD : H);   // the side puff behind the ears
  for (let x = -5; x <= 5; x++) h.set(x, 3, -5, HDD);
  // the wave (front, z 5..7)
  for (let x = -6; x <= 6; x++) {
    const top = x <= -1 ? 16 : x <= 2 ? 15 : x <= 4 ? 14 : 13;
    const bot = x <= -3 ? 12 : x <= 1 ? 11 : x <= 4 ? 10 : 9;
    for (let y = bot; y <= top; y++) for (const z of [5, 6]) { if (Math.abs(x) === 6 && z === 6) continue; h.set(x, y, z, y === top ? HL : y === bot ? HD : H); }
    if (Math.abs(x) <= 5) { h.set(x, top - 1, 7, HL); h.set(x, top - 2, 7, x <= 0 ? H : HD); }      // the lip of the wave overhangs the brow
    for (let y = 14; y <= top; y++) for (let z = 1; z <= 4; z++) if (Math.abs(x) <= 5 && y > 14 - (4 - z) * 0) h.set(x, y, z, y === top ? HL : H);   // the wave's volume runs back over the top
  }
  for (let x = -5; x <= 0; x++) h.set(x, 17, 6, x === -5 || x === 0 ? null : HL);                  // crest
  for (let x = -6; x <= -1; x++) h.set(x, 16, 7, null);
  return { head: v, hair: h, eyes, mouth };
}

/** Trump body. Origin = neck pivot (head sits on top). Torso y -15..-1, legs to y -23 (shoe soles).
 * Returns { body, upper, fore } where upper/fore are one arm's parts (pivot = shoulder / elbow, hanging down -y, thumb +z). */
export function trumpBody() {
  const v = new Vox(), S = M.suit, SD = M.suitD, SL = M.suitL;
  for (let x = -7; x <= 7; x++) for (let y = -15; y <= -1; y++) for (let z = -3; z <= 3; z++) {
    const ax = Math.abs(x); if (y === -1 && (ax >= 6 || Math.abs(z) === 3)) continue; if (y === -2 && ax === 7 && Math.abs(z) === 3) continue;
    v.set(x, y, z, S);
  }
  for (let x = -5; x <= 5; x++) for (let y = -13; y <= -6; y++) v.set(x, y, 4, S);        // a bit of belly
  for (let x = -3; x <= 3; x++) for (let y = -12; y <= -7; y++) v.set(x, y, 5, S);
  // shirt V + collar
  for (let y = -6; y <= -1; y++) { const w = Math.floor((y + 7) / 2); for (let x = -w; x <= w; x++) v.set(x, y, y >= -5 ? 4 : 5, M.shirt); }
  v.set(-2, -1, 4, M.shirt); v.set(2, -1, 4, M.shirt);
  // lapels
  for (let y = -9; y <= -2; y++) { const w = Math.floor((y + 9) / 2) + 1; for (const s of [-1, 1]) { const x = s * (w + 1); if (Math.abs(x) <= 6) v.set(x, y, y >= -5 ? 4 : 5, SL); } }
  // the long red tie: knot at the collar, hangs past the jacket to the belt line and beyond
  const front = (y) => (y <= -6 && y >= -13 ? 6 : y <= -5 ? 5 : 5);
  v.box(-1, -2, 5, 1, -2, 5, M.tieD); v.set(0, -3, 5, M.tie);
  for (let y = -17; y <= -3; y++) { const z = y >= -5 ? 5 : y >= -13 ? (y >= -12 && y <= -7 ? 6 : 5) : 5; const zz = y < -13 ? 5 : z;
    const w = y <= -5 ? 1 : 0; for (let x = -w; x <= w; x++) v.set(x, y, zz + (y >= -12 && y <= -7 ? 0 : 0), x === 1 ? M.tieD : (y % 3 === 0 && x === -1 ? M.tieL : M.tie)); }
  v.set(0, -18, 5, M.tieD); v.box(-1, -17, 5, 1, -17, 5, M.tieD);
  // flag pin on his left lapel (+x)
  v.set(4, -4, 5, M.red); v.set(5, -4, 5, M.white); v.set(4, -3, 5, '#3a5bd8'); v.set(5, -3, 5, M.red);
  // buttons + hem
  for (const y of [-10, -13]) v.set(2, y, 6, SD);
  for (let x = -7; x <= 7; x++) v.set(x, -15, 4, SD);
  for (let x = -6; x <= 6; x++) for (let z = -3; z <= 4; z++) v.set(x, -15, z, (z === 4) ? SD : S);
  // legs + shoes
  for (const s of [-1, 1]) {
    v.box(s * 1, -22, -2, s * 5, -16, 2, M.pants); v.box(s * 1, -22, 2, s * 1, -16, 2, M.suitD);
    v.box(s * 1, -24, -2, s * 5, -23, 4, M.shoe); v.box(s * 2, -23, 4, s * 4, -23, 4, '#2a2238');
  }
  // arm parts
  const upper = new Vox(); upper.box(-1, -7, -2, 2, 0, 1, S); upper.box(-1, -7, 2, 2, -1, 2, SL); upper.set(-1, 0, -2, null); upper.set(2, 0, 1, null);
  const fore = new Vox(); fore.box(-1, -5, -2, 2, 0, 1, S); fore.box(-1, -6, -2, 2, -6, 1, M.shirt);
  fore.box(-1, -9, -1, 1, -7, 1, M.skin); fore.box(-1, -9, -1, -1, -7, 1, M.skinD); fore.box(0, -9, 2, 0, -8, 4, M.skin); fore.set(0, -8, 4, M.skinL); fore.set(0, -9, 4, M.skinD);   // fist + thumb (+z)
  return { body: v, upper, fore };
}

// ---------------- palette ----------------
const ST = '#f1ead8', ST_L = '#faf6ea', ST_D = '#ddd3bb', ST_S = '#c8bda3', NICHE = '#b9ad92', NICHE_D = '#9d9078';
const AU = '#e9b32c', AU_L = '#ffdf6e', AU_D = '#b8861a', AU_DD = '#8e6410';
const ROAD = '#7b766a', ROAD_D = '#6c675c', WALK = '#b3ac99', WALK_D = '#9f9886', LANE = '#e8bf36', CURB = '#5f5a4f', JOINT = '#666155';
const TREE = ['#3f8a3a', '#4a9a40', '#357a34', '#55a648'], TRUNK = '#5a3e26';
const TT_C = '#25f4ee', TT_R = '#fe2c55', TT_K = '#0d0d12';

// pixel-map helper: rows top -> bottom; chars mapped by `pal`; returns a Vox extruded z0..z1 (in map coords, x from 0)
function fromMap(rows, pal, z0 = 0, z1 = 0, dx = 0, dy = 0) {
  const v = new Vox(); const H = rows.length;
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) for (let z = z0; z <= z1; z++) v.set(i + dx, H - 1 - j + dy, z, c); } });
  return v;
}
const centred = (rows) => { const W = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(W, '.')); };

// ---------------- the triumphal arch (local: centred x 0, front face +z, base y 0) ----------------
const ARCH = { hw: 23, hd: 9, open: 9, spring: 22, bodyTop: 40, entTop: 47, attTop: 55 };
function archVox() {
  const v = new Vox(); const A = ARCH; const F = A.hd;   // front face z = F
  const stone = (x, y, z) => (hash3(x, y, z) < 0.08 ? ST_L : hash3(x, y, z + 7) < 0.06 ? ST_D : ST);
  // stepped plinth
  for (let s = 0; s < 3; s++) { const e = 3 - s; for (let x = -A.hw - e; x <= A.hw + e; x++) for (let z = -A.hd - e; z <= A.hd + e; z++) v.set(x, s, z, s === 2 ? ST_L : ST_D); }
  // body
  const inOpen = (x, y) => { const ax = Math.abs(x); if (ax > A.open) return false; if (y <= A.spring) return true; const dy = y - A.spring; return ax * ax + dy * dy <= (A.open + 0.4) ** 2; };
  for (let x = -A.hw; x <= A.hw; x++) for (let y = 3; y <= A.bodyTop; y++) for (let z = -A.hd; z <= A.hd; z++) {
    if (inOpen(x, y)) continue;
    let c = stone(x, y, z);
    // archivolts: two stepped rings around the opening on the front and back faces
    if (Math.abs(z) >= F - 1 && y >= A.spring - 1) {
      const ax = Math.abs(x), dy = y - A.spring; const r = Math.hypot(ax, dy);
      if (r > A.open + 0.4 && r < A.open + 2.2) c = ST_L; else if (r >= A.open + 2.2 && r < A.open + 3.2) c = ST_D;
    }
    // horizontal courses
    if ((y - 3) % 6 === 5 && Math.abs(z) === F) c = ST_D;
    v.set(x, y, z, c);
  }
  // pier base blocks (slightly projecting) + mid cornice under the niches
  for (const s of [-1, 1]) {
    for (let x = s * (A.open + 1); Math.abs(x) <= A.hw + 1; x += s) for (let z = -A.hd - 1; z <= A.hd + 1; z++) for (let y = 3; y <= 9; y++) v.set(x, y, z, y === 9 ? ST_L : stone(x, y, z));
    for (let x = s * (A.open + 1); Math.abs(x) <= A.hw + 1; x += s) for (let z = -A.hd - 1; z <= A.hd + 1; z++) v.set(x, 10, z, ST_D);
  }
  // blind arched niches on the front of each pier
  for (const s of [-1, 1]) {
    const cx = s * 16.5;
    for (let x = Math.round(cx - 5); x <= Math.round(cx + 5); x++) for (let y = 12; y <= 30; y++) {
      const ax = Math.abs(x - cx); if (ax > 4.5) continue;
      if (y > 25 && ax * ax + (y - 25) ** 2 > 4.6 ** 2) continue;
      const frame = ax > 3.5 || (y > 25 && ax * ax + (y - 25) ** 2 > 3.4 ** 2) || y === 12;
      for (const z of [F, F - 1]) v.set(x, y, z, frame ? (z === F ? ST_L : ST_D) : (z === F ? NICHE : NICHE_D));
      if (!frame) v.set(x, y, F - 2, NICHE_D);
    }
    // keystone on the niche arch
    v.set(Math.round(cx), 30, F + 1, ST_L); v.set(Math.round(cx), 29, F + 1, ST);
    // impost blocks at the niche springing
    for (const q of [-1, 1]) { v.box(Math.round(cx + q * 5), 24, F, Math.round(cx + q * 6), 25, F + 1, ST_L); }
  }
  // gold spandrel ornaments beside the main arch crown
  for (const s of [-1, 1]) { const x0 = s * 11; v.set(x0, 31, F + 1, AU); v.set(x0 + s, 32, F + 1, AU_L); v.set(x0 - s, 30, F + 1, AU_D); v.set(x0, 33, F + 1, AU); v.set(x0 + s * 2, 31, F + 1, AU_D); }
  // main keystone
  v.box(-1, 31, F, 1, 33, F + 1, ST_L); v.set(0, 32, F + 1, ST);
  // entablature: projecting, dentil band, cornice
  for (let x = -A.hw - 2; x <= A.hw + 2; x++) for (let z = -A.hd - 2; z <= A.hd + 2; z++) for (let y = A.bodyTop + 1; y <= A.entTop; y++) {
    let c = stone(x, y, z);
    if (y === A.bodyTop + 1) c = ST_D;
    if (y === A.bodyTop + 3 && Math.abs(z) >= A.hd + 1 && x % 2 === 0) c = ST_S;      // dentils
    if (y >= A.entTop - 1) c = y === A.entTop ? ST_L : ST_D;
    v.set(x, y, z, c);
  }
  // attic storey with the gold inscription panel and gold scrollwork side panels
  for (let x = -A.hw; x <= A.hw; x++) for (let z = -A.hd - 1; z <= A.hd + 1; z++) for (let y = A.entTop + 1; y <= A.attTop; y++) v.set(x, y, z, stone(x, y, z));
  const FZ = A.hd + 1;
  for (let x = -10; x <= 10; x++) for (let y = A.entTop + 2; y <= A.attTop - 1; y++) {
    const edge = Math.abs(x) === 10 || y === A.entTop + 2 || y === A.attTop - 1; v.set(x, y, FZ, edge ? AU_D : ST);
  }
  // gold "inscription": rows of small gold glyph blocks (illegible at phone size, reads as gold lettering)
  for (let x = -8; x <= 8; x++) { const g = hash3(x, 3, 1); if (g < 0.78) v.set(x, A.entTop + 4, FZ + 1, g < 0.3 ? AU_L : AU); if (hash3(x, 5, 2) < 0.6) v.set(x, A.entTop + 5, FZ + 1, AU); }
  for (const s of [-1, 1]) for (let x = 13; x <= 20; x++) for (let y = A.entTop + 2; y <= A.attTop - 1; y++) {
    const edge = x === 13 || x === 20 || y === A.entTop + 2 || y === A.attTop - 1; const scroll = !edge && ((x + y) % 3 === 0);
    v.set(s * x, y, FZ, edge ? ST_D : scroll ? AU : ST);
  }
  // roof balustrade
  for (let x = -A.hw - 1; x <= A.hw + 1; x++) for (let z = -A.hd - 1; z <= A.hd + 1; z++) { v.set(x, A.attTop + 1, z, ST_L); if (Math.abs(z) === A.hd + 1 || Math.abs(x) === A.hw + 1) if (x % 2 === 0 || Math.abs(x) === A.hw + 1) v.set(x, A.attTop + 2, z, ST); }
  return v;
}

// ---------------- gold winged Liberty (Lady-Liberty-like: rayed crown, raised torch, broad wings) ----------------
const LIB = centred([
  '.......................................f.......................',
  '......................................fff......................',
  '......................................fFf......................',
  '.....d#.......................tt.....fffFf............#w.......',
  '.....od#......................oo....fffFffff.........#w#.......',
  '.....wod#.................tt..oo..ttffffffff........#www.......',
  '.....wwodw#...............oo..oo..oo.ffffff.......#wwwww.......',
  '......wwodww#.........tt..oo..oo..oooooooooo....#wwwwww........',
  '......wwowdww#........oo..oo..oo..oooooooooo...#wwwwwww........',
  '.......wwodwwww#.......oo.oo..oo..oo.oooooo..##wwwwwww.........',
  '.......#wwodwwww#......oo..oo.oo.oo..owwww..#w#wwwwww#.........',
  '......#wwwwodwwww#......oo.oo.oo.oo.oowwww.#ww#wwwwwww#........',
  '......dwwwwwodwwww#.....oo.oo.oo.oo.oowwww#www#wwwwwwww........',
  '......wdwwwwwodwwww#.....oooooooooooo.wwww#www#wwwwwwww........',
  '........ddwwwwodwwww#....ooooooooooo..oooo#ww##wwwwdw..........',
  '........#wdwwwwodwwww#....hhhhhhhhh...oooo####wwwwdw#..........',
  '........wwwdwwwwodwwww#...hhhhhhhhh...ooooddwwwwwdwww..........',
  '.......#wwwwdwwwwodwwww#..hhhhhhhhh..#oooodwwwwwdwwww#.........',
  '.......wwwwwwdwwwwodwwww#hhhkhhhkhhh#doooodwwwwdwwwwww.........',
  '.........dwwwwdwwwwowwww#hhhhhghhhhh#doooodwwwdwwwww...........',
  '..........ddwwwddwwwowwww#hhhhhhhhh#doooodwwddwwwdw............',
  '..........wwdwwwwdwwodwwwwhhhggghhhwdoooodwdwwwwdww............',
  '.........#wwwddwwwdwwodwwww#hhhhh#wdoooooddwwwddwww#...........',
  '.........wwwwwwddwwdwwodwww#hhhhh#doooooodwwddwwwwww...........',
  '..............wwwdwwddwodwwwhhhhhwdooooodwwdwww................',
  '...............wwwddwwdwoooohhhhhoooooodwddwww.................',
  '...............wwwwwddwwwwoooooooooooddddwwwww.................',
  '................wwwwwwwwwwooooooooooowdwwwwww..................',
  '....................wwwwwwooooooooooodww.......................',
  '...................wwwwwwwoooooooooowww........................',
  '...................wwwwwwoooooooooooww.........................',
  '..................wwwww..ooooooooooo...........................',
  '..................wwwww..ooooooooooo...........................',
  '................ooooooo..ooooooooooo...........................',
  '................ohhhhho..ooooooooooo...........................',
  '................ohdhdho..ooooooooooo...........................',
  '................ohdhdho.#ooo#ooo#ooo#..........................',
  '................ohdhdho.#ooo#ooo#ooo#..........................',
  '................ohdhdho.#ooo#ooo#ooo#..........................',
  '................ohdhdho.#ooo#ooo#ooo#..........................',
  '................ohhhhho.#ooo#ooo#ooo#..........................',
  '................ooooooo#oooo#ooo#oooo#.........................',
  '.......................#oooo#ooo#oooo#.........................',
  '.......................#oooo#ooo#oooo#.........................',
  '.......................#oooo#ooo#oooo#.........................',
  '.......................#oooo#ooo#oooo#.........................',
  '.......................#ooo#ooooo#ooo#.........................',
  '.......................#ooo#ooooo#ooo#.........................',
  '......................o#ooo#ooooo#ooo#o........................',
  '......................o#ooo#ooooo#ooo#o........................',
  '......................#oooo#ooooo#oooo#........................',
  '......................#oooo#ooooo#oooo#........................',
  '.....................o#oooo#ooooo#oooo#o.......................',
  '.....................o#oooo#ooooo#oooo#o.......................',
  '....................oo#oooo#ooooo#oooo#oo......................',
  '...................ooooooooooooooooooooooo.....................',
  '...................ooooooooooooooooooooooo.....................',
]);
function libertyVox() {
  const W = LIB[0].length;
  const v = fromMap(LIB, { o: AU_L, w: AU, '#': AU_DD, d: AU_D, r: '#fffbe6', t: '#fffbe6', f: '#ffb02e', F: '#fff1a8', h: '#fff0b0', k: '#6b4a0a', g: '#c9971f' }, 0, 2);
  // wings sit behind the figure: cells well off-centre in the upper part (wings + their feather lines) move back 2 voxels
  const out = new Vox(); const H = LIB.length; for (const c of v.m.values()) { const x = c.x - Math.floor(W / 2); const wing = Math.abs(x) >= 9 && c.y >= H - 36 && c.y <= H - 12; out.set(x, c.y, c.z - 1 - (wing ? 2 : 0), c.hex, c.glow); } return out;
}
function pedestalVox() { const v = new Vox(); v.box(-4, 0, -3, 4, 1, 3, ST_L); v.box(-3, 2, -2, 3, 4, 2, ST); v.box(-4, 5, -3, 4, 5, 3, ST_L); return v; }

// ---------------- gold eagle, wings spread ----------------
const EAGLE = centred([
  'w.......................w',
  'www...................www',
  '##www...............www##',
  '####www....hhhh...www####',
  '#####wwww..hhehbwwww#####',
  '...####www.hhhhwww####...',
  '...######wwhhhww######...',
  '.....#####wwwww#####.....',
  '........###www###........',
  '........###www###........',
  '..........wwwww..........',
  '..........w###w..........',
  '...........###...........',
  '...........###...........',
  '.........................',
]);
function eagleVox() { const W = EAGLE[0].length; const v = fromMap(EAGLE, { w: AU, '#': AU_D, h: '#fbf8ee', b: '#ffc23a', e: '#2a1c06' }, 0, 1); const out = new Vox(); for (const c of v.m.values()) out.set(c.x - Math.floor(W / 2), c.y, c.z, c.hex); 
  // beak
  out.set(2, EAGLE.length - 4, 1, '#f2c23a'); return out; }

// ---------------- gold lion, seated, on a white pedestal ----------------
const LION = centred([
  '..............mmmmmmmmm...',
  '..............mmmmmmmmm...',
  '............mmmmmmmmmmmmm.',
  '............mmmmmhmmmmmmmm',
  '...........mmmmmmmmhhhmmm.',
  '...........mmmmmmmhhhhhmmm',
  '...ddd.....mmmmmmhheehhhmm',
  '...ddd.....mmmmmmhhhhhhhmm',
  '...b.......mmmmmmhhhhccxxm',
  '..b...bbbbbmmmmmmmhhhccccm',
  '..b.bbbbbbbbbmmmmmmhhcxccm',
  '..b.bbbbbbbbbmmmmmmmmmmm..',
  '..bbbbbbbbbbbmmmmmmmmmmm..',
  '...bbbbbbbbbbmmmmmmmmmmm..',
  '...bbbbbbbbbbbbbbmmmo.....',
  '..bbbbbbbbbbbbbbbbmoo.....',
  '...bbbbbbbbbbbbbbbooo.....',
  '...bbbbbbbbbbbbbbbooo.....',
  '...bbbbbbbbbbbbbbbooo.....',
  '...bbbbbbbbbbbbbbbooo.....',
  '...bccccccbbbbcccccccc....',
  '....cccccc....cccccccc....',
  'PPPPPPPPPPPPPPPPPPPPPPPPPP',
  'PPPPPPPPPPPPPPPPPPPPPPPPPP',
  'SSSSSSSSSSSSSSSSSSSSSSSSSS',
  'SSSSSSSSSSSSSSSSSSSSSSSSSS',
  'SSSSSSSSSSSSSSSSSSSSSSSSSS',
]);
function lionVox(mirror = false) { const W = LION[0].length; const rows = mirror ? LION.map((r) => r.split('').reverse().join('')) : LION; const v = fromMap(rows, { m: AU_D, h: AU_L, b: AU, d: AU_DD, k: '#5a3a08', e: '#2a1c06', p: ST_D, P: ST_L, c: '#ffe9a0', x: '#3a2406', s: ST, S: ST_S }, 0, 5); const out = new Vox(); for (const c of v.m.values()) out.set(c.x - Math.floor(W / 2), c.y, c.z - 2, c.hex); return out; }

// ---------------- TikTok musical-note logo (black note, cyan copy offset up-left, red copy offset down-right) ----------------
const TIKTOK = centred([
  '..............####..........',
  '..............#####.........',
  '..............######........',
  '..............#######.......',
  '..............########......',
  '..............#########.....',
  '..............####..#####...',
  '..............####....####..',
  '..............####.....###..',
  '..............####......##..',
  '..............####......##..',
  '..............####..........',
  '..............####..........',
  '.........#########..........',
  '......#############.........',
  '.....######...######........',
  '....#####.......#####.......',
  '....####.........####.......',
  '....####.........####.......',
  '....####.........####.......',
  '....#####.......#####.......',
  '.....######...######........',
  '......#############.........',
  '.........#########..........',
]);
function tiktokVox() {
  const W = TIKTOK[0].length, H = TIKTOK.length; const v = new Vox();
  const put = (dx, dy, dz0, dz1, col) => TIKTOK.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') for (let z = dz0; z <= dz1; z++) v.set(i + dx - Math.floor(W / 2), H - 1 - j + dy, z, col); });
  put(-1, 1, -3, -2, TT_C); put(1, -1, -3, -2, TT_R); put(0, 0, -1, 2, TT_K);
  return v;
}
function plinthVox(hw = 9) { const v = new Vox(); for (let x = -hw; x <= hw; x++) for (let z = -5; z <= 5; z++) { v.set(x, 0, z, ST_D); v.set(x, 1, z, ST); } for (let x = -hw + 1; x <= hw - 1; x++) for (let z = -4; z <= 4; z++) v.set(x, 2, z, ST_L); return v; }

// ---------------- gold coin with a $ (faces +z) ----------------
function coinVox(r = 4) {   // bright gold coin facing +z, darker rim, bold $ in the middle
  const v = new Vox(); const DK = '#9a6410';
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d = Math.hypot(x, y); if (d > r + 0.45) continue; const rim = d > r - 1.05;
    for (let z = 0; z <= 1; z++) v.set(x, y, z, rim ? (z ? AU_D : AU_DD) : (z ? (x - y > 1 ? AU_L : '#ffd24a') : AU)); }
  const D = [[-1, 3], [0, 3], [1, 3], [-2, 2], [-1, 2], [0, 1], [1, 0], [2, -1], [1, -2], [0, -2], [-1, -2], [-2, -1], [0, 4], [0, -3], [0, -4], [0, 2], [0, 0], [0, -1]];
  for (const [x, y] of D) if (Math.hypot(x, y) <= r - 0.6) v.set(x, y, 1, DK);
  return v;
}
function billVox() {   // green dollar bill facing +z, cream border, pale portrait oval
  const v = new Vox();
  for (let x = -6; x <= 6; x++) for (let y = -3; y <= 3; y++) { const edge = Math.abs(x) === 6 || Math.abs(y) === 3;
    v.set(x, y, 0, '#2f7d3a'); v.set(x, y, 1, edge ? '#d9f0c8' : '#5cc46a'); }
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if ((x / 1.6) ** 2 + (y / 2.1) ** 2 <= 1) v.set(x, y, 1, '#bfe8a8');
  v.set(0, 0, 1, '#8fd07e'); v.set(-5, 2, 1, '#e9f8dc'); v.set(5, -2, 1, '#e9f8dc');
  return v;
}

// ---------------- Memorial Bridge deck + tree lines + distant Lincoln Memorial (seen through the arch) ----------------
function groundVox() {
  const v = new Vox();
  for (let x = -120; x <= 120; x++) for (let z = -60; z <= 400; z++) for (let y = -3; y <= -1; y++) {
    let c = y < -1 ? '#6e6858' : ROAD;
    if (y === -1) {
      const ax = Math.abs(x);
      if (hash3(x, z, 2) < 0.10) c = ROAD_D;
      // Memorial Bridge: asphalt roadway, raised granite sidewalks along both sides, double yellow centre line toward the arch, dashed lane lines
      if (ax > 36) c = (((z % 10) + 10) % 10 === 0) ? WALK_D : WALK;          // sidewalk slabs
      if (ax === 36) c = CURB;                                                  // curb line
      if (ax >= 50) c = (((z % 10) + 10) % 10 === 0) ? '#8f8876' : '#a39c89';   // outer parapet strip, a touch darker
      if (((z % 40) + 40) % 40 === 0 && ax <= 35) c = JOINT;                     // expansion joints across the roadway
      if (x === -1 || x === 1) if (((z % 40) + 40) % 40 !== 0) c = LANE;
      if ((x === -18 || x === 18) && ((z % 16) + 16) % 16 < 8) c = '#e9e4d2';
    }
    v.set(x, y, z, c);
  }
  return v;
}
function treeVox(h = 14, s = 1) {
  const v = new Vox(); for (let y = 0; y < 4 * s; y++) v.box(0, y, 0, 0, y, 0, TRUNK);
  const cy = 4 * s + h * 0.45;
  for (let x = -Math.ceil(h * 0.5); x <= Math.ceil(h * 0.5); x++) for (let y = Math.floor(4 * s); y <= Math.ceil(4 * s + h); y++) for (let z = -Math.ceil(h * 0.45); z <= Math.ceil(h * 0.45); z++) {
    const d = ((x) / (h * 0.5)) ** 2 + ((y - cy) / (h * 0.55)) ** 2 + (z / (h * 0.45)) ** 2; if (d > 1) continue;
    v.set(x, y, z, TREE[Math.floor(hash3(x, y, z) * 4)]);
  }
  return v;
}
function lincolnVox() {   // tiny white Greek temple with columns and low pediment, seen through the archway
  const v = new Vox(); const W = '#f4f0e4', WD = '#d8d2c0';
  v.box(-8, 0, -3, 8, 1, 3, WD); v.box(-7, 2, -2, 7, 2, 2, W);
  for (let x = -6; x <= 6; x += 2) v.box(x, 3, 2, x, 8, 2, W);
  v.box(-7, 3, -2, 7, 8, 1, WD);
  v.box(-8, 9, -3, 8, 10, 3, W);
  for (let y = 11; y <= 13; y++) { const e = 8 - (y - 11) * 3; v.box(-e, y, -2, e, y, 2, y === 13 ? WD : W); }
  return v;
}

const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

// layout (design units; ground top y = 0)
const AS = 0.62, TY = 23;
const TXS = 5;            // camera target x: slides the whole scene left so the right lion clears the stage edge
const LS = 0.63;          // Liberty statue scale (keeps crown + torch below the gold count)        // arch group scale, camera target height
const AX = 17, AZ = -8;            // arch centre (local to the scaled set)
const AWX = AX + 4, AWZ = AZ * AS;   // arch centre in world units
const TX = -25, TZ = -4;            // TikTok logo centre x/z (kept inside the phone-stage left edge)
const TRX = -12, TRZ = 28;          // Trump (stands right of the TikTok note, left of the archway)
const NPILE = 18, NFLY = 10;   // pile: 3 stacks x 6 coins lying flat (fixed)

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.6 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? 1 - (1 - seg(t, c0, c1)) ** 1.8 : 0;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.5 }); disposables.push(mat);
  const goldMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.65, envMapIntensity: 1.0 }); disposables.push(goldMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, { cast = true, recv = true, m = mat } = {}) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };

  const halfW = Math.max(44, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const dir = new THREE.Vector3(0, 0.22, 1).normalize();

  // ---- sky backdrop pinned to the screen: blue sky fading to transparent at the top (site stars show) ----
  const pins = new THREE.Group(); scene.add(pins);
  const bb = new THREE.Group(); bb.quaternion.copy(cam.quaternion); bb.position.copy(dir).multiplyScalar(-170); pins.add(bb);
  { const n = 128, d = new Uint8Array(n * 4); const top = new THREE.Color('#3f86d8'), bot = new THREE.Color('#b9dcf6'); for (let i = 0; i < n; i++) { const y = lerp(-70, 70, i / (n - 1)); const c = top.clone().lerp(bot, clamp01((28 - y) / 60));
      d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = Math.round(255 * (1 - smooth(seg(y, 14, 46))) * 0.97); }
    const tx = new THREE.DataTexture(d, 1, n); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; tx.magFilter = THREE.LinearFilter; disposables.push(tx);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 140), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); sky.position.set(0, 0, -40); bb.add(sky); disposables.push(sky.geometry, sky.material); }

  const world = new THREE.Group(); scene.add(world);
  const set = new THREE.Group(); set.scale.setScalar(AS); set.position.set(AX * (1 - AS) - 1, 0, 0); world.add(set);   // arch + lions + Lincoln, scaled to fit under the counter
  add(world, geoOf(groundVox(), { jitter: 0.03 }), { cast: false });
  // tree lines behind, far and near
  const treeSpots = [[-76, -36, 16], [-64, -42, 20], [-52, -40, 14], [50, -36, 16], [62, -40, 20], [74, -35, 15], [-80, -30, 13], [84, -30, 13]];
  for (const [x, z, h] of treeSpots) { const o = add(world, geoOf(treeVox(h), { jitter: 0.05 }), { cast: false }); o.position.set(x, 0, z); }
  const lin = add(set, geoOf(lincolnVox(), { jitter: 0.02 })); lin.position.set(AX, 0, AZ - 30);

  // arch
  const arch = add(set, geoOf(archVox(), { jitter: 0.025 })); arch.position.set(AX, 0, AZ);
  const A = ARCH;
  const ped = add(set, geoOf(pedestalVox(), { jitter: 0.02 })); ped.position.set(AX, A.attTop + 3, AZ);
  const lib = add(set, geoOf(libertyVox(), { jitter: 0.02 }), { m: goldMat }); lib.position.set(AX, A.attTop + 9, AZ); lib.scale.setScalar(LS);
  for (const s of [-1, 1]) { const e = add(set, geoOf(eagleVox(), { jitter: 0.02 }), { m: goldMat }); e.position.set(AX + s * 20, A.attTop + 0.5, AZ + 3); e.scale.setScalar(0.78); }
  for (const s of [-1, 1]) { const l = add(set, geoOf(lionVox(s > 0), { jitter: 0.02 })); l.position.set(AX + s * (s > 0 ? 27 : 31), 0, AZ + 13); l.scale.setScalar(1.15); }   // side-profile seated lions, both facing the arch

  // TikTok logo on a plinth
  const tpl = add(world, geoOf(plinthVox(10), { jitter: 0.02 })); tpl.position.set(TX, 0, TZ);
  const tt = new THREE.Group(); world.add(tt); tt.position.set(TX, 3, TZ);
  add(tt, geoOf(tiktokVox(), { jitter: 0.01 }));

  // Trump
  const TS = 0.72;
  const tr = new THREE.Group(); world.add(tr); tr.position.set(TRX, 24.5 * TS, TRZ); tr.scale.setScalar(TS); tr.rotation.y = 0.25;
  const TB = trumpBody(); add(tr, geoOf(TB.body, { jitter: 0.02 }));
  const headG = new THREE.Group(); headG.scale.setScalar(1.12); tr.add(headG);
  const TH = trumpHead(); add(headG, geoOf(TH.head, { jitter: 0.02 }));
  const hairG = new THREE.Group(); hairG.position.set(0, 10, -1); headG.add(hairG); add(hairG, geoOf(TH.hair, { jitter: 0.02 }), {}).position.set(0, -10, 1);
  const part = (v) => { const o = add(headG, geoOf(v, { jitter: 0.01 })); o.visible = false; return o; };
  const eyes = Object.fromEntries(Object.entries(TH.eyes).map(([k, v]) => [k, part(v)]));
  const mouths = Object.fromEntries(Object.entries(TH.mouth).map(([k, v]) => [k, part(v)]));
  const show = (set, key) => { for (const k in set) set[k].visible = k === key; };
  const arm = (s) => { const up = new THREE.Group(); up.position.set(8.5 * s - 0.5, -2, 0); tr.add(up); add(up, geoOf(TB.upper, { jitter: 0.02 }));
    const fo = new THREE.Group(); fo.position.set(0, -7, 0); up.add(fo); add(fo, geoOf(TB.fore, { jitter: 0.02 })); return { up, fo }; };
  const armR = arm(-1), armL = arm(1);

  // coins: flying stream + pile in the archway (fixed counts)
  const coinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, emissive: new THREE.Color('#6a4400'), emissiveIntensity: 0.35, envMapIntensity: 0.9 }); disposables.push(coinMat);
  const coinGeo = geoOf(coinVox(4), { jitter: 0.02, center: [0, 0, 1] });
  const billGeo = geoOf(billVox(), { jitter: 0.02, center: [0, 0, 1] });
  const fly = Array.from({ length: NFLY }, (_, i) => { const bill = i % 3 === 1; const g = add(world, bill ? billGeo : coinGeo, { m: bill ? mat : coinMat }); g.userData = { bill, ph: hash3(i, 9, 2) }; return g; });
  const pile = Array.from({ length: NPILE }, (_, i) => { const g = add(world, coinGeo, { m: coinMat }); g.userData = { i }; return g; });

  // lights
  scene.add(new THREE.HemisphereLight('#dfeeff', '#6a6450', 1.0));
  const key = new THREE.DirectionalLight('#fff1d8', 2.6); key.position.set(-50, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 100, bottom: -40, near: 1, far: 400 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', 0.6); fill.position.set(60, 30, 50); scene.add(fill);

  // torch halo
  const glowTex = gradTex([[0, 0.7], [0.45, 0.25], [1, 0]]); disposables.push(glowTex);
  const torchHalo = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffe08a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  torchHalo.position.set(AWX + 5.5 * AS, (A.attTop + 9 + 33) * AS, AWZ + 4); scene.add(torchHalo); disposables.push(torchHalo.geometry, torchHalo.material);

  // sparkles
  const pxPerUnit = CH / (2 * halfH);
  const sprTex = gradTex([[0, 1], [1, 0]], 64); disposables.push(sprTex);
  const NF = lite ? 18 : 30; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3));
  const bm = new THREE.PointsMaterial({ size: 1.8 * pxPerUnit, sizeAttenuation: false, map: sprTex, color: '#ffe27a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const burst = new THREE.Points(bg, bm); burst.frustumCulled = false; ov.add(burst); disposables.push(bg, bm);
  const bD = Array.from({ length: NF }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 10 + hash3(i, 2, 21) * 26, ph: hash3(i, 3, 21) }));

  const target = new THREE.Vector3(0, 0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // coin flight path: quadratic bezier from the TikTok note to the archway floor
  const P0 = new THREE.Vector3(TX + 5, 24, TZ + 6), P1 = new THREE.Vector3(-12, 52, 12), P2 = new THREE.Vector3(AWX, 9 * AS, AWZ + 10 * AS);
  const bez = (k, o) => { const a = (1 - k) * (1 - k), b = 2 * (1 - k) * k, c = k * k; o.set(a * P0.x + b * P1.x + c * P2.x, a * P0.y + b * P1.y + c * P2.y, a * P0.z + b * P1.z + c * P2.z); return o; };
  const tmp = new THREE.Vector3();
  // pile slots inside the archway: rows
  // pile = three neat stacks of gold coins lying flat inside the archway (middle tallest), filled level by level in a fixed order
  const STACKS = [{ dx: -10, n: 6 }, { dx: 0, n: 6 }, { dx: 10, n: 6 }];
  const PILE_ORDER = (() => { const o = []; for (let lvl = 0; lvl < 6; lvl++) for (const si of [1, 0, 2]) { const S_ = STACKS[si]; if (lvl < S_.n) o.push([S_.dx, lvl]); } return o; })();
  const pileSlot = (i) => { const [dx, lvl] = PILE_ORDER[i]; return [AWX + dx * AS, (0.3 + lvl * 2.1) * AS, AWZ + 9 * AS]; };
  pile.forEach((g) => g.rotation.x = Math.PI / 2);

  function update(t) {
    const lv = lvAt(t), ts = t - c1;
    const fin = any ? seg(t, c1, c1 + 0.5) : 0;
    const cnt = t >= c1 ? to : Math.round(from + (to - from) * lv);
    // flying coins loop along the path while counting; stop after the guess
    const flow = any ? smooth(seg(t, c0, c0 + 0.3)) * (1 - smooth(seg(t, c1 + 0.1, c1 + 0.45))) : 0;
    fly.forEach((g, i) => { const k = ((t - c0) * 0.75 + i / NFLY) % 1; bez(k, tmp); g.visible = flow > 0.01 && k > 0.02 && k < 0.98;
      g.position.copy(tmp); g.rotation.set(0.25 * Math.sin(t * 2.4 + i), 0.35 * Math.sin(t * 1.7 + i * 1.3), (g.userData.bill ? 0.5 : 0.25) * Math.sin(t * 3 + i * 0.7)); g.scale.setScalar(flow * (0.8 + 0.2 * Math.sin(PI * k))); });
    // pile grows with progress
    pile.forEach((g, i) => { const lvL = (i + 1) / NPILE; const p = any ? clamp01((lv - (lvL - 0.12)) / 0.12) : 0; g.visible = p > 0; if (p <= 0) return;
      const [x, y, z] = pileSlot(i); const drop = 14 * (1 - p) ** 2; g.position.set(x, y + drop, z); const sq = p >= 1 ? 0 : 0; g.scale.set(1, 1, 1);
      g.rotation.set(Math.PI / 2, (1 - p) * 3, 0); });
    // Trump: watching -> arms up at the guess
    const up = smooth(seg(t, c1, c1 + 0.25)) * (any ? 1 : 0);
    armL.up.rotation.set(0, 0, lerp(0.12, 2.35, up)); armR.up.rotation.set(0, 0, lerp(-0.12, -2.35, up));
    armL.fo.rotation.z = lerp(0, 0.3, up); armR.fo.rotation.z = lerp(0, -0.3, up);
    show(eyes, fin > 0 ? 'squint' : 'open'); show(mouths, fin > 0 ? 'grin' : 'pout');
    const hop = fin > 0 ? Math.abs(Math.sin(seg(t, c1, c1 + 0.8) * PI * 2)) * 1.2 * (1 - seg(t, c1 + 0.8, c1 + 0.95)) : 0;
    tr.position.y = 24.5 * TS + hop;
    hairG.rotation.x = -0.05 * Math.sin(t * 5);
    // TikTok logo bob
    tt.position.y = 3 + Math.sin(t * 2.2) * 0.6;
    // torch flare
    const flare = any ? Math.sin(PI * seg(t, c1, c1 + 0.9)) : 0; torchHalo.material.opacity = 0.04 + 0.42 * flare;
    // sparkle burst from the pile
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1, c1 + 1.0) : 0; const on = k0 > 0 && k0 < 1;
      bD.forEach((q, i) => { const tt2 = k0 * (0.45 + q.ph * 0.55); const r = (2 + q.sp * tt2) * (1 - 0.25 * tt2);
        a.setXYZ(i, on ? AWX + Math.cos(q.a) * r : -9999, on ? 10 + Math.sin(q.a) * r * 0.8 - tt2 * tt2 * 8 : -9999, AZ + 14); }); a.needsUpdate = true; bm.opacity = 0.8 * (1 - k0 * k0); }
    burst.material.size = 1.1 * pxPerUnit;
    // camera: slight push-in, framed so the top stays under the counter
    target.set(TXS, lerp(TY - 2, TY, smooth(seg(t, 0, 2))), 0); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = lerp(0.98, 1.04, smooth(seg(t, 0, 2.6))); cam.updateProjectionMatrix();
    world.position.y = -4 * (1 - smooth(seg(t, 0, 0.3)));
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
