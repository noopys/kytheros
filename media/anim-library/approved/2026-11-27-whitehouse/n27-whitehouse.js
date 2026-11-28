// Nov 27 (Kytheros Day 18) answer animation: "White House rooms" (How many rooms are in the White House residence?).
// A moonlit cutaway of the White House (columned north portico, pediment, balustrade, chimneys, flag) shown as a dollhouse
// section: six levels (two below ground), every room an empty dark cell. As the count climbs, rooms light up one by one in a
// left-to-right sweep (warm lamps, Blue / Red / Green rooms, tiny furniture) and the lit rooms always equal the displayed count.
// The count stops on the player's guess; fireworks pop over the roof. The real answer is never used anywhere.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const UNIT = 'ROOMS';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.3, c1: 2.55, outStart: 3.32 };
const MAXN = 300;
const VW = 122;                       // view width in voxels
const LV = 6, H = 9, D = 12;          // levels (2 below ground), level pitch, house depth
const GY = 2 * H;                     // ground (lawn) height
const lerp = (a, b, k) => a + (b - a) * k;

const C = {
  wall: '#f1ecdd', wallS: '#dcd5c2', floor: '#bfb7a4', floorT: '#cdc5b2', back: '#161d3a', backB: '#1b2344', col: '#f6f2e6', colS: '#d9d3c1',
  roof: '#4a5675', dirt: ['#4b3626', '#5a4230', '#3f2c1f', '#664a34'], stone: '#767c88', grass: ['#2d6a3a', '#38803f', '#265f33', '#44903f'],
  trunk: '#5b3d26', leaf: ['#1f5a35', '#27703f', '#1a4d2d', '#348a47'], brick: '#d8cfba', cap: '#4a4f66',
};
const LIT = [['#ffa91c', 0.38], ['#ffbe3a', 0.24], ['#ff9a14', 0.12], ['#ffe08a', 0.1], ['#3f6bff', 0.05], ['#ee3d3a', 0.05], ['#2fc254', 0.06]];
const pickLit = (h) => { let a = 0; for (const [c, w] of LIT) { a += w; if (h < a) return c; } return LIT[0][0]; };
const tint = (hex, m) => '#' + new THREE.Color(hex).multiplyScalar(m).getHexString();

// ---------------- layout: rooms grid sized from the guess (always some dark, unlit cells left over) ----------------
function layout(to) {
  const cols = Math.min(52, Math.max(20, Math.ceil(to * 1.12 / LV)));
  const cw = Math.max(2, Math.floor(104 / cols));
  return { cols, cw, Wd: cols * cw + 1 };
}

