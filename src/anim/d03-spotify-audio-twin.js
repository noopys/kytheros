// Dec 3 (Kytheros Day 24) Q1 answer animation: "Spotify Audio Twin" (Spotify Wrapped's secret "Audio Twin" abroad; how many monthly users must you search?).
// Night stage: a purple-hoodie listener with green headphones ("You", left) and an identical-outfit twin (right, a dim silhouette with a gold "?" because
// Wrapped never says who) stand on a slab over an equalizer, with a voxel Spotify logo above a spinning voxel Earth. The count is users searched: green
// listener pins pop on the continents as it climbs (the pin fraction is relative to the guess, so nothing hints at the real total). When it lands the twin
// lights up, a glowing headphone cable lights between them, and both hop with music notes. Plays for any guess (0, 3, 1e12 ok).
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
export const UNIT = 'MILLION USERS';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.22 };
const MAXN = 1e15, VW = 88;
const GREEN = '#1ed760', R = 22, NPIN = 64;

// ---------------- models ----------------
// rough world map: blobs [lon, lat, rx, ry] in degrees
const LAND = [[-100, 46, 34, 22], [-98, 22, 12, 9], [-42, 72, 14, 8], [-60, -14, 15, 26], [-68, -42, 6, 14], [18, 4, 22, 30], [14, 52, 20, 10], [-3, 41, 8, 6],
  [88, 52, 52, 20], [78, 22, 10, 12], [112, 12, 12, 10], [135, -25, 17, 11], [138, 36, 5, 8], [47, 24, 10, 10], [47, -19, 3, 8], [120, -3, 10, 4]];
