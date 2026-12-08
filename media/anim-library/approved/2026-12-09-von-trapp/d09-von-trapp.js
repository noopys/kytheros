// Dec 9 (Kytheros Day 30) Q5 answer animation: "The real von Trapp children" (The Sound of Music shows seven von Trapp children.
// How many children did the real Captain Georg von Trapp have?)
// An alpine meadow on a hilltop: snowy Alps and a blue sky behind, rolling green hills with pines, and on the crest a tiny Maria
// twirling with her arms out. In front, the Captain (navy naval uniform with gold buttons and shoulder boards, white peaked cap,
// silver bosun's whistle in his mouth) stands at the left end of the famous stair-step line-up: seven children in matching navy
// sailor suits, tallest to smallest. The count starts at the question's seven. Every step of the count he blows the whistle (gold
// music notes pop out of it) and another child runs in from the right to join the line (the line wraps onto the hillside steps
// behind, the camera eases back); a guess below seven sends the youngest running off instead. Children drawn = the guess, capped
// at 30 on screen; the gold number still runs to the real guess (k/M/B/T). At the guess everyone jumps with arms up, the Captain's
// cap pops off with a big blast and meadow petals burst. Nothing in the set depends on the real answer.
// createScene({ canvas, W, H, from = 7, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'CHILDREN';
export const UNIT1 = 'CHILD';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T']]; let i = n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0, k = n / U[i][0], r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
  if (r >= 1000 && i < 2) { i++; r = 1; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.3, outStart: 3.22 };
const MAXN = 1e15, BASE = 7, CAPX = 23, SC = 0.6, SP = 7, X0 = 9, FLOORY = 36, P = 1.7, RUNX = 30, PI = Math.PI;
const ROWS = [{ n: 12, x: 0, z: 0, lvl: 0 }, { n: 9, x: 4.5, z: -11.25, lvl: 3 }, { n: 9, x: 4, z: -20.25, lvl: 6 }];   // front line, then two hillside steps

