// Nov 29 (Kytheros Day 20) Q6: "The Times Square New Year's Eve ball is covered in how many Waterford crystals?"
// New Year's Eve on the roof of One Times Square: the geodesic ball sits at the top of its flagpole mast above the giant
// unlit "2027" numerals; the Times Square canyon of glowing screens (generic art, no brands) behind,
// searchlights sweeping the night sky. As the count climbs the ball DROPS down the pole and every count step is one
// triangular Waterford crystal clicking onto its geodesic frame (growing out from the front for small guesses, filling top
// to bottom over the whole ball for big ones), each one flashing in, then glittering in the ball's slow colour wave. On the guess
// the ball lands on the numerals, "2027" lights up, the ball flares and confetti blasts out. Count UP from 0.
// One crystal per count step up to CAP (a build cap, unrelated to the answer); past it the counter keeps running to the
// real guess while the fully dressed ball keeps dropping. The real answer is never used.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'CRYSTALS';
export const UNIT1 = 'CRYSTAL';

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
const BR = 11.5;                  // ball radius (12.5 ft ball)
const Y_TOP = 17, Y_END = -3.2;   // ball centre: top of the pole -> resting just above the numerals
const ROOF = -28.5;               // roof of One Times Square
const NUM_Y = -16.4;              // top of the numerals
const PAL = ['#ffd24a', '#ff6fae', '#62dcff', '#a58bff', '#ffffff', '#7dffb6'];

// 5x7 pixel digits for the year numerals
const DIG = { 2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 0: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'] };
const YEAR = '2027';

// numerals: each pixel is one chunky bulb (3x3 voxels, 1 voxel gap), scale 0.4 -> 1.6 units per pixel. Returns {bulbs, frame}
function numeralsV() { const bulbs = new Vox(), frame = new Vox();
  const pw = 4, cols = YEAR.length * 5 + (YEAR.length - 1); const x0 = -Math.floor(cols * pw / 2);
  for (let d = 0; d < YEAR.length; d++) { const rows = DIG[YEAR[d]];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { if (rows[r][c] !== '1') continue;
      const px = x0 + (d * 6 + c) * pw, py = -r * pw - 3;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const corner = (i === 0 || i === 2) && (j === 0 || j === 2);
        bulbs.set(px + i, py - j, 1, corner ? '#4c5280' : '#6a7099'); if (!corner) bulbs.set(px + i, py - j, 2, i === 1 && j === 1 ? '#9ca2c4' : '#7c82a8'); } } }
  // steel frame behind the numerals + legs down to the roof
  const fx0 = x0 - 3, fx1 = x0 + cols * pw + 1, fy0 = -7 * pw - 4, fy1 = 1;
  for (let x = fx0; x <= fx1; x++) for (let y = fy0; y <= fy1; y++) { const edge = x === fx0 || x === fx1 || y === fy0 || y === fy1;
    if (edge) frame.set(x, y, -1, '#59618c'); }   // steel edge only: no braces through the digits; the mesh backing is one textured plane
  for (const lx of [fx0 + 4, fx1 - 4, Math.round((fx0 + fx1) / 2)]) for (let y = fy0 - 12; y < fy0; y++) { frame.set(lx, y, -1, '#4b537e'); frame.set(lx + 1, y, -1, '#3d4470'); }
  return { bulbs, frame, fx0, fx1, fy0, fy1 }; }

// lattice flagpole mast (scale 0.5): 4 chords, X bracing every 4 voxels
function mastV(h) { const v = new Vox(); const C = '#8e96b8', Cd = '#5b6390';
  for (let y = 0; y <= h; y++) { for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) v.set(x, y, z, C);
    const k = y % 8; if (k < 4) { v.set(-2 + k, y, 2, Cd); v.set(-2 + k, y, -2, Cd); v.set(2, y, -2 + k, Cd); } else { v.set(2 - (k - 4), y, 2, Cd); v.set(2 - (k - 4), y, -2, Cd); v.set(-2, y, 2 - (k - 4), Cd); }
    if (y % 8 === 0) for (let i = -2; i <= 2; i++) { v.set(i, y, 2, C); v.set(i, y, -2, C); v.set(2, y, i, C); v.set(-2, y, i, C); } }
  for (let y = h + 1; y <= h + 4; y++) v.set(0, y, 0, '#ffc21a');                 // gold finial
  v.set(0, h + 5, 0, '#ff5a5a', true);                                            // aviation light
  return v; }

