// Dec 10 (Kytheros Day 31) Q4 answer animation: "Chaser the border collie" (Chaser the border collie could fetch each of her
// toys by name. How many toy names did she learn?)
// A sunny living room (warm cream wall with a white window and curtains, a toy shelf with spare toys, wood floor, oval rug).
// Chaser sits on the rug, left of centre, facing the viewer in three-quarter view: cookies-and-cream white coat with gray ticking,
// the big black patch over the left side of her face (her left = viewer's right), black saddle on her left flank, semi-prick
// cream ears, amber eyes, black nose, dark collar with the red round tag, happy open mouth with a pink tongue. To the right
// stands her blue toy bin overflowing with toys. She play-bows, dashes right to the bin, grabs a toy, dashes back and drops it
// at her paws; the pile of fetched toys at the front grows with the gold count (toys on screen capped; the number runs to the
// real guess, k/M/B/T). At the guess she sits up tall and proud with a toy in her mouth, tail wagging fast, ears perked, and
// little gold sparkles pop. Nothing in the set depends on the real answer.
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
const PI = Math.PI;
export const UNIT = 'NAMES';
export const UNIT1 = 'NAME';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Qa']]; let i = n >= 1e15 ? 3 : n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0, k = n / U[i][0], r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
  if (r >= 1000 && i < 3) { i++; r = 1; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15;

// ---------------- palette ----------------
const C = {
  white: '#f6f3ea', white2: '#ece8dc', cream: '#e9e1cf', tick: '#c9c7c2', tickD: '#a9a8a6', gray: '#8d8e92',
  black: '#1d1c22', black2: '#2a2930', black3: '#3a3942',
  earIn: '#e8c9b4', nose: '#14121a', noseHi: '#4a4658', eye: '#c8842a', eyeD: '#7a4a12', eyeHi: '#ffe7b0',
  mouth: '#5a1f2a', tongue: '#ef7d95', tongueD: '#d65f7a',
  collar: '#2c2a36', tag: '#e0343c', tagD: '#a8202a', tagHi: '#ff7a7a',
};
// lit fur ramp picker using a smoothed normal
const LDIR = (() => { const l = [-0.4, 0.8, 0.6]; const m = Math.hypot(...l); return l.map((v) => v / m); })();
function shadeCells(cells, rampOf, bias = 0.12) {
  const v = new Vox(); const occ = (x, y, z) => cells.has(x + ',' + y + ',' + z);
  for (const c of cells.m.values()) {
    if (c.fixed) { v.set(c.x, c.y, c.z, c.fixed); continue; }
    let nx = 0, ny = 0, nz = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) { if (!dx && !dy && !dz) continue; if (!occ(c.x + dx, c.y + dy, c.z + dz)) { const w = 1 / Math.hypot(dx, dy, dz); nx += dx * w; ny += dy * w; nz += dz * w; } }
    const m = Math.hypot(nx, ny, nz) || 1; const l = (nx * LDIR[0] + ny * LDIR[1] + nz * LDIR[2]) / m + bias;
    const ramp = rampOf(c); const k = Math.max(0, Math.min(0.999, (l * 0.5 + 0.5)));
    v.set(c.x, c.y, c.z, ramp[Math.floor(k * ramp.length)]);
  }
  return v;
}
const cellMap = () => { const m = new Map(); return { m, put(x, y, z, mat, fixed) { m.set(x + ',' + y + ',' + z, { x, y, z, mat, fixed }); }, has: (x, y, z) => m.has(x + ',' + y + ',' + z) }; };
const ell = (x, y, z, c, r, e = 2) => (Math.abs((x - c[0]) / r[0]) ** e + Math.abs((y - c[1]) / r[1]) ** e + Math.abs((z - c[2]) / r[2]) ** e) <= 1;
const FUR_W = ['#d9d5c9', '#e6e2d6', '#f0ece1', '#f6f3ea', '#fbf9f3', '#ffffff'];
const FUR_B = ['#121116', '#1a1920', '#232229', '#2c2b33', '#38373f', '#46454e'];
const FUR_G = ['#8f8f93', '#a3a3a6', '#b6b6b8', '#c6c6c6', '#d4d4d2', '#e0e0dc'];

