// Dec 7 (Kytheros Day 28) Q3 answer animation: "Sap to syrup" (On average, how many gallons of maple sap must be boiled down to make one
// gallon of syrup?)
// A snowy Vermont sugarbush at dusk: a tapped sugar maple (grey bark, metal spile, lidded sap bucket), a brick-arch evaporator with a long
// steel pan of boiling sap, orange fire glowing through the firebox door, a stovepipe puffing smoke and clouds of steam rolling up. On a
// stump to the right stands a one-gallon syrup jug (red cap, maple-leaf label). One galvanized sap pail per count step hops onto the pan,
// tips in its clear sap with a hiss of steam, then lands on a growing nested stack of empties (pails capped at 14; the gold count still runs
// to the real guess) while the jug fills with amber syrup. At the guess the jug is full: it hops, glows gold, a big steam puff rolls out and
// a gold sparkle burst fires. Nothing on screen depends on the real answer.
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
export const UNIT = 'GALLONS';
export const UNIT1 = 'GALLON';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 76, CAP = 14;

const SNOW = '#eef3fb', SNOW_D = '#d6e0ef', BRICK = '#b5462f', BRICK_D = '#8a3020', MORTAR = '#d9c8b4', STEEL = '#c9d1dc', STEEL_D = '#8f99a8', GALV = '#c3cad4', GALV_D = '#98a1ae', AMBER = '#c8741a', AMBER_L = '#f0a63a';

// ---------------- models (voxel units; y up, +z toward the camera) ----------------
function snowVox() { const v = new Vox();
  for (let x = -46; x <= 46; x++) for (let z = -40; z <= 80; z++) { const top = 2 + Math.round(0.7 * Math.sin(x * 0.07 + z * 0.03) + 0.5 * Math.sin(z * 0.09 - x * 0.05)); const h = hash3(x, 3, z);
    for (let y = 0; y <= Math.max(1, top); y++) v.set(x, y, z, y === Math.max(1, top) ? (h > 0.92 ? '#ffffff' : h > 0.4 ? SNOW : SNOW_D) : '#c4d0e2'); }
  // boot path to the evaporator
  for (let x = -22; x <= 18; x++) for (let z = 10; z <= 14; z++) if (hash3(x, 8, z) > 0.55) { const top = 2 + Math.round(0.7 * Math.sin(x * 0.07 + z * 0.03) + 0.5 * Math.sin(z * 0.09 - x * 0.05)); v.set(x, Math.max(1, top), z, '#c9d4e6'); }
  return v; }
function treeVox() { const v = new Vox();
  for (let y = 0; y <= 70; y++) { const r = y < 4 ? 4.6 : 3.6 - y * 0.012; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { if (Math.hypot(x, z) > r) continue; const h = hash3(x, y, z); const furrow = (Math.round(Math.atan2(z, x) * 3) + Math.floor(y / 5)) % 3 === 0; v.set(x, y, z, furrow ? '#4d4740' : h > 0.6 ? '#7d746a' : '#6b6259'); } }
  // bare branches
  const br = (y0, dir, len, up) => { for (let i = 0; i < len; i++) { v.box(Math.round(dir * i), y0 + Math.round(i * up), 0, Math.round(dir * i) + 1, y0 + Math.round(i * up) + 1, 1, '#5d554c'); } };
  br(40, 1, 14, 0.8); br(48, -1, 12, 0.9); br(56, 1, 10, 1.1); br(34, -1, 9, 0.6);
  // snow on the branches + the trunk's base
  for (let i = 0; i < 14; i++) v.set(Math.round(i), 42 + Math.round(i * 0.8), 0, '#f4f8ff'); for (let i = 0; i < 12; i++) v.set(-Math.round(i), 50 + Math.round(i * 0.9), 0, '#f4f8ff');
  // spile + lidded sap bucket on the camera side
  v.box(0, 18, 4, 0, 18, 7, STEEL_D); v.set(0, 17, 7, STEEL_D);
  for (let y = 8; y <= 16; y++) { const r = 2.6 + (y - 8) * 0.12; for (let x = -4; x <= 4; x++) for (let z = 4; z <= 12; z++) { const d = Math.hypot(x, z - 8); if (d > r) continue; if (d > r - 1 || y === 8) v.set(x, y, z, (y % 4 === 0) ? GALV_D : GALV); } }
  for (let x = -4; x <= 4; x++) for (let z = 4; z <= 12; z++) { const d = Math.hypot(x, z - 8); if (d < 4.2) v.set(x, 17 + (d < 2 ? 1 : 0), z, '#9aa3b0'); }   // peaked lid
  return v; }