// ---------------- palette ----------------
const NAVY = '#22306e', NAVY_D = '#18235a', NAVY_L = '#3a4ea6', WHITE = '#f8f8f3', STRIPE = '#e4e9f6', SHOE = '#2b2228', SOCK = '#f4f2ec';
const SKIN = '#f7c9a2', SKIN_D = '#e3a982', CHEEK = '#f29a92', EYE = '#2a1c1c', MOUTH = '#b8504a', RED = '#d8363c';
const GOLD = '#f4c53c', GOLD_D = '#c8941e', SILVER = '#e3e8f0', SILVER_D = '#9aa3b4';
const dk = (hex, k = 0.72) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// ---------------- children ----------------
// voxel coords: feet at y 0, faces +z, x to the viewer's right. Returns body + arm/leg voxels (in body coords) and their pivots.
function kidVox({ h, girl, hair, style = 'short', hat = false, tie = RED, bow = null }) {
  const HEAD = 7, T = Math.max(6, Math.round((h - HEAD - 1) * 0.42)), L = h - HEAD - 1 - T, y1 = L + T - 1, hy = L + T;
  const b = new Vox(), hd = dk(hair, 0.74);
  const hc = (x, y, z) => ((x * 3 + z * 5 + y) % 4 === 0 ? hd : hair);
  // sailor top: navy, white collar over the shoulders, a striped V front with a red neckerchief knot, a square flap at the back
  b.box(-3, L, -2, 3, y1, 1, NAVY); b.box(-3, L, -2, 3, L, 1, NAVY_D);
  b.box(-3, y1, -2, 3, y1, 1, WHITE);
  const fl = Math.min(3, T - 3);
  for (let d = 0; d <= fl; d++) { const e = 3 - d; for (let x = -3; x <= 3; x++) { if (Math.abs(x) === e) b.set(x, y1 - d, 1, WHITE); else if (Math.abs(x) < e) b.set(x, y1 - d, 1, d % 2 ? NAVY_L : STRIPE); } }
  b.set(0, y1 - fl - 1, 2, tie); b.set(-1, y1 - fl, 2, tie); b.set(1, y1 - fl, 2, tie); b.set(0, y1 - fl, 2, dk(tie, 0.8));
  for (let d = 1; d <= fl; d++) for (let x = -3; x <= 3; x++) b.set(x, y1 - d + 1, -3, (Math.abs(x) === 3 || d === fl) ? WHITE : NAVY_L);
  if (girl) {   // pleated navy skirt with a white hem stripe
    for (let y = L - 2; y <= L - 1; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 2; z++) b.set(x, y, z, (x + 8) % 2 ? NAVY : NAVY_D);
    b.box(-4, L - 3, -3, 4, L - 3, 2, (x) => ((x + 8) % 2 ? NAVY : NAVY_D)); b.box(-4, L - 3, 2, 4, L - 3, 2, WHITE); b.box(-4, L - 3, -3, -4, L - 3, 2, WHITE); b.box(4, L - 3, -3, 4, L - 3, 2, WHITE);
  } else b.box(-1, L - 1, -1, 1, L - 1, 1, NAVY);
  // head
  b.box(-3, hy, -3, 3, hy + 6, 2, SKIN);
  for (const s of [-1, 1]) { b.set(s * 2, hy + 3, 2, EYE); b.set(s * 2, hy + 4, 2, EYE); b.set(s * 2, hy + 2, 2, CHEEK); b.set(s * 4, hy + 3, 0, SKIN_D); }
  b.box(-1, hy + 1, 2, 1, hy + 1, 2, MOUTH); b.set(0, hy + 2, 3, SKIN_D);
  // hair
  b.box(-3, hy + 7, -3, 3, hy + 7, 2, hc);
  if (!girl) {
    b.box(-3, hy + 6, 2, 3, hy + 6, 2, hc); b.box(-3, hy + 5, 2, -1, hy + 5, 2, hc);
    for (const s of [-1, 1]) b.box(s * 3, hy + 4, -3, s * 3, hy + 6, 0, hc);
    b.box(-3, hy + 1, -3, 3, hy + 6, -3, hc); b.set(1, hy + 8, 0, hair); b.set(0, hy + 8, -1, hair);
  } else {
    const low = style === 'long' ? hy - 3 : style === 'bob' ? hy + 1 : hy + 3;
    b.box(-3, hy + 5, 2, 3, hy + 6, 2, hc); b.set(0, hy + 5, 2, SKIN);
    for (const s of [-1, 1]) { b.box(s * 4, low, -3, s * 4, hy + 6, 1, hc); b.box(s * 4, hy + 2 > low ? hy + 2 : low, 2, s * 4, hy + 6, 2, hc); }
    b.box(-3, style === 'long' ? hy - 5 : style === 'bob' ? hy : hy + 2, -4, 3, hy + 6, -4, hc); b.box(-3, hy + 6, -4, 3, hy + 7, -4, hc);
    if (style === 'braids') for (const s of [-1, 1]) { b.box(s * 5, hy + 1, -1, s * 5, hy + 4, 0, hc); b.box(s * 6, hy - 1, -1, s * 6, hy + 2, 0, hc); b.box(s * 5, hy + 5, -1, s * 5, hy + 5, 0, bow || RED); b.set(s * 6, hy + 5, -1, bow || RED); b.set(s * 6, hy + 4, 0, bow || RED); }
    if (bow && style !== 'braids') { b.box(1, hy + 8, -1, 3, hy + 8, 0, bow); b.set(2, hy + 9, -1, bow); b.set(4, hy + 8, -1, bow); b.set(4, hy + 7, -1, bow); }
  }
  if (hat) { b.box(-4, hy + 7, -4, 4, hy + 7, 3, WHITE); b.box(-3, hy + 8, -3, 3, hy + 9, 2, WHITE); b.box(-3, hy + 8, 2, 3, hy + 8, 2, NAVY); for (let y = hy + 8; y <= hy + 10; y++) b.set(0, y, 0, WHITE); }
  // arms (shoulder pivot) and legs (hip pivot), in body coords
  const arms = [-1, 1].map((s) => { const a = new Vox(); const xa = s * 4, xb = s * 5;
    a.box(xa, L + 2, -1, xb, y1, 0, NAVY); a.box(xa, y1, -1, xb, y1, 0, WHITE); a.box(xa, L + 1, -1, xb, L + 1, 0, WHITE); a.box(xa, L - 1, -1, xb, L, 0, SKIN);
    return { v: a, p: [s * 4.5, y1, -0.5] }; });
  const legs = [-1, 1].map((s) => { const g = new Vox(); const xa = s < 0 ? -3 : 1, xb = s < 0 ? -1 : 3; const ks = Math.max(3, Math.round(L * 0.45));
    g.box(xa, 0, -1, xb, 1, 1, SHOE); g.box(xa, 0, 2, xb, 0, 2, SHOE); g.box(xa, 2, -1, xb, ks, 1, SOCK); g.box(xa, ks, -1, xb, ks, 1, girl ? WHITE : NAVY_L);
    if (girl) { if (L - 1 >= ks + 1) g.box(xa, ks + 1, -1, xb, L - 1, 1, SKIN); } else { if (L - 4 >= ks + 1) g.box(xa, ks + 1, -1, xb, L - 4, 1, SKIN); g.box(xa, Math.max(ks + 1, L - 3), -1, xb, L - 1, 1, NAVY); }
    return { v: g, p: [s * 2, L - 0.5, 0] }; });
  return { body: b, arms, legs, h };
}
// the seven film children, tallest to smallest
const FILM = [
  { h: 38, girl: true, hair: '#7a4a2a', style: 'long' }, { h: 35, girl: false, hair: '#4a2e1e' }, { h: 32, girl: true, hair: '#d9b25e', style: 'long' },
  { h: 30, girl: false, hair: '#8a5a30' }, { h: 27, girl: true, hair: '#8a4426', style: 'bob', bow: RED }, { h: 24, girl: true, hair: '#5a3520', style: 'bob', bow: '#f08ab0' },
  { h: 21, girl: true, hair: '#ddb563', style: 'braids', bow: '#f08ab0' }];
