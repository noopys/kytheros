// Dec 5 (Kytheros Day 26) Q3 answer animation: "Peanuts in a jar" (How many peanuts does it take to make a 12-ounce jar of peanut butter?).
// A glass jar with a red PEANUT BUTTER label and a steel grinder hopper above it. Shelled and in-shell voxel peanuts fly in from the left and
// drop into the hopper, one per count step (capped; the counter still runs to the real guess). A thick ribbon of peanut butter pours into the jar
// and the creamy level rises with count / guess (full exactly at the guess, so nothing hints at the real number). At the guess the hopper swings
// away, the red lid drops on with a squash and a golden sparkle burst fires. A peanut pile and a buttered toast slice sit on the wooden counter.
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
export const UNIT = 'PEANUTS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- models (voxel units; y up, jar axis = y, label faces +z) ----------------
const R = 15, HB = 31, NECK_Y = 35, BUT_R = R - 1.2, BUT_H = 30;   // jar radius, body height, neck start, butter radius / full height
const RED = '#d6332c', REDD = '#a8221f', CREAM = '#fff0cf', BUTC = '#8f4d08', BUTL = '#bf7a1e';
const G3 = { P: ['111', '101', '111', '100', '100'], E: ['111', '100', '110', '100', '111'], A: ['010', '101', '111', '101', '101'], N: ['111', '101', '101', '101', '101'],
  U: ['101', '101', '101', '101', '111'], T: ['111', '010', '010', '010', '010'], B: ['110', '101', '110', '101', '110'], R: ['110', '101', '110', '101', '101'] };
function glassVox() {
  const v = new Vox(); const GL = '#a9d0da', GLD = '#7fb0be';
  const prof = (y) => y <= HB ? R : y <= HB + 3 ? R - (y - HB) * 1.2 : 11;   // body, shoulder, neck radius
  for (let y = 0; y <= NECK_Y + 1; y++) { const rr = prof(y); for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const r = Math.hypot(x, z); if (r > rr + 0.3) continue;
    const wall = r > rr - 1.1, floor = y <= 1, shoulderTop = y > HB && y <= HB + 3 && r > rr - 2.2; if (wall || floor || shoulderTop) v.set(x, y, z, y <= 1 ? GLD : (hash3(x, y, z) > 0.9 ? GLD : GL)); } }
  for (let a = 0; a < 48; a++) { const an = a / 48 * Math.PI * 2; v.set(Math.cos(an) * 11.6, NECK_Y, Math.sin(an) * 11.6, GLD); }   // thread ring
  return v;
}
function buttVox() { const v = new Vox(); for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) { const r = Math.hypot(x, z); if (r <= BUT_R) v.set(x, 0, z, hash3(x, 1, z) > 0.8 ? '#7a4106' : BUTC); } return v; }
function swirlVox() { const v = new Vox(); for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) { const r = Math.hypot(x, z); if (r > BUT_R) continue;
  const an = Math.atan2(z, x); const sp = (r * 0.55 - an * 0.9 / 1) % 2; const ridge = Math.abs(((sp % 2) + 2) % 2 - 1) < 0.45; v.set(x, 0, z, r < 1.6 ? BUTL : ridge ? BUTL : '#a8681a'); } return v; }
