// Nov 25 (Kytheros Day 16) answer animation: "Egg hatch" (How many days does it take a fertile chicken egg to hatch?).
// A brown egg sits in a straw nest under a heat lamp in a night coop while a hen watches. A tear-off calendar behind flips one page per
// counted day (pages flutter down into a pile), the egg warms, wobbles and cracks IN PROPORTION to the player's number (progress = count / guess,
// never an absolute day), and the count stops with the shell cap popping off: a chick bursts out, its egg tooth glinting. Built to the PLAYER'S guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
const backOut = (k, c1 = 2.2) => { const c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
export const UNIT = 'DAYS';
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.7, outStart: 3.32 };
const MAXN = 400;

// ---------------------------------------------------------------- models (all local to this scene)
const SH = { out: '#cb8a4d', outL: '#d29656', outD: '#9a5a28', in: '#f6e6c6' };
const radAt = (y) => { const u = (y - 11) / 11.5; return Math.abs(u) >= 1 ? 0 : 8.2 * Math.sqrt(1 - u * u) * (1 - 0.1 * u); };
const insideEgg = (x, y, z) => y >= 0 && y <= 22 && x * x + z * z <= radAt(y) ** 2;
const cutY = (x, z) => { const k = ((Math.atan2(z, x) / (Math.PI * 2) * 7) % 1 + 1) % 1; return 12 + Math.round((1 - Math.abs(2 * k - 1)) * 3); };
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function eggParts() {
  const base = new Vox(), cap = new Vox(); const outerSet = new Set(); const K = (x, y, z) => `${x},${y},${z}`;
  const isOuter = (x, y, z) => N6.some(([a, b, c]) => !insideEgg(x + a, y + b, z + c));
  for (let x = -10; x <= 10; x++) for (let y = 0; y <= 22; y++) for (let z = -10; z <= 10; z++) {
    if (!insideEgg(x, y, z)) continue; const o = isOuter(x, y, z); let col;
    if (o) { outerSet.add(K(x, y, z)); col = hash3(x, y, z) < 0.06 ? SH.outD : y > 17 ? SH.outL : SH.out; }
    else if (N6.some(([a, b, c]) => isOuter(x + a, y + b, z + c))) col = SH.in; else continue;
    (y >= cutY(x, z) ? cap : base).set(x, y, z, col);
  }
  // crack path: the top rim of the base (the future split), nearest the camera first, plus a few short branches running down
  const ring = [];
  for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const y = cutY(x, z) - 1; if (outerSet.has(K(x, y, z)) && base.has(x, y, z)) { const ang = Math.abs(Math.atan2(x, z)); if (ang < 1.9) ring.push({ x, y, z, ord: ang }); } }
  ring.sort((a, b) => a.ord - b.ord);
  const cracks = ring.slice(); const seen = new Set(ring.map((c) => K(c.x, c.y, c.z)));
  ring.forEach((c, i) => { if (i % 5 !== 2) return; let { x, y, z } = c; const len = 3 + (i % 3); for (let d = 1; d <= len; d++) { y -= 1; if (d % 2 === 0) x += (i % 2 ? 1 : -1); const kk = K(x, y, z); if (!outerSet.has(kk) || seen.has(kk)) break; seen.add(kk); cracks.push({ x, y, z, ord: c.ord + d * 0.05 }); } });
  cracks.sort((a, b) => a.ord - b.ord);
  return { base, cap, cracks, ring0: ring[0] };
}
function chickVox() {
  const v = new Vox(); const Y = '#ffd23f', YL = '#ffe680', YD = '#f5b920', OR = '#ff9a1f';
  const ball = (cx, cy, cz, r, f) => { for (let x = -7; x <= 7; x++) for (let y = -2; y <= 8; y++) for (let z = -7; z <= 7; z++) { if (x * x + y * y + z * z > r * r) continue; v.set(cx + x, cy + y, cz + z, f(cx + x, cy + y, cz + z)); } };
  ball(0, 8, 0, 5.2, (x, y, z) => (z > 3 && y < 9 ? YL : y > 11 ? Y : Math.abs(x) > 4 ? YD : Y));
  ball(0, 14.5, 0.5, 3.6, (x, y, z) => (y > 16 && hash3(x, y, z) < 0.35 ? YL : Y));
  v.set(2, 15, 4, '#17122b'); v.set(-2, 15, 4, '#17122b'); v.set(3, 14, 3, '#ff9a8a'); v.set(-3, 14, 3, '#ff9a8a');
  v.set(0, 14, 4, OR); v.set(0, 14, 5, OR); v.set(0, 13, 4, '#e07a10'); v.set(0, 15, 5, '#ffffff');   // beak + the little white egg tooth on the tip of the upper beak
  v.set(0, 18, 0, YD); v.set(0, 19, 0, YD); v.set(1, 18, -1, YD);
  v.box(-5, 8, 0, -5, 10, 2, YD); v.box(5, 8, 0, 5, 10, 2, YD);
  v.box(-2, 2, 0, -2, 3, 1, OR); v.box(2, 2, 0, 2, 3, 1, OR); return v;
}
// hen faces -x (so her visible flank is +z); local origin = bottom centre between her feet; head is a separate pivot at (-6, 12, 0)
function henBody() {
  const v = new Vox(); const W = '#fbfbf6', WD = '#e4e1d4', WW = '#f0eee2', OR = '#e89a2a';
  for (let x = -11; x <= 11; x++) for (let y = 4; y <= 17; y++) for (let z = -8; z <= 8; z++) { const d = ((x + 0.5) / 9.8) ** 2 + ((y - 10.5) / 6.2) ** 2 + (z / 6.4) ** 2; if (d > 1) continue; v.set(-x, y, z, y < 7 ? WD : hash3(x, y, z) < 0.07 ? WW : W); }
  for (let k = 0; k < 7; k++) { v.box(10 + (k > 3 ? 1 : 0), 12 + k, -2, 11 + (k > 3 ? 1 : 0), 12 + k, 2, k > 4 ? '#d6d2c0' : W); }
  v.box(11, 11, -3, 12, 12, 3, WD);
  for (let x = -5; x <= 5; x++) for (let y = 8; y <= 13; y++) { const d = (x / 5.4) ** 2 + ((y - 10.2) / 3.2) ** 2; if (d > 1) continue; v.set(-x + 1, y, 7, d > 0.62 ? '#cfcbb8' : y < 10 ? '#eceae0' : '#f4f2e8'); }
  v.box(-1, 0, 2, -1, 3, 2, OR); v.box(-1, 0, -2, -1, 3, -2, OR); v.box(-3, 0, 2, -1, 0, 2, OR); v.box(-3, 0, -2, -1, 0, -2, OR); v.box(-3, 1, 2, -3, 1, 2, OR);
  return v;
}
function henHeadFixed() {
  const v = new Vox(); const W = '#fbfbf6', R = '#d8322c';
  v.box(-8, 12, -2, -5, 17, 2, W);
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) { if (x * x + y * y + z * z > 12.5) continue; v.set(-9 + x, 19 + y, z, W); }
  v.box(-13, 18, 0, -12, 18, 0, '#ffb020'); v.box(-13, 19, 0, -12, 19, 0, '#ff9a1f'); v.set(-14, 18, 0, '#ffb020');
  v.set(-9, 23, 0, R); v.set(-9, 24, 0, R); v.set(-8, 23, 0, R); v.set(-10, 23, 0, R); v.set(-8, 24, 0, R); v.set(-10, 22, 0, R); v.set(-9, 22, 0, R); v.set(-11, 22, 0, R);
  v.set(-12, 16, 0, R); v.set(-12, 15, 0, R); v.set(-11, 16, 0, R);
  v.set(-11, 20, 3, '#17122b'); v.set(-11, 20, -3, '#17122b'); v.set(-10, 17, 3, R); v.set(-10, 17, -3, R);
  return v;
}
function nestVox() {
  const v = new Vox(); const C = ['#e8c46a', '#c9972e', '#f2d890', '#b5801e', '#dcae4a'];
  for (let x = -15; x <= 15; x++) for (let z = -15; z <= 15; z++) { const d = Math.hypot(x, z); if (d > 14.5) continue; const hgt = d > 10 ? 2 + (d > 12.5 ? 0 : 1) + (hash3(x, 5, z) < 0.3 ? 1 : 0) : 1;
    for (let y = 0; y < hgt; y++) v.set(x, y, z, C[Math.floor(hash3(x, y, z) * 5)]); }
  for (let i = 0; i < 46; i++) { const a = hash3(i, 1, 9) * 6.283, d = 11 + hash3(i, 2, 9) * 3.5; const x = Math.cos(a) * d, z = Math.sin(a) * d; const a2 = a + (hash3(i, 3, 9) - 0.5) * 1.6; v.line([x, 3, z], [x + Math.cos(a2) * 4, 3 + (i % 3), z + Math.sin(a2) * 4], C[i % 5]); }
  return v;
}
function lampVox() {
  const v = new Vox(); const R = '#d8322c', RL = '#ef5a50', RD = '#9c1e1a';
  for (let x = -8; x <= 8; x++) for (let y = 0; y <= 7; y++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z, y * 1.15); if (d > 8.2 || d < 6.2 - 0.1 && y < 6) { if (!(d <= 8.2 && d >= 6.0)) continue; } if (y < 0) continue; v.set(x, y + 3, z, y > 5 ? RL : y < 1 ? RD : R); }
  v.box(-1, 11, -1, 1, 13, 1, '#9aa0b4'); v.box(0, 14, 0, 0, 60, 0, '#3a3347');
  const b = new Vox(); b.box(-2, 0, -2, 2, 3, 2, '#fff2b0', true); b.box(-1, -1, -1, 1, -1, 1, '#fff7d0', true); return { shade: v, bulb: b };
}
function wallVox(FYw) {
  const v = new Vox(); const B = ['#54362a', '#4a2e22', '#5c3b2c', '#473024']; const wx0 = -32, wx1 = 32, H = 52;
  const inWin = (x, y) => x >= 7 && x <= 16 && y >= 17 && y <= 30;
  for (let x = wx0; x <= wx1; x++) for (let y = 0; y <= H; y++) {
    const px = Math.floor((x - wx0) / 4), seam = (x - wx0) % 4 === 3; if (inWin(x, y)) continue;
    const frame = (x >= 6 && x <= 17 && y >= 16 && y <= 31) ; let c = frame ? '#a8703c' : seam ? '#2e1d16' : B[Math.floor(hash3(px, 3, 1) * 4)];
    if (!frame && !seam && hash3(x, y, 7) < 0.05) c = '#3c261c'; if (!frame && y === 12) c = '#2e1d16';
    for (let z = 0; z <= 1; z++) v.set(x, y, z, c);
  }
  for (let y = 17; y <= 30; y++) { v.set(11, y, 1, '#a8703c'); v.set(11, y, 0, '#a8703c'); v.set(12, y, 1, '#a8703c'); }
  for (let x = 7; x <= 16; x++) { v.set(x, 23, 1, '#a8703c'); v.set(x, 24, 1, '#a8703c'); v.set(x, 23, 0, '#a8703c'); }
  v.box(5, 15, 1, 18, 15, 3, '#c98a50');                                  // sill
  return v;
}
function floorVox() {
  const v = new Vox(); const B = ['#9a6a3a', '#8c5f33', '#a8743f', '#85592f'];
  for (let x = -32; x <= 32; x++) for (let z = -8; z <= 13; z++) { const row = Math.floor((z + 8) / 3); const seam = (z + 8) % 3 === 2; const stag = (Math.floor((x + row * 7) / 11)) ;
    let c = seam ? '#4a2e1c' : B[Math.floor(hash3(stag, row, 2) * 4)]; if ((x + row * 7 + 64) % 11 === 10) c = '#4a2e1c'; v.set(x, 0, z, c); v.set(x, -1, z, '#6a4426'); }
  return v;
}
const SHEET_W = 13, SHEET_H = 16;
function sheetVox() {
  const v = new Vox(); v.box(0, 0, 0, SHEET_W - 1, SHEET_H - 1, 0, '#f6f4ea'); v.box(0, SHEET_H - 3, 0, SHEET_W - 1, SHEET_H - 1, 0, '#d8322c');
  v.set(3, SHEET_H - 2, 0, '#7a1612'); v.set(SHEET_W - 4, SHEET_H - 2, 0, '#7a1612');
  for (let cx = 0; cx < 5; cx++) for (let cy = 0; cy < 4; cy++) v.set(1 + cx * 2 + (cx > 0 ? 0 : 0), 2 + cy * 3, 0, '#7f86a4');
  return v;
}
function mkMesh(vox, scale, center, mat, opts = {}) { const g = mesh(vox, { scale, center, jitter: opts.jitter ?? 0.05 }); const out = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = opts.cast !== false; m.receiveShadow = opts.recv !== false; out.add(m); out.userData.geo = g.solid; } return out; }