// ---------------- the building (static shell) ----------------
function houseVox({ cols, cw, Wd }) {
  const v = new Vox(); const cx = Math.floor(Wd / 2); const top = LV * H;
  for (let l = 0; l <= LV; l++) for (let x = 0; x < Wd; x++) for (let z = 0; z < D; z++) {   // floor slabs
    const edge = z === D - 1; v.set(x, l * H, z, edge ? C.col : (hash3(x, l, z) > 0.8 ? C.floorT : C.floor));
  }
  for (let l = 0; l < LV; l++) {
    const y0 = l * H + 1, y1 = l * H + H - 1;
    for (let x = 0; x < Wd; x++) for (let y = y0; y <= y1; y++) v.set(x, y, 0, hash3(x, y, 4) > 0.7 ? C.backB : C.back);   // back wall
    for (let k = 0; k <= cols; k++) { const x = Math.min(k * cw, Wd - 1); for (let y = y0; y <= y1; y++) for (let z = 0; z < D; z++) v.set(x, y, z, z === D - 1 ? C.col : (k === 0 || k === cols ? C.wall : C.wallS)); }
  }
  // cornice + balustrade on the roof edge
  for (let x = -1; x <= Wd; x++) v.set(x, top, D, C.col);
  for (let x = -1; x <= Wd; x++) { v.set(x, top + 1, D - 1, x % 2 === 0 ? C.col : C.colS); v.set(x, top + 2, D - 1, x % 2 === 0 ? C.col : C.colS); v.set(x, top + 3, D - 1, C.col); }
  // chimneys (28 fireplaces)
  const chim = []; for (let i = 0; i < 6; i++) { const x = Math.round(lerp(8, Wd - 10, i / 5)) + (i % 2 ? 0 : 0); chim.push(x);
    v.box(x, top + 1, 2, x + 2, top + 7, 4, C.brick); v.box(x - 1, top + 8, 1, x + 3, top + 8, 5, C.cap); v.box(x, top + 7, 2, x + 2, top + 7, 4, C.wallS); }
  // north portico: steps, six columns, entablature, open pediment
  const pw = 40, px0 = cx - pw / 2, px1 = cx + pw / 2 - 1, pz0 = D + 1, pz1 = D + 6;
  v.box(px0 - 2, GY + 1, pz0 + 2, px1 + 2, GY + 1, pz1 + 3, C.floorT); v.box(px0, GY + 2, pz0 + 1, px1, GY + 2, pz1 + 1, C.col);
  const cy1 = 4 * H - 3;
  for (let i = 0; i < 6; i++) { const x = Math.round(px0 + 3 + i * (pw - 8) / 5);
    for (let y = GY + 3; y <= cy1; y++) { const cap = y >= cy1 - 1 || y <= GY + 3; for (let dx = 0; dx < (cap ? 3 : 2); dx++) for (let dz = 0; dz < (cap ? 3 : 2); dz++) v.set(x + dx - (cap ? 0 : 0), y, pz0 + 3 + dz, (dx === 0 && !cap) ? C.col : (dx === 1 && !cap ? C.colS : C.col)); } }
  v.box(px0 - 1, cy1 + 1, pz0, px1 + 1, cy1 + 2, pz1, C.col);
  for (let x = px0 - 1; x <= px1 + 1; x += 2) v.set(x, cy1, pz0 + 1, C.colS);
  const apex = 11, half = pw / 2 + 1;
  for (let x = px0 - 2; x <= px1 + 2; x++) { const u = Math.abs(x - (cx - 0.5)) / half; const y = cy1 + 3 + Math.round(apex * (1 - u));
    if (y >= cy1 + 3) { v.set(x, y, pz0 + 1, C.col); v.set(x, y, pz0 + 2, C.col); v.set(x, y - 1, pz0 + 1, C.colS); } }
  v.box(px0 - 2, cy1 + 3, pz0 + 1, px1 + 2, cy1 + 3, pz0 + 2, C.col);
  for (let x = px0 - 1; x <= px1 + 1; x++) { const u = Math.abs(x - (cx - 0.5)) / half; const yt = cy1 + 3 + Math.round(apex * (1 - u)); for (let y = cy1 + 4; y < yt; y++) v.set(x, y, pz0, C.wallS); }
  v.set(cx - 1, cy1 + 6, pz0 + 1, C.colS); v.set(cx, cy1 + 6, pz0 + 1, C.colS); v.set(cx - 1, cy1 + 7, pz0 + 1, C.colS); v.set(cx, cy1 + 7, pz0 + 1, C.colS);
  // flagpole on the roof
  v.box(cx, top + 1, 4, cx, top + 18, 4, '#e9e9ef'); v.set(cx, top + 19, 4, '#ffd24a');
  return { v, cx, chim };
}

