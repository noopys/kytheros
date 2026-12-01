// Dec 2 (Kytheros Day 23) Q6: how many years passed between the opening of Disneyland and the opening of Walt Disney World?
// "Main Street to the Magic Kingdom": Walt Disney (big-headed caricature: side-parted hair, bushy brows, his famous mustache) drives
// the Disneyland Railroad steam train out from Sleeping Beauty Castle (1955) with Mickey waving from the car, and the world scrolls
// by (lamp posts, hedges, flower beds) until the train pulls up at Cinderella Castle (1971), which lights up and fires off fireworks.
// The train always makes the whole trip (distance = count fraction), so nothing in the picture depends on the real answer.
// Count UP 0 -> guess (years). Geometry is bounded: a pool of ground tiles; the number only drives the count and the train's progress.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'YEARS';
const D = 3.45, OUT0 = 3.12, S = 0.5, TS = 0.6;
const DIST = 100, CAST_X = 158, SB_X = -30;   // train travel, Cinderella Castle x, Sleeping Beauty Castle x
const TILE = 24, NT = 9;
const ROSE = '#f3dcd6', ROSE2 = '#dcb6b4', STONE = '#f1e6df', STONE2 = '#d9c8c4', BLUE = '#3d9ad6', BLUE2 = '#2a74b8', GOLD = '#f4c542', GOLD2 = '#c99a28', PINK = '#e58aa6';

const disk = (v, cx, y, cz, r, col, gl = false) => { const R = Math.ceil(r); for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z <= r * r + 0.3) v.set(cx + x, y, cz + z, col, gl); };
const tower = (v, cx, cz, r, y0, y1, col, col2 = null) => { for (let y = y0; y <= y1; y++) disk(v, cx, y, cz, r, col2 && (y - y0) % 8 === 7 ? col2 : col); };
const cone = (v, cx, cz, r, y0, h, col, col2 = col, band = 0) => { for (let i = 0; i <= h; i++) { const rr = r * (1 - i / h); disk(v, cx, y0 + i, cz, Math.max(0.4, rr), band && i % band === band - 1 ? col2 : col); } };
const finial = (v, cx, cz, y0, n = 4) => { v.box(cx, y0, cz, cx, y0 + n, cz, GOLD2); v.set(cx, y0 + n + 1, cz, GOLD); v.set(cx, y0 + n + 2, cz, GOLD); };
const flag = (v, cx, cz, y0, col) => { v.box(cx, y0, cz, cx, y0 + 5, cz, '#888'); v.box(cx + 1, y0 + 3, cz, cx + 4, y0 + 5, cz, col); };
const crenels = (v, x0, x1, y, z0, z1, col) => { for (let x = x0; x <= x1; x += 2) { v.box(x, y, z0, x, y + 1, z0, col); v.box(x, y, z1, x, y + 1, z1, col); } };