// ---------------- Chaser ----------------
// Dog space: +x = toward her nose (viewer's left after yaw), +y up, +z toward viewer. Paws at y 0.
// Sitting pose facing viewer three-quarter: hindquarters on the ground, chest up, front legs straight.
export function chaserParts() {
  const body = cellMap();
  const B = (x, y, z, mat, fixed) => body.put(x, y, z, mat, fixed);
  const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // torso: sitting dog, rump low at back (-x), chest rising to the front (+x)
  for (const x of R(-16, 12)) for (const y of R(0, 26)) for (const z of R(-10, 10)) {
    const rump = ell(x, y, z, [-8, 8, 0], [9, 8.5, 8.2]);
    const chest = ell(x, y, z, [4, 13, 0], [8, 11, 6.8]);
    const belly = ell(x, y, z, [-2, 8, 0], [10, 7, 7]);
    if (rump || chest || belly) B(x, y, z, 'fur');
  }
  // haunches (sitting, folded back legs bulge at the sides)
  for (const s of [-1, 1]) for (const x of R(-17, -2)) for (const y of R(0, 14)) for (const z of R(-12, 12)) {
    if (ell(x, y, z, [-9, 6, s * 6.5], [7.5, 6.5, 4.2])) B(x, y, z, 'fur');
  }
  // hind paws stretched forward on the ground
  for (const s of [-1, 1]) for (const x of R(-8, 2)) for (const y of R(0, 3)) for (const z of R(-12, 12)) {
    if (ell(x, y, z, [-3, 1.5, s * 8.5], [5.5, 2, 2.6])) B(x, y, z, 'fur');
  }
  // white chest ruff
  for (const x of R(4, 14)) for (const y of R(4, 20)) for (const z of R(-8, 8)) if (ell(x, y, z, [9, 11, 0], [5.5, 8, 6.2])) B(x, y, z, 'ruff');
  // neck
  for (const x of R(2, 12)) for (const y of R(18, 30)) for (const z of R(-7, 7)) if (ell(x, y, z, [7, 24, 0], [6, 7, 5.8])) B(x, y, z, 'fur');
  // front legs straight down
  for (const s of [-1, 1]) for (const x of R(5, 11)) for (const y of R(0, 14)) for (const z of R(-8, 8)) {
    if (Math.abs(x - 8) <= 2.6 && Math.abs(z - s * 3.6) <= 2.4) B(x, y, z, 'leg');
  }
  for (const s of [-1, 1]) for (const x of R(5, 13)) for (const y of R(0, 3)) for (const z of R(-8, 8)) {
    if (ell(x, y, z, [9, 1.5, s * 3.6], [4.2, 2, 2.6])) B(x, y, z, 'paw');
  }
  // ---- markings on the body ----
  for (const c of body.m.values()) {
    const { x, y, z } = c; const h = hash3(x, y, z);
    let mat = 'W';
    // black saddle across her back, a broad blanket on top that spills a little onto the near flank (not a round cow-spot)
    const saddle = y > 14 && ell(x, y, z, [-6, 17, 1], [6.5, 3.6, 6.0], 2.4);
    const flank = z > 5 && y > 11 && y < 16 && ell(x, y, z, [-6, 14, 7], [4.5, 2.6, 2.4], 2.2);
    const hind = false;
    // gray ticking speckles on the white coat
    const tick = h > 0.86;
    if (saddle || flank) mat = 'B'; else if (tick) mat = h > 0.95 ? 'G' : 'T';
    if (c.mat === 'paw' && h > 0.7) mat = 'T';
    c.mat = mat;
  }
  // collar + red tag at the base of the neck (front)
  for (const x of R(3, 12)) for (const y of R(19, 22)) for (const z of R(-7, 7)) {
    const rr = Math.hypot((x - 7) / 1.0, z / 1.0); void rr;
    if (body.has(x, y, z) && !body.has(x, y, z + 1) || body.has(x, y, z) && !body.has(x + 1, y, z) && x > 8) { const c = body.m.get(x + ',' + y + ',' + z); if (c && y >= 19 && y <= 21) c.fixed = (y === 21) ? '#3c3a48' : C.collar; }
  }
  const bodyV = shadeCells(body, (c) => c.mat === 'B' ? FUR_B : c.mat === 'G' ? FUR_G : c.mat === 'T' ? FUR_G : FUR_W);

  // ---- head (separate group, pivot at neck) ----
  const head = cellMap(); const Hd = (x, y, z, mat, fixed) => head.put(x, y, z, mat, fixed);
  for (const x of R(-7, 12)) for (const y of R(-7, 9)) for (const z of R(-8, 8)) {
    const skull = ell(x, y, z, [0, 1, 0], [7.2, 7, 7]);
    const muzzle = x > 2 && ell(x, y, z, [7, -2, 0], [6, 3.6, 4.2]);
    const cheek = ell(x, y, z, [1, -1, 0], [6.5, 5.5, 7.6]);
    if (skull || muzzle || cheek) Hd(x, y, z, 'fur');
  }
  // ears: two small semi-prick triangles sitting on the top corners of the skull. Base is modest, tip folds forward.
  // Do not extend behind the skull (a wide base read as a black brim).
  {
    for (const sd of [-1, 1]) {
      for (let iy = 0; iy <= 28; iy++) {
        const t = iy / 28;
        const uy = 6.4 + t * 4.6;                 // height ~4.6 above the crown
        const xb = -1.6 + t * 2.4;                // back edge moves forward toward the tip
        const xf = 2.6 + t * 1.1;                 // front edge, tip curls forward
        const cz = sd * 3.8;
        const d = 1.05 * (1 - 0.4 * t) + 0.35;
        for (let ix = 0; ix <= 24; ix++) {
          const ux = xb + (xf - xb) * ix / 24;
          for (let z = Math.floor(cz - d); z <= Math.ceil(cz + d); z++) {
            if (Math.abs(z - cz) <= d) Hd(Math.round(ux), Math.round(uy), z, sd > 0 ? 'earL' : 'earR');
          }
        }
      }
    }
  }
  // ear insides: soft pink on the front-facing surface of each ear blade
  for (const c of head.m.values()) if ((c.mat === 'earL' || c.mat === 'earR') && c.y >= 6 && c.y <= 12 && !head.has(c.x + 1, c.y, c.z)) c.pink = true;
  // nose: a rounded black dog nose set into the tip of the muzzle (front face +x), slightly wider than tall
  for (const x of R(10, 14)) for (const y of R(-4, 1)) for (const z of R(-3, 3)) {
    if (!ell(x, y, z, [12.4, -1.3, 0], [1.7, 1.45, 2.35], 2.2)) continue;
    if (x >= 13 && Math.abs(z) > 1.6) continue;                 // rounded front corners
    Hd(x, y, z, 'nose'); }
  for (const c of head.m.values()) {
    const { x, y, z } = c; const h = hash3(x + 50, y, z);
    if (c.mat === 'nose') { c.fixed = y > -1.5 && z > 0 && x > 12 ? C.noseHi : C.nose; continue; }
    let mat = 'W';
    // signature: black patch over the LEFT eye and left-ear base only (+z). Crown, back of skull, blaze and muzzle stay white.
    const patch = z >= 1.6 && ell(x, y, z, [2.2, 1.4, 5.2], [3.6, 3.4, 3.4], 2.2) && !(x > 4.6 && y < -1.2) && y < 5.2;
    if (c.mat === 'earL' || c.mat === 'earR') mat = h > 0.88 ? 'T' : 'W';
    if (c.pink) c.fixed = '#f0cbb8';
    if (patch && c.mat !== 'earL' && c.mat !== 'earR') mat = 'B';
    if (mat === 'W' && h > 0.9 && x < 6) mat = 'T';
    c.mat = mat;
  }
  // eyes: big friendly amber eyes on the front corners of the face, just behind the muzzle, each with a dark rim and a highlight
  for (const sd of [-1, 1]) { const ex = 5.6, ey = 1.2;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      const r = Math.hypot(dx / 1.9, dy / 2.1); if (r > 1) continue;
      let ez = sd * 9; while (Math.abs(ez) > 0 && !head.has(Math.round(ex + dx), Math.round(ey + dy), ez)) ez -= sd;
      const c = head.m.get(Math.round(ex + dx) + ',' + Math.round(ey + dy) + ',' + ez); if (!c) continue;
      c.fixed = r > 0.72 ? C.eyeD : C.eye;
      if (dx === 1 && dy === 1) c.fixed = C.eyeHi;
    } }
  // mouth: open smile under the muzzle with tongue
  for (let x = 7; x <= 12; x++) for (let z = -3; z <= 3; z++) { const c = head.m.get(x + ',' + (-5) + ',' + z); if (c && Math.abs(z) < 3.2 - (x - 7) * 0.2) c.fixed = C.mouth; }
  for (let x = 8; x <= 13; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(z) <= 2 - (x - 9) * 0.3 && x >= 9) Hd(x, -6 - (x > 11 ? 1 : 0), z, 'tongue'); }
  for (const c of head.m.values()) if (c.mat === 'tongue') c.fixed = c.x > 11 ? C.tongueD : C.tongue;
  const headV = shadeCells(head, (c) => c.mat === 'B' ? FUR_B : c.mat === 'T' ? FUR_G : FUR_W);

  // red round tag hanging from collar (front of chest)
  const tag = new Vox(); for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { const r = Math.hypot(y, z); if (r <= 2.3) tag.set(0, y, z, r > 1.6 ? C.tagD : C.tag); } tag.set(1, 1, 0, C.tagHi); tag.set(0, 3, 0, '#b8b8c0');

  // tail: fluffy white border-collie plume behind the rump, sweeping back and arcing UP so the plume is visible beside her.
  const tail = cellMap(); const pts = [];
  for (let i = 0; i <= 40; i++) { const a = i / 40;
    const x = 1 - a * 13;
    const y = 8 + Math.sin(a * PI * 0.85) * 7;          // rises into a plume
    const z = 3.5 + a * 2.2;                             // near side, clear of the rump
    pts.push([x, y, z, a]); }
  for (const [x, y, z, a] of pts) { const r = 2.0 + 1.9 * Math.sin(PI * Math.min(1, 0.12 + a * 0.8)) - (a > 0.85 ? (a - 0.85) * 4 : 0);
    for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) for (let dz = -5; dz <= 5; dz++) if (Math.hypot(dx, dy * 1.15, dz) <= r && y + dy >= 0.3) tail.put(Math.round(x + dx), Math.round(y + dy), Math.round(z + dz), 'fur'); }
  for (const c of tail.m.values()) { const h = hash3(c.x, c.y + 3, c.z); c.mat = h > 0.93 ? 'G' : h > 0.86 ? 'T' : 'W'; }
  const tailV = shadeCells(tail, (c) => c.mat === 'B' ? FUR_B : c.mat === 'G' ? FUR_G : c.mat === 'T' ? FUR_G : FUR_W);
  return { bodyV, headV, tailV, tag };
}

