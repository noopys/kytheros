// Dec 7 (Kytheros Day 28) Q2 answer animation: "Green Eggs and Ham" (Dr. Seuss wrote Green Eggs and Ham on a bet, using only how many
// different words?)
// On a striped Seussian hill a big open copy of Green Eggs and Ham lies on the grass (cream pages, red spine). Sam-I-Am (small, yellow fur,
// tall red hat, big grin) stands beside it holding up his platter of green eggs and green ham on a fork. One chunky word tile in Seuss colours
// pops out of the book per count step and lands on a wobbly, ever-curlier tower that grows from the pages (tiles capped at 20; the gold count
// still runs to the real guess). At the guess the tower does a springy boing, Sam hops and thrusts the platter up, the ham jiggles and a gold
// sparkle burst fires. Nothing on screen depends on the real answer.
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
export const UNIT = 'WORDS';
export const UNIT1 = 'WORD';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 76, CAP = 16;

const FUR = '#e39a22', FUR_D = '#b8761a', FUR_L = '#f6d08a', HAT = '#d8262e', HAT_D = '#a8141c', EGG = '#c4ec6a', EGG_D = '#3f9a1e', HAM = '#7cc23a', HAM_D = '#4f8f22';
const TILE_COLS = ['#e8343a', '#2e7fe0', '#5cbf3a', '#ffcc2a', '#ff8a2a', '#b05ce0'];

// ---------------- models (voxel units; y up, +z toward the camera) ----------------
function hillVox() { const v = new Vox();
  for (let x = -46; x <= 46; x++) for (let z = -30; z <= 70; z++) { const top = Math.max(1, 3 + Math.round(1.6 * Math.sin(x * 0.09 + 0.6) + 1.0 * Math.sin(z * 0.12 + x * 0.03)));
    const stripe = Math.floor((x + z * 0.6 + 200) / 6) % 2; const h = hash3(x, 5, z);
    for (let y = 0; y <= top; y++) v.set(x, y, z, y < top ? '#3f8a2c' : (h > 0.94 ? '#a6dc56' : stripe ? '#5fb93a' : '#4fa52e')); }
  // a few Seuss tufts
  for (let i = 0; i < 18; i++) { const x = Math.round(-44 + hash3(i, 1, 4) * 88), z = Math.round(-26 + hash3(i, 2, 4) * 90); const top = Math.max(1, 3 + Math.round(1.6 * Math.sin(x * 0.09 + 0.6) + 1.0 * Math.sin(z * 0.12 + x * 0.03)));
    for (let y = 1; y <= 3; y++) v.set(x + (y === 3 ? 1 : 0), top + y, z, y === 3 ? '#ffe46a' : '#4fae2a'); }
  return v; }
// back hills: striped Seussian humps
function backHillsVox() { const v = new Vox();
  for (let x = -60; x <= 60; x++) { const H = Math.round(10 + 7 * Math.sin(x * 0.07) + 4 * Math.sin(x * 0.19 + 1)); for (let y = 0; y <= H; y++) for (let z = 0; z <= 1; z++) { const band = Math.floor((y + Math.sin(x * 0.15) * 2 + 40) / 3) % 2; v.set(x, y, z, band ? '#5aa7d8' : '#7cc3ea'); } }
  return v; }
// curly Seuss tree: a bendy striped trunk with a pom-pom top
function curlyTreeVox(seed, top = '#ff6fae') { const v = new Vox(); let x = 0, z = 0;
  for (let y = 0; y <= 26; y++) { x = Math.round(3 * Math.sin(y * 0.22 + seed)); const c = Math.floor(y / 2) % 2 ? '#f4e2a8' : '#c78a3a'; v.box(x, y, z, x + 1, y, z + 1, c); }
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) for (let c = -5; c <= 5; c++) { const r = Math.hypot(a, b * 1.1, c); if (r > 5.2) continue; const h = hash3(a, b, c + seed); v.set(x + a, 31 + b, z + c, h > 0.75 ? '#ffffff' : h > 0.4 ? top : '#e8508e'); }
  return v; }
