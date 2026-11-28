// Nov 28 (Kytheros Day 19) Q1 answer animation: "Paying for the swoosh" (what Nike paid for its swoosh logo in 1971).
// A 1971 design student's drafting table at night under a warm desk lamp. On the tilted board, a sheet of tissue paper
// carries the faint pencil outline of the Nike swoosh; a felt-tip marker inks it in, left to right, as the price climbs.
// A white leather Nike sneaker with a red swoosh sits on the desk, and with every tick a green dollar bill swooshes in
// from the left along a check-mark arc and lands on the cash pile by the lamp. On the guess the swoosh is complete, a
// gleam runs along it and the pile settles. Count UP from 0 to the player's guess (any guess; big guesses pay in
// strapped bundles). The real answer is never used.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

export const UNIT = '';
export const FORMAT = (n) => '$' + Math.max(0, Math.round(Number(n) || 0)).toLocaleString('en-US');

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
const D = 3.4, OUT0 = 3.08, C0 = 0.3, C1 = 2.5;

// ---------------- swoosh outline (x 0..100, y 0..42; hook on the left, tail up to the right) ----------------
const cub = (p0, p1, p2, p3, n = 36) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; });
const SW = (() => { const A = [6, 36], B = [24, 0], T = [100, 42], N = [22, 15];
  return [...cub(A, [-4, 18], [2, 0], B), ...cub(B, [48, 0], [80, 26], T).slice(1), ...cub(T, [68, 26], [40, 12], N).slice(1), ...cub(N, [12, 18], [8, 26], A).slice(1)]; })();