// ---------------- toys (Chaser's named toys: balls, stuffed animals, frisbees, rope) ----------------
const sph = (v, c, r, col, e = 2) => { for (let x = Math.floor(c[0] - r[0]); x <= Math.ceil(c[0] + r[0]); x++) for (let y = Math.floor(c[1] - r[1]); y <= Math.ceil(c[1] + r[1]); y++) for (let z = Math.floor(c[2] - r[2]); z <= Math.ceil(c[2] + r[2]); z++) if (ell(x, y, z, c, r, e)) v.set(x, y, z, typeof col === 'function' ? col(x, y, z) : col); };
function ballVox(col, colD, stripe) {  // round ball; optional tennis-style curved seam (a band around the sphere)
  const v = new Vox(); sph(v, [0, 0, 0], [3.4, 3.4, 3.4], (x, y, z) => { if (stripe && Math.abs(Math.hypot(x, y) - 2.3) < 0.55 && z > -1) return stripe; return y > 1 && x < 0 ? col : (y < -1.5 ? colD : col); }); return v; }
function teddyVox() {  // little stuffed teddy bear, sits
  const v = new Vox(); const T = '#b5793e', TD = '#8e5a2a', TL = '#d6a066', SN = '#f1d7ae';
  sph(v, [0, 3, 0], [3.4, 3.4, 2.8], (x, y) => y < 1 ? TD : T);                  // body
  sph(v, [0, 7.6, 0.3], [3.1, 2.9, 2.7], T);                                     // head
  for (const s of [-1, 1]) { sph(v, [s * 2.5, 10, 0], [1.3, 1.3, 0.9], TD); sph(v, [s * 2.5, 10, 0.6], [0.6, 0.6, 0.5], TL); }
  sph(v, [0, 6.8, 2.6], [1.5, 1.1, 1.0], SN); v.set(0, 7.3, 3.6, '#2a1c1c');
  for (const s of [-1, 1]) { v.set(s * 1.3, 8.4, 2.9, '#1a1214'); sph(v, [s * 3.6, 3.6, 0.6], [1.2, 2.2, 1.2], T); sph(v, [s * 2, 0.6, 2.2], [1.4, 1.1, 2], TD); }
  v.box(-1, 3, 2.6, 1, 4, 2.8, TL); return v; }
