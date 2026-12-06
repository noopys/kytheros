// Dec 7 (Kytheros Day 28) Q5 answer animation: "Stack a Big Mac" (How many calories are in a McDonald's Big Mac in the US?)
// On a red McDonald's tray, a Big Mac builds itself in its open cardboard clamshell: bottom bun, special sauce and shredded lettuce, the
// cheese slice, a beef patty, the famous middle "club" bun, more sauce and lettuce, pickles and onions, the second patty and finally the
// sesame-seed crown, each layer dropping in with a squash as the count climbs (layer timing follows the count's progress, never the answer).
// Red fries carton and a cup on the tray, and the golden arches sign glowing behind. At the guess the crown lands, the sesame seeds jump,
// the whole burger does a springy squash, the arches flash and a gold sparkle burst fires. Nothing on screen depends on the real answer.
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
export const UNIT = 'CALORIES';
export const UNIT1 = 'CALORIE';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 74;

const BUN = '#e09a3e', BUN_D = '#b8702a', BUN_L = '#f2b866', CRUMB = '#f6e2b0', BEEF = '#5a3424', BEEF_D = '#3e2216', BEEF_L = '#7a4a32';
const LET = '#7cc93e', LET_D = '#4f9a28', CHEESE = '#ffb820', SAUCE = '#f4c78a', PICKLE = '#5f8a2a', ONION = '#f4f0e0', RED = '#da291c', YEL = '#ffc72c';

// ---------------- models (voxel units; y up, +z toward the camera), each layer centred on y = 0 ----------------
const R0 = 12;
const disc = (v, r, y, col, f) => { for (let x = -r - 1; x <= r + 1; x++) for (let z = -r - 1; z <= r + 1; z++) { const d = Math.hypot(x, z); if (d > r + 0.3) continue; v.set(x, y, z, typeof col === 'function' ? col(x, z, d) : col); } };
function heelVox() { const v = new Vox(); for (let y = 0; y <= 3; y++) disc(v, R0 - (y === 0 ? 1 : 0), y, (x, z, d) => y === 3 ? CRUMB : d > R0 - 1.2 ? BUN_D : BUN); return v; }
function clubVox() { const v = new Vox(); for (let y = 0; y <= 2; y++) disc(v, R0 - 0.4, y, (x, z, d) => y === 0 || y === 2 ? CRUMB : d > R0 - 1.4 ? BUN : BUN_L); return v; }
function crownVox() { const v = new Vox(); for (let y = 0; y <= 8; y++) { const r = Math.sqrt(Math.max(0, 1 - (y / 9.2) ** 2)) * (R0 + 0.6); disc(v, r, y, (x, z, d) => y === 0 ? CRUMB : (d > r - 1.2 ? BUN : (hash3(x, y, z) > 0.8 ? BUN_L : BUN))); } return v; }
function seedVox() { const v = new Vox(); v.set(0, 0, 0, '#fbf1d0'); return v; }
function pattyVox() { const v = new Vox(); for (let y = 0; y <= 2; y++) disc(v, R0 + 0.6 + (y === 1 ? 0.4 : 0), y, (x, z, d) => { const h = hash3(x, y, z); return d > R0 ? BEEF_D : h > 0.75 ? BEEF_L : h > 0.3 ? BEEF : BEEF_D; }); return v; }
function lettuceVox(seed) { const v = new Vox(); for (let x = -R0 - 2; x <= R0 + 2; x++) for (let z = -R0 - 2; z <= R0 + 2; z++) { const d = Math.hypot(x, z); const edge = R0 + 1.2 + 1.2 * Math.sin(Math.atan2(z, x) * 9 + seed); if (d > edge) continue; const h = hash3(x, seed, z);
    v.set(x, 0, z, d < R0 - 1 ? SAUCE : (h > 0.5 ? LET : LET_D)); if (h > 0.55) v.set(x, 1, z, h > 0.8 ? '#a6e060' : LET); } return v; }
function cheeseVox() { const v = new Vox(); for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) v.set(x, 0, z, CHEESE);
  for (const [cx, cz] of [[11, 11], [-11, 11], [11, -11], [-11, -11]]) for (let k = 0; k < 4; k++) { const sx = Math.sign(cx), sz = Math.sign(cz); v.set(cx + sx, -k - 1, cz + sz, '#ffa800'); v.set(cx, -k, cz + sz, '#ffa800'); v.set(cx + sx, -k, cz, '#ffa800'); }   // melted corners droop
  return v; }
function picklesVox() { const v = new Vox(); for (let x = -R0; x <= R0; x++) for (let z = -R0; z <= R0; z++) { const d = Math.hypot(x, z); if (d > R0) continue; const h = hash3(x, 4, z); v.set(x, 0, z, d < R0 - 1 ? SAUCE : LET_D); if (h > 0.9) v.set(x, 1, z, ONION); }
  for (const [px, pz] of [[-5, 4], [5, 3], [0, -5]]) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, z); if (d > 3.2) continue; v.set(px + x, 1, pz + z, d > 2.3 ? '#3f6a1a' : (Math.abs(x) + Math.abs(z)) % 2 ? PICKLE : '#8ab04a'); }
  return v; }
