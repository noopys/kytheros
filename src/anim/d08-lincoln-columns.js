// Dec 8 (Kytheros Day 29) Q5 answer animation: "Lincoln Memorial columns" (How many Doric columns ring the outside of the Lincoln Memorial?).
// Night at the Lincoln Memorial: a tall stovepipe-hatted, bearded voxel Lincoln jogs along the colonnade (steps, Doric columns, frieze with triglyphs, attic)
// while the temple scrolls past. Every column he passes lights up gold, one per count tick, and the giant seated Lincoln statue slides away behind him.
// The colonnade is an endless periodic row (nothing ever shows a fixed total), so it never hints at the real number; the counter just runs to the real guess.
// For guesses above CAP the columns pass at a capped pace (bounded cost, no strobing) while the counter still runs to the guess. At the end he stops between
// the last lit column and the next dark one, spins to face us, swings his stovepipe hat in the air and the lit colonnade flares.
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
export const UNIT = 'COLUMNS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.6, c1: 2.6, outStart: 3.24 };
const MAXN = 1e15, VW = 72, CAP = 24;      // CAP: most columns that visibly pass (keeps scroll speed readable and cost bounded)

// ---------------- geometry (1 voxel = 1 unit; cell (x,y,z) spans [x,x+1]) ----------------
const SP = 10, NJ = 10, J0 = -3;           // column spacing; slots drawn: j = -3 .. 6
const COL_H = 34, ENT0 = COL_H + 4;        // column shaft height; entablature starts here
const MARB = { dim: ['#8f9bd0', '#8793c9', '#99a5d8'], lit: ['#ffe6a8', '#ffdc92', '#ffeebf'] };
const FLUTE = { dim: '#5f6ba6', lit: '#d9a040' };
const E_COL = { dim: ['#a2addb', '#97a2d3'], lit: ['#ffeabc', '#ffe0a4'] };
const TRI = { dim: '#5360a0', lit: '#c8892f' };
const WALL = { dim: ['#444e86', '#3d477e'], lit: ['#a87a46', '#9c6e3c'] };
const STEPC = { dim: [['#98a3d6', '#8c98cf'], ['#8e9acd', '#8490c5'], ['#8490c3', '#7a86b9']], lit: [['#ffe8b0', '#ffdb92'], ['#f8d89c', '#f1cb84'], ['#eecb88', '#e6bd74']] };