function frisbeeVox(col, colD) { const v = new Vox(); for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const r = Math.hypot(x, z); if (r <= 5.2) { v.set(x, 0, z, r > 4.2 ? colD : col); if (r <= 4.2 && r > 2.6) v.set(x, 1, z, col); } } return v; }
function boneVox() { const v = new Vox(); const B = '#f3ead2', BD = '#d9cba8'; v.box(-4, 0, -1, 4, 1, 1, B); for (const s of [-1, 1]) for (const t of [-1, 1]) sph(v, [s * 4.6, 0.5 + t * 1.2, 0], [1.6, 1.4, 1.6], (x, y) => y < 0 ? BD : B); return v; }
function ropeVox() {  // knotted rope tug toy lying flat: two fat knots joined by a twisted rope
  const v = new Vox(); const cols = ['#e8483f', '#3f8fe0', '#f4c53c', '#f3ead2'];
  for (let x = -6; x <= 6; x++) for (let y = 0; y <= 2; y++) for (let z = -1; z <= 1; z++) { if (Math.abs(z) + Math.abs(y - 1) > 2) continue; v.set(x, y, z, cols[(Math.floor((x + 6) / 2) + (z > 0 ? 1 : 0)) % 4]); }
  for (const sx of [-1, 1]) sph(v, [sx * 6.5, 1.4, 0], [2.6, 2.4, 2.4], (x, y, z) => ((Math.floor(x) + Math.floor(z)) & 1) ? '#e8483f' : '#f3ead2');
  return v; }
function duckVox() { const v = new Vox(); const Y = '#ffd23a', YD = '#e6b020', O = '#f28c28'; sph(v, [0, 2.4, 0], [3.6, 2.6, 2.6], (x, y) => y < 1 ? YD : Y); sph(v, [2.6, 5.4, 0], [2.1, 2.1, 1.9], Y); v.box(4, 5, -1, 6, 5, 1, O); v.set(3.4, 6.2, 1.8, '#1a1214'); v.set(3.4, 6.2, -1.8, '#1a1214'); v.box(-4, 3, -1, -3, 4, 1, YD); return v; }

// ---------------- the room ----------------
const WALL_Y = -6;   // where the back wall meets the floor (world y)
function wallVox() {
  const v = new Vox();
  for (let x = -90; x <= 90; x++) for (let y = -30; y <= 90; y++) {
    let c;
    if (y < WALL_Y + 12) { c = (y === WALL_Y + 12) ? '#fbf6ea' : ((x % 9 + 9) % 9 === 0 ? '#e3d6bd' : '#efe4cf'); }   // wainscot
    else c = hash3(x, y, 1) > 0.975 ? '#f1e4cc' : '#f7eedd';
    if (y === WALL_Y + 12) c = '#fffaf0';
    if (y === WALL_Y + 11) c = '#d8c8a8';
    v.set(x, y, 0, c);
  }
  return v; }
function windowVox() {  // white-framed window with a sunny garden view, curtains at the sides
  const v = new Vox(); const FR = '#fbfaf5', FRD = '#d9d4c6';
  for (let x = -13; x <= 13; x++) for (let y = -16; y <= 16; y++) {
    const frame = Math.abs(x) >= 12 || Math.abs(y) >= 15 || Math.abs(x) <= 0 && false || x === 0 || y === 0;
    if (frame) { v.set(x, y, 1, (Math.abs(x) === 13 || Math.abs(y) === 16) ? FRD : FR); continue; }
    // view: sky, hedge, tree
    let c = y > 6 ? '#7cc0f0' : y > -4 ? '#9fd2f5' : '#79b85a';
    if (y <= -4) c = hash3(x, y, 2) > 0.8 ? '#68a64c' : '#79b85a';
    if (Math.hypot(x + 6, (y + 1) * 1.1) < 4.5 && y > -6) c = hash3(x, y, 5) > 0.5 ? '#4f9a44' : '#5faa4c';   // bush
    if (x > 6 && x < 8 && y < 0 && y > -6) c = '#7a5436';
    if (Math.hypot(x - 7, y - 8) < 3) c = '#fff4b0';   // sun
    v.set(x, y, 0, c);
  }
  // sill
  v.box(-15, -18, 0, 15, -17, 3, FR); return v; }
function curtainVox(s) {  // tied-back curtain panel: wider at top and hem, pinched at the tie
  const v = new Vox();
  for (let y = -19; y <= 19; y++) { const tie = Math.exp(-(((y + 5) / 3.2) ** 2)); const wOut = 6.5 - 3.2 * tie; const wIn = 0.5 + 1.2 * tie;
    for (let x = Math.floor(wIn); x <= Math.ceil(wOut); x++) { if (x < wIn - 0.5 || x > wOut) continue; const fold = ((x + 20) % 3 === 0);
      v.set(s * x, y, 2, fold ? '#e6a79c' : '#f1c2b6'); if (y >= 18) v.set(s * x, y, 2, '#d98f84'); } }
  for (let x = 0; x <= 4; x++) v.set(s * (1 + x * 0.8), -5, 3, '#c9554f');
  return v; }