// extra children who run in (shared looks)
const EXTRA = [
  { h: 22, girl: false, hair: '#c08a4a', hat: true }, { h: 20, girl: true, hair: '#6a3a20', style: 'braids', bow: RED }, { h: 24, girl: false, hair: '#3a261a', tie: '#2a8ad8' },
  { h: 19, girl: true, hair: '#e8c070', style: 'bob', bow: '#58a8f0' }, { h: 23, girl: true, hair: '#9a5a2a', style: 'long', tie: '#2a8ad8' }, { h: 21, girl: false, hair: '#d8b070', hat: true }];

// ---------------- the Captain ----------------
const CNV = '#1d2a5e', CNV_D = '#141e48', CNV_L = '#2d3f86', CHAIR = '#2a1d16';
function thick(v, a, b, col) { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), 1); for (let i = 0; i <= n; i++) { const k = i / n; const x = Math.round(a[0] + (b[0] - a[0]) * k), y = Math.round(a[1] + (b[1] - a[1]) * k), z = Math.round(a[2] + (b[2] - a[2]) * k);
  const c = typeof col === 'function' ? col(i, n) : col; for (let dx = 0; dx <= 1; dx++) for (let dy = 0; dy <= 1; dy++) for (let dz = 0; dz <= 1; dz++) v.set(x + dx, y + dy, z + dz, c); } }
function captainVox() {
  const v = new Vox();
  for (const s of [-1, 1]) { const xa = s < 0 ? -4 : 1, xb = s < 0 ? -1 : 4; v.box(xa, 0, -2, xb, 1, 2, '#141117'); v.box(xa, 0, 3, xb, 0, 3, '#141117'); v.box(xa, 2, -1, xb, 19, 1, CNV); v.box(s < 0 ? -1 : 1, 2, 1, s < 0 ? -1 : 1, 15, 1, CNV_D); }
  v.box(-1, 15, -1, 1, 19, 1, CNV);
  // double-breasted naval coat
  v.box(-5, 16, -3, 5, 20, 2, CNV); v.box(-4, 21, -2, 4, 36, 2, CNV); v.box(-5, 16, 2, 5, 16, 2, CNV_D);
  v.box(1, 16, 3, 1, 30, 3, CNV_D);
  for (const y of [21, 24, 27]) { v.set(-2, y, 3, GOLD); v.set(3, y, 3, GOLD); }
  for (let r = 31; r <= 36; r++) { const w = r >= 35 ? 2 : r >= 33 ? 1 : 0; for (let x = -w; x <= w; x++) v.set(x, r, 2, WHITE); v.set(-w - 1, r, 3, CNV_L); v.set(w + 1, r, 3, CNV_L); }
  v.box(0, 31, 3, 0, 35, 3, '#141418');
  [RED, WHITE, RED].forEach((c, i) => v.set(2 + i, 32, 3, c)); [GOLD, '#2a8a4a', GOLD].forEach((c, i) => v.set(2 + i, 31, 3, c)); v.set(3, 29, 3, GOLD_D);
  for (const s of [-1, 1]) { v.box(s * 4, 36, -2, s * 5, 36, 1, GOLD); v.box(s * 5, 35, -2, s * 5, 35, 1, GOLD_D); }
  // head (stern, clean-shaven, dark slicked hair at the sides)
  v.box(-4, 37, -4, 4, 43, 3, SKIN); for (let z = -4; z <= 3; z++) { v.set(-4, 37, z, null); v.set(4, 37, z, null); } v.box(-4, 37, -4, 4, 37, -4, null);
  for (const s of [-1, 1]) { v.set(s * 2, 41, 3, EYE); v.set(s * 3, 41, 3, WHITE); v.set(s * 1, 42, 3, CHAIR); v.set(s * 2, 42, 3, CHAIR); v.set(s * 3, 43, 3, CHAIR); v.set(s * 3, 39, 3, '#efa08e'); v.box(s * 5, 40, -1, s * 5, 41, 0, SKIN_D); }
  v.set(0, 40, 4, SKIN_D); v.set(0, 39, 4, SKIN_D); v.set(-1, 38, 3, '#c07060'); v.set(1, 38, 3, '#c07060');
  for (const s of [-1, 1]) v.box(s * 4, 39, -4, s * 4, 43, 0, CHAIR); v.box(-4, 38, -4, 4, 43, -4, CHAIR); v.box(-4, 43, 3, -2, 43, 3, CHAIR); v.box(2, 43, 3, 4, 43, 3, CHAIR);
  // bosun's whistle in his mouth, held by his right hand, on a silver chain
  v.box(0, 38, 3, 0, 38, 6, SILVER); v.box(-1, 37, 7, 1, 38, 8, SILVER); v.box(0, 36, 7, 0, 36, 8, SILVER_D); v.set(0, 39, 8, SILVER_D);
  for (const [x, y, z] of [[1, 36, 6], [2, 35, 5], [2, 34, 4], [2, 33, 3], [1, 32, 3]]) v.set(x, y, z, SILVER_D);
  thick(v, [-6, 34, -1], [-8, 29, 2], CNV); thick(v, [-8, 29, 2], [-5, 32, 5], (i, n) => (i >= n ? GOLD : CNV)); v.box(-4, 33, 6, -1, 36, 7, SKIN); v.box(-3, 36, 6, -2, 37, 6, SKIN);
  return v;
}
function capVox() { const v = new Vox(); v.box(-4, 0, -4, 4, 1, 3, '#1a1a22'); v.box(-1, 0, 4, 1, 1, 4, GOLD); v.set(0, 1, 5, GOLD_D);
  v.box(-5, 2, -5, 5, 2, 4, WHITE); v.box(-4, 3, -4, 4, 3, 3, WHITE); v.box(-4, 0, 4, 4, 0, 6, '#121218'); v.box(-3, 0, 6, 3, 0, 6, GOLD_D); return v; }
