// Nov 27 (Kytheros Day 18) answer animation: "Border Patrol" (How many countries border Germany?).
// A night-time diorama of Germany: a voxel map in black-red-gold stripes (north to south) with the Brandenburg Gate, the Cologne
// Cathedral spires and the Berlin TV tower, standing in a dark sea with the neighbouring lands as muted slate. The count is the number
// of border posts: a gold line lights up along the land border and a striped post with the right neighbour's flag (DK, PL, CZ, AT, CH,
// FR, LU, BE, NL) is planted at every count, spread evenly along the border, ending in a black-red-gold confetti pop.
// The posts are always spread over the whole border (relative to the guess), so nothing hints at the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';

export const UNIT = 'COUNTRIES';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.7, outStart: 3.32 };

// ------------------------------------------------------------------ geography (lon, lat) clockwise; tag = what the segment TO the next vertex is
const S = 7;                                              // voxels per degree of latitude
const KX = 0.63 * S, X0 = 10.2, Y0 = 51.3;                // lon scale (cos 51 deg), map centre
const gx = (lon) => (lon - X0) * KX, gz = (lat) => -(lat - Y0) * S;
const OUT = [
  [8.65, 54.9, 'DK'], [9.95, 54.8, 's'], [10.05, 54.55, 's'], [10.3, 54.45, 's'], [10.85, 54.38, 's'], [11.1, 54.42, 's'], [10.85, 54.0, 's'], [11.4, 53.95, 's'],
  [12.0, 54.15, 's'], [12.5, 54.4, 's'], [12.95, 54.4, 's'], [13.25, 54.55, 's'], [13.55, 54.7, 's'], [13.75, 54.45, 's'], [13.9, 54.2, 's'], [14.2, 53.93, 'PL'],
  [14.35, 53.2, 'PL'], [14.1, 52.8, 'PL'], [14.6, 52.6, 'PL'], [14.75, 52.1, 'PL'], [14.95, 51.5, 'PL'], [15.0, 51.1, 'PL'], [14.8, 50.85, 'CZ'],
  [14.3, 51.05, 'CZ'], [13.6, 50.7, 'CZ'], [12.4, 50.35, 'CZ'], [12.2, 50.2, 'CZ'], [12.5, 49.95, 'CZ'], [12.5, 49.7, 'CZ'], [13.2, 49.2, 'CZ'], [13.84, 48.77, 'AT'],
  [13.45, 48.55, 'AT'], [13.0, 47.95, 'AT'], [13.1, 47.6, 'AT'], [12.2, 47.65, 'AT'], [11.0, 47.4, 'AT'], [10.45, 47.55, 'AT'], [10.2, 47.3, 'AT'], [9.75, 47.55, 'CH'],
  [9.0, 47.68, 'CH'], [8.4, 47.6, 'CH'], [7.6, 47.58, 'FR'], [7.55, 47.95, 'FR'], [7.8, 48.5, 'FR'], [8.2, 48.97, 'FR'], [7.65, 49.05, 'FR'], [7.05, 49.15, 'FR'],
  [6.37, 49.45, 'LU'], [6.5, 49.8, 'LU'], [6.13, 50.13, 'BE'], [6.3, 50.5, 'BE'], [6.0, 50.8, 'NL'], [6.2, 51.2, 'NL'], [5.95, 51.8, 'NL'], [6.7, 51.95, 'NL'],
  [7.05, 52.3, 'NL'], [7.05, 52.65, 'NL'], [7.2, 53.2, 'NL'], [7.2, 53.3, 's'], [7.3, 53.7, 's'], [8.1, 53.6, 's'], [8.5, 53.55, 's'], [8.55, 53.9, 's'],
  [8.8, 54.1, 's'], [8.6, 54.3, 's'], [8.65, 54.55, 's'], [8.6, 54.8, 's'],
].map(([lo, la, tag]) => ({ x: gx(lo), z: gz(la), tag }));

