// Nov 29 (Kytheros Day 20) Q2: "Every golf ball is covered in dimples. How many are on a Titleist Pro V1?"
// "Dimpling the Pro V1": a night tee box, cut away like a diorama under the starry sky. A big white Titleist Pro V1
// (black "Titleist" script + "Pro V1" print) sits on a wooden tee and turns slowly left to right. Dimples press into the
// ball one per count at its front-left limb (each one flashes gold and spits a few white chips), so the dimpled surface
// rolls round into view as the count climbs; spin follows the count, so it eases to a stop as the count lands. On the
// guess the last dimple pops, a gleam runs over the ball and it settles on the tee. Count UP from 0; the dimples ARE the number.
// One dimple per unit up to NSLOT slots (a fixed layout that is not tied to the real answer); past that the ball dimples over
// the whole count and the counter runs on to the real guess. The real answer is never used.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, mesh, hash3, lin } from './voxel.js';
import { pine } from './models.js';

export const UNIT = 'DIMPLES';
export const UNIT1 = 'DIMPLE';

const D = 3.45, OUT0 = 3.15, C0 = 0.3, C1 = 2.55;
const R = 38, NSLOT = 440, PUNCH = -0.75;            // ball radius (voxels), dimple slots, world longitude where dimples press in
const GROUND = -56;                                   // turf top (ball centre at y = 0)
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const wrapPi = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

