// Dec 4 (Kytheros Day 25) Q2 answer animation: "Trans-Siberian clocks" (How many time zones does Russia have?).
// A little red steam locomotive with a bear in an ushanka leaning out of the cab chuffs from the Kremlin wall and Saint Basil's (dusk, left)
// across the taiga, past striped clock posts that each read one hour later, to a snowy Kamchatka volcano under sunrise (right). Count UP from 0,
// tied to the distance covered. The track holds a fixed run of posts (not the real answer), so nothing hints at the number. Plays for any guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
export const UNIT = 'TIME ZONES'; export const UNIT1 = 'TIME ZONE';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.25, c1: 2.65, outStart: 3.22 };
const MAXN = 1e15, VW = 88;
const X0 = 0, X1 = 232;                               // locomotive origin (back of the cab) at start / end of the run
const POSTS = [64, 86, 108, 130, 152, 174, 196];       // clock posts along the line (fixed: 7, never the answer)
const DEEP = new THREE.Color('#1c2150'); const deepen = (hex, y) => { if (y > -3) return hex; const k = Math.min(0.9, (-3 - y) / 30); return '#' + new THREE.Color(hex).lerp(DEEP, k).getHexString(); };

// ---------------- models (cell (0,0,0) is centred on integer coords; surface of the snow is y = -0.5) ----------------
function groundVox() {
  const v = new Vox();
  for (let x = -110; x <= 340; x++) for (let z = -52; z <= 12; z++) {
    const snow = hash3(x >> 1, z >> 1, 2) > 0.8 ? '#cfd8f0' : '#dfe6f7';
    v.set(x, -1, z, z > -6 && z < 6 ? '#c9cfe4' : snow); v.set(x, -2, z, '#aab3d2'); v.set(x, -3, z, '#8d96bb'); }
  for (let x = -110; x <= 340; x++) for (let y = -40; y <= -4; y++) for (const z of [11, 12]) v.set(x, y, z, deepen(hash3(x >> 2, y >> 2, 4) > 0.7 ? '#6a7298' : '#7a82a8', y));
  // ballast, ties and rails (rail gauge to match the wheels at z = +-5)
  for (let x = -110; x <= 340; x++) { for (let z = -7; z <= 7; z++) v.set(x, -1, z, '#6d7188'); if (x % 3 === 0) for (let z = -7; z <= 7; z++) v.set(x, 0, z, '#4a3b34');
    for (const z of [-5, -4, 4, 5]) v.set(x, 0, z, '#9aa0b4'); }
  return v;
}
function pineVox(seed) {
  const v = new Vox(); v.box(0, 0, 0, 0, 4, 0, '#4a3326'); let y = 3;
  const tiers = [[7, 5], [6, 5], [5, 4], [4, 4], [2.7, 3]];
  for (const [R, h] of tiers) { for (let k = 0; k < h; k++) { const r = R * (1 - k / (h + 0.6)); for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z); if (d <= r && hash3(x + seed, y + k, z) > 0.06) {
    const top = d > r - 1.1 && k > 0 || k === h - 1 && d < 2.2; v.set(x, y + k, z, top && hash3(x, y + k, z + seed) > 0.25 ? '#e8efff' : ['#1f4d3d', '#235a45', '#1a4435'][Math.floor(hash3(x >> 1, y + k, z >> 1) * 3)]); } } }
    y += h - 1; }
  v.box(0, y + 1, 0, 0, y + 3, 0, '#e8efff'); return v; }
const GOLD = '#f0b838';
function onion(v, cx, cy, cz, R, H, cols, spiral = 0, drum = null) {   // onion dome of radius R, height H, ribs coloured by angle (spiral twists them)
  if (drum) v.box(cx - drum[0], cy, cz - drum[0], cx + drum[0], cy + drum[1] - 1, cz + drum[0], drum[2]);
  const y0 = cy + (drum ? drum[1] : 0);
  for (let h = 0; h <= H; h++) { const u = h / H; const r = u < 0.38 ? R * (0.62 + 0.38 * Math.sin(u / 0.38 * Math.PI / 2)) : R * Math.max(0, Math.cos((u - 0.38) / 0.62 * Math.PI / 2)) ** 0.75;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, z); if (d > r + 0.2 || (d > r && h > 0 && d - r > 0.2)) continue; if (d > Math.max(r, 0.4) + 0.4) continue;
      const a = Math.atan2(z, x) + spiral * u * 6; const n = cols.length * 3; v.set(cx + x, y0 + h, cz + z, cols[((Math.floor((a + 20 * Math.PI) / (2 * Math.PI) * n)) % cols.length + cols.length) % cols.length]); } }
  v.box(cx, y0 + H + 1, cz, cx, y0 + H + 3, cz, GOLD); v.set(cx, y0 + H + 2, cz, GOLD); v.box(cx - 1, y0 + H + 2, cz, cx + 1, y0 + H + 2, cz, GOLD); }