function valanceVox() { const v = new Vox(); for (let x = -20; x <= 20; x++) { const scallop = Math.round(1.5 * Math.abs(Math.sin(x * 0.45))); for (let y = -3 - scallop; y <= 1; y++) v.set(x, y, 2, (x % 3 === 0) ? '#e6a79c' : '#f1c2b6'); } v.box(-22, 1, 1, 22, 2, 3, '#a8703e'); return v; }
function shelfVox() {  // small wall shelf with a tennis ball, a toy bone and a little plant
  const v = new Vox(); v.box(-11, 0, 0, 11, 1, 4, '#a8703e'); v.box(-11, -1, 0, 11, -1, 3, '#8a5a30');
  for (const s of [-1, 1]) v.box(s * 8, -4, 0, s * 9, -2, 1, '#8a5a30');
  return v; }
function plantVox() { const v = new Vox(); v.box(-2, 0, -2, 2, 3, 2, '#d8704a'); v.box(-2, 3, -2, 2, 3, 2, '#b85a38');
  for (const [dx, dy, dz, l] of [[0, 4, 0, 6], [-2, 4, 1, 4], [2, 4, -1, 5], [1, 4, 2, 3]]) for (let i = 0; i < l; i++) v.set(dx + Math.round(dx * i * 0.3), dy + i, dz + Math.round(dz * i * 0.3), i > l - 3 ? '#7cc85a' : '#4f9a44');
  return v; }
function pictureVox() {  // framed picture of a red ball (a nod to her toys), original
  const v = new Vox(); for (let x = -7; x <= 7; x++) for (let y = -6; y <= 6; y++) { const fr = Math.abs(x) >= 6 || Math.abs(y) >= 5; v.set(x, y, 0, fr ? '#8a5a30' : '#f4efe2'); }
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.hypot(x, y) <= 3.2) v.set(x, y, 1, y > 0 && x < 0 ? '#f26a5a' : '#d83a34');
  return v; }
function floorVox() {
  const v = new Vox();
  for (let x = -90; x <= 90; x++) for (let z = -34; z <= 140; z++) {
    const plank = Math.floor((z + 40) / 6); const seam = (z + 40) % 6 === 0; const joint = ((x + plank * 17) % 34 + 34) % 34 === 0;
    const h = hash3(Math.floor(x / 3), plank, 3);
    let c = h > 0.66 ? '#d29a60' : h > 0.33 ? '#c98e55' : '#c2884f';
    if (seam || joint) c = '#9a6636';
    if (z < -30) c = seam ? '#9a6636' : '#b57e48';
    v.set(x, 0, z, c);
  }
  return v; }
function rugVox() {  // oval braided rug in soft teal with a cream ring
  const v = new Vox();
  for (let x = -34; x <= 34; x++) for (let z = -22; z <= 22; z++) {
    const r = Math.hypot(x / 34, z / 21); if (r > 1) continue;
    let c = ((Math.floor(r * 9) & 1) ? '#5aa9a6' : '#4f9b99');
    if (r > 0.9) c = '#3f8482'; if (r > 0.62 && r < 0.7) c = '#f1e3c4';
    if (hash3(x, z, 8) > 0.93) c = '#6bb8b4';
    v.set(x, 0, z, c);
  }
  return v; }
