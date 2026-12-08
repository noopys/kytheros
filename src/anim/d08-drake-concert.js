// Dec 8 (Kytheros Day 29) Q1 answer animation: "Drake's in-game concert" (Fortnite's masked villain was Drake, who played a record-setting
// in-game concert. To the nearest million, how many players were in at once?).
// A giant floating concert stage hangs in the night sky: a glowing saucer deck with a neon ring behind it, speaker stacks and sweeping
// spotlights. On it stands a giant, affectionate voxel Drake caricature, first hidden under a pirate captain's tricorn hat and an iron
// villain mask. As the count starts the hat and mask fly off to reveal him (lined-up short black hair, full black beard, thick brows,
// black puffer jacket, gold chain); he sings into a mic and points at the crowd. Below, on a second floating plaza, tiny voxel player
// avatars beam down out of the sky one after another and fill the crowd as the counter climbs. The crowd has a FIXED number of slots
// (never tied to the answer); the counter runs to the real guess (k/M/B/T formatting for huge guesses). At the guess he throws both arms
// up, the ring flares, fireworks burst and the whole crowd jumps.
// Original voxel art: no game characters, vehicles, maps, logos or UI are recreated.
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
export const UNIT = 'MILLION PLAYERS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e4) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22, rev0: 0.85, rev1: 1.35 };
const MAXN = 1e15, VW = 78;

// ---------------- palette ----------------
const SKIN = '#9a6646', SKIN_D = '#7f5136', SKIN_L = '#a97452', HAIR = '#141110', HAIR_F = '#2b2522', BEARD = '#18120f';
const JK = ['#25262f', '#2a2b35', '#21222a'], JK_L = '#3b3c4a', TEE = '#f1efe9', GOLD = '#e3b02c', GOLD_L = '#ffd960', GOLD_D = '#a87a14';
const PANTS = '#2a2b36', SHOE = '#f3f3f3', SOLE = '#c9c9cf';
const DECK = ['#24203a', '#27223f', '#211d35'], NEON_C = '#4fe8ff', NEON_M = '#ff4fc8', NEON_V = '#9a6bff';

// thick line of voxels between two points (radius r)
const thick = (v, a, b, r, hex) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), 1) * 2);
  for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k), z = lerp(a[2], b[2], k);
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) if (dx * dx + dy * dy + dz * dz <= r * r + 0.6) v.set(x + dx, y + dy, z + dz, typeof hex === 'function' ? hex(x + dx, y + dy, z + dz) : hex); } };
const jk = (x, y, z) => (y % 3 === 0 ? JK_L : JK[hash3(x, y, z) > 0.7 ? 1 : hash3(x, y, z + 3) > 0.5 ? 0 : 2]);   // quilted puffer