// One Times Square top: narrow tower, roof parapet, setbacks (scale 0.5)
function towerV(x0, x1, yTop, yBot) { const v = new Vox(); const S = ['#272e57', '#2c3460', '#242a50'];
  for (let x = x0; x <= x1; x++) for (let y = yBot; y <= yTop; y++) { const c = S[Math.floor(hash3(x >> 1, y >> 1, 3) * 3)];
    v.set(x, y, 0, c); if (x === x0 || x === x1) for (let z = -1; z >= -3; z--) v.set(x, y, z, '#1f2548'); }   // the camera looks slightly up: no roof top / deep sides needed
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = -4; z <= 1; z++) { v.set(x, yTop + 1, z, z === 1 || x === x0 - 1 || x === x1 + 1 ? '#8a92b8' : '#3a4270'); }
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = yTop + 2; y <= yTop + 3; y++) v.set(x, y, 1, '#a9b0cf');   // parapet
  return v; }

// side buildings of the Times Square canyon (scale 1): dark blocks with lit windows; billboards are textured planes
function blockV(x0, x1, yTop, yBot, seed) { const v = new Vox(); const C = ['#1c2246', '#20274e', '#1a1f40'];
  for (let x = x0; x <= x1; x++) for (let y = yBot; y <= yTop; y++) {
    const win = x % 2 === 0 && y % 3 === 0 && x > x0 && x < x1 && y < yTop - 1;
    if (win && hash3(x, y, seed) > 0.55) v.set(x, y, 0, hash3(x, y, seed + 1) > 0.5 ? '#ffd98a' : '#9fc8ff', true);
    else v.set(x, y, 0, C[Math.floor(hash3(x, y, seed + 7) * 3)]); }
  for (let x = x0 - 1; x <= x1 + 1; x++) v.set(x, yTop + 1, 0, '#323a68');
  return v; }

// ---------------- billboards (pixel-art canvas textures, no real brands) ----------------
function paintAd(g, w, h, kind) {
  const px = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
  if (kind === 0) {   // magenta -> orange with a pixel cocktail glass + stars
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff3d8b'); gr.addColorStop(1, '#ff9a2e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) px((i * 37) % w, (i * 53) % h, 4, 4, '#fff3c4');
    px(w * 0.62, h * 0.2, w * 0.24, h * 0.08, '#ffffff'); px(w * 0.68, h * 0.28, w * 0.12, h * 0.08, '#ffffff'); px(w * 0.73, h * 0.36, w * 0.02, h * 0.34, '#ffffff'); px(w * 0.66, h * 0.7, w * 0.16, h * 0.06, '#ffffff');
    px(w * 0.08, h * 0.3, w * 0.4, h * 0.14, '#ffffff'); px(w * 0.08, h * 0.54, w * 0.3, h * 0.1, '#2a1240');
  } else if (kind === 1) {   // deep blue, big yellow circle, white wave
    px(0, 0, w, h, '#1f4fd8'); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(w * 0.3, h * 0.5, h * 0.32, 0, 7); g.fill();
    for (let x = 0; x < w; x += 4) px(x, h * 0.72 + Math.sin(x / w * 9) * h * 0.06, 4, h * 0.06, '#ffffff');
    px(w * 0.58, h * 0.25, w * 0.32, h * 0.1, '#ffffff'); px(w * 0.58, h * 0.42, w * 0.22, h * 0.08, '#9fd0ff');
  } else if (kind === 2) {   // red with white stripes
    px(0, 0, w, h, '#e2283c'); for (let i = 0; i < 5; i++) px(w * 0.1, h * (0.18 + i * 0.14), w * (0.8 - i * 0.12), h * 0.06, '#ffffff');
  } else if (kind === 3) {   // teal with gold pixel crown
    px(0, 0, w, h, '#11a59a'); const c = '#ffd23a'; px(w * 0.25, h * 0.55, w * 0.5, h * 0.16, c); for (let i = 0; i < 3; i++) px(w * (0.25 + i * 0.21), h * 0.3, w * 0.08, h * 0.26, c);
    px(w * 0.2, h * 0.8, w * 0.6, h * 0.06, '#e8fff9');
  } else if (kind === 4) {   // purple, pink rings
    px(0, 0, w, h, '#5b2ad6'); g.strokeStyle = '#ff7ad1'; g.lineWidth = Math.max(3, h * 0.05); for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(w * 0.5, h * 0.5, h * 0.12 * i, 0, 7); g.stroke(); }
  } else {   // green with white arrow
    px(0, 0, w, h, '#26b14f'); px(w * 0.2, h * 0.42, w * 0.4, h * 0.16, '#ffffff'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w * 0.6, h * 0.25); g.lineTo(w * 0.82, h * 0.5); g.lineTo(w * 0.6, h * 0.75); g.fill();
  }
  // LED screen texture: dark pixel grid
  g.fillStyle = 'rgba(0,0,20,0.22)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
}