function capArmVox() { const v = new Vox(); v.box(5, 26, -1, 6, 35, 0, CNV); v.box(5, 25, -1, 6, 25, 0, GOLD); v.box(5, 24, -1, 6, 24, 0, CNV); v.box(5, 22, -1, 6, 23, 0, SKIN); return v; }

// ---------------- Maria on the hilltop ----------------
function mariaVox() {
  const v = new Vox(); const DR = '#4a5684', DRD = '#394370', BL = '#f6f4ee', HR = '#e6c46e', HRD = '#c9a24e';
  v.box(-2, 0, -1, -1, 1, 1, '#5a3a24'); v.box(1, 0, -1, 2, 1, 1, '#5a3a24'); v.box(-2, 2, 0, -1, 4, 0, SKIN); v.box(1, 2, 0, 2, 4, 0, SKIN);
  for (let y = 4; y <= 13; y++) { const r = 2.8 + (13 - y) * 0.45; for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z); if (d > r || (d < r - 1.4 && y < 12)) continue; v.set(x, y, z, (Math.round((Math.atan2(z, x) + 4) * 2.2) & 1) ? DR : DRD); } }
  v.box(-3, 14, -2, 3, 19, 2, DR); v.box(-1, 17, 2, 1, 19, 2, BL); v.box(-3, 20, -2, 3, 20, 2, BL);
  for (const s of [-1, 1]) { v.box(s * 4, 19, -1, s * 10, 20, 0, BL); v.box(s * 11, 19, -1, s * 12, 20, 0, SKIN); }
  v.box(-3, 21, -3, 3, 27, 2, SKIN); for (const s of [-1, 1]) { v.set(s * 2, 24, 2, EYE); v.set(s * 2, 23, 2, CHEEK); } v.set(0, 22, 2, '#a03a3a');
  v.box(-3, 28, -3, 3, 28, 2, HR); v.box(-3, 26, 2, 3, 27, 2, HR); v.set(1, 26, 2, SKIN); v.set(0, 26, 2, SKIN);
  for (const s of [-1, 1]) v.box(s * 4, 23, -3, s * 4, 28, 1, (x, y) => (y % 2 ? HR : HRD)); v.box(-3, 22, -4, 3, 28, -4, HRD);
  return v;
}

