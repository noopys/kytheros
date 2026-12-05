// Dec 3 (Kytheros Day 24) Q5 answer animation: "Louvre Pyramid glazing" (How many glass panes make up the Louvre Pyramid in Paris?).
// Dusk in the Cour Napoléon: the Louvre's cream-stone palace (mansard slate roofs, dormers, lit windows) behind, the Eiffel Tower hazy in the far
// distance, a skeletal steel pyramid (I. M. Pei's rhombus lattice) standing in its pool with three little satellite pyramids. The count is panes:
// glass panes fly in and click into the frame from the bottom row up, each with a bright flash, and the whole pyramid fills and glows on the guess
// while a tourist's phone flashes. Pane fill is a fraction of the (fixed) lattice, always completing on the guess, so nothing hints at the real total.
// Count UP from 0; plays for any guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'PANES';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- the glass pyramid (rhombus lattice) ----------------
// Face f has apex A and base corners B1,B2; P(a,b) = A + a(B1-A) + b(B2-A). Cells (i,j) of an n x n oblique grid: rhombi where i+j <= n-2, triangles where i+j = n-1.
function pyramidParts(half, H, n) {
  const A = new THREE.Vector3(0, H, 0); const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * half, 0, z * half));
  const panes = []; const rods = [];
  for (let f = 0; f < 4; f++) {
    const B1 = C[f], B2 = C[(f + 1) % 4]; const P = (a, b) => A.clone().addScaledVector(B1.clone().sub(A), a).addScaledVector(B2.clone().sub(A), b);
    const nrm = B2.clone().sub(B1).cross(A.clone().sub(B1)).normalize();
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      const q = i + j === n - 1 ? [P(i / n, j / n), P((i + 1) / n, j / n), P(i / n, (j + 1) / n), P(i / n, (j + 1) / n)] : [P(i / n, j / n), P((i + 1) / n, j / n), P((i + 1) / n, (j + 1) / n), P(i / n, (j + 1) / n)];
      const cen = q.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(0.25); panes.push({ q, cen, nrm, f });
    }
    for (let i = 0; i <= n; i++) { rods.push([P(i / n, 0), P(i / n, 1 - i / n)]); rods.push([P(0, i / n), P(1 - i / n, i / n)]); }
  }
  // fill order: bottom row first; a little per-pane jitter so rows ripple
  panes.forEach((p, k) => { p.ord = p.cen.y + (hash3(k, 7, 1) - 0.5) * H * 0.07; }); const order = panes.map((_, k) => k).sort((a, b) => panes[a].ord - panes[b].ord);
  order.forEach((k, r) => { panes[k].rank = r; });
  return { panes, rods, count: panes.length };
}
function rodGeometry(rods, r) {
  const gs = rods.map(([a, b]) => { const d = b.clone().sub(a); const len = d.length(); const g = new THREE.BoxGeometry(len + r, r, r); const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); return g; });
  const g = mergeGeometries(gs); gs.forEach((x) => x.dispose()); return g;
}