function basilsVox() {   // Saint Basil's: brick base, central tent tower, and the colourful onion domes; local origin at base centre
  const v = new Vox(); const BR = ['#b5473b', '#a83d33', '#bd4f42']; const brick = (x, y, z) => BR[Math.floor(hash3(x, y, z) * 3)];
  for (let x = -24; x <= 24; x++) for (let z = -9; z <= 9; z++) for (let y = 0; y < 14; y++) { const edge = Math.abs(x) >= 23 || Math.abs(z) >= 8;
    v.set(x, y, z, y === 13 ? '#efe6cf' : (y === 0 || y === 7) && !edge ? '#efe6cf' : brick(x, y, z)); }
  for (let x = -22; x <= 22; x += 5) for (let y = 3; y <= 9; y++) { if (y >= 8 && Math.abs(x % 10) !== 2) continue; v.box(x, y, 9, x + 1, y, 9, y === 9 ? '#efe6cf' : '#ffd27a', y < 9); v.box(x, y, -9, x + 1, y, -9, '#4a2a30'); }
  // central octagonal tower + tent roof
  for (let y = 14; y < 34; y++) { const r = 7; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { if (Math.abs(x) + Math.abs(z) > r * 1.5) continue; if (Math.abs(x) > 5 || Math.abs(z) > 5) {} v.set(x, y, z, (Math.abs(x) + Math.abs(z) > r * 1.5 - 1.1 && y % 4 > 1) ? '#efe6cf' : brick(x, y, z)); } }
  for (let y = 34; y < 54; y++) { const r = 6.5 * (1 - (y - 34) / 21); for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { if (Math.abs(x) + Math.abs(z) > r * 1.5 || Math.max(Math.abs(x), Math.abs(z)) > r + 0.5) continue;
    const rib = (Math.abs(x) + Math.abs(z)) % 4 === 0 && hash3(x, 1, z) > 0.15; v.set(x, y, z, rib ? '#efe6cf' : '#2f8a58'); } }
  for (let y = 18; y < 32; y += 6) for (const [x, z] of [[0, 8], [8, 0], [-8, 0]]) v.box(x - 1, y, z, x + 1, y + 2, z, '#ffd27a', true);
  onion(v, 0, 54, 0, 3, 5, [GOLD, '#f6d676']); v.box(0, 60, 0, 0, 64, 0, GOLD); v.box(-1, 62, 0, 1, 62, 0, GOLD);
  // surrounding domes: stripes, spirals, checks (colour sets copy the real church)
  onion(v, -15, 14, 0, 6, 13, ['#2f9a5a', '#e9d86a'], 1, [3, 7, '#efe6cf']);
  onion(v, 15, 14, 0, 6, 13, ['#d6453a', '#2f8a58'], 0, [3, 7, '#efe6cf']);
  onion(v, 0, 14, 12, 5, 11, ['#2e63c8', '#efe6cf'], 1, [3, 6, '#efe6cf']);
  onion(v, 0, 14, -12, 5, 11, ['#e9c64a', '#2f9a5a'], 0, [3, 6, '#efe6cf']);
  onion(v, -20, 14, 5, 4, 9, ['#e9a43a', '#2e63c8'], 1, [2, 5, '#efe6cf']); onion(v, 20, 14, -5, 4, 9, ['#2f9a5a', '#d6453a'], 1, [2, 5, '#efe6cf']);
  return v; }