function archVox() { const v = new Vox();
  // brick arch firebox, x -15..15, y 0..9, z -6..6
  for (let x = -15; x <= 15; x++) for (let y = 0; y <= 9; y++) for (let z = -6; z <= 6; z++) { const shell = Math.abs(x) === 15 || Math.abs(z) === 6 || y === 0; if (!shell) continue;
    const row = Math.floor(y / 2); const mortar = y % 2 === 1 || ((x + (row % 2) * 2 + 40) % 4 === 0 && Math.abs(z) === 6) || ((z + (row % 2) * 2 + 40) % 4 === 0 && Math.abs(x) === 15); v.set(x, y, z, mortar ? MORTAR : (hash3(x, y, z) > 0.6 ? BRICK_D : BRICK)); }
  // cast-iron firebox doors on the front (z = 6) with a glowing gap
  v.box(-15, 1, 7, -9, 7, 7, '#2b2c33'); for (let y = 2; y <= 6; y++) v.set(-12, y, 8, '#3a3b44'); v.box(-14, 2, 8, -10, 2, 8, '#3a3b44');
  for (let x = -14; x <= -10; x++) v.set(x, 1, 8, '#ff9a2a', true);
  // long steel pan with a lip, x -16..16, y 10..13
  for (let x = -16; x <= 16; x++) for (let z = -7; z <= 7; z++) { const edge = Math.abs(x) === 16 || Math.abs(z) === 7; v.set(x, 10, z, STEEL_D); if (edge) for (let y = 11; y <= 13; y++) v.set(x, y, z, y === 13 ? '#e6ebf2' : STEEL); }
  for (let x = -15; x <= 15; x += 6) for (let z = -6; z <= 6; z++) v.set(x, 11, z, STEEL_D);   // pan baffles
  // stovepipe at the back
  for (let y = 10; y <= 34; y++) for (let x = 10; x <= 13; x++) for (let z = -6; z <= -3; z++) if (x === 10 || x === 13 || z === -6 || z === -3) v.set(x, y, z, y % 8 === 0 ? '#3d3f47' : '#2b2d34');
  for (let x = 9; x <= 14; x++) for (let z = -7; z <= -2; z++) v.set(x, 35, z, '#3d3f47');
  return v; }
function sapSurfaceVox() { const v = new Vox(); for (let x = -15; x <= 15; x++) for (let z = -6; z <= 6; z++) { const h = hash3(x, 2, z); v.set(x, 0, z, h > 0.7 ? '#f6dca0' : '#e8c27a', true); if (h > 0.93) v.set(x, 1, z, '#fff6dc', true); } return v; }
function pailVox() { const v = new Vox();
  for (let y = 0; y <= 7; y++) { const r = 2.6 + y * 0.18; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z); if (d > r) continue; if (d > r - 1 || y === 0) v.set(x, y, z, y === 7 ? '#e2e7ee' : (y === 2 || y === 5) ? GALV_D : GALV); } }
  v.set(-4, 7, 0, '#6b7482'); v.set(4, 7, 0, '#6b7482');   // bail lugs
  return v; }