// ---------------- voxel models ----------------
const STONE = ['#e2d3ae', '#d9c9a3', '#d3c298'];
function palaceVox() {   // faces +z; x -74..74, y 0.. ; wall z 0..4
  const v = new Vox(); const X0 = -74, X1 = 74; const pav = [-62, -31, 0, 31, 62];
  const inPav = (x) => pav.some((p) => Math.abs(x - p) <= 9);
  const dist = (x) => Math.min(...pav.map((p) => Math.abs(x - p)));
  for (let x = X0; x <= X1; x++) {
    const pv = inPav(x); const zf = pv ? -3 : 0; const wallTop = pv ? 22 : 17;
    for (let y = 0; y <= wallTop; y++) for (let z = zf; z <= 6; z++) {
      const band = (y === 0 || y === 1) ? '#b9a67c' : (y === 10 || y === 11 || y === wallTop) ? '#efe4c4' : STONE[Math.floor(hash3(x >> 1, y >> 1, 4) * 3)];
      v.set(x, y, z, band);
    }
    // windows (two floors), skipped on the pavilion centre
    const wx = ((x % 4) + 4) % 4; const col = Math.floor((x - X0) / 4);
    if (wx < 2) { for (const [y0, y1] of [[3, 8], [13, pv ? 19 : 16]]) { if (y1 > wallTop - 1) continue;
      const lit = hash3(col, y0, 6) > 0.18; for (let y = y0; y <= y1; y++) v.set(x, y, zf, lit ? (y > y1 - 1 ? '#ffe39a' : '#ffc860') : '#34405e', lit); } }
    // mansard roof: steep slate, stepping back from the front face
    const rt = pv ? 14 : 8; for (let k = 0; k < rt; k++) { const y = wallTop + 1 + k; const zs = zf + Math.round(k * (pv ? 0.35 : 0.55)); for (let z = zs; z <= 8; z++) v.set(x, y, z, k === rt - 1 ? '#8d9bb8' : (k % 2 ? '#56648a' : '#4c5a7e')); }
    // dormers
    if (!pv && ((x - X0) % 10 === 5)) { for (let y = 0; y < 4; y++) { const dz = zf + Math.round((y + 1) * 0.55) - 1; for (let dx = -1; dx <= 1; dx++) for (let zz = dz; zz <= dz + 1; zz++) v.set(x + dx, wallTop + 2 + y, zz, y < 3 ? '#d9c9a3' : '#8d9bb8'); if (y === 1 || y === 2) v.set(x, wallTop + 2 + y, dz - 1, '#ffc860', true); } }
  }
  // pavilion pediments + chimneys
  for (const p of pav) { for (let k = 0; k < 4; k++) for (let dx = -k; dx <= k; dx++) v.set(p + dx, 23 + 3 - k, 6 - 1, '#efe4c4'); for (let y = 23; y <= 25; y++) for (let dz = 0; dz < 2; dz++) v.set(p, y, 6, '#efe4c4'); for (const [dx, dy] of [[-6, 0], [6, 0]]) for (let y = 0; y < 5; y++) v.box(p + dx, 36 + y - 8 + dy, 6, p + dx + 1, 36 + y - 8 + dy, 7, '#8a6a58'); }
  for (let x = -70; x <= 70; x += 14) if (!inPav(x) && dist(x) > 12) for (let y = 0; y < 5; y++) v.box(x, 26 + y, 5, x + 1, 26 + y, 6, '#8a6a58');
  const f = new Vox(); for (const e of v.m.values()) f.set(e.x, e.y, 8 - e.z, e.hex, e.glow);
  return f;
}
function eiffelVox() {   // faces +z; centre x=0, base y=0, height ~64
  const v = new Vox(); const C = '#3b4678';
  for (let y = 0; y <= 64; y++) { const t = y / 64; const w = Math.round(1 + 12 * (1 - t) ** 2.2); const thick = Math.max(1, Math.round(1 + 2 * (1 - t)));
    for (let s = -1; s <= 1; s += 2) for (let k = 0; k < thick; k++) { const x = s * (w + k); if (y < 14 && Math.abs(x) > 1 && (y > 5 && y < 12) && Math.abs(Math.abs(x) - 0) < 0) continue; v.set(x, y, 0, C); }
    if (y % 8 === 7) v.box(-w, y, 0, w, y, 0, C);   // platforms and cross-bracing
    if (y > 12 && y % 3 === 0) { const k = Math.round(w * ((y % 6) ? 1 : -1)); v.set(k, y, 0, C); v.set(-k, y, 0, C); } }
  for (let y = 0; y <= 5; y++) for (let x = -13; x <= 13; x++) { if (Math.abs(x) > 9 - y * 0.5 || y < 1) v.set(x, y, 0, C); else if (y >= 5) v.set(x, y, 0, C); }
  v.box(-1, 65, 0, 1, 70, 0, C); v.set(0, 71, 0, '#ffd88a', true);
  return v;
}
function personVox(shirt, pants, hair, skin = '#f0b98a', opt = {}) {   // faces +z, feet y=0
  const v = new Vox(); v.box(-1, 0, 0, -1, 3, 0, pants); v.box(1, 0, 0, 1, 3, 0, pants); v.box(-1, 4, 0, 1, 4, 0, pants);
  v.box(-1, 5, 0, 1, 8, 0, shirt); v.box(-2, 5, 0, -2, 7, 0, shirt); v.box(2, 5, 0, 2, 7, 0, shirt); v.set(-2, 4, 0, skin); v.set(2, 4, 0, skin);
  v.box(-1, 9, 0, 1, 11, 0, skin); v.box(-1, 12, 0, 1, 12, 0, hair); v.set(-2, 11, 0, hair); v.set(2, 11, 0, hair); v.box(-1, 12, -1, 1, 12, -1, hair); v.set(-1, 10, 1, hair, false); v.set(1, 10, 1, hair, false);
  if (opt.hat) v.box(-2, 12, -1, 2, 13, 1, opt.hat);
  if (opt.phone) { v.box(2, 8, 0, 2, 11, 0, shirt); v.box(2, 11, 1, 3, 13, 1, '#1b2030'); v.set(3, 12, 1, '#9fe8ff', true); }
  if (opt.long) v.box(-2, 7, -1, 2, 11, -1, hair);
  return v;
}
function lampVox() { const v = new Vox(); v.box(0, 0, 0, 0, 9, 0, '#2c3248'); v.box(-1, 10, -1, 1, 12, 1, '#ffe7a8', true); v.box(-1, 13, -1, 1, 13, 1, '#2c3248'); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

const HALF = 15, PH = 18.3, NG = 12;
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const progAt = (t) => 1 - (1 - smooth(seg(t, c0 - 0.15, c1))) ** 1.5;
  const cntAt = (t) => from + (to - from) * progAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  const cam0 = new THREE.Group();
  // dusk sky: navy zenith to a warm Paris horizon
  const bgTex = gradTex([[0, '#070d2a'], [0.28, '#16276a'], [0.42, '#4a4a92'], [0.5, '#c2658a'], [0.57, '#f2a46a'], [1, '#f2a46a']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(260, 100), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bg.renderOrder = -10; bg.position.set(0, 10, -1000); cam0.add(bg); scene.add(cam0); disposables.push(bg.geometry, bg.material);
  // distant Eiffel Tower + hazy Paris roofline
  const eiffel = objOf(geoOf(eiffelVox(), { jitter: 0.03, scale: 1.1 }), glowMat, false); eiffel.children[0].material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(eiffel.children[0].material);
  eiffel.scale.setScalar(0.3); eiffel.position.set(-20, -22, -150); scene.add(eiffel);
  // the palace
  const palaceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: '#a7a4c4' }); disposables.push(palaceMat);
  const palace = objOf(geoOf(palaceVox(), { jitter: 0.04 }), palaceMat); palace.scale.setScalar(0.62); palace.position.set(0, 0, -34); scene.add(palace);
  // ground: pavers + pool
  const gv = new Vox(); for (let x = -90; x <= 90; x++) for (let z = -34; z <= 100; z++) { const pool = Math.abs(x) <= 23 && Math.abs(z - 22) <= 23; const edge = pool && (Math.abs(x) >= 22 || Math.abs(z - 22) >= 22);
    gv.set(x, -1, z, pool ? (edge ? '#b3aaa0' : (hash3(x >> 1, z >> 1, 3) > 0.5 ? '#5f93c8' : '#5388bf')) : ((x + z) % 8 === 0 || (x - z) % 8 === 0 ? '#7d7a82' : (hash3(x >> 2, z >> 2, 1) > 0.5 ? '#97939a' : '#8f8b94'))); }
  const ground = objOf(geoOf(gv, { jitter: 0.03 })); scene.add(ground);
  // pyramids
  const big = pyramidParts(HALF, PH, NG); const small = pyramidParts(3.4, 4.2, 4);
  const paneMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, metalness: 0.25, side: THREE.DoubleSide, depthWrite: false, emissive: '#6fdcff', emissiveIntensity: 0.28 }); disposables.push(paneMat);
  const rodMat = new THREE.MeshStandardMaterial({ color: '#dde5ef', roughness: 0.35, metalness: 0.7 }); disposables.push(rodMat);
  const mkPane = (P) => { const N = P.panes.length; const pos = new Float32Array(N * 12), col = new Float32Array(N * 16), idx = []; for (let k = 0; k < N; k++) { idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(idx); const nm = new Float32Array(N * 12); P.panes.forEach((p, k) => { for (let v = 0; v < 4; v++) nm.set([p.nrm.x, p.nrm.y, p.nrm.z], (k * 4 + v) * 3); }); g.setAttribute('normal', new THREE.BufferAttribute(nm, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, PH / 2, 0), 40); disposables.push(g);
    const m = new THREE.Mesh(g, paneMat); m.frustumCulled = false; return m; };
  const setPanes = (P, mesh_, pr, flash) => { const pos = mesh_.geometry.attributes.position, col = mesh_.geometry.attributes.color; const N = P.panes.length; const w = 7 / N;
    for (let k = 0; k < N; k++) { const p = P.panes[k]; const s = smooth(clamp01((pr * (1 + w) - p.rank / N) / w)); const fl = s > 0 && s < 1 ? 1 : 0;
      const sc = 0.2 + 0.78 * s, off = (1 - s) * (1 - s) * 5; for (let v = 0; v < 4; v++) { const q = p.q[v]; const x = p.cen.x + (q.x - p.cen.x) * sc + p.nrm.x * off * -1, y = p.cen.y + (q.y - p.cen.y) * sc - p.nrm.y * off + (1 - s) * 1.2, z = p.cen.z + (q.z - p.cen.z) * sc - p.nrm.z * off;
        pos.setXYZ(k * 4 + v, x, y, z); const h = hash3(k, 3, 8); const a = s <= 0 ? 0 : 0.2 + 0.2 * s + 0.5 * fl * (1 - s * 0.3); const wcol = fl ? 1 : 0; col.setXYZ(k * 4 + v, 0.55 + 0.3 * h + 0.15 * wcol, 0.85 + 0.1 * h + 0.1 * wcol, 1);  col.setW(k * 4 + v, a); } }
    pos.needsUpdate = true; col.needsUpdate = true; void flash; };
  const bigPane = mkPane(big); const bigRods = new THREE.Mesh(rodGeometry(big.rods, 0.34), rodMat); bigRods.castShadow = true; disposables.push(bigRods.geometry);
  const bigG = new THREE.Group(); bigG.add(bigRods, bigPane); bigG.position.set(0, 0, 22); bigG.rotation.y = 0.56; scene.add(bigG);
  const smalls = [[-30, 40, 0.2], [30, 40, -0.2], [0, 52, 0.4]].map(([x, z, ry]) => { const g = new THREE.Group(); const pn = mkPane(small); const rd = new THREE.Mesh(rodGeometry(small.rods, 0.2), rodMat); disposables.push(rd.geometry); g.add(rd, pn); g.position.set(x, 0, z); g.rotation.y = ry + 0.56; scene.add(g); return { g, pn }; });
  // tourists
  const folks = [[-9, 46, '#e2573d', '#2c3e6a', '#2a1c14', 0, { phone: true }], [-6, 47, '#3da0e0', '#d9d4c8', '#d8b04a', 0, { long: true }], [9, 45, '#f0c23a', '#2a2f48', '#1c1410', 0, { hat: '#d8322c' }], [13, 48, '#7a4cc4', '#2a2f48', '#6b3a22', 0, {}], [-20, 36, '#2fb89a', '#3a3e55', '#1c1410', 0, {}], [23, 33, '#e8e2d6', '#2c3e6a', '#a0522d', 0, { phone: true }]]
    .map(([x, z, sh, pa, ha, ry, o], i) => { const p = objOf(geoOf(personVox(sh, pa, ha, i % 3 === 2 ? '#a9714b' : '#f0b98a', o), { jitter: 0.04 })); p.scale.setScalar(0.62); p.position.set(x, 0, z); p.rotation.y = ry; scene.add(p); return { p, x, z }; });
  // lamps
  const lamps = [[-36, 30], [36, 30], [-36, 8], [36, 8]].map(([x, z]) => { const l = objOf(geoOf(lampVox(), { jitter: 0.02 })); l.scale.setScalar(0.62); l.position.set(x, 0, z); scene.add(l); return l; });

  // ---------- light: warm dusk key, cool fill, glowing pyramid ----------
  scene.add(new THREE.HemisphereLight('#8fa6e8', '#3a3a5c', 0.85));
  const key = new THREE.DirectionalLight('#ffd2a0', 2.1); key.position.set(-60, 55, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 50, bottom: -50, near: 1, far: 300 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, 0, 20); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff9ec0', 0.7); rim.position.set(50, 30, -50); scene.add(rim);
  const inner = new THREE.PointLight('#fff0c0', 0, 90, 1.6); inner.position.set(0, 7, 22); scene.add(inner);

  // ---------- overlay: sparkles, stars, flash ----------
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const mkPoints = (n, size, color, opacity, target = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NST = lite ? 30 : 60; const stars = mkPoints(NST, 0.9, '#ffffff', 0.85, scene); const stD = Array.from({ length: NST }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 220, y: 28 + hash3(i, 2, 9) * 70, ph: hash3(i, 3, 9) * 6.28 }));
  const glints = mkPoints(36, 3.4, '#ffffff', 0.9, scene); const glD = Array.from({ length: 36 }, (_, i) => ({ k: Math.floor(hash3(i, 4, 2) * big.count), ph: hash3(i, 5, 2) * 6.28 }));
  const aura = mkPoints(1, 70, '#ffd990', 0, scene); const apex = mkPoints(1, 16, '#fff6d0', 0, scene); const lampGl = mkPoints(4 + 5, 6, '#ffd890', 0.7, scene); const phoneFl = mkPoints(2, 14, '#ffffff', 0, scene);

  // ---------- camera: slow push toward the pyramid ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.1, 0.2, 1).normalize(); const target = new THREE.Vector3(0, 15, 22);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const q = new THREE.Vector3();
  function update(t) {
    const pr = to > 0 || from > 0 ? progAt(t) : progAt(t); const cf = cntAt(t), cnt = Math.round(cf); const ts = t - c1;
    setPanes(big, bigPane, pr, 1); smalls.forEach((s) => setPanes(small, s.pn, clamp01(pr * 2.2 - 0.1), 1));
    const done = smooth(seg(t, c1 - 0.15, c1 + 0.25));
    inner.intensity = 70 * smooth(pr) * (0.7 + 0.3 * done); paneMat.emissiveIntensity = 0.28 + 0.8 * done + 0.12 * Math.sin(t * 6) * done;
    // camera
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam0.position.copy(cam.position); cam0.quaternion.copy(cam.quaternion); cam.zoom = 1.5 + 0.1 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    // tourists bob; phones raise on the finish
    folks.forEach((f, i) => { f.p.position.y = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 0.25 * (pr < 0.999 ? 1 : 0.2); });
    { const a = stars.geometry.attributes.position; stD.forEach((s, i) => a.setXYZ(i, s.x, s.y + 8, -230 + 0.01 * Math.sin(t * 3 + s.ph))); a.needsUpdate = true; stars.material.opacity = 0.85; }
    // glints on the glass once it's fully paned
    { const a = glints.geometry.attributes.position; glD.forEach((g, i) => { const p = big.panes[g.k]; q.copy(p.cen).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.56).add(bigG.position); a.setXYZ(i, q.x, q.y, q.z + 5); }); a.needsUpdate = true;
      glints.material.opacity = 0.9 * done * (0.5 + 0.5 * Math.sin(t * 9)) ** 2; }
    { const a = aura.geometry.attributes.position; a.setXYZ(0, 0, 8, 26); a.needsUpdate = true; aura.material.opacity = 0.38 * smooth(pr) * (0.55 + 0.45 * done); }
    { const a = apex.geometry.attributes.position; a.setXYZ(0, 0, PH + 1, 23); a.needsUpdate = true; apex.material.opacity = Math.max(0, 0.9 * Math.exp(-5 * Math.max(0, ts - 0.05))) * (t >= c1 - 0.05 ? 1 : 0); apex.material.size = (10 + 40 * seg(t, c1 - 0.05, c1 + 0.35)) * pxPerUnit; }
    { const a = lampGl.geometry.attributes.position; [[-36, 30], [36, 30], [-36, 8], [36, 8]].forEach(([x, z], i) => a.setXYZ(i, x, 8.5, z)); for (let i = 0; i < 5; i++) a.setXYZ(4 + i, 0, -999, 0); a.needsUpdate = true; }
    { const a = phoneFl.geometry.attributes.position; a.setXYZ(0, -9 + 1.6, 8.6, 47.5); a.setXYZ(1, 23 + 1.6, 8.4, 34.5); a.needsUpdate = true; phoneFl.material.opacity = Math.max(0, Math.exp(-14 * Math.max(0, ts - 0.1 + 0.0))) * (ts > 0.1 ? 1 : 0) + (ts > 0.62 && ts < 0.74 ? 0.8 : 0); }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