function inSwoosh(x, y) { let c = false; for (let i = 0, j = SW.length - 1; i < SW.length; j = i++) { const [xi, yi] = SW[i], [xj, yj] = SW[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
/** Rasterise the swoosh into a cell grid `w` cells wide. Returns { cells: Set('x,y'), w, h, has(x,y) }. */
function swooshCells(w, ys = 1, rot = 0) { const k = 100 / w, h = Math.ceil(42 * ys / k) + 1, cells = new Set(), cx = 50 / k, cy = 21 * ys / k, c = Math.cos(rot), sn = Math.sin(rot);
  for (let x = -2; x <= w + 2; x++) for (let y = -3; y <= h + 3; y++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; const ux = cx + dx * c + dy * sn, uy = cy - dx * sn + dy * c;
    if (inSwoosh(ux * k, uy * k / ys)) cells.add(x + ',' + y); }
  return { cells, w, h, has: (x, y) => cells.has(x + ',' + y) }; }

// ---------------- tiny pixel font (digits + a few letters) ----------------
const GL = { 0: '111101101101111', 1: '010110010010111', 7: '111001010010010', 9: '111101111001110', J: '001001001101010', U: '101101101101111', N: '110101101101101', E: '111100110100111', ' ': '000000000000000' };
const pix = (s, px) => { let x0 = 0; for (const ch of s) { const g = GL[ch] || GL[' ']; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y * 3 + x] === '1') px(x0 + x, y); x0 += 4; } return x0 - 1; };

// ---------------- models ----------------
const PAPER = '#eee7d4', PAPERD = '#e5dcc6', PENCIL = '#a9a49a', INK = '#0e0e12';
const WOOD = '#8a5a34', WOODD = '#6a4024', WOODL = '#a8703f';
/** Drafting board (scale 1): wood frame x -36..36, y 0..50, board face at z = 0; tray lip at the bottom. */
function boardV() { const v = new Vox();
  for (let x = -36; x <= 36; x++) for (let y = 0; y <= 50; y++) { const e = Math.abs(x) >= 35 || y <= 1 || y >= 49; v.set(x, y, -1, e ? (hash3(x, y, 1) > 0.5 ? WOOD : WOODD) : '#c9b48e'); v.set(x, y, -2, WOODD); if (e) v.set(x, y, 0, (x + y) % 5 ? WOODL : WOOD); }
  for (let x = -36; x <= 36; x++) { v.set(x, 0, 1, WOODL); v.set(x, 0, 2, WOOD); v.set(x, 1, 2, WOODD); }      // pencil tray lip
  for (let x = 24; x <= 32; x++) v.set(x, 1, 1, x === 32 ? '#f0a0a0' : x === 24 ? '#2a2a2a' : '#f2c230');     // pencil in the tray
  for (const [x, y] of [[-31, 44], [31, 44], [-31, 6], [31, 6]]) { v.set(x, y, 1, '#c8ccd4'); v.set(x, y, 2, '#e8ecf2'); }  // pushpins
  return v; }
/** Tissue sheet + pencil outline (fine scale). Paper layer z = 0; outline drawn on it. */
function paperV(sw, ox, oy, PW, PH) { const v = new Vox();
  for (let x = 0; x < PW; x++) for (let y = 0; y < PH; y++) v.set(x, y, 0, hash3(x >> 1, y >> 1, 7) > 0.82 ? PAPERD : PAPER);
  // pencil outline of the swoosh (with a second, sketchy offset pass) + a couple of faint construction arcs
  for (const c of sw.cells) { const [x, y] = c.split(',').map(Number); const edge = !sw.has(x + 1, y) || !sw.has(x - 1, y) || !sw.has(x, y + 1) || !sw.has(x, y - 1);
    if (edge) { v.set(ox + x, oy + y, 0, PENCIL); if (hash3(x, y, 3) > 0.55) v.set(ox + x + 1, oy + y + 1, 0, '#bdb8ad'); } }
  for (let k = 0; k <= 60; k++) { const a = Math.PI * (1.05 + k / 60 * 0.5), r = 46; const x = Math.round(ox + 26 + Math.cos(a) * r * 1.4), y = Math.round(oy + 44 + Math.sin(a) * r * 0.9); if (hash3(k, 1, 9) > 0.35 && x > 1 && y > 1 && x < PW - 1 && y < PH - 1 && !v.get(x, y, 0)?.hex.startsWith('#a9')) v.set(x, y, 0, '#d6d0c2'); }
  // corner note: "JUNE 1971" in pencil, bottom right
  pix('1971', (x, y) => v.box(Math.round(PW / 2) - 6 + x * 2, 16 - y * 2, 0, Math.round(PW / 2) - 5 + x * 2, 17 - y * 2, 0, '#8a857a'));
  for (const [cx, cy] of [[3, PH - 4], [PW - 4, PH - 4], [3, 3], [PW - 4, 3]]) v.box(cx - 3, cy - 2, 1, cx + 3, cy + 2, 1, '#e8d49a');   // masking tape
  return v; }
function inkV(sw, ox, oy) { const v = new Vox(); for (const c of sw.cells) { const [x, y] = c.split(',').map(Number); v.set(ox + x, oy + y, 1, hash3(x, y, 5) > 0.9 ? '#1c1c22' : INK); } return v; }
/** Felt-tip marker, tip at the origin, body up along +y (tilt applied by the caller). */
function markerV() { const v = new Vox();
  v.set(0, 0, 0, '#141418'); v.box(-1, 1, -1, 1, 2, 1, '#2a2a30'); v.box(-1, 3, -1, 1, 3, 1, '#c8ccd2');
  v.box(-2, 4, -2, 2, 20, 2, (x, y, z) => (y === 12 || y === 13) ? '#e23a2a' : (Math.abs(x) === 2 && Math.abs(z) === 2) ? null : (x === 2 || z === 2) ? '#d9dce2' : '#f2f3f6');
  v.box(-2, 21, -2, 2, 25, 2, (x, y, z) => (Math.abs(x) === 2 && Math.abs(z) === 2) ? null : '#18181c'); v.box(-1, 26, -1, 1, 26, 1, '#18181c');
  return v; }
/** White leather Nike trainer in profile, toe to the LEFT (so the lateral swoosh reads the familiar way), red swoosh, blue + red midsole stripes. */
function shoeV(swS) { const v = new Vox(); const L = 40, Wd = 13;
  const top = (x) => { // upper silhouette height by x (x = 0 toe ... 40 heel)
    if (x < 10) return 5 + Math.round(Math.sqrt(Math.max(0, 100 - (10 - x) ** 2)) * 0.5);  // rounded toe box
    if (x < 27) return Math.round(lerp(10, 15, (x - 10) / 17));                            // laces rise to the collar
    if (x < 30) return 17;                                                                  // tongue
    if (x < 36) return Math.round(lerp(14, 16, (x - 30) / 6));                              // collar dips
    return 17 - (x >= 39 ? 1 : 0); };                                                       // heel counter
  for (let x = 0; x <= L; x++) for (let z = 0; z < Wd; z++) { const zr = Math.abs(z - (Wd - 1) / 2) / ((Wd - 1) / 2); const tip = x < 4 ? (4 - x) * 0.22 : x > 37 ? (x - 37) * 0.25 : 0; if (zr > 1 - tip) continue;
    v.set(x, 0, z, (x % 3 === 0) ? '#2a2a30' : '#3a3a42'); v.set(x, 1, z, '#f4f2ec'); v.set(x, 2, z, '#2a52c8'); v.set(x, 3, z, '#d8322c'); v.set(x, 4, z, '#f4f2ec');   // outsole, midsole stripes
    const h = top(x);
    for (let y = 5; y <= h - (zr > 0.75 ? 1 : 0); y++) { if (x >= 29 && x <= 36 && zr < 0.6 && y > 12) continue;   // collar opening
      v.set(x, y, z, (x > 11 && x < 27 && zr < 0.35 && y >= h - 1) ? '#e4e2dc' : (hash3(x, y, z) > 0.8 ? '#ebe8e0' : '#f3f1ea')); } }
  for (let x = 12; x <= 26; x += 2) for (let z = 3; z <= Wd - 4; z++) v.set(x, top(x) + 1, z, x % 4 ? '#ffffff' : '#dcdad4');              // laces
  for (let x = 29; x <= 35; x++) for (let z = 4; z <= Wd - 5; z++) v.set(x, 11, z, '#b8b2a8');                                               // inside lining
  for (let x = 37; x <= 40; x++) for (let y = 8; y <= 16; y++) v.set(x, y, Wd - 1, y > 12 ? '#d8322c' : '#f3f1ea');                              // heel tab
  // red swoosh on the lateral (front) side: hook under the laces near the toe, tail sweeping up toward the heel
  for (const c of swS.cells) { const [x, y] = c.split(',').map(Number); const X = 9 + x, Y = 5 + y; if (X <= L - 1 && Y >= 5 && Y <= top(X) - 1) { v.set(X, Y, Wd - 1, '#d8322c'); v.set(X, Y, Wd, '#d8322c'); } }
  return v; }
/** One bill (fine scale): 15 x 1 x 7 cells, face up; green with a pale border and portrait oval. */
function billV() { const v = new Vox(); for (let x = 0; x < 15; x++) for (let z = 0; z < 7; z++) { const e = x === 0 || x === 14 || z === 0 || z === 6, oval = ((x - 7) / 2.6) ** 2 + ((z - 3) / 2.2) ** 2 <= 1;
  v.set(x, 0, z, e ? '#b8d6a6' : oval ? '#e4efd8' : (x === 2 || x === 12) && z === 3 ? '#3f6e3a' : '#6fa860'); } return v; }
function bundleV() { const v = new Vox(); for (let x = 0; x < 15; x++) for (let z = 0; z < 7; z++) for (let y = 0; y < 3; y++) { const band = x >= 6 && x <= 8;
  v.set(x, y, z, band ? (y === 1 && z === 6 ? '#c8a050' : '#f0e2b8') : y === 2 ? (((x - 7) / 3) ** 2 + ((z - 3) / 2.2) ** 2 <= 1 ? '#e4efd8' : '#6fa860') : (x + y) % 2 ? '#5e9450' : '#79b26a'); } return v; }
function deskV() { const v = new Vox();
  for (let x = -66; x <= 66; x++) for (let z = -26; z <= 16; z++) { v.set(x, 0, z, (hash3(x >> 3, 0, z) > 0.5) ? WOODL : '#b07a46'); v.set(x, -1, z, WOOD); }
  for (let x = -66; x <= 66; x++) for (let y = -2; y >= -30; y--) { const d = y === -2 || y === -14 || y === -15 || Math.abs(x) === 66 || x === -22 || x === 22; v.set(x, y, 16, d ? WOODD : (hash3(x >> 2, y, 4) > 0.5 ? WOOD : '#7e5030')); }
  for (const x of [-44, 0, 44]) { v.box(x - 3, -8, 17, x + 3, -8, 17, '#d8b04a'); v.set(x, -7, 17, '#a8802a'); }   // drawer pulls
  return v; }
function lampV() { const v = new Vox(); const M = '#2f6a5a', MD = '#1f4a3e';   // green 70s desk lamp: base, two-arm, cone shade (shade opening faces -x/down)
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) <= 5.3) { v.set(x, 0, z, MD); if (Math.hypot(x, z) <= 3.5) v.set(x, 1, z, M); }
  v.line([0, 2, 0], [-6, 24, 0], (i) => i % 7 === 0 ? '#c8ccd2' : M); v.line([1, 2, 0], [-5, 24, 0], M); v.line([-6, 24, 0], [-16, 34, 0], M); v.line([-5, 24, 0], [-15, 34, 0], MD);
  v.set(-6, 24, 1, '#c8ccd2'); v.set(-5, 24, -1, '#c8ccd2');
  return v; }