function kremlinVox() {   // red wall with swallowtail battlements + Spasskaya tower with a glowing clock; local x from 0
  const v = new Vox();
  for (let x = 14; x <= 100; x++) for (let z = -3; z <= 3; z++) for (let y = 0; y < 16; y++) { const merlon = y >= 14; if (merlon && x % 4 > 1) continue; v.set(x, y, z, merlon ? '#b8483c' : y === 13 ? '#c9594a' : ['#a83d33', '#9a352d', '#b5473b'][Math.floor(hash3(x, y, z) * 3)]); }
  for (let x = 0; x < 13; x++) for (let z = -6; z <= 6; z++) for (let y = 0; y < 44; y++) { const e = x === 0 || x === 12 || Math.abs(z) === 6; v.set(x, y, z, y > 26 && !e ? null : ['#a83d33', '#9a352d', '#b5473b'][Math.floor(hash3(x, y, z) * 3)]); }
  for (let x = -1; x < 14; x++) for (let z = -7; z <= 7; z++) for (let y = 44; y < 48; y++) v.set(x, y, z, (x + z) % 3 === 0 ? '#efe6cf' : '#c9594a');
  for (let y = 48; y < 64; y++) { const r = 6 * (1 - (y - 48) / 17); for (let x = 0; x < 13; x++) for (let z = -6; z <= 6; z++) if (Math.abs(x - 6) <= r && Math.abs(z) <= r) v.set(x, y, z, '#2f8a58'); }
  // clock faces + a gold star
  for (let x = 2; x <= 10; x++) for (let y = 30; y <= 38; y++) { const d = Math.hypot(x - 6, y - 34); if (d <= 4.6) v.set(x, y, 6, d > 3.8 ? GOLD : '#fff2c8', d <= 3.8); }
  v.line([6, 34, 6], [6, 37, 6], '#2a1c1c'); v.line([6, 34, 6], [8, 33, 6], '#2a1c1c');
  v.box(5, 62, 0, 7, 66, 0, '#e03030', true); v.box(4, 64, 0, 8, 64, 0, '#e03030', true); v.box(6, 66, 0, 6, 68, 0, '#e03030', true);
  return v; }
function volcanoVox() {   // Klyuchevskaya Sopka: a big snowy cone, local origin = base centre
  const v = new Vox(); const H = 62;
  for (let y = 0; y < H; y++) { const r = 44 * Math.pow(1 - y / H, 1.25) + 0.8; for (let x = -46; x <= 46; x++) for (let z = -20; z <= 20; z++) { const d = Math.hypot(x, z * 2.2); if (d > r + hash3(x, y, z) * 2) continue;
    const snow = y > H * 0.42 + hash3(x >> 1, y >> 1, z) * 8 + Math.sin(x * 0.45) * 3; v.set(x, y, z, snow ? (hash3(x, y, 3) > 0.8 ? '#cfd9f2' : '#f1f5ff') : y < 9 ? '#2d3a56' : ['#4a4f6e', '#3d4562', '#555878'][Math.floor(hash3(x >> 1, y >> 1, z) * 3)]); } }
  v.box(-3, H - 1, -1, 3, H - 1, 1, '#d46a3a', true); return v; }
function clockPostVox(k) {   // striped post with a glowing clock; hour hand = one hour later than the last post
  const v = new Vox(); const cy = 25; v.box(0, 0, 0, 0, 20, 0, '#d6d9e6'); for (let y = 2; y < 20; y += 6) v.box(0, y, 0, 0, y + 2, 0, '#d8392f'); v.box(-1, 0, -1, 1, 1, 1, '#3a3d52');
  for (let x = -7; x <= 7; x++) for (let y = cy - 7; y <= cy + 7; y++) { const d = Math.hypot(x, y - cy); if (d > 7.2) continue; v.set(x, y, 0, d > 6 ? '#9d2a2a' : '#fff2c8', d <= 6); if (d <= 6.4) v.set(x, y, -1, '#9d2a2a'); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; v.set(Math.round(Math.sin(a) * 5), cy + Math.round(Math.cos(a) * 5), 1, i % 3 ? '#8a6a5a' : '#2a1c1c'); }
  const hrs = (k + 2) % 12, a = hrs / 12 * Math.PI * 2; v.line([0, cy, 1], [Math.round(Math.sin(a) * 3.2), cy + Math.round(Math.cos(a) * 3.2), 1], '#2a1c1c'); v.line([0, cy, 1], [0, cy + 5, 1], '#2a1c1c');
  v.box(-2, cy + 8, 0, 2, cy + 8, 0, '#9d2a2a'); v.box(-1, cy + 9, 0, 1, cy + 9, 0, '#9d2a2a'); return v; }