// The Titleist script wordmark (public-domain text-logo outline, Wikimedia Commons "Titleist logo.svg"; the (R) mark dropped),
// drawn once into a small canvas and laid on the ball as a decal, so the script reads crisp at phone size.
const TIT_PATHS = ['m 198.5,390.5 c 1.8,3.4 3.5,7.2 2.1,11.3 -9.4,17.3 -30.4,18 -48.8,19.1 l -23.7,-0.2 -88.9,-3.4 c -19.6,-1.2 -38.2,1.4 -53.4,10.6 -4.2,3.4 -8.7,7.2 -8.7,12.7 1.6,4.1 6.4,4.4 10.4,4.6 9.9,0.4 18.2,-3 26.7,-5.8 2.7,-0.5 5.7,-0.4 8,1.1 2.5,1.6 2.8,4.4 3,7.1 0.4,2.7 -0.7,4.6 -2.3,6.4 -11.7,8.8 -27,9.7 -42.2,9 -11.3,-0.4 -20.1,-6.7 -23.9,-16.8 -3.2,-14.8 7.6,-25.1 17.1,-32.7 38.4,-22.8 90.7,-12 135.9,-11.1 21,0.4 42.9,1.1 62.9,-2.5 7.6,-1.4 13.6,-6.2 19.1,-11 2.6,-1.4 5.1,0.4 6.7,1.6 z', 'm 75.8,438.1 -0.2,3.7 -20.6,30 -35.9,50.9 c -15.6,20.1 -31.5,47.7 -59.7,49.7 -17.1,2.5 -33.8,-4.4 -42.8,-16.8 -2.8,-5.1 -7.6,-11 -5.8,-17.9 2.3,-2.8 6.4,-4.2 10.3,-4.4 8.1,0.9 8.3,11.3 14.1,14.7 7.1,6.7 19.8,8.7 29.2,4.4 9.7,-4.2 16.3,-11.1 22.6,-18.7 l 58.1,-81.5 c 6.2,-6.5 8.7,-18.4 19.8,-19.1 4.1,0.7 9.2,0.7 10.9,5 z', 'm 552.7,475.2 c -0.9,-1.9 -3.2,-2.3 -5.1,-2.7 l -33,-0.2 -0.7,-0.7 c 1.4,-2.8 2.8,-5.8 3.5,-8.8 -0.5,-5.8 -5.1,-9.7 -10.3,-11.5 -2.3,-0.4 -4.8,0.4 -6.2,1.9 -3.2,6.2 -5.7,12.5 -9.4,18.7 -7.2,0.9 -17.1,-2.5 -21.4,4.1 -1.8,3.2 -2.3,7.6 -0.9,11 2.1,5 8.5,2.7 12.7,3.7 -0.7,1.9 -1.6,4.2 -3,6.4 -6.9,10.8 -13.4,24.9 -27.6,27.9 1.4,-17.3 -5.8,-32.2 -13.1,-46.5 -2.5,-4.6 -2.1,-10.6 -6.4,-14.1 -2.5,-1.4 -6.2,-1.4 -9,-0.7 -2.3,0.9 -3.4,2.7 -4.2,4.8 -5.1,20.3 -15.7,38.7 -29.2,53.6 -4.2,4.8 -11.3,9.2 -18.4,6.7 -3.5,-1.6 -4.4,-6 -4.1,-9.9 3.2,-12.7 8.5,-24.7 13.3,-36.9 0.9,-2.5 1.9,-5.3 0.9,-8 -1.9,-3 -5.7,-3.7 -9.4,-3.5 -4.2,0 -7.8,1.9 -9.9,5.3 -5.5,14.3 -10.6,29.5 -16.6,43.3 -4.1,5.7 -11,9 -17.5,11.3 -5.8,1.2 -12.4,0.4 -16.3,-3.5 5.7,-4.2 10.4,-8.7 15.2,-14.3 8,-9.5 11.7,-23.2 6.7,-35.2 -2.8,-5.8 -9,-10.3 -15.7,-10.4 -14.3,-0.2 -24.4,9.9 -30.6,20.5 -4.9,10.1 -6.7,23 -4.6,34.6 -3.9,3 -7.2,6 -11.8,7.8 -8.7,3.7 -20.3,2.1 -27.9,-2.5 -3.7,-2.5 -6.9,-5.5 -8,-9.9 17,-13.3 30.4,-27.2 41.9,-45.8 7.8,-14.7 17.1,-34.6 6,-50.5 -2.5,-3.2 -6,-5.3 -9.9,-6.4 -10.6,-2.1 -20.1,2.1 -27.2,8.5 -22.6,21.9 -37.8,52 -33.9,86.8 -11.8,8.8 -24.2,17.5 -39.2,22.4 -7.4,1.4 -16.1,0.7 -21,-5.7 -2.3,-3.9 -1.1,-8.8 0.7,-12.7 l 20.1,-33.6 c 7.6,-0.9 16.4,0.5 23.7,-1.4 4.4,-2.1 7.4,-7.4 7.1,-12.7 -0.4,-1.4 -1.2,-2.7 -2.7,-3.2 -5.7,-0.4 -12.2,0.2 -18,-0.4 1.1,-3.2 4.1,-5.8 3.7,-9.5 -1.2,-3.7 -5.3,-5 -8.8,-5.1 -11.3,-2.5 -11.1,10.1 -16.4,15 -5.5,0.5 -11.7,-0.4 -16.6,1.4 -4.2,2.8 -6.4,6.7 -6.2,12 0.4,6 7.8,3 11.8,4.2 l -0.2,0.7 c -14.3,19.1 -21,44.5 -48.1,50.4 -3.9,0.9 -8.3,0.4 -10.6,-3.2 -1.1,-2.5 -1.2,-6 -0.5,-8.7 3.9,-12 14.1,-21.4 18.4,-33.2 v -1.6 c -0.5,-3.2 -3.9,-4.8 -6.5,-5.5 -3.9,-1.1 -8.1,-0.5 -10.8,2.7 -5.5,7.4 -10.4,15.9 -15.9,23.2 -9.4,13.6 -22.8,21.4 -37.3,27.4 -3.4,1.9 -8,1.2 -10.4,4.8 -0.5,1.2 -1.1,3 -0.4,4.4 3.4,3.7 7.2,9.9 13.8,8.8 11.8,-2.8 20.7,-10.2 30.9,-15.7 1.6,4.2 4.6,9.5 8.7,12 14.1,6.4 33.4,3.7 45.4,-5.1 3,-1.8 5.3,-4.6 8.3,-6 1.4,2.8 4.1,5.5 6.7,8 12.5,11.5 33.9,7.6 48.1,1.6 10.6,-4.1 19.8,-11.3 29.2,-16.6 1.2,1.8 2.7,3.5 3.9,5.5 9.9,13.4 28.5,19.3 46,14.5 8.8,-2.1 16.1,-7.1 24.2,-11.1 4.8,4.4 10.8,7.8 17.1,9.9 15.2,5.5 32.3,0.5 43.3,-9.2 3.5,3.4 7.2,6.5 11.8,8.7 13.6,6 26.3,-2.7 36.4,-10.2 5.1,4.8 9.4,10.1 16.3,12.2 7.4,2.5 17.5,2.1 23,-3.9 11.5,0.7 21.4,-2.8 29.9,-8.7 4.8,6.4 11,10.8 18.4,12.9 12.5,3.5 26.2,0.7 35.7,-7.4 4.2,-3.2 6.7,-8.1 5.1,-13.6 -0.4,-2.1 -2.3,-3.9 -4.1,-5 -1.9,-0.5 -4.2,-0.7 -5.8,0.2 -5.1,4.2 -11.1,8.1 -18.2,8.5 -4.8,0.7 -9.7,-0.5 -12.2,-4.4 -1.8,-3 -1.4,-7.2 -0.4,-10.4 3.9,-9.4 9.2,-17.7 14.5,-26.3 14.8,-0.2 28.6,-0.4 43.3,-1.1 2.8,-0.7 5.3,-3.2 6.2,-5.8 0.7,-3.1 1.3,-6.7 -0.3,-9.3 z M 250.8,445 c 4.1,-4.9 8.7,-9.7 15.4,-11.1 1.6,-0.2 2.5,1.2 3,2.3 1.4,9.9 -4.4,17.5 -8.5,24.9 -8.1,12 -17.8,24.7 -29.7,35.2 -0.2,-20 8.9,-36.7 19.8,-51.3 z m 51.3,68.9 c -3.9,-9.4 1.2,-18.9 6.5,-26 1.9,-1.8 7.1,-5.8 8,-0.9 1.4,11.7 -6.2,21.2 -14.5,26.9 z m 128.6,12.7 c -0.7,1.4 -2.1,2.7 -3.5,3.2 -5.5,1.6 -9.5,-3.2 -12.4,-6.4 l 0.2,-1.2 10.4,-20.3 c 4.3,6.7 8,15.9 5.3,24.7 z'];
const TIT_DOTS = [[116, 464.3, 11], [383.5, 452, 11]], TIT_BOX = [-89.6, 388.4, 643.3, 184.5];   // the two i-dots; outline bounds
const CW = 512, CH = 256, HLON = 0.82, HLAT = HLON * CH / CW;                                       // print canvas and the lon/lat patch it covers
function printCanvas() {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff';
  const sw = 0.85 * CW, s = sw / TIT_BOX[2]; g.save(); g.translate((CW - sw) / 2 - TIT_BOX[0] * s, 14 - TIT_BOX[1] * s); g.scale(s, s);
  g.lineJoin = 'round'; g.lineWidth = 3.5; for (const d of TIT_PATHS) { const p = new Path2D(d); g.fill(p); g.stroke(p); }                 // a hair bolder for the phone
  for (const [x, y, r] of TIT_DOTS) { g.beginPath(); g.arc(x, y, r + 1.5, 0, TAU); g.fill(); } g.restore();
  // "Pro V1" sidestamp under the script: bold upright sans, ~45% of the script's width
  g.font = '800 66px "Helvetica Neue", Helvetica, Arial, Roboto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('Pro V1', CW / 2, 14 + TIT_BOX[3] * s + 70);
  return c; }