export function createScene({ canvas, W, H, from = 0, to = 10, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const n = to; const c0 = TL.c0, c1 = n <= 3 ? Math.min(TL.c1, 0.65 + 0.55 * n) : TL.c1;
  const PC = n <= 8 ? 1 : n <= 24 ? 1.25 : n <= 60 ? 1.6 : 2.1; const easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const te = Array.from({ length: n }, (_, i) => c0 + easeInv((i + 1) / n) * (c1 - c0)); if (n) te[n - 1] = c1;
  const tH = c1 + 0.03;                                       // hatch instant: right on the guess

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.25; pmrem.dispose(); disposables.push(envTex);
  const std = (o = {}) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, ...o }); disposables.push(m); return m; };
  const matMain = std(); const matShell = std({ roughness: 0.42, envMap: envTex, envMapIntensity: 0.7 }); const matChick = std({ roughness: 0.75 }); const matPaper = std({ roughness: 0.9 });

  const VW = 88; const hh = VW / aspect / 2; const FY = -48;
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);

  // ---------- night sky behind the window ----------
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 128, d = new Uint8Array(hgt * 4); const stops = [[0, '#02041a'], [0.5, '#0a0f4a'], [1, '#2a1c70']];
    const col = (hex) => new THREE.Color(hex); for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; } const k = (u - a[0]) / (b[0] - a[0] || 1); const c = col(a[1]).lerp(col(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyPlane.position.set(0, 40, -150); bg.add(skyPlane); disposables.push(skyPlane.geometry, skyPlane.material);
  const WZ = -16, S2 = 2;                                    // wall plane z; wall/floor voxel scale
  const wx = (vx) => vx * S2, wy = (vy) => FY + vy * S2;      // wall voxel -> world
  { const sv = new Vox(); for (let i = 0; i < 40; i++) { const x = Math.round(14 + hash3(i, 1, 4) * 18), y = Math.round(FY + 34 + hash3(i, 2, 4) * 26); sv.set(x, y, 0, i % 4 === 0 ? '#ffe9a8' : '#cfd6ff', true); }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, -14, -60); bg.add(so);
    const moonV = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d > 6) continue; moonV.set(x, y, 0, hash3(x, y, 1) < 0.13 && d < 4.8 ? '#d8cca0' : '#fff2c4', true); }
    const mo = toObject(moonV, { jitter: 0, castShadow: false }); mo.position.set(wx(14), wy(27.2) - 11, -50); mo.scale.setScalar(0.5); bg.add(mo);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#cfe0ff', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.set(20, 20, 1); halo.position.set(wx(14), wy(27.2) - 11.4, -52); bg.add(halo); disposables.push(halo.geometry, halo.material); }

  // ---------- coop: wall, floor ----------
  const wall = mkMesh(wallVox(), S2, [0, -0.5, 0], matMain, { jitter: 0.04 }); wall.position.set(0, FY, WZ); scene.add(wall);
  const floor = mkMesh(floorVox(), S2, [0, 0.5, 0], matMain, { jitter: 0.05 }); floor.position.set(0, FY, 0); scene.add(floor);
  const S = 2.0;                                            // egg voxel size
  const ex = -6, ez = 2; const NS_ = 1.8;
  const nest = mkMesh(nestVox(), NS_, [0, -0.5, 0], matMain, { jitter: 0.07 }); nest.position.set(ex, FY, ez); scene.add(nest);
  { const sv = new Vox(); for (let i = 0; i < 26; i++) { const x = Math.round((hash3(i, 1, 6) - 0.5) * 56), z = Math.round(-6 + hash3(i, 2, 6) * 18); if (Math.hypot(x * 2 - ex, z * 2 - ez) < 24) continue; const a = hash3(i, 3, 6) * 3; sv.line([x, 1, z], [x + Math.cos(a) * 3, 1, z + Math.sin(a) * 3], ['#e8c46a', '#c9972e', '#f2d890'][i % 3]); }
    const so = mkMesh(sv, S2 * 0.8, [0, 0, 0], matMain, { jitter: 0.06 }); so.position.set(0, FY + 0.3, 0); scene.add(so); }

  // ---------- egg ----------
  const parts = eggParts();
  const eggG = new THREE.Group(); eggG.position.set(ex, FY + 1.6, ez); scene.add(eggG);
  const eggBase = mkMesh(parts.base, S, [0, -0.5, 0], matShell, { jitter: 0.045 }); eggG.add(eggBase);
  const capPivotY = 16; const capG = mkMesh(parts.cap, S, [0, capPivotY, 0], matShell, { jitter: 0.045 }); capG.position.set(0, (capPivotY + 0.5) * S, 0); eggG.add(capG);
  const chickG = new THREE.Group(); { const c = mkMesh(chickVox(), S, [0, -0.5, 0], matChick, { jitter: 0.04 }); chickG.add(c); } chickG.rotation.y = 0.32; eggG.add(chickG);
  // cracks
  const cracks = parts.cracks; const K = cracks.length;
  const crackM = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 1.06, S * 1.06, S * 1.06), new THREE.MeshStandardMaterial({ color: '#3b2616', roughness: 1 }), Math.max(1, K)); crackM.frustumCulled = false; crackM.castShadow = false; eggG.add(crackM); disposables.push(crackM.geometry, crackM.material);
  const dummy = new THREE.Object3D(); const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  const crackBirth = cracks.map((c, i) => { const fIdx = Math.floor(n * (0.08 + 0.84 * (i + 1) / K)) - 1; const t = n ? te[Math.max(0, Math.min(n - 1, fIdx))] : 0; return Math.min(t, c1 - 0.16); });
  cracks.forEach((c, i) => { dummy.position.set(c.x * S, (c.y + 0.5) * S, c.z * S); dummy.scale.setScalar(0.0001); dummy.updateMatrix(); crackM.setMatrixAt(i, dummy.matrix); }); crackM.instanceMatrix.needsUpdate = true;
  // beak peeking through the crack (the egg tooth)
  const peekV = new Vox(); peekV.box(0, 0, 0, 0, 0, 2, '#ff9a1f'); peekV.set(0, 1, 2, '#ffffff'); peekV.set(0, -1, 1, '#e07a10');
  const peek = mkMesh(peekV, S * 0.85, [0, 0, 0], matMain, { jitter: 0.02, cast: false }); peek.position.set(parts.ring0.x * S, (parts.ring0.y + 1.1) * S, (parts.ring0.z + 0.2) * S); peek.scale.setScalar(0.0001); eggG.add(peek);
  const peekBirth = Math.min(n ? te[Math.max(0, Math.min(n - 1, Math.floor(n * 0.6) - 1))] : 0, c1 - 0.28);
  // shell fragments
  const NFR = 18; const frG = new THREE.BoxGeometry(S * 0.9, S * 0.5, S * 0.9);
  const frM = new THREE.InstancedMesh(frG, new THREE.MeshStandardMaterial({ color: '#e0aa72', roughness: 0.5 }), NFR); frM.frustumCulled = false; frM.castShadow = true; frM.scale.setScalar(1); scene.add(frM); disposables.push(frG, frM.material);
  const frs = Array.from({ length: NFR }, (_, i) => { const a = (i / NFR) * 6.283 + hash3(i, 1, 3); const sp = 16 + hash3(i, 2, 3) * 18; return { a, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.6, vy: 42 + hash3(i, 3, 3) * 40, r: hash3(i, 4, 3) * 9, s: 0.5 + hash3(i, 5, 3) }; });
  frM.setColorAt(0, new THREE.Color('#e0aa72')); frs.forEach((f, i) => frM.setColorAt(i, new THREE.Color(i % 3 === 0 ? '#fbefd6' : i % 3 === 1 ? '#e0aa72' : '#b9783f')));

  // ---------- hen ----------
  const HS = 1.18; const henG = new THREE.Group(); henG.position.set(25, FY + 0.4, -6); henG.rotation.y = 0.28; scene.add(henG);
  henG.add(mkMesh(henBody(), HS, [0, -0.5, 0], matMain, { jitter: 0.04 }));
  const henHeadG = mkMesh(henHeadFixed(), HS, [-6, 12, 0], matMain, { jitter: 0.04 }); const henHeadPivot = new THREE.Group(); henHeadPivot.position.set(-6 * HS, 12.5 * HS, 0); henHeadPivot.add(henHeadG); henG.add(henHeadPivot);

  // ---------- heat lamp ----------
  const lamp = lampVox(); const lampG = new THREE.Group(); lampG.position.set(ex + 1, FY + 72, ez - 1); scene.add(lampG);
  const lampS = 1.3; { const sh = mkMesh(lamp.shade, lampS, [0, 3, 0], matMain, { jitter: 0.03, cast: false }); lampG.add(sh); }
  const bulbM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(bulbM);
  const bulb = mkMesh(lamp.bulb, lampS * 0.75, [0, 0, 0], bulbM, { jitter: 0, cast: false, recv: false }); bulb.position.set(0, 0.5, 0); lampG.add(bulb);
  const lampHalo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#ffb866', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); lampHalo.scale.set(34, 34, 1); lampHalo.position.set(0, -1, 3); lampG.add(lampHalo); disposables.push(lampHalo.geometry, lampHalo.material);
  const beamH = 52; const beam = new THREE.Mesh(new THREE.ConeGeometry(21, beamH, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.075, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); beam.position.set(0, -beamH / 2 - 1, 0); lampG.add(beam); disposables.push(beam.geometry, beam.material);
  const lampLight = new THREE.PointLight('#ffb870', 90, 120, 1.5); lampLight.position.set(ex, FY + 62, ez + 12); scene.add(lampLight);

  // ---------- calendar + torn pages ----------
  const calS = 1.35; const calG = new THREE.Group(); calG.position.set(-23, FY + 64, WZ + 2.4); scene.add(calG);
  { const bv = new Vox(); bv.box(-8, -19, 0, 8, 1, 0, '#7a4726'); bv.box(-8, 1, 0, 8, 1, 0, '#5a3218'); bv.box(-1, 2, 0, 1, 3, 0, '#9aa0b4'); const b = mkMesh(bv, calS, [0, 0, 0], matMain, { jitter: 0.04 }); calG.add(b);
    const sv = sheetVox(); for (let i = 3; i >= 1; i--) { const m = mkMesh(sv, calS, [(SHEET_W - 1) / 2, SHEET_H - 0.5, 0], matPaper, { jitter: 0.03, cast: i === 3 }); m.position.set(0, 0.2 * calS, (0.8 + (3 - i) * 0.0) * calS * 0.0 + (3 - i + 1) * calS * 0.0 + (4 - i) * 0.0 + 0.5 * (4 - i) * calS * 0.34); calG.add(m); }
  }
  const P = Math.min(n, 60); const pageIdx = Array.from({ length: P }, (_, j) => Math.floor(((j + 1) * n) / P) - 1);
  const PAGE_DUR = 0.5; const sheetGeo = mesh(sheetVox(), { scale: calS, center: [(SHEET_W - 1) / 2, SHEET_H - 0.5, 0], jitter: 0.03 }).solid;
  const pagesM = new THREE.InstancedMesh(sheetGeo, matPaper, Math.max(1, P)); pagesM.castShadow = true; pagesM.receiveShadow = true; pagesM.frustumCulled = false; scene.add(pagesM); disposables.push(sheetGeo);
  const landing = Array.from({ length: P }, (_, j) => { const cell = j % 8, layer = Math.floor(j / 8); const cx = -42 + (cell % 4) * 5.2 + hash3(j, 1, 5) * 3, cz = 15 + Math.floor(cell / 4) * 8 + hash3(j, 2, 5) * 3; return { x: cx, y: FY + 0.4 + layer * 0.5, z: cz, yaw: (hash3(j, 3, 5) - 0.5) * 1.2 }; });
  const hingeW = new THREE.Vector3(); calG.updateMatrixWorld(true);
  const hinge = new THREE.Vector3(0, 0.2 * calS, 0.5 * 0.34 * calS + 0.4); calG.localToWorld(hingeW.copy(hinge));

  // ---------- camera / light / overlay fx ----------
  const VH = 94; const cam = new THREE.OrthographicCamera(-VH * aspect / 2, VH * aspect / 2, VH / 2, -VH / 2, 1, 1400);
  const dir = new THREE.Vector3(0.10, 0.34, 1).normalize(); const target = new THREE.Vector3(0, 0, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(-2 - 1.0 * k, FY + 41, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.0 + 0.04 * k; cam.updateProjectionMatrix(); };
  place(0);
  scene.add(new THREE.HemisphereLight('#8f9cff', '#3a2a50', 0.55));
  const key = new THREE.DirectionalLight('#ffe0b8', 0.85); key.position.set(-50, 100, 80); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#9fb4ff', 1.4); rim.position.set(40, 40, -60); scene.add(rim);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const pxPerUnit = H / 94;
  const NF = 14; const flashG = new THREE.BufferGeometry(); flashG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3)); flashG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3));
  const flashM = new THREE.PointsMaterial({ size: 9 * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flashG, flashM); flash.frustumCulled = false; ov.add(flash); disposables.push(flashG, flashM);
  const NS = 12; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fffbe0', toneMapped: false }), NS); spk.frustumCulled = false; ov.add(spk); disposables.push(spk.geometry, spk.material);
  const fP = flashG.attributes.position, fC = flashG.attributes.color; const tmpV = new THREE.Vector3();
  const beakLocal = new THREE.Vector3(0.2 * S, 15.2 * S, 5.4 * S);

  function update(t) {
    place(t);
    const ts = t - tH;
    let cnt = 0; for (let i = 0; i < n; i++) if (t >= te[i]) cnt = i + 1;
    const p = n ? cnt / n : 1;
    // lamp warms up with the days
    bulbM.color.setRGB(1, 0.85 + 0.15 * p, 0.7 + 0.3 * p); lampLight.intensity = 70 + 60 * p + (ts > 0 ? 40 * Math.exp(-ts * 4) : 0); beam.material.opacity = 0.06 + 0.04 * p; lampHalo.material.opacity = 0.45 + 0.25 * p;
    lampG.rotation.z = 0.012 * Math.sin(t * 1.9);
    // nudges: a tiny egg tap + hen nod on every counted day
    let nudge = 0; for (let i = 0; i < n; i++) { const b = t - te[i]; if (b > 0 && b < 0.3) nudge += Math.sin(b * 26) * Math.exp(-b * 10) * (n > 40 ? 0.3 : 1); }
    // egg wobble grows with progress, goes wild right before the hatch
    const hatched = ts > 0;
    const amp = hatched ? 0 : 0.01 + 0.075 * p * p * p; const wob = amp * Math.sin(t * (24 + 18 * p)) + 0.03 * nudge;
    eggG.rotation.set(0, 0.05, wob); eggG.position.y = FY + 1.6 + (hatched ? 0 : 0.2 * Math.abs(wob) * 4);
    // cracks
    for (let i = 0; i < K; i++) { const k = (t - crackBirth[i]) / 0.14; const s = k <= 0 ? 0.0001 : Math.max(0.0001, backOut(clamp01(k), 3)); const c = cracks[i]; dummy.position.set(c.x * S, (c.y + 0.5) * S, c.z * S); dummy.scale.setScalar(s); dummy.updateMatrix(); crackM.setMatrixAt(i, dummy.matrix); }
    crackM.instanceMatrix.needsUpdate = true;
    // beak peeking (peep peep)
    { const k = clamp01((t - peekBirth) / 0.18); const pk = k <= 0 || hatched ? 0.0001 : backOut(k, 2.6); const pk2 = 1 + 0.35 * Math.sin(t * 20) * (k >= 1 ? 1 : 0); peek.scale.set(pk, pk, Math.max(0.0001, pk * pk2)); }
    // hatch: cap pops off on an arc, the chick rises, shell bits fly
    if (hatched) {
      const u = clamp01(ts / 0.56); const e = u; const cx = lerp(0, -26, Math.min(1, u * 1.25)), cz = lerp(0, 12, smooth(u));
      const cy = (capPivotY + 0.5) * S + 118 * ts - 0.5 * 400 * ts * ts; const floorLim = 7.5; capG.position.set(cx, Math.max(floorLim - 1.6, cy - 0.0), cz);
      capG.rotation.set(0.5 * Math.sin(u * 3), 0.4 * u, lerp(0, 2.3, smooth(Math.min(1, u * 1.3))));
    } else { capG.position.set(0, (capPivotY + 0.5) * S, 0); capG.rotation.set(0, 0, 0); }
    { const rise = hatched ? backOut(seg(ts, 0.02, 0.34), 2.0) : 0; chickG.position.y = (0 - 1.2) * S + 6.2 * S * rise; const wig = hatched ? Math.sin(ts * 17) * Math.exp(-ts * 3) * 0.08 : 0; chickG.rotation.set(0, 0.32 + wig, wig * 0.6);
      const sq = hatched ? 1 + 0.12 * Math.exp(-ts * 8) * Math.sin(ts * 30) : 1; chickG.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); chickG.visible = hatched || false; }
    for (let i = 0; i < NFR; i++) { const f = frs[i]; if (!hatched) { dummy.scale.setScalar(0.0001); } else { const b = ts; const y = FY + 1.6 + 20 * S * 0.55 + f.vy * b - 0.5 * 220 * b * b; const yy = Math.max(FY + 2.2, y); const land = y <= FY + 2.2; dummy.position.set(ex + f.vx * Math.min(b, 0.5) * 0.75, yy, ez + f.vz * Math.min(b, 0.5) * 0.75); dummy.rotation.set(f.r + (land ? 0 : b * 8), f.a + (land ? 0 : b * 5), f.r * 0.3); dummy.scale.setScalar(f.s * clamp01(1 - (b - 0.9) * 2)); }
      dummy.updateMatrix(); frM.setMatrixAt(i, dummy.matrix); dummy.rotation.set(0, 0, 0); }
    frM.instanceMatrix.needsUpdate = true; if (frM.instanceColor) frM.instanceColor.needsUpdate = true;
    // hen: watches the egg, nods each day, hops and cheers at the hatch
    { const hop = hatched ? Math.abs(Math.sin(Math.min(ts, 0.9) * 8)) * 3.2 * Math.exp(-ts * 1.5) : 0; henG.position.y = FY + 0.4 + hop; const cheer = hatched ? -0.55 * smooth(seg(ts, 0, 0.18)) : 0;
      henHeadPivot.rotation.set(0, 0, hatched ? cheer + 0.1 * Math.sin(ts * 16) : 0.35 + 0.05 * Math.sin(t * 2.2) + 0.45 * nudge); henG.rotation.z = hatched ? -0.05 * Math.sin(ts * 16) : 0; }
    // pages
    for (let j = 0; j < P; j++) { const tt = t - te[pageIdx[j]]; if (tt < 0) { dummy.scale.setScalar(0.0001); dummy.position.copy(hingeW); dummy.updateMatrix(); pagesM.setMatrixAt(j, dummy.matrix); continue; }
      const L = landing[j]; dummy.rotation.order = 'YXZ'; dummy.scale.set(1, 1, 0.45);
      const k = clamp01(tt / PAGE_DUR); const a = seg(k, 0, 0.3), f = seg(k, 0.3, 1);
      if (k < 1) { const sx = lerp(hingeW.x, lerp(hingeW.x, L.x, 0.35), smooth(a)); const fall = f * f; const swayA = Math.sin(f * 9 + j) * 4 * (1 - f) * f * 3;
        dummy.position.set(lerp(sx, L.x, smooth(f)) + swayA, lerp(hingeW.y - 3 * a, L.y, fall), lerp(hingeW.z + 4 * a, L.z, smooth(f))); dummy.rotation.set(lerp(-1.25 * smooth(a), -Math.PI / 2, smooth(f)), L.yaw * smooth(f) + 0.4 * Math.sin(f * 7 + j) * (1 - f), 0.25 * Math.sin(f * 8 + j) * (1 - f)); }
      else { dummy.position.set(L.x, L.y, L.z); dummy.rotation.set(-Math.PI / 2, L.yaw, 0); }
      dummy.updateMatrix(); pagesM.setMatrixAt(j, dummy.matrix); dummy.rotation.order = 'XYZ'; }
    pagesM.instanceMatrix.needsUpdate = true;
    // glints: egg tooth ting + a ring of sparkles at the hatch
    for (let i = 0; i < NF; i++) { fP.setXYZ(i, 0, 0, 0); fC.setXYZ(i, 0, 0, 0); }
    let fi = 0;
    if (hatched && ts < 0.9) { chickG.updateMatrixWorld(true); tmpV.copy(beakLocal); chickG.localToWorld(tmpV); const b = ts - 0.2; if (b > 0 && b < 0.5) { const a = Math.sin(clamp01(b / 0.5) * Math.PI) ** 1.2; fP.setXYZ(fi, tmpV.x, tmpV.y, tmpV.z + 4); fC.setXYZ(fi, 1.4 * a, 1.3 * a, 1.1 * a); fi++; }
      if (ts < 0.45) { const a = (1 - ts / 0.45) ** 1.5; fP.setXYZ(fi, ex, FY + 1.6 + 17 * S, ez + 4); fC.setXYZ(fi, 1.2 * a, 1.0 * a, 0.7 * a); fi++; } }
    fP.needsUpdate = fC.needsUpdate = true;
    for (let i = 0; i < NS; i++) { const b = hatched ? ts - 0.05 - i * 0.012 : -1; const on = b > 0 && b < 0.5;
      if (on) { const ang = (i / NS) * 6.283 + 0.4; const r = 8 + 34 * (1 - Math.exp(-5 * b)); dummy.position.set(ex + Math.cos(ang) * r * 0.9, FY + 1.6 + 17 * S + Math.sin(ang) * r * 0.8, ez + 10); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(1.5 * (1 - b / 0.5)); } else dummy.scale.setScalar(0);
      dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); dummy.rotation.set(0, 0, 0); }
    spk.instanceMatrix.needsUpdate = true;
    return { count: Math.min(to, cnt), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