function boxVox() { const v = new Vox(); const C = '#f0e6d0', CD = '#d8cbb0';
  for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) { v.set(x, 0, z, C); if (Math.abs(x) === 16 || Math.abs(z) === 16) for (let y = 1; y <= 3; y++) v.set(x, y, z, CD); }
  // the open lid behind, leaning back, with the red band and a little golden M
  for (let x = -16; x <= 16; x++) for (let y = 0; y <= 42; y++) v.set(x, y, -17 - Math.round(y * 0.3), (y >= 20 && y <= 23) || y >= 41 ? RED : C);
  return v; }
// the golden arches, glowing on the lid
function archesVox() { const v = new Vox();
  for (const cx of [-5, 5]) for (let a = 0; a <= 80; a++) { const tt = a / 80; const x = cx + (tt - 0.5) * 10; const y = (1 - ((tt - 0.5) * 2) ** 2) * 14; for (let w = 0; w <= 1; w++) for (let d = 0; d <= 1; d++) for (let z = -1; z <= 1; z++) v.set(Math.round(x) + w, Math.round(y) + d, z, YEL, true); }
  return v; }
function trayVox() { const v = new Vox(); for (let x = -40; x <= 40; x++) for (let z = -26; z <= 34; z++) { const rim = Math.abs(x) >= 39 || z <= -25 || z >= 33; v.set(x, 0, z, rim ? '#a81c12' : (hash3(x, 1, z) > 0.85 ? '#c8261a' : '#b8221a')); if (rim) v.set(x, 1, z, '#c8261a'); }
  // tray paper liner
  for (let x = -34; x <= 34; x++) for (let z = -20; z <= 28; z++) v.set(x, 1, z, (Math.floor((x + 40) / 6) + Math.floor((z + 40) / 6)) % 2 ? '#fbf6ea' : '#f4ecd8');
  return v; }
function friesVox() { const v = new Vox(); for (let y = 0; y <= 12; y++) { const w = 4 + Math.round(y * 0.15); for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0) continue; v.set(x, y, z, RED); } }
  // golden M on the carton front
  const M = ['#...#', '##.##', '#.#.#', '#...#', '#...#']; M.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') v.set(i - 2, 9 - j, 4, YEL); }));
  for (let i = 0; i < 22; i++) { const x = Math.round(-4 + hash3(i, 1, 6) * 8), z = Math.round(-2 + hash3(i, 2, 6) * 4), h = 13 + Math.round(hash3(i, 3, 6) * 6); v.box(x, 8, z, x, h, z, hash3(i, 4, 6) > 0.3 ? '#ffd23f' : '#f2b830'); }
  return v; }
