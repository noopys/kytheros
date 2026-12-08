// Dec 9 (Kytheros Day 30) answer animation: "Tootsie Pop licks" (Purdue students built a licking machine. How many licks to the center?).
// A goofy college-lab licking machine (black housing with gold trim, meshing gold gears, googly eyes) slides a spinning wheel of three red
// rubber tongues along a rail and licks a cherry Tootsie Pop held upright in a clamp stand by its white paper stick; the unwrapped
// wrapper lies on the lab bench. The candy shell shrinks layer by layer with the animation's progress (never with the guess), sugar
// crumbs drop, and at the guess the last shell layer cracks open: red shards fly, the chewy chocolate centre pops out and a gold
// sparkle fires. An original owl in lab goggles watches from a shelf (blinks, then flaps at the reveal). Nothing depends on the answer.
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
export const UNIT = 'LICKS';
export const UNIT1 = 'LICK';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T']]; let i = n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0; const r = (i) => { const k = n / U[i][0]; return k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; };
  if (r(i) >= 1000 && i < 2) i++; return r(i) + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 86, FS = 0.5;
const GOLD = '#d2a93f', GOLD2 = '#b8902e', BLK = '#1d1e24', BLK2 = '#2a2c34';
const POP = new THREE.Vector3(9, 30, 9);   // in front of the machine so the tongue wheel clears it                 // candy centre (world)
const LAYERS = [22, 21, 20, 19, 18, 17, 16, 15];              // shell radii, fine voxels: one layer licked off per step of progress
const HOLE = new THREE.Vector3(-0.55, 0.25, 0.8).normalize(), OUT = new THREE.Vector3(-1.7, 1.4, 2.4);   // centre pops out ~3 units toward camera, up-left

// ---------------- models ----------------
function shellVox(R, crack) { const v = new Vox(); const flat = (22 - R) * 0.45;   // licked side (-x) a little flatter each layer
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, y, z); if (d > R + 0.35 || d < R - 2.6) continue;
    if (x < -(R + 0.35 - flat)) continue; const h = hash3(x, y, z);
    if (crack && (x * HOLE.x + y * HOLE.y + z * HOLE.z) / d > 0.42 + (h - 0.5) * 0.16) continue;
    let c = h > 0.86 ? '#e2344a' : h > 0.2 ? '#c8142c' : '#a80f24'; if (y > R * 0.45 && z > 0 && x < 0 && h > 0.5) c = '#f06473'; if (x < 0 && y > R * 0.15 && z > R * 0.4 && h > 0.3) c = Math.hypot(x + R * 0.35, y - R * 0.45) < R * 0.18 ? '#ffe2e4' : '#ffa3ad';   // glossy cherry, a sheen on top
    if (crack && d < R - 1.4) c = '#8e0c1e'; v.set(x, y, z, c); }
  return { m: v.m, inside: (x, y, z) => Math.hypot(x, y, z) < R - 2.6 }; }
function chocoVox() { const v = new Vox(); const R = 11;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, y, z); if (d > R + 0.3 || d < R - 2) continue; const h = hash3(x, y, z + 9);
    v.set(x, y, z, y > 6 && z > 1 && x < 3 && h > 0.35 ? '#c08552' : y > 3 && h > 0.5 ? '#9a6238' : h > 0.78 ? '#87532f' : h > 0.3 ? '#6e4024' : '#5a331c'); }
  return { m: v.m, inside: (x, y, z) => Math.hypot(x, y, z) < R - 2 }; }
function stickVox() { const v = new Vox(); for (let y = 0; y <= 50; y++) for (let x = 0; x <= 2; x++) for (let z = 0; z <= 2; z++) if (!(x !== 1 && z !== 1 && y % 2)) v.set(x, y, z, (y + x * 2 + z) % 7 === 0 ? '#e4dfd0' : '#f8f6ef'); return v; }
function standVox() { const v = new Vox();   // fine voxels, local origin = rod foot; clamp arm reaches left to the stick
  v.box(-8, 0, -6, 8, 1, 6, BLK); v.box(-8, 2, -6, 8, 2, 6, BLK2);
  for (let y = 3; y <= 30; y++) v.box(0, y, 0, 1, y, 1, y % 9 === 0 ? GOLD2 : GOLD); v.box(0, 31, 0, 1, 31, 1, GOLD2);
  v.box(-1, 13, -1, 2, 16, 2, BLK); v.box(-28, 14, 0, -1, 15, 1, '#c9ccd4'); v.box(-36, 12, -2, -29, 17, 3, BLK); v.box(-33, 18, 0, -31, 20, 1, GOLD);
  return v; }