export function createScene({ canvas, W, H, from = 0, to = 40, lite = false }) {
  const R = rig({ canvas, W, H, lite, VW: 64, exposure: 1.05, envI: 0.45, ao: 0.38 });
  const { scene } = R;
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 });
  const CAP = 720;   // 180 modules x 4 crystals (the build cap; unrelated to the answer)
  const N = Math.min(to, CAP);
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, o); g.position.set(...pos); parent.add(g); return g; };
  const disp = (...a) => { R.disposables.push(...a); return a[0]; };

  // ---- One Times Square: tower, roof, numerals, mast ----
  add(towerV(-44, 44, Math.round(ROOF * 2) - 1, Math.round(ROOF * 2) - 12), { scale: 0.5, jitter: 0.03, center: [0, 0, 0] }, [0, 0, -1]);
  const NV = numeralsV();
  add(NV.frame, { scale: 0.4, jitter: 0.02, sky: 0.55, center: [0, 0, 0], mat: 'metal' }, [0, NUM_Y, 0.2]);
  { const nx = NV.fx1 - NV.fx0 - 1, ny = NV.fy1 - NV.fy0 - 1, d = new Uint8Array(16), a = [0x1a, 0x1f, 0x3d], b = [0x0d, 0x10, 0x22];   // 2x2 checker = the old voxel mesh screen
    [a, b, b, a].forEach((c, i) => d.set([...c, 255], i * 4));
    const tx = disp(new THREE.DataTexture(d, 2, 2)); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(nx / 2, ny / 2); tx.needsUpdate = true;
    const m = new THREE.Mesh(disp(new THREE.PlaneGeometry(nx * 0.4, ny * 0.4)), disp(new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })));
    m.position.set((NV.fx0 + NV.fx1) / 2 * 0.4, NUM_Y + (NV.fy0 + NV.fy1) / 2 * 0.4, 0.2 - 0.8); scene.add(m); }
  const bulbG = R.geoOf(NV.bulbs, { scale: 0.4, jitter: 0.01, center: [0, 0, 0] });
  const bulbMat = disp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, emissive: '#ffc94a', emissiveIntensity: 0.0 }));
  const bulbs = new THREE.Mesh(bulbG.solid, bulbMat); bulbs.position.set(0, NUM_Y, 0.2); bulbs.castShadow = true; bulbs.receiveShadow = true; scene.add(bulbs);
  const numGlow = R.glow('#ffc65a', 1, 0); numGlow.scale.set(46, 20, 1); numGlow.position.set(0, NUM_Y - 5.6, 3);
  const mastH = Math.round((31 - NUM_Y) * 2);
  add(mastV(mastH), { scale: 0.5, jitter: 0.02, center: [0, 0, 0], mat: 'metal' }, [0, NUM_Y, -0.2]);

  const bb = (kind, w, h, pos, parent = scene) => { const c = R.canvasTex(Math.round(w * 8), Math.round(h * 8)); paintAd(c.g, c.c.width, c.c.height, kind); c.t.needsUpdate = true;
    const m = disp(new THREE.MeshBasicMaterial({ map: c.t, toneMapped: false, color: '#d8d8d8', transparent: true })), g = disp(new THREE.PlaneGeometry(w, h)); const me = new THREE.Mesh(g, m); me.position.set(...pos); parent.add(me); return me; };

  // ---- the canyon: buildings left and right with big glowing screens ----
  const side = new THREE.Group(); scene.add(side);
  add(blockV(-48, -24, -6, -44, 11), { jitter: 0.03, center: [0, 0, 0] }, [0, 0, -40], side);
  add(blockV(24, 48, 2, -44, 21), { jitter: 0.03, center: [0, 0, 0] }, [0, 0, -40], side);
  const ads = [bb(2, 16, 12, [-36, -14, -39.2], side), bb(4, 16, 10, [-36, -30, -39.2], side), bb(5, 18, 13, [36, -8, -39.2], side), bb(1, 18, 11, [36, -26, -39.2], side)];   // (the second row of buildings at z -70 sat wholly outside the frame)
  const adGlow = ads.map((m, i) => { const g = R.glow(['#ff4060', '#a060ff', '#40ff90', '#4090ff'][i], 1, 0.16); g.scale.set(m.geometry.parameters.width * 1.9, m.geometry.parameters.height * 1.9, 1); g.position.copy(m.position); g.position.z += 0.4; return g; });

  // ---- searchlights sweeping the sky (additive gradient fans) ----
  const beamT = R.canvasTex(64, 256); { const g = beamT.g; const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(30, 256); g.lineTo(34, 256); g.lineTo(64, 0); g.lineTo(0, 0); g.closePath(); g.fill(); beamT.t.needsUpdate = true; }
  const beamGeo = disp(new THREE.PlaneGeometry(14, 80).translate(0, 40, 0));
  const beams = [[-30, -6, '#b9d4ff', 0.0], [30, -2, '#ffd7f0', 1.7], [-58, 10, '#c8f0ff', 3.1]].map(([x, y, c, ph]) => { const m = disp(new THREE.MeshBasicMaterial({ map: beamT.t, color: c, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));   // front side only: the beams only spin about z, always facing the camera
    const b = new THREE.Mesh(beamGeo, m); b.position.set(x, y, -60); scene.add(b); return { b, ph, x }; });

  // ---- the ball ----
  const ball = new THREE.Group(); scene.add(ball);
  const spin = new THREE.Group(); ball.add(spin);
  // core + caps carry a white vertex-colour attribute so they share the voxel meshes' shader program (fewer compiles on the first frame)
  const white = (g) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const coreGeo = disp(white(new THREE.IcosahedronGeometry(BR * 0.97, 3))); coreGeo.computeVertexNormals();   // flat facet normals without a flatShading variant
  const coreMat = disp(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#2a3264', roughness: 0.5, metalness: 0.6, emissive: '#141a3c', emissiveIntensity: 0.6 }));
  const core = new THREE.Mesh(coreGeo, coreMat); core.castShadow = true; core.receiveShadow = true; spin.add(core);
  // polar caps where the mast passes through
  const capGeo = disp(white(new THREE.CylinderGeometry(1.6, 2.4, 1.6, 20))), capM = disp(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#ffc21a', roughness: 0.25, metalness: 0.85 }));
  const capT = new THREE.Mesh(capGeo, capM); capT.position.y = BR - 0.2; ball.add(capT); const capB = new THREE.Mesh(capGeo, capM); capB.position.y = -BR + 0.2; capB.rotation.x = Math.PI; ball.add(capB);
  const halo = R.glow('#ffd88a', 1, 0); halo.scale.set(BR * 4.4, BR * 4.4, 1);
  const ballL = new THREE.PointLight('#ffe3a8', 0, 70, 1.4); scene.add(ballL);

  // Waterford crystals: the real ball is a geodesic sphere of triangular crystals, four to each triangular LED module.
  // Modules = the 180 faces of a twice-subdivided icosahedron, each split into 4 triangles -> TOTAL faceted triangles.
  // Small guesses fill a patch facing the viewer, growing out from its centre; big ones fill the ball top to bottom.
  // One static mesh; click-on pop and the LED colour wave run in the vertex shader (no per-frame CPU work per crystal).
  const camDir = new THREE.Vector3(0.12, -0.07, 1).normalize();
  const spinAt = (t) => -0.32 + 0.5 * (t / D);
  const capAxis = camDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -spinAt(cnt.c1 + 0.3)).normalize();   // spin-local direction that faces the viewer just after the count lands
  const R0 = BR * 0.985, all = [];
  // (tiny guesses use a coarser grid so one or a few crystals still read on a phone: 80 or 180 bigger triangles)
  { const split = N > 60, ip = new THREE.IcosahedronGeometry(1, N > 12 ? 2 : 1).attributes.position, v = (i) => new THREE.Vector3().fromBufferAttribute(ip, i);
    const mid = (p, q) => p.clone().add(q).normalize();
    for (let f = 0; f < ip.count; f += 3) { const a = v(f), b = v(f + 1), c = v(f + 2), ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      for (const tri of split ? [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] : [[a, b, c]]) { const n = tri[0].clone().add(tri[1]).add(tri[2]).normalize();
        all.push({ tri, n, k: 0, hue: hash3(all.length, 5, 9), tOn: 99 }); } } }
  const front = N < 360;
  all.forEach((s, i) => { s.k = front ? -s.n.dot(capAxis) : -s.n.y + 0.05 * hash3(i, 7, 1); });
  all.sort((p, q) => p.k - q.k);
  const slots = all.slice(0, N);
  const spinOff = front && N ? Math.atan2(capAxis.x, capAxis.z) - Math.atan2(slots[0].n.x, slots[0].n.z) : 0;   // turn the first crystal square to the viewer at the landing
  // time each crystal clicks on: when the count passes its step (one crystal per unit up to CAP)
  for (let i = 0; i < N; i++) slots[i].tOn = to > 0 ? cnt.tAt(from + (to - from) * (i + 1) / N) - 0.03 : 99;
  const cryU = { uT: { value: 0 }, uLand: { value: 0 }, uPal: { value: PAL.map((h) => new THREE.Color(h)) } };
  if (N > 0) {
    const VPC = 21, pos = new Float32Array(N * VPC * 3), cen = new Float32Array(N * VPC * 3), on = new Float32Array(N * VPC), wav = new Float32Array(N * VPC);
    const C = new THREE.Vector3(), B = [0, 1, 2].map(() => new THREE.Vector3()), T = [0, 1, 2].map(() => new THREE.Vector3()), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    let o = 0; const put = (p, s) => { pos.set([p.x, p.y, p.z], o * 3); cen.set([C.x, C.y, C.z], o * 3); on[o] = s.tOn; wav[o] = s.n.y * 0.6 + s.n.x * 0.25 + s.hue * 0.35; o++; };
    for (const s of slots) { let [a, b, c] = s.tri;
      if (e1.subVectors(b, a).cross(e2.subVectors(c, a)).dot(s.n) < 0) [b, c] = [c, b];   // outward winding
      C.copy(a).add(b).add(c).multiplyScalar(R0 / 3); const lift = R0 - C.length(), h = 0.3 * Math.sqrt(a.distanceTo(b) * R0 / 1.75);   // big triangles: lift the flat panel clear of the core
      [a, b, c].forEach((p, j) => { B[j].copy(p).multiplyScalar(R0).sub(C).multiplyScalar(0.86).add(C).addScaledVector(s.n, lift); T[j].copy(p).multiplyScalar(R0).sub(C).multiplyScalar(0.56).add(C).addScaledVector(s.n, lift + h); });
      C.addScaledVector(s.n, lift);
      put(T[0], s); put(T[1], s); put(T[2], s);                          // table facet
      for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; put(B[j], s); put(B[k], s); put(T[k], s); put(B[j], s); put(T[k], s); put(T[j], s); } }   // bevels
    const g = disp(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCen', new THREE.BufferAttribute(cen, 3));
    g.setAttribute('aOn', new THREE.BufferAttribute(on, 1)); g.setAttribute('aWave', new THREE.BufferAttribute(wav, 1)); g.computeVertexNormals();
    const cryMat = disp(new THREE.MeshStandardMaterial({ color: '#5a6080', roughness: 0.18, metalness: 0.5, envMapIntensity: 0.9, emissive: '#ffffff' }));
    cryMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cryU);
      sh.vertexShader = 'uniform float uT; uniform float uLand; uniform vec3 uPal[6]; attribute vec3 aCen; attribute float aOn; attribute float aWave; varying vec3 vCry;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float ca = uT - aOn, pop = clamp(ca / 0.12, 0.0, 1.0);
  float sc = ca < 0.0 ? 0.0 : (pop < 1.0 ? 0.2 + 1.15 * (1.0 - pow(1.0 - pop, 3.0)) : 1.0 + 0.15 * exp(-10.0 * (ca - 0.12)));
  transformed = aCen + normalize(aCen) * 0.7 * (1.0 - pop) + (transformed - aCen) * sc;
  float w = fract(aWave + uT * 0.55) * 6.0; int wi = int(floor(w)) % 6;
  vec3 pc = mix(mix(uPal[wi], uPal[(wi + 1) % 6], fract(w)), vec3(1.0), 0.04);
  vCry = ca < 0.0 ? vec3(0.0) : pc * (exp(-7.0 * ca) * 2.4 + 0.75 + 0.7 * uLand) * 0.55;`);
      sh.fragmentShader = 'varying vec3 vCry;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = vCry;'); };
    cryMat.customProgramCacheKey = () => 'nye-crystal';
    const crys = new THREE.Mesh(g, cryMat); crys.frustumCulled = false; spin.add(crys); }
  const tmpC = new THREE.Color(), M4 = new THREE.Matrix4(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), N3 = new THREE.Vector3();
  const facingOf = (s) => N3.copy(s.n).transformDirection(spin.matrixWorld).dot(camDir);

  // glints (4-point stars) on lit, viewer-facing crystals; click-on flashes
  const NG = lite ? 26 : 44, glints = R.particles(NG, '#ffffff', 3.6, 1, R.starTex), gP = glints.geometry.attributes.position, gC = glints.geometry.attributes.color;
  const NF = lite ? 14 : 22, flashes = R.particles(NF, '#fff2c8', 3.0, 1, R.starTex), fP = flashes.geometry.attributes.position;
  // confetti on the landing
  const NC = lite ? 110 : 190;
  const confM = disp(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }));
  const confG = disp(new THREE.PlaneGeometry(1.5, 0.9));
  const conf = new THREE.InstancedMesh(confG, confM, NC); conf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); conf.frustumCulled = false; scene.add(conf);
  { const CC = ['#ffc21a', '#ff5fa2', '#5fd7ff', '#ffffff', '#9a7bff', '#5ce08a', '#ff7a3a']; for (let k = 0; k < NC; k++) conf.setColorAt(k, tmpC.set(CC[k % CC.length])); conf.instanceColor.needsUpdate = true; }
  const confQ = new THREE.Quaternion(), confE = new THREE.Euler();

  // lights
  scene.add(new THREE.HemisphereLight('#9fb4ff', '#2a1d3a', 0.75));
  const key = R.keyLight('#fff0dc', 1.7, [-50, 70, 110], 80);
  const magL = new THREE.PointLight('#ff4fa0', 120, 90, 1.3); magL.position.set(-34, -18, 20); scene.add(magL);
  const cyL = new THREE.PointLight('#4fc8ff', 120, 90, 1.3); cyL.position.set(34, -14, 20); scene.add(cyL);
  const numL = new THREE.PointLight('#ffcf6a', 0, 60, 1.5); numL.position.set(0, NUM_Y - 6, 12); scene.add(numL);

  const tLand = cnt.c1;
  function update(t) {
    const cf = cnt.cntAt(t), count = t >= cnt.c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const ts = t - tLand, land = ts > 0 ? Math.exp(-3 * ts) : 0;
    // ball drops with the count (for a 0 guess it drops with the clock: an empty frame)
    const k = to > 0 ? cnt.frac(t) : easeOutCubic(seg(t, cnt.c0, cnt.c1));
    const by = lerp(Y_TOP, Y_END, k) + (ts > 0 ? -0.5 * Math.exp(-9 * ts) * Math.sin(ts * 22) : 0);
    ball.position.set(0, by, 0); spin.rotation.y = spinAt(t) + spinOff;
    halo.position.set(0, by, -4);
    // camera: follows the ball down a little, small push-in on the landing
    const cy = lerp(5.5, 0.5, smooth(k)), zoom = 1 + 0.035 * smooth(seg(t, tLand - 0.1, tLand + 0.6));
    R.look(0.5, cy, 0, zoom, camDir);
    key.target.position.set(0, -4, 0); key.target.updateMatrixWorld();
    // crystals (animated in their shader)
    cryU.uT.value = t; cryU.uLand.value = land;
    let lit = 0; while (lit < N && slots[lit].tOn <= t) lit++;
    const litF = N ? lit / N : 0;
    halo.material.opacity = (to > 0 ? 0.1 + 0.3 * litF * Math.min(1, N / 30) : 0.04) + 0.5 * land;
    ballL.position.set(0, by - 6, 22); ballL.intensity = (to > 0 ? 25 + 55 * litF : 15) + 160 * land;
    coreMat.emissiveIntensity = 0.5 + 0.8 * land;
    // glints: twinkling stars on lit, viewer-facing crystals
    spin.updateMatrixWorld(true);
    for (let g = 0; g < NG; g++) { const per = 0.42 + 0.3 * hash3(g, 2, 3), ph = hash3(g, 4, 5) * per, cyc = Math.floor((t + ph) / per), u = ((t + ph) % per) / per;
      const idx = !N ? -1 : N <= NG ? (g < N ? g : -1) : Math.floor(hash3(g, cyc, 7) * N); const s = idx >= 0 ? slots[idx] : null;
      if (!s || t < s.tOn + 0.1) { gP.setXYZ(g, 0, -999, 0); continue; }
      P3.copy(s.n).multiplyScalar(BR + 0.4).applyMatrix4(spin.matrixWorld); if (facingOf(s) < 0.35) { gP.setXYZ(g, 0, -999, 0); continue; }
      gP.setXYZ(g, P3.x, P3.y, P3.z + 4); const b = Math.sin(u * Math.PI) ** 2 * (0.6 + 0.6 * land); gC.setXYZ(g, b, b, b * 0.92); }
    gP.needsUpdate = true; gC.needsUpdate = true;
    // click-on flashes: the most recent crystals that clicked on (front-facing only)
    { let f = 0, i0 = 0, i1 = 0; while (i0 < N && slots[i0].tOn <= t - 0.18) i0++; i1 = i0; while (i1 < N && slots[i1].tOn <= t) i1++;   // crystals that clicked on in the last 0.18 s (slots are in click order)
      const step = Math.max(1, Math.ceil((i1 - i0) / NF));
      for (let j = i1 - 1; j >= i0 && f < NF; j -= step) { const s = slots[j]; if (facingOf(s) < 0.2) continue;
        P3.copy(s.n).multiplyScalar(BR + 0.6).applyMatrix4(spin.matrixWorld); fP.setXYZ(f++, P3.x, P3.y, P3.z + 4); }
      for (; f < NF; f++) fP.setXYZ(f, 0, -999, 0); fP.needsUpdate = true; }
    // numerals light up on the landing
    const on = smooth(seg(t, tLand - 0.04, tLand + 0.18));
    bulbMat.emissiveIntensity = 2.6 * on * (1 + 0.6 * land); numGlow.material.opacity = 0.42 * on + 0.3 * land; numL.intensity = 500 * on + 600 * land;
    // ticker scrolls, billboards flicker gently, searchlights sweep
    adGlow.forEach((g, i) => { g.material.opacity = 0.14 + 0.05 * Math.sin(t * 5 + i * 1.7) + 0.12 * land; });
    beams.forEach(({ b, ph }) => { b.rotation.z = 0.5 * Math.sin(t * 0.9 + ph); b.material.opacity = 0.09 + 0.05 * land; });
    // confetti: blasts up from the roof edges on the landing, then flutters down
    for (let c = 0; c < NC; c++) { const a = ts - 0.06 * hash3(c, 1, 2);
      if (ts < 0 || a < 0) { M4.makeScale(0, 0, 0); conf.setMatrixAt(c, M4); continue; }
      let x, y;
      if (c % 3 === 2) {   // rain: from above the frame, all across, fluttering down
        x = (hash3(c, 2, 3) - 0.5) * 70 + 1.5 * Math.sin(a * 5 + c); y = 22 + 26 * hash3(c, 4, 5) - (9 + 8 * hash3(c, 5, 6)) * a + 0.8 * Math.cos(a * 6 + c);
      } else {             // cannons on the roof corners, blasting up and across
        const sideK = c % 3 ? 1 : -1, sx = sideK * (25 + 5 * hash3(c, 2, 3)), sy = ROOF + 1;
        const vx = -sideK * (4 + 26 * hash3(c, 3, 4)) + (hash3(c, 9, 9) - 0.5) * 14, vy = 40 + 40 * hash3(c, 4, 5), dr = 2.4;
        const ex = (1 - Math.exp(-dr * a)) / dr; x = sx + vx * ex + 1.2 * Math.sin(a * 7 + c); y = sy + vy * ex - 12 * a * a + 0.8 * Math.cos(a * 6 + c); }
      confE.set(a * (6 + 6 * hash3(c, 6, 7)) + c, a * 9 + c * 0.3, a * 4); confQ.setFromEuler(confE); P3.set(x, y, 8 + 10 * hash3(c, 7, 8)); S3.setScalar(1); M4.compose(P3, confQ, S3); conf.setMatrixAt(c, M4); }
    conf.instanceMatrix.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