function cupVox() { const v = new Vox(); for (let y = 0; y <= 18; y++) { const r = 4 + y * 0.08; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, z); if (d > r || (d < r - 1 && y > 0)) continue; v.set(x, y, z, y >= 6 && y <= 12 ? (Math.abs(Math.atan2(z, x) - 1.2) < 0.6 ? YEL : RED) : '#fbfbf6'); } }
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) <= 5.6) v.set(x, 19, z, '#f0f0ea'); v.box(1, 20, 0, 1, 26, 0, RED); v.line([1, 26, 0], [4, 28, 0], RED);
  return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const tInv = (lv) => c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, envMapIntensity: 0.6 }); disposables.push(mat);
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0, envMapIntensity: 0.8 }); disposables.push(glossMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) }); disposables.push(glowMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#ffd8a0', -2, 30, -60); halo.material.opacity = 0.5;

  // set
  const tray = obj(trayVox(), mat, { cast: false, sky: 0.3 }); tray.position.set(0, -2, 0); scene.add(tray);
  const box = obj(boxVox(), mat, { sky: 0.3 }); box.position.set(0, 0, 2); scene.add(box);
  const fries = obj(friesVox(), mat); fries.position.set(-27, 0, 12); fries.rotation.y = 0.3; scene.add(fries);
  const cup = obj(cupVox(), mat); cup.position.set(29, 0, 8); scene.add(cup);
  const arches = obj(archesVox(), mat); arches.position.set(-0.5, 25, -20.6); arches.rotation.x = -0.29; scene.add(arches);
  const archHalo = mkHalo(44, '#ffcf40', 0, 31, -30); archHalo.material.opacity = 0.35;
  // layers: [vox, thickness, material]
  const defs = [[heelVox(), 4], [lettuceVox(1), 2], [cheeseVox(), 1], [pattyVox(), 3], [clubVox(), 3], [lettuceVox(5), 2], [picklesVox(), 2], [pattyVox(), 3], [crownVox(), 9]];
  let y = 1.5; const burger = new THREE.Group(); burger.position.set(0, 0, 2); scene.add(burger);
  const NL = defs.length;
  const layers = defs.map(([vox, th], i) => { const o = obj(vox, i === NL - 1 || i === 0 || i === 4 ? glossMat : mat); o.rotation.y = (hash3(i, 1, 1) - 0.5) * 0.3; burger.add(o); const L = { o, y, ta: tInv((i + 1) / NL), i }; y += th; return L; });
  const crown = layers[NL - 1];
  // sesame seeds sit on the crown as their own little meshes so they can jump
  const seedG = geo(seedVox()).solid; const seeds = [];
  for (let i = 0; i < 26; i++) { const a = hash3(i, 1, 2) * 6.283, rr = Math.sqrt(hash3(i, 2, 2)) * (R0 - 1.5); const sx = Math.cos(a) * rr, sz = Math.sin(a) * rr; const sy = Math.sqrt(Math.max(0, 1 - (rr / (R0 + 0.6)) ** 2)) * 9.2;
    const m = new THREE.Mesh(seedG, mat); m.scale.set(1, 0.6, 0.6); m.position.set(sx, sy, sz); m.rotation.y = a; crown.o.add(m); seeds.push({ m, y0: sy, ph: hash3(i, 3, 2) }); }
  // light
  scene.add(new THREE.HemisphereLight('#fff4e0', '#7a3020', 0.8));
  const key = new THREE.DirectionalLight('#fff0d6', 2.7); key.position.set(-50, 80, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -40, near: 1, far: 360 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffd6a0', 1.4); rim.position.set(60, 40, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a8c0ff', 0.55); fill.position.set(50, 10, 60); scene.add(fill);

  // overlay: steam + sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false, blending = THREE.AdditiveBlending, parent = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending }); const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  const NST = lite ? 10 : 18; const steam = mkPoints(NST, 4, 0.18, false, THREE.NormalBlending, scene); steam.renderOrder = 5;
  const NS = lite ? 36 : 70; const burst = mkPoints(NS, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NC = lite ? 12 : 24; const crumbs = mkPoints(NC, 1.2, 0.9, false, THREE.NormalBlending); crumbs.material.color.set('#f6d79a');

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.05, 0.42, 1).normalize(); const target = new THREE.Vector3(0, 22, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const any = to > from;

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // layers drop in (0.18 s fall) and squash the stack below a little; with no count the bun just waits
    let lastLand = -9, landedN = 0;
    layers.forEach((L) => { const ta = any ? L.ta : 99; const u = (t - (ta - 0.18)) / 0.18; if (L.i === 0) { L.o.visible = true; L.o.position.y = L.y; if (t >= ta) { landedN++; lastLand = Math.max(lastLand, ta); } return; }
      if (u < 0) { L.o.visible = false; return; } L.o.visible = true; const k = clamp01(u); L.o.position.y = L.y + (1 - k * k) * 34; L.o.rotation.z = (1 - k) * 0.25; if (k >= 1) { landedN++; lastLand = Math.max(lastLand, ta); } });
    const sq = lastLand > 0 ? Math.exp(-12 * (t - lastLand)) * Math.sin((t - lastLand) * 30) : 0;
    const fin = any && ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 20) : 0;
    burger.scale.set(1 + 0.03 * sq + 0.05 * fin, 1 - 0.05 * sq - 0.08 * fin, 1 + 0.03 * sq + 0.05 * fin); burger.position.y = -3 * (1 - kin);
    // sesame seeds jump when the crown lands
    seeds.forEach((s) => { const k = any ? seg(t, c1 + 0.02 + s.ph * 0.08, c1 + 0.4 + s.ph * 0.1) : 0; s.m.position.y = s.y0 + Math.sin(k * Math.PI) * (2 + s.ph * 3); });
    // arches glow, flash at the guess
    const fl = any ? Math.exp(-4 * Math.max(0, ts - 0.05)) * seg(t, c1, c1 + 0.08) : 0; glowMat.color.setScalar(0.85 + 0.4 * fl); archHalo.material.opacity = 0.32 + 0.5 * fl + 0.04 * Math.sin(t * 6);
    // steam wisps off the patties once they're in
    { const a = steam.geometry.attributes.position; const on = landedN >= 4; for (let i = 0; i < NST; i++) { if (!on) { a.setXYZ(i, -999, -999, 0); continue; } const ph = (t * 0.5 + i / NST) % 1; a.setXYZ(i, -8 + (i % 6) * 3.2 + Math.sin(ph * 6 + i) * 1.5, y + 2 + ph * 14, 4); } a.needsUpdate = true; steam.material.opacity = 0.16; }
    // crumbs puff on each landing
    { const a = crumbs.geometry.attributes.position; const k = lastLand > 0 ? (t - lastLand) / 0.3 : 9; const L = layers[Math.max(0, landedN - 1)]; for (let i = 0; i < NC; i++) { if (k >= 1) { a.setXYZ(i, -999, -999, 0); continue; } const an = hash3(i, 1, 3) * 6.283; const r = R0 + 1 + 5 * k;
        a.setXYZ(i, Math.cos(an) * r, L.y + 1 + Math.abs(Math.sin(an)) * 3 * k - k * k * 4, 10 + Math.sin(an) * 3); } a.needsUpdate = true; }
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.35, c1 + 1.05) : 0; sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (10 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? Math.cos(p.a) * r * 0.95 : -999, vis ? 22 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo.material.opacity = 0.45 + 0.12 * lv;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