// coarse per-voxel ink mask (lon*R, lat*R cells, dilated by one) so the letters sit on smooth skin, not over a dimple pit
function inkMask(c) {
  const MW = Math.ceil(2 * HLON * R) + 2, MH = Math.ceil(2 * HLAT * R) + 2, m = new Uint8Array(MW * MH), px = c.getContext('2d').getImageData(0, 0, CW, CH).data;
  const sx = (MW - 2) / CW, sy = (MH - 2) / CH;
  for (let y = 0; y < CH; y += 2) for (let x = 0; x < CW; x += 2) if (px[(y * CW + x) * 4 + 3] > 40) m[(1 + Math.floor(y * sy)) * MW + 1 + Math.floor(x * sx)] = 1;
  const d = m.slice(); for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (m[y * MW + x]) for (let k = -1; k <= 1; k++) { d[(y + k) * MW + x - 1] = 1; d[(y + k) * MW + x] = 1; d[(y + k) * MW + x + 1] = 1; }
  return { MW, MH, d }; }

// ---------- the ball: a voxel shell with NSLOT spherical-cup dimples carved out, plus "plugs" that fill them ----------
// The plugs are the surface faces of the carved voxels as they were on the smooth ball (AO from the smooth ball), sorted in
// press order, so drawing only plugs[rank >= n] shows exactly n dimples with one cheap setDrawRange per frame.
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const AOK = [0.5, 0.68, 0.85, 1];
function slotDirs() {
  const dirs = new Float32Array(NSLOT * 3), ga = Math.PI * (3 - Math.sqrt(5));
  for (let k = 0; k < NSLOT; k++) { const y = 1 - 2 * (k + 0.5) / NSLOT, r = Math.sqrt(1 - y * y), a = k * ga; dirs[3 * k] = Math.cos(a) * r; dirs[3 * k + 1] = y; dirs[3 * k + 2] = Math.sin(a) * r; }
  return dirs; }
function buildBall(lonPrint, dirs, order, mask) {
  const S = 2 * R + 5, O = R + 2, SY = S, SX = S * S, idx = (x, y, z) => ((x + O) * S + (y + O)) * S + (z + O);
  const st = new Int16Array(S * S * S);                // 0 empty, 1 solid, 2 + slot = carved by that dimple
  const R2 = R * R, DEPTH = 2.0, RI = R - DEPTH - 2, RI2 = RI * RI;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const q = x * x + y * y; if (q > R2) continue;     // solid ball, one run per column
    const zo = Math.floor(Math.sqrt(R2 - q) + 1e-9), i0 = idx(x, y, 0); st.fill(1, i0 - zo, i0 + zo + 1); }
  // the print stays crisp: voxels under the ink are not carved
  const inked = (x, y, z, d) => { const lon = wrapPi(Math.atan2(x, z) - lonPrint); if (Math.abs(lon) >= HLON) return false; const lat = Math.asin(y / d); if (Math.abs(lat) >= HLAT) return false;
    return mask.d[(1 + Math.floor((HLAT - lat) * R)) * mask.MW + 1 + Math.floor((lon + HLON) * R)] === 1; };
  // dimple slots: a Fibonacci sphere (even spacing); round cups nearly touching, like a real ball's packed dimples
  const alpha = 0.42 * Math.sqrt(4 * Math.PI / NSLOT), cosA = Math.cos(alpha), reach = Math.ceil(alpha * R) + 2;
  for (let k = 0; k < NSLOT; k++) {
    const dx = dirs[3 * k], dy = dirs[3 * k + 1], dz = dirs[3 * k + 2], cx = Math.round(dx * R), cy = Math.round(dy * R), cz = Math.round(dz * R);
    for (let x = cx - reach; x <= cx + reach; x++) for (let y = cy - reach; y <= cy + reach; y++) for (let z = cz - reach; z <= cz + reach; z++) {
      const d2 = x * x + y * y + z * z; if (d2 > R2 || d2 < RI2) continue; const i = idx(x, y, z); if (st[i] !== 1) continue;
      const d = Math.sqrt(d2), c = (x * dx + y * dy + z * dz) / d; if (c < cosA) continue;
      const th = Math.acos(Math.min(1, c)) / alpha, depth = DEPTH * Math.sqrt(Math.max(0, 1 - th * th));
      if (d > R + 0.15 - depth && !inked(x, y, z, d)) st[i] = 2 + k;
    }
  }
  const WHITE = lin('#f3f5f8'), CUP = lin('#a7b1c7');
  const occF = (i) => st[i] !== 0, occC = (i) => st[i] === 1;
  const FO = FACES.map((f) => ({ f, dn: f.n[0] * SX + f.n[1] * SY + f.n[2], du: f.u[0] * SX + f.u[1] * SY + f.u[2], dv: f.v[0] * SX + f.v[1] * SY + f.v[2] }));
  const CORN = [[-1, -1], [1, -1], [1, 1], [-1, 1]], aos = [0, 0, 0, 0];
  const emit = (B, x, y, z, i, F, base, occ) => {
    const { f, dn, du, dv } = F, ni = i + dn, j = 1 + (hash3(x, y, z) - 0.5) * 0.05, start = B.p.length / 3;
    for (let q = 0; q < 4; q++) { const su = CORN[q][0], sv = CORN[q][1];
      B.p.push(x + 0.5 * (f.n[0] + f.u[0] * su + f.v[0] * sv), y + 0.5 * (f.n[1] + f.u[1] * su + f.v[1] * sv), z + 0.5 * (f.n[2] + f.u[2] * su + f.v[2] * sv)); B.n.push(f.n[0], f.n[1], f.n[2]);
      const s1 = occ(ni + du * su), s2 = occ(ni + dv * sv), c = occ(ni + du * su + dv * sv), ao = s1 && s2 ? 0 : 3 - (s1 + s2 + c);
      aos[q] = ao; const k = AOK[ao] * j; B.c.push(base[0] * k, base[1] * k, base[2] * k); }
    if (aos[0] + aos[2] > aos[1] + aos[3]) B.i.push(start, start + 1, start + 2, start, start + 2, start + 3);
    else B.i.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
  };
  const ball = { p: [], n: [], c: [], i: [] }, plugs = Array.from({ length: NSLOT }, () => ({ p: [], n: [], c: [], i: [] }));
  const cell = (x, y, z) => {
    const i = idx(x, y, z), s = st[i]; if (!s) return;
    for (const F of FO) { const ns = st[i + F.dn];
      if (ns === 1 || (s >= 2 && ns !== 0)) continue;
      if (s === 1) emit(ball, x, y, z, i, F, ns >= 2 ? CUP : WHITE, occC);        // smooth skin or dimple wall/floor
      else if (ns === 0) emit(plugs[s - 2], x, y, z, i, F, WHITE, occF); }         // the smooth skin over a dimple
  };
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const q = x * x + y * y; if (q > R2) continue;   // only the shell has visible faces
    const zo = Math.floor(Math.sqrt(R2 - q) + 1e-9), zi = q >= RI2 ? 0 : Math.ceil(Math.sqrt(RI2 - q) - 1e-9);
    for (let z = zi; z <= zo; z++) cell(x, y, z); for (let z = -zo; z <= -Math.max(zi, 1); z++) cell(x, y, z); }
  // plugs concatenated in press order (typed arrays), with the index offset of each rank
  let nv = 0, ni = 0; for (const pl of plugs) { nv += pl.p.length; ni += pl.i.length; }
  const P = { p: new Float32Array(nv), n: new Float32Array(nv), c: new Float32Array(nv), i: new Uint32Array(ni) }, starts = new Int32Array(NSLOT + 1);
  let ov = 0, oi = 0;
  for (let r = 0; r < NSLOT; r++) { const pl = plugs[order[r]], base = ov / 3; starts[r] = oi;
    P.p.set(pl.p, ov); P.n.set(pl.n, ov); P.c.set(pl.c, ov); for (let q = 0; q < pl.i.length; q++) P.i[oi + q] = pl.i[q] + base; ov += pl.p.length; oi += pl.i.length; }
  starts[NSLOT] = oi;
  return { ball, P, starts };
}
const geoOf = (B) => { const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  g.computeBoundingSphere(); return g; };