// ---------------- the earth / lawn / trees (static) ----------------
function groundVox({ Wd }, cx) {
  const v = new Vox(); const X0 = cx - 66, X1 = cx + 66; const inH = (x) => x >= 0 && x < Wd;
  const dirt = (x, y, z) => { const h = hash3(x, y, z); const f = y < -10 ? 0.72 : y < 0 ? 0.86 : 1; if (h > 0.985) return C.stone; const q = C.dirt[Math.floor(hash3(x >> 1, y >> 1, z) * 4)]; return f === 1 ? q : tint(q, f); };
  const grass = (x, z) => { const h = hash3(x, 5, z); return C.grass[h > 0.85 ? 3 : Math.floor(h * 3)]; };
  for (let x = X0; x <= X1; x++) {
    for (let z = D - 3; z <= D - 1; z++) { if (!inH(x)) for (let y = -20; y < GY; y++) v.set(x, y, z, dirt(x, y, z)); else for (let y = -20; y < 0; y++) v.set(x, y, z, dirt(x, y, z)); }
    if (!inH(x)) for (let z = -4; z <= D - 1; z++) v.set(x, GY, z, grass(x, z));          // lawn beside the house
    for (let z = D; z <= D + 5; z++) v.set(x, GY, z, grass(x, z));                          // front lawn
    if (!inH(x)) for (let z = D + 3; z <= D + 5; z++) { v.set(x, GY - 1, z, dirt(x, GY - 1, z)); v.set(x, GY - 2, z, dirt(x, GY - 2, z)); }
    for (let y = -20; y < GY - 2; y++) for (let z = D; z <= D + 2; z++) if (!inH(x)) v.set(x, y, z, dirt(x, y, z));
  }
  // buried roots + a couple of pipes in the dirt (flavour)
  for (let x = X0; x <= X1; x += 1) { if (inH(x)) continue; const y = -14 + Math.round(2 * Math.sin(x * 0.2)); v.set(x, y, D + 2, '#7c5a3a'); }
  return v;
}
function treeVox(seed) {
  const v = new Vox(); const h = 7 + Math.floor(hash3(seed, 1, 1) * 3);
  v.box(0, 0, 0, 1, h, 1, C.trunk);
  const R = 6.2; for (let x = -7; x <= 8; x++) for (let y = h - 2; y <= h + 11; y++) for (let z = -6; z <= 7; z++) { const d = Math.hypot((x - 0.5) / 1.0, (y - h - 4) / 1.25, (z - 0.5) / 1.0); if (d < R) v.set(x, y, z, C.leaf[Math.floor(hash3(x, y, z + seed) * 4)]); }
  return v;
}
function hedgeVox(n) { const v = new Vox(); for (let x = 0; x < n; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) if (!(y === 2 && hash3(x, 1, z) > 0.7)) v.set(x, y, z, C.leaf[Math.floor(hash3(x, y, z) * 4)]); return v; }
function cloudVox(seed) { const v = new Vox(); const n = 7 + (seed % 3); for (let i = 0; i < n; i++) { const cx = i * 3.2 - n * 1.6, r = 3 + 3 * Math.sin(i / (n - 1) * Math.PI) + hash3(i, seed, 1) * 1.2;
  for (let x = -7; x <= 7; x++) for (let y = -4; y <= 5; y++) { if (Math.hypot(x / 1.35, y * 1.4) < r) for (let z = -1; z <= 1; z++) v.set(Math.round(cx + x), y, z, hash3(x, y, i + seed) > 0.5 ? '#46558a' : '#3a4878'); } } return v; }
function moonVox() { const v = new Vox(); for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { if (Math.hypot(x, y) < 8.6 && Math.hypot(x - 4.5, y - 2.5) > 7.2) v.set(x, y, 0, hash3(x, y, 2) > 0.6 ? '#fff6d0' : '#ffe9a0', true); } return v; }
function flagVox() { const v = new Vox(); const FW = 15, FH = 9;
  for (let x = 0; x < FW; x++) for (let y = 0; y < FH; y++) { const stripe = ((FH - 1 - y) % 2 === 0) ? '#d8383a' : '#fafafa'; let c = stripe; if (x < 7 && y >= FH - 5) c = ((x + y) % 2 === 0) ? '#fafafa' : '#2f4aa8'; if (x < 7 && y >= FH - 5 && (x + y) % 2 === 1) c = '#2f4aa8'; v.set(x, y, 0, c); }
  return v; }