// ---------------- Drake (origin: between the feet on the deck, faces +z) ----------------
function drakeBody() {
  const v = new Vox();
  // sneakers + legs
  for (const [a, b] of [[-5, -2], [1, 4]]) { v.box(a, 0, -2, b, 0, 4, SOLE); v.box(a, 1, -2, b, 2, 3, SHOE); v.box(a, 1, 4, b, 1, 4, SHOE); v.box(a, 3, -2, b, 10, 2, (x, y, z) => (hash3(x, y, z) > 0.75 ? '#30313d' : PANTS)); }
  // puffer jacket torso, slightly wider at the shoulders
  v.box(-7, 10, -3, 6, 20, 3, jk); v.box(-8, 17, -3, 7, 21, 2, jk); v.box(-6, 21, -2, 5, 21, 2, jk);
  v.box(-7, 10, 4, 6, 11, 4, jk);   // jacket hem front
  // open front: white tee + zip edges
  v.box(-2, 12, 4, 1, 21, 4, TEE); v.box(-3, 21, 3, 2, 21, 3, TEE); v.box(-3, 12, 4, -3, 20, 4, '#0f0f14'); v.box(2, 12, 4, 2, 20, 4, '#0f0f14');
  // gold chain (U shape) + pendant
  for (const [x, y] of [[-3, 21], [-3, 20], [-2, 19], [-2, 18], [-1, 17], [0, 17], [1, 18], [1, 19], [2, 20], [2, 21]]) v.set(x, y, 5, (x + y) & 1 ? GOLD : GOLD_L);
  v.box(-1, 15, 5, 0, 16, 5, GOLD_L); v.set(-1, 15, 6, GOLD); v.set(0, 16, 6, '#fff2b0');
  // collar
  v.box(-6, 21, -3, 5, 22, -2, JK_L); v.box(-7, 21, -2, -6, 22, 2, JK_L); v.box(5, 21, -2, 6, 22, 2, JK_L);
  // shoulders / upper arms are part of the arm models
  return v;
}
function drakeHead() {   // head block x -6..5, y 22..34, z -4..5 (face at z 5)
  const v = new Vox();
  const sk = (x, y, z) => (hash3(x, y, z) > 0.85 ? SKIN_L : SKIN);
  v.box(-6, 22, -4, 5, 32, 5, sk); v.box(-3, 21, -2, 2, 21, 2, SKIN_D);   // neck (skin strip between the tee and the beard)
  // ears
  v.box(-7, 27, 0, -7, 29, 1, SKIN_D); v.set(-7, 28, 1, SKIN); v.box(6, 27, 0, 6, 29, 1, SKIN_D); v.set(6, 28, 1, SKIN);
  // hair: short, black, crisp lineup with a small front point and squared, recessed temple corners; faded sides
  const hr = (x, y, z) => (hash3(x, y, z) > 0.8 ? '#251e1b' : HAIR);
  v.box(-6, 33, -3, 5, 33, 4, hr); v.box(-5, 33, -4, 4, 33, -4, hr); v.box(-4, 34, -2, 3, 34, 4, (x, y, z) => (hash3(x, y, z) > 0.6 ? '#2e2622' : HAIR)); v.box(-5, 34, 0, 4, 34, 3, hr);
  v.box(-6, 33, 5, 5, 33, 5, hr); v.set(-6, 32, 5, hr(-6, 32, 5)); v.set(5, 32, 5, hr(5, 32, 5)); v.box(-1, 32, 5, 0, 32, 5, hr);
  v.set(-5, 33, 5, SKIN); v.set(4, 33, 5, SKIN);   // temple notches
  v.box(-6, 29, -4, -6, 33, 4, (x, y, z) => (y < 31 ? HAIR_F : hr(x, y, z))); v.box(5, 29, -4, 5, 33, 4, (x, y, z) => (y < 31 ? HAIR_F : hr(x, y, z)));
  v.box(-6, 25, -4, 5, 33, -4, (x, y, z) => (y < 29 ? HAIR_F : hr(x, y, z)));
  // short groomed beard that follows the jaw: chin band, crisp cheek line, thin moustache, sideburns into the hair
  const bd = (x, y, z) => (hash3(x, y, z) > 0.85 ? '#2a201b' : BEARD);
  v.box(-5, 22, 1, 4, 23, 5, bd); v.box(-6, 22, -2, -6, 28, 4, bd); v.box(5, 22, -2, 5, 28, 4, bd);
  v.box(-6, 24, 4, -4, 24, 5, bd); v.box(3, 24, 4, 5, 24, 5, bd); v.box(-6, 25, 4, -5, 26, 5, bd); v.box(4, 25, 4, 5, 26, 5, bd);
  v.box(-2, 25, 5, 1, 25, 5, bd);   // thin moustache
  // closed, one-sided smirk
  v.box(-2, 24, 5, -1, 24, 5, '#6e3b2b'); v.box(0, 24, 5, 1, 24, 5, '#f4f0ea'); v.set(2, 25, 5, '#5a2a20');
  // nose
  v.box(-1, 27, 6, 0, 28, 6, SKIN); v.set(-1, 27, 6, SKIN_D); v.set(0, 27, 6, SKIN_D);
  // eyes (pupils inward)
  v.set(-4, 29, 5, '#ffffff'); v.set(-3, 29, 5, '#2a1a12'); v.set(2, 29, 5, '#2a1a12'); v.set(3, 29, 5, '#ffffff');
  // thin relaxed brows (no scowl)
  v.box(-5, 31, 5, -3, 31, 5, HAIR); v.set(-2, 31, 5, '#3a2a22'); v.box(2, 31, 5, 4, 31, 5, HAIR); v.set(1, 31, 5, '#3a2a22');
  v.set(-5, 28, 5, SKIN_D); v.set(4, 28, 5, SKIN_D);
  return v;
}
// arms: built in body space. side -1 = viewer's left (his right, mic hand), +1 = viewer's right
function armVox(side, pose) {
  const v = new Vox(); const s = side; const X = (a) => s * a + (s < 0 ? -1 : 0);
  const sleeve = (a, b) => thick(v, a, b, 1.6, jk);
  const hand = (p) => { v.box(p[0] - 1, p[1] - 1, p[2] - 1, p[0] + 1, p[1] + 1, p[2] + 1, SKIN); v.set(p[0], p[1] - 1, p[2] + 1, SKIN_D); };
  const mic = (p, dir) => { thick(v, p, [p[0] + dir[0] * 3, p[1] + dir[1] * 3, p[2] + dir[2] * 3], 0.6, '#16161c'); const h = [p[0] + dir[0] * 4.5, p[1] + dir[1] * 4.5, p[2] + dir[2] * 4.5]; thick(v, h, h, 1.2, (x, y, z) => ((x + y + z) & 1 ? '#c9ccd6' : '#9aa0ae')); };
  if (pose === 'rest') { sleeve([X(8), 19, 0], [X(9), 10, 1]); hand([X(9), 8, 1]); if (s < 0) mic([X(9), 7, 2], [0, -1, 0.3]); }
  else if (pose === 'mic') { sleeve([X(8), 19, 0], [X(9), 13, 3]); sleeve([X(9), 13, 3], [X(5), 21, 9]); hand([X(4), 22, 9]); mic([X(3.5), 23, 9], [0.35 * -s, 0.2, -0.6]); }
  else if (pose === 'point') { sleeve([X(8), 19, 0], [X(13), 21, 6]); sleeve([X(13), 21, 6], [X(17), 24, 10]); hand([X(18), 25, 11]); thick(v, [X(19), 26, 12], [X(21), 27, 14], 0.5, SKIN); }
  else if (pose === 'up') { sleeve([X(8), 19, 0], [X(11), 28, 1]); sleeve([X(11), 28, 1], [X(12), 36, 2]); hand([X(12), 38, 2]); if (s < 0) mic([X(12), 40, 2], [0, 1, 0.2]); }
  return v;
}
function hatVox() {   // pirate captain's tricorn, sits on y 36 (local origin at head-top centre)
  const v = new Vox(); const BK = ['#1b1517', '#221a1d'];
  for (let x = -10; x <= 9; x++) for (let z = -7; z <= 8; z++) { const r = Math.hypot((x + 0.5) / 10, (z - 0.5) / 7.8); if (r > 1) continue; const edge = r > 0.86; v.set(x, 0, z, edge ? GOLD : BK[(x + z) & 1]); if (edge) v.set(x, 1, z, edge && r > 0.93 ? GOLD_D : BK[0]); }
  v.box(-6, 1, -4, 5, 5, 4, (x, y, z) => BK[hash3(x, y, z) > 0.5 ? 0 : 1]); v.box(-5, 6, -3, 4, 6, 3, BK[1]);
  // turned-up brims: front point + two sides
  for (let x = -8; x <= 7; x++) { const h = Math.round(3 - Math.abs(x + 0.5) * 0.25); for (let y = 1; y <= 1 + h; y++) v.set(x, y, 7 - Math.round(Math.abs(x + 0.5) * 0.45), y === 1 + h ? GOLD : BK[0]); }
  v.box(-10, 1, -4, -10, 4, 3, BK[0]); v.box(9, 1, -4, 9, 4, 3, BK[0]); v.box(-10, 5, -4, -10, 5, 3, GOLD); v.box(9, 5, -4, 9, 5, 3, GOLD);
  // gold crossed-bones X emblem + plume
  for (let k = -2; k <= 2; k++) { v.set(k, 3 + k * 0.5 + 0.5, 7, '#f5ead2'); v.set(k, 3 - k * 0.5 + 0.5, 7, '#f5ead2'); }
  v.box(-1, 3, 7, 0, 4, 8, '#f5ead2'); v.set(-1, 3, 8, '#262022'); v.set(0, 3, 8, '#262022');
  thick(v, [6, 4, -2], [10, 10, -5], 0.8, (x, y) => (y > 8 ? '#ff5a4a' : '#d8312b'));
  return v;
}
function maskVox() {   // iron villain mask, covers the face (local origin = face centre)
  const v = new Vox(); const IR = ['#3c414d', '#454b58', '#363a45'];
  for (let x = -6; x <= 5; x++) for (let y = -8; y <= 4; y++) { const r = Math.hypot((x + 0.5) / 6.4, (y + 1.5) / 7.2); if (r > 1) continue; v.set(x, y, 0, r > 0.88 ? '#262a33' : IR[hash3(x, y, 1) > 0.7 ? 1 : hash3(x, y, 2) > 0.5 ? 0 : 2]); }
  v.box(-5, 0, 1, -2, 0, 1, '#ff3b30', true); v.box(1, 0, 1, 4, 0, 1, '#ff3b30', true);   // glowing eye slits
  v.box(-5, 1, 1, -2, 1, 1, '#22252d'); v.box(1, 1, 1, 4, 1, 1, '#22252d');
  v.box(-1, -4, 1, 0, 2, 1, '#2d313b'); for (const x of [-3, -1, 1, 3]) v.set(x, -6, 1, '#1a1c22');   // nose ridge + breathing slots
  v.box(-1, -8, 1, 0, -7, 1, GOLD); v.box(-6, 2, 0, -6, 3, -6, '#3a2a20'); v.box(5, 2, 0, 5, 3, -6, '#3a2a20');   // gold chin rivet + straps
  for (const [x, y] of [[2, 3], [3, 2], [3, 1]]) v.set(x, y, 1, '#1a1c22');   // crack
  return v;
}