function inPoly(x, z) { let c = false; for (let i = 0, j = OUT.length - 1; i < OUT.length; j = i++) { const a = OUT[i], b = OUT[j]; if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; }
// land-border polyline (all non-sea segments in order) with the neighbour tag
function borderPath() {
  const pts = []; const n = OUT.length;
  for (let i = 0; i < n; i++) { const a = OUT[i], b = OUT[(i + 1) % n]; if (a.tag === 's') continue; const L = Math.hypot(b.x - a.x, b.z - a.z); const steps = Math.max(1, Math.round(L / 0.9));
    for (let k = 0; k < steps; k++) pts.push({ x: a.x + ((b.x - a.x) * k) / steps, z: a.z + ((b.z - a.z) * k) / steps, tag: a.tag, nx: (b.z - a.z) / L, nz: -(b.x - a.x) / L }); }
  return pts;
}

// ------------------------------------------------------------------ palette + flags
const C = {
  black: '#1c1c24', blackL: '#2c2c38', red: '#d8302a', redD: '#b02420', gold: '#ffc61c', goldD: '#e0a410',
  land: '#484c80', landD: '#3d4172', landL: '#505589', sea: '#15307c', seaD: '#102766', seaL: '#183884', foam: '#8fb4ff',
  sand: '#d8c49a', sandD: '#b8a37a', sandL: '#ecdcb6', stone: '#a8a6b4', stoneD: '#82808f', stoneL: '#c4c2d0', dark: '#2a2d44', verd: '#5fae9a', verdD: '#4a8e7e',
  pole: '#f2efe6', poleD: '#c8c4b8', white: '#f8f8f8', blue: '#2a58c8', lblue: '#58b4e8', yel: '#ffd51e',
};
const cross = (u, v, cx, w) => Math.abs(u - cx) < w || Math.abs(v - 0.5) < w * 1.15;
const FLAGS = {
  DK: (u, v) => (cross(u, v, 0.36, 0.1) ? C.white : C.red),
  PL: (u, v) => (v >= 0.5 ? C.red : C.white),
  CZ: (u, v) => (u < 0.45 * (1 - Math.abs(v - 0.5) * 2) + 0.02 ? C.blue : v >= 0.5 ? C.red : C.white),
  AT: (u, v) => (v > 0.33 && v < 0.67 ? C.white : C.red),
  CH: (u, v) => ((Math.abs(u - 0.5) < 0.1 && Math.abs(v - 0.5) < 0.3) || (Math.abs(v - 0.5) < 0.1 && Math.abs(u - 0.5) < 0.3) ? C.white : C.red),
  FR: (u) => (u < 0.333 ? C.blue : u < 0.667 ? C.white : C.red),
  LU: (u, v) => (v < 0.33 ? C.red : v < 0.67 ? C.white : C.lblue),
  BE: (u) => (u < 0.333 ? C.black : u < 0.667 ? C.yel : C.red),
  NL: (u, v) => (v < 0.33 ? C.red : v < 0.67 ? C.white : C.blue),
};
const POLE_H = 14, FW = 5, FHT = 7;
function poleVox() { const v = new Vox(); v.box(0, 0, 0, 0, POLE_H, 0, C.pole); for (let y = 1; y < POLE_H; y += 3) v.set(0, y, 0, C.red); v.box(0, 0, 0, 0, 0, 0, C.poleD); v.set(0, POLE_H + 1, 0, C.gold, true); return v; }
function clothVox(tag, half) { const v = new Vox(); const f = FLAGS[tag]; for (let x = 0; x < FW; x++) for (let y = 0; y < FHT; y++) v.set(x, y, 0, f((x + half * FW + 0.5) / (2 * FW), (FHT - 1 - y + 0.5) / FHT)); return v; }

// ------------------------------------------------------------------ landmarks
function gateVox() { // Brandenburg Gate, facing +z
  const v = new Vox();
  v.box(-8, 0, -2, 8, 0, 2, C.sandD);
  for (const x of [-7, -4, -1, 2, 5]) { v.box(x, 1, -1, x + 1, 8, 0, C.sand); v.box(x, 1, 0, x, 8, 0, C.sandL); }
  v.box(-8, 9, -2, 8, 10, 2, C.sandL); v.box(-8, 9, 2, 8, 9, 2, C.sand); v.box(-8, 11, -1, 8, 11, 1, C.sand);
  v.box(-3, 12, 0, 3, 13, 0, C.sandL); // attic
  v.box(-1, 12, -1, 1, 13, 1, C.sand);
  // quadriga: chariot + 4 horses + goddess, in verdigris
  v.box(-2, 14, -1, 2, 15, 1, C.verd); v.box(-1, 16, 0, 1, 17, 0, C.verd); v.set(0, 18, 0, C.verd); v.set(0, 19, 0, C.verdD);
  for (const x of [-4, -3, 3, 4]) { v.box(x, 14, -1, x, 15, 0, C.verdD); v.set(x, 16, 0, C.verd); }
  v.box(-4, 14, 1, 4, 14, 1, C.verdD);
  return v;
}
function towerVox() { const v = new Vox(); // Fernsehturm
  v.box(0, 0, 0, 1, 14, 1, C.stoneD); v.box(0, 15, 0, 0, 24, 0, C.stone);
  for (let x = -2; x <= 3; x++) for (let z = -2; z <= 3; z++) for (let y = 0; y < 5; y++) { const r = Math.hypot(x - 0.5, z - 0.5, (y - 2) * 0.9); if (r < 3.3) v.set(x, 16 + y, z, y % 2 ? C.stoneL : C.stone); }
  v.set(0, 21, 0, C.red); v.set(0, 25, 0, C.red); v.set(0, 26, 0, C.red, true); return v; }
function cathedralVox() { const v = new Vox(); // Cologne Cathedral: two Gothic west spires on a nave
  v.box(-6, 0, -9, 6, 5, 3, C.stoneD); v.box(-3, 6, -9, 3, 7, -3, C.stone); // nave + roof
  for (const sx of [-4, 3]) { v.box(sx, 0, 0, sx + 2, 14, 2, C.stone); v.box(sx, 0, 2, sx + 2, 14, 2, C.stoneL);
    for (let k = 0; k < 11; k++) { const w = Math.max(0, 1 - Math.floor(k / 4)); v.box(sx + 1 - w, 15 + k, 1 - w, sx + 1 + w, 15 + k, 1 + w, k % 3 === 0 ? C.stoneL : C.stone); }
    v.set(sx + 1, 26, 1, C.stoneL); v.box(sx, 4, 3, sx + 2, 6, 3, C.dark); }
  v.box(-1, 0, 2, 1, 6, 2, C.dark); v.box(-1, 6, 1, 1, 8, 2, C.stone); return v; }
function frauenVox() { const v = new Vox(); // Munich Frauenkirche, two onion domes
  v.box(-6, 0, -4, 6, 10, 4, '#b4573a'); v.box(-6, 10, -4, 6, 11, 4, '#8c3f2b');
  for (const sx of [-5, 4]) { v.box(sx, 11, -3, sx + 1, 15, -2, '#b4573a'); for (let k = 0; k < 6; k++) { const w = [1, 1, 1, 0, 0, 0][k]; v.box(sx - w + (sx < 0 ? 1 : 0) , 16 + k, -3 - w + 0, sx + 1 + w - (sx < 0 ? 0 : 0), 16 + k, -2 + w, k < 3 ? C.verd : C.verdD); } }
  return v; }
function houseVox(w, h, d, wall, roof) { const v = new Vox(); v.box(0, 0, 0, w - 1, h - 1, d - 1, wall); for (let k = 0; k < Math.ceil(d / 2) + 1; k++) v.box(-1, h + k, k, w, h + k, d - 1 - k, roof); return v; }

const glowTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.0; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W, H, from = 0, to = 9, lite = false }) {
  to = Math.round(to); from = Math.min(Math.round(from), to);
  const span = Math.max(1, to - from);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.32; pmrem.dispose(); disposables.push(envTex);
  const gTex = glowTex(); disposables.push(gTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, opts = {}, mats = { solid: solidMat, glow: glowMat }) => toObject(vox, { jitter: 0.045, ...opts }, mats);

  // ---------- camera + screen-attached sky ----------
  const VW = 78; const VH = VW / aspect; const hh = VH / 2;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400); scene.add(cam);
  const bg = new THREE.Group(); cam.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#070a2a'], [0.45, '#10186a'], [0.7, '#2a2a96'], [0.88, '#5a3a9a'], [1, '#a04a7a']];
    for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
      const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(VW * 1.3, VH * 1.3), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyMesh.position.set(0, 0, -1100); bg.add(skyMesh); disposables.push(skyMesh.geometry, skyMesh.material);
  { const sv = new Vox(); for (let i = 0; i < 70; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 150), y = Math.round((hash3(i, 2, 2) - 0.5) * 170); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 7 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x - 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); sv.set(x, y - 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -1090); so.scale.setScalar(0.5); bg.add(so); }

  // ---------- the diorama: sea, neighbouring land, Germany ----------
  const world = new THREE.Group(); scene.add(world);
  const MX0 = -64, MX1 = 64, MZ0 = -70, MZ1 = 74; const MAPTOP = 3;
  const northEdge = new Float32Array(MX1 - MX0 + 1).fill(-1e9); // most northern (smallest z) Germany voxel per column
  const isDE = (x, z) => inPoly(x, z);
  for (let x = MX0; x <= MX1; x++) { let best = 1e9; for (let z = MZ0; z <= MZ1; z++) if (isDE(x, z)) { best = z; break; } northEdge[x - MX0] = best; }
  const landV = new Vox(), deV = new Vox(), seaV = new Vox();
  for (let x = MX0; x <= MX1; x++) for (let z = MZ0; z <= MZ1; z++) {
    const de = isDE(x, z); const h = hash3(x, z, 5);
    if (de) { // black / red / gold bands from north to south, 3 voxels thick
      const t = (z - gz(55.05)) / (gz(47.25) - gz(55.05)); const top = t < 0.333 ? C.black : t < 0.667 ? C.red : C.gold;
      const topD = t < 0.333 ? C.blackL : t < 0.667 ? C.redD : C.goldD; const c = h > 0.86 ? topD : top;
      for (let y = 0; y < MAPTOP; y++) deV.set(x, y, z, y === MAPTOP - 1 ? c : topD);
      continue; }
    const ne = northEdge[x - MX0]; const lon = X0 + x / KX, lat = Y0 - z / S;
    const sea = (lon < 7.25 && lat > 53.15) || (ne < 1e8 && z < ne && !(lon < 10.7 && lat > 54.82 && lon > 7.9) && lon < 14.6) || (lon > 14.0 && lat > 53.6);
    if (sea) { for (let y = -2; y <= -1; y++) seaV.set(x, y, z, y === -1 ? (h > 0.93 ? C.seaL : h < 0.1 ? C.seaD : C.sea) : C.seaD); }
    else { const c = h > 0.92 ? C.landL : h < 0.1 ? C.landD : C.land; for (let y = -2; y <= 0; y++) landV.set(x, y, z, y === 0 ? c : C.landD); }
  }
  for (const v of [...seaV.m.values()]) { if (v.y !== -1) continue; let near = false; for (let dx = -1; dx <= 1 && !near; dx++) for (let dz = -1; dz <= 1; dz++) if (landV.has(v.x + dx, 0, v.z + dz) || deV.has(v.x + dx, 0, v.z + dz)) { near = true; break; } if (near) seaV.set(v.x, -1, v.z, hash3(v.x, v.z, 8) > 0.45 ? '#7fa8f0' : '#5a86d8'); }
  const landO = obj(landV, { jitter: 0.04, castShadow: false }); landO.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(landO);
  const seaO = obj(seaV, { jitter: 0.02, castShadow: false }); seaO.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(seaO);
  const deO = obj(deV, { jitter: 0.04 }); deO.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }); world.add(deO);
  const mapG = new THREE.Group(); world.add(mapG); // landmarks on the map
  const place = (o, lon, lat, y, ry = 0, sc = 1) => { o.position.set(gx(lon), y, gz(lat)); o.rotation.y = ry; o.scale.setScalar(sc); mapG.add(o); return o; };
  place(obj(gateVox(), { jitter: 0.03 }), 13.1, 52.45, MAPTOP - 0.5, 0, 0.68);
  place(obj(towerVox(), { jitter: 0.03 }), 13.95, 52.9, MAPTOP - 0.5, 0, 0.7);
  place(obj(cathedralVox(), { jitter: 0.03 }), 6.96, 50.94, MAPTOP - 0.5, 0.2, 0.58);
  place(obj(frauenVox(), { jitter: 0.03 }), 11.57, 48.14, MAPTOP - 0.5, 0, 0.5);
  // a few cosy houses for scale in the neighbouring lands
  [[16.0, 51.0, 0], [12.0, 46.9, 1], [5.9, 49.0, 2], [11.0, 55.4, 3]].forEach(([lo, la, i]) => { const w = 7 + (i % 2) * 2, hgt = 5 + (i % 3), o = obj(houseVox(w, hgt, 6, ['#6b5aa0', '#7a5a60', '#5a7aa0', '#8a6a52'][i], ['#4a2a46', '#3a2a50', '#3a2a40', '#4a3040'][i]), { jitter: 0.03 }); o.position.set(gx(lo) - w / 2, 0, gz(la)); o.visible = false; mapG.add(o); });

  // ---------- border: glowing gold line + planted posts with flags ----------
  const path = borderPath(); const NPATH = path.length;
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffc61c', toneMapped: false }); disposables.push(lineMat);
  const line = new THREE.InstancedMesh(box, lineMat, NPATH); line.frustumCulled = false; world.add(line);
  const lineGlow = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffd45a', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), NPATH); lineGlow.frustumCulled = false; world.add(lineGlow); disposables.push(lineGlow.material);

  const M = Math.min(to, lite ? 24 : 34);                     // posts actually drawn (the count keeps going beyond)
  const poles = [];
  const geoCache = {};
  const flagObj = (tag, half) => { const k = tag + half; if (!geoCache[k]) geoCache[k] = obj(clothVox(tag, half), { jitter: 0.02 }); return geoCache[k].clone(); };
  const poleProto = obj(poleVox(), { jitter: 0.02 });
  for (let j = 0; j < M; j++) {
    const need = Math.ceil(((j + 1) * to) / M); // count at which this post is planted
    const p = path[Math.min(NPATH - 1, Math.floor(((j + 0.5) / M) * NPATH))];
    const g = new THREE.Group(); const px = p.x + p.nx * 0.2, pz = p.z + p.nz * 0.2; g.position.set(px, MAPTOP - 0.5, pz);
    const pole = poleProto.clone(); g.add(pole);
    const hingeA = new THREE.Group(); hingeA.position.set(0.5, POLE_H - FHT + 0.5, 0.2); g.add(hingeA); const a = flagObj(p.tag, 0); a.position.set(0.5, 0, 0); hingeA.add(a);
    const hingeB = new THREE.Group(); hingeB.position.set(FW - 0.5, 0, 0); hingeA.add(hingeB); const b = flagObj(p.tag, 1); b.position.set(0.5, 0, 0); hingeB.add(b);
    g.scale.setScalar(0.0001); mapG.add(g);
    poles.push({ g, hingeA, hingeB, need, ph: hash3(j, 3, 3) * 6.28, x: px, z: pz, idx: j / Math.max(1, M - 1) });
  }
  // dust puffs (3 per post) + confetti
  const NPUFF = M * 3; const puffs = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, NPUFF)); puffs.frustumCulled = false; puffs.setColorAt(0, new THREE.Color('#fff')); world.add(puffs); disposables.push(puffs.material);
  const NC = lite ? 36 : 64; const conf = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), NC); conf.frustumCulled = false; conf.setColorAt(0, new THREE.Color('#fff')); world.add(conf); disposables.push(conf.material);
  const mkGlow = (col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); return m; };
  const halo = mkGlow('#ffc61c'); halo.rotation.x = -Math.PI / 2; halo.position.set(0, MAPTOP + 0.6, 0); world.add(halo);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#8a9cff', '#2a2a4a', 0.8));
  const key = new THREE.DirectionalLight('#c4d0ff', 1.55); key.position.set(-50, 90, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 60, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.06; key.shadow.radius = 3; scene.add(key); key.target.position.set(0, 0, 0); scene.add(key.target);
  const warm = new THREE.PointLight('#ffb050', 0, 120, 1.3); warm.position.set(0, 20, 20); scene.add(warm);

  // ---------- camera rig ----------
  const dir = new THREE.Vector3(0.0, 0.86, 0.5).normalize(); const target = new THREE.Vector3(0, 6, 4);
  const aim = (t) => { const k = smooth(seg(t, 0, TL.D)); world.rotation.y = -0.2 + 0.32 * k; target.set(0, 4, -1); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.24 + 0.04 * k; cam.updateProjectionMatrix(); };
  aim(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- per-frame ----------
  const d = new THREE.Object3D(); const col = new THREE.Color(); const c0 = TL.c0, c1 = TL.c1;
  const plantTime = (need) => { const e = clamp01((need - from) / span); return c0 + (c1 - c0) * (1 - Math.pow(1 - Math.min(1, e), 1 / 3)); };
  poles.forEach((p) => { p.t0 = plantTime(p.need); });
  const CONF = ['#1c1c24', '#d8302a', '#ffc61c', '#ffc61c', '#d8302a'].map((c) => new THREE.Color(c));
  function update(t) {
    aim(t);
    const e = easeOutCubic(seg(t, c0, c1)); const done = t >= c1;
    const count = done ? to : from + Math.floor(span * e + 1e-9);   // never overshoots; lands exactly on the guess
    const ts = t - c1; const land = ts > 0 ? Math.exp(-ts * 4) : 0;
    // border line: lit up to the latest planted post, then the whole border
    const lastIdx = poles.reduce((m, p, i) => (t >= p.t0 ? i : m), -1);
    const frac = done ? 1 : lastIdx < 0 ? 0 : Math.min(1, (lastIdx + 1 + clamp01((t - poles[lastIdx].t0) / 0.1) * 0) / Math.max(1, M));
    const lit = Math.floor(frac * NPATH);
    for (let i = 0; i < NPATH; i++) { const p = path[i]; const on = i < lit; const grow = on ? 1 : 0; d.position.set(p.x, MAPTOP + 0.08, p.z); d.scale.set(grow * 1.35, grow * (0.5 + 0.6 * land * Math.sin(i * 0.5 - t * 20) ** 2), grow * 1.35); d.rotation.set(0, 0, 0); d.updateMatrix(); line.setMatrixAt(i, d.matrix);
      d.scale.set(grow * 3.4, grow * 0.5, grow * 3.4); d.updateMatrix(); lineGlow.setMatrixAt(i, d.matrix); }
    line.instanceMatrix.needsUpdate = true; lineGlow.instanceMatrix.needsUpdate = true;
    lineGlow.material.opacity = 0.2 + 0.25 * land;
    // posts + flags
    let dip = 0;
    for (const p of poles) {
      const a = t - p.t0; if (a < 0) { p.g.scale.setScalar(0.0001); continue; }
      const k = clamp01(a / 0.3); const s = easeOutBack(k); p.g.scale.set(1, Math.max(0.0001, s), 1); p.g.position.y = MAPTOP - 0.5 + (a < 0.12 ? (1 - a / 0.12) * 2.5 : 0) * 0;
      const w = Math.sin(t * 7 + p.ph); const lift = 1 + 0.5 * land;
      p.hingeA.rotation.set(0, 0.25 * Math.sin(t * 3 + p.ph), 0.04 * w); p.hingeB.rotation.set(0, 0.45 * Math.sin(t * 7 + p.ph - 1.2) * lift, 0.07 * Math.sin(t * 5 + p.ph));
      p.hingeA.scale.setScalar(smooth(seg(a, 0.12, 0.34)) + 0.001);
      if (a < 0.2) dip = Math.max(dip, Math.sin((a / 0.2) * Math.PI));
    }
    deO.position.y = -0.35 * dip; mapG.position.y = -0.35 * dip;
    // dust puffs
    for (let j = 0; j < M; j++) { const p = poles[j]; for (let i = 0; i < 3; i++) { const a = (t - p.t0) / 0.5; const idx = j * 3 + i;
      if (a <= 0 || a >= 1) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); puffs.setMatrixAt(idx, d.matrix); continue; }
      const ang = i * 2.1 + p.ph; const r = 1 + 3.2 * easeOutCubic(a); d.position.set(p.x + Math.cos(ang) * r, MAPTOP + 0.6 + 3 * easeOutCubic(a) * (0.5 + 0.5 * hash3(j, i, 4)), p.z + Math.sin(ang) * r);
      const sz = 1.5 * (1 - a) ** 1.2 + 0.05; d.scale.setScalar(sz); d.rotation.set(a * 3, a * 4, 0); d.updateMatrix(); puffs.setMatrixAt(idx, d.matrix); col.set('#ffffff').lerp(new THREE.Color('#ffd98a'), 0.3 + 0.4 * a); puffs.setColorAt(idx, col); } }
    puffs.instanceMatrix.needsUpdate = true; if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
    // confetti pop at the landing
    for (let i = 0; i < NC; i++) { const a = ts / 1.0;
      if (a <= 0 || a >= 1) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); conf.setMatrixAt(i, d.matrix); continue; }
      const h1 = hash3(i, 1, 9), h2 = hash3(i, 2, 9), h3 = hash3(i, 3, 9); const ang = h1 * 6.283, sp = 8 + 24 * h2; const u = a * (0.9 + 0.2 * h3);
      d.position.set(Math.cos(ang) * sp * easeOutCubic(u) * 1.1, MAPTOP + 6 + 20 * h3 * easeOutCubic(u) - 40 * u * u * (0.6 + 0.4 * h2) * 0.5, Math.sin(ang) * sp * easeOutCubic(u) * 1.1 - 4);
      d.rotation.set(u * 9 * h1, u * 7 * h2, u * 5 * h3); const sz = (1.1 + 1.0 * h3) * (1 - smooth(seg(a, 0.7, 1))); d.scale.set(sz, sz * 0.35, sz * 1.4); d.updateMatrix(); conf.setMatrixAt(i, d.matrix); conf.setColorAt(i, CONF[i % CONF.length]); }
    conf.instanceMatrix.needsUpdate = true; if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
    halo.material.opacity = 0.2 * land; halo.scale.setScalar(70 + 30 * land);
    warm.intensity = 120 * land;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((x) => x.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
