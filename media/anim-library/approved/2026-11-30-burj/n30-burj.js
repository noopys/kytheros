// Nov 30 (Kytheros Day 21) Q6: "How many floors does the Burj Khalifa have above ground?"
// Night in Downtown Dubai: the Burj Khalifa (Y-shaped plan, spiral setbacks, pinnacle mast) rises from the Burj Lake plaza
// between palms and the city skyline while the Dubai Fountain jets dance. The tower is a faint ghost of its full silhouette;
// as the count climbs a glowing build line sweeps up it and every floor it passes lights its windows. On the guess the
// line tops out, the red beacon blinks, a light shaft shoots up and the fountains burst. Count UP from 0.
// One window row per floor up to CAP rows (a build cap, unrelated to the answer); past it the counter keeps running to the
// real guess while the tower builds with the densest row pattern. The real answer is never used.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';
import { palm } from './models.js';

export const UNIT = 'FLOORS';
export const UNIT1 = 'FLOOR';

// ---------------- private rig (same as the Day 19 scenes) ----------------
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;

function counter({ from = 0, to, c0 = 0.3, c1 = 2.6 }) {
  if (to <= 3) c1 = Math.min(c1, 1.7);
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  return { c0, c1, cntAt, tAt, frac: (t) => (to > from ? clamp01((cntAt(t) - from) / (to - from)) : 1) };
}