// steam locomotive facing +x, cab back at x = 0, rails at y = 0.5
function locoVox() {
  const v = new Vox(); const GR = '#1f5a46', BL = '#25272f', RED = '#c8352c', BR = '#d9a640';
  v.box(0, 2, -4, 31, 4, 4, BL);   // chassis
  for (let x = 9; x <= 28; x++) for (let y = 4; y <= 14; y++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(y - 9.5, z); if (d > 5.2) continue;
    v.set(x, y, z, x >= 26 ? '#2a2b34' : (x === 11 || x === 18 || x === 24) ? BR : d > 4.2 && y > 10 ? '#2b7a5e' : GR); }
  v.box(12, 3, -4, 27, 3, 4, '#3a3d4a');
  // cab with a big window opening on both sides
  for (let x = 0; x <= 8; x++) for (let z = -5; z <= 5; z++) for (let y = 4; y <= 17; y++) { const edge = z === 5 || z === -5 || x === 0 || x === 8; if (!edge) continue; const win = x >= 2 && x <= 6 && y >= 10 && y <= 16 && Math.abs(z) === 5;
    v.set(x, y, z, win ? (y >= 10 && y <= 11 ? '#6a2a24' : '#241a22') : y < 7 ? '#7a2a24' : RED); }
  v.box(-1, 18, -6, 9, 18, 6, '#2b2d38'); v.box(0, 19, -5, 8, 19, 5, '#3b3e4c');
  v.box(1, 4, -4, 7, 9, 4, '#241a22');
  // chimney, brass dome, sand box, headlamp, cowcatcher
  v.box(27, 14, -1, 29, 20, 1, BL); v.box(26, 20, -2, 30, 21, 2, BL); v.box(26, 15, -1, 26, 15, 1, BL);
  v.box(16, 14, -2, 19, 17, 2, BR); v.box(17, 18, -1, 18, 18, 1, BR); v.box(21, 14, -1, 22, 16, 1, BL);
  v.box(31, 8, -1, 32, 10, 1, '#fff2c8', true); v.box(31, 2, -4, 34, 4, 4, '#cfd2e0'); v.box(33, 1, -3, 35, 2, 3, '#a43228');
  v.box(0, 5, -5, 8, 5, -5, '#f4efe0'); v.box(0, 5, 5, 8, 5, 5, '#f4efe0');
  return v; }
function wheelVox(R, tire, hub) { const v = new Vox(); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const d = Math.hypot(x, y); if (d > R + 0.3) continue; for (const z of [0, 1]) v.set(x, y, z, d > R - 0.8 ? tire : d < 1.6 ? hub : d < 2.6 && R > 3 ? '#8a2a24' : '#c8352c'); }
  v.set(R - 1, 0, 1, '#f1efe6'); return v; }
function tenderVox() { const v = new Vox(); v.box(0, 2, -4, 13, 3, 4, '#25272f'); v.box(0, 4, -5, 13, 10, 5, '#2a2c36'); v.box(0, 7, -5, 13, 7, 5, '#c8352c'); v.box(0, 10, -5, 13, 10, 5, '#3a3d4a');
  for (let x = 1; x <= 12; x++) for (let z = -4; z <= 4; z++) v.box(x, 11, z, x, 11 + Math.floor(hash3(x, 1, z) * 3), z, '#17171c'); return v; }
function carVox() { const v = new Vox(); v.box(0, 3, -4, 23, 4, 4, '#2a2c36');
  for (let x = 0; x <= 23; x++) for (let z = -4; z <= 4; z++) for (let y = 5; y <= 16; y++) { if (Math.abs(z) < 4 && y < 16) continue; const win = Math.abs(z) === 4 && y >= 10 && y <= 13 && x % 4 !== 3 && x > 1 && x < 22;
    v.set(x, y, z, y === 16 ? '#8e92a6' : win ? '#ffd27a' : y <= 6 ? '#d8392f' : y <= 8 ? '#2e5fc2' : '#ebe7da', win); }
  v.box(0, 17, -3, 23, 17, 3, '#7c8096'); v.box(1, 18, -2, 22, 18, 2, '#9296ab'); return v; }