function labelVox() {   // red band wrapped round the front ~±58°, cream PEANUT / BUTTER text and a peanut badge
  const v = new Vox(); const A = 1.02; const y0 = 1, y1 = 17;
  const px = new Map(); const put = (u, y, c) => px.set(Math.round(u) + ',' + y, c);
  const text = (str, yb, c) => { const w = str.length * 4 - 1; let u0 = -w / 2; for (const ch of str) { G3[ch].forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') put(u0 + rx, yb + 4 - ry, c); })); u0 += 4; } };
  text('PEANUT', 9, CREAM); text('BUTTER', 3, CREAM);
  for (let u = -3; u <= 3; u++) for (let y = 13; y <= 16; y++) { const dx = Math.abs(u) / 3.6, dy = (y - 14.5) / 2; if (dx * dx + dy * dy <= 1) put(u, y, CREAM); }   // badge
  put(-1, 14, '#b9803c'); put(1, 15, '#b9803c'); put(0, 14, '#d8a05a');
  for (let x = -R - 1; x <= R + 1; x++) for (let z = 0; z <= R + 1; z++) { const r = Math.hypot(x, z); if (r < R - 0.2 || r > R + A) continue; const phi = Math.atan2(x, z); if (Math.abs(phi) > 1.0) continue;
    const u = x; for (let y = y0; y <= y1; y++) { const c = px.get(Math.round(u) + ',' + y); const edge = y === y0 || y === y1 || Math.abs(phi) > 0.9; v.set(x, y, z, c ? c : edge ? REDD : RED); } }
  return v;
}
function lidVox() { const v = new Vox();   // red screw lid, origin at its underside, axis y
  for (let y = 0; y <= 5; y++) for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) { const r = Math.hypot(x, z); if (r > 12.6) continue; const rib = Math.round(Math.atan2(z, x) * 14 / (Math.PI * 2)) % 2 === 0 && r > 11.2;
    const wall = r > 10.2 || y >= 5; if (!wall) continue; v.set(x, y, z, y === 5 ? '#ea4a41' : rib ? REDD : RED); }
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const r = Math.hypot(x, z); if (r < 5.4 && r > 3.8) v.set(x, 6, z, '#ff7a6e'); }   // raised top ring
  return v;
}
function hopperVox() { const v = new Vox(); const ST = '#b7c0cd', STD = '#7f8998', IN = '#3d3328';   // steel funnel: origin = spout tip, axis y up
  for (let y = 0; y <= 20; y++) { const rr = y < 4 ? 3.4 : lerp(3.4, 16, (y - 4) / 16); for (let x = -17; x <= 17; x++) for (let z = -17; z <= 17; z++) { const r = Math.hypot(x, z); if (r > rr + 0.3) continue;
    const wall = r > rr - 1.4; const top = y === 20 && r > rr - 2.6; if (wall || top) v.set(x, y, z, top ? '#dfe5ee' : (r > rr - 0.4 ? ST : STD)); } }
  for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) { const r = Math.hypot(x, z); if (r < 13.5) v.set(x, 18, z, hash3(x, 5, z) > 0.8 ? '#5a4a36' : IN); }   // dark mash inside
  v.box(-1, 7, 17, 1, 9, 19, '#2f3540'); for (let y = 9; y <= 10; y++) v.box(-1, y, 16, 1, y, 22, '#2f3540');   // little crank handle bracket
  return v;
}
function peanutVox(kind) { const v = new Vox();   // 0 = shelled (two tan lobes), 1 = in the shell (paler, cross-hatched)
  if (kind === 0) { for (let x = -4; x <= 4; x++) for (let y = -3; y <= 3; y++) for (let z = -1; z <= 1; z++) { const a = ((x + 1.7) / 2.6) ** 2 + (y / 2.3) ** 2 + (z / 1.9) ** 2, b = ((x - 1.8) / 2.5) ** 2 + (y / 2.1) ** 2 + (z / 1.8) ** 2; if (a > 1 && b > 1) continue;
      v.set(x, y, z, hash3(x, y, z) > 0.75 ? '#b9803c' : (z === 1 ? '#e6b36c' : '#d79d52')); } v.set(0, 1, 1, '#a46f30'); v.set(0, -1, 1, '#a46f30'); }
  else { for (let x = -5; x <= 5; x++) for (let y = -3; y <= 3; y++) for (let z = -2; z <= 2; z++) { const a = ((x + 2.4) / 3.2) ** 2 + (y / 2.9) ** 2 + (z / 2.4) ** 2, b = ((x - 2.5) / 3.2) ** 2 + (y / 2.7) ** 2 + (z / 2.3) ** 2; if (a > 1 && b > 1) continue;
      const hatch = (x + y) % 3 === 0 || (x - y) % 4 === 0; v.set(x, y, z, hatch ? '#b98d55' : '#dcbb85'); } }
  return v; }