// ---------------- set ----------------
function stageVox() {   // floating saucer deck, top at y 0, centred on the origin
  const v = new Vox(); const R = 22;
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const r = Math.hypot(x + 0.5, (z + 0.5) * 1.05);
    if (r > R) continue;
    let top = DECK[hash3(x, z, 1) > 0.8 ? 1 : hash3(x, z, 2) > 0.5 ? 0 : 2]; let g = false;
    if (r > R - 1.3) { top = NEON_C; g = true; } else if (r > 13.2 && r < 14.3) { top = NEON_M; g = true; } else if ((x & 3) === 0 || (z & 3) === 0) top = '#2e2848';
    v.set(x, 0, z, top, g); v.set(x, -1, z, r > R - 1.3 ? '#2b6f86' : '#1b1830'); v.set(x, -2, z, r > R - 2 ? '#1f5a70' : '#16132a');
    if (r < R - 2.5) v.set(x, -3, z, '#141127'); if (r < R - 6) { v.set(x, -4, z, '#120f22'); v.set(x, -5, z, r > R - 7.2 ? NEON_V : '#100d1e', r > R - 7.2); }
    if (r < R - 10) { v.set(x, -6, z, '#0e0c1b'); v.set(x, -7, z, r > R - 11.2 ? NEON_C : '#0c0a18', r > R - 11.2); } if (r < 4) v.set(x, -8, z, '#c8f6ff', true);
  }
  return v;
}
function speakerVox() {   // one speaker stack, x 0..4, y 0..14, front face at z 0
  const v = new Vox(); v.box(0, 0, -5, 4, 14, -1, (x, y, z) => (hash3(x, y, z) > 0.8 ? '#1a1a22' : '#15151c'));
  for (const cy of [3, 9]) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) { const r = Math.hypot(dx, dy); if (r > 2.3) continue; v.set(2 + dx, cy + dy, 0, r < 1 ? '#3a3a48' : r < 1.8 ? '#24242e' : '#4a4a5a'); }
  v.box(0, 13, 0, 4, 13, 0, NEON_C, true); return v;
}
function ringVox() {   // neon ring behind the singer, centre (0, 0, 0), radius 19, in the xy plane
  const v = new Vox(); const R = 19;
  for (let x = -R - 1; x <= R + 1; x++) for (let y = -R - 1; y <= R + 1; y++) { const r = Math.hypot(x + 0.5, y + 0.5); if (r < R - 1.6 || r > R + 0.6) continue;
    const ang = Math.atan2(y + 0.5, x + 0.5); const k = (Math.sin(ang) + 1) / 2; const inner = r < R - 0.4;
    const c = new THREE.Color(NEON_M).lerp(new THREE.Color('#ffb03b'), k); v.set(x, y, 0, inner ? '#' + c.getHexString() : '#2a2240', inner); if (!inner) v.set(x, y, -1, '#1d1830'); }
  // bolts where the ring meets the deck
  v.box(-6, -R, -1, -4, -R + 2, 1, '#2a2440'); v.box(3, -R, -1, 5, -R + 2, 1, '#2a2440');
  return v;
}
function plazaVox() {   // crowd plaza, top at y 0, spans x -34..33, z 0..25
  const v = new Vox();
  for (let x = -34; x <= 33; x++) for (let z = 0; z <= 25; z++) { const cx = Math.abs(x + 0.5) - 26, cz = z - 18.5; if (cx > 0 && cz > 0 && Math.hypot(cx, cz) > 7.5) continue;
    const edge = x === -34 || x === 33 || z === 25 || z === 0 || (cx > 0 && cz > 0 && Math.hypot(cx, cz) > 6.5);
    const tile = ((Math.floor((x + 40) / 4) + Math.floor(z / 4)) & 1) ? '#2a2546' : '#24203d';
    v.set(x, 0, z, edge ? NEON_V : ((x & 3) === 0 || (z & 3) === 0) ? '#322b52' : tile, edge); v.set(x, -1, z, edge ? '#4a3a8a' : '#191530'); if (!edge) v.set(x, -2, z, '#120f24'); }
  return v;
}
// tiny player avatar (generic voxel game figure), origin at the feet
const OUTFITS = [['#2ec4b6', '#1a8f86'], ['#ff8c42', '#c9652a'], ['#ff5c8a', '#c93d68'], ['#a3e635', '#6fa61f'], ['#ffd23f', '#c9a21c'], ['#8b7bff', '#5d4fd1']];
const SKINS = ['#f2c39c', '#d9a07a', '#a86f4c', '#6e4630'], HAIRS = ['#2a1d16', '#d9a43a', '#5a2f1a', '#1b1b25', '#c9452f'];
function avatarVox(k) {
  const v = new Vox(); const [o, od] = OUTFITS[k]; const sk = SKINS[k % 4], hr = HAIRS[(k * 3) % 5];
  v.set(-1, 0, 0, '#2a2a36'); v.set(1, 0, 0, '#2a2a36'); v.set(-1, 1, 0, '#3a3a4a'); v.set(1, 1, 0, '#3a3a4a');
  v.box(-1, 2, 0, 1, 4, 0, o); v.set(0, 2, 0, od);
  v.box(-1, 5, 0, 1, 7, 0, sk); v.box(-1, 7, 0, 1, 7, 0, hr); v.set(-1, 6, 0, k & 1 ? hr : sk); if (k === 2 || k === 5) v.box(-1, 8, 0, 1, 8, 0, od);   // beanie
  // arms up (cheering)
  v.box(-2, 4, 0, -2, 7, 0, o); v.set(-2, 8, 0, sk); v.box(2, 4, 0, 2, 7, 0, o); v.set(2, 8, 0, sk);
  for (let x = -1; x <= 1; x++) for (let y = 0; y <= 7; y++) { const c = v.get(x, y, 0); if (c) v.set(x, y, -1, c.hex); }   // 2 deep
  return v;
}