function bearVox() {   // faces +z; origin = centre of the head. Affectionate bear in a grey ushanka with a gold badge
  const v = new Vox(); const FUR = ['#7a4a2a', '#84512f', '#6e4325']; const f = (x, y, z) => FUR[Math.floor(hash3(x, y, z) * 3)];
  for (let x = -4; x <= 4; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(y) >= 3) continue; v.set(x, y, z, f(x, y, z)); }
  v.box(-2, -3, 3, 2, -1, 4, '#d9b48a'); v.box(-1, -1, 4, 1, -1, 5, '#17110f'); v.set(0, -2, 5, '#17110f'); v.box(-1, -3, 4, 1, -3, 4, '#6a2f2a');   // snout, nose, mouth
  v.set(-2, 1, 4, '#fff'); v.set(2, 1, 4, '#fff'); v.set(-2, 1, 5, '#14100e'); v.set(2, 1, 5, '#14100e'); v.set(-3, 2, 4, '#14100e'); v.set(3, 2, 4, '#14100e');   // eyes + brows
  v.box(-4, 3, -1, -3, 4, 1, f(1, 2, 3)); v.box(3, 3, -1, 4, 4, 1, f(3, 2, 1)); v.set(-4, 4, 0, '#d9b48a'); v.set(4, 4, 0, '#d9b48a');   // ears peek out
  for (let x = -5; x <= 5; x++) for (let y = 3; y <= 6; y++) for (let z = -4; z <= 4; z++) { if ((y === 6 && (Math.abs(x) > 3 || Math.abs(z) > 3)) || (Math.abs(x) === 5 && (Math.abs(z) > 3))) continue; if (Math.abs(x) >= 4 && Math.abs(z) < 2 && y < 5) continue;
    v.set(x, y, z, hash3(x, y, z) > 0.78 ? '#9fa4b4' : y === 3 ? '#8b90a2' : '#b9bdc9'); }
  v.box(-6, 3, -1, -5, 5, 1, '#a4a9b9'); v.box(5, 3, -1, 6, 5, 1, '#a4a9b9');   // folded-up ear flaps
  v.box(-1, 5, 4, 1, 6, 4, GOLD, true); v.set(0, 7, 4, GOLD);   // badge
  return v; }