// ---------- Sleeping Beauty Castle (Disneyland): rose-white stone, blue and pink spires, gold tips ----------
function sleepingBeautyV() {
  const v = new Vox();
  v.box(-28, 0, -6, 28, 14, 6, STONE); v.box(-28, 14, -6, 28, 14, 6, STONE2); crenels(v, -28, 28, 15, -6, 6, STONE);
  for (let x = -26; x <= 26; x += 4) { v.box(x, 6, 7, x + 1, 8, 7, '#7aa8cc'); }   // windows
  v.box(-5, 0, 6, 5, 11, 7, '#2a2230'); for (let x = -5; x <= 5; x++) v.set(x, 11 + (Math.abs(x) < 3 ? 1 : 0), 7, '#2a2230');   // gate
  v.box(-5, 0, 8, 5, 0, 15, '#8a5a38');   // drawbridge
  v.box(-30, 0, -8, 30, 1, 10, '#5aa8d8');   // moat lip (thin water ring)
  v.box(-30, 1, 8, 30, 1, 20, '#5aa8d8');
  // main keep and spire
  v.box(-9, 0, -7, 9, 28, 7, STONE); v.box(-9, 29, -7, 9, 29, 7, STONE2);
  tower(v, 0, 0, 5.2, 29, 46, STONE, STONE2); cone(v, 0, 0, 7.5, 47, 24, BLUE, BLUE2, 4); finial(v, 0, 0, 72, 3); flag(v, 0, 0, 77, PINK);
  for (let y = 30; y <= 44; y += 7) v.box(-1, y, 5, 1, y + 3, 6, '#ffd98a');
  // flanking towers: blue and rose roofs
  for (const [x, h, r, rc, rc2] of [[-17, 34, 4.5, BLUE, BLUE2], [17, 34, 4.5, BLUE, BLUE2], [-9, 24, 3.2, PINK, '#c4607e'], [9, 24, 3.2, PINK, '#c4607e'], [-27, 22, 3.5, BLUE2, BLUE], [27, 22, 3.5, BLUE2, BLUE]]) {
    tower(v, x, 0, r, 0, h, STONE, STONE2); cone(v, x, 0, r + 1.4, h + 1, Math.round(r * 5.5), rc, rc2, 4); finial(v, x, 0, h + 2 + Math.round(r * 5.5), 2);
    v.box(x, h - 8, Math.round(r) + 0, x, h - 5, Math.round(r) + 0, '#7aa8cc'); }
  flag(v, -17, 0, 63, GOLD); flag(v, 17, 0, 63, GOLD);
  return v;
}
// ---------- Cinderella Castle (Magic Kingdom): taller, slender, blue roofs, gold trim ----------
function cinderellaV() {
  const v = new Vox(), win = new Vox();
  v.box(-30, 0, -8, 30, 16, 8, STONE); v.box(-30, 17, -8, 30, 18, 8, BLUE2); v.box(-30, 19, -8, 30, 19, 8, GOLD2);   // base wing with a blue roof band
  for (let x = -28; x <= 28; x += 4) { if (Math.abs(x) < 8) continue; v.box(x, 6, 9, x + 1, 9, 9, '#7aa8cc'); win.box(x, 6, 9, x + 1, 9, 9, '#ffd98a', true); }
  v.box(-6, 0, 8, 6, 12, 9, '#2a2230'); for (let x = -6; x <= 6; x++) v.set(x, 12 + Math.round(3 * Math.sqrt(Math.max(0, 1 - (x / 6) ** 2))), 9, '#2a2230');
  v.box(-7, 13, 9, 7, 13, 10, GOLD); v.box(-7, 0, 9, -7, 13, 10, GOLD); v.box(7, 0, 9, 7, 13, 10, GOLD);
  v.box(-32, 0, -9, 32, 1, 18, '#5aa8d8');
  // great central tower
  tower(v, 0, 0, 7, 0, 52, STONE, ROSE2); tower(v, 0, 0, 5.5, 53, 74, STONE, ROSE2);
  for (let y = 8; y <= 70; y += 9) { v.box(-1, y, 6, 1, y + 4, 7, '#7aa8cc'); win.box(-1, y, 6, 1, y + 4, 7, '#ffd98a', true); }
  for (let y = 0; y <= 74; y++) { const r = y <= 52 ? 7 : 5.5; if (y % 18 === 10) disk(v, 0, y, 0, r + 0.9, GOLD2); }
  cone(v, 0, 0, 8.5, 75, 40, BLUE, BLUE2, 5); finial(v, 0, 0, 115, 4); flag(v, 0, 0, 122, '#ffd75a');
  // slender corner / side towers with blue spires
  for (const [x, h, r, z] of [[-22, 46, 3.6, 0], [22, 46, 3.6, 0], [-12, 58, 3.2, 0], [12, 58, 3.2, 0], [-30, 32, 3, 0], [30, 32, 3, 0], [-17, 36, 2.6, 5], [17, 36, 2.6, 5]]) {
    tower(v, x, z, r, 19, h, STONE, ROSE2); cone(v, x, z, r + 1.3, h + 1, Math.round(r * 7), BLUE, BLUE2, 4); finial(v, x, z, h + 2 + Math.round(r * 7), 2);
    disk(v, x, h, z, r + 0.8, GOLD2); win.box(x, h - 8, z + Math.round(r), x, h - 5, z + Math.round(r), '#ffd98a', true); }
  // upper bridge between towers
  v.box(-20, 40, -2, 20, 43, 2, STONE); v.box(-20, 44, -2, 20, 44, 2, GOLD2);
  return { v, win };
}
// ---------- Disneyland Railroad steam train (faces +x): loco, tender, one open car ----------
function wheelV(r, spokes = 6) { const v = new Vox(); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d = Math.hypot(x, y); if (d <= r && d >= r - 1.4) v.set(x, y, 0, '#18181c'); if (d <= r - 1.4 && d >= r - 2.4) v.set(x, y, 0, '#d9332f'); }
  for (let k = 0; k < spokes; k++) { const a = k * Math.PI / spokes; v.line([-Math.cos(a) * r * 0.85, -Math.sin(a) * r * 0.85, 0], [Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 0], '#c8c8cc'); }
  v.box(-1, -1, -1, 1, 1, 1, GOLD); v.box(-1, -1, 0, 1, 1, 1, GOLD); return v; }