// the open book lying on the grass, spine along x; pages fan up a little toward the middle
function bookVox() { const v = new Vox(); const CR = '#fbf3dc', CRD = '#e9dcb8', RED = '#d8262e';
  for (let x = -16; x <= 16; x++) for (let z = -11; z <= 11; z++) { const side = Math.sign(x) || 1; const lift = Math.round(2.5 * Math.cos(Math.min(1, Math.abs(x) / 16) * Math.PI / 2)); 
    v.set(x, 0, z, RED); v.set(x, 1, z, RED);   // cover peeks out all round
    if (Math.abs(x) <= 15 && Math.abs(z) <= 10) for (let y = 2; y <= 2 + lift; y++) v.set(x, y, z, y === 2 + lift ? CR : CRD);
    if (x === 0) for (let y = 1; y <= 2; y++) v.set(x, y, z, '#c9b88f');
    // printed lines of words on both pages (little coloured scribbles) + a tiny Sam on the right page
    const top = 2 + lift; if (Math.abs(x) >= 2 && Math.abs(x) <= 14 && Math.abs(z) <= 8 && z % 3 === 0 && hash3(x, 9, z) > 0.28 && !(x > 4 && x < 13 && z > -1)) v.set(x, top, z, hash3(Math.floor(x / 3), 4, z) > 0.5 ? '#2a2f45' : '#55607a'); side; }
  // tiny illustration: green eggs on a plate on the right page
  for (let x = 6; x <= 12; x++) for (let z = 1; z <= 7; z++) { const r = Math.hypot(x - 9, z - 4); const lift = Math.round(2.5 * Math.cos(Math.min(1, Math.abs(x) / 16) * Math.PI / 2)); if (r < 3.2) v.set(x, 3 + lift, z, r < 1.2 ? EGG_D : r < 2.2 ? EGG : '#dfe6ee'); }
  return v; }
function samVox() { const v = new Vox();
  // feet + stubby legs
  for (const s of [-1, 1]) { v.box(s * 2 - 1, 0, -1, s * 2 + 1, 1, 3, '#2a2f45'); v.box(s * 2 - 1, 2, -1, s * 2 + 1, 5, 1, FUR); }
  // pear-shaped fuzzy body with a lighter belly
  for (let y = 6; y <= 17; y++) { const r = y < 12 ? 4.6 : 4.6 - (y - 12) * 0.35; for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) { if (Math.hypot(x, z * 1.15) > r) continue; const belly = z >= 2 && Math.abs(x) <= 2 && y < 15; const h = hash3(x, y, z); v.set(x, y, z, belly ? FUR_L : h > 0.8 ? FUR_D : FUR); } }
  // head: round, big muzzle, wide grin
  for (let y = 17; y <= 28; y++) for (let x = -5; x <= 5; x++) for (let z = -4; z <= 5; z++) { const d = Math.hypot(x / 5.2, (y - 22.5) / 5.9, z / 4.8); if (d > 1) continue; const h = hash3(x, y, z); v.set(x, y, z, h > 0.85 ? FUR_D : FUR); }
  for (let x = -3; x <= 3; x++) for (let y = 18; y <= 22; y++) v.set(x, y, 5, FUR_L);
  for (let x = -3; x <= 3; x++) v.set(x, 20, 6, '#5a2424'); v.set(-4, 21, 5, '#5a2424'); v.set(4, 21, 5, '#5a2424'); for (let x = -1; x <= 1; x++) v.set(x, 19, 6, '#c2454e');   // grin
  v.box(-1, 22, 6, 1, 22, 6, '#3a2420'); v.set(0, 23, 6, '#3a2420');   // nose
  for (const ex of [-2.5, 2.5]) { const x = Math.round(ex); v.set(x, 24, 5, '#ffffff'); v.set(x, 25, 5, '#ffffff'); v.set(x + (ex < 0 ? 1 : -1), 24, 5, '#141820'); v.set(x + (ex < 0 ? 1 : -1), 25, 5, '#141820'); v.set(x, 26, 5, FUR_D); }
  // tufts of fur at the cheeks
  v.set(-6, 21, 1, FUR); v.set(-6, 20, 2, FUR_D); v.set(6, 21, 1, FUR); v.set(6, 20, 2, FUR_D);
  // tall red hat with a wide brim, slightly tilted crown
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z) <= 6.4) v.set(x, 28, z, Math.hypot(x, z) > 5.4 ? HAT_D : HAT);
  for (let y = 29; y <= 38; y++) { const off = Math.round((y - 29) * 0.2); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) <= 3.9) v.set(x + off, y, z, y === 29 ? '#1d2236' : (x < -2 ? HAT_D : HAT)); }
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) <= 3.9) v.set(x + 2, 39, z, HAT_D);
  return v; }
