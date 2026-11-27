// Nov 26 (Kytheros Day 17) Q4 answer animation: "Road of Life" (How many days did the Siege of Leningrad last?).
// Side view across frozen Lake Ladoga: a Soviet GAZ-AA lorry loaded with flour sacks (red star on the door, headlights burning)
// leads a convoy along the flagged ice road, left to right, while the world scrolls past. Behind it the Leningrad skyline:
// St Isaac's golden dome, the Admiralty's needle spire, the Peter and Paul spire, barrage balloons tethered over the roofs.
// The count is days: each day is a turn of the sky (night with stars and sweeping searchlights, then pale winter day), spinning
// fast and slowing as the count eases; when it stops on the guess the sun comes up and holds. Count UP from 0. Answer never used.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'DAYS';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.32 };
const MAXN = 5000, VW = 88, P = 96;
const GOLD = '#ffc21a', GOLDD = '#c98a0e';

// ---------------- models ----------------
function star(v, cx, cy, z, R, col) { const pts = []; for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.45 : R; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const inside = (x, y) => { let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (inside(x, y)) v.set(cx + x, cy + y, z, col); }
function truckVox() {        // GAZ-AA lorry, faces +x, wheels on y = 0
  const v = new Vox(); const OL = '#56693a', OLD = '#435230', OLL = '#6c8248', WD = '#7a5a32', WDD = '#5e4426';
  const wheel = (cx, cz) => { for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const r = Math.hypot(x, y); if (r <= 2.9) for (const dz of [0, 1]) v.set(cx + x, 3 + y, cz + dz * Math.sign(cz), r < 1.2 ? '#8a8a80' : r < 2 ? '#2a2a2e' : '#1a1a1e'); } };
  v.box(1, 3, -3, 22, 3, 3, '#202024');                                                                   // chassis
  for (let x = 0; x <= 14; x++) for (let z = -4; z <= 4; z++) { v.set(x, 4, z, WDD); if (Math.abs(z) === 4 || x === 0 || x === 14) for (let y = 5; y <= 7; y++) v.set(x, y, z, (y === 6 ? WDD : WD)); }   // wooden bed
  for (let x = 15; x <= 20; x++) for (let y = 4; y <= 11; y++) for (let z = -4; z <= 4; z++) { if (y >= 8 && y <= 10 && x >= 16 && Math.abs(z) <= 4 && (x === 20 || Math.abs(z) === 4) && !(x === 20 && Math.abs(z) === 4)) { v.set(x, y, z, '#24303c'); continue; } v.set(x, y, z, y === 11 ? OLD : OL); }
  for (let x = 21; x <= 26; x++) for (let y = 4; y <= 8; y++) for (let z = -3; z <= 3; z++) v.set(x, y, z, y === 8 ? OLL : OL);   // hood
  for (let y = 4; y <= 8; y++) for (let z = -3; z <= 3; z++) v.set(27, y, z, (y + z) % 2 ? '#2a2a26' : '#4a4a42');                 // grille
  for (const s of [1, -1]) { for (let x = 21; x <= 27; x++) v.set(x, 6 - (x > 25 ? 1 : 0), s * 4, OLD); v.set(27, 7, s * 4, '#fff2c0', true); v.set(28, 7, s * 4, '#fff8dc', true);   // fenders + headlights
    star(v, 17.5, 6, s * 5, 2, '#c8102e'); }
  wheel(5, 4); wheel(5, -4); wheel(11, 4); wheel(11, -4); wheel(23, 4); wheel(23, -4);
  // flour sacks
  const SK = ['#e8dcc0', '#d8caa6', '#efe6d0'];
  for (let i = 0; i < 9; i++) { const sx = 2 + (i % 3) * 4, sz = -3 + Math.floor(i / 3) * 3; for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) { if ((x === 0 || x === 3) && (y === 2)) continue; v.set(sx + x, 5 + y, sz + z, SK[(i + y) % 3]); } v.set(sx + 1, 7, sz + 1, '#b8a888'); }
  for (let i = 0; i < 3; i++) for (let x = 0; x < 4; x++) for (let z = 0; z < 2; z++) v.set(3 + i * 4 + x, 8, -2 + i + z, SK[i]);
  return v;
}
function skylineVox() {      // Leningrad across the lake: x -70..70, base y 0, facades at z 0
  const v = new Vox(); const B = ['#7d8aa6', '#8894ae', '#6f7c98', '#9aa3b8'];
  const block = (x0, x1, h, c, seed) => { for (let x = x0; x <= x1; x++) for (let y = 0; y < h; y++) for (let z = -3; z <= 0; z++) { let col = c; if (z === 0 && y > 1 && y < h - 1 && x % 2 === 0 && y % 3 === 1) col = hash3(x, y, seed) > 0.85 ? '#ffd890' : '#4a5470'; if (y === h - 1) col = '#5f6a84'; v.set(x, y, z, col); } };
  let x = -70; let i = 0; while (x < 70) { const w = 7 + Math.floor(hash3(i, 1, 2) * 8); block(x, x + w - 1, 8 + Math.floor(hash3(i, 2, 2) * 7), B[i % 4], i); x += w; i++; }
  // St Isaac's Cathedral (left of centre)
  const cx = -11; for (let x = cx - 9; x <= cx + 9; x++) for (let y = 0; y <= 14; y++) for (let z = -6; z <= 1; z++) v.set(x, y, z, y === 14 ? '#8a8270' : (z === 1 && y < 12 && y > 1 && x % 2 === 0) ? '#c9bfa6' : '#a89e86');
  for (let x = cx - 9; x <= cx + 9; x++) { const r = 9 - Math.abs(x - cx); for (let y = 15; y <= 15 + Math.floor(r / 2.5); y++) v.set(x, y, 1, '#a89e86'); }
  for (let y = 15; y <= 21; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const r = Math.hypot(x, z); if (r <= 5.2 && r > 3.8) v.set(cx + x, y, z - 2, (x % 2 === 0 && y > 15 && y < 21) ? '#8a8270' : '#c9bfa6'); }
  for (let y = 0; y <= 7; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const r = Math.hypot(x, y * 1.05, z); if (r <= 6.6 && r > 5.2) v.set(cx + x, 22 + y, z - 2, y > 4 ? GOLD : (x + y) % 3 ? GOLD : GOLDD); }
  v.box(cx - 1, 29, -3, cx + 1, 31, -1, GOLD); v.box(cx, 32, -2, cx, 35, -2, GOLD); v.box(cx - 1, 34, -2, cx + 1, 34, -2, GOLD);
  for (const dx of [-8, 8]) { for (let y = 15; y <= 18; y++) v.box(cx + dx - 1, y, -1, cx + dx + 1, y, 1, '#c9bfa6'); v.box(cx + dx - 1, 19, -1, cx + dx + 1, 20, 1, GOLD); v.set(cx + dx, 21, 0, GOLD); }
  // Admiralty: long yellow building, central tower, needle spire with a little ship
  const ax = 22; for (let x = ax - 18; x <= ax + 18; x++) for (let y = 0; y <= 8; y++) for (let z = -4; z <= 0; z++) v.set(x, y, z, y === 8 ? '#e6e0cc' : (z === 0 && y > 1 && y < 7 && x % 2 === 0) ? '#f4f0e0' : '#e8c86a');
  for (let x = ax - 4; x <= ax + 4; x++) for (let y = 9; y <= 16; y++) for (let z = -4; z <= 0; z++) v.set(x, y, z, y > 13 ? '#f4f0e0' : (z === 0 && x % 2 === 0) ? '#f4f0e0' : '#e8c86a');
  for (let y = 17; y <= 21; y++) v.box(ax - 2, y, -3, ax + 2, y, -1, y === 21 ? GOLD : '#f0e6c0');
  for (let y = 22; y <= 42; y++) { const r = y < 26 ? 1 : 0; v.box(ax - r, y, -2 - r, ax + r, y, -2 + r, y % 4 === 0 ? GOLDD : GOLD); }
  v.box(ax - 1, 43, -2, ax + 1, 43, -2, GOLD); v.set(ax, 44, -2, GOLD); v.set(ax + 1, 44, -2, GOLD);
  // Peter and Paul Cathedral spire (far right)
  const px = 52; for (let x = px - 4; x <= px + 4; x++) for (let y = 0; y <= 16; y++) for (let z = -4; z <= 0; z++) v.set(x, y, z, y > 13 ? '#f4f0e0' : '#e8b8a0');
  for (let y = 17; y <= 22; y++) v.box(px - 2, y, -3, px + 2, y, -1, '#f4f0e0'); for (let y = 23; y <= 50; y++) v.set(px, y, -2, y % 5 === 0 ? GOLDD : GOLD); v.box(px - 1, 51, -2, px + 1, 51, -2, GOLD); v.set(px, 52, -2, GOLD);
  return v;
}
function blimpVox() { const v = new Vox(); for (let x = -7; x <= 7; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if ((x / 7.4) ** 2 + (y / 3.2) ** 2 + (z / 3.2) ** 2 <= 1) v.set(x, y, z, y > 1 ? '#c8ccd4' : '#a8aeb8');
  for (const [dy, dz] of [[1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 3; k++) v.set(-7 - k, dy * (2 + k), dz * (2 + k), '#9aa0aa'); return v; }
function iceVox(seed) {      // one period of the frozen lake, top at y = 0
  const v = new Vox();
  for (let x = 0; x < P; x++) for (let z = -22; z <= 64; z++) { let c = hash3(x >> 1, z >> 1, seed) > 0.5 ? '#dfeaf3' : '#d2e0ec';
    if (z >= -2 && z <= 6) c = (z === -1 || z === 0 || z === 4 || z === 5) ? '#b8c6d4' : '#e8eef4';      // packed road + wheel ruts
    const cr = Math.abs(Math.sin(x * 0.21 + z * 0.13 + seed)) < 0.035 && z > 8; if (cr) c = '#9fb6ca'; v.set(x, 0, z, c); }
  for (let i = 0; i < 30; i++) { const x0 = Math.floor(hash3(i, 1, seed) * P), z0 = i < 18 ? 10 + Math.floor(hash3(i, 2, seed) * 18) * (hash3(i, 3, seed) > 0.4 ? 1 : -1) * 0.5 - 4 : 22 + hash3(i, 2, seed) * 36, r = 2 + hash3(i, 4, seed) * 3;
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const h = Math.round((1 - Math.hypot(x, z) / r) * 2); for (let y = 1; y <= h; y++) v.set(((x0 + x) % P + P) % P, y, Math.round(z0 + z), '#f4f8fc'); } }
  for (let x = 6; x < P; x += 24) { for (let y = 1; y <= 9; y++) v.set(x, y, -4, '#4a3a2a'); v.box(x + 1, 7, -4, x + 3, 9, -4, '#d8322c'); for (let y = 1; y <= 9; y++) v.set(x + 12, y, 9, '#4a3a2a'); v.box(x + 13, 7, 9, x + 15, 9, 9, '#d8322c'); }
  return v;
}

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 300, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const cycles = Math.max(1, Math.min(to - from, 4));     // sky turns shown (days stand in for many when the count is big)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.25; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  // ---------- sky: night and day planes crossfade ----------
  const hh = VW / aspect / 2; const ICE = -24;
  const nTex = gradTex([[0, '#060a22'], [0.6, '#141c48'], [1, '#2a3266']]), dTex = gradTex([[0, '#6aa6dc'], [0.6, '#a9cbe8'], [1, '#f2e6d8']]); disposables.push(nTex, dTex);
  const skyN = new THREE.Mesh(new THREE.PlaneGeometry(420, 340), new THREE.MeshBasicMaterial({ map: nTex, toneMapped: false, depthWrite: false })); skyN.position.set(0, 40, -170);
  const skyD = new THREE.Mesh(new THREE.PlaneGeometry(420, 340), new THREE.MeshBasicMaterial({ map: dTex, toneMapped: false, depthWrite: false, transparent: true })); skyD.position.set(0, 40, -169);
  scene.add(skyN, skyD); disposables.push(skyN.geometry, skyN.material, skyD.geometry, skyD.material);
  const sunMat = new THREE.MeshBasicMaterial({ color: '#ffe9a8', toneMapped: false }), moonMat = new THREE.MeshBasicMaterial({ color: '#eef2ff', toneMapped: false });
  const sun = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 1), sunMat), moon = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 1), moonMat); scene.add(sun, moon); disposables.push(sun.geometry, moon.geometry, sunMat, moonMat);
  // ---------- city, balloons, ice ----------
  const city = objOf(geoOf(skylineVox(), { jitter: 0.04 }), solidMat, false); city.position.set(4, ICE - 1, -70); city.scale.setScalar(1.05); scene.add(city);
  const blimps = [[-42, 30], [8, 41], [46, 25]].map(([x, y], i) => { const b = objOf(geoOf(blimpVox(), { jitter: 0.03 }), solidMat, false); b.position.set(x, ICE + y, -66); scene.add(b);
    const tg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.25), new THREE.MeshBasicMaterial({ color: '#5a6278' })); tg.geometry.translate(0, 0.5, 0); tg.position.set(x + 1, ICE + 4, -67); tg.scale.y = y - 7; scene.add(tg); disposables.push(tg.geometry, tg.material); return { b, x, y, ph: i * 1.7 }; });
  const iceG = geoOf(iceVox(3), { jitter: 0.03 }); const ice = []; for (let k = 0; k < 2; k++) { const m = objOf(iceG, solidMat, true); m.position.set(0, ICE, 0); scene.add(m); ice.push(m); }
  const farIce = new THREE.Mesh(new THREE.BoxGeometry(400, 1, 60), new THREE.MeshStandardMaterial({ color: '#c8d6e4', roughness: 0.9 })); farIce.position.set(0, ICE - 0.6, -50); farIce.receiveShadow = true; scene.add(farIce); disposables.push(farIce.geometry, farIce.material);
  // ---------- convoy ----------
  const tG = geoOf(truckVox(), { jitter: 0.04 });
  const truck = objOf(tG); truck.scale.setScalar(1.45); scene.add(truck);
  const truck2 = objOf(tG); truck2.scale.setScalar(1.3); scene.add(truck2);
  const beamTex = (() => { const w = 64, h = 32, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, vv = Math.abs((y + 0.5) / h - 0.5) * 2; const a = (1 - u) ** 1.3 * Math.max(0, 1 - vv / (0.25 + 0.75 * u)) ** 1.5; const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; return t; })(); disposables.push(beamTex);
  const headMat = new THREE.MeshBasicMaterial({ map: beamTex, color: '#fff2c0', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); disposables.push(headMat);
  const beams = [truck, truck2].map((tr) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), headMat); m.geometry.translate(15, 0, 0); disposables.push(m.geometry); scene.add(m); return m; });
  // searchlights over the city
  const slMat = new THREE.MeshBasicMaterial({ map: beamTex, color: '#dfe8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }); disposables.push(slMat);
  const lights = [[-38, 0.9], [8, 0.4], [44, 1.1]].map(([x, ph]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 10), slMat); m.geometry.translate(55, 0, 0); disposables.push(m.geometry); m.position.set(x, ICE + 8, -72); scene.add(m); return { m, ph }; });

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight('#cfe0ff', '#5a6a80', 1.0); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff2dc', 2.4); key.position.set(-30, 90, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, ICE, 0); scene.add(key, key.target);
  const cDay = new THREE.Color('#fff2dc'), cNight = new THREE.Color('#7f9cff'), hDay = new THREE.Color('#cfe0ff'), hNight = new THREE.Color('#3a4a8a');

  // ---------- overlay: snow + stars ----------
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const mkPoints = (n, size, color, opacity, target = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NS = lite ? 60 : 110; const snow = mkPoints(NS, 1.5, '#ffffff', 0.9); const snD = Array.from({ length: NS }, (_, i) => ({ x: (hash3(i, 1, 4) - 0.5) * 130, y: hash3(i, 2, 4) * 120, z: 20, sp: 0.6 + hash3(i, 3, 4) * 0.8, ph: hash3(i, 4, 4) * 6.28 }));
  const NST = 60; const stars = mkPoints(NST, 1.1, '#fff8e0', 0, scene); { const a = stars.geometry.attributes.position; for (let i = 0; i < NST; i++) a.setXYZ(i, (hash3(i, 1, 9) - 0.5) * 120, ICE + 30 + hash3(i, 2, 9) * 60, -150); a.needsUpdate = true; }

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.3, 1).normalize(); const target = new THREE.Vector3();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.5 + 1.5 * k, -3 - 1 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.3 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const scrollAt = (t) => 16 * t - 4 * Math.max(0, t - 2.6) ** 2;
  function update(t) {
    place(t);
    const cf = cntAt(t), cnt = Math.round(cf), k = to > from ? (cf - from) / (to - from) : seg(t, c0, c1), sc = scrollAt(t);
    // sky phase: starts at midnight, turns `cycles - 0.5` times, ends at full day
    const u = seg(t, c0 - 0.15, c1); const ph = (cycles - 0.5) * (1 - (1 - u) ** 1.7); const ang = ph * Math.PI * 2; const night = smooth(clamp01(0.5 + 1.2 * Math.cos(ang)));
    skyD.material.opacity = 1 - night; stars.material.opacity = night * 0.95;
    sun.position.set(-Math.sin(ang) * 46, ICE + 22 - Math.cos(ang) * 46, -150); moon.position.set(Math.sin(ang) * 46, ICE + 22 + Math.cos(ang) * 46, -150);
    key.color.copy(cDay).lerp(cNight, night); key.intensity = 2.5 - 2.0 * night; key.position.set(-Math.sin(ang) * 60 - 10, 90, 60);
    hemi.color.copy(hDay).lerp(hNight, night); hemi.intensity = 1.0 - 0.62 * night; renderer.toneMappingExposure = 1.0 + 0.15 * night;
    slMat.opacity = 0.22 * night; lights.forEach((l) => { l.m.rotation.z = 0.9 + 0.5 * Math.sin(t * 2.2 + l.ph * 4) + l.ph * 0.3; });
    headMat.opacity = 0.12 + 0.4 * night;
    // world scroll
    { const sh = -((sc % P) + P) % P - P * 0.5; ice.forEach((m, j) => m.position.x = sh + j * P); }
    city.position.x = 4 - sc * 0.06; blimps.forEach((b) => { b.b.position.set(b.x - sc * 0.06, ICE + b.y + Math.sin(t * 1.3 + b.ph) * 0.8, -66); b.b.rotation.z = 0.05 * Math.sin(t + b.ph); });
    // trucks bounce over the ruts
    truck.position.set(-20, ICE + 0.5 + Math.abs(Math.sin(t * 9)) * 0.4, 6); truck.rotation.z = 0.012 * Math.sin(t * 7.3);
    truck2.position.set(-66, ICE + 0.5 + Math.abs(Math.sin(t * 9 + 1.3)) * 0.3, -4); truck2.rotation.z = 0.012 * Math.sin(t * 6.1 + 1);
    beams[0].position.set(-20 + 28.5 * 1.45, truck.position.y + 7 * 1.45, 6 + 4.5); beams[0].rotation.x = -Math.PI / 2 + 0.25;
    beams[1].position.set(-66 + 28.5 * 1.3, truck2.position.y + 7 * 1.3, -4 + 4.5); beams[1].rotation.x = -Math.PI / 2 + 0.25;
    { const a = snow.geometry.attributes.position; snD.forEach((s, i) => { const x = ((((s.x - t * (8 + 6 * s.sp) - sc * 0.5) % 130) + 195) % 130) - 65; const y = ((((s.y - t * 14 * s.sp) % 120) + 120) % 120) - 50; a.setXYZ(i, x + Math.sin(t * 2 + s.ph) * 1.5, y, s.z); }); a.needsUpdate = true; }
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