function slotVox(kind) {            // kind: 'dim' | 'lit' | 'bay' (open bay for the start zone: warm, no column)
  const v = new Vox(); const lit = kind !== 'dim'; const K = lit ? 'lit' : 'dim'; const bay = kind === 'bay';
  const X0 = -5, X1 = 4;
  // stylobate: three broad steps, the top one is the platform Lincoln jogs on
  const steps = [[-2, -1, 10, 0], [-4, -3, 14, 1], [-6, -5, 18, 2]];
  for (const [ya, yb, zf, ci] of steps) for (let x = X0; x <= X1; x++) for (let z = -9; z <= zf; z++) for (let y = ya; y <= yb; y++) {
    const top = y === yb; const edge = z === zf; const pc = STEPC[K][ci];
    v.set(x, y, z, edge && !top ? pc[1] : pc[(x + z + (top ? 0 : 1)) & 1], lit && top && (x === X0 || x === X1) && ((z & 3) === 0)); }
  // cella wall behind the colonnade (dark blue at night; warm where lit)
  for (let x = X0; x <= X1; x++) for (let y = 0; y < ENT0; y++) for (let z = -11; z <= -10; z++) {
    const brick = (y % 6 === 0) || ((x + (Math.floor(y / 6) % 2) * 3 + 20) % 6 === 0); v.set(x, y, z, brick ? (lit ? '#8e6335' : '#434c7e') : WALL[K][(x + y) & 1]); }
  // entablature: architrave, frieze (triglyph + plain metope), cornice, attic
  for (let x = X0; x <= X1; x++) {
    for (let y = ENT0; y < ENT0 + 5; y++) for (let z = -6; z <= 5; z++) v.set(x, y, z, E_COL[K][(x + y + z) & 1]);          // architrave
    for (let y = ENT0 + 5; y < ENT0 + 11; y++) for (let z = -6; z <= 4; z++) {
      const tri = (x === X0 || x === X1 || x === -1 || x === 0); v.set(x, y, z, tri && z >= 3 ? TRI[K] : E_COL[K][(x + y) & 1]); }   // frieze
    for (let y = ENT0 + 11; y < ENT0 + 14; y++) for (let z = -7; z <= 8 - (y - ENT0 - 11); z++) v.set(x, y, z, E_COL[K][(x + z) & 1]);    // cornice (projecting)
    for (let y = ENT0 + 14; y < ENT0 + 19; y++) for (let z = -7; z <= 3; z++) v.set(x, y, z, E_COL[K][(x + y) & 1]);                 // attic
    for (let z = -8; z <= 5; z++) { v.set(x, ENT0 + 19, z, E_COL[K][(x + z) & 1]); v.set(x, ENT0 + 20, z, E_COL[K][(x + z + 1) & 1]); }       // attic cap
    if (x % 2 === 0) v.set(x, ENT0 + 16, 4, lit ? '#e8b24a' : '#8f9ac9', lit);                                                         // inscription dashes on the attic
  }
  // the Doric column: slight taper (entasis), 16 flutes, echinus + abacus
  if (!bay) for (let y = 0; y < COL_H + 4; y++) {
    const shaft = y < COL_H; const r = shaft ? lerp(3.25, 2.75, y / COL_H) : y < COL_H + 2 ? 3.7 : 4.5;
    const a = Math.ceil(r + 1);
    for (let x = -a; x <= a; x++) for (let z = -a; z <= a; z++) {
      const px = x + 0.5, pz = z + 0.5; const d = Math.hypot(px, pz); const sq = !shaft && y >= COL_H + 2;
      if (sq ? (Math.abs(px) > 4.5 || Math.abs(pz) > 4.5) : d > r) continue;
      const ang = Math.atan2(pz, px); const fl = Math.round((ang + Math.PI) / (Math.PI / 4)) % 2 === 0;
      let c = MARB[K][hash3(x, y, z) > 0.8 ? 1 : hash3(x + 5, y, z) > 0.9 ? 2 : 0];
      if (shaft && d > r - 0.9 && fl && z > 0) c = FLUTE[K];
      const gl = lit && shaft && d > r - 0.9 && !fl && z > 1 && ((y + 2) % 5 === 0);
      v.set(x, y, z, gl ? '#ffd966' : c, gl); } }
  return v;
}
// the giant seated statue (white marble), local origin at the centre of the seat front, faces +z
function statueVox() {
  const v = new Vox(); const M = ['#c9c1aa', '#bfb7a0', '#d2cab4'], MD = '#8a7f66', SK = '#e6dcc2', CH = '#a39a82';
  const m = (x, y, z) => M[hash3(x, y, z) > 0.8 ? 1 : hash3(x + 3, y, z) > 0.88 ? 2 : 0];
  const bx = (x0, y0, z0, x1, y1, z1, col) => v.box(x0, y0, z0, x1, y1, z1, col || m);
  bx(-11, -6, -9, 11, -1, 8, '#e4dcc4'); bx(-10, 0, -8, 10, 3, 7, '#ece5d0');                      // plinth steps
  bx(-8, 4, -7, 8, 13, 5);                                                                       // seat
  bx(-8, 14, -7, 8, 36, -5, CH); bx(-9, 14, -7, -8, 18, 4, CH); bx(8, 14, -7, 9, 18, 4, CH);                // chair back + arm blocks
  bx(-9, 19, -7, -8, 19, 4, '#e8dfc6'); bx(8, 19, -7, 9, 19, 4, '#e8dfc6');
  bx(-5, 14, -5, 5, 31, 0, '#d6cfba');                                                           // torso (seated, in a frock coat)
  bx(-5, 14, 0, 5, 20, 5); bx(-5, 5, 5, -1, 8, 11); bx(1, 5, 5, 5, 8, 11);                       // thighs / knees forward, then shins
  bx(-5, 0, 9, -1, 5, 11); bx(1, 0, 9, 5, 5, 11); bx(-5, -1, 11, -1, 1, 15); bx(1, -1, 11, 5, 1, 15);   // shins + shoes
  bx(-8, 20, -1, -6, 22, 5); bx(6, 20, -1, 8, 22, 5); bx(-8, 22, 4, -6, 23, 6, SK); bx(6, 22, 4, 8, 23, 6, SK);   // arms + hands on the chair arms
  bx(-3, 26, 0, 3, 27, 1, '#6e6552'); bx(-1, 14, 3, 1, 25, 5, '#e9e2cc');                                                            // bow tie
  bx(-3, 32, -2, 3, 40, 3, SK); bx(-3, 30, 1, 3, 33, 4, '#7d745c');                              // head + chin beard
  bx(-4, 38, -3, 4, 41, 1, '#8f866e'); bx(-4, 35, -3, -4, 39, 0, '#8f866e'); bx(4, 35, -3, 4, 39, 0, '#8f866e');   // hair
  v.set(0, 36, 4, SK); v.set(0, 35, 4, SK); v.set(-2, 38, 3, '#4a4234'); v.set(2, 38, 3, '#4a4234'); v.set(-3, 38, 3, MD); v.set(3, 38, 3, MD); // nose + brows
  return v;
}
function lincolnVox(pose) {       // faces +z; 5 wide x 4 deep x 28 tall; stovepipe hat, chin-strap beard, long black frock coat, bow tie
  const v = new Vox(); const COAT = '#262634', COATL = '#34344a', PANT = '#1c1c28', BOOT = '#0c0c12', SK = '#eab794', SKD = '#c98f6a', BEARD = '#2a1a12', HAIR = '#2a1a12', WHITE = '#f4f4f6', HAT = '#15151f', BAND = '#6a3a4a';
  const cheer = pose === 'cheer';
  // legs
  v.box(0, 0, 0, 1, 0, 3, BOOT); v.box(3, 0, 0, 4, 0, 3, BOOT); v.box(0, 1, 0, 1, 7, 1, PANT); v.box(3, 1, 0, 4, 7, 1, PANT);
  if (pose === 'w1') { for (let y = 0; y <= 7; y++) for (let z = 0; z <= 3; z++) v.set(0, y, z, null), v.set(1, y, z, null); v.box(0, 2, 0, 1, 7, 1, PANT); v.box(0, 2, 2, 1, 2, 3, BOOT); v.box(0, 1, 2, 1, 1, 3, BOOT); v.box(0, 0, 0, 1, 0, 0, null); }       // left leg kicked forward
  if (pose === 'w2') { for (let y = 0; y <= 7; y++) for (let z = 0; z <= 3; z++) v.set(3, y, z, null), v.set(4, y, z, null); v.box(3, 2, 0, 4, 7, 1, PANT); v.box(3, 2, 2, 4, 2, 3, BOOT); v.box(3, 1, 2, 4, 1, 3, BOOT); }
  // frock coat (knee-length, flared) + torso
  v.box(0, 6, 0, 4, 9, 2, COAT); v.box(0, 8, 0, 4, 14, 2, COAT); v.box(0, 8, 2, 4, 14, 2, COATL); v.box(-0, 8, 3, 4, 13, 3, COAT);
  v.box(1, 8, 3, 3, 12, 3, WHITE); v.box(2, 8, 3, 2, 12, 3, '#3a3a52'); v.box(1, 13, 3, 3, 13, 3, '#fff'); v.box(1, 12, 3, 3, 12, 3, '#111'); v.set(2, 12, 3, '#111');   // shirt front + bow tie
  v.box(1, 14, 3, 3, 14, 3, WHITE);
  // arms
  if (!cheer) { v.box(-1, 9, 0, -1, 13, 2, COAT); v.box(5, 9, 0, 5, 13, 2, COAT); v.box(-1, 8, 1, -1, 8, 2, SK); v.box(5, 8, 1, 5, 8, 2, SK);
    if (pose === 'w1') { v.box(5, 9, 2, 5, 13, 3, COAT); v.box(-1, 9, 0, -1, 13, 1, COAT); } if (pose === 'w2') { v.box(-1, 9, 2, -1, 13, 3, COAT); v.box(5, 9, 0, 5, 13, 1, COAT); } }
  else { v.box(-1, 13, 0, -1, 19, 2, COAT); v.box(-1, 20, 1, -1, 20, 2, SK); v.box(5, 13, 0, 5, 18, 2, COAT); v.box(5, 19, 1, 5, 19, 2, SK); }          // both arms up
  // head
  v.box(1, 15, 0, 3, 19, 3, SK); v.box(1, 15, 3, 3, 18, 3, SK); v.set(2, 17, 4, SKD); v.set(2, 16, 4, SKD);                                              // face + big nose
  v.box(0, 15, 1, 0, 18, 2, SK); v.box(4, 15, 1, 4, 18, 2, SK);                                                                                     // ears
  v.set(1, 18, 3, '#101018'); v.set(3, 18, 3, '#101018'); v.box(1, 19, 3, 3, 19, 3, SK); v.set(1, 19, 3, '#3a2418'); v.set(3, 19, 3, '#3a2418'); v.set(2, 15, 3, '#b86a5a');                               // eyes + brows + mouth
  v.box(0, 14, 0, 4, 15, 3, BEARD); v.box(1, 14, 3, 3, 14, 4, BEARD); v.set(0, 16, 3, BEARD); v.set(4, 16, 3, BEARD); v.set(0, 17, 3, BEARD); v.set(4, 17, 3, BEARD); v.box(1, 16, 3, 1, 16, 3, BEARD); v.box(3, 16, 3, 3, 16, 3, BEARD);  // chin-strap beard
  v.set(2, 15, 3, '#b86a5a');
  if (!cheer) { v.box(0, 20, 0, 4, 20, 3, HAIR);
    v.box(-1, 21, -1, 5, 21, 4, HAT); v.box(0, 22, 0, 4, 28, 3, HAT); v.box(0, 22, 0, 4, 23, 3, BAND); v.box(0, 22, 3, 4, 28, 3, '#262636'); v.box(0, 22, 0, 0, 28, 3, '#1c1c28'); }
  else { v.box(0, 20, 0, 4, 20, 2, HAIR); v.set(1, 21, 1, HAIR); v.set(3, 21, 1, HAIR); v.set(2, 21, 0, HAIR); v.set(0, 20, 3, null);     // messy hair; hat is waved in the hand
    v.box(4, 20, 1, 6, 20, 2, HAT); v.box(5, 21, 1, 5, 25, 2, HAT); }
  if (cheer) { /* hat held high on the right hand */ v.box(4, 21, 0, 8, 21, 3, HAT); v.box(5, 22, 0, 7, 26, 3, HAT); v.box(5, 22, 0, 7, 23, 3, BAND); v.box(5, 20, 1, 5, 20, 2, SK); v.box(4, 13, 1, 5, 18, 2, COAT); v.box(5, 19, 1, 5, 20, 2, SK); }
  return v;
}
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };
function lawnVox() {
  const v = new Vox();
  for (let x = -56; x < 56; x++) for (let z = 19; z < 44; z++) for (let y = -12; y <= -7; y++) { const top = y === -7; const g = hash3(x >> 1, z >> 1, 3); v.set(x, y, z, top ? (g > 0.78 ? '#3f8a50' : g > 0.45 ? '#357a47' : '#2c6b3e') : y > -10 ? '#4a3d2e' : '#352b21'); }
  return v;
}

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0, c1 } = TL; const any = to > from;
  const lvAt = (t) => any ? 1 - (1 - seg(t, c0, c1)) ** 2.0 : 0;
  const vmax = Math.min(to, CAP);            // columns that visibly pass

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0); renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.25; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02, envMapIntensity: 0.6 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, m = mat, cast = true, recv = true, gm = glowMat) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, gm)); parent.add(grp); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (w, h, color, x, y, z, op = 1, parent = scene) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); o.position.set(x, y, z); parent.add(o); disposables.push(o.geometry, o.material); return o; };
  mkHalo(60, 60, '#9fb4ff', 22, 74, -60, 0.45); mkHalo(150, 70, '#5f78cc', 0, 20, -50, 0.3);

  const world = new THREE.Group(); scene.add(world);
  const P = -9;                                           // screen x of Lincoln / the lit boundary (world space)
  add(world, geoOf(lawnVox(), { jitter: 0.05 }), mat, false, true);
  // clipping planes: lit set keeps x <= P, dim set keeps x >= P (world space)
  const clipLit = new THREE.Plane(new THREE.Vector3(-1, 0, 0), P), clipDim = new THREE.Plane(new THREE.Vector3(1, 0, 0), -P);
  const cm = (clip, basic) => { const m = basic ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, clippingPlanes: [clip] }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02, envMapIntensity: 0.6, clippingPlanes: [clip] }); disposables.push(m); return m; };
  const mDim = cm(clipDim), mDimG = cm(clipDim, true), mLit = cm(clipLit), mLitG = cm(clipLit, true);
  const gDim = geoOf(slotVox('dim'), { jitter: 0.02 }), gLit = geoOf(slotVox('lit'), { jitter: 0.02 }), gBay = geoOf(slotVox('bay'), { jitter: 0.02 });
  const slots = [];
  for (let j = 0; j < NJ; j++) { const g = new THREE.Group(); world.add(g);
    const dim = add(g, gDim, mDim, true, true, mDimG), lit = add(g, gLit, mLit, true, true, mLitG), bay = add(g, gBay, mat, true, true); slots.push({ g, dim, lit, bay }); }
  // the giant seated statue in the first open bays
  const statue = add(world, geoOf(statueVox(), { jitter: 0.02 }), mat, true, true); statue.scale.setScalar(0.95); statue.position.set(0, 0, -4);
  const statueGlow = mkHalo(46, 60, '#ffd9a0', 0, 18, -1, 0.5, world);
  // Lincoln
  const mk = (pose) => geoOf(lincolnVox(pose), { jitter: 0.02, center: [2, 0, 1.5] });
  const gSt = mk('stand'), g1 = mk('w1'), g2 = mk('w2'), gCh = mk('cheer');
  const linc = new THREE.Group(); linc.scale.setScalar(1.25); const mSt = add(linc, gSt), m1 = add(linc, g1), m2 = add(linc, g2), mCh = add(linc, gCh); mCh.visible = false; scene.add(linc);
  const wave = mkHalo(30, 90, '#ffe39a', P, 26, 3, 0.35);          // warm light wave sitting on the lit boundary
  const flare = mkHalo(90, 70, '#ffe0a0', P, 30, 6, 0);

  // light
  scene.add(new THREE.HemisphereLight('#cfd9ff', '#2e3a4a', 0.5));
  const key = new THREE.DirectionalLight('#ffe9cc', 1.5); key.position.set(-30, 60, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -52, right: 52, top: 80, bottom: -20, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8fb0ff', 1.3); rim.position.set(60, 40, -50); scene.add(rim);
  const fill = new THREE.DirectionalLight('#ffd7a8', 0.25); fill.position.set(50, 20, 60); scene.add(fill);
  const lamp = new THREE.PointLight('#ffcf7a', 160, 55, 2); lamp.castShadow = false; scene.add(lamp);

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 26 : 46; const burst = mkPoints(NB, 1.7, 1, true); const COLS = ['#ffd23a', '#fff0b0', '#ffb14a', '#ff7a8a', '#9fc4ff'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 12 + hash3(i, 2, 21) * 28, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 5]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NT = lite ? 14 : 28; const trail = mkPoints(NT, 1.1, 0.75);

  // soft night-sky vignette across the top of the stage so the gold counter always reads
  const bandScene = new THREE.Scene(); const bandCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const j = n - 1 - i; const k = j / (n - 1); const a = Math.pow(1 - k, 1.6) * 0.78; d[i * 4] = 10; d[i * 4 + 1] = 14; d[i * 4 + 2] = 48; d[i * 4 + 3] = Math.round(255 * a); }
    const bt = new THREE.DataTexture(d, 1, n); bt.needsUpdate = true; disposables.push(bt);
    const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); const bg = new THREE.PlaneGeometry(2, 0.5); disposables.push(bm, bg);
    const bp = new THREE.Mesh(bg, bm); bp.position.set(0, 0.75, -1); bandScene.add(bp); }
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.03, 0.24, 1).normalize(); const target = new THREE.Vector3(0, 24, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmpV = new THREE.Vector3();
  function update(t) {
    const lv = lvAt(t), ts = t - c1, kin = smooth(seg(t, 0, 0.3));
    const vis = vmax * lv; const s = SP * vis; const k = Math.floor(s / SP), r = s - SP * k;
    const cnt = any ? Math.round(from + (to - from) * lv) : from;
    const arrived = any && t >= c1;
    for (let j = 0; j < NJ; j++) { const sl = slots[j]; const jj = J0 + j; const i = jj + k;     // absolute column index of this slot
      sl.g.position.set(P + SP * (jj + 0.5) - r, 0, 0);
      const isBay = i < 0; sl.bay.visible = isBay; sl.dim.visible = !isBay; sl.lit.visible = !isBay; }
    statue.position.x = P - 1.6 * SP - s; statueGlow.position.x = statue.position.x; statueGlow.material.opacity = 0.28;
    // Lincoln: jogs in place on the platform, turns to face us and waves his hat at the end
    const moving = any && !arrived && lv > 0.003 && lv < 1; const ph = Math.floor(t * 10) % 2;
    const bob = moving ? Math.abs(Math.sin(t * Math.PI * 10)) * 0.9 : 0; const hop = arrived && ts > 0.05 && ts < 0.62 ? Math.sin(seg(t, c1 + 0.05, c1 + 0.62) * Math.PI) * 2.4 : 0;
    const turn = arrived ? smooth(seg(t, c1, c1 + 0.38)) : 0; const ry = lerp(0.95, 0.05, turn) + (arrived ? 0.07 * Math.sin(ts * 5) : 0);
    linc.position.set(P + 0.0, bob + hop, 7.5); linc.rotation.set(0.07 * (moving ? 1 : 0) * 0, ry, moving ? -0.07 : 0);
    mCh.visible = arrived && ts > 0.04; mSt.visible = !mCh.visible && !moving; m1.visible = moving && ph === 0; m2.visible = moving && ph === 1;
    const kin2 = kin; lamp.position.set(P + 6, 20, 24); lamp.intensity = 160 * kin2;
    wave.position.x = P; wave.material.opacity = (any ? 0.22 + 0.1 * Math.sin(t * 18) : 0.12) * (arrived ? 0.2 : 1);
    flare.material.opacity = arrived ? 0.4 * Math.exp(-2.2 * Math.max(0, ts)) + 0.07 : 0;
    // gold sparkles trailing Lincoln; confetti burst at the finish
    { const a = trail.geometry.attributes.position; const on = any && !arrived && lv > 0.01; for (let i = 0; i < NT; i++) { const phh = hash3(i, 1, 51), kk = (t * 2.1 + phh) % 1; tmpV.set(P - 4 - kk * 14 + (phh - 0.5) * 3, 6 + phh * 22 + kk * 3, 12);
      a.setXYZ(i, on ? tmpV.x : -999, on ? tmpV.y : -999, 11); } a.needsUpdate = true; trail.material.opacity = 0.7 * (1 - seg(t, c1 - 0.2, c1)); }
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.1, c1 + 0.95); bD.forEach((q, i) => { const tt = k0 * (0.4 + q.ph * 0.6); const rr = (4 + q.sp * tt) * (1 - 0.35 * tt); const vis2 = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis2 ? P + Math.cos(q.a) * rr * 1.05 : -999, vis2 ? 32 + Math.sin(q.a) * rr * 0.8 - tt * tt * 6 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.85 * (1 - k0); }
    world.position.y = -6 * (1 - kin); linc.position.y += -6 * (1 - kin);
    const op = smooth(seg(t, 0.25, 1.5)); target.set(0, lerp(26, 27, op), 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = lerp(0.94, 0.98, op) + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.render(bandScene, bandCam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