function shadeV() { const v = new Vox(); // cone along -y (opening down), radius 2..7 over 9 cells
  for (let y = 0; y <= 9; y++) { const r = lerp(2.2, 7.2, y / 9); for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z); if (d <= r && d > r - 1.3) v.set(x, -y, z, y === 9 ? '#e8d8a8' : y % 3 === 0 ? '#3a7a68' : '#2f6a5a'); } }
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) <= 2.2) v.set(x, -7, z, '#fff4c8', true);   // bulb
  return v; }
function mugV() { const v = new Vox();   // pencil cup: tin can with pencils and a brush
  for (let y = 0; y <= 7; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, z); if (d <= 3.3 && (d > 2.2 || y === 0)) v.set(x, y, z, y % 3 === 1 ? '#9aa0ac' : '#c3c8d2'); }
  const P = [[-1, -1, 15, '#f2c230', -1], [1, 0, 13, '#2a7ad0', 1], [0, 1, 16, '#d8322c', 0], [-1, 1, 12, '#3fae3a', -1]];
  for (const [x, z, h, c, lean] of P) { v.line([x, 1, z], [x + lean * 2, h, z], c); v.set(x + lean * 2, h + 1, z, '#f0c8a0'); v.set(x + lean * 2, h + 2, z, '#2a2a2a'); }
  return v; }

const gradTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 20, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const c1 = to - from <= 3 ? 1.7 : C1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, C0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return C0 + (c1 - C0) * (1 - Math.cbrt(1 - k)); };
  const frac = (t) => (to > from ? clamp01((cntAt(t) - from) / (to - from)) : 1);
  // what lands on the pile: single bills up to $60, strapped bundles above (the pile grows with the size of the guess; build is capped)
  const BUNDLES = to > 60;
  const NPILE = to === 0 ? 0 : BUNDLES ? Math.min(lite ? 28 : 40, Math.round(6 + 5 * Math.log10(to / 60))) : to;
  const NFLY = to === 0 ? 0 : Math.min(NPILE, lite ? 12 : 18);
  const land = Array.from({ length: NFLY }, (_, i) => tAt(from + (to - from) * (i + 1) / NFLY));
  const FD = 0.5;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0); renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.22; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, glossMat, glowMat);
  const geoOf = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const objOf = (g, shadow = true, mat = solidMat) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const gTex = gradTex(); disposables.push(gTex);
  const glow = (color, size, opacity, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };

  // camera: orthographic side view, a touch above
  const VW = 80, aspect = CW / CH, hh = VW / aspect / 2;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000); const dir = new THREE.Vector3(0, 0.42, 1).normalize(), target = new THREE.Vector3();
  const look = (x, y, z, zoom) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const DESK = -30;   // desk top (world y)

  // desk
  const desk = objOf(geoOf(deskV(), { jitter: 0.04 }), false); desk.position.set(0, DESK, 0); scene.add(desk);
  // drafting board on an easel stand, leaning back
  const FS = 0.6;   // fine voxel scale (paper, swoosh, shoe, bills)
  const board = new THREE.Group(); board.position.set(-8, DESK + 6, -12); board.rotation.x = -0.3; board.scale.setScalar(0.85); scene.add(board);
  board.add(objOf(geoOf(boardV(), { jitter: 0.05 })));
  const PW = 112, PH = 78, sw = swooshCells(92), OX = 8, OY = 26;
  const paper = objOf(geoOf(paperV(sw, OX, OY, PW, PH), { scale: FS, jitter: 0.02 }), false); paper.position.set(-PW * FS / 2, 3.4, 0.5); board.add(paper);
  const inkG = geoOf(inkV(sw, OX, OY), { scale: FS, jitter: 0.03 });
  const inkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, envMapIntensity: 0.25 }); disposables.push(inkMat);
  const clipInk = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0); inkMat.clippingPlanes = [clipInk];
  const ink = new THREE.Mesh(inkG.solid, inkMat); ink.position.copy(paper.position); ink.receiveShadow = true; board.add(ink);
  const gleamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const GN = new THREE.Vector3(1, -0.7, 0).normalize(); const gA = new THREE.Plane(GN.clone(), 0), gB = new THREE.Plane(GN.clone().negate(), 0); gleamMat.clippingPlanes = [gA, gB]; disposables.push(gleamMat);
  const gleam = new THREE.Mesh(inkG.solid, gleamMat); gleam.position.copy(paper.position); gleam.position.z += 0.05; board.add(gleam);
  // stroke path: world x range of the swoosh + per-column midline (board local, for the marker tip)
  const colMid = []; for (let x = 0; x <= sw.w; x++) { let lo = 1e9, hi = -1e9; for (let y = 0; y <= sw.h; y++) if (sw.has(x, y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } colMid[x] = hi >= lo ? (x < 22 ? lo + (hi - lo) * 0.35 : (lo + hi) / 2) : null; }
  for (let x = sw.w; x >= 0; x--) if (colMid[x] == null) colMid[x] = colMid[x + 1] ?? colMid[x - 1] ?? 20;
  const BS = 0.85; const xL = (paper.position.x + (OX - 1) * FS) * BS + board.position.x, xR = (paper.position.x + (OX + sw.w + 1) * FS) * BS + board.position.x;
  const tipLocal = (wx) => { const lx = (wx - board.position.x) / BS; const cx = Math.max(0, Math.min(sw.w, Math.round((lx - paper.position.x) / FS - OX))); return new THREE.Vector3(lx, paper.position.y + (OY + colMid[cx] + 0.5) * FS, paper.position.z + 1.6 * FS); };
  // easel legs behind the board
  { const v = new Vox(); for (const x of [-30, 30]) { v.line([x, 0, 0], [x, 46, -14], WOODD); v.line([x + 1, 0, 0], [x + 1, 46, -14], WOOD); } v.box(-30, 20, -6, 30, 21, -6, WOODD); const o = objOf(geoOf(v)); o.position.set(-8, DESK + 1, -24); o.scale.setScalar(0.85); scene.add(o); }
  // marker
  const marker = objOf(geoOf(markerV(), { scale: 0.72, jitter: 0.03 }), true, glossMat); board.add(marker);
  // sneaker
  const shoeSw = swooshCells(30, 0.75, 0.2);
  const shoe = objOf(geoOf(shoeV(shoeSw), { scale: 0.62, jitter: 0.03 })); shoe.scale.setScalar(1.1); shoe.position.set(-36, DESK + 0.5, 8); shoe.rotation.y = 0.1; scene.add(shoe);
  // lamp + mug + pencils
  const lamp = objOf(geoOf(lampV(), { jitter: 0.04 }), true, glossMat); lamp.position.set(37, DESK + 0.5, -14); lamp.scale.setScalar(0.82); scene.add(lamp);
  const shade = objOf(geoOf(shadeV(), { jitter: 0.03 }), true, glossMat); shade.scale.setScalar(0.82); shade.position.set(37 - 16 * 0.82, DESK + 0.5 + 34 * 0.82, -14); shade.rotation.z = -0.55; scene.add(shade);
  const mug = objOf(geoOf(mugV(), { jitter: 0.04 })); mug.position.set(13, DESK + 0.5, 0); mug.scale.setScalar(0.85); scene.add(mug);
  // cash pile (instanced) + flying bills/bundles
  const itemG = geoOf(BUNDLES ? bundleV() : billV(), { scale: FS, center: [7, 0, 3], jitter: 0.03 });
  const cashMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }); disposables.push(cashMat);
  const PX = 27, PZ = 7;
  const pile = new THREE.InstancedMesh(itemG.solid, cashMat, Math.max(1, NPILE)); pile.count = NPILE; pile.castShadow = true; pile.receiveShadow = true; pile.frustumCulled = false; scene.add(pile);
  const fly = new THREE.InstancedMesh(itemG.solid, cashMat, Math.max(1, NFLY)); fly.count = NFLY; fly.castShadow = false; fly.frustumCulled = false; scene.add(fly);
  const TH = BUNDLES ? 3 * FS : FS * 0.7;   // item thickness on the pile
  const slot = (i) => { // final pose of pile item i
    if (!BUNDLES) { const y = DESK + 0.6 + i * TH; return { x: PX + (hash3(i, 1, 1) - 0.5) * 1.8, y, z: PZ + (hash3(i, 2, 1) - 0.5) * 1.6, ry: (hash3(i, 3, 1) - 0.5) * 0.5 }; }
    const row = Math.floor(i / 4), k = i % 4; return { x: PX - 2 + (k % 2 ? 4.6 : -4.6) + (row % 2 ? 1.2 : -1.2), y: DESK + 0.6 + row * TH, z: PZ + (k < 2 ? 2.4 : -2.6), ry: (hash3(i, 3, 1) - 0.5) * 0.18 }; };
  const pileTopAt = (n) => (n <= 0 ? DESK + 0.6 : slot(n - 1).y + TH);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
  // light
  scene.add(new THREE.HemisphereLight('#9fb4ff', '#3a2a24', 0.55));
  const key = new THREE.DirectionalLight('#dfe6ff', 0.8); key.position.set(-40, 80, 90); key.castShadow = true; const SM = lite ? 1024 : 2048; key.shadow.mapSize.set(SM, SM);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 60, bottom: -50, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, DESK, 0); scene.add(key, key.target);
  const lampL = new THREE.SpotLight('#ffcf8a', 5200, 150, 0.62, 0.55, 1.5); lampL.position.set(37 - 16 * 0.82 - 3, DESK + 23, -12); lampL.target.position.set(4, DESK + 6, -6); lampL.castShadow = !lite; lampL.shadow.mapSize.set(1024, 1024); lampL.shadow.bias = -0.0006; scene.add(lampL, lampL.target);
  const rim = new THREE.DirectionalLight('#7fa8ff', 0.9); rim.position.set(30, 40, -90); scene.add(rim);
  const bulbGlow = glow('#ffd890', 30, 0.55); bulbGlow.position.set(37 - 16 * 0.82 - 3, DESK + 23, -6);
  const pool = glow('#ffb860', 70, 0.16); pool.rotation.x = -Math.PI / 2; pool.position.set(12, DESK + 0.7, 0);
  // particles: bill trails (overlay) + end sparkles
  const pxPerUnit = CH / (VW / aspect);
  const NT = 5; const trailG = new THREE.BufferGeometry(); trailG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(Math.max(1, NFLY) * NT * 3), 3));
  const trailM = new THREE.PointsMaterial({ size: 3.2 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#d8ffc8', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const trail = new THREE.Points(trailG, trailM); trail.frustumCulled = false; ov.add(trail); disposables.push(trailG, trailM);
  const NSP = lite ? 18 : 30; const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3));
  const spM = new THREE.PointsMaterial({ size: 2.4 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#ffe9a0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const sp = new THREE.Points(spG, spM); sp.frustumCulled = false; ov.add(sp); disposables.push(spG, spM);

  // post
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // flight path: dips like the hook, sweeps up like the tail, then drops onto the pile
  const path = (u, endY, i, out) => { const a = [-52, DESK + 40 + (i % 3) * 2.5], b = [-30, DESK - 6], c = [8, DESK + 46], d = [PX, endY]; const v = 1 - u;
    out.x = v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0]; out.y = v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1];
    out.z = lerp(22, PZ, smooth(seg(u, 0.75, 1))); return out; };
  const pp = { x: 0, y: 0, z: 0 };
  const yEnd = (i) => (NFLY ? pileTopAt(Math.max(1, Math.round(NPILE * (i + 1) / NFLY)) - 1) : DESK);

  function update(t) {
    const f = frac(t), done = t >= c1, ts = Math.max(0, t - c1);
    const count = to <= from ? to : Math.min(to, Math.max(from, Math.floor(cntAt(t) + 1e-6))) ;
    // ink reveal + marker
    const rx = lerp(xL, xR, smooth(clamp01(f * 1.0)) * 0.15 + f * 0.85);
    clipInk.constant = (to === 0 ? xL : rx);
    const tip = tipLocal(to === 0 ? xL + 1 : Math.min(xR - 1, Math.max(xL + 0.5, rx)));
    const lift = done ? smooth(clamp01(ts / 0.35)) : smooth(1 - seg(t, 0.05, C0));
    marker.position.set(tip.x + lift * 4, tip.y + lift * 6, tip.z + 0.3 + lift * 6); marker.rotation.set(0.35, 0, -0.5 - lift * 0.25 + Math.sin(t * 22) * 0.04 * (1 - lift));
    // gleam along the finished swoosh
    const gk = done ? seg(ts, 0.05, 0.65) : 0; const gx = lerp(xL - 6, xR + 6, gk); const gy = DESK + 30, gc = GN.x * gx + GN.y * gy; gA.constant = -(gc - 1.0); gB.constant = gc + 1.0; gleamMat.opacity = done && gk < 1 && to > 0 ? 0.95 * Math.sin(gk * Math.PI) : 0;
    // pile: landed flights
    let landed = 0; for (let i = 0; i < NFLY; i++) if (t >= land[i]) landed = i + 1;
    const pileN = NFLY ? Math.round(NPILE * landed / NFLY) : 0;
    for (let i = 0; i < NPILE; i++) { const s = slot(i); const vis = i < pileN; const li = Math.min(NFLY - 1, Math.floor(i * NFLY / NPILE)); const since = t - (land[li] ?? 0);
      const bounce = vis && since < 0.25 ? Math.sin(since / 0.25 * Math.PI) * 0.5 : 0; const settleB = done ? Math.exp(-6 * ts) * Math.sin(ts * 16) * 0.25 * (i / Math.max(1, NPILE)) : 0;
      p3.set(s.x, s.y + bounce + settleB, s.z); e.set(0, s.ry, 0); q.setFromEuler(e); m4.compose(p3, q, vis ? s3 : ZERO); pile.setMatrixAt(i, m4); }
    pile.instanceMatrix.needsUpdate = true;
    // flying items
    const tp = trailG.attributes.position;
    for (let i = 0; i < NFLY; i++) { const u = (t - (land[i] - FD)) / FD; const live = u >= 0 && u < 1;
      if (live) { const ey = yEnd(i); path(u, ey, i, pp); p3.set(pp.x, pp.y, pp.z); const sp2 = { x: 0, y: 0, z: 0 }; path(Math.min(1, u + 0.02), ey, i, sp2);
        const ang = Math.atan2(sp2.y - pp.y, sp2.x - pp.x); const flat = smooth(seg(u, 0.72, 1));
        e.set(lerp(1.25 + Math.sin(u * 9 + i) * 0.25, 0, flat), lerp(Math.sin(u * 7 + i) * 0.4, slot(Math.min(NPILE - 1, Math.round(NPILE * (i + 1) / NFLY) - 1)).ry, flat), lerp(ang * 0.6, 0, flat)); q.setFromEuler(e); m4.compose(p3, q, s3);
        for (let k = 0; k < NT; k++) { const uk = Math.max(0, u - (k + 1) * 0.035); const tq = { x: 0, y: 0, z: 0 }; path(uk, ey, i, tq); tp.setXYZ(i * NT + k, tq.x, tq.y, 40); } }
      else { m4.compose(p3.set(0, -999, 0), q.identity(), ZERO); for (let k = 0; k < NT; k++) tp.setXYZ(i * NT + k, 0, -999, 0); }
      fly.setMatrixAt(i, m4); }
    fly.instanceMatrix.needsUpdate = true; tp.needsUpdate = true;
    // sparkles over the pile + swoosh at the end
    { const a = spG.attributes.position; const top = pileTopAt(pileN); for (let i = 0; i < NSP; i++) { const ang = i * 2.399 + t * 1.5, r = 3 + 12 * clamp01(ts * 1.6) * (0.4 + 0.6 * hash3(i, 1, 1)); const onSw = i % 3 === 0;
      a.setXYZ(i, onSw ? lerp(xL, xR, hash3(i, 4, 2)) : PX + Math.cos(ang) * r, onSw ? DESK + 22 + hash3(i, 5, 2) * 14 + ts * 4 : top + 3 + Math.sin(ang) * r * 0.7 + ts * 3, 40); }
      a.needsUpdate = true; spM.opacity = done && to > 0 ? 0.95 * Math.exp(-1.3 * ts) : 0; }
    // lamp flicker-free warm pulse when bills land; slow camera drift left -> right
    let lastLand = -9; for (let i = 0; i < NFLY; i++) if (t >= land[i]) lastLand = land[i]; const ping = Math.exp(-9 * Math.max(0, t - lastLand));
    lampL.intensity = 5200 * (1 + 0.15 * ping); pool.material.opacity = 0.16 + 0.06 * ping;
    look(lerp(-4, -1, smooth(clamp01(t / D))), DESK + 24, 0, 1.0);
    return { count, settle: done ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  try { renderer.compile(scene, cam); } catch {}
  return { D, update,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if ((o.isMesh || o.isPoints) && !o.isInstancedMesh) o.geometry?.dispose?.(); }); pile.dispose(); fly.dispose(); disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