function pawVox() { const v = new Vox(); v.box(-1, -5, -1, 1, 0, 1, '#7a4a2a'); v.box(-2, 0, -2, 2, 3, 2, '#7a4a2a'); v.box(-1, 2, 2, 1, 3, 2, '#d9b48a'); v.set(0, 3, 2, '#d9b48a'); return v; }
function bodyBlock() { const v = new Vox(); v.box(-6, -6, -3, 6, 0, 2, '#7a4a2a'); v.box(-6, -4, -3, 6, -3, 3, '#c8352c'); return v; }   // bear shoulders + red scarf

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };
function hillsVox(seed, base, amp) { const v = new Vox(); for (let x = -200; x < 520; x++) { const h = Math.round(base + amp * (0.55 * Math.sin(x * 0.045 + seed) + 0.3 * Math.sin(x * 0.11 + seed * 2.3) + 0.15 * Math.sin(x * 0.27 + seed))); for (let y = 0; y < h; y++) v.set(x, y, 0, '#ffffff'); } return v; }

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.8 : TL.c1;
  const progAt = (t) => 1 - (1 - smooth(seg(t, c0, c1))) ** 1.5;      // chuffs off slowly, eases to a stop
  const xAt = (t) => X0 + (X1 - X0) * progAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, VW / aspect / 2, -VW / aspect / 2, 1, 1800); scene.add(cam);
  const hh = VW / aspect / 2;
  // ---------- sky: dusk over Moscow -> sunrise over Kamchatka ----------
  const duskTex = gradTex([[0, '#060a26'], [0.45, '#141c58'], [0.72, '#3a2c78'], [0.9, '#7a3e86'], [1, '#b8527a']]); disposables.push(duskTex);
  const dawnTex = gradTex([[0, '#070d2c'], [0.4, '#1a2466'], [0.66, '#5b3a8a'], [0.82, '#c4566e'], [0.93, '#ff9a5a'], [1, '#ffc67a']]); disposables.push(dawnTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(600, 480), new THREE.MeshBasicMaterial({ map: duskTex, toneMapped: false, depthWrite: false })); cam.add(bg); disposables.push(bg.geometry, bg.material);
  const bg2 = new THREE.Mesh(new THREE.PlaneGeometry(600, 480), new THREE.MeshBasicMaterial({ map: dawnTex, toneMapped: false, depthWrite: false, transparent: true, opacity: 0 })); cam.add(bg2); disposables.push(bg2.geometry, bg2.material);
  const glowTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(glowTex);
  const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff9c58', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); cam.add(sunHalo); disposables.push(sunHalo.geometry, sunHalo.material);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(11, 24), new THREE.MeshBasicMaterial({ color: '#fff1b8', toneMapped: false, depthWrite: false })); cam.add(sun); disposables.push(sun.geometry, sun.material);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 20), new THREE.MeshBasicMaterial({ color: '#eef1ff', toneMapped: false, depthWrite: false, transparent: true })); cam.add(moon); disposables.push(moon.geometry, moon.material);
  const hillMat = (c) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); disposables.push(m); return m; };
  const hillsFar = objOf(geoOf(hillsVox(1.3, 20, 12), { jitter: 0, aoStrength: 0 }), glowMat, false); const hillsMid = objOf(geoOf(hillsVox(4.1, 15, 9), { jitter: 0, aoStrength: 0 }), glowMat, false);
  void hillMat; const tint = (o, c) => o.traverse((m) => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); disposables.push(m.material); } });
  tint(hillsFar, '#2b2f78'); tint(hillsMid, '#383c8e'); hillsFar.scale.set(0.9, 0.9, 1); hillsMid.scale.set(1, 0.95, 1); cam.add(hillsFar, hillsMid);
  // ---------- stage ----------
  const ground = objOf(geoOf(groundVox(), { jitter: 0.02 })); scene.add(ground);
  const basils = objOf(geoOf(basilsVox(), { jitter: 0.03 })); basils.position.set(30, 0, -24); basils.scale.setScalar(0.74); scene.add(basils);
  const kremlin = objOf(geoOf(kremlinVox(), { jitter: 0.03 })); kremlin.position.set(66, 0, -30); kremlin.scale.setScalar(0.72); scene.add(kremlin);
  const volcano = objOf(geoOf(volcanoVox(), { jitter: 0.03 })); volcano.position.set(286, -1, -46); volcano.scale.setScalar(0.78); scene.add(volcano);
  const pineG = [0, 1, 2].map((s) => geoOf(pineVox(s * 13 + 3), { jitter: 0.05 }));
  const NP = lite ? 26 : 44;
  for (let i = 0; i < NP; i++) { const px = 112 + i * (176 / NP) + (hash3(i, 1, 2) - 0.5) * 6; const pz = -(14 + hash3(i, 2, 2) * 26); if (px > 192) continue; const o = objOf(pineG[i % 3]); o.position.set(px, 0, pz); o.scale.setScalar(0.85 + hash3(i, 3, 2) * 0.55); o.rotation.y = hash3(i, 4, 2) * 6; scene.add(o); }
  for (let i = 0; i < 6; i++) { const o = objOf(pineG[i % 3]); o.position.set(-60 + i * 11, 0, -(34 + hash3(i, 6, 2) * 8)); o.scale.setScalar(1.1); scene.add(o); }
  POSTS.forEach((px, k) => { const o = objOf(geoOf(clockPostVox(k), { jitter: 0.02 })); o.position.set(px, 0, -8); scene.add(o); });
  // ---------- train ----------
  const train = new THREE.Group(); scene.add(train);
  train.add(objOf(geoOf(locoVox(), { jitter: 0.03 })));
  const tender = objOf(geoOf(tenderVox())); tender.position.set(-14, 0, 0); train.add(tender);
  const carG = geoOf(carVox()); [-40, -65].forEach((px) => { const c = objOf(carG); c.position.set(px, 0, 0); train.add(c); });
  const bodyB = objOf(geoOf(bodyBlock())); bodyB.position.set(4, 11, 0); train.add(bodyB);
  const bear = objOf(geoOf(bearVox(), { jitter: 0.03 })); const bearG = new THREE.Group(); bearG.add(bear); bearG.position.set(4, 13.5, 3.5); train.add(bearG);
  const paw = objOf(geoOf(pawVox())); const pawG = new THREE.Group(); pawG.add(paw); pawG.position.set(8.5, 10, 6.5); train.add(pawG);
  const wheelDrv = geoOf(wheelVox(4, '#26262e', '#d9a640')), wheelSm = geoOf(wheelVox(2, '#26262e', '#d9a640')), wheelCar = geoOf(wheelVox(2, '#1c1c24', '#8e92a6'));
  const wheels = []; const addW = (g, x, z, sgn) => { const o = objOf(g, solidMat, true); const p = new THREE.Group(); p.position.set(x, g === wheelDrv ? 4.5 : 2.5, z); p.add(o); o.position.z = sgn > 0 ? -0.5 : -0.5; train.add(p); wheels.push({ p, r: g === wheelDrv ? 4 : 2 }); return p; };
  [12, 19, 26].forEach((x) => [5, -6].forEach((z) => addW(wheelDrv, x, z, 1))); [3.5].forEach((x) => [5, -6].forEach((z) => addW(wheelSm, x - 0.5, z, 1)));
  [-11, -4].forEach((x) => [5, -6].forEach((z) => addW(wheelSm, x, z, 1))); [-37, -30, -62, -55].forEach((x) => [5, -6].forEach((z) => addW(wheelCar, x - 0.0, z, 1)));
  const rodV = new Vox(); rodV.box(-9, -1, 0, 9, 0, 0, '#d9d4c0'); const rodGeo = geoOf(rodV); const rod = objOf(rodGeo); const rodG = new THREE.Group(); rodG.add(rod); train.add(rodG);
  // steam puffs and the whistle plume: instanced cubes that grow and fade out
  const NS = lite ? 22 : 30, NW = 12; const puffGeo = new THREE.BoxGeometry(1, 1, 1); disposables.push(puffGeo);
  const puffMat = new THREE.MeshStandardMaterial({ color: '#eef1fb', roughness: 1, emissive: '#8f9ac8', emissiveIntensity: 0.35 }); disposables.push(puffMat);
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, NS + NW); puffs.frustumCulled = false; puffs.castShadow = false; scene.add(puffs);
  const dm = new THREE.Object3D(); const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  // ---------- light: low warm sun from the front-left, cool fill ----------
  scene.add(new THREE.HemisphereLight('#a8b8ff', '#5a4a6a', 1.2));
  const key = new THREE.DirectionalLight('#ffc98f', 3.0); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 62, bottom: -62, near: 1, far: 460 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.07; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7f9bff', 0.9); rim.position.set(60, 50, -40); scene.add(rim);
  // ---------- stars ----------
  const pxPerUnit = CH / (VW / aspect);
  const NST = lite ? 30 : 60; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NST * 3), 3));
  const sm = new THREE.PointsMaterial({ size: 0.9 * pxPerUnit, sizeAttenuation: false, map: glowTex, color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }); const stars = new THREE.Points(sg, sm); stars.frustumCulled = false; cam.add(stars); disposables.push(sg, sm);
  const stD = Array.from({ length: NST }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 220, y: 16 + hash3(i, 2, 9) * 70, ph: hash3(i, 3, 9) * 6.28 }));

  const dir = new THREE.Vector3(-0.38, 0.17, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    const p = progAt(t), x = xAt(t); const cnt = Math.round(from + (to - from) * clamp01(p));
    const rolled = (X1 - X0) * p; const jig = p > 0.02 && p < 0.99 ? 1 : 0;
    train.position.set(x, 0, 0);
    // wheels roll with the distance; the side rod rides the middle driver's crank
    wheels.forEach((w) => { w.p.rotation.z = -x / w.r; });
    { const a = -x / 4; rodG.position.set(19 + Math.cos(a) * 1.8 - 0, 4.5 + Math.sin(a) * 1.8, 6.5); }
    train.position.y = jig * Math.abs(Math.sin(x * 0.9)) * 0.12;
    // the bear leans out and bobs with the chuffing, then waves when the train stops; a toot of steam
    const wave = smooth(seg(t, c1 - 0.15, c1 + 0.15));
    bearG.position.set(4, 13.5 + jig * Math.sin(x * 0.9) * 0.35 + wave * 0.4, 3.5); bearG.rotation.z = Math.sin(t * 5.5) * 0.03 * (1 - wave) + wave * Math.sin((t - c1) * 9) * 0.08;
    pawG.rotation.z = -0.1 - wave * (0.55 + 0.5 * Math.sin((t - c1) * 14)); pawG.rotation.x = 0; pawG.visible = true; pawG.position.set(8.5, 9 + wave * 1.8, 6.5);
    // puffs (chimney local x = 28, top y = 21)
    for (let i = 0; i < NS; i++) { const te = i * 0.105 - 0.6; const age = t - te; const L = 1.9;
      if (age < 0 || age > L) { puffs.setMatrixAt(i, hide); continue; }
      const xe = xAt(Math.max(0, te)) + 28; const px = xe - age * (18 * progAt(te) + 3) + Math.sin(i * 2.1) * 0.8; const py = 22 + age * 8 + age * age * 1.5; const sz = (1.6 + age * 3.2) * (1 - (age / L) ** 3);
      dm.position.set(px, py, Math.sin(i * 1.7) * 1.2); dm.rotation.set(age * 0.8 + i, age * 0.5, i); dm.scale.setScalar(sz); dm.updateMatrix(); puffs.setMatrixAt(i, dm.matrix); }
    for (let i = 0; i < NW; i++) { const te = c1 + 0.02 + i * 0.03; const age = t - te; const L = 0.8;
      if (age < 0 || age > L) { puffs.setMatrixAt(NS + i, hide); continue; }
      const ax = (i % 4 - 1.5) * 0.9, up = 18 * (1 - Math.exp(-3.5 * age)) / 3.5 * (0.7 + (i % 3) * 0.25);
      dm.position.set(x + 17.5 + ax * age * 5, 19 + up, Math.sin(i * 2.3) * 1.2); dm.rotation.set(age * 2, age, i); dm.scale.setScalar((1.2 + age * 2.4) * (1 - (age / L) ** 2)); dm.updateMatrix(); puffs.setMatrixAt(NS + i, dm.matrix); }
    puffs.instanceMatrix.needsUpdate = true;
    // camera: follows the locomotive, then opens up to show the volcano
    const open = smooth(seg(t, c1 - 0.9, c1 + 0.25)); void rolled;
    target.set(x + 5 + 24 * open, 27 + 2 * open, 0); cam.position.copy(target).addScaledVector(dir, 900); cam.lookAt(target); cam.zoom = 1.18 - 0.14 * open + 0.03 * smooth(seg(t, c1, TL.D)); cam.updateProjectionMatrix();
    key.position.set(target.x - 120, target.y + 70, target.z + 90); key.target.position.copy(target);
    // sky + parallax
    const dawn = smooth(clamp01((x - 30) / (X1 - 60)));
    bg2.material.opacity = dawn; bg.position.set(0, 0, -1400); bg2.position.set(0, 0, -1399);
    { const sx = hh * 0.02 + 18; sun.position.set(sx, -hh * 0.55 + dawn * hh * 0.5, -1380); sunHalo.position.set(sx, sun.position.y, -1381); sunHalo.material.opacity = 0.85 * dawn; sun.material.opacity = 1; }
    moon.position.set(-24, hh * 0.52, -1380); moon.material.opacity = 1 - dawn;
    hillsFar.position.set(-80 - x * 0.1, -hh * 0.68, -1300); hillsMid.position.set(-90 - x * 0.2, -hh * 0.78, -1290);
    { const a = stars.geometry.attributes.position; stD.forEach((s, i) => a.setXYZ(i, ((s.x * 0.5 - x * 0.04 + 200) % 100) - 50 || 0, hh * (0.2 + 0.75 * ((s.y - 16) / 70)), -1350 + 0.01 * Math.sin(t * 3 + s.ph))); a.needsUpdate = true; stars.material.opacity = 0.85 * (1 - dawn * 0.8); }
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); puffs.dispose?.(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