function locoV() {
  const v = new Vox(); const GREEN = '#1f5c3a', RED = '#c8322c', BLK = '#1a1a1e';
  v.box(-10, 5, -8, 44, 7, 8, BLK);   // frame
  // boiler (round, lying along x)
  for (let x = 12; x <= 40; x++) for (let y = 7; y <= 24; y++) for (let z = -8; z <= 8; z++) { if (Math.hypot(y - 15.5, z) <= 8.6 && Math.hypot(y - 15.5, z) > 0) v.set(x, y, z, (x % 9 === 0) ? '#c9a24a' : GREEN); }
  v.box(40, 8, -7, 42, 23, 7, BLK);   // smokebox front
  disk(v, 41, 15, 0, 0, BLK); v.box(42, 13, -3, 43, 18, 3, '#e8e8f0'); v.box(43, 14, -2, 44, 17, 2, '#fff2b0', true);   // headlight
  // diamond stack
  for (let i = 0; i < 6; i++) { const w = 2 + i; v.box(34 - w, 24 + i, -w, 34 + w, 24 + i, w, BLK); }
  v.box(31, 24, -2, 37, 30, 2, BLK);
  for (let i = 0; i < 3; i++) { const w = 6 - i * 1.5; v.box(Math.round(34 - w), 30 + i, Math.round(-w), Math.round(34 + w), 30 + i, Math.round(w), BLK); }
  // domes
  v.box(23, 24, -3, 27, 28, 3, '#c9a24a'); v.box(24, 29, -2, 26, 29, 2, '#c9a24a'); v.box(14, 24, -2, 17, 28, 2, GOLD2); v.box(15, 29, -1, 16, 30, 1, GOLD);
  v.box(41, 13, -4, 42, 16, -4, '#ddd');
  // cab: red-trim green walls, roof, open window each side
  v.box(-8, 7, -8, 11, 8, 8, '#2a2a2e');
  for (const s of [-8, 8]) { v.box(-8, 8, s, 11, 14, s, GREEN); v.box(-8, 15, s, 11, 15, s, RED); v.box(-8, 16, s, -7, 45, s, GREEN); v.box(10, 16, s, 11, 45, s, GREEN); }
  v.box(-9, 46, -9, 12, 47, 9, RED); v.box(-9, 48, -9, 12, 48, 9, '#8e1f1c'); v.box(-7, 49, -7, 10, 49, 7, RED); v.box(-10, 46, -9, -10, 47, 9, RED);
  v.box(-8, 8, -8, -8, 45, 8, GREEN); v.box(-8, 16, -8, -8, 22, 8, '#2a2a2e');   // cab back
  v.box(-7, 8, -7, 10, 8, 7, '#6a4a30');   // cab floor
  v.box(10, 17, -2, 12, 21, 2, '#2a2a2e');   // boiler backhead
  // cowcatcher + bell
  for (let i = 0; i < 7; i++) v.box(44 + i, 5 - i * 0, -8 + i, 44 + i, 7 - Math.floor(i / 3), 8 - i, '#c8322c');
  v.box(32, 24, -8, 32, 24, 8, BLK); v.box(30, 25, 5, 31, 28, 6, GOLD); // bell-ish
  // running board + side rods
  v.box(10, 7, -10, 44, 8, 10, '#3a3a40'); v.box(10, 9, -10, 44, 9, -10, RED); v.box(10, 9, 10, 44, 9, 10, RED);
  return v;
}
function tenderV() { const v = new Vox(); const GREEN = '#1f5c3a', RED = '#c8322c';
  v.box(0, 5, -8, 32, 7, 8, '#1a1a1e'); v.box(1, 8, -8, 31, 20, 8, GREEN); v.box(1, 20, -8, 31, 21, 8, RED); v.box(1, 21, -7, 31, 21, 7, '#2a2a2e');
  for (let x = 3; x <= 29; x += 2) for (let z = -6; z <= 6; z += 2) v.set(x, 22 + (hash3(x, z, 3) > 0.5 ? 1 : 0), z, '#222');   // coal
  v.box(2, 12, 8, 30, 12, 8, GOLD2); v.box(12, 14, 8, 20, 17, 8, '#f5e6b0');   // lettering plate
  return v; }