function rig({ canvas, W, H, lite, VW = 72, exposure = 1.05, envI = 0.4, ao = 0.4, shadow = 2048 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = envI; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.65 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, metalMat, glowMat);
  const geoOf = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const objOf = (g, castShadow = true, mat = solidMat) => { const grp = new THREE.Group();
    if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = castShadow; m.receiveShadow = true; grp.add(m); }
    if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const vobj = (vox, o = {}) => objOf(geoOf(vox, o), o.shadow !== false, o.mat === 'metal' ? metalMat : solidMat);
  const texOf = (m, fn) => { const d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const a = fn((x + 0.5) / m * 2 - 1, (y + 0.5) / m * 2 - 1); const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * clamp01(a)); }
    const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; disposables.push(t); return t; };   // white rgb + alpha: sRGB tag only so glows share the billboards' shader
  const gTex = texOf(64, (x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 2);
  const starTex = texOf(64, (x, y) => { const r = Math.hypot(x, y); return Math.max(0, 1 - r) ** 3 * 1.4 + Math.exp(-Math.abs(x) * 22) * Math.max(0, 1 - Math.abs(y)) ** 2 + Math.exp(-Math.abs(y) * 22) * Math.max(0, 1 - Math.abs(x)) ** 2; });
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const target = new THREE.Vector3();
  const look = (x, y, z, zoom, d) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(d, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  // lite: no composer at all (no float render target, no output pass): tone mapping + sRGB happen in the material shaders
  let composer = null, gt = null;
  if (!lite) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, cam));
    if (ao > 0) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = ao; composer.addPass(gt); }
    composer.addPass(new OutputPass()); }
  const keyLight = (color, I, pos, ext = 70) => { const k = new THREE.DirectionalLight(color, I); k.position.set(...pos); k.castShadow = true; const s = lite ? Math.min(1024, shadow) : shadow; k.shadow.mapSize.set(s, s);
    Object.assign(k.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 1200 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.05; k.shadow.radius = 3; scene.add(k, k.target); return k; };
  const particles = (n, color, sizeU, opacity = 1, map = gTex, parent = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const m = new THREE.PointsMaterial({ size: sizeU * pxPerUnit, sizeAttenuation: false, map, color, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; disposables.push(t); return { c, g: c.getContext('2d'), t }; };
  return {
    renderer, scene, ov, cam, composer, solidMat, metalMat, glowMat, geoOf, objOf, vobj, gTex, starTex, glow, look, keyLight, particles, canvasTex, disposables, pxPerUnit,
    render: () => { if (composer) composer.render(); else renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); ov.traverse((o) => { if (o.isPoints) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}


// ---------------- scene constants ----------------
const D = 3.45, OUT0 = 3.15;
const H = 144, SC = 0.43;           // tower height in voxels, world units per voxel (tower ~60 units tall)
const MAINF = 0.74, TIERS = 15;     // the stepped body ends at 74% of the height, then the spire
const CAP = 56;                     // max window rows built (build cap; the counter itself runs to the real guess)
const L0 = 18, WING = 5;            // wing length / half width in voxels
const ROW0 = 3, ROW1 = Math.round(H * 0.79);
const WDIR = [90, 210, 330].map((a) => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]);
const STEP = (L0 - 4) / (TIERS / 3);

// Burj Khalifa body: a Y-shaped plan (three wings round a core) that sheds one wing-step per tier in a spiral, then a round
// spire shaft and a thin pinnacle mast. inside() is the whole solid; the model stores skin + thin floor slabs.
function inside(x, y, z) {
  if (y < 0 || y > H) return false;
  const f = y / H;
  if (f < MAINF) {
    const k = Math.min(TIERS - 1, Math.floor(f / MAINF * TIERS));
    const rc = 8.6 - 3.0 * (k / TIERS);
    if (x * x + z * z <= rc * rc) return true;
    for (let j = 0; j < 3; j++) {
      const n = k >= j ? Math.floor((k - j) / 3) + 1 : 0, l = L0 - n * STEP; if (l <= 4.4) continue;
      const u = x * WDIR[j][0] + z * WDIR[j][1], v = -x * WDIR[j][1] + z * WDIR[j][0];
      if (v >= -WING - 0.01 && v <= WING + 0.01 && u >= 0 && u <= l - Math.abs(v) * 0.0) return true;
    }
    return false;
  }
  const r = f < 0.8 ? 3.6 : f < 0.86 ? 2.6 : f < 0.9 ? 1.6 : 0.8;
  return x * x + z * z <= r * r + 0.01;
}

function burjV(n) {
  const v = new Vox(), R = 20;
  const rowTh = n > 0 ? Math.max(1, Math.min(5, Math.round(0.5 * (ROW1 - ROW0) / n))) : 0;
  const rowAt = new Uint8Array(H + 2);
  for (let k = 0; k < n; k++) { const yc = ROW0 + Math.round((k + 0.5) * (ROW1 - ROW0) / n); for (let q = 0; q < rowTh; q++) rowAt[Math.min(H, yc - Math.floor(rowTh / 2) + q)] = 1; }
  const GL = ['#2f4a7c', '#35527f', '#2c4574'], FIN = ['#8ea5c8', '#8097bd'];
  for (let y = 0; y <= H; y++) for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    if (!inside(x, y, z)) continue;
    const skin = !inside(x + 1, y, z) || !inside(x - 1, y, z) || !inside(x, y, z + 1) || !inside(x, y, z - 1) || !inside(x, y + 1, z);
    if (!skin) { if (y % 3 === 0) v.set(x, y, z, '#1b2447'); continue; }
    const top = !inside(x, y + 1, z);
    if (y > H * 0.86 || top && y < H * MAINF) { v.set(x, y, z, top ? '#b9c9e2' : '#a3b6d4'); continue; }   // setback ledges and the pinnacle read as bright metal
    const fin = (x + 2 * z + 64) % 3 === 0;
    if (fin) { v.set(x, y, z, FIN[(x + z + 64) & 1]); continue; }
    if (rowAt[y]) { const lit = hash3(x, y, z + 7) > 0.35; v.set(x, y, z, lit ? (hash3(x, y, z) > 0.35 ? '#ffcf7a' : '#ffe6a8') : '#31456f', lit); continue; }
    v.set(x, y, z, GL[Math.floor(hash3(x, y >> 1, z) * 3)]);
  }
  return v;
}

// the lake front, palms and the Dubai skyline (scale 0.5)
function blockV(x0, x1, yTop, seed, tint = 0) { const v = new Vox(); const C = ['#1c2246', '#20274e', '#1a1f40'];
  for (let x = x0; x <= x1; x++) for (let y = 0; y <= yTop; y++) {
    const win = x % 2 === 0 && y % 3 === 1 && x > x0 && x < x1 && y < yTop - 1 && y > 3;
    if (win && hash3(x, y, seed) > 0.5) v.set(x, y, 0, hash3(x, y, seed + 1) > 0.5 ? '#ffd98a' : '#9fc8ff', true);
    else v.set(x, y, 0, C[Math.floor(hash3(x, y, seed + 7) * 3)]); if (x === x0 || x === x1) for (let z = -1; z >= -3; z--) v.set(x, y, z, '#171c3a'); }
  for (let x = x0 - 1; x <= x1 + 1; x++) v.set(x, yTop + 1, 0, '#323a68');
  return v; }
function lakeV() { const v = new Vox(), X = 84;
  for (let x = -X; x <= X; x++) for (let z = 0; z <= 44; z++) for (let y = -40; y <= -1; y++) {
    const edge = y === -1; const w = hash3(x >> 1, y, z >> 1);
    const refl = edge && Math.abs(x) < 9 && w > 0.4 && z < 36; const c = edge ? (w > 0.88 ? '#5fb8f0' : w > 0.5 ? '#1f5390' : '#1b4a82') : y > -4 ? (w > 0.5 ? '#173f72' : '#163a6a') : y > -8 ? '#0f2c55' : '#0b1f40';
    const fr = z === 44 && y > -18 && y < -1 && (-y) % 2 === 0 && Math.abs(x - Math.round(2 * Math.sin(y * 1.3))) < 7 - (-y) * 0.32 && hash3(x, y, 9) > 0.18;
    if (z === 44 || edge) v.set(x, y, z, refl || fr ? (fr ? (y > -9 ? '#e0b46a' : '#a98048') : '#ffd48a') : c, (edge && w > 0.93) || refl); }
  return v; }
function plazaV() { const v = new Vox();   // stone podium round the tower base + promenade
  for (let x = -50; x <= 50; x++) for (let z = -26; z <= 6; z++) for (let y = -40; y <= -1; y++) if (y === -1 || z === 6 || x === -50 || x === 50) v.set(x, y, z, hash3(x, y, z) > 0.5 ? '#2c3562' : '#272f5a');
  for (let x = -26; x <= 26; x++) for (let z = -16; z <= 6; z++) { const e = Math.abs(x) > 24 || z > 5; v.set(x, 0, z, e ? '#59639a' : '#444e86'); if (x % 5 === 0 && z % 5 === 0) v.set(x, 0, z, '#ffd98a', true); }
  return v; }

export function createScene({ canvas, W, H: HH, from = 0, to = 40, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const aspect = W / HH, VIEWH = 76;
  const R = rig({ canvas, W, H: HH, lite, VW: Math.max(50, VIEWH * aspect), exposure: 1.1, envI: 0.5, ao: 0 });
  const { scene } = R; R.renderer.localClippingEnabled = true;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 });
  const N = Math.min(to, CAP);
  const disp = (...a) => { R.disposables.push(...a); return a[0]; };
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, o); g.position.set(...pos); parent.add(g); return g; };
  const GY = 0;                       // ground (plaza top)
  const camDir = new THREE.Vector3(0.07, -0.27, 1).normalize();
  const TOP = H * SC;

  // ---- the tower: clipped at the build line; a faint ghost of the full silhouette stays above it ----
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), planeG = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const geo = R.geoOf(burjV(N), { scale: SC, jitter: 0.03, sky: 0.6, center: [0, 0, 0] });
  const tMat = disp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4, clippingPlanes: [plane], clipShadows: true }));
  const gMat = disp(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, clippingPlanes: [plane], clipShadows: true }));
  const ghMat = disp(new THREE.MeshBasicMaterial({ color: '#79a8ff', transparent: true, opacity: 0.14, depthWrite: false, clippingPlanes: [planeG] }));
  const tower = new THREE.Group(); tower.position.set(0, GY, -3); scene.add(tower);
  const tm = new THREE.Mesh(geo.solid, tMat); tm.castShadow = true; tm.receiveShadow = true; tower.add(tm);
  if (geo.glow) tower.add(new THREE.Mesh(geo.glow, gMat));
  tower.add(new THREE.Mesh(geo.solid, ghMat));

  // ---- surroundings ----
  add(plazaV(), { scale: 0.5, jitter: 0.03, center: [0, 0, 0] }, [0, GY, 0]);
  add(lakeV(), { scale: 0.5, jitter: 0.02, center: [0, 0, 0] }, [0, GY - 0.5, 3.2]);
  const sky = new THREE.Group(); scene.add(sky);
  [[-52, -34, 26, 3], [-33, -22, 40, 5], [-21, -14, 22, 7], [14, 22, 30, 9], [24, 34, 46, 11], [36, 52, 24, 13]].forEach(([a, b, h, s]) => add(blockV(a, b, h, s), { scale: 0.5, jitter: 0.03, center: [0, 0, 0] }, [0, GY, -34], sky));
  add(blockV(-70, -52, 16, 17), { scale: 0.5, jitter: 0.03, center: [0, 0, 0] }, [0, GY, -34], sky); add(blockV(52, 70, 18, 19), { scale: 0.5, jitter: 0.03, center: [0, 0, 0] }, [0, GY, -34], sky);
  for (const [x, z, h, s, l] of [[-20, 7, 15, 1, 1], [20, 7, 13, 2, -1], [-30, 3, 12, 3, 1], [31, 4, 14, 4, -1]]) add(palm(h, s, l), { scale: 0.5, jitter: 0.04, center: [0, 0, 0] }, [x, GY, z]);

  // ---- fountain jets on the lake (Dubai Fountain): droplets on parabolas, taller as the tower rises, big finale ----
  const NJ = 14, NDR = 16, fount = R.particles(NJ * NDR, '#cfeaff', 0.8, 0.95, R.gTex, scene);
  const fP = fount.geometry.attributes.position, fC = fount.geometry.attributes.color;
  const jets = Array.from({ length: NJ }, (_, i) => { const s = i < 7 ? -1 : 1, k = (i % 7); return { x: s * (9 + k * 3.6), z: 8 + (k % 3) * 7, ph: hash3(i, 3, 5) * 3 }; });

  // ---- the build line: sweep glow band + welding sparks round the tip ----
  const band = R.glow('#ffd27a', 1, 0.0, scene); band.scale.set(15, 3.4, 1);
  const NSP = 24, sparks = R.particles(NSP, '#ffe7a8', 0.55, 1, R.starTex, scene); const sP = sparks.geometry.attributes.position, sC = sparks.geometry.attributes.color;
  const lineL = new THREE.PointLight('#ffd890', 0, 40, 1.4); scene.add(lineL);
  // beacon + finale shaft
  const beacon = R.glow('#ff5a5a', 1, 0, scene); beacon.scale.set(5, 5, 1);
  const shaftT = R.canvasTex(64, 256); { const g = shaftT.g, gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(26, 256); g.lineTo(38, 256); g.lineTo(34, 0); g.lineTo(30, 0); g.closePath(); g.fill(); shaftT.t.needsUpdate = true; }
  const shaftM = disp(new THREE.MeshBasicMaterial({ map: shaftT.t, color: '#bcd8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const shaft = new THREE.Mesh(disp(new THREE.PlaneGeometry(10, 15).translate(0, 7.5, 0)), shaftM); shaft.position.set(0, TOP + GY - 3, 0.5); scene.add(shaft);
  const sprkE = NSP;

  // ---- lights ----
  scene.add(new THREE.HemisphereLight('#9fb4ff', '#2a1d3a', 0.8));
  const key = R.keyLight('#dfe9ff', 1.9, [-60, 80, 90], 62); key.target.position.set(0, 24, 0); key.target.updateMatrixWorld();
  const warm = new THREE.PointLight('#ffb067', 220, 70, 1.4); warm.position.set(0, 6, 22); scene.add(warm);
  const cy = new THREE.PointLight('#4fc8ff', 140, 80, 1.3); cy.position.set(30, 14, 18); scene.add(cy);
  const mg = new THREE.PointLight('#ff5fa8', 100, 80, 1.3); mg.position.set(-30, 12, 18); scene.add(mg);

  const E = new THREE.Vector3();
  function update(t) {
    const cf = cnt.cntAt(t), count = t >= cnt.c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const k = to > 0 ? cnt.frac(t) : easeOutCubic(seg(t, cnt.c0, cnt.c1));
    const ts = t - cnt.c1, fin = ts > 0 ? smooth(seg(ts, 0, 0.35)) : 0, land = ts > 0 ? Math.exp(-2.6 * ts) : 0;
    const ly = k * TOP + (k >= 1 ? 0.3 : 0);                       // build line height above the ground
    plane.constant = ly + GY + 0.001; planeG.constant = -(ly + GY);
    // tower width at the line -> glow band
    const f = k, wHalf = f < MAINF ? (8 + 8 * (1 - f / MAINF)) * SC : 1.6 * SC * 2;
    band.position.set(0, ly + GY, 4); band.scale.set(Math.max(6, wHalf * 2.6 + 4), 3.6, 1); band.material.opacity = (k > 0 && k < 1 ? 0.55 : 0.55 * (1 - fin)) * (to > 0 ? 1 : 0.6);
    lineL.position.set(0, ly + GY + 2, 12); lineL.intensity = (k > 0 && k < 1 ? 140 : 0) + 160 * land;
    // sparks
    for (let s = 0; s < NSP; s++) { const live = k > 0 && k < 1 ? 1 : 0, a = (hash3(s, 1, 2) * 6.28) + t * 5, cyc = (t * 3.2 + hash3(s, 3, 4)) % 1;
      sP.setXYZ(s, Math.cos(a) * wHalf * 0.9 + (hash3(s, 5, 6) - 0.5) * 2, ly + GY + 0.4 + cyc * 3.2 * (hash3(s, 6, 7) + 0.3) - cyc * cyc * 2, Math.sin(a) * wHalf * 0.9 + 3);
      const b = live * (1 - cyc) * 1.2; sC.setXYZ(s, b, b * 0.82, b * 0.45); }
    sP.needsUpdate = sC.needsUpdate = true;
    // fountain
    const rise = 0.35 + 0.65 * k, burst = ts > 0 ? Math.exp(-1.6 * ts) * Math.min(1, ts * 8) : 0;
    for (let j = 0; j < NJ; j++) { const J = jets[j]; for (let d = 0; d < NDR; d++) {
      const u = ((t * 0.9 + J.ph + d / NDR) % 1), hgt = (7 + 5 * hash3(j, 7, 1)) * rise + 11 * burst * (0.5 + hash3(j, 9, 2)), yy = GY + 1 + hgt * 4 * u * (1 - u);
      const sw = (u - 0.5) * 3 * (j < 7 ? -1 : 1) * (1 + burst);
      fP.setXYZ(j * NDR + d, J.x + sw * 0.4, yy, J.z); const b = 0.9 * Math.sin(u * Math.PI) ** 0.6 * (0.55 + 0.45 * (to > 0 ? 1 : 0.4)); fC.setXYZ(j * NDR + d, 0.8 * b, 0.95 * b, b); } }
    fP.needsUpdate = fC.needsUpdate = true;
    // beacon + shaft
    const blink = Math.sin(t * 7) > 0 ? 1 : 0.25;
    beacon.position.set(0, TOP + GY + 0.6, 1.5); beacon.material.opacity = (k >= 0.999 ? 0.35 + 0.65 * blink : 0) * fin + 0.6 * land;
    shaft.material.opacity = 0.38 * fin * (0.8 + 0.2 * Math.sin(t * 9)) + 0.4 * land;
    // camera: static framing, small push-in at the landing
    const zoom = 1 + 0.03 * smooth(seg(t, cnt.c1 - 0.2, cnt.c1 + 0.7));
    R.look(0, 31.8, 0, zoom, camDir);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