// ---------- a dense-grid voxel mesher (same look as voxel.js mesh(): culled faces, baked AO, brightness jitter) ----------
// Typed arrays and index offsets instead of a Map, ~5x faster to build the big flat turf/fairway in createScene.
const AOV = [0.42, 0.62, 0.82, 1];
function grid(x0, y0, z0, x1, y1, z1) {
  const ny = y1 - y0 + 3, nz = z1 - z0 + 3, nx = x1 - x0 + 3, c = new Uint8Array(nx * ny * nz), pal = [null], pm = new Map();
  const G = { c, pal, nx, ny, nz, x0, y0, z0,
    set(x, y, z, hex) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) return G;
      let k = pm.get(hex); if (k === undefined) { k = pal.length; pal.push(lin(hex)); pm.set(hex, k); } c[((x - x0 + 1) * ny + (y - y0 + 1)) * nz + (z - z0 + 1)] = k; return G; },
    box(ax, ay, az, bx, by, bz, hex) { for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) for (let z = Math.min(az, bz); z <= Math.max(az, bz); z++) G.set(x, y, z, typeof hex === 'function' ? hex(x, y, z) : hex); return G; } };
  return G; }
function fromVox(v) { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const o of v.m.values()) { a = [Math.min(a[0], o.x), Math.min(a[1], o.y), Math.min(a[2], o.z)]; b = [Math.max(b[0], o.x), Math.max(b[1], o.y), Math.max(b[2], o.z)]; }
  const G = grid(a[0], a[1], a[2], b[0], b[1], b[2]); for (const o of v.m.values()) G.set(o.x, o.y, o.z, o.hex); return G; }