// ---------------- the scene ----------------
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 132, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const timeOf = (n) => { const f = clamp01((n - from) / Math.max(1, to - from)); return c0 + (1 - (1 - f) ** (1 / 3)) * (c1 - c0); };   // inverse: time the count reaches n

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, ...o }); disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const add = (g, o = {}) => { const grp = []; if (g.solid) { const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = o.cast !== false; m.receiveShadow = true; scene.add(m); grp.push(m); }
    if (g.glow) { const m = new THREE.Mesh(g.glow, glowMat); scene.add(m); grp.push(m); } return grp; };

  const L = layout(to); const { cols, cw, Wd } = L; const hv = houseVox(L); const cx = hv.cx; const top = LV * H;
  // everything is positioned in house voxel coordinates (x 0..Wd-1), world centred by shifting the camera target
  add(geoOf(hv.v, { jitter: 0.04 }));
  add(geoOf(groundVox(L, cx), { jitter: 0.05 }), { cast: false });
  for (const [x, s] of [[-1, 1], [Wd + 1, 3]]) { const g = geoOf(treeVox(s), { jitter: 0.06 }); const m = new THREE.Mesh(g.solid, solidMat); m.position.set(x, GY + 1, -5); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  for (const [x0, n] of [[cx - 62, 13], [cx - 46, 10], [cx + 50, 10], [cx + 36, 12]]) { const g = geoOf(hedgeVox(n), { jitter: 0.06 }); const m = new THREE.Mesh(g.solid, solidMat); m.position.set(x0, GY + 1, D + 3); m.castShadow = true; scene.add(m); }
  for (const [x0, n] of [[-6, 7], [Wd - 1, 7]]) { const g = geoOf(hedgeVox(n), { jitter: 0.06 }); const m = new THREE.Mesh(g.solid, solidMat); m.position.set(x0, GY + 1, D + 3); m.castShadow = true; scene.add(m); }

  // sky: moon + drifting clouds
  const moon = add(geoOf(moonVox(), { jitter: 0 }))[0]; moon.position.set(cx + 46, 92, -60);
  const clouds = []; for (let i = 0; i < 3; i++) { const g = geoOf(cloudVox(i + 2), { jitter: 0.03 }); const m = new THREE.Mesh(g.solid, solidMat); m.position.set(0, 66 + i * 12 + hash3(i, 1, 1) * 6, -45); m.scale.setScalar(1.3 + i * 0.25); scene.add(m); clouds.push({ m, x0: cx - 80 + i * 60, sp: 2.2 + i * 0.7 }); }

  // flag (waves)
  const fg = geoOf(flagVox(), { jitter: 0.03 }); const flag = new THREE.Mesh(fg.solid, solidMat); flag.position.set(cx + 1, top + 10, 4); flag.castShadow = true; flag.frustumCulled = false; scene.add(flag);
  const fBase = Float32Array.from(fg.solid.attributes.position.array); const fPos = fg.solid.attributes.position;

  // ---------- rooms: dark cells, lit instances ----------
  const N = LV * cols; const iw = cw - 1; const ih = H - 1;
  // fill order: left-to-right sweep with some per-cell jitter, so the lights ripple across the house
  const cells = []; for (let l = 0; l < LV; l++) for (let k = 0; k < cols; k++) cells.push({ l, k, key: to <= 30 ? Math.abs(k - Math.floor(cols / 2)) * 1.2 + hash3(l, k, 12) * 3 + (l >= 2 && l <= 4 && Math.abs(k - Math.floor(cols / 2)) < cols * 0.22 ? 14 : 0) - (l === 5 ? 3 : l === 3 ? 2 : 0) : k + (hash3(l, k, 11) - 0.5) * Math.max(2, cols * 0.2) + l * 0.15 });
  cells.sort((a, b) => a.key - b.key); const rank = new Int32Array(N); cells.forEach((c, i) => { c.r = i; });
  const mkInst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); return im; };
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const panelMat = new THREE.MeshBasicMaterial({ toneMapped: false }); const rugMat = new THREE.MeshBasicMaterial({ toneMapped: false }); const furnMat = new THREE.MeshStandardMaterial({ roughness: 0.8 }); disposables.push(panelMat, rugMat, furnMat);
  const panels = mkInst(box, panelMat, N), rugs = mkInst(box, rugMat, N), furn = mkInst(box, furnMat, N * 2);
  furn.castShadow = false;
  const info = cells.map((c) => { const hh = hash3(c.l, c.k, 3); const mid = Math.floor(cols / 2); const state = c.l === 3 ? ({ [mid - 1]: '#2fc254', [mid]: '#3f6bff', [mid + 1]: '#ee3d3a' })[c.k] : null; const col = state || pickLit(hh); const x0 = c.k * cw + 1, x1 = Math.min(c.k * cw + cw - 1, Wd - 2); const y0 = c.l * H + 1;
    const fc = ['#8a5a35', '#9c6a3c', '#7a4a2c', '#6b4a73', '#e8e0cc', '#7a3b3b'][Math.floor(hash3(c.l, c.k, 5) * 6)];
    const person = hash3(c.l, c.k, 8) < 0.28; const pc = ['#e8403a', '#3b82f6', '#3fbf4a', '#ff8a1f', '#9b6cf0'][Math.floor(hash3(c.l, c.k, 9) * 5)];
    return { c, col: new THREE.Color(col), x0, x1, y0, fc: new THREE.Color(fc), person, pc: new THREE.Color(pc), t: timeOf(c.r + 1) }; });
  const dummy = new THREE.Object3D(); const tmpC = new THREE.Color(); const white = new THREE.Color('#ffffff');
  const hideI = (m, i) => { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const setBox = (m, i, xa, xb, ya, yb, za, zb, s) => { dummy.position.set((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2); dummy.scale.set((xb - xa + 1) * s, (yb - ya + 1) * s, (zb - za + 1) * s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const litState = new Float32Array(N).fill(-1);
  function layoutRoom(i, k) {      // k: pop progress 0..1+ (overshoot)
    const r = info[i]; const s = Math.max(0.001, easeOutBack(clamp01(k)));
    const wx = r.x1 - r.x0 + 1;
    setBox(panels, i, r.x0, r.x1, r.y0, r.y0 + ih - 1, 1, 1, s);
    setBox(rugs, i, r.x0, r.x1, r.y0 - 0.25, r.y0 - 0.25, 3, D - 3, s);
    const sw = Math.max(1, Math.min(3, wx - 1));
    setBox(furn, 2 * i, r.x0, r.x0 + sw - 1, r.y0, r.y0 + 1, 4, 5, s);                   // sofa / table
    if (r.person) setBox(furn, 2 * i + 1, r.x1, r.x1, r.y0, r.y0 + 3, 7, 7, s); else setBox(furn, 2 * i + 1, r.x1, r.x1, r.y0, r.y0 + 2, 3, 3, s);   // person / lamp
  }
  const ci = new THREE.Color();
  function colourRoom(i, flash) {
    const r = info[i];
    tmpC.copy(r.col).lerp(white, flash * 0.85); panels.setColorAt(i, tmpC);
    tmpC.copy(r.col).multiplyScalar(0.7).lerp(white, flash * 0.5); rugs.setColorAt(i, tmpC);
    tmpC.copy(r.fc).lerp(white, flash * 0.4); furn.setColorAt(2 * i, tmpC);
    if (r.person) tmpC.copy(r.pc); else tmpC.set('#fff4c0'); furn.setColorAt(2 * i + 1, tmpC);
  }
  for (let i = 0; i < N; i++) { hideI(panels, i); hideI(rugs, i); hideI(furn, 2 * i); hideI(furn, 2 * i + 1); colourRoom(i, 0); }
  [panels, rugs, furn].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#8aa4ff', '#1a2438', 0.85));
  const key = new THREE.DirectionalLight('#c8d8ff', 1.7); key.position.set(cx - 70, 150, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -85, right: 85, top: 85, bottom: -50, near: 1, far: 420 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(cx, 20, 0); scene.add(key, key.target);
  const flood = new THREE.DirectionalLight('#ffe2b0', 1.05); flood.position.set(cx + 20, 20, 120); flood.target.position.set(cx, 30, 0); scene.add(flood, flood.target);

  // ---------- overlay fx: chimney smoke, fireworks, window glints ----------
  const bD = new THREE.Object3D();
  const NSM = hv.chim.length * 4; const smoke = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#9aa6c8', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }), NSM); smoke.frustumCulled = false; scene.add(smoke); disposables.push(smoke.material);
  const FW = 3, FN = 36; const fwCols = ['#ff5a5a', '#ffffff', '#6a8cff']; const fws = [];
  for (let b = 0; b < FW; b++) { const m = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: fwCols[b], transparent: true, opacity: 1, toneMapped: false }), FN); m.frustumCulled = false; ov.add(m); disposables.push(m.material); fws.push(m); }
  const fwPos = [[cx - 46, top + 14, 0.0], [cx + 46, top + 18, 0.12], [cx + 40, top + 4, 0.26]];
  const target = new THREE.Vector3(cx, 24, 0);
  const hh = VW / aspect / 2;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.3, 1).normalize();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(cx - 2.5 + 5 * k, 30 - 1.0 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.0 + 0.04 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.5, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.5; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.8; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const plane = new THREE.PlaneGeometry(1, 1); disposables.push(plane);
  const haloMat = new THREE.MeshBasicMaterial({ map: gTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: lite ? 0.0 : 0.34 - 0.25 * clamp01(to / 90) }); disposables.push(haloMat);
  const halos = new THREE.InstancedMesh(plane, haloMat, N); halos.frustumCulled = false; halos.renderOrder = 2; ov.add(halos);
  const beaconMat = new THREE.MeshBasicMaterial({ map: gTex, color: '#ffd27a', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }); disposables.push(beaconMat);
  const beacon = new THREE.Mesh(plane, beaconMat); beacon.renderOrder = 3; ov.add(beacon);
  const lastRoom = info.find((r) => r.c.r === Math.max(0, to - 1));
  for (let i = 0; i < N; i++) hideI(halos, i); halos.setColorAt(0, white); halos.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const POP = 0.2; let lastCnt = -1;
  function update(t) {
    place(t);
    const cf = cntAt(t); const cnt = Math.round(cf);
    // rooms: lit when the displayed count has reached their number; pop with overshoot + white flash
    let dirty = false;
    for (let i = 0; i < N; i++) { const r = info[i]; const k = r.c.r < cnt ? (t - r.t) / POP : -1;
      const st = k < 0 ? -1 : Math.min(1.6, k);
      if (st !== litState[i] && !(litState[i] >= 1.6 && st >= 1.6)) { litState[i] = st; dirty = true;
        if (st < 0) { hideI(panels, i); hideI(rugs, i); hideI(furn, 2 * i); hideI(furn, 2 * i + 1); hideI(halos, i); } else { { const r = info[i]; const wx = r.x1 - r.x0 + 1; dummy.position.set((r.x0 + r.x1) / 2, r.y0 + ih / 2 - 0.5, 14); const hs = Math.max(0.001, easeOutBack(clamp01(st))); dummy.scale.set((wx + 3) * hs * 1.5, (ih + 2) * hs * 1.25, 1); dummy.updateMatrix(); halos.setMatrixAt(i, dummy.matrix); halos.setColorAt(i, tmpC.copy(r.col).multiplyScalar(0.8)); } layoutRoom(i, st); colourRoom(i, st < 1 ? (1 - st) : Math.max(0, 0.3 * (1 - (st - 1) / 0.6))); } } }
    if (dirty) { halos.instanceMatrix.needsUpdate = true; halos.instanceColor.needsUpdate = true; [panels, rugs, furn].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); }
    // flag wave
    { const a = fPos.array; const ph = t * 7; for (let i = 0; i < a.length; i += 3) { const x = fBase[i]; const u = Math.max(0, x / 15); a[i + 2] = fBase[i + 2] + Math.sin(ph - x * 0.7) * 1.3 * u; a[i + 1] = fBase[i + 1] + Math.sin(ph * 0.8 - x * 0.5) * 0.35 * u; } fPos.needsUpdate = true; }
    // clouds
    for (const c of clouds) c.m.position.x = c.x0 + c.sp * t;
    // smoke from the chimneys (28 fireplaces!)
    for (let j = 0; j < hv.chim.length; j++) for (let p = 0; p < 4; p++) { const ph = (t * 0.55 + p / 4 + hash3(j, 1, 2)) % 1; bD.position.set(hv.chim[j] + 1 + ph * 6 + Math.sin(ph * 6 + j) * 0.8, top + 9 + ph * 14, 3); bD.scale.setScalar((0.8 + 1.8 * ph) * (1 - 0.0)); bD.updateMatrix(); smoke.setMatrixAt(j * 4 + p, bD.matrix); }
    smoke.instanceMatrix.needsUpdate = true; smoke.material.opacity = 0.34 * (1 - seg(t, 3.2, 3.5));
    // fireworks when the count lands
    fws.forEach((m, b) => { const k = (t - c1 - fwPos[b][2]) / 0.95; for (let i = 0; i < FN; i++) { if (k > 0 && k < 1) { const a = i * 2.399 + b, e = 1 - (1 - k) ** 3, rr = (4 + 15 * e) * (0.6 + 0.4 * hash3(i, b, 8));
          bD.position.set(fwPos[b][0] + Math.cos(a) * rr, fwPos[b][1] + Math.sin(a) * rr * 0.9 - 7 * k * k, 30); bD.scale.setScalar((i % 4 === 0 ? 2.0 : 1.4) * (1 - k) ** 0.6 * 1.2); } else bD.scale.setScalar(0); bD.updateMatrix(); m.setMatrixAt(i, bD.matrix); }
      m.instanceMatrix.needsUpdate = true; });
    { const k = (t - c1) / 0.9; if (lastRoom && k > 0 && k < 1) { const wx = lastRoom.x1 - lastRoom.x0 + 1; beacon.position.set((lastRoom.x0 + lastRoom.x1) / 2, lastRoom.y0 + ih / 2 - 0.5, 15); const e = 1 - (1 - k) ** 2; beacon.scale.set((wx + 6) * (1 + 3 * e), (ih + 4) * (1 + 2 * e), 1); beaconMat.opacity = 0.9 * (1 - k) * (to <= 40 ? 1.2 : 0.8); } else beaconMat.opacity = 0; }
    const ts = t - c1;
    lastCnt = cnt;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