function armVox() { const v = new Vox(); v.box(-1, -8, -1, 1, 0, 1, FUR); v.box(-1, -10, -1, 1, -9, 1, FUR_L); return v; }
// platter: silver plate, two green fried eggs, a green ham with a bone, fork stuck in the ham
function platterVox() { const v = new Vox();
  for (let x = -9; x <= 9; x++) for (let z = -6; z <= 6; z++) { const r = Math.hypot(x / 9.4, z / 6.4); if (r > 1) continue; v.set(x, 0, z, r > 0.84 ? '#8e9bb0' : '#c9d3e2'); if (r > 0.88) v.set(x, 1, z, '#aab6c8'); }
  // two big green fried eggs: frilly pale-green whites, deep green yolks
  for (const [ex, ez] of [[-4, 1], [-2, -3]]) for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { const a = Math.atan2(z, x); const r = Math.hypot(x, z * 1.25); if (r > 3.4 + 0.5 * Math.sin(a * 5 + ex)) continue; v.set(ex + x, 1, ez + z, EGG); if (r < 1.5) { v.set(ex + x, 2, ez + z, EGG_D); } }
  // green ham with a bone
  for (let x = 0; x <= 7; x++) for (let y = 1; y <= 6; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot((x - 3.5) / 4, (y - 3) / 3, z / 3.6); if (d > 1) continue; v.set(x + 1, y, z, d > 0.8 ? HAM_D : (hash3(x, y, z) > 0.7 ? '#9ad85a' : HAM)); }
  v.box(9, 3, 0, 11, 3, 0, '#fbf3dc'); v.box(12, 2, 0, 12, 4, 0, '#fbf3dc'); v.box(12, 3, -1, 12, 3, 1, '#fbf3dc');   // bone
  v.box(4, 7, 0, 4, 13, 0, '#c9d0da'); v.box(3, 13, 0, 5, 13, 0, '#c9d0da'); v.box(3, 14, 0, 3, 15, 0, '#c9d0da'); v.box(4, 14, 0, 4, 15, 0, '#c9d0da'); v.box(5, 14, 0, 5, 15, 0, '#c9d0da');   // fork
  return v; }