const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

// fixed crowd: 20 x 9 slots on the plaza (never depends on the answer), front rows near the stage fill first
const PLAZA = { y: -5, z: 14, tilt: -0.12 };
const SLOTS = (() => { const out = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 20; c++) { const x = -30.5 + c * 3.2 + (r & 1 ? 1.4 : 0) + (hash3(c, r, 7) - 0.5) * 1.2; const z = 2.2 + r * 2.6 + (hash3(c, r, 8) - 0.5) * 0.8;
  if (Math.abs(x) > 31) continue; const cx = Math.abs(x) - 26, cz = z - 18.5; if (cx > 0 && cz > 0 && Math.hypot(cx, cz) > 5.5) continue;
  out.push({ x, z, k: (c * 7 + r * 3) % 6, ord: z * 0.06 + Math.abs(x) * 0.012 + hash3(c, r, 9) * 0.55, ph: hash3(c, r, 10), yaw: (hash3(c, r, 11) - 0.5) * 0.5 }); }
  out.sort((a, b) => a.ord - b.ord); out.forEach((s, i) => { s.s = (i / out.length) * 0.93; }); return out; })();

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0, rev0, rev1 } = TL; const c1 = to <= 3 ? 1.6 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? 1 - (1 - seg(t, c0, c1)) ** 2 : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.5 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, cast = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, mat); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.65], [0.45, 0.25], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z, op = 1, parent = scene) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); parent.add(h); disposables.push(h.geometry, h.material); return h; };

  const world = new THREE.Group(); scene.add(world);
  const shadowTex = gradTex([[0, 1], [0.55, 0.7], [1, 0]]); disposables.push(shadowTex);
  // stage + ring + speakers
  const stage = new THREE.Group(); world.add(stage); stage.position.set(0, 0, -8);
  add(stage, geoOf(stageVox(), { jitter: 0.03 }), true, true);
  const spG = geoOf(speakerVox(), { jitter: 0.03, center: [2, 0, -2.5] }); const speakers = [-15, 15].map((x) => { const g = add(stage, spG, true, true); g.position.set(x, 1, -10.5); return g; });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(17, 10), new THREE.MeshBasicMaterial({ map: shadowTex, color: '#05030c', transparent: true, opacity: 0.55, depthWrite: false })); disposables.push(contact.geometry, contact.material);
  contact.rotation.x = -Math.PI / 2; contact.position.set(-0.5, 0.56, -1.2); stage.add(contact);
  const ringHalo = mkHalo(70, '#ff6fd0', 0, 20, -16, 0.22, stage);
  const ring = add(stage, geoOf(ringVox(), { jitter: 0.01 }), false, false); ring.position.set(0, 19, -14);
  const under = mkHalo(40, '#6fe6ff', 0, -9, 0, 0.35, stage); under.rotation.x = -Math.PI / 2;
  // plaza + crowd
  const plaza = new THREE.Group(); world.add(plaza); plaza.position.set(0, PLAZA.y, PLAZA.z); plaza.rotation.x = PLAZA.tilt;
  add(plaza, geoOf(plazaVox(), { jitter: 0.03 }), false, true);
  const plazaGlow = mkHalo(80, '#8a6bff', 0, -3, 12, 0.18, plaza); plazaGlow.rotation.x = -Math.PI / 2;
  const AVS = 0.62; const byK = OUTFITS.map(() => []); SLOTS.forEach((s) => byK[s.k].push(s));
  const avMeshes = byK.map((list, k) => { const g = geoOf(avatarVox(k), { jitter: 0.02, scale: AVS, center: [0, -0.5, -0.5] }); const m = new THREE.InstancedMesh(g.solid, mat, list.length); m.castShadow = !lite; m.receiveShadow = false; m.frustumCulled = false; plaza.add(m); list.forEach((s, j) => { s.m = m; s.j = j; }); return m; });
  const beamGeo = new THREE.BoxGeometry(1.0, 1, 1.0); beamGeo.translate(0, 0.5, 0); const beamMat = new THREE.MeshBasicMaterial({ color: '#7ff0ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beams = new THREE.InstancedMesh(beamGeo, beamMat, SLOTS.length); beams.frustumCulled = false; plaza.add(beams); disposables.push(beamGeo, beamMat);
  // Drake
  const drake = new THREE.Group(); stage.add(drake); drake.position.set(0, 1, -2);
  add(drake, geoOf(drakeBody(), { jitter: 0.02, sky: 0.3 }), true, true);
  const headG = new THREE.Group(); drake.add(headG); headG.position.set(0, 22, 0);
  const head = add(headG, geoOf(drakeHead(), { jitter: 0.02, center: [0, 22, 0] }), true, true);
  const arms = {}; for (const [s, poses] of [[-1, ['rest', 'mic', 'up']], [1, ['rest', 'point', 'up']]]) for (const p of poses) { const g = add(drake, geoOf(armVox(s, p), { jitter: 0.02 }), true, true); g.visible = false; arms[s + p] = g; }
  const hat = add(drake, geoOf(hatVox(), { jitter: 0.02 }), true, true); const mask = add(drake, geoOf(maskVox(), { jitter: 0.02 }), true, true);
  const glint = mkHalo(9, '#ff4a3a', 0, 0.3, 2.2, 0, mask);
  const HAT0 = new THREE.Vector3(0, 35, 0), MASK0 = new THREE.Vector3(0, 30, 7);
  const faceLight = new THREE.PointLight('#ffd2a8', 260, 40, 2); faceLight.position.set(0, 34, 18); drake.add(faceLight);

  // spotlight cones from the top of the ring down onto the crowd
  const coneTex = (() => { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const k = i / (n - 1); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = Math.round(255 * Math.pow(k, 1.6)); } const t = new THREE.DataTexture(d, 1, n); t.needsUpdate = true; return t; })(); disposables.push(coneTex);
  const coneGeo = new THREE.CylinderGeometry(0.7, 6.5, 46, 20, 1, true); coneGeo.translate(0, -23, 0); disposables.push(coneGeo);
  const CONES = [[-14, '#ff4fc8', 0.0], [-5, '#4fe8ff', 1.7], [5, '#ffd23f', 3.1], [14, '#9a6bff', 4.4]].map(([x, c, ph]) => { const m = new THREE.MeshBasicMaterial({ map: coneTex, color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const o = new THREE.Mesh(coneGeo, m); o.position.set(x, 37 - Math.abs(x) * 0.35, -20); world.add(o); disposables.push(m); const lamp = mkHalo(6, c, x, o.position.y, -19, 0.9, world); return { o, ph, x, lamp }; });

  // light
  scene.add(new THREE.HemisphereLight('#c9c0ff', '#2a2140', 0.9));
  const key = new THREE.DirectionalLight('#ffe2c4', 2.3); key.position.set(-30, 70, 80); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 55, bottom: -35, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 5, 0); scene.add(key, key.target);
  const rimM = new THREE.DirectionalLight('#ff5fd0', 2.2); rimM.position.set(-50, 30, -60); scene.add(rimM);
  const rimC = new THREE.DirectionalLight('#5fe6ff', 2.0); rimC.position.set(50, 30, -60); scene.add(rimC);
  const rimTop = new THREE.DirectionalLight('#7feaff', 1.8); rimTop.position.set(6, 10, -80); rimTop.target.position.set(0, 20, 0); scene.add(rimTop, rimTop.target);
  const flash = mkHalo(110, '#ffe3a0', 0, 22, -20, 0);

  // overlay particles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity: 1, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const COLS = ['#ff4fc8', '#4fe8ff', '#ffd23f', '#ffffff', '#9a6bff'];
  const FW = [[-25, 60, 0], [25, 57, 0.14]]; const NPF = lite ? 20 : 34;
  const fw = mkPoints(FW.length * NPF, 1.6, true); const fwD = []; FW.forEach(([x, y, d], b) => { for (let i = 0; i < NPF; i++) fwD.push({ x, y, d, a: (i / NPF) * 6.283 + hash3(i, b, 3) * 0.3, sp: 9 + hash3(i, b, 4) * 5 }); });
  { const ca = fw.geometry.attributes.color; fwD.forEach((p, i) => { const c = new THREE.Color(COLS[(i + Math.floor(i / NPF)) % 5]); ca.setXYZ(i, c.r, c.g, c.b); }); ca.needsUpdate = true; }
  const NP = lite ? 14 : 24; const puff = mkPoints(NP, 1.4, false); puff.material.color.set('#ffe9b0');
  const NN = lite ? 6 : 10; const notes = mkPoints(NN, 1.3, true); { const ca = notes.geometry.attributes.color; for (let i = 0; i < NN; i++) { const c = new THREE.Color(COLS[i % 5]); ca.setXYZ(i, c.r, c.g, c.b); } ca.needsUpdate = true; }

  // dark navy band across the top so the gold counter always reads
  const bandScene = new THREE.Scene(); const bandCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const k = (n - 1 - i) / (n - 1); const a = Math.pow(1 - k, 1.6) * 0.55; d[i * 4] = 10; d[i * 4 + 1] = 12; d[i * 4 + 2] = 40; d[i * 4 + 3] = Math.round(255 * a); }
    const bt = new THREE.DataTexture(d, 1, n); bt.needsUpdate = true; disposables.push(bt);
    const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); const bg = new THREE.PlaneGeometry(2, 0.45); disposables.push(bm, bg);
    const bp = new THREE.Mesh(bg, bm); bp.position.set(0, 0.775, -1); bandScene.add(bp); }
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize(); const target = new THREE.Vector3(0, 12, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const dummy = new THREE.Object3D(); const DROP = 0.07; const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.35));
    const fin = any ? seg(t, c1, c1 + 0.45) : 0; const cheer = any && t >= c1;
    const beat = Math.abs(Math.sin(t * Math.PI * 2.3)); const live = t > rev0 + 0.15;
    // ---- reveal: shake, then hat + mask fly off ----
    const shake = seg(t, rev0 - 0.14, rev0) * (1 - seg(t, rev0, rev0 + 0.01)) * 2.2; const off = smooth(seg(t, rev0, rev1)); const offL = seg(t, rev0, rev1);
    hat.visible = offL < 1; mask.visible = offL < 1; glint.material.opacity = 0.9 * Math.sin(Math.PI * seg(t, rev0 - 0.22, rev0 + 0.04)) + 0.25 * seg(t, 0.1, 0.4) * (1 - seg(t, rev0, rev0 + 0.1));
    hat.position.set(HAT0.x - offL * 44, HAT0.y + offL * 8 - offL * offL * 10 + Math.sin(t * 70) * shake * 0.4, HAT0.z - offL * 6); hat.rotation.set(-offL * 1.2, offL * 2.5, offL * 2.2 + Math.sin(t * 60) * shake * 0.05);
    mask.position.set(MASK0.x + offL * 38, MASK0.y + offL * 10 - offL * offL * 22, MASK0.z + offL * 10); mask.rotation.set(offL * 2.4, -offL * 3.5, -offL * 1.5 + Math.sin(t * 64) * shake * 0.06);
    // ---- arms + body ----
    const pose = (s, p) => { for (const q of ['rest', 'mic', 'point', 'up']) if (arms[s + q]) arms[s + q].visible = q === p; };
    pose(-1, cheer ? 'up' : live ? 'mic' : 'rest'); pose(1, cheer ? 'up' : live && lv > 0.08 ? 'point' : 'rest');
    const hop = cheer ? Math.abs(Math.sin(seg(t, c1, c1 + 0.8) * Math.PI * 2)) * 2.2 * (1 - seg(t, c1 + 0.7, c1 + 0.85)) : 0;
    drake.position.y = 1 + hop + (live && !cheer ? beat * 0.45 : 0) + (1 - kin) * -4;
    drake.rotation.y = live && !cheer ? Math.sin(t * 2.6) * 0.1 : 0; drake.rotation.z = cheer ? Math.sin(ts * 12) * 0.03 * Math.exp(-ts * 2) : 0;
    headG.rotation.x = live && !cheer ? -0.05 + beat * 0.08 : cheer ? -0.12 * smooth(fin) : 0; headG.rotation.z = live && !cheer ? Math.sin(t * 4.6) * 0.05 : 0;
    // ---- crowd: avatars beam down into their slots ----
    let landing = 0;
    for (const s of SLOTS) { const p = any ? (lv - s.s) / DROP : -1; const bm = (lv - s.s + 0.02) / (DROP + 0.06);
      if (p <= 0) s.m.setMatrixAt(s.j, hidden); else { const pp = clamp01(p); const land = pp >= 1; const since = land ? (lv - s.s - DROP) * 3 : 0;
        const jump = cheer ? Math.abs(Math.sin((t - c1) * 9 + s.ph * 1.4)) * 1.6 * (1 - seg(t, c1 + 0.8, c1 + 1.0)) : land ? Math.abs(Math.sin(t * Math.PI * 2.3 + s.ph * 2)) * 0.5 : 0;
        const sq = land ? Math.exp(-since * 30) * 0.35 : 0;
        dummy.position.set(s.x, (1 - pp) * (1 - pp) * 16 + jump, s.z); dummy.rotation.set(0, s.yaw + Math.PI, 0); const sc = lerp(0.4, 1, Math.min(1, pp * 2)); dummy.scale.set(sc * (1 + sq * 0.5), sc * (1 - sq), sc * (1 + sq * 0.5)); dummy.updateMatrix(); s.m.setMatrixAt(s.j, dummy.matrix);
        if (!land) landing++; }
      if (bm > 0 && bm < 1 && any) { dummy.position.set(s.x, 0, s.z); dummy.rotation.set(0, 0, 0); const w = Math.sin(Math.PI * bm); dummy.scale.set(w, 17 * (0.3 + 0.7 * w), w); dummy.updateMatrix(); beams.setMatrixAt(SLOTS.indexOf(s), dummy.matrix); }
      else beams.setMatrixAt(SLOTS.indexOf(s), hidden); }
    avMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); beams.instanceMatrix.needsUpdate = true; beamMat.opacity = 0.38 * (1 - fin);
    // ---- lights ----
    const glowUp = smooth(seg(t, rev0, rev0 + 0.35)); const post = cheer ? lerp(1.35, 0.6, smooth(seg(t, c1, 3.0))) : 1;   // lights peak at the guess, settle to 60%
    CONES.forEach((c, i) => { const sw = Math.sin(t * 1.7 + c.ph) * 0.35; c.o.rotation.set(0.95 + Math.sin(t * 1.3 + c.ph) * 0.12, 0, -c.x * 0.02 + sw + (cheer ? Math.sin(ts * 6 + i) * 0.25 : 0)); c.o.material.opacity = (0.08 + 0.18 * glowUp) * (live ? 0.85 + 0.15 * beat : 1) * post; c.lamp.material.opacity = 0.4 + 0.6 * glowUp; });
    ringHalo.material.opacity = (0.1 + 0.14 * glowUp + 0.06 * beat * glowUp) * post; ring.scale.setScalar(1 + 0.012 * beat * glowUp);
    flash.material.opacity = 0.3 * Math.sin(Math.PI * seg(t, rev0, rev0 + 0.4)) + (cheer ? 0.2 * Math.exp(-(t - c1) * 5) : 0);
    speakers.forEach((g) => { const k = 1 + 0.045 * beat * glowUp; g.scale.set(k, 1 + 0.02 * beat * glowUp, k); }); contact.material.opacity = 0.55 / (1 + (drake.position.y - 1) * 0.25);
    faceLight.intensity = 260 * (0.5 + 0.5 * glowUp);
    // ---- particles ----
    { const a = puff.geometry.attributes.position; const k = seg(t, rev0, rev0 + 0.55); for (let i = 0; i < NP; i++) { const an = (i / NP) * 6.283, sp = 6 + hash3(i, 2, 5) * 7, vis = k > 0 && k < 1;
      a.setXYZ(i, vis ? Math.cos(an) * sp * k : -999, vis ? 22 + 1 + 29 + Math.sin(an) * sp * k * 0.8 - 8 : -999, 30); } a.needsUpdate = true; puff.material.opacity = 0.9 * (1 - k); }
    { const a = notes.geometry.attributes.position; for (let i = 0; i < NN; i++) { const ph = hash3(i, 4, 6), k = (t * 0.6 + ph) % 1, side = i & 1 ? 1 : -1; const vis = live && !cheer;
      a.setXYZ(i, vis ? side * (7 + k * 14) + Math.sin(k * 9 + i) * 1.5 : -999, vis ? 28 + k * 14 : -999, 30); } a.needsUpdate = true; notes.material.opacity = 0.85; }
    { const a = fw.geometry.attributes.position; fwD.forEach((q, i) => { const k = seg(t, c1 + q.d, c1 + q.d + 0.85); const vis = any && k > 0 && k < 1; const r = q.sp * Math.sqrt(k);
      a.setXYZ(i, vis ? q.x + Math.cos(q.a) * r : -999, vis ? q.y + Math.sin(q.a) * r - k * k * 6 : -999, 40); }); a.needsUpdate = true; fw.material.opacity = 1 - seg(t, c1 + 0.6, c1 + 1.05); }
    world.position.y = -5 * (1 - kin);
    target.set(0, lerp(17.2, 16.4, smooth(seg(t, 0.1, 2))), 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target);
    cam.zoom = lerp(1.0, 1.06, smooth(seg(t, 0, 2.4))) + 0.02 * smooth(seg(t, c1, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.render(bandScene, bandCam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { avMeshes.forEach((m) => m.dispose()); beams.dispose(); scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