// ---------------- the set (backdrop: screen-facing layers in design units, ~100 tall) ----------------
function rangeVox(peaks, base, c, seed, xr = 104) {
  const v = new Vox();
  for (let x = -xr; x <= xr; x++) {
    let h = 0, pk = null; for (const p of peaks) { const hh = p[1] * (1 - Math.abs(x - p[0]) / p[2]) + (hash3(x, seed, 3) - 0.5) * 1.4; if (hh > h) { h = hh; pk = p; } }
    if (h <= 0) continue;
    const top = Math.round(h), lit = x <= pk[0];
    const snow = pk[1] * c.snow + Math.sin(x * 0.9 + seed) * 1.6 + (hash3(x, seed, 9) - 0.5) * 2.4;
    for (let y = -6; y <= top; y++) {
      let col = lit ? c.lit : c.shade; if (hash3(x, y, seed) > 0.84) col = lit ? c.lit2 : c.shade2;
      if (y >= snow || (y >= snow - 5 && (x * 7 + y * 3 + seed * 5 + 400) % 6 === 0)) col = lit ? c.snowL : c.snowS;
      v.set(x, base + y, 0, col);
    }
  }
  return v;
}
const hillTop = (x) => -9 + 4.5 * Math.sin(x * 0.07 + 0.6) + 2.5 * Math.sin(x * 0.17 + 2.1) + 10 * Math.exp(-(((x - 26) / 13) ** 2));
function hillsVox() {
  const v = new Vox(); const G = ['#5cab4c', '#54a247', '#63b352'], GS = ['#468c3e', '#41843a'];
  for (let x = -104; x <= 104; x++) { const ty = Math.round(hillTop(x)), lit = hillTop(x + 2) >= hillTop(x - 2);
    for (let y = -50; y <= ty; y++) { const d = ty - y; let c = lit || d > 6 ? G[Math.floor(hash3(x, y, 4) * 3)] : GS[Math.floor(hash3(x, y, 5) * 2)];
      if (d > 3 && hash3(x, y, 7) > 0.985) c = ['#ffffff', '#ffe066', '#f59ac0', '#b89cf0'][Math.floor(hash3(x, y, 8) * 4)];
      v.set(x, y, 0, c); } }
  for (const [px, s] of [[-62, 1], [-55, 0.8], [-38, 1.1], [-31, 0.85], [-6, 0.9], [2, 1.05], [52, 0.95], [60, 1.15], [70, 0.9]]) {
    const by = Math.round(hillTop(px)) - 1, H = Math.round(14 * s);
    v.box(px, by, 1, px, by + 2, 1, '#6a4a2e');
    for (let r = 0; r < H; r++) { const w = Math.round((H - r) * 0.38); for (let x = -w; x <= w; x++) v.set(px + x, by + 3 + r, 1, (x < 0) === (r % 3 !== 0) ? '#2f6e3c' : '#24583a'); }
  }
  return v;
}
function cloudVox(seed) { const v = new Vox(); for (const [cx, cy, r] of [[0, 0, 4], [-5, -1, 3], [5, -1, 3.2], [2, 2, 3]]) for (let x = -9; x <= 9; x++) for (let y = -4; y <= 6; y++) if (Math.hypot(x - cx, (y - cy) * 1.2) < r + hash3(x, y, seed) * 0.6 && y >= -3) v.set(x, y, 0, y < -1 ? '#dfe8f6' : '#ffffff'); return v; }
function noteVox() { const v = new Vox(); v.box(0, 0, 0, 2, 1, 0, GOLD, true); v.box(2, 2, 0, 2, 7, 0, GOLD, true); v.set(3, 7, 0, GOLD, true); v.set(4, 6, 0, GOLD, true); v.set(4, 5, 0, GOLD, true); return v; }
// world meadow: voxel 1.5 units; the line stands on level 0, the hillside rises behind it in steps (each 2 voxels deep, 1 high)
const lvlAt = (ix, iz) => { let l = iz >= -2 ? 0 : Math.floor((-iz - 1) / 2); if (iz < -16) l += Math.round(1.4 * Math.sin(ix * 0.09) + Math.sin(ix * 0.23 + 1)); return Math.max(0, l); };
function meadowVox() {
  const v = new Vox(); const G = ['#5cb040', '#54a73b', '#63b946', '#4fa038'];
  for (let ix = -40; ix <= 100; ix++) for (let iz = -21; iz <= 62; iz++) {
    const l = lvlAt(ix, iz); let c = G[Math.floor(hash3(ix, iz, 2) * 4)];
    const r = hash3(ix, iz, 6); if (r > 0.982) c = ['#ffffff', '#ffe066', '#f59ac0', '#ffffff'][Math.floor(hash3(ix, iz, 9) * 4)];
    v.set(ix, l, iz, c); const front = lvlAt(ix, iz + 1); for (let y = front; y < l; y++) v.set(ix, y, iz, y === l - 1 ? '#4a9436' : '#3f8530');
    if (l === 0) v.set(ix, -1, iz, '#4f8a36');
  }
  return v;
}