function tileVox(col) { const v = new Vox(); const dark = new THREE.Color(col).multiplyScalar(0.7).getStyle();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 2; y++) for (let z = -2; z <= 2; z++) { const corner = Math.abs(x) === 3 && (y === 0 || y === 2) && Math.abs(z) === 2; if (corner) continue; v.set(x, y, z, (y === 0) ? dark : col); }
  for (let x = -2; x <= 2; x++) if (x !== 0) v.set(x, 1, 3, '#fbf3dc');   // a scribbled "word" on the front
  return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NT = Math.min(CAP, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.6 }); disposables.push(mat);
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05, envMapIntensity: 0.9 }); disposables.push(glossMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(160, '#ffe6a8', -4, 34, -50); halo.material.opacity = 0.55;

  // set
  const hill = obj(hillVox(), mat, { cast: false, sky: 0.4 }); hill.position.set(0, -4, 0); scene.add(hill);
  const back = obj(backHillsVox(), mat, { cast: false }); back.position.set(0, -2, -38); scene.add(back);
  const tree1 = obj(curlyTreeVox(0.4, '#ff6fae'), mat); tree1.position.set(-33, -1, -16); tree1.scale.setScalar(0.9); scene.add(tree1);
  const tree2 = obj(curlyTreeVox(2.1, '#ffb43a'), mat); tree2.position.set(33, -1, -22); tree2.scale.setScalar(0.8); scene.add(tree2);
  // book + tower
  const BX = -12, BZ = 4; const book = obj(bookVox(), mat, { sky: 0.3 }); book.position.set(BX, -0.5, BZ); book.rotation.y = 0.12; scene.add(book);
  const tower = new THREE.Group(); tower.position.set(BX - 6, 3, BZ - 1); scene.add(tower);
  const tileGeos = TILE_COLS.map((c) => geo(tileVox(c)).solid);
  const TH = 2.9;
  const tiles = Array.from({ length: NT }, (_, k) => { const m = new THREE.Mesh(tileGeos[(k * 5 + 2) % TILE_COLS.length], glossMat); m.castShadow = true; m.receiveShadow = true; tower.add(m);
    return { m, ta: tInv((k + 1) / NT), k, ry: (hash3(k, 1, 7) - 0.5) * 0.7, dx: (hash3(k, 2, 7) - 0.5) * 1.6 }; });
  // Sam-I-Am with the platter
  const samRoot = new THREE.Group(); samRoot.position.set(20, 2.2, 4); samRoot.rotation.y = -0.42; scene.add(samRoot);
  const sam = obj(samVox(), mat, { sky: 0.2 }); samRoot.add(sam);
  const armL = new THREE.Group(); armL.position.set(-5.5, 15, 0); samRoot.add(armL); armL.add(obj(armVox(), mat)); 
  const armR = new THREE.Group(); armR.position.set(5.5, 15, 0); samRoot.add(armR); armR.add(obj(armVox(), mat));
  const platter = new THREE.Group(); scene.add(platter); const plat = obj(platterVox(), glossMat); platter.add(plat); platter.scale.setScalar(1.0);
  // light
  scene.add(new THREE.HemisphereLight('#fff6e0', '#3f7a2c', 0.95));
  const key = new THREE.DirectionalLight('#fff1d8', 2.5); key.position.set(-50, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 80, bottom: -40, near: 1, far: 360 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 12, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffd08a', 1.3); rim.position.set(60, 30, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a8c4ff', 0.5); fill.position.set(40, 10, 50); scene.add(fill);

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NS = lite ? 36 : 70; const burst = mkPoints(NS, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#9fe04a'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NP = lite ? 10 : 20; const puffs = mkPoints(NP, 1.5, 0.9);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.08, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 25, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const tmp = new THREE.Vector3(); const any = to > from;
  const START = new THREE.Vector3(2, 6, 2);   // where tiles pop out of the book, in tower space

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // tower: wobble grows with height; a springy boing at the guess
    let landed = 0, lastLand = -9; tiles.forEach((s) => { if (t >= s.ta) { landed++; lastLand = s.ta; } });
    const boing = any && ts > 0 ? Math.exp(-4 * ts) * Math.sin(ts * 16) : 0; const tick = landed ? Math.exp(-9 * Math.max(0, t - lastLand)) : 0;
    tiles.forEach((s) => { const fly = Math.min(0.3, Math.max(0.1, s.ta - c0 + 0.02)); const u = (t - (s.ta - fly)) / fly; if (u < 0) { s.m.visible = false; return; } s.m.visible = true; const k = clamp01(u);
      const hk = s.k / Math.max(1, NT - 1); const sway = (Math.sin(t * 2.6 + s.k * 0.15) * 0.6 + boing * 3) * hk * hk * (1 + s.k * 0.06);
      const tx = s.dx * 0.6 + Math.sin(s.k * 0.5) * 2.6 * hk + sway, ty = s.k * TH, tz = Math.cos(s.k * 0.5) * 1.2 * hk;
      if (k < 1) { const e = smooth(k); s.m.position.set(lerp(START.x, tx, e), lerp(START.y, ty, e) + Math.sin(k * Math.PI) * 9, lerp(START.z, tz, e)); s.m.rotation.set(0, s.ry + (1 - k) * 3, (1 - k) * 1.5); s.m.scale.setScalar(0.5 + 0.5 * k); }
      else { const sq = s.ta === lastLand ? tick : 0; s.m.position.set(tx, ty - sq * 0.4, tz); s.m.rotation.set(0, s.ry, sway * -0.05); s.m.scale.set(1 + sq * 0.2, 1 - sq * 0.25, 1 + sq * 0.2); } });
    // Sam: bobs with the count, hops and thrusts the platter up at the guess
    const hopK = any ? seg(t, c1 + 0.05, c1 + 0.6) : 0; const hop = Math.sin(hopK * Math.PI) * 5; const raise = any ? easeOutCubic(seg(t, c1 + 0.05, c1 + 0.45)) : 0;
    samRoot.position.y = 2.2 + hop + Math.abs(Math.sin(t * 5.5)) * 0.7 * (1 - raise) - 6 * (1 - kin);
    const sq = any && ts > 0.6 ? Math.exp(-10 * (ts - 0.6)) * Math.sin((ts - 0.6) * 28) * 0.08 : 0; sam.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    armR.rotation.set(0, 0, lerp(0.5, 2.7, raise) + Math.sin(t * 4) * 0.08); armL.rotation.set(0, 0, lerp(-1.95, -2.45, raise) + Math.sin(t * 5.5) * 0.05);
    // platter rides on Sam's raised right hand
    samRoot.updateMatrixWorld(true); tmp.set(0, -10, 0); armL.localToWorld(tmp); platter.position.copy(tmp).add(new THREE.Vector3(-3.5, 0.6, 3)); platter.rotation.set(0.3, 0.25, 0.06 + Math.sin(t * 5.5) * 0.04);
    const jig = any && ts > 0.4 ? Math.exp(-6 * (ts - 0.4)) * Math.sin((ts - 0.4) * 26) * 0.12 : 0; plat.scale.set(1 + jig * 0.3, 1 - jig, 1 + jig * 0.3);
    // little paper puffs where the newest tile leaves the page
    { const a = puffs.geometry.attributes.position; const near = tiles.filter((s) => t >= s.ta - 0.3 && t >= c0 && t < s.ta - 0.05).slice(-2); tower.updateMatrixWorld(true);
      for (let i = 0; i < NP; i++) { const s = near[i % 2]; if (!s) { a.setXYZ(i, -999, -999, 0); continue; } const k = (t - (s.ta - 0.3)) / 0.25; const an = hash3(i, 3, s.k) * 6.283; const r = 1 + 6 * k;
        tmp.copy(START).applyMatrix4(tower.matrixWorld); a.setXYZ(i, tmp.x + Math.cos(an) * r, tmp.y + Math.sin(an) * r * 0.6 + 2 * k, 10); } a.needsUpdate = true; puffs.material.opacity = 0.7; }
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.4, c1 + 1.1) : 0; tmp.copy(platter.position); sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (6 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? tmp.x + Math.cos(p.a) * r * 0.95 : -999, vis ? tmp.y + 4 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo.material.opacity = 0.5 + 0.12 * lv;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