const TLN = 22, TJ = 11;   // tongue length / tip joint (fine voxels)
function tongueVox(tip) { const v = new Vox();   // along +x in the x-y plane: narrow root, wide rounded tip curling back, groove, pale taste buds
  for (let x = tip ? TJ : 0; x <= (tip ? TLN : TJ - 1); x++) { const w = x < 3 ? 2.2 : x < 12 ? 2.6 + (x - 3) * 0.43 : 6.5 * Math.sqrt(Math.max(0, 1 - ((x - 12) / (TLN - 11.4)) ** 2));
    const cy = Math.max(0, x - 15) ** 2 * 0.09;
    for (let y = -Math.ceil(w); y <= Math.ceil(w); y++) { if (Math.abs(y) > w + 0.2) continue; const h = hash3(x, y, 2);
      const c = y === 0 && x > 4 && x < TLN - 2 ? '#b8344f' : Math.abs(y) >= w - 0.7 ? '#c9435f' : h > 0.93 ? '#f6a5b5' : h > 0.4 ? '#e0526f' : '#d64866';
      for (let z = -1; z <= 1; z++) if (z === 0 || Math.abs(y) < w - 0.8) v.set(x, y + cy, z, c); } }
  return v; }
function gearVox(R, n, c1, c2) { const v = new Vox();
  for (let x = -R - 2; x <= R + 2; x++) for (let y = -R - 2; y <= R + 2; y++) { const r = Math.hypot(x, y), a = Math.atan2(y, x);
    const tooth = Math.cos(a * n) > 0.1; if (r > (tooth ? R + 1.6 : R) || r < 1.4) continue;
    const hole = r > R * 0.35 && r < R * 0.7 && Math.cos(a * 4) > 0.55; if (hole) continue;
    for (let z = 0; z <= 1; z++) v.set(x, y, z, r > R - 0.6 ? c2 : z === 1 && r < 2.6 ? c2 : c1); }
  return v; }
function eyeVox(R) { const v = new Vox(); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (Math.hypot(x, y) <= R + 0.3) { v.set(x, y, 0, Math.hypot(x, y) > R - 0.8 ? '#c9c9c9' : '#ffffff'); v.set(x, y, -1, '#d0d0d0'); } return v; }
function discVox(R, c, hi) { const v = new Vox(); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (Math.hypot(x, y) <= R + 0.3) v.set(x, y, 0, hi && x === -1 && y === 1 ? hi : c); return v; }
function machineVox() { const v = new Vox();   // coarse voxels (1 world unit): housing on the bench, a head with the rail port
  v.box(-46, 0, -10, -24, 24, 6, BLK); v.box(-46, 24, -10, -24, 24, 6, GOLD); v.box(-46, 1, 6, -24, 1, 6, GOLD);
  for (let y = 2; y < 24; y++) { v.set(-46, y, 6, GOLD2); v.set(-24, y, 6, GOLD2); }
  for (let x = -45; x <= -25; x++) for (let y = 2; y <= 23; y++) if ((x + y) % 2 === 0 && hash3(x, y, 1) > 0.6) v.set(x, y, 6, BLK2);
  v.box(-43, 25, -8, -29, 34, 4, BLK2); v.box(-43, 35, -8, -29, 35, 4, GOLD); v.box(-42, 36, -6, -30, 36, 2, BLK); v.box(-43, 25, 4, -29, 25, 4, GOLD2);
  v.box(-36, 37, -2, -35, 41, -1, '#9aa0ab');    // antenna (its light blinks, see createScene)
  for (let i = 0; i < 4; i++) v.box(-44 + i * 5, 4, 7, -42 + i * 5, 5, 7, i % 2 ? '#e8463c' : '#46c46a', i === 0);   // status lamps
  return v; }
function benchVox() { const v = new Vox();
  for (let x = -50; x <= 50; x++) for (let z = -26; z <= 15; z++) { const h = hash3(x, 5, z); v.set(x, -1, z, '#24262c'); v.set(x, 0, z, h > 0.93 ? '#454a54' : h > 0.5 ? '#343840' : '#30343b'); }
  for (let x = -50; x <= 50; x++) { v.set(x, 0, 16, GOLD); v.set(x, -1, 16, GOLD2); for (let y = -24; y <= -2; y++) v.set(x, y, 15, (x + 50) % 25 === 0 ? '#121318' : y === -2 ? '#16171c' : hash3(x, y, 3) > 0.85 ? '#23252c' : BLK); }
  for (const hx of [-38, -13, 13, 38]) v.box(hx - 3, -6, 16, hx + 3, -5, 16, GOLD);
  return v; }