function carV() { const v = new Vox(); const RED = '#c8322c', YEL = '#f2b73a', GREEN = '#1f5c3a';
  v.box(0, 5, -9, 46, 7, 9, '#1a1a1e'); v.box(0, 8, -9, 46, 9, 9, '#6a4a30');
  for (const s of [-9, 9]) { v.box(0, 10, s, 46, 15, s, YEL); v.box(0, 16, s, 46, 17, s, RED); }
  for (const x of [0, 15, 30, 45]) { v.box(x, 18, -9, x + 1, 31, -9, GREEN); v.box(x, 18, 9, x + 1, 31, 9, GREEN); }
  v.box(-1, 32, -10, 47, 33, 10, RED); v.box(-1, 34, -10, 47, 34, 10, YEL); v.box(2, 35, -8, 44, 35, 8, RED);
  for (let x = 4; x <= 40; x += 12) { v.box(x, 10, -7, x + 6, 12, -3, '#7a4a24'); v.box(x, 10, 3, x + 6, 12, 7, '#7a4a24'); }   // benches
  v.box(-1, 16, -2, 0, 20, 2, '#444'); return v; }
// ---------- Walt Disney bust: a big, friendly caricature (side-parted hair, bushy brows, THE mustache, warm smile) ----------
function waltV() {
  const v = new Vox(); const SK = '#f0c49c', SK2 = '#d99c78', HAIR = '#3d2f26', HAIR2 = '#9a9188', SUIT = '#3c4a66', MUST = '#1d1410';
  v.box(-12, 0, -6, 12, 9, 6, SUIT); v.box(-13, 3, -5, -12, 9, 5, SUIT); v.box(12, 3, -5, 13, 9, 5, SUIT);   // shoulders
  v.box(-3, 9, -3, 3, 13, 4, SK2);   // neck
  v.box(-4, 6, 6, 4, 9, 6, '#ffffff'); v.box(-4, 8, 6, -1, 9, 7, '#ffffff'); v.box(1, 8, 6, 4, 9, 7, '#ffffff');   // shirt + collar
  v.box(-1, 2, 7, 1, 8, 7, '#c0322c'); v.box(-2, 7, 7, 2, 8, 7, '#c0322c');   // red tie
  // head: a clean rounded block with a flat face plane at z = 6
  for (let x = -7; x <= 7; x++) for (let y = 13; y <= 32; y++) for (let z = -6; z <= 6; z++) { const cx = Math.abs(x) === 7, cy = y === 13 || y === 32; if (cx && cy) continue; if (cx && (y === 14 || y === 31)) continue; v.set(x, y, z, SK); }
  for (const s of [-1, 1]) { v.box(s * 8, 20, -1, s * 8, 25, 3, SK); v.set(s * 8, 22, 1, SK2); v.set(s * 8, 23, 1, SK2); }   // ears
  // hair: neat side part, grey at the temples, a little wave over the forehead
  for (let x = -8; x <= 8; x++) for (let y = 27; y <= 35; y++) for (let z = -7; z <= 7; z++) { const top = y >= 30, side = Math.abs(x) >= 7 && y >= 27, back = z <= -4 && y >= 26; if (!(top || side || back)) continue; if (Math.abs(x) === 8 && y > 33) continue; if (y === 35 && (Math.abs(x) > 5 || z > 5)) continue; if (y >= 34 && Math.abs(x) > 6) continue; if (z > 5 && y < 30 + (x > -2 ? 0 : 1) && Math.abs(x) < 7) continue; if (z > 5 && y <= 31 && x > -3 && x < 7 && y < 31) continue; v.set(x, y, z, (Math.abs(x) >= 7 && y <= 30) ? HAIR2 : HAIR); }
  v.line([-3, 35, 3], [-3, 31, 7], '#6b5a4c'); v.line([-2, 35, 0], [-2, 35, 6], '#6b5a4c');   // the part
  for (let x = -6; x <= -1; x++) v.set(x, 31, 7, HAIR); for (let x = 0; x <= 6; x++) v.set(x, 31 - (x > 3 ? 0 : 0), 7, HAIR);   // front hairline
  // face (all on z = 7 / 8)
  for (const s of [-1, 1]) {
    v.box(s * 2, 26, 7, s * 6, 26, 8, HAIR); v.box(s * 3, 27, 7, s * 6, 27, 7, HAIR); if (s > 0) v.set(6, 25, 7, HAIR);   // bushy brows
    v.box(s * 3, 23, 7, s * 4, 24, 7, '#ffffff'); v.box(s * 3.5 | 0, 23, 7, s * 3.5 | 0, 24, 8, '#15151c');   // eyes
    v.set(s * 6, 20, 7, '#e8957c'); v.set(s * 6, 19, 7, '#e8957c'); }
  v.box(-1, 19, 7, 1, 22, 8, SK2); v.box(-1, 18, 8, 1, 19, 9, SK2); v.set(0, 18, 9, '#e0a888');   // nose
  v.box(-6, 17, 7, 6, 17, 8, MUST); v.box(-5, 16, 7, -2, 16, 7, MUST); v.box(2, 16, 7, 5, 16, 7, MUST); v.box(-4, 18, 7, 4, 18, 7, MUST); v.set(-7, 16, 7, MUST); v.set(7, 16, 7, MUST);   // THE mustache
  v.box(-3, 15, 7, 3, 15, 7, '#ffffff'); v.box(-3, 14, 7, 3, 14, 7, '#b8443e'); v.set(-4, 15, 7, '#b8443e'); v.set(4, 15, 7, '#b8443e');   // grin
  return v;
}
function waveArmV() { const v = new Vox(); const SUIT = '#3c4a66';
  v.box(-2, 0, -2, 2, 10, 2, SUIT); v.box(-2, 10, -2, 2, 11, 2, '#fff'); v.box(-3, 12, -2, 3, 17, 2, '#f0c49c'); for (let i = 0; i < 4; i++) v.box(-3 + i * 2, 18, -1, -3 + i * 2, 21 - (i % 2), 1, '#f0c49c'); v.box(3, 13, -1, 4, 15, 1, '#f0c49c');
  return v; }