function toastVox() { const v = new Vox(); const w = (y) => y <= 11 ? 8 : y <= 13 ? 9.5 : y <= 15 ? 9 : y <= 16 ? 7 : 0;   // bread slice with a rounded top, z 0..2
  for (let y = 0; y <= 16; y++) for (let x = -10; x <= 10; x++) { const ax = Math.abs(x); const ww = w(y); if (ax > ww) continue;
    const crust = ax > ww - 1.2 || y === 0 || y === 16 || (y === 15 && ax > ww - 2.2); for (let z = 0; z <= 2; z++) v.set(x, y, z, crust ? '#b06a28' : z === 2 ? '#f2d49c' : '#e4bd7e'); }
  for (let y = 2; y <= 13; y++) for (let x = -7; x <= 7; x++) { const hump = y <= 11 || Math.abs(x) <= 7 - (y - 11); if (!hump) continue; const wob = (x * 3 + y * 5 + Math.floor(hash3(x, y, 9) * 3)) % 6 === 0; v.set(x, y, 3, wob ? '#e0a653' : '#c98a3a'); }
  return v; }
function _unusedKnife() { const v = new Vox(); v.box(0, 0, 0, 2, 9, 0, '#7a4a28'); v.box(0, 10, 0, 1, 24, 0, '#d9dee6'); v.box(1, 10, 0, 1, 24, 0, '#f2f5fa'); return v; }
function tableVox() { const v = new Vox(); for (let x = -46; x <= 46; x++) for (let z = -17; z <= 17; z++) for (let y = -4; y <= -1; y++) { const plank = Math.floor((x + 46) / 12); const seam = (x + 46) % 12 === 0; const g = hash3(plank, y, Math.floor(z / 5)) > 0.6;
  v.set(x, y, z, seam ? '#6f4521' : y === -1 ? (g ? '#c78d52' : '#d39a5e') : (g ? '#9a6334' : '#a96d3a')); } return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const NN_MAX = 34, FLY = 0.55, SPOUT_Y = 49, HOP_Y = SPOUT_Y;

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NN = Math.min(NN_MAX, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (0.5 * lv + 0.5 * (1 - Math.pow(1 - lv, 1 / 3)));
  const arr = Array.from({ length: NN }, (_, k) => { const ta = tInv((k + 1) / NN); return { k, ta, t0: ta - FLY, kind: hash3(k, 2, 31) > 0.5 ? 1 : 0, sy: 42 + hash3(k, 3, 31) * 20, arc: 8 + hash3(k, 4, 31) * 14, spin: (hash3(k, 5, 31) - 0.5) * 6, sx: -52 - hash3(k, 6, 31) * 8 }; });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.55; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.04, envMapIntensity: 0.7 }); disposables.push(mat);
  const steelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.55, envMapIntensity: 1.0 }); disposables.push(steelMat);
  const buttMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0, envMapIntensity: 0.9 }); disposables.push(buttMat);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.0 }); disposables.push(glassMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return solid; };
  const mk = (geo, m = mat, cast = true, recv = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#ff9d3a', 0, 28, -40), halo2 = mkHalo(100, '#ffe08a', 0, 30, -39); halo2.material.opacity = 0;

  // table
  const table = mk(geoOf(tableVox(), { jitter: 0.04 }), mat, false, true); table.position.set(0, 0, 3); scene.add(table);
  // jar group
  const jar = new THREE.Group(); scene.add(jar);
  const butt = mk(geoOf(buttVox(), { jitter: 0.04 }), buttMat, false, false); jar.add(butt);
  const swirl = mk(geoOf(swirlVox(), { jitter: 0.02 }), buttMat, false, false); jar.add(swirl);
  const label = mk(geoOf(labelVox(), { jitter: 0.02 }), mat, false, true); jar.add(label);
  const glass = mk(geoOf(glassVox(), { jitter: 0.02 }), glassMat, false, false); glass.renderOrder = 5; jar.add(glass);
  const lid = mk(geoOf(lidVox(), { jitter: 0.02 }), mat, true, true); scene.add(lid);
  // stream of peanut butter
  const stV = new Vox(); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const r = Math.hypot(x, z); if (r <= 2.7) stV.set(x, 0, z, r < 1.2 ? BUTL : BUTC); }
  const stream = mk(geoOf(stV, { jitter: 0.02 }), buttMat, false, false); jar.add(stream);
  // hopper
  const hopper = new THREE.Group(); scene.add(hopper); const hopMesh = mk(geoOf(hopperVox(), { jitter: 0.02 }), steelMat, true, true); hopper.add(hopMesh);
  // props: peanut pile, toast, knife
  const pG = [0, 1].map((k) => geoOf(peanutVox(k), { jitter: 0.03 }));
  const pile = new THREE.Group(); scene.add(pile);
  for (let i = 0; i < 18; i++) { const o = mk(pG[i % 3 === 0 ? 1 : 0], mat, true, true); const rr = hash3(i, 1, 41) * 0.9; const an = hash3(i, 2, 41) * 6.283; const lay = i < 10 ? 0 : i < 15 ? 1 : 2;
    o.position.set(-31 + Math.cos(an) * rr * 9, 1.6 + lay * 2.7, 4 + Math.sin(an) * rr * 5); o.rotation.set(-1.4 + hash3(i, 3, 41), hash3(i, 4, 41) * 6, hash3(i, 5, 41) * 6); o.scale.setScalar(0.95); pile.add(o); }
  const toast = mk(geoOf(toastVox(), { jitter: 0.03 }), mat, true, true); toast.position.set(30, 8.5, 2); toast.rotation.set(-0.12, -0.36, 0.06); scene.add(toast);
  // flying peanuts
  const nuts = arr.map((a) => { const o = mk(pG[a.kind], mat, false, false); o.visible = false; scene.add(o); return o; });

  // light
  scene.add(new THREE.HemisphereLight('#ffe9c8', '#5a3b22', 1.0));
  const key = new THREE.DirectionalLight('#fff0d8', 3.0); key.position.set(-40, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -30, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffb96e', 1.5); rim.position.set(55, 30, -35); scene.add(rim);
  const fill = new THREE.DirectionalLight('#9fb8ff', 0.5); fill.position.set(-50, 10, 40); scene.add(fill);

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true); const COLS = ['#ffd23a', '#ffb14a', '#fff0b0', '#ff8a3a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NA = lite ? 14 : 26; const arrive = mkPoints(NA, 2.0, 0.9);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.06, 0.34, 1).normalize(); const target = new THREE.Vector3(0, 35, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const JX = 0; const LID_Y = NECK_Y + 1.6; const rimTop = SPOUT_Y + 20;
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    const any = to > from;
    // jar: settles in, hops when the lid lands
    const hop = any && ts > 0.34 && ts < 0.9 ? Math.sin(seg(t, c1 + 0.34, c1 + 0.7) * Math.PI) * 2.2 : 0;
    jar.position.set(JX, hop - 6 * (1 - kin), 0); jar.scale.setScalar(1);
    const lvl = any ? lv : 0; const bh = Math.max(0.001, lvl * BUT_H); const surf = 1 + bh;
    butt.scale.set(1, bh, 1); butt.position.y = 1.5 + bh / 2 - 0.5; butt.visible = lvl > 0.002; swirl.position.y = 1.5 + bh; swirl.visible = lvl > 0.002; swirl.scale.y = 0.5;
    // hopper: wobbles as peanuts land, swings away at the guess
    const away = seg(t, c1 + 0.05, c1 + 0.55); const aw = smooth(away);
    const landed = arr.filter((a) => t >= a.ta).length; const lastTa = landed ? arr[landed - 1].ta : -9; const bump = Math.exp(-14 * Math.max(0, t - lastTa)) * (landed ? 1 : 0);
    hopper.position.set(JX + 34 * aw, HOP_Y + 22 * aw - 6 * (1 - kin) + bump * 0.9, 0); hopper.rotation.set(0, 0, -0.5 * aw + Math.sin(t * 38) * 0.012 * bump * 6); hopper.scale.set(1 + 0.02 * bump, 1 - 0.025 * bump, 1 + 0.02 * bump);
    // stream
    const sOn = any && t > c0 - 0.04 ? 1 - seg(t, c1, c1 + 0.14) : 0; const sTop = HOP_Y - 1.5 + jar.position.y * 0, sBot = surf + 1.5 + hop; const sh = Math.max(0.001, sTop - sBot);
    stream.visible = sOn > 0.01 && landed > 0 || (sOn > 0.01 && t > c0 + 0.1); stream.scale.set(sOn * (0.9 + 0.1 * Math.sin(t * 40)), sh, sOn * (0.9 + 0.1 * Math.cos(t * 37))); stream.position.set(0, sBot + sh / 2 - hop, 0);
    // peanuts fly in from the left and drop into the hopper
    arr.forEach((a, i) => { const o = nuts[i]; const u = (t - a.t0) / FLY; if (u < 0 || u >= 1) { o.visible = false; return; }
      const e2 = u * u * (3 - 2 * u * 0.4); const x = lerp(a.sx, 0, e2), y = lerp(a.sy, rimTop - 2, e2) + Math.sin(u * Math.PI) * a.arc, z = lerp(2, 0, u);
      o.position.set(x, y, z); o.rotation.set(a.spin * u * 0.8, a.spin * u, a.spin * 0.4 * u); o.scale.setScalar((1 - 0.5 * Math.pow(u, 4)) * 1.0); o.visible = true; });
    // arrival pops at the hopper rim
    { const a = arrive.geometry.attributes.position; const near = arr.filter((n) => t >= n.ta && t < n.ta + 0.22).slice(-NA);
      for (let i = 0; i < NA; i++) { const n = near[i]; if (!n) { a.setXYZ(i, -999, -999, 10); continue; } const k = (t - n.ta) / 0.22; const an = n.k * 2.4 + i; const r = 3 + 10 * k; a.setXYZ(i, JX + hopper.position.x + Math.cos(an) * r, rimTop + 1 + Math.abs(Math.sin(an)) * r * 0.9, 10); }
      a.needsUpdate = true; arrive.material.opacity = 0.7; }
    // lid drops on at the guess
    const ld = seg(t, c1 + 0.2, c1 + 0.5); const lidY = lerp(LID_Y + 40, LID_Y, ld * ld);
    lid.visible = any && t > c1 + 0.2 - 0.001; const sq = ld >= 1 ? Math.exp(-9 * (t - (c1 + 0.5))) * Math.sin((t - (c1 + 0.5)) * 26) * 0.07 : 0;
    lid.position.set(JX, lidY + hop - (ld >= 1 ? Math.abs(sq) * 6 : 0), 0); lid.rotation.y = (1 - ld) * 2.4; lid.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    // burst
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.46, c1 + 1.2); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (6 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis ? JX + Math.cos(p.a) * r * 0.95 : -999, vis ? NECK_Y + 9 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo.material.opacity = 0.7 + 0.2 * lv; halo2.material.opacity = any ? 0.6 * Math.exp(-3 * Math.max(0, ts - 0.4)) * seg(t, c1 + 0.4, c1 + 0.55) : 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.94 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