function sapInVox() { const v = new Vox(); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) <= 3.2) v.set(x, 0, z, '#bfe4ff', true); return v; }
function stumpVox() { const v = new Vox(); for (let y = 0; y <= 6; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z); if (d > 5.8) continue; v.set(x, y, z, y === 6 ? (Math.round(d) % 2 ? '#e2c08e' : '#c9a06a') : (d > 4.8 ? '#6a4a30' : '#8a6440')); }
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z) <= 5.8 && hash3(x, 9, z) > 0.45) v.set(x, 7, z, SNOW); return v; }
// one-gallon jug: translucent white plastic body (the amber fill is a separate scaled mesh), handle, red cap, maple-leaf label
function jugVox() { const v = new Vox(); const W = '#f4f1ea', WD = '#dcd6c8';
  for (let y = 0; y <= 18; y++) for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) { const shoulder = y > 15 ? (y - 15) * 1.3 : 0; if (Math.abs(x) > 5 - shoulder || Math.abs(z) > 4 - shoulder * 0.8) continue; const shell = Math.abs(x) === 5 || Math.abs(z) === 4 || y === 0 || y >= 16; if (!shell) continue; if (z === 4 && Math.abs(x) <= 3 && y >= 1 && y <= 14) continue; v.set(x, y, z, x === 5 ? WD : W); }
  for (let y = 12; y <= 19; y++) { v.set(4, y, -2, W); v.set(4, y, -1, W); } for (let x = 1; x <= 4; x++) v.set(x, 19, -2, W);   // handle
  v.box(-1, 19, -1, 1, 20, 1, W); v.box(-2, 21, -2, 2, 22, 2, '#c8202a'); v.box(-1, 23, -1, 1, 23, 1, '#a8141c');   // neck + red cap
  // label (cream, green border) with a red maple leaf; the amber syrup shows through the window above it
  for (let x = -4; x <= 4; x++) for (let y = 1; y <= 9; y++) v.set(x, y, 5, (Math.abs(x) === 4 || y === 1 || y === 9) ? '#2f5d34' : '#fbf3dc');
  const LEAF = ['...#...', '.#.#.#.', '.#####.', '#######', '.#####.', '...#...', '...#...']; LEAF.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') v.set(i - 3, 8 - j, 6, '#d42a24'); }));
  return v; }