function mickeyV() {
  const v = new Vox(); const K = '#17171c', SK = '#f6d4a6', RD = '#d9332f';
  v.box(-8, 0, -4, 8, 9, 4, K); v.box(-8, 0, 4, 8, 3, 5, RD); v.box(-6, 9, -3, 6, 10, 3, K);
  for (let x = -7; x <= 7; x++) for (let y = 10; y <= 24; y++) for (let z = -6; z <= 6; z++) if ((x / 7) ** 2 + ((y - 17) / 7.5) ** 2 + (z / 6) ** 2 <= 1) v.set(x, y, z, K);
  for (const s of [-1, 1]) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (x * x + y * y <= 17) v.box(s * 8 + x, 23 + y + 4, -1, s * 8 + x, 23 + y + 4, 1, K);   // big round ears
  // tan face mask (two lobes + muzzle)
  for (let x = -6; x <= 6; x++) for (let y = 10; y <= 22; y++) { const a = ((x - 3.2) / 3.6) ** 2 + ((y - 19) / 3.4) ** 2 <= 1, b = ((x + 3.2) / 3.6) ** 2 + ((y - 19) / 3.4) ** 2 <= 1, c = (x / 5.6) ** 2 + ((y - 14.5) / 5) ** 2 <= 1; if (a || b || c) v.set(x, y, 6, SK); }
  for (const s of [-1, 1]) { v.box(s * 3, 18, 7, s * 3, 21, 7, '#fff'); v.box(s * 3, 19, 8, s * 3, 20, 8, K); }   // eyes
  v.box(-2, 15, 7, 2, 16, 8, K); v.box(-3, 17, 7, 3, 17, 7, SK);   // nose
  v.box(-3, 12, 7, 3, 12, 7, K); v.set(-4, 13, 7, K); v.set(4, 13, 7, K); v.box(-2, 11, 7, 2, 11, 7, '#e0566a');   // grin
  v.box(-1, 7, 5, 1, 9, 5, '#f4c542'); v.box(-3, 8, 5, 3, 8, 5, '#f4c542');   // bow tie-ish buttons
  return v; }