function meshGrid(G, { scale = 1, skipDown = false, jitter = 0.05 } = {}) {
  const { c, pal, nx, ny, nz, x0, y0, z0 } = G, SX = ny * nz, SY = nz;
  const FO = FACES.map((f) => ({ f, dn: f.n[0] * SX + f.n[1] * SY + f.n[2], du: f.u[0] * SX + f.u[1] * SY + f.u[2], dv: f.v[0] * SX + f.v[1] * SY + f.v[2] })).filter((F) => !(skipDown && F.f.n[1] === -1));
  let nf = 0;
  for (let xi = 1; xi < nx - 1; xi++) for (let yi = 1; yi < ny - 1; yi++) { const row = (xi * ny + yi) * nz; for (let zi = 1; zi < nz - 1; zi++) { const i = row + zi; if (!c[i]) continue; for (const F of FO) if (!c[i + F.dn]) nf++; } }
  const p = new Float32Array(nf * 12), n = new Float32Array(nf * 12), col = new Float32Array(nf * 12), idx = nf * 4 > 65535 ? new Uint32Array(nf * 6) : new Uint16Array(nf * 6);
  let q = 0;
  for (let xi = 1; xi < nx - 1; xi++) for (let yi = 1; yi < ny - 1; yi++) { const row = (xi * ny + yi) * nz; for (let zi = 1; zi < nz - 1; zi++) { const i = row + zi, ci = c[i]; if (!ci) continue;
    const x = xi - 1 + x0, y = yi - 1 + y0, z = zi - 1 + z0, base = pal[ci], j = 1 + (hash3(x, y, z) - 0.5) * 2 * jitter;
    for (const F of FO) { const ni = i + F.dn; if (c[ni]) continue; const { f, du, dv } = F; let a0 = 0, a1 = 0, a2 = 0, a3 = 0;
      for (let k = 0; k < 4; k++) { const su = k === 0 || k === 3 ? -1 : 1, sv = k < 2 ? -1 : 1, o = (q * 4 + k) * 3;
        p[o] = (x + 0.5 * (f.n[0] + f.u[0] * su + f.v[0] * sv)) * scale; p[o + 1] = (y + 0.5 * (f.n[1] + f.u[1] * su + f.v[1] * sv)) * scale; p[o + 2] = (z + 0.5 * (f.n[2] + f.u[2] * su + f.v[2] * sv)) * scale;
        n[o] = f.n[0]; n[o + 1] = f.n[1]; n[o + 2] = f.n[2];
        const s1 = c[ni + du * su] ? 1 : 0, s2 = c[ni + dv * sv] ? 1 : 0, cc = c[ni + du * su + dv * sv] ? 1 : 0, ao = s1 && s2 ? 0 : 3 - (s1 + s2 + cc), kk = AOV[ao] * j;
        col[o] = base[0] * kk; col[o + 1] = base[1] * kk; col[o + 2] = base[2] * kk; if (k === 0) a0 = ao; else if (k === 1) a1 = ao; else if (k === 2) a2 = ao; else a3 = ao; }
      const s = q * 4, o = q * 6;
      if (a0 + a2 > a1 + a3) { idx[o] = s; idx[o + 1] = s + 1; idx[o + 2] = s + 2; idx[o + 3] = s; idx[o + 4] = s + 2; idx[o + 5] = s + 3; }
      else { idx[o] = s + 1; idx[o + 1] = s + 2; idx[o + 2] = s + 3; idx[o + 3] = s + 1; idx[o + 4] = s + 3; idx[o + 5] = s; }
      q++; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g; }

// ---------- tee box (voxel units; ball centre at the origin) ----------
function teeV() { const v = grid(-10, GROUND - 2, -10, 10, -36, 10); const W = ['#e4c48e', '#d9b67c', '#ebd0a0'];
  for (let y = GROUND - 2; y <= -36; y++) {
    const r = y >= -38 ? 9.2 - (y === -36 ? 0.8 : 0) : y >= -45 ? 3.2 + 6 * ((y + 45) / 7) ** 1.6 : 2.6;
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const q = Math.hypot(x, z); if (q > r) continue;
      if (y >= -37 && q < r - 1.6 && x * x + z * z + (y + 0) ** 2 < (R + 0.6) ** 2) continue;              // the cup
      v.set(x, y, z, W[Math.floor(hash3(x, y >> 1, z) * 3)]); } }
  return v; }
function turfV(lite) { const v = grid(-84, GROUND - 11, -78, 84, GROUND + 7, 35); const X0 = -84, X1 = 84, Z0 = -78, Z1 = 34, DEEP = 11;
  const G = ['#2f7a3c', '#2b7238', '#33823f'], G2 = ['#3a8c46', '#36864a', '#3f9349'];
  const soil = (x, y, z) => { const d = GROUND - y, h = hash3(x, y, z);
    if (d <= 2) return h > 0.5 ? '#3b2a1e' : '#35251a';                                                  // dark loam under the turf
    if (h > 0.93) return h > 0.97 ? '#8b8f98' : '#767a84';                                               // pebbles
    if (d >= DEEP - 2) return h > 0.5 ? '#6e5a44' : '#66533e';
    return h > 0.5 ? '#5b4130' : '#54392a'; };
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const band = Math.floor((x + 200) / 14) & 1, C = band ? G2 : G;                                        // mowing stripes
    v.set(x, GROUND, z, C[Math.floor(hash3(x, z, 3) * 3)]);
    if (z === Z1) { for (let y = GROUND - DEEP; y < GROUND; y++) v.set(x, y, z, soil(x, y, z)); if (hash3(x, 7, 7) > 0.8) v.set(x, GROUND - 1, z + 1, G[Math.floor(hash3(x, 1, 7) * 3)]); }   // cut-away front with grass lip
    if (x === X0 || x === X1) for (let y = GROUND - DEEP; y < GROUND; y++) v.set(x, y, z, soil(x, y, z));
    const h = hash3(x, z, 11); if (h > (lite ? 0.93 : 0.86) && Math.abs(x) + Math.abs(z) > 14) { v.set(x, GROUND + 1, z, G2[Math.floor(h * 30) % 3]); if (h > 0.975) v.set(x, GROUND + 2, z, '#4aa055'); }   // tufts
  }
  // tee markers: two round navy-and-white markers either side of the tee box, a broken tee or two
  for (const mx of [-50, 50]) for (let x = -3; x <= 3; x++) for (let y = 0; y <= 5; y++) for (let z = -3; z <= 3; z++) {
    if (x * x + (y - 2.5) ** 2 * 1.3 + z * z > 10.5) continue; v.set(mx + x, GROUND + 1 + y, -38 + z, y >= 3 ? '#f1f3f7' : '#25407a'); }
  v.box(-30, GROUND + 1, 10, -24, GROUND + 1, 11, '#d9b67c'); v.box(-23, GROUND + 1, 9, -22, GROUND + 2, 12, '#e4c48e');
  v.box(30, GROUND + 1, 4, 34, GROUND + 1, 5, '#e4c48e');
  return v; }
function backV() { const v = grid(-110, GROUND - 1, -175, 110, GROUND + 25, -79), win = new Vox();                                                                     // far fairway + green with the pin + a clubhouse
  for (let x = -110; x <= 110; x++) for (let z = -170; z <= -79; z++) v.set(x, GROUND - 1, z, ((Math.floor((z + 300) / 9)) & 1) ? '#21503a' : '#1c4732');
  for (let x = 38; x <= 72; x++) for (let z = -136; z <= -108; z++) { const e = ((x - 55) / 17) ** 2 + ((z + 122) / 13) ** 2; if (e <= 1) v.set(x, GROUND, z, e > 0.8 ? '#2d6b3c' : '#3c8a49'); }
  v.box(55, GROUND + 1, -122, 55, GROUND + 25, -122, '#e9edf2');
  // clubhouse (left, behind the trees' gap): pale walls, dark roof, warm windows
  const cx = -47, cz = -168;
  v.box(cx - 14, GROUND, cz - 5, cx + 14, GROUND + 11, cz + 5, (x, y) => (y % 4 === 0 ? '#9aa3b8' : '#a9b1c4'));
  for (let i = 0; i <= 6; i++) v.box(cx - 16 + i, GROUND + 12 + i, cz - 7, cx + 16 - i, GROUND + 12 + i, cz + 7, '#2a3049');
  for (const wx of [-10, -4, 2, 8]) win.box(cx + wx, GROUND + 4, cz + 6, cx + wx + 3, GROUND + 8, cz + 6, '#ffcf6a', true);
  return { v, win }; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disp = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const ballMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const darkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, color: 0x6a7aa0 });
  disp.push(solid, ballMat, glowMat, darkMat);
  const vobj = (vox, { cast = true, mat = solid, scale = 1 } = {}) => { const g = mesh(vox, { jitter: 0.05, scale }); const grp = new THREE.Group();
    if (g.solid) { disp.push(g.solid); const m = new THREE.Mesh(g.solid, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); }
    if (g.glow) { disp.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; })();
  disp.push(gTex);

  // ---- camera: ortho side view, a touch above ----
  // Width 124 on tall stages; on wide/short stages (small phones, laptops) keep at least MINH of height so the ball's top
  // and the counter above it are never cropped (the frame widens instead, like n24-alcatraz / n25-edison).
  const MINH = 140, aspect = W / H, hh = Math.max(124 / aspect, MINH) / 2, VW = 2 * hh * aspect, pxPerUnit = W / VW;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize(), tgt = new THREE.Vector3();
  const look = (x, y, z, zoom) => { tgt.set(x, y, z); cam.position.copy(tgt).addScaledVector(dir, 800); cam.lookAt(tgt); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const camY = -73.5 + hh;                                                // turf's cut-away front edge sits at the bottom of the frame
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 2, scale: 1.0, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---- lights: raking warm key from the upper left (makes the dimples read), cool sky fill, cyan rim from behind right ----
  scene.add(new THREE.HemisphereLight(0x8fa6ff, 0x1c3a2a, 0.42), new THREE.AmbientLight(0xf4f2ff, 1.35));   // ambient stands in for a PMREM room env (saves ~90 ms on a phone)
  const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(-190, 120, 45); key.castShadow = true;
  const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); Object.assign(key.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 600 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.35; key.shadow.radius = 3; scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0x6f86d8, 0.4); fill.position.set(150, 20, 140); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x8fe6ff, 1.5); rim.position.set(140, 60, -160); scene.add(rim);
  const gleam = new THREE.PointLight(0xffffff, 0, 200, 1.4); scene.add(gleam);

  // ---- world ----
  const world = new THREE.Group(); scene.add(world);
  const gobj = (G, { cast = true, mat = solid, scale = 1, skipDown = false } = {}) => { const g = meshGrid(G, { scale, skipDown }); disp.push(g); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  world.add(gobj(turfV(lite), { skipDown: true })); world.add(gobj(teeV()));
  const bk = backV(); world.add(gobj(bk.v, { cast: false, skipDown: true }), vobj(bk.win, { cast: false }));
  const pines = [[-64, -150, 30, 3], [-34, -200, 34, 5], [-14, -192, 28, 7], [8, -200, 36, 4], [28, -192, 28, 6], [64, -196, 32, 8], [80, -172, 28, 11], [-80, -170, 32, 2]];
  for (const [x, z, h, s] of pines) { const p = gobj(fromVox(pine(Math.round(h / 3), s)), { cast: false, scale: 3, mat: darkMat }); p.position.set(x, GROUND - 1, z); world.add(p); }
  // soft contact shadow under the ball (the raking key throws the real one far off to the right)
  const csM = new THREE.MeshBasicMaterial({ map: gTex, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), csM); cs.rotation.x = -Math.PI / 2; cs.position.set(4, GROUND + 0.55, 0); world.add(cs); disp.push(cs.geometry, csM);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(46, 18), new THREE.MeshBasicMaterial({ map: gTex, color: 0xffb347, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  winGlow.position.set(-46, GROUND + 6, -160); world.add(winGlow); disp.push(winGlow.geometry, winGlow.material);
  // flag on the far green (cloth waves)
  const flagG = new THREE.Group(); flagG.position.set(55.5, GROUND + 21, -122); world.add(flagG);
  const flagV = new Vox(); for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) flagV.set(x, y, 0, (x + y) % 2 ? '#ffcf3a' : '#ffc21a');
  const flag = gobj(fromVox(flagV), { cast: false }); flagG.add(flag);

  // ---- the ball ----
  const nEnd = Math.min(to, NSLOT);                                           // dimples shown at the end
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, C0, to <= 3 ? Math.min(C1, 1.7) : C1));
  const c1 = to <= 3 ? Math.min(C1, 1.7) : C1;
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return C0 + (c1 - C0) * (1 - Math.cbrt(1 - k)); };
  const dimAt = (t) => (to > 0 ? nEnd * (cntAt(t) / to) : 0);                  // real-valued dimples pressed at time t
  const drift = (t) => 0.22 * smooth(seg(t, 0, D));
  // press order: by longitude, so the dimple pressing in is always at the front-left limb; spin follows
  const dirs = slotDirs();
  const keyOf = new Float32Array(NSLOT); let order = Array.from({ length: NSLOT }, (_, k) => k);
  for (let k = 0; k < NSLOT; k++) { const L = Math.atan2(dirs[3 * k], dirs[3 * k + 2]); let a = (PUNCH - L) % TAU; if (a < 0) a += TAU; keyOf[k] = a; }
  order.sort((a, b) => keyOf[a] - keyOf[b]);
  const SPARSE = nEnd <= 24;
  if (nEnd > 0 && SPARSE) {                                                     // tiny guesses: press the slots nearest the front-left equator, in plain view
    const score = (k) => keyOf[k] + 2.4 * Math.abs(Math.asin(dirs[3 * k + 1]) - 0.1);
    const pick = order.slice().sort((a, b) => score(a) - score(b)).slice(0, nEnd).sort((a, b) => keyOf[a] - keyOf[b]), inPick = new Set(pick);
    order = [...pick, ...order.filter((k) => !inPick.has(k))];
  }
  const FL = SPARSE ? 0.8 : 0.4, FK = SPARSE ? 4 : 9, CPER = SPARSE ? 6 : 2;    // flash life / decay, chips per dimple
  const keys = order.map((k) => keyOf[k]);
  const psiOf = (c) => { if (c <= 0) return 0; const r = Math.min(Math.floor(c), NSLOT) ; const f = c - Math.floor(c);
    const a = r === 0 ? 0 : keys[r - 1], b = r < NSLOT ? keys[r] : TAU; return r >= NSLOT ? TAU : lerp(a, b, f); };
  const psiAt = (t) => psiOf(dimAt(t)) + drift(t);
  const lonPrint = 0.25 - psiAt(D);                                                    // print faces the camera when the spin stops
  const pc = printCanvas(), B = buildBall(lonPrint, dirs, order, inkMask(pc));
  const ballG = new THREE.Group(); world.add(ballG);
  const ballGeo = geoOf(B.ball); disp.push(ballGeo);
  const ballMesh = new THREE.Mesh(ballGeo, ballMat); ballMesh.castShadow = true; ballMesh.receiveShadow = true; ballG.add(ballMesh);
  const starts = B.starts, plugGeo = geoOf(B.P); disp.push(plugGeo);
  const plugMesh = new THREE.Mesh(plugGeo, ballMat); plugMesh.receiveShadow = true; plugMesh.castShadow = false; ballG.add(plugMesh);
  // the print: a thin spherical decal just above the voxel skin (lon/lat mapped, so it wraps the ball like a pad print)
  const inkTex = new THREE.CanvasTexture(pc); inkTex.colorSpace = THREE.SRGBColorSpace; inkTex.anisotropy = 4;
  const inkMat = new THREE.MeshBasicMaterial({ map: inkTex, color: 0x15171d, transparent: true })   // same program as the contact shadow: no extra shader;
  const inkGeo = new THREE.SphereGeometry(R + 0.9, 36, 18, lonPrint - HLON + Math.PI / 2, 2 * HLON, Math.PI / 2 - HLAT, 2 * HLAT);
  ballG.add(new THREE.Mesh(inkGeo, inkMat)); disp.push(inkTex, inkMat, inkGeo);
  const shownAt = (n) => { plugGeo.setDrawRange(starts[n], starts[NSLOT] - starts[n]); plugMesh.visible = n < NSLOT; };
  // press times per rank
  const tPress = new Float32Array(nEnd); for (let r = 0; r < nEnd; r++) tPress[r] = tAt(from + (to - from) * ((r + 1) / nEnd));
  // gold flash per new dimple (overlay, additive), white chips
  const NG = Math.min(nEnd, 220);
  const flashG = new THREE.BufferGeometry(); flashG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NG * 3 + 3), 3)); flashG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NG * 3 + 3), 3));
  const flashM = new THREE.PointsMaterial({ size: 7 * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flashG, flashM); flash.frustumCulled = false; ov.add(flash); disp.push(flashG, flashM);
  const NC = lite ? 70 : 150, chipGeo = new THREE.BoxGeometry(1, 1, 1), chipMat = new THREE.MeshStandardMaterial({ color: 0xf3f5f8, roughness: 0.5 });
  const chips = new THREE.InstancedMesh(chipGeo, chipMat, NC); chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage); chips.frustumCulled = false; scene.add(chips); disp.push(chipGeo, chipMat);
  // landing sparkle + soft glow behind the press point
  const NS = 26, spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3));
  const spC = new THREE.Color(0xffd65a), spCol = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) spC.toArray(spCol, 3 * i); spG.setAttribute('color', new THREE.Float32BufferAttribute(spCol, 3));   // vertex colours: shares the flash points' shader
  const spM = new THREE.PointsMaterial({ size: 4.2 * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const spark = new THREE.Points(spG, spM); spark.frustumCulled = false; ov.add(spark); disp.push(spG, spM);
  const haloM = new THREE.MeshBasicMaterial({ map: gTex, color: 0xffc21a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), haloM); ov.add(halo); disp.push(halo.geometry, haloM);

  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), M4 = new THREE.Matrix4();
  const worldDir = (k, psi, out) => { const x = dirs[3 * k], y = dirs[3 * k + 1], z = dirs[3 * k + 2], c = Math.cos(psi), s = Math.sin(psi); return out.set(x * c + z * s, y, -x * s + z * c); };
  const hideM = new THREE.Matrix4().makeScale(0, 0, 0);

  function update(t) {
    const cf = cntAt(t), count = t >= c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const dn = dimAt(t), shown = t >= c1 ? nEnd : Math.min(nEnd, Math.floor(dn + 1e-6)), ts = t - c1;
    const psi = psiAt(t);
    // ball: spin about Y; a tiny hop + settle on the tee when the count lands
    const hop = ts > 0 ? Math.max(0, Math.sin(Math.min(1, ts / 0.32) * Math.PI)) * 1.4 * Math.exp(-2 * ts) : 0;
    ballG.rotation.set(0, psi, 0); ballG.position.y = hop;
    shownAt(shown);
    // flashes on the newest dimples (front-facing only)
    const fp = flashG.attributes.position.array, fc = flashG.attributes.color.array; let nf = 0;
    for (let r = shown - 1; r >= 0 && nf < NG; r--) { const age = t - tPress[r]; if (age > FL) break; if (age < 0) continue;
      worldDir(order[r], psi, V); if (V.z < 0.12) continue; const a = Math.exp(-FK * age) * (SPARSE ? 1.5 : 1) * (r === nEnd - 1 && ts > 0 ? 1.6 : 1);
      fp[3 * nf] = V.x * (R + 1); fp[3 * nf + 1] = V.y * (R + 1) + hop; fp[3 * nf + 2] = V.z * (R + 1) + 4; fc[3 * nf] = 1 * a; fc[3 * nf + 1] = 0.78 * a; fc[3 * nf + 2] = 0.25 * a; nf++; }
    for (let i = nf; i < NG; i++) { fp[3 * i + 1] = -9999; }
    flashG.attributes.position.needsUpdate = true; flashG.attributes.color.needsUpdate = true;
    // chips: 2 per recent dimple, flung out of the cup, then fall (world space, from where the dimple was when pressed)
    let nc = 0;
    for (let r = shown - 1; r >= 0 && nc < NC; r--) { const age = t - tPress[r]; if (age > 0.6) break; if (age < 0) continue;
      const k = order[r]; worldDir(k, psiAt(tPress[r]), V); if (V.z < -0.2) continue;
      for (let s = 0; s < CPER && nc < NC; s++) { const h1 = hash3(k, s, 1), h2 = hash3(k, s, 2), h3 = hash3(k, s, 3);
        const vx = V.x * 16 + (h1 - 0.5) * 18 - 6, vy = V.y * 16 + 10 + h2 * 10, vz = V.z * 16 + (h3 - 0.5) * 10;
        const px = V.x * (R + 0.5) + vx * age, py = V.y * (R + 0.5) + vy * age - 45 * age * age, pz = V.z * (R + 0.5) + vz * age;
        if (py < GROUND + 0.5) continue;
        const sc = 0.9 * (1 - age / 0.6) + 0.2; E.set(age * 9 + h1 * 6, age * 7 + h2 * 6, 0); Q.setFromEuler(E); S3.set(sc, sc, sc); V.set(px, py, pz); M4.compose(V, Q, S3); chips.setMatrixAt(nc++, M4); } }
    for (let i = nc; i < NC; i++) chips.setMatrixAt(i, hideM);
    chips.instanceMatrix.needsUpdate = true;
    // warm halo at the press point while pressing; brightens on the last dimple
    const pressing = shown > 0 && t < c1 + 0.3 ? (t < c1 ? 0.35 * smooth(seg(t, C0, C0 + 0.2)) * (1 - 0.6 * seg(t, c1 - 0.5, c1)) : 0.55 * Math.exp(-6 * ts)) : 0;
    halo.position.set(Math.sin(PUNCH + drift(t)) * (R - 2), 4 + hop, Math.cos(PUNCH + drift(t)) * (R - 2) + 6); haloM.opacity = pressing;
    // landing sparkle around the last dimple
    const sp = spG.attributes.position.array;
    if (ts > 0 && ts < 0.7 && nEnd > 0) { worldDir(order[nEnd - 1], psi, V); const bx = V.x * (R + 1), by = V.y * (R + 1) + hop, bz = V.z * (R + 1) + 5;
      for (let i = 0; i < NS; i++) { const a = hash3(i, 1, 4) * TAU, rr = (6 + 14 * hash3(i, 2, 4)) * Math.sqrt(ts / 0.7); sp[3 * i] = bx + Math.cos(a) * rr; sp[3 * i + 1] = by + Math.sin(a) * rr * 0.9 + 3 * ts; sp[3 * i + 2] = bz; }
      spM.opacity = 1 - ts / 0.7; } else { for (let i = 0; i < NS; i++) sp[3 * i + 1] = -9999; spM.opacity = 0; }
    spG.attributes.position.needsUpdate = true;
    // gleam: a white point light sweeps over the ball's face after the land
    const gk = seg(t, c1 + 0.05, c1 + 0.6); gleam.intensity = ts > 0 ? 800 * Math.sin(gk * Math.PI) : 0; gleam.position.set(lerp(-60, 60, smooth(gk)), 30, 70);
    // flag waves
    flag.rotation.y = 0.25 * Math.sin(t * 5.2); flag.scale.x = 1 - 0.12 * (0.5 + 0.5 * Math.sin(t * 7.1));
    // camera: very slow push-in, then a breath out on the land
    look(0 + 3 * smooth(seg(t, 0, D)), camY, 0, 1.0 + 0.03 * smooth(seg(t, 0, c1)) - 0.015 * smooth(seg(t, c1, D)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return {
    D, update,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints) o.geometry?.dispose?.(); }); disp.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