function binVox() {  // Chaser's blue plastic toy bin, open top, slightly tapered
  const v = new Vox(); const BL = '#3d78d8', BLD = '#2d5cb0', BLL = '#5a95ee', RIM = '#2a55a6';
  for (let y = 0; y <= 15; y++) { const w = 9 + y * 0.12, d = 7 + y * 0.1;
    for (let x = Math.floor(-w); x <= Math.ceil(w); x++) for (let z = Math.floor(-d); z <= Math.ceil(d); z++) {
      const edge = Math.abs(x) > w - 1.2 || Math.abs(z) > d - 1.2;
      if (!edge && y < 14) { if (y < 1) v.set(x, y, z, BLD); continue; }
      let c = z > 0 ? (x < -3 ? BLL : BL) : BLD;
      if (y >= 14) c = RIM;
      if (y < 14 && y > 2 && ((y % 5) === 0)) c = z > 0 ? BLD : '#244a90';
      v.set(x, y, z, c);
    } }
  // handles
  for (const s of [-1, 1]) { v.box(s * 10, 9, -2, s * 11, 12, -1, RIM); v.box(s * 10, 9, 1, s * 11, 12, 2, RIM); v.box(s * 10, 12, -2, s * 11, 12, 2, RIM); }
  return v; }

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 10, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(MAXN, Math.round(Number(from) || 0)));
  const delta = Math.max(0, to - from);
  const { c0 } = TL; const c1 = delta <= 3 ? 1.6 : TL.c1;
  const lvAt = (t) => delta ? 1 - (1 - seg(t, c0, c1)) ** 3 : 0;
  const tOfLv = (lv) => c0 + (1 - (1 - clamp01(lv)) ** (1 / 3)) * (c1 - c0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.45 }); disposables.push(mat);
  const flatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.25 }); disposables.push(flatMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, { cast = true, recv = true, m = mat } = {}) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } parent.add(grp); return grp; };
  // frustum: at least 88 wide and 100 tall in design units
  const halfW = Math.max(44, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const dir = new THREE.Vector3(0, 0.3, 1).normalize();
  const CAMT = new THREE.Vector3(0, 4, 0); cam.position.copy(CAMT).addScaledVector(dir, 800); cam.lookAt(CAMT); cam.updateMatrixWorld(true);

  // ---------------- room ----------------
  const FLOOR = -34;
  const bb = new THREE.Group(); bb.quaternion.copy(cam.quaternion); scene.add(bb);
  { const wall = add(bb, geoOf(wallVox(), { jitter: 0.02 }), { cast: false, recv: true, m: flatMat }); wall.position.set(0, FLOOR + 30 - WALL_Y, -40); }
  { const w = add(bb, geoOf(windowVox(), { jitter: 0.02 }), { cast: false, recv: false, m: flatMat }); w.position.set(-24, FLOOR + 62, -39); }
  for (const s of [-1, 1]) { const c = add(bb, geoOf(curtainVox(s), { jitter: 0.03 }), { cast: false, recv: false, m: flatMat }); c.position.set(-24 + s * 13, FLOOR + 62, -38.5); }
  { const vl = add(bb, geoOf(valanceVox(), { jitter: 0.03 }), { cast: false, recv: false, m: flatMat }); vl.position.set(-24, FLOOR + 79, -38.4); }
  { const pic = add(bb, geoOf(pictureVox(), { jitter: 0.02 }), { cast: false, recv: false, m: flatMat }); pic.position.set(22, FLOOR + 66, -39); }
  { const sh = add(bb, geoOf(shelfVox(), { jitter: 0.03 }), { cast: true, recv: true }); sh.position.set(26, FLOOR + 44, -38);
    const pl = add(sh, geoOf(plantVox(), { jitter: 0.03 })); pl.position.set(-6, 2, 2);
    const tb = add(sh, geoOf(ballVox('#cfe23a', '#a8bc26', '#f6f9d8'), { scale: 0.8 })); tb.position.set(2, 4.6, 2.2);
    const bn = add(sh, geoOf(boneVox(), { scale: 0.7 })); bn.position.set(7.5, 3.2, 2.2); }
  const world = new THREE.Group(); scene.add(world);
  { const fl = add(world, geoOf(floorVox(), { jitter: 0.03 }), { cast: false }); fl.position.y = FLOOR - 1; }
  { const rg = add(world, geoOf(rugVox(), { jitter: 0.03 }), { cast: false }); rg.position.set(-2, FLOOR, 2); }

  // ---------------- Chaser ----------------
  const DS = 1.3;
  const parts = chaserParts();
  const dog = new THREE.Group(); world.add(dog); dog.position.set(-8, FLOOR, -2);
  const yawG = new THREE.Group(); dog.add(yawG);          // turns her toward the bin / back to the viewer
  const bodyG = new THREE.Group(); yawG.add(bodyG);       // bow / hop
  add(bodyG, geoOf(parts.bodyV, { scale: DS }));
  const headP = new THREE.Group(); headP.position.set(7 * DS, 28 * DS, 0); bodyG.add(headP);
  const headG = add(headP, geoOf(parts.headV, { scale: DS }));
  const tailP = new THREE.Group(); tailP.position.set(-13 * DS, 0, 0); bodyG.add(tailP);
  add(tailP, geoOf(parts.tailV, { scale: DS }));
  const tagP = new THREE.Group(); tagP.position.set(12.5 * DS, 17 * DS, 0); bodyG.add(tagP);
  add(tagP, geoOf(parts.tag, { scale: DS * 0.9 }));
  const BASE_YAW = -0.62;

  // ---------------- toy bin ----------------
  const BIN = new THREE.Vector3(27, FLOOR, -8);
  { const b = add(world, geoOf(binVox(), { jitter: 0.03 })); b.position.copy(BIN);
    // toys poking out of the bin
    const inBin = [[ballVox('#e8453c', '#b82c28'), [-4, 16, 1], 0.9], [teddyVox(), [3, 15, -1], 0.8], [ballVox('#3f8fe0', '#2c6ab8', '#f4f4f4'), [6, 15.5, 2], 0.75], [duckVox(), [-1, 15.5, 2.5], 0.75]];
    for (const [vx, p, sc] of inBin) { const o = add(b, geoOf(vx, { scale: sc })); o.position.set(...p); }
  }

  // ---------------- toy types (shared geometries) ----------------
  const TS = 0.95;
  const toyGeos = [
    geoOf(ballVox('#3f8fe0', '#2c6ab8', '#f4f4f4'), { scale: TS, center: [0, -3.4, 0] }),  // blue ball "Blue", her favourite (origin at its bottom, like the other toys)
    geoOf(teddyVox(), { scale: TS * 0.9 }),
    geoOf(ballVox('#e8453c', '#b82c28'), { scale: TS, center: [0, -3.4, 0] }),
    geoOf(frisbeeVox('#f28c28', '#c86a14'), { scale: TS }),
    geoOf(boneVox(), { scale: TS * 0.9 }),
    geoOf(duckVox(), { scale: TS * 0.9 }),
    geoOf(ropeVox(), { scale: TS * 0.8 }),
    geoOf(ballVox('#cfe23a', '#a8bc26', '#f6f9d8'), { scale: TS, center: [0, -3.4, 0] }),  // tennis ball
  ];
  const TOY_ORDER = [2, 5, 0, 1, 3, 7, 4, 6, 5, 2, 7, 0, 3, 1, 6];
  const CARRY_ORDER = [0, 5, 2, 7];   // toys she carries in her mouth: balls and the duck read clearly in profile (no rope)

  // ---------------- fetched-toy pile slots (front-right of her paws) ----------------
  const CAP = 20;
  const slots = [];
  { // a neat heap of fetched toys on the rug in front of her paws, between her and the bin; rows fill front -> back, then a second layer
    const rows = [
      { pts: [[-4, 19], [3.5, 20.5], [11, 20.5], [18.5, 19.5], [25.5, 17.5]], y: 0 },   // front row on the rug
      { pts: [[-1, 13], [6.5, 14], [14, 14], [21.5, 13]], y: 0 },                       // middle row
      { pts: [[1, 17], [8.5, 17.6], [16, 17.2], [23, 16]], y: 5.6 },                   // second layer, front
      { pts: [[3, 8.5], [10.5, 8.8], [18, 8.3]], y: 0 },                                // back row
      { pts: [[5, 11.5], [12.5, 11.8], [19.5, 11]], y: 5.6 },                          // second layer, back
      { pts: [[9, 14.8], [16.5, 14.4]], y: 11 },                                        // top of the heap
    ];
    for (const r of rows) for (const [x, z] of r.pts) { const j = slots.length; slots.push({ x, y: FLOOR + r.y, z, rot: (hash3(j, z, 3) - 0.5) * 0.9 }); }
  }
  const NT = Math.min(delta, CAP);
  const pile = slots.slice(0, CAP).map((sl, i) => { const g = add(world, toyGeos[TOY_ORDER[i % TOY_ORDER.length]]); g.visible = false; g.rotation.y = sl.rot; return g; });
  // arrival level for toy i (i = 0..NT-1): lands when the shown count reaches round((i+1) * delta / NT)
  const arrLv = (i) => NT ? (i + 1) / NT : 2;
  const fly = add(world, toyGeos[0]); fly.visible = false;   // toy carried in her mouth
  let flyType = -1;
  const setFlyType = (k) => { if (k === flyType) return; flyType = k; while (fly.children.length) fly.remove(fly.children[0]); const g = toyGeos[k]; for (const ch of add(new THREE.Group(), g).children) fly.add(ch); };

  // ---------------- lights ----------------
  scene.add(new THREE.HemisphereLight('#eaf2ff', '#8a6a48', 0.85));
  const key = new THREE.DirectionalLight('#fff1dc', 2.5); key.position.set(-50, 80, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 80, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#bcd4ff', 0.8); rim.position.set(50, 40, -60); scene.add(rim);
  const fill = new THREE.DirectionalLight('#ffe6c8', 0.35); fill.position.set(60, 10, 60); scene.add(fill);

  // ---------------- sparkles at the guess ----------------
  const pxPerUnit = CH / (2 * halfH);
  const sprTex = (() => { const m = 32, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const dx = Math.abs(x - m / 2 + 0.5) / (m / 2), dy = Math.abs(y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - (dx + dy)) ** 0.8; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const NSP = lite ? 18 : 30; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3));
  const sm = new THREE.PointsMaterial({ size: 3.2 * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  const sparks = new THREE.Points(sg, sm); sparks.frustumCulled = false; ov.add(sparks); disposables.push(sg, sm);
  const SPCOL = ['#ffd84a', '#fff1a8', '#ffc21a', '#ffffff'];
  const spD = Array.from({ length: NSP }, (_, i) => ({ a: PI * (0.15 + 0.7 * hash3(i, 1, 7)) + (i % 2 ? 0 : PI), sp: 15 + hash3(i, 2, 7) * 14, ph: hash3(i, 3, 7), c: new THREE.Color(SPCOL[i % 4]) }));
  { const ca = sg.attributes.color; spD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.1, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.32; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------------- trips ----------------
  // Trips are spread evenly in count-progress, so each trip drops the same share of the guess into the pile.
  const TRIPS = delta === 0 ? 0 : delta <= 3 ? delta : 4;
  const tripLv = (k) => (k + 1) / TRIPS;            // drop of trip k
  const MOUTH = new THREE.Vector3(); const tmp = new THREE.Vector3();
  const ease = (k) => smooth(clamp01(k));
  function update(t) {
    const lv = lvAt(t), ts = t - c1;
    const cnt = ts >= 0 ? to : Math.min(to - 1, Math.floor(from + delta * lv));
    // --- trip timing in progress space ---
    let turn = 0, bow = 0, carrying = -1, dropFx = 0, grabFx = 0, snap = 0;
    let flyPos = null;
    if (TRIPS > 0 && t >= c0 && ts < 0) {
      const u = lv * TRIPS; const k = Math.min(TRIPS - 1, Math.floor(u)); const f = u - k;   // f in [0,1) within trip k
      // f: 0..0.36 go to bin, 0.36..0.46 grab, 0.46..0.9 return, 0.9..1 drop
      const go = ease(f / 0.36), back = ease((f - 0.46) / 0.44);
      turn = go * (1 - back);
      bow = Math.sin(PI * clamp01(f / 0.36)) * 0.6 + Math.sin(PI * clamp01((f - 0.46) / 0.44)) * 0.35;
      if (f >= 0.36 && f < 0.93) carrying = k;
      if (f >= 0.93) dropFx = 1 - (f - 0.93) / 0.07;
      grabFx = f >= 0.36 && f < 0.46 ? 1 : 0;
      // anticipation: she leans in as the toy flies to her, snaps her head up as she catches it, dips as she drops it
      turn = ease(f / 0.3) * (1 - ease((f - 0.36) / 0.2));
      snap = f >= 0.32 && f < 0.5 ? Math.sin(PI * (f - 0.32) / 0.18) : 0;
      bow = 0.5 * turn + (f >= 0.74 && f < 0.92 ? Math.sin(PI * (f - 0.74) / 0.18) * 0.8 : 0);
    }
    const fin = ts > 0 ? ts : 0;
    // dog pose: she stays in her recognizable side profile facing the bin. Each trip she leans her head and chest toward the
    // bin to meet the toy coming out of it (anticipation), snaps her head up as she catches it, then dips her muzzle to drop it
    // onto the pile at her paws. Never turns away from profile, so she always reads as the border collie.
    const proud = fin > 0 ? ease(fin / 0.35) : 0;
    yawG.rotation.y = BASE_YAW;
    let lean = 0, dip = 0, catchUp = 0;
    if (TRIPS > 0 && t >= c0 && ts < 0) {
      const u = lv * TRIPS; const k = Math.min(TRIPS - 1, Math.floor(u)); const f = u - k;
      lean = Math.sin(PI * clamp01(f / 0.4)) * (f < 0.4 ? 1 : 0);                 // lean in while the toy flies to her
      catchUp = f >= 0.3 && f < 0.5 ? Math.sin(PI * (f - 0.3) / 0.2) : 0;          // head lifts as she catches
      dip = f >= 0.72 && f < 0.94 ? Math.sin(PI * (f - 0.72) / 0.22) : 0;          // muzzle dips to drop the toy
    }
    const hop = fin > 0 ? (fin < 0.4 ? Math.sin(PI * fin / 0.4) * 3.2 : fin < 0.75 ? Math.sin(PI * (fin - 0.4) / 0.35) * 1.1 : 0) : 0;
    bodyG.position.y = hop;
    bodyG.position.x = 2.2 * lean;
    bodyG.rotation.z = -0.07 * lean + 0.05 * proud;
    headP.rotation.y = 0;
    headP.rotation.z = -0.22 * lean + 0.18 * catchUp + 0.34 * dip - 0.12 * proud + (fin > 0 ? Math.sin(fin * 9) * 0.03 * Math.exp(-fin * 2) : 0);
    headP.position.x = 7 * DS + 2.0 * lean;
    // tail wag
    const wag = Math.sin(t * (fin > 0 ? 22 : 11)) * (fin > 0 ? 0.4 : 0.16) * smooth(seg(t, 0.05, 0.4));
    tailP.rotation.y = wag; tailP.rotation.x = 0;
    // mouth position (world): muzzle tip in head space ~ (14, -2, 0) * DS
    headP.updateMatrixWorld(true); MOUTH.set(14.2 * DS, -4.4 * DS, 2.2 * DS); headP.localToWorld(MOUTH);   // in her mouth, just under the nose (head space)

    // --- pile ---
    const landed = NT ? Math.min(NT, Math.floor(lv * NT + 1e-6)) : 0;
    const landedEnd = ts >= 0 ? NT : landed;
    for (let i = 0; i < CAP; i++) { const g = pile[i]; const on = i < landedEnd; g.visible = on; if (!on) continue; const sl = slots[i];
      const tA = tOfLv(arrLv(i)); const age = t - tA; const pop = age >= 0 && age < 0.25 ? Math.sin(PI * age / 0.25) * 1.6 : 0;
      g.position.set(sl.x, sl.y + 3.2 + pop, sl.z); g.scale.setScalar(1); }
    // carried / flying toy: bin -> her mouth (toss), held in mouth, mouth -> pile (drop)
    fly.visible = false;
    if (TRIPS > 0 && t >= c0 && ts < 0) {
      const u = lv * TRIPS; const k = Math.min(TRIPS - 1, Math.floor(u)); const f = u - k;
      const binTop = tmp.set(BIN.x - 1, BIN.y + 19, BIN.z + 4);
      const mouth = MOUTH.clone();
      const slot = slots[Math.min(CAP - 1, Math.max(0, Math.round(tripLv(k) * NT) - 1))]; const pileTop = new THREE.Vector3(slot.x, slot.y + 4.2, slot.z + 1);
      setFlyType(CARRY_ORDER[k % CARRY_ORDER.length]);
      if (f < 0.34) { const q = ease(f / 0.34); fly.visible = true; fly.position.lerpVectors(binTop, mouth, q); fly.position.y += Math.sin(PI * q) * 7; fly.rotation.z = -q * 1.2; }
      else if (f < 0.74) { fly.visible = true; fly.position.copy(mouth); fly.rotation.z = 0; }
      else if (f < 0.9) { const q = ease((f - 0.74) / 0.16); fly.visible = true; fly.position.lerpVectors(mouth, pileTop, q); fly.position.y += Math.sin(PI * q) * 3; fly.rotation.z = q * 0.8; }
    } else if (fin >= 0 && delta > 0) { setFlyType(CARRY_ORDER[(TRIPS - 1) % CARRY_ORDER.length]); fly.visible = true; const mouth = MOUTH.clone(); fly.position.copy(mouth); fly.rotation.z = 0; }
    // sparkles around her head at the guess
    { const a = sg.attributes.position; const k0 = fin > 0 ? clamp01(fin / 0.9) : 0; const on = k0 > 0 && k0 < 1;
      const hc = new THREE.Vector3(4 * DS, 8 * DS, 0); headP.localToWorld(hc);
      spD.forEach((p, i) => { const tt = k0 * (0.5 + p.ph * 0.5); const r = 9 + p.sp * tt;
        a.setXYZ(i, on ? hc.x + Math.cos(p.a) * r : -9999, on ? hc.y + Math.sin(p.a) * r * 0.8 + tt * 4 : -9999, on ? hc.z + 8 : -9999); });
      a.needsUpdate = true; sm.opacity = 0.9 * Math.min(1, k0 * 6) * (1 - k0 ** 3); }

    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.35 ? Math.exp(-6 * (ts - 0.35)) * Math.sin((ts - 0.35) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); } };
}