function fillVox() { const v = new Vox(); for (let y = 0; y <= 14; y++) for (let x = -3; x <= 3; x++) v.set(x, y, 0, y > 12 ? AMBER_L : AMBER, true); return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NP = Math.min(CAP, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.6 }); disposables.push(mat);
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.4, envMapIntensity: 1.0 }); disposables.push(metalMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}, gm = glowMat) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, gm)); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z, parent = scene) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); parent.add(h); disposables.push(h.geometry, h.material); return h; };
  const sky = mkHalo(170, '#ffcf9a', 6, 30, -60); sky.material.opacity = 0.5;

  // set
  const snow = obj(snowVox(), mat, { cast: false, sky: 0.4 }); snow.position.set(0, -3, 0); scene.add(snow);
  const tree = obj(treeVox(), mat, { sky: 0.2 }); tree.position.set(-31, -1, -8); scene.add(tree);
  const tree2 = obj(treeVox(), mat); tree2.position.set(36, -1, -34); tree2.scale.setScalar(0.8); scene.add(tree2);
  const AX = 3, AZ = 0; const arch = obj(archVox(), mat, { sky: 0.25 }); arch.position.set(AX, -1, AZ); scene.add(arch);
  const sapMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9) }); disposables.push(sapMat);
  const sap = obj(sapSurfaceVox(), mat, {}, sapMat); sap.position.set(AX, 11.2 - 1, AZ); scene.add(sap);
  const fireHalo = mkHalo(26, '#ff8a2a', AX - 12, 2, AZ + 9); fireHalo.material.opacity = 0.7;
  const stump = obj(stumpVox(), mat); stump.position.set(26, -0.5, 8); scene.add(stump);
  const jugRoot = new THREE.Group(); jugRoot.position.set(26, 7.5, 8); jugRoot.rotation.y = -0.35; scene.add(jugRoot);
  const jug = obj(jugVox(), mat); jugRoot.add(jug);
  const fillMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(fillMat);
  const fill = obj(fillVox(), mat, {}, fillMat); fill.position.set(0, 0.5, 3.6); jugRoot.add(fill);
  const jugHalo = mkHalo(40, '#ffc04a', 0, 11, -2, jugRoot); jugHalo.material.opacity = 0;
  // pails
  const pailG = geo(pailVox()); const sapInG = geo(sapInVox());
  const PYR = []; for (let r = 0, n = 5; n > 1; r++, n--) for (let i = 0; i < n; i++) PYR.push([-36 + i * 5.4 + r * 2.7, r * 6.4, 18]);   // pyramid of empties, front left
  const pails = Array.from({ length: NP }, (_, k) => { const g = new THREE.Group(); g.scale.setScalar(0.78); const m = new THREE.Mesh(pailG.solid, metalMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const s = new THREE.Mesh(sapInG.glow, glowMat); s.position.y = 6; g.add(s); scene.add(g); return { g, s, ta: tInv((k + 1) / NP), k }; });
  // light: warm low dusk key, cool snow fill, fire bounce
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#8a94a8', 0.85));
  const key = new THREE.DirectionalLight('#ffe6c4', 2.5); key.position.set(-60, 60, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 80, bottom: -40, near: 1, far: 360 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 12, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffc890', 1.2); rim.position.set(60, 30, -40); scene.add(rim);
  const coolFill = new THREE.DirectionalLight('#a8c0ff', 0.55); coolFill.position.set(40, 10, 60); scene.add(coolFill);
  const fireLight = new THREE.PointLight('#ff8a2a', 30, 40, 1.6); fireLight.position.set(AX - 12, 3, AZ + 12); scene.add(fireLight);

  // overlay particles: steam (soft white), smoke, sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false, blending = THREE.AdditiveBlending, parent = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending }); const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  const NST = lite ? 14 : 26; const steams = [[3.6, 0.16], [6.5, 0.1], [10, 0.065]].map(([sz, op], b) => { const st = mkPoints(NST, sz, op, false, THREE.NormalBlending, scene); st.renderOrder = 5; st.userData = { b, op }; return st; });
  const NSM = lite ? 8 : 14; const smoke = mkPoints(NSM, 6, 0.35, false, THREE.NormalBlending, scene); smoke.material.color.set('#8a8f9c'); smoke.renderOrder = 5;
  const NS = lite ? 36 : 70; const burst = mkPoints(NS, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NSTR = 10; const stream = mkPoints(NSTR, 1.6, 0.9, false, THREE.NormalBlending, scene); stream.material.color.set('#cfeaff');

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.06, 0.32, 1).normalize(); const target = new THREE.Vector3(0, 24, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const any = to > from;
  const POUR = new THREE.Vector3(AX - 6, 20, AZ + 2);   // the pail tips here, over the pan

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // each pail: arrive from the left (0.22 s), tip and pour (0.16 s), fly to the stack of empties (0.2 s)
    let pouring = null, lastPour = -9;
    pails.forEach((p) => { const a0 = Math.max(c0 - 0.02, p.ta - 0.3), a1 = Math.max(a0 + 0.06, p.ta - 0.08), p1 = p.ta + 0.06, f1 = p.ta + 0.26; const [sx, stackY, sz] = PYR[p.k];
      if (t < a0) { p.g.visible = false; return; } p.g.visible = true;
      if (t < a1) { const k = smooth(seg(t, a0, a1)); p.g.position.set(lerp(-46, POUR.x, k), lerp(26, POUR.y, k) + Math.sin(k * Math.PI) * 4, lerp(6, POUR.z, k)); p.g.rotation.set(0, 0, 0); p.s.visible = true; p.s.position.y = 6; }
      else if (t < p1) { const k = seg(t, a1, p1); p.g.position.copy(POUR); p.g.rotation.set(0, 0, -2.0 * smooth(Math.min(1, k * 1.6))); p.s.visible = k < 0.7; p.s.position.y = 6 - 3 * k; pouring = p; }
      else { const k = smooth(seg(t, p1, f1)); p.g.position.set(lerp(POUR.x, sx, k), lerp(POUR.y, stackY, k) + Math.sin(k * Math.PI) * 8, lerp(POUR.z, sz, k)); p.g.rotation.set(0, 0, lerp(-2.0, 0, k)); p.s.visible = false; }
      if (t >= p1) lastPour = Math.max(lastPour, p1); });
    // sap stream (overlay points) while a pail pours
    { const a = stream.geometry.attributes.position; for (let i = 0; i < NSTR; i++) { if (!pouring) { a.setXYZ(i, -999, -999, 0); continue; } const k = i / NSTR; a.setXYZ(i, POUR.x - 5 - k * 1.5, POUR.y - 1 - k * 9, POUR.z + 1); } a.needsUpdate = true; }
    // boiling sap: surface flickers; fire breathes
    const hiss = lastPour > 0 ? Math.exp(-6 * Math.max(0, t - lastPour)) : 0;
    sapMat.color.setScalar(0.86 + 0.08 * Math.sin(t * 23) * Math.sin(t * 7) + 0.1 * hiss);
    const fl = 0.75 + 0.15 * Math.sin(t * 17) + 0.1 * Math.sin(t * 29); fireHalo.material.opacity = 0.55 * fl; fireLight.intensity = 26 * fl;
    // steam: continuous plumes off the pan, bigger after every pour and a big roll at the guess
    const big = any ? seg(t, c1, c1 + 0.9) : 0;
    steams.forEach((st) => { const a = st.geometry.attributes.position; const b = st.userData.b; for (let i = 0; i < NST; i++) { const ph = ((t * (0.3 + hash3(i, 1, b) * 0.2) + hash3(i, 2, b)) % 1) / 3 + b / 3; const x0 = AX - 14 + hash3(i, 3, b) * 26;
        a.setXYZ(i, x0 + Math.sin(ph * 5 + i) * 3 + ph * 8, 13 + ph * (30 + 16 * big), AZ + (hash3(i, 4, b) - 0.5) * 8); } a.needsUpdate = true; st.material.opacity = st.userData.op * (1 + 0.6 * hiss + 0.8 * Math.sin(big * Math.PI)); });
    { const a = smoke.geometry.attributes.position; for (let i = 0; i < NSM; i++) { const ph = (t * 0.4 + i / NSM) % 1; a.setXYZ(i, AX + 11.5 + ph * 10 + Math.sin(ph * 5 + i) * 1.5, 36 + ph * 16, AZ - 4.5); } a.needsUpdate = true; }
    // jug fills with the count; full at the guess, then hops and glows
    fill.scale.y = Math.max(0.001, lv); fill.visible = lv > 0.001;
    const hopK = any ? seg(t, c1 + 0.05, c1 + 0.6) : 0; jugRoot.position.y = 7.5 + Math.sin(hopK * Math.PI) * 5 - 5 * (1 - kin);
    jugRoot.rotation.y = -0.35 + Math.sin(hopK * Math.PI * 2) * 0.25 * (1 - hopK);
    const sq = any && ts > 0.6 ? Math.exp(-10 * (ts - 0.6)) * Math.sin((ts - 0.6) * 28) * 0.08 : 0; jug.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    jugHalo.material.opacity = any ? 0.8 * seg(t, c1 + 0.1, c1 + 0.4) * (0.75 + 0.25 * Math.sin(t * 8)) : 0;
    fillMat.color.setScalar(1 + 0.4 * jugHalo.material.opacity);
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.45, c1 + 1.1) : 0; sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (6 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? 26 + Math.cos(p.a) * r * 0.95 : -999, vis ? 20 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    sky.material.opacity = 0.45 + 0.1 * lv;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