const landAt = (lon, lat, nz) => { for (const [lo, la, rx, ry] of LAND) { let dl = lon - lo; dl = ((dl + 540) % 360) - 180; const d = (dl / rx) ** 2 + ((lat - la) / ry) ** 2; if (d < 1 + 0.55 * (nz - 0.5)) return true; } return false; };
const lonLat = (x, y, z) => { const r = Math.hypot(x, y, z) || 1; return [Math.atan2(x, z) * 180 / Math.PI, Math.asin(y / r) * 180 / Math.PI]; };
function globeVox() {
  const v = new Vox();
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const d = Math.hypot(x, y, z); if (d > R + 0.3 || d < R - 2.2) continue;
    const [lo, la] = lonLat(x, y, z); const nz = hash3(Math.floor(x / 3), Math.floor(y / 3), Math.floor(z / 3)); const j = hash3(x, y, z);
    let c;
    if (Math.abs(la) > 76) c = j > 0.5 ? '#f4f8ff' : '#dfe9fb';
    else if (landAt(lo, la, nz)) c = Math.abs(la) < 26 && lo > -20 && lo < 55 ? (j > 0.5 ? '#e3a24a' : '#cf8a38') : (j > 0.6 ? '#f3d27a' : j > 0.25 ? '#e9b95c' : '#d9a24a');
    else c = j > 0.6 ? '#2d6fe0' : j > 0.2 ? '#2563d2' : '#1f55bd';
    v.set(x, y, z, c);
  }
  return { m: v.m, inside: (x, y, z) => Math.hypot(x, y, z) < R - 2.2 };
}
function personVox({ skin, hair, bun = false, phone = false }) {
  const v = new Vox(); const HOOD = '#8a4dff', HOODD = '#6a33d6', PINK = '#ff5fa2', PANT = '#262b55', HP = '#15101f';
  v.box(-2, 1, -1, -1, 5, 1, PANT); v.box(1, 1, -1, 2, 5, 1, PANT); v.box(-2, 0, -1, -1, 0, 2, '#f6f6f2'); v.box(1, 0, -1, 2, 0, 2, '#f6f6f2');      // legs + sneakers
  v.box(-3, 6, -2, 3, 12, 2, HOOD); v.box(-3, 9, -2, 3, 9, 2, PINK); v.box(-1, 6, 2, 1, 7, 2, HOODD);                                                   // hoodie, pink stripe, pocket
  v.box(-4, 7, -1, -4, 12, 1, HOOD); v.box(4, 7, -1, 4, 12, 1, HOOD); v.set(-4, 6, 0, skin); v.set(4, 6, 0, skin);                                       // arms
  if (phone) { v.box(4, 10, 1, 4, 12, 3, HOOD); v.set(4, 13, 3, skin); }
  v.box(-1, 13, -1, 1, 13, 1, skin);                                                                                                                     // neck
  v.box(-3, 14, -3, 3, 19, 3, skin);                                                                                                                      // head
  v.box(-3, 19, -3, 3, 20, 3, hair); v.box(-3, 17, -3, -3, 19, 0, hair); v.box(3, 17, -3, 3, 19, 0, hair); v.box(-3, 18, -3, 3, 18, -2, hair); v.box(-2, 18, 3, 2, 18, 3, hair);   // hair + fringe
  if (bun) { v.box(-1, 21, -3, 1, 23, -1, hair); }
  v.set(-2, 16, 3, '#17122b'); v.set(2, 16, 3, '#17122b'); v.set(-2, 15, 3, '#17122b'); v.set(2, 15, 3, '#17122b');                                         // eyes
  v.box(-1, 14, 3, 1, 14, 3, '#7a2f2f'); v.set(-3, 15, 3, '#ff9aa8'); v.set(3, 15, 3, '#ff9aa8');                                                         // smile + cheeks
  v.box(-4, 20, -1, 4, 20, 1, HP); v.box(-4, 17, -1, -4, 19, 1, HP); v.box(4, 17, -1, 4, 19, 1, HP);                                                      // headphone band
  const cups = new Vox();
  [-1, 1].forEach((s) => { cups.box(s * 4, 14, -2, s * 5, 18, 2, GREEN, true); cups.box(s * 5, 15, -1, s * 5, 17, 1, '#8dffb4', true); });              // glowing green ear cups
  v.add(cups);
  if (phone) { for (let y = 10; y <= 13; y++) for (let x = 5; x <= 6; x++) v.set(x, y, 3, GREEN, true); }
  return v;
}
function glyphVox(rows, hex) { const v = new Vox(); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') { v.set(x, rows.length - 1 - y, 0, hex, true); v.set(x, rows.length - 1 - y, 1, hex, true); } })); return v; }
function logoVox() {
  const v = new Vox(); const r0 = 10;
  for (let x = -r0; x <= r0; x++) for (let y = -r0; y <= r0; y++) if (x * x + y * y <= r0 * r0 + 1) { v.set(x, y, 0, GREEN, true); v.set(x, y, 1, GREEN, true); }
  [[8.4, 4.0, 2], [7.0, 0.0, 2], [5.6, -3.6, 2]].forEach(([w, y0, th]) => { for (let x = -Math.floor(w); x <= Math.floor(w); x++) { const yy = y0 + 1.3 * (1 - (x / w) ** 2); for (let k = 0; k < th; k++) v.set(x, Math.round(yy) + k, 2, '#0a0a0a', true); } });
  return v;
}
function slabVox() { const v = new Vox(); for (let x = -26; x <= 26; x++) for (let y = -4; y <= 0; y++) for (let z = -5; z <= 5; z++) v.set(x, y, z, y === 0 ? ((z === 5 || z === -5) ? GREEN : '#3b2c8f') : y > -2 ? '#2a2070' : '#1c1650', y === 0 && (z === 5)); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; break; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const progAt = (t) => easeOutCubic(seg(t, c0, c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.32; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }); disposables.push(solidMat);
  const twinMat = solidMat.clone(); disposables.push(twinMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2; const floorY = -hh + 11;

  // ---- sky ----
  const bgTex = gradTex([[0, '#070622'], [0.5, '#130e46'], [0.85, '#251470'], [1, '#3a1c80']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bg.position.set(0, 0, -120); scene.add(bg); disposables.push(bg.geometry, bg.material);
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; return t; })(); disposables.push(gTex);
  const mkPoints = (n, size, color, opacity, target = scene, additive = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NST = lite ? 40 : 80; const stars = mkPoints(NST, 1.0, '#ffffff', 0.9); const stD = Array.from({ length: NST }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 100, y: (hash3(i, 2, 9) - 0.5) * 130, ph: hash3(i, 3, 9) * 6.28 }));
  const halo = (color, op, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set(x, y, z); scene.add(m); disposables.push(m.geometry, m.material); return m; };
  const gy = -6; const haloG = halo('#27d070', 0.28, 86, 0, gy, -14); halo('#9a4dff', 0.3, 110, 0, -20, -30);

  // ---- globe + pins ----
  const globe = new THREE.Group(); globe.position.set(0, gy, 0); scene.add(globe);
  const gm = objOf(geoOf(globeVox(), { jitter: 0.035 })); globe.add(gm);
  const pinGeo = new THREE.BoxGeometry(1.5, 1.5, 3.4); disposables.push(pinGeo); const pinMat = new THREE.MeshBasicMaterial({ color: GREEN, toneMapped: false }); disposables.push(pinMat);
  const capGeo = new THREE.BoxGeometry(2.4, 2.4, 1); disposables.push(capGeo); const capMat = new THREE.MeshBasicMaterial({ color: '#c8ffd9', toneMapped: false }); disposables.push(capMat);
  const pins = []; { const cand = []; const N = 700; for (let i = 0; i < N; i++) { const yy = 1 - 2 * (i + 0.5) / N, rr = Math.sqrt(1 - yy * yy), th = i * 2.399963; const x = Math.cos(th) * rr, z = Math.sin(th) * rr; if (Math.abs(yy) > 0.82) continue; const [lo, la] = lonLat(x, yy, z); const nz = hash3(Math.floor(x * R / 3), Math.floor(yy * R / 3), Math.floor(z * R / 3)); if (landAt(lo, la, nz) && hash3(i, 7, 7) > 0.42) cand.push([x, yy, z]); }
    const pick = []; cand.forEach((c, i) => { if (pick.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) > 0.2)) pick.push(c); });
    const order = pick.slice(0, NPIN).map((c, i) => ({ c, k: hash3(i, 3, 5) })).sort((a, b) => a.k - b.k);
    order.forEach(({ c }, i) => { const n = new THREE.Vector3(...c).normalize(); const g = new THREE.Group(); const body = new THREE.Mesh(pinGeo, pinMat); body.position.z = 1.7; const cap = new THREE.Mesh(capGeo, capMat); cap.position.z = 3.7; g.add(body, cap);
      g.position.copy(n).multiplyScalar(R + 0.2); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); g.scale.setScalar(0.0001); globe.add(g); pins.push({ g, th: (i + 0.5) / order.length }); }); }
  // search ring around the globe
  const ringMat = new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(R + 4.2, R + 4.9, 72), ringMat); ring.position.set(0, gy, 3); scene.add(ring); disposables.push(ring.geometry, ringMat);

  // ---- logo ----
  const logo = objOf(geoOf(logoVox(), { jitter: 0 }), solidMat, false); logo.scale.setScalar(0.88); scene.add(logo);

  // ---- slab, equalizer ----
  const slab = objOf(geoOf(slabVox(), { jitter: 0.04 })); slab.position.set(0, floorY - 0.5, -2); slab.scale.setScalar(1.7); scene.add(slab);
  const NB = 30; const barGeo = new THREE.BoxGeometry(2.4, 1, 2.4); barGeo.translate(0, 0.5, 0); disposables.push(barGeo);
  const bars = new THREE.InstancedMesh(barGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), NB); bars.frustumCulled = false; scene.add(bars); disposables.push(bars.material, bars);
  const bc = new THREE.Color(); for (let i = 0; i < NB; i++) { bc.set(i % 3 === 0 ? '#ff5fa2' : i % 3 === 1 ? '#a070ff' : '#1ed760').multiplyScalar(0.55); bars.setColorAt(i, bc); }
  const dummy = new THREE.Object3D();

  // ---- the two listeners ----
  const youO = objOf(geoOf(personVox({ skin: '#f0b98a', hair: '#5a3a22', phone: true }), { jitter: 0.04, sky: 0.5 })); const twinO = objOf(geoOf(personVox({ skin: '#9a6340', hair: '#1c1214', bun: true }), { jitter: 0.04, sky: 0.5 }), twinMat);
  const SC = 1.25; const youX = -29, twinX = 29, footY = floorY + 1.4;
  youO.scale.setScalar(SC); twinO.scale.setScalar(SC); youO.rotation.y = 0.5; twinO.rotation.y = -0.5; scene.add(youO, twinO);
  const qm = objOf(geoOf(glyphVox(['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'], '#ffd23a'), { jitter: 0 }), solidMat, false); qm.scale.setScalar(1.3); scene.add(qm);

  // ---- cable (headphone cord) between the two heads + music notes ----
  const NC = 46; const cable = mkPoints(NC, 2.0, '#6dffa6', 0.0); const cableDim = mkPoints(NC, 1.1, '#6a4dd0', 0.7);
  const NN = 14; const notes = mkPoints(NN, 3.4, '#ff8fc2', 0.0); const noteD = Array.from({ length: NN }, (_, i) => ({ s: i % 2 ? 1 : -1, ph: hash3(i, 1, 2), dx: (hash3(i, 2, 2) - 0.5) * 14 }));
  const cabP = (u) => { const ax = youX + 2, ay = footY + 22, bx = twinX - 2; const x = ax + (bx - ax) * u; const y = ay - 1 - Math.sin(u * Math.PI) * 6 - 0 * x; return [x, y, 6]; };

  // ---- light ----
  scene.add(new THREE.HemisphereLight('#9a8cff', '#2a1a60', 1.0));
  const key = new THREE.DirectionalLight('#fff0e0', 2.8); key.position.set(-40, 70, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff5fa2', 0.9); rim.position.set(50, 30, -40); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#38ff9a', 0.6); rim2.position.set(-50, -10, -30); scene.add(rim2);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 800);
  const dir = new THREE.Vector3(0.05, 0.1, 1).normalize();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const dark = new THREE.Color('#383c78'), white = new THREE.Color('#ffffff');
  function update(t) {
    const cnt = Math.round(cntAt(t)), p = progAt(t), ts = t - c1; const after = to >= 0 ? seg(t, c1 - 0.25, c1 + 0.25) : 0; const hop = ts > 0 ? Math.abs(Math.sin(ts * 9)) * 3.2 * Math.exp(-2.2 * ts) : 0;
    const spin = 0.5 + 3.1 * p + t * 0.25; globe.rotation.set(0.32, spin, -0.12);
    pins.forEach(({ g, th }) => { const s = clamp01((p - th) / (2.5 / pins.length)); g.scale.setScalar(p >= th ? Math.max(0.0001, 1 + 0.7 * Math.sin(s * Math.PI) * (1 - s * 0.3)) * smooth(clamp01(s * 3)) : 0.0001); });
    ring.rotation.set(1.25 + Math.sin(t * 1.2) * 0.1, 0.2, t * 1.4); ringMat.opacity = 0.2 + 0.4 * (1 - p) + 0.3 * Math.exp(-6 * Math.max(0, ts)) * (ts >= 0 ? 1 : 0); ring.scale.setScalar(1 + 0.04 * Math.sin(t * 6) + 0.08 * Math.exp(-5 * Math.max(0, ts)) * (ts >= 0 ? 1 : 0));
    haloG.material.opacity = 0.2 + 0.2 * p;
    logo.position.set(0, gy + R + 9.5 + Math.sin(t * 2.2) * 0.8 + hop * 0.5, 6); logo.rotation.y = Math.sin(t * 1.3) * 0.2; logo.rotation.z = Math.sin(t * 0.9) * 0.05;
    youO.position.set(youX, footY + hop, 4); twinO.position.set(twinX, footY + hop * 0.95, 4);
    const bob = 0.4 * Math.sin(t * 7); youO.position.y += (ts < 0 ? bob : 0); twinO.position.y += (ts < 0 ? 0.4 * Math.sin(t * 7 + 1.6) * (1 - after) : 0);
    twinMat.color.copy(dark).lerp(white, smooth(after));
    qm.position.set(twinX - 3.2, footY + 29 + hop + Math.sin(t * 3) * 0.7, 5); qm.rotation.y = -0.3 + Math.sin(t * 2) * 0.15; qm.scale.setScalar(1.3 * (1 + 0.15 * Math.exp(-6 * Math.max(0, ts)) * (ts >= 0 ? 1 : 0)));
    // equalizer
    const lvl = 0.35 + 0.65 * Math.sin(Math.min(1, (t - 0.1) / 0.5) * 1.57) * (1 - 0.4 * seg(t, c1, TL.D)) + 0.25 * (ts > 0 ? 1 : 0);
    for (let i = 0; i < NB; i++) { const x = -43 + i * (86 / (NB - 1)); const h = 1.5 + lvl * 7 * (0.35 + 0.65 * Math.abs(Math.sin(t * 6.3 + i * 0.83) * Math.cos(t * 3.1 + i * 0.37))); dummy.position.set(x, floorY - 2, -9); dummy.scale.set(1, h, 1); dummy.updateMatrix(); bars.setMatrixAt(i, dummy.matrix); }
    bars.instanceMatrix.needsUpdate = true;
    // cable: dim all along; a bright pulse train runs You -> Twin while counting; fully lit once they connect
    { const a = cable.geometry.attributes.position, d = cableDim.geometry.attributes.position; for (let i = 0; i < NC; i++) { const u = i / (NC - 1); const [x, y, z] = cabP(u); d.setXYZ(i, x, y, z - 0.5);
        const pu = ((t * 0.9 - u) % 0.35 + 0.35) % 0.35; const on = ts < 0 ? Math.exp(-pu * 30) : 1; const live = ts < 0 ? (t > c0 ? 1 : 0) : 1; a.setXYZ(i, x, y + (ts < 0 ? 0 : Math.sin(u * 30 - ts * 14) * 0.5 * Math.exp(-3 * ts)), z); void on; void live; }
      a.needsUpdate = true; d.needsUpdate = true; cable.material.opacity = ts < 0 ? 0.5 * Math.min(1, (t - c0) / 0.3 > 0 ? 1 : 0) * 0.9 : 0.95; cableDim.material.opacity = 0.8 * (1 - smooth(after)); cable.material.size = (ts < 0 ? 1.7 : 2.4) * pxPerUnit; }
    // notes
    { const a = notes.geometry.attributes.position; noteD.forEach((n, i) => { const k = ts > 0 ? ((ts * 0.8 + n.ph) % 1) : 0; const sx = n.s > 0 ? twinX : youX; a.setXYZ(i, sx + n.dx * k * n.s * 0.5 + Math.sin(k * 9 + i) * 1.4, footY + 25 + k * 22, 7); }); a.needsUpdate = true; notes.material.opacity = ts > 0 ? 0.9 * (1 - seg(t, TL.outStart - 0.3, TL.D)) : 0; }
    { const a = stars.geometry.attributes.position; stD.forEach((s, i) => a.setXYZ(i, s.x, s.y + 0.0, -100 + 0.01 * Math.sin(t * 3 + s.ph))); a.needsUpdate = true; stars.material.opacity = 0.75; }
    const z = 1 + 0.025 * smooth(seg(t, c1 - 0.6, TL.D)); cam.zoom = z; cam.position.copy(dir).multiplyScalar(300); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