function wallVox() { const v = new Vox();
  for (let x = -50; x <= 50; x++) for (let y = 0; y <= 68; y++) { const grout = x % 5 === 0 || y % 5 === 0, h = hash3(x, y, 4);
    let c = grout ? '#cfc6b2' : h > 0.85 ? '#f2ecdd' : h > 0.3 ? '#ebe4d2' : '#e4dcc8';
    if (y >= 36 && y <= 40) c = y === 36 || y === 40 ? GOLD : BLK; if (y >= 66) c = y === 66 ? GOLD : BLK2;
    v.set(x, y, -27, c); v.set(x, y, -28, '#bdb5a2'); }
  // chalkboard: a cross-section of the pop (shell rings, chewy centre, stick) and a question mark
  v.box(-42, 43, -26, -12, 63, -26, '#7d5a32'); v.box(-41, 44, -25, -13, 62, -25, '#2f4a3b');
  const cx = -31, cy = 54; for (let a = 0; a < 6.283; a += 0.05) for (const r of [6.5, 4.8]) v.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, -24, r > 6 ? '#f3c1c1' : '#eae6da');
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.hypot(x, y) <= 2.6) v.set(cx + x, cy + y, -24, '#b07a4a');
  v.box(cx, 45, -24, cx, 47, -24, '#eae6da'); v.line([-20, 49], [-25, 52], '#eae6da'); for (const [a, b] of [[-25, 52], [-24, 52], [-25, 51]]) v.set(a, b, -24, '#eae6da');
  for (const [a, b] of [[-19, 58], [-18, 59], [-17, 59], [-16, 58], [-16, 57], [-17, 56], [-18, 55], [-18, 54], [-18, 52]]) v.set(a, b, -24, '#f6e08a');
  for (let x = -41; x <= -13; x++) v.set(x, 44, -24, '#8b6a3e');
  // shelf (right) with books
  v.box(16, 46, -26, 49, 47, -14, '#7d5a32'); v.box(18, 44, -26, 19, 45, -25, '#5f4426'); v.box(46, 44, -26, 47, 45, -25, '#5f4426');
  [[18, 9, BLK], [20, 11, GOLD2], [22, 8, '#3c5a8a'], [24, 10, BLK2], [26, 7, '#8a2a2a']].forEach(([x, h, c], i) => v.box(x, 48, -24, x + 1, 47 + h, -17, c));
  return v; }
function wrapperVox() { const v = new Vox();   // fine voxels: the unwrapped wrapper lying open on the bench, pleats radiating from where the pop sat (original print, no logo)
  for (let x = -17; x <= 17; x++) for (let z = -15; z <= 15; z++) { const a = Math.atan2(z, x), rr = Math.hypot(x, z); const edge = 15.5 + Math.sin(a * 9) * 1.4 + Math.cos(a * 4) * 1.2; if (rr > edge) continue;
    const h = hash3(x, 0, z); const y = Math.round(Math.max(0, Math.sin(a * 9) * 1.2 * Math.min(1, rr / 6) + (rr < 4 ? 2.4 - rr * 0.4 : 0) + (rr > edge - 2 ? 0.8 : 0)));
    let c = h > 0.85 ? '#ece7de' : '#fbf8f2'; const ring = rr + Math.sin(a * 9) * 0.8;
    if (ring > 9.5 && ring < 12) c = h > 0.6 ? '#d4182f' : '#c8142c'; else if (ring > 12.5 && ring < 13.5) c = '#5e361f'; else if (rr < 9 && (Math.round(a * 9 / Math.PI) % 3 === 0) && rr > 4) c = '#f2c7cd';
    v.set(x, y, z, c); if (y > 1) v.set(x, y - 1, z, c); }
  return v; }
function wrappedVox() { const v = new Vox();   // fine: a spare, still-wrapped pop lying on its side (ball in paper, gathered skirt, stick)
  for (let x = -10; x <= 30; x++) for (let y = -10; y <= 10; y++) for (let z = -10; z <= 10; z++) { const d = Math.hypot(x, y, z), h = hash3(x, y, z + 5); let c = null;
    if (d <= 9.3) c = Math.abs(y + Math.sin(z * 0.5) * 2) < 2.2 ? '#c8142c' : Math.abs(y - 6 + Math.sin(z * 0.6) * 1.5) < 1 ? '#5e361f' : h > 0.85 ? '#ece7de' : '#fbf8f2';
    else if (x > 6 && x < 16) { const r = Math.hypot(y, z), a = Math.atan2(z, y); const w = x < 10 ? 3.6 - (x - 6) * 0.5 : 1.6 + (x - 10) * 1.0 + Math.max(0, Math.sin(a * 7)) * 1.4; if (r <= w && r > w - 1.3) c = Math.sin(a * 7) > 0.5 ? '#ece7de' : '#fbf8f2'; }
    else if (x >= 10 && x <= 30 && Math.abs(y) <= 1 && Math.abs(z) <= 1) c = x > 28 ? '#e4dfd0' : '#f8f6ef';
    if (c) v.set(x, y, z, c); }
  return v; }