function mickeyArmV() { const v = new Vox(); v.box(-1, 0, -1, 1, 8, 1, '#17171c'); v.box(-3, 9, -2, 3, 14, 2, '#ffffff'); v.box(-2, 15, -1, 2, 18, 1, '#ffffff'); v.box(3, 10, -1, 4, 12, 1, '#fff'); return v; }
// ---------- ground tile (repeats every TILE units): lawn, track, flowers, hedge, lamp post ----------
function tileV() {
  const v = new Vox(); const N = TILE / S;   // voxels per tile
  v.box(0, -3, -60, N - 1, -1, 30, '#4f8f48');
  for (let x = 0; x < N; x++) for (let z = -60; z <= 30; z++) if (hash3(x, z, 9) > 0.8) v.set(x, -1, z, '#5fa457');
  v.box(0, -1, -4, N - 1, -1, 8, '#9a8266');   // gravel bed
  for (let x = 1; x < N; x += 5) v.box(x, 0, -3, x + 1, 0, 7, '#6a4a30');   // ties
  v.box(0, 1, -2, N - 1, 1, -1, '#9a9aa2'); v.box(0, 1, 5, N - 1, 1, 6, '#9a9aa2');   // rails
  v.box(0, -1, -14, N - 1, 3, -9, '#2f7a3a'); v.box(0, 4, -14, N - 1, 4, -9, '#3a8a44');   // hedge
  for (let x = 1; x < N; x += 4) { const c = ['#e5486a', '#f5d44a', '#fff', '#a96ad8'][(x >> 2) % 4]; v.box(x, 5, -13, x, 5, -12, c); }
  for (let x = 2; x < N; x += 5) v.box(x, -1, 14, x + 1, 0, 15, ['#e5486a', '#f5d44a', '#ff9a3c'][(x / 5 | 0) % 3]);
  // old-fashioned lamp post
  v.box(10, -1, 12, 11, 24, 13, '#1c2a2c'); v.box(9, 25, 11, 12, 26, 14, '#1c2a2c'); v.box(9, 27, 11, 12, 31, 14, '#ffe9a8', true); v.box(10, 32, 12, 11, 33, 13, '#1c2a2c');
  return v;
}
function bannerV() { const v = new Vox(); v.box(0, 0, 0, 0, 0, 0, '#000'); return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.1, envI: 0.38, ao: 0.45 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 }); const HIT = cnt.c1;
  scene.add(new THREE.HemisphereLight('#bcd0ff', '#3a3a50', 0.8));
  const key = R.keyLight('#ffe6b8', 1.6, [-60, 90, 70], 90); const rim = new THREE.DirectionalLight('#9cb4ff', 0.55); rim.position.set(60, 40, -50); scene.add(rim);
  const sb = R.vobj(sleepingBeautyV(), { scale: S * 0.9, center: [0, 0, 0] }); sb.position.set(SB_X, 0, -22); scene.add(sb);
  const C = cinderellaV(); const cs = R.vobj(C.v, { scale: S * 0.95 }); cs.position.set(CAST_X, 0, -22); scene.add(cs);
  const cw = R.vobj(C.win, { scale: S * 0.95, shadow: false }); cw.position.copy(cs.position); cw.visible = false; scene.add(cw);
  // ground tiles
  const tileG = R.geoOf(tileV(), { scale: S, jitter: 0.04 }); const tiles = [];
  for (let i = 0; i < NT; i++) { const g = R.objOf(tileG, false); scene.add(g); tiles.push(g); }
  // train
  const train = new THREE.Group(); scene.add(train);
  const sc = TS;
  const loco = R.vobj(locoV(), { scale: sc }); loco.position.set(0, 0, 0); const LL = 54 * sc;
  const tender = R.vobj(tenderV(), { scale: sc }); 
  const X_TEN = -33 * sc - 1.5, X_CAR = X_TEN - 33 * sc - 1.5 - 2;
  loco.position.set(0, 1.4, 0); tender.position.set(-10 * sc - 34 * sc - 1, 1.4, 0);
  train.add(loco, tender);
  const wheelG = R.geoOf(wheelV(10), { scale: sc }), wheelS = R.geoOf(wheelV(6), { scale: sc }), wheelB = R.geoOf(wheelV(8), { scale: sc });
  const wheels = [];
  const addW = (g, x, z, y) => { const o = R.objOf(g, true); o.position.set(x, y, z); train.add(o); wheels.push({ o, r: g === wheelG ? 10 * sc : g === wheelS ? 6 * sc : 8 * sc }); };
  for (const z of [-9.4, 9.4].map((z) => z * sc)) { for (const dx of [14, 30]) addW(wheelG, dx * sc, z, 10 * sc + 1.4 - 1.4); for (const dx of [38]) addW(wheelS, dx * sc + 3 * sc, z, 6 * sc + 0.3);
    addW(wheelS, -26 * sc, z, 6 * sc + 0.3); addW(wheelS, -34 * sc, z, 6 * sc + 0.3); addW(wheelB, tender.position.x - 4 * sc - 38 * sc + 33 * sc, z * 1.05, 8 * sc + 0.3); }
    // Walt in the cab window (big friendly head), Mickey in the open car
  const walt = R.vobj(waltV(), { scale: 0.7, center: [0, 14, 0] }); walt.position.set(5 * sc, 17 * sc + 4.4, 5.2); train.add(walt);
  const arm = R.vobj(waveArmV(), { scale: 0.52 }); const armPivot = new THREE.Group(); armPivot.add(arm); armPivot.position.set(5 * sc + 8.8, 17 * sc + 1.2, 6.2); train.add(armPivot);
  const mick = R.vobj(mickeyV(), { scale: 0.5, center: [0, 12, 0] }); mick.position.set(tender.position.x + 16 * sc, 14.5 + 6, 0.5); train.add(mick);
  const marm = R.vobj(mickeyArmV(), { scale: 0.5 }); const mp = new THREE.Group(); mp.add(marm); mp.position.set(tender.position.x + 16 * sc + 4.3, 14.5 + 3, 1.2); train.add(mp);
  // smoke from the stack + steam burst on arrival
  const smoke = R.particles(26, '#dfe3f0', 8, 0.4, scene); const sp = smoke.geometry.attributes.position;
  const fw = [R.particles(54, '#ffd75a', 2.8, 1), R.particles(54, '#ff7ab0', 2.8, 1), R.particles(54, '#7ad4ff', 2.8, 1)];
  const glowC = R.glow('#ffd98a', 60, 0); glowC.position.set(CAST_X, 38, -26); scene.add(glowC);
  const pS = (i, k = 0) => hash3(i, k, 77);
  const dir = new THREE.Vector3(0.1, 0.2, 1).normalize();
  const trainX = (t) => 0 + DIST * cnt.frac(t);
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const fr = cnt.frac(t), tx = trainX(t); const ts = t - HIT;
    const speed = DIST * (cnt.frac(t + 0.02) - cnt.frac(t - 0.02)) / 0.04;
    train.position.set(tx, 0, 0);
    const sway = Math.sin(t * 22) * 0.12 * clamp01(speed / 40);
    train.position.y = Math.abs(sway) * 0.6;
    for (const w of wheels) w.o.rotation.z = -(tx / w.r);
    for (let i = 0; i < NT; i++) tiles[i].position.set((Math.floor(tx / TILE) - 3 + i) * TILE, 0, -6);
    // camera: starts back by Sleeping Beauty Castle, ends with the train at Cinderella Castle
    const cx = tx + lerp(-5, 23, smooth(fr));
    R.look(cx, lerp(29, 36, smooth(fr)), 0, lerp(1.12, 0.84, smooth(fr)), dir);
    // waving
    armPivot.rotation.z = -0.15 + 0.4 * Math.sin(t * 9); mp.rotation.z = 0.1 + 0.45 * Math.sin(t * 9 + 1.4);
    walt.rotation.z = 0.04 * Math.sin(t * 6); walt.position.y = 17 * sc + 4.4 + 0.25 * Math.abs(Math.sin(t * 12)) * clamp01(speed / 30 + 0.3);
    // smoke
    const sy = 31 * sc + 3;
    for (let i = 0; i < 26; i++) { const ph = (t * 1.1 + i / 26) % 1, age = ph * 1.3, te = Math.max(0, t - age); const x = trainX(te) + 34 * sc - age * 5 * pS(i) + 1.5 * Math.sin(age * 6 + i), y = sy + age * 13 + 1.5 * pS(i, 3), z = -4 - pS(i, 4) * 3;
      sp.setXYZ(i, x, y, z); }
    sp.needsUpdate = true; smoke.material.opacity = 0.5 * clamp01(seg(t, 0, 0.15)) * (1 - 0.6 * seg(ts, 0, 0.5));
    // arrival: castle lights, glow, fireworks
    const arr = ts > -0.15; cw.visible = arr; glowC.material.opacity = 0.5 * smooth(seg(ts, -0.2, 0.3)) + 0.04 * clamp01(fr);
    fw.forEach((f, k) => { const pos = f.geometry.attributes.position; const t0 = [-0.55, -0.3, -0.05][k], age = ts - t0; const cx0 = CAST_X + [-10, 18, 2][k], cy0 = [62, 72, 80][k];
      for (let i = 0; i < 54; i++) { if (age < 0 || age > 1.4) { pos.setXYZ(i, 0, -999, 0); continue; } const a = (i % 18) / 18 * Math.PI * 2 + k + (i / 18 | 0) * 0.17, r = (6 + 4.5 * (i / 18 | 0) + 2 * pS(i, k)) * (1 - Math.exp(-4 * age)) ; pos.setXYZ(i, cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r - 6 * age * age, -10); }
      pos.needsUpdate = true; f.material.opacity = age < 0 ? 0 : Math.max(0, 1 - age / 1.4) * (1 - seg(t, OUT0 - 0.1, D)); });
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