export function createScene({ canvas, W: CW, H: CH, from = BASE, to = 12, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(MAXN, Math.round(Number(from) || 0)));
  const delta = Math.abs(to - from), lo = Math.min(from, to), hi = Math.max(from, to);
  const { c0 } = TL; const c1 = delta <= 3 ? 1.5 : TL.c1; const tJ = c1 + 0.06;
  const lvAt = (t) => delta ? 1 - (1 - seg(t, c0, c1)) ** P : 0;
  const tOf = (lv) => c0 + (1 - (1 - clamp01(lv)) ** (1 / P)) * (c1 - c0);
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.02, envMapIntensity: 0.55 }); disposables.push(mat);
  const flatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.3 }); disposables.push(flatMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, { cast = true, recv = true, m = mat } = {}) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };
  // frustum: at least 88 wide and 100 tall in design units, so short (wide) stages keep the whole picture
  const halfW = Math.max(44, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const dir = new THREE.Vector3(0, 0.3, 1).normalize(); const COS = dir.z, target = new THREE.Vector3();
  cam.position.copy(dir).multiplyScalar(800); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);

  // ---- backdrop pinned to the screen (stays put while the camera eases back) ----
  const pins = new THREE.Group(); scene.add(pins);
  const bb = new THREE.Group(); bb.quaternion.copy(cam.quaternion); bb.position.copy(dir).multiplyScalar(-170); pins.add(bb);
  { const n = 128, d = new Uint8Array(n * 4); const top = new THREE.Color('#4f93dc'), bot = new THREE.Color('#bfe3f8'); for (let i = 0; i < n; i++) { const y = lerp(-60, 60, i / (n - 1)); const k = clamp01((y + 10) / 50); const c = top.clone().lerp(bot, 1 - k);
      d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = Math.round(255 * (1 - smooth(seg(y, 6, 40))) * 0.96); }
    const tx = new THREE.DataTexture(d, 1, n); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; tx.magFilter = THREE.LinearFilter; disposables.push(tx);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); sky.position.set(0, 0, -40); bb.add(sky); disposables.push(sky.geometry, sky.material); }
  const far = add(bb, geoOf(rangeVox([[-70, 24, 22], [-46, 30, 26], [-20, 26, 24], [6, 34, 28], [34, 28, 24], [62, 32, 26], [90, 24, 22]], -12, { lit: '#93a5d0', shade: '#7486b8', lit2: '#a0b0d8', shade2: '#6a7cb0', snowL: '#eef3ff', snowS: '#c6d2ee', snow: 0.66 }, 3), { jitter: 0.02 }), { cast: false, recv: false, m: flatMat }); far.position.z = -30;
  const clouds = [[-44, 15, 1], [42, 19, 2]].map(([x, y, s]) => { const c = add(bb, geoOf(cloudVox(s), { jitter: 0.02 }), { cast: false, recv: false, m: flatMat }); c.position.set(x, y, -26); c.scale.setScalar(s === 3 ? 0.7 : 1); return { c, x }; });
  const near = add(bb, geoOf(rangeVox([[-84, 18, 18], [-58, 22, 20], [-30, 16, 18], [-8, 24, 20], [20, 18, 18], [48, 26, 22], [78, 20, 20]], -14, { lit: '#6f7fa2', shade: '#525f82', lit2: '#7c8cae', shade2: '#4a5678', snowL: '#f6f8ff', snowS: '#ccd6ec', snow: 0.7 }, 7), { jitter: 0.03 }), { cast: false, recv: false, m: flatMat }); near.position.z = -20;
  const hills = add(bb, geoOf(hillsVox(), { jitter: 0.03 }), { cast: false, recv: false, m: flatMat }); hills.position.z = -10;
  const maria = new THREE.Group(); bb.add(maria); maria.position.set(26, hillTop(26) + 0.4, -4);
  add(maria, geoOf(mariaVox(), { jitter: 0.02, scale: 0.5 }), { cast: false, recv: false });

  // ---- the meadow (world) ----
  const world = new THREE.Group(); scene.add(world);
  add(world, geoOf(meadowVox(), { jitter: 0.03, scale: 1.5, center: [0, 0.5, 0] }), { cast: false, recv: true });
  const rowY = (r) => ROWS[r].lvl * 1.5;
  const slots = []; ROWS.forEach((R, r) => { for (let j = 0; j < R.n; j++) slots.push({ r, x: X0 + SP * (R.x + j), y: rowY(r), z: R.z }); });

  // children
  const geoCache = new Map();
  const kidGeo = (spec, key) => { if (geoCache.has(key)) return geoCache.get(key); const k = kidVox(spec);
    const g = { body: geoOf(k.body, { jitter: 0.02, scale: SC }), arms: k.arms.map((a) => ({ g: geoOf(a.v, { jitter: 0.02, scale: SC, center: a.p }), p: a.p })), legs: k.legs.map((a) => ({ g: geoOf(a.v, { jitter: 0.02, scale: SC, center: a.p }), p: a.p })) };
    geoCache.set(key, g); return g; };
  const mkKid = (g) => { const root = new THREE.Group(); world.add(root); const inner = new THREE.Group(); inner.position.y = 0.5 * SC; root.add(inner); add(inner, g.body);
    const piv = (part) => { const p = new THREE.Group(); p.position.set(part.p[0] * SC, part.p[1] * SC, part.p[2] * SC); inner.add(p); add(p, part.g); return p; };
    return { root, inner, arms: g.arms.map(piv), legs: g.legs.map(piv) }; };
  const NE = to > BASE ? Math.min(to - BASE, CAPX) : 0;
  const kids = [];
  FILM.forEach((spec, i) => { const k = mkKid(kidGeo(spec, 'f' + i)); const s = slots[i]; Object.assign(k, { i, s, extra: false, tL: null });
    if (to < BASE && i >= to) k.tL = tOf((BASE - 0.5 - i) / (BASE - to));   // leaves when the shown count drops below i + 1
    kids.push(k); });
  const ORDER = [0, 3, 1, 4, 2, 5];
  for (let j = 0; j < NE; j++) { const vi = ORDER[j % 6]; const k = mkKid(kidGeo(EXTRA[vi], 'e' + vi)); const s = slots[BASE + j]; const tA = tOf((j + 0.5) / NE);
    const tS = Math.max(0.04, tA - 0.42 - (s.r ? 0.08 : 0)); Object.assign(k, { i: BASE + j, s, extra: true, tA, tS, tL: null }); kids.push(k); }
  const events = kids.map((k) => (k.extra ? k.tA : k.tL)).filter((x) => x != null).sort((a, b) => a - b);
  events.push(tJ, tJ + 0.07, tJ + 0.14);

  // the Captain
  const capt = new THREE.Group(); world.add(capt); capt.position.set(0, 0, 0.6); capt.rotation.y = 0.32;
  const cIn = new THREE.Group(); cIn.position.y = 0.5 * SC; capt.add(cIn);
  add(cIn, geoOf(captainVox(), { jitter: 0.02, scale: SC }));
  const cArm = new THREE.Group(); cArm.position.set(5.5 * SC, 35 * SC, -0.5 * SC); cIn.add(cArm); add(cArm, geoOf(capArmVox(), { jitter: 0.02, scale: SC, center: [5.5, 35, -0.5] }));
  const cap = new THREE.Group(); cap.position.set(0, 44 * SC, 0); cIn.add(cap); add(cap, geoOf(capVox(), { jitter: 0.02, scale: SC }));
  const tipL = new THREE.Vector3(0.5 * SC, 38 * SC, 8.5 * SC), tip = new THREE.Vector3();
  // whistle notes + toot dashes
  const noteG = geoOf(noteVox(), { jitter: 0, scale: 0.62, center: [2, 3, 0] });
  const notes = Array.from({ length: 6 }, () => { const n = add(world, noteG, { cast: false, recv: false }); n.visible = false; return n; });
  const dashV = new Vox(); dashV.box(0, 0, 0, 4, 0, 0, '#ffffff', true); const dashG = geoOf(dashV, { jitter: 0, scale: 0.55, center: [-2, 0, 0] });
  const puff = new THREE.Group(); world.add(puff); const dashes = [-0.55, 0, 0.55].map((a) => { const d = new THREE.Group(); d.rotation.z = a; puff.add(d); const m = add(d, dashG, { cast: false, recv: false }); m.position.x = 2.4; return d; });

  // light: warm afternoon sun from the upper left, cool sky fill, a soft rim
  scene.add(new THREE.HemisphereLight('#d8ecff', '#4a6a34', 0.85));
  const key = new THREE.DirectionalLight('#fff0d6', 2.3); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 70, bottom: -70, near: 1, far: 400 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#a8c8ff', 1.1); rim.position.set(40, 50, -70); scene.add(rim);
  const fill = new THREE.DirectionalLight('#ffe2c0', 0.4); fill.position.set(60, 20, 60); scene.add(fill);

  // overlay: meadow petals burst at the guess
  const pxPerUnit = CH / (2 * halfH);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.3; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const NP = lite ? 40 : 80; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NP * 3), 3));
  const pm = new THREE.PointsMaterial({ size: 2.1 * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }); const petals = new THREE.Points(pg, pm); petals.frustumCulled = false; ov.add(petals); disposables.push(pg, pm);
  const PCOL = ['#ffffff', '#ffe26a', '#ff9ac0', '#9fd0ff', '#ff6a6a'];
  const pD = Array.from({ length: NP }, (_, i) => ({ a: PI * (0.08 + 0.84 * hash3(i, 1, 41)), sp: 22 + hash3(i, 2, 41) * 34, ph: hash3(i, 3, 41), x0: (hash3(i, 4, 41) - 0.5) * 60, c: new THREE.Color(PCOL[i % 5]) }));
  { const ca = pg.attributes.color; pD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.1, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const baseMax = X0 + SP * (BASE - 1);
  function update(t) {
    const lv = lvAt(t), cnt = Math.min(hi, Math.max(lo, Math.round(cntAt(t)))), fin = t - tJ;
    // camera eases back as the line grows (never zooms in past the opening framing)
    let maxX = baseMax; for (const k of kids) if (k.extra) maxX = Math.max(maxX, lerp(baseMax, k.s.x, smooth(seg(t, k.tA - 0.4, k.tA + 0.15))));
    const zoom = Math.min(1.3, Math.max(0.74, 88 / (maxX + 22))) * (1 + 0.025 * smooth(seg(t, c1, TL.D)));
    target.set(maxX / 2 - 2.5, FLOORY / (zoom * COS), 0);
    cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    pins.position.copy(target); pins.scale.setScalar(1 / zoom);
    key.position.set(target.x - 50, 80, 70); key.target.position.set(target.x, 0, -6); key.target.updateMatrixWorld();
    clouds.forEach(({ c, x }, i) => { c.position.x = x + t * (1.2 + i * 0.5); });
    maria.rotation.y = t * 6.5 + (fin > 0 ? fin * 6 : 0); maria.position.y = hillTop(26) + 0.4 + (fin > 0 ? Math.abs(Math.sin(fin * 7)) * 1.4 * Math.exp(-fin * 1.5) : 0);
    // children
    for (const k of kids) {
      let x = k.s.x, face = 0, run = 0, ph = 0, hop = 0, sq = 0, gone = false;
      if (k.extra) {
        if (t < k.tS) gone = true;
        else if (t < k.tA) { const a = seg(t, k.tS, k.tA); x = lerp(Math.max(k.s.x + RUNX, target.x + halfW / zoom + 6), k.s.x, 1 - (1 - a) ** 1.4); face = -PI / 2; run = 1; ph = (t - k.tS) * 24; }
        else { const u = t - k.tA; face = lerp(-PI / 2, 0, smooth(seg(u, 0, 0.16))); hop = u < 0.22 ? Math.sin(PI * u / 0.22) * 1.0 : 0; sq = u < 0.3 ? Math.exp(-u * 14) * Math.sin(u * 40) * 0.12 : 0; }
      } else if (k.tL != null && t > k.tL) {
        const u = t - k.tL; face = lerp(0, PI / 2, smooth(seg(u, 0, 0.12))); run = 1; ph = u * 24; x = k.s.x + Math.max(0, u - 0.06) ** 1.3 * 75; if (u > 1.3) gone = true;
      }
      k.root.visible = !gone; if (gone) continue;
      let up = 0, jy = 0, tuck = 0;
      if (fin > 0 && !run) { const f = fin - Math.min(0.2, k.i * 0.022); if (f > 0) { up = smooth(seg(f, 0, 0.12));
        if (f < 0.42) { jy = 5.5 * Math.sin(PI * f / 0.42); tuck = Math.sin(PI * f / 0.42); } else if (f > 0.46 && f < 0.76) { jy = 2.2 * Math.sin(PI * (f - 0.46) / 0.3); tuck = 0.5 * Math.sin(PI * (f - 0.46) / 0.3); } } }
      const bob = run ? Math.abs(Math.sin(ph)) * 0.9 : Math.sin(t * 3 + k.i) * 0.06;
      k.root.position.set(x, k.s.y + bob + hop + jy, k.s.z); k.root.rotation.y = face;
      k.inner.rotation.x = run ? 0.18 : 0; k.inner.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
      const sw = run ? Math.sin(ph) : 0, wave = up ? Math.sin(t * 15 + k.i * 0.9) * 0.22 * up : 0;
      k.arms.forEach((a, s) => { const sg = s ? 1 : -1; a.rotation.z = sg * (0.1 + 2.45 * up) + wave; a.rotation.x = run ? sg * sw * 0.9 : 0; });
      k.legs.forEach((l, s) => { const sg = s ? 1 : -1; l.rotation.x = run ? sg * sw * 0.95 : -0.35 * tuck * (s ? 1 : 0.6); l.rotation.z = sg * 0.12 * tuck; });
    }
    // whistle: a toot per child, a big blast at the guess
    capt.updateMatrixWorld(true); tip.copy(tipL); cIn.localToWorld(tip);
    let toot = 0, last = -1; for (let e = 0; e < events.length; e++) { const te = events[e]; if (te > t) break; toot += Math.exp(-(t - te) * 11); last = e; }
    toot = Math.min(1.3, toot);
    notes.forEach((n, s) => { let e = -1; for (let q = last; q >= 0; q--) if (q % notes.length === s) { e = q; break; } const age = e >= 0 ? t - events[e] : 9;
      n.visible = age < 0.85; if (!n.visible) return; const sgn = (e % 3) - 1; n.position.set(tip.x + 1.5 + age * (7 + sgn * 3), tip.y + 1 + age * 13 + Math.sin(age * 12 + e) * 0.6, tip.z + 1);
      n.rotation.z = Math.sin(age * 10 + e) * 0.3; n.scale.setScalar(Math.min(1, age * 12) * (1 - (age / 0.85) ** 3) * (e >= events.length - 3 ? 1.35 : 1)); });
    puff.position.copy(tip); puff.position.x += 0.4; puff.scale.setScalar(0.001 + Math.min(1, toot) * (fin > 0 && fin < 0.5 ? 1.5 : 1)); puff.visible = toot > 0.05;
    const cj = fin > 0 ? (fin < 0.42 ? 3.2 * Math.sin(PI * fin / 0.42) : fin > 0.48 && fin < 0.78 ? 1.2 * Math.sin(PI * (fin - 0.48) / 0.3) : 0) : 0;
    capt.position.y = cj; cIn.scale.set(1, 1 + 0.025 * Math.min(1, toot), 1);
    const cu = fin > 0 ? smooth(seg(fin, 0, 0.14)) : 0; cArm.rotation.z = 0.08 + 2.5 * cu + (cu ? Math.sin(t * 13) * 0.15 * cu : 0);
    const capUp = fin > 0 ? Math.max(0, Math.sin(PI * seg(fin, 0, 0.55))) * 4.5 : 0; cap.position.y = 44 * SC + capUp; cap.rotation.z = fin > 0 ? Math.sin(PI * seg(fin, 0, 0.55)) * 0.35 : 0;
    // petals
    { const a = pg.attributes.position; const k0 = fin > 0 ? clamp01(fin / 1.1) : 0; const on = k0 > 0 && k0 < 1; const cx = target.x, cy = 14 / zoom;
      pD.forEach((p, i) => { const tt = k0 * (0.45 + p.ph * 0.55); const r = p.sp * tt * (1 - 0.3 * tt);
        a.setXYZ(i, on ? cx + p.x0 * 0.4 / zoom + Math.cos(p.a) * r * 1.3 / zoom : -9999, on ? cy + Math.sin(p.a) * r * 0.9 / zoom - tt * tt * 26 / zoom : -9999, on ? 30 : -9999); });
      a.needsUpdate = true; pm.opacity = 0.95 * (1 - k0 ** 3); }
    const ts = t - c1;
    return { count: cnt, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