function beakerVox() { const glass = new Vox(), fluid = new Vox();   // fine: a glass beaker of pink "artificial saliva"
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) for (let y = 0; y <= 20; y++) { const r = Math.hypot(x, z); if (r > 6.3) continue;
    if (r > 5.2 || y === 0) glass.set(x, y, z, y % 5 === 0 && y ? '#ffffff' : '#cfeaf2'); else if (y < 12) fluid.set(x, y, z, y === 11 ? '#ffc2d3' : (hash3(x, y, z) > 0.9 ? '#ffd0dc' : '#f48fb0')); }
  glass.set(-7, 20, 0, '#cfeaf2'); return { glass, fluid }; }
function owlParts() { const body = new Vox(), head = new Vox(), wing = new Vox();   // original owl: grey-brown, barred, pale chevron belly, lab goggles
  for (let x = -10; x <= 10; x++) for (let y = 0; y <= 22; y++) for (let z = -8; z <= 8; z++) { const e = (x / 10) ** 2 + ((y - 11) / 11.5) ** 2 + (z / 8.2) ** 2; if (e > 1) continue;
    const belly = z > 2 && Math.abs(x) < 7 - Math.max(0, y - 14) * 0.3 && y < 18; const h = hash3(x, y, z);
    body.set(x, y, z, belly ? ((y + Math.abs(x)) % 4 === 0 ? '#b49b78' : '#efe4cf') : (y % 4 === 0 ? '#6c6052' : h > 0.7 ? '#94887a' : '#857a6c')); }
  for (const s of [-1, 1]) { body.box(s * 4, -1, 3, s * 5, -1, 7, '#e39a2a'); body.set(s * 3, -1, 7, '#e39a2a'); body.set(s * 6, -1, 7, '#e39a2a'); }
  for (let x = -11; x <= 11; x++) for (let y = -9; y <= 9; y++) for (let z = -9; z <= 9; z++) { const e = (x / 11) ** 2 + (y / 9) ** 2 + (z / 8.5) ** 2; if (e > 1) continue; const h = hash3(x, y, z + 3);
    const face = z > 2 && (Math.hypot(x - 4.5, y + 0.5) < 5.2 || Math.hypot(x + 4.5, y + 0.5) < 5.2);
    head.set(x, y, z, face ? (Math.hypot(x - 4.5, y + 0.5) > 4.6 && Math.hypot(x + 4.5, y + 0.5) > 4.6 ? '#b9ab94' : '#ddd2bd') : (y % 3 === 0 && h > 0.4 ? '#6c6052' : h > 0.6 ? '#9a8e80' : '#887d70')); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) head.box(s * (7 + k * 0.5), 8 + k, -1, s * (8 + k * 0.5), 9 + k, 1, k > 2 ? '#5e5346' : '#7c7062');   // ear tufts
  head.box(-1, -3, 7, 1, -1, 9, '#e08a1e'); head.set(0, -4, 8, '#c8741a');   // beak
  for (let x = -11; x <= 11; x++) for (const y of [5, 6]) { const z = Math.round(8.5 * Math.sqrt(Math.max(0, 1 - (x / 11) ** 2 - (y / 9) ** 2))) + 1; head.set(x, y, z, BLK); }   // goggle strap
  for (const s of [-1, 1]) for (let x = -3; x <= 3; x++) for (let y = -2; y <= 2; y++) { const r = Math.hypot(x, y * 1.2); if (r > 3.2) continue; head.set(s * 4 + x, 7 + y, 9, r > 2.2 ? GOLD : '#9fd8ec'); }
  for (let y = 0; y <= 13; y++) for (let z = -5; z <= 4; z++) { const w = 2.2 * Math.sin(Math.PI * (y + 1) / 15) * (1 - Math.abs(z) / 7); if (w < 0.3) continue; for (let x = 0; x <= w; x++) wing.set(x, -y, z, (y + z) % 4 === 0 ? '#5f5446' : '#7a6e60'); }
  return { body, head, wing }; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const std = (o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.6, ...o }); disposables.push(m); return m; };
  const mat = std(), metal = std({ roughness: 0.35, metalness: 0.45, envMapIntensity: 1 }), candy = std({ roughness: 0.22, envMapIntensity: 1.3 });
  const choco = std({ roughness: 0.4, envMapIntensity: 1.1, emissive: new THREE.Color('#ff9a4a'), emissiveIntensity: 0 }); const glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowM);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const mk = (vox, o = {}, m = mat, parent = scene, cast = true) => { const { solid, glow } = geoOf(vox, o); const g = new THREE.Group(); parent.add(g);
    if (solid) { const s = new THREE.Mesh(solid, m); s.castShadow = cast; s.receiveShadow = true; g.add(s); } if (glow) g.add(new THREE.Mesh(glow, glowM)); return g; };
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(70, '#ffb867', POP.x, POP.y, POP.z - 14), halo2 = mkHalo(40, '#ffa94a', POP.x, POP.y, POP.z - 10); halo2.material.opacity = 0;

  // set: lab wall (tiles, gold/black band, chalkboard, shelf), black lab bench, wrapper, beaker
  mk(wallVox(), { jitter: 0.02 }, mat, scene, false); mk(benchVox(), { jitter: 0.02 }, mat, scene, false);
  const wrap = mk(wrapperVox(), { scale: FS, jitter: 0.02 }); wrap.position.set(35, 0.6, 3); wrap.rotation.set(0.05, 0.35, 0);
  const spare = mk(wrappedVox(), { scale: FS, aoStrength: 0.6 }); spare.position.set(17, 15.5, 13); spare.rotation.set(0, -0.4, -Math.PI / 2);   // standing upright in a block
  mk((() => { const v = new Vox(); v.box(-5, 0, -4, 5, 5, 4, '#9a7444'); v.box(-5, 5, -4, 5, 5, 4, '#b58a52'); v.box(-1, 5, -1, 1, 5, 1, '#3a2a18'); return v; })(), { scale: FS }, mat).position.set(17, 0.5, 13);
  const blobTex = gradTex([[0, 0.5], [0.6, 0.2], [1, 0]]); disposables.push(blobTex);
  for (const [x, z, w] of [[17, 13, 10], [POP.x + 16.5, POP.z - 1, 12]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.8), new THREE.MeshBasicMaterial({ map: blobTex, color: '#000000', transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.55, z); scene.add(b); disposables.push(b.geometry, b.material); }
  const BK = beakerVox(); const glassM = std({ roughness: 0.1, transparent: true, opacity: 0.38, depthWrite: false, envMapIntensity: 1.4 });
  for (const [v, m] of [[BK.fluid, mat], [BK.glass, glassM]]) { const g = mk(v, { scale: FS, aoStrength: 0.3 }, m, scene, m === mat); g.position.set(-12.5, 0.5, 9); }
  const bubbles = [0, 1, 2].map((i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshBasicMaterial({ color: '#ffe3ec', toneMapped: false })); scene.add(b); return b; }); disposables.push(bubbles[0].geometry, ...bubbles.map((b) => b.material));
  // the lollipop: clamp stand holding the white stick, shell layers around the chocolate centre
  const stand = mk(standVox(), { scale: FS, jitter: 0.02 }, metal); stand.position.set(POP.x + 16.5, 0.5, POP.z - 1);
  const stick = mk(stickVox(), { scale: FS }); stick.position.set(POP.x - 0.75, 4.5, POP.z - 0.75);
  const pop = new THREE.Group(); pop.position.copy(POP); scene.add(pop);
  const shells = LAYERS.map((R) => { const g = mk(shellVox(R, false), { scale: FS, jitter: 0.02, aoStrength: 0.35 }, candy, pop); g.visible = false; return g; });
  const cracked = mk(shellVox(LAYERS.at(-1), true), { scale: FS, jitter: 0.02, aoStrength: 0.5 }, candy, pop); cracked.visible = false;
  const center = mk(chocoVox(), { scale: FS, aoStrength: 0.5 }, choco, pop); center.visible = false;
  // the machine: housing, gears, googly eyes, rail + carriage, the tongue wheel
  mk(machineVox(), { jitter: 0.03, center: [-6, 0, 0] }, mat);
  const gearA = mk(gearVox(13, 12, GOLD, GOLD2), { scale: FS, center: [0, 0, 0] }, metal); gearA.position.set(-32, 13, 6.6);
  const gearB = mk(gearVox(7, 7, '#c9ccd4', '#8c919c'), { scale: FS }, metal); gearB.position.set(-23.4, 20.2, 6.6);
  const eyes = [-33.2, -26.8].map((x) => { const e = mk(eyeVox(5), { scale: FS, aoStrength: 0.3 }); e.position.set(x, 30.5, 4.8); const p = mk(discVox(2.2, '#111111', '#ffffff'), { scale: FS }, mat, e); p.position.z = 0.55; return p; });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2), new THREE.MeshBasicMaterial({ color: '#ff5a4a', toneMapped: false })); lamp.position.set(-29.5, 42.3, -1.5); scene.add(lamp); disposables.push(lamp.geometry, lamp.material);
  const rail = mk((() => { const v = new Vox(); v.box(0, 0, 0, 60, 1, 1, '#c9ccd4'); return v; })(), { scale: FS }, metal); rail.position.set(-23, POP.y - 0.5, POP.z - 3.2);
  const carriage = new THREE.Group(); scene.add(carriage);
  mk((() => { const v = new Vox(); v.box(-4, -3, -8, 4, 3, -5, GOLD); v.box(-1, -1, -5, 1, 1, 0, '#9aa0ab'); return v; })(), { scale: FS }, metal, carriage);
  const wheel = new THREE.Group(); carriage.add(wheel);
  mk((() => { const v = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const r = Math.hypot(x, y); if (r <= 6.3) for (let z = -1; z <= 1; z++) v.set(x, y, z, r > 5 ? BLK : r < 1.8 ? '#e8e8e8' : (Math.atan2(y, x) * 4 / Math.PI + 8) % 2 < 1 ? GOLD : GOLD2); } return v; })(), { scale: FS }, metal, wheel);
  const tongueM = std({ roughness: 0.3, envMapIntensity: 1.1 }); const tRoot = tongueVox(false), tTip = tongueVox(true);
  const tongues = [0, 1, 2].map((k) => { const g = new THREE.Group(); g.rotation.z = k * Math.PI * 2 / 3; wheel.add(g); mk(tRoot, { scale: FS, aoStrength: 0.4, center: [-4, 0, 0] }, tongueM, g);
    const j = new THREE.Group(); j.position.x = (TJ - 0.5 + 4) * FS; g.add(j); mk(tTip, { scale: FS, aoStrength: 0.4, center: [TJ - 0.5, 0, 0] }, tongueM, j); return { g, j }; });
  const TL_ = (TLN + 4) * FS;
  // the owl on the shelf
  const OP = owlParts(); const owl = new THREE.Group(); owl.position.set(37, 47.5, -19.5); owl.scale.setScalar(1.05); scene.add(owl);
  mk(OP.body, { scale: FS, center: [0, -1, 0], aoStrength: 0.6 }, mat, owl);
  const head = new THREE.Group(); head.position.set(0, 14.5, 0.3); owl.add(head); mk(OP.head, { scale: FS, aoStrength: 0.6 }, mat, head);
  const oEyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 2.25, -0.25, 4.35); head.add(e); mk(discVox(3, '#f2b81c'), { scale: FS, aoStrength: 0 }, mat, e);
    const p = mk(discVox(1.6, '#141414', '#ffffff'), { scale: FS }, mat, e); p.position.z = 0.5; return { e, p }; });
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 4.6, 8.5, -0.5); owl.add(p); const w = mk(OP.wing, { scale: FS, aoStrength: 0.5 }, mat, p); if (s < 0) w.scale.x = -1; return p; });
  // red shell shards for the crack
  const NSH = lite ? 12 : 22; const shard = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#c8142c', roughness: 0.25, envMapIntensity: 1.2 }), NSH); shard.castShadow = true; shard.frustumCulled = false; scene.add(shard); disposables.push(shard.geometry, shard.material);
  const shD = Array.from({ length: NSH }, (_, i) => { const a = hash3(i, 1, 5) * 6.283, b = hash3(i, 2, 5); const d = new THREE.Vector3(HOLE.x + Math.cos(a) * 0.55, HOLE.y + 0.5 + Math.sin(a) * 0.4, HOLE.z + (b - 0.5) * 0.5).normalize();
    return { d, sp: 16 + hash3(i, 3, 5) * 14, s: 0.55 + hash3(i, 4, 5) * 0.6, r: hash3(i, 5, 5) * 9 }; });
  const dObj = new THREE.Object3D();
  // candy flakes: a few drop off with each licked layer and stay on the bench under the pop (fixed count, timed by progress)
  const NF = lite ? 14 : 21; const flake = new THREE.InstancedMesh(shard.geometry, shard.material, NF); flake.castShadow = true; flake.frustumCulled = false; scene.add(flake);
  const fD = Array.from({ length: NF }, (_, i) => ({ L: 1 + (i % (LAYERS.length - 1)), a: 2.3 + hash3(i, 1, 8) * 1.7, x: -2 - hash3(i, 2, 8) * 7, z: -4 + hash3(i, 3, 8) * 8, s: 0.45 + hash3(i, 4, 8) * 0.4, r: hash3(i, 5, 8) * 6 }));

  // light: warm lab key, cool fill, warm rim
  scene.add(new THREE.HemisphereLight('#fff6e4', '#40404a', 0.95));
  const key = new THREE.DirectionalLight('#fff1d6', 2.8); key.position.set(-40, 90, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -65, right: 65, top: 80, bottom: -30, near: 1, far: 340 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.shadow.intensity = 0.72; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffcf8a', 1.4); rim.position.set(60, 40, -30); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a9c2ff', 0.65); fill.position.set(-55, 15, 50); scene.add(fill);

  // overlay particles: spit specks at the tongue contact, sugar crumbs per licked layer, gold burst at the guess
  const hh = VW / aspect / 2; const pxPerUnit = CH / (VW / aspect);
  const sprTex = gradTex([[0, 1], [0.35, 0.75], [1, 0]], 64); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false, additive = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 30 : 52; const burst = mkPoints(NB, 1.9, 1, true); const COLS = ['#ffd23a', '#ffe58a', '#ffc94a', '#ffb14a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 16 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NS = lite ? 8 : 14; const spit = mkPoints(NS, 1.4, 0.9, false, true); spit.material.color.set('#cfefff');

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.42, 1).normalize(); const target = new THREE.Vector3(0, 30, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const NL = LAYERS.length; const tmp = new THREE.Vector3();
  function update(t) {
    const lv = lvAt(t), ts = t - c1, cnt = ts >= 0 ? to : Math.min(to - 1, Math.floor(cntAt(t)));   // the guess first shows on the crack frame
    // shell: one layer licked away per 1/NL of progress; the last one cracks at the guess
    const li = any ? Math.min(NL - 1, Math.floor(lv * NL * 0.999 + (lv > 0.97 ? 1 : 0))) : 0; const crack = any && ts >= 0;
    shells.forEach((g, i) => { g.visible = !crack && i === li; }); cracked.visible = crack; center.visible = crack;
    const R = LAYERS[crack ? NL - 1 : li] * FS;
    const pe = crack ? Math.exp(-7 * ts) : 0, sq = pe * Math.sin(ts * 24) * 0.12; const popS = 1 + 0.25 * pe;
    center.scale.set(popS * (1 - sq * 0.5), popS * (1 + sq), popS * (1 - sq * 0.5)); center.position.copy(OUT).multiplyScalar(easeOutCubic(seg(ts, 0, 0.22)) + 0.12 * pe * Math.sin(ts * 18));
    choco.emissiveIntensity = crack ? 0.22 * Math.exp(-3 * ts) : 0;
    const layerT = any ? (c0 + (c1 - c0) * (1 - Math.pow(1 - Math.min(1, (li) / NL), 1 / 3))) : -9;   // when this layer started
    const wob = any && li > 0 ? Math.exp(-14 * (t - layerT)) * Math.sin((t - layerT) * 40) * 0.05 : 0; pop.scale.set(1 + wob, 0.92 * (1 + wob), 1 + wob);
    pop.rotation.z = crack ? 0.1 * Math.exp(-6 * ts) * Math.sin(ts * 26) : 0;
    // wheel slides in on the rail and spins with the count's speed; tongues lick the shell's left side
    const kin = smooth(seg(t, 0.05, 0.4));
    const cx = POP.x - R - TL_ + 0.9 - (1 - kin) * 1.2 - (crack ? smooth(seg(ts, 0.05, 0.4)) * 4 : 0);
    carriage.position.set(cx, POP.y, POP.z + 0.6);
    // spin is its own motor curve (ramps up, cruises at <= 2.3 rev/s, winds down for the crack), integrated so any frame can be seeked
    let rev = 0; if (any) { const n = 36, tt = Math.min(t, c1); for (let i = 0; i < n; i++) { const u = tt * (i + 0.5) / n; rev += smooth(seg(u, c0 - 0.1, c0 + 0.3)) * (1 - smooth(seg(u, c1 - 0.45, c1))) * tt / n; } rev *= 2.3; }
    const spin = -rev * Math.PI * 2; wheel.rotation.z = spin;
    tongues.forEach(({ g, j }, k) => { const a = spin + k * Math.PI * 2 / 3; const near = Math.max(0, Math.cos(a - 0.15)) ** 8; g.rotation.z = k * Math.PI * 2 / 3 + 0.08 * near; j.rotation.z = 0.55 * near; });
    const sp = any ? Math.min(1, (1 - lv) * 2.2) * seg(t, c0, c0 + 0.1) * (crack ? 0 : 1) : 0;
    gearA.rotation.z = spin * 0.5; gearB.rotation.z = -spin * 0.5 * (13 / 7);
    eyes.forEach((p, i) => { const j = t * (i ? 23 : 19); p.position.x = Math.sin(j) * 0.7 * (0.3 + sp) + (crack ? 0.6 * Math.exp(-4 * ts) * Math.sin(ts * 30 + i) : 0); p.position.y = -0.4 + Math.cos(j * 1.3) * 0.6 * (0.3 + sp); });
    bubbles.forEach((b, i) => { const k = (t * 0.9 + i * 0.37) % 1; b.position.set(-12.5 + Math.sin(i * 2.1 + k * 6) * 1.2, 1.2 + k * 4.4, 9 + (i - 1) * 1.2); b.scale.setScalar(0.6 + 0.6 * k); });
    lamp.material.color.set(Math.sin(t * 9) > 0 || (crack && ts < 0.6) ? '#ff5a4a' : '#5a1a16');
    // owl: watches the pop, blinks, flaps at the reveal
    const blink = t > 1.18 && t < 1.3 ? Math.sin(Math.PI * (t - 1.18) / 0.12) : 0;
    const surprise = crack ? Math.exp(-2.5 * Math.max(0, ts - 0.12)) * seg(ts, 0.05, 0.18) : 0;
    oEyes.forEach(({ e, p }, i) => { e.scale.set(1 + 0.22 * surprise, (1 - 0.92 * blink) * (1 + 0.22 * surprise), 1); p.position.x = -0.45 - 0.15 * Math.sin(t * 2); p.position.y = -0.2 * (1 - surprise); });
    head.rotation.set(0.12 - surprise * 0.15, -0.42 + Math.sin(t * 1.6) * 0.06 + surprise * 0.15, Math.sin(t * 2.4) * 0.09 * (1 - surprise));
    const flap = crack ? Math.max(0, Math.sin(seg(ts, 0.1, 0.75) * Math.PI * 3)) * (1 - seg(ts, 0.1, 0.75) * 0.5) : 0;
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.08 + flap * 1.1); });
    const hop = crack ? Math.max(0, Math.sin(seg(ts, 0.1, 0.45) * Math.PI)) * 1.6 : 0; owl.position.y = 47.5 + hop;
    // shards
    for (let i = 0; i < NSH; i++) { const d = shD[i]; const k = crack ? Math.max(0, ts - 0.01) : 0; const on = crack && k < 1.2;
      if (!on) { dObj.position.set(0, -999, 0); dObj.scale.setScalar(0.001); } else {
        tmp.copy(HOLE).multiplyScalar(R * 0.95).add(POP); dObj.position.set(tmp.x + d.d.x * d.sp * k, Math.max(0.6, tmp.y + d.d.y * d.sp * k - 60 * k * k), tmp.z + d.d.z * d.sp * k * 0.6);
        dObj.rotation.set(d.r + k * 9, d.r * 2 + k * 7, 0); dObj.scale.setScalar(d.s * (1 - seg(k, 0.85, 1.2))); }
      dObj.updateMatrix(); shard.setMatrixAt(i, dObj.matrix); }
    shard.instanceMatrix.needsUpdate = true;
    // spit specks at the contact point
    { const a = spit.geometry.attributes.position; const px = POP.x - R + 0.3; for (let i = 0; i < NS; i++) { const ph = (t * 3.2 + hash3(i, 7, 1)) % 1; const an = 2.1 + hash3(i, 8, 1) * 2.1;
        a.setXYZ(i, sp > 0.02 ? px + Math.cos(an) * ph * 7 : -999, POP.y + 1 + Math.sin(an) * ph * 6 - ph * ph * 6, POP.z + 12); } a.needsUpdate = true; spit.material.opacity = 0.85 * Math.min(1, sp * 2); }
    // candy flakes fall when their layer is licked off and rest on the bench
    for (let i = 0; i < NF; i++) { const f = fD[i]; const tL = c0 + (c1 - c0) * (1 - Math.pow(1 - f.L / NL, 1 / 3)) + hash3(i, 6, 8) * 0.12; const k = any && t >= tL ? t - tL : -1;
      if (k < 0 || li < f.L && !crack) { dObj.position.set(0, -999, 0); dObj.scale.setScalar(0.001); } else { const r0 = LAYERS[f.L - 1] * FS; const fall = Math.min(1, k / 0.5);
        const y0 = POP.y + Math.sin(f.a) * r0, x0 = POP.x + Math.cos(f.a) * r0; dObj.position.set(lerp(x0, POP.x + f.x, fall), Math.max(0.5 + f.s / 2, y0 + 3 * k - 70 * k * k), POP.z + lerp(0, f.z, fall));
        dObj.rotation.set(f.r + fall * 4, f.r, fall * 3); dObj.scale.set(f.s * 1.2, f.s * 0.7, f.s); }
      dObj.updateMatrix(); flake.setMatrixAt(i, dObj.matrix); }
    flake.instanceMatrix.needsUpdate = true;
    // gold burst on the guess
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.05, c1 + 0.75); const o = tmp.set(POP.x - 7, POP.y + 11, POP.z); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (5 + p.sp * 0.8 * tt) * (1 - 0.3 * tt); const vis = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis ? o.x + Math.cos(p.a) * r : -999, vis ? o.y + Math.sin(p.a) * r * 0.9 - tt * tt * 5 : -999, 30); }); a.needsUpdate = true; burst.material.opacity = 0.95 * (1 - k0); }
    halo.material.opacity = 0.17 + 0.08 * lv; halo2.material.opacity = crack ? 0.3 * Math.exp(-3 * Math.max(0, ts - 0.1)) * seg(ts, 0, 0.1) : 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.4 ? Math.exp(-6 * (ts - 0.4)) * Math.sin((ts - 0.4) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
