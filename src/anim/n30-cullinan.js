// Nov 30 (Kytheros Day 21) Q6: "How many carats was the largest gem diamond ever found?"
// "Weighing the Cullinan". Night in the Premier Mine office, 1905: a brass jeweller's balance on a green-leather desk, the
// fist-sized Cullinan rough (blue-white octahedral crystal with its flat cleaved face) on the left pan. One golden carat
// weight drops onto the right pan per count (carats began as carob seeds), so the pile IS the number; the beam swings from
// diamond-heavy toward level as the pile grows. Set: oil lamp (warm key, flicker), window with the mine headframe under the
// stars (cool rim), ledger + quill, miner's pick. On the guess the beam settles level, the diamond flashes and glints pop.
// Count UP from 0. Weights: one per count up to CAP (a build cap unrelated to the answer); past it the counter runs on to
// the real guess while the pile fills by fraction. The real answer is never used.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'CARATS';
export const UNIT1 = 'CARAT';

// ---------------- private rig (same as n30-burj) ----------------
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
const CAP = 150;                     // max weights built (build cap only)
const PIV = [0, 21, 0], ARM = 12.5, HANG = 8.5, TILT0 = 0.3;   // beam pivot, half length, pan drop, start tilt (rad, left pan down)
const BRASS = ['#d9a441', '#c38f32', '#e8bd5c'], BRASS_D = '#8e6420';

// the Cullinan rough: octahedral crystal, slightly squashed, with one big flat cleaved face (+x side) — its signature
function inStone(x, y, z) { return Math.abs(x) * 0.95 + Math.abs(y) * 0.85 + Math.abs(z) * 1.05 <= 7.2 && x <= 4; }
function stoneV() {
  const v = new Vox(), R = 9, FACE = ['#ffffff', '#e4f1fb', '#a9c9e4', '#f4faff', '#c9dff0', '#eef6fd', '#8fb2d2', '#dbeaf7'];
  const FIRE = ['#ff9ad5', '#9fe8ff', '#ffe58a', '#a8ffcf'];
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    if (!inStone(x, y, z)) continue;
    if (inStone(x + 1, y, z) && inStone(x - 1, y, z) && inStone(x, y + 1, z) && inStone(x, y - 1, z) && inStone(x, y, z + 1) && inStone(x, y, z - 1)) continue;
    if (x === 4) { v.set(x, y, z, hash3(y, z, 1) > 0.5 ? '#cfe6f8' : '#b7d6ef'); continue; }   // cleaved face: flatter, frostier
    if (y < 2 && hash3(x, y, z) > 0.95) { v.set(x, y, z, FIRE[Math.floor(hash3(z, x, y) * 4)], true); continue; }
    v.set(x, y, z, FACE[((Math.sign(x) + 1) + 3 * (Math.sign(y) + 1) + 9 * (Math.sign(z) + 1)) % FACE.length]);
  }
  return v;
}
// balance: base, pillar with finial; beam (separate, rotates); pans (separate, stay level)
function standV() { const v = new Vox();
  for (let x = -9; x <= 9; x++) for (let z = -6; z <= 6; z++) for (let y = 0; y <= 2; y++) if (Math.abs(x) <= 9 - y && Math.abs(z) <= 6 - y) v.set(x, y, z, y === 2 ? BRASS[2] : BRASS[(x + z) & 1]);
  for (let y = 3; y <= 41; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(z) < 2 || y % 9 === 0) v.set(x, y, z, y % 9 === 0 ? BRASS[2] : BRASS[Math.abs(x) & 1]);
  for (let x = -2; x <= 2; x++) for (let y = 42; y <= 45; y++) for (let z = -2; z <= 2; z++) if (x * x + (y - 43.5) ** 2 + z * z <= 5) v.set(x, y, z, BRASS[2]);
  return v; }
function beamV() { const v = new Vox(), L = Math.round(ARM / 0.5);
  for (let x = -L; x <= L; x++) { const t = 1 - Math.abs(x) / L; for (let y = -1; y <= (t > 0.7 ? 1 : 0); y++) v.set(x, y, 0, Math.abs(x) < 2 ? BRASS[2] : BRASS[(x & 1)]); }
  for (let y = -3; y <= 3; y++) v.set(0, y + 4, 0, BRASS_D);   // pointer needle up
  for (const s of [-1, 1]) for (let y = -2; y <= 0; y++) v.set(s * L, y, 0, BRASS_D);
  return v; }
function panV() { const v = new Vox(), R = 11, CH = Math.round(HANG / 0.5);
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const r = Math.hypot(x, z); if (r > R + 0.3) continue;
    v.set(x, 0, z, r > R - 1.2 ? BRASS[2] : BRASS[(x + z) & 1]); if (r > R - 1.2) v.set(x, 1, z, BRASS[0]); }
  for (const [a, b] of [[-8, -4], [8, -4], [0, 8]]) for (let k = 1; k <= CH; k++) { const f = k / CH, cx = Math.round(a * (1 - f)), cz = Math.round(b * (1 - f)); for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) v.set(cx + dx, k, cz + dz, BRASS[2]); }
  return v; }
function deskV() { const v = new Vox();
  for (let x = -76; x <= 76; x++) for (let z = -30; z <= 22; z++) {
    const inlay = Math.abs(x) < 62 && z > -24 && z < 16, edge = Math.abs(x) === 62 && z > -24 && z < 16 || (z === -24 || z === 16) && Math.abs(x) <= 62;
    v.set(x, -1, z, edge ? '#c8962f' : inlay ? (hash3(x >> 1, 0, z >> 1) > 0.5 ? '#1f5a3a' : '#1c5236') : (hash3(x >> 2, 1, z) > 0.5 ? '#5a3418' : '#4f2d14'));
    if (z === 22) for (let y = -2; y >= -10; y--) v.set(x, y, z, y === -2 ? '#6e4220' : '#43260f');
  }
  return v; }
function wallV() { const v = new Vox();   // dark plank wall + window with the headframe under the stars
  for (let x = -80; x <= 80; x++) for (let y = -2; y <= 90; y++) {
    const wx = x >= -48 && x <= -4, wy = y >= 30 && y <= 78, frame = wx && wy && (x === -48 || x === -4 || y === 30 || y === 78 || x === -26 || y === 54);
    if (wx && wy && !frame) {
      const hx = x + 26, hy = y - 30, leg = Math.abs(Math.abs(hx) - (14 - hy * 0.28)) < 1 && hy < 40, wheel = Math.abs(Math.hypot(hx, hy - 40) - 4) < 0.8, brace = hy % 8 === 0 && Math.abs(hx) < 14 - hy * 0.28;
      const star = hash3(x, y, 5) > 0.975;
      v.set(x, y, 0, leg || wheel || brace ? '#0b0e1e' : star ? '#ffffff' : hy < 4 ? '#1a2242' : '#24306a', star && !(leg || wheel || brace));
    } else v.set(x, y, 0, frame ? '#3a2412' : (x & 7) === 0 ? '#1e130b' : hash3(x >> 3, y >> 2, 3) > 0.5 ? '#2c1b0e' : '#28180c');
  }
  return v; }
function lampV() { const v = new Vox();   // oil lamp: brass font, glass chimney, flame (glow)
  for (let y = 0; y <= 7; y++) { const r = y < 2 ? 5 : y < 6 ? 4 : 2; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) v.set(x, y, z, y < 2 ? BRASS_D : BRASS[(x + y + z) & 1]); }
  for (let y = 8; y <= 18; y++) { const r = y < 13 ? 3 : 2; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = x * x + z * z; if (d <= r * r + 1 && d >= (r - 1) * (r - 1)) v.set(x, y, z, '#f2e6c8', y < 16); } }
  for (let y = 9; y <= 12; y++) v.set(0, y, 0, y > 11 ? '#fff4c0' : '#ffb347', true);
  return v; }
function ledgerV() { const v = new Vox();
  for (let x = -12; x <= 12; x++) for (let z = -8; z <= 8; z++) for (let y = 0; y <= 2; y++) { const page = y === 2 && Math.abs(x) > 0; v.set(x, y, z, page ? ((z & 1) && Math.abs(x) > 2 && Math.abs(x) < 11 && hash3(x, z, 2) > 0.3 ? '#6b6150' : '#efe4c6') : '#5b1a1a'); }
  for (let k = 0; k <= 14; k++) v.set(6 + Math.round(k * 0.6), 3 + Math.round(k * 0.5), -2 - Math.round(k * 0.3), k > 10 ? '#f4f1ea' : '#2a2a2a');   // quill
  return v; }
function pickV() { const v = new Vox();
  for (let k = -16; k <= 10; k++) v.set(k, 0, Math.round(k * 0.15), '#7a4a22');
  for (let k = -7; k <= 7; k++) { const y = Math.round(Math.abs(k) * -0.25); v.set(-17, y, Math.round(k), '#8d96a8'); v.set(-18, y, Math.round(k), '#6c7487'); }
  return v; }

// weight positions in a heap on the right pan (golden-angle spiral, layers shrink upward)
const HEAP = (() => { const out = []; let i = 0;
  const LAYERS = [34, 30, 26, 22, 18, 12, 8];   // low dome: top at y <= 5, well under the beam
  for (let l = 0; out.length < CAP; l++) { const n = LAYERS[l], rr = 4.9 * (1 - l * 0.12);
    for (let k = 0; k < n && out.length < CAP; k++, i++) { const a = k * 2.39996, r = rr * Math.sqrt((k + 0.5) / n); out.push([Math.cos(a) * r, 0.75 + l * 0.7, Math.sin(a) * r, hash3(i, 7, 3)]); } }
  return out; })();

// small guesses (<= 12): a ring of large weights, then a second tier
const SMALL = Array.from({ length: 12 }, (_, i) => { const tier = i < 8 ? 0 : 1, k = tier ? i - 8 : i, n = tier ? 4 : 8, r = tier ? 1.4 : 3.2, a = k * 6.283 / n + (tier ? 0.4 : 0);
  return [i === 0 ? 0 : Math.cos(a) * r, 0.9 + tier * 1.0, i === 0 ? 0 : Math.sin(a) * r, hash3(i, 5, 5)]; });

export function createScene({ canvas, W, H: HH, from = 0, to = 40, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const aspect = W / HH, VIEWH = 50;
  const R = rig({ canvas, W, H: HH, lite, VW: Math.max(44, VIEWH * aspect), exposure: 1.05, envI: 0.45, ao: 0, shadow: 2048 });
  const { scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 });
  const disp = (...a) => { R.disposables.push(...a); return a[0]; };
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, { scale: 0.5, jitter: 0.03, center: [0, 0, 0], ...o }); g.position.set(...pos); parent.add(g); return g; };
  const camDir = new THREE.Vector3(0.12, 0.3, 1).normalize();

  // ---- set ----
  add(deskV(), {}, [0, 0, 0]);
  add(wallV(), { shadow: false }, [0, 0, -16]);
  add(lampV(), {}, [15, 0, 8]);
  add(ledgerV(), {}, [-16, 0, 6]);
  add(pickV(), {}, [3, 0.25, 10]).rotation.y = -0.2;
  add(standV(), {}, [0, 0, -2]);
  const beam = new THREE.Group(); beam.position.set(PIV[0], PIV[1], PIV[2] - 2); scene.add(beam); add(beamV(), {}, [0, 0, 0], beam);
  const panL = new THREE.Group(), panR = new THREE.Group(); scene.add(panL, panR);
  add(panV(), {}, [0, 0, 0], panL); add(panV(), {}, [0, 0, 0], panR);
  const geo = R.geoOf(stoneV(), { scale: 0.62, jitter: 0, aoStrength: 0.3, center: [0, 0, 0] });
  const dMat = disp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.5, emissive: '#1d3d5c', emissiveIntensity: 0.2 }));
  const stone = new THREE.Group(); const sm = new THREE.Mesh(geo.solid, dMat); sm.castShadow = true; stone.add(sm); if (geo.glow) stone.add(new THREE.Mesh(geo.glow, R.glowMat));
  stone.rotation.set(0.15, -0.5, 0.1);
  const stoneBottom = new THREE.Box3().setFromObject(stone, true).min.y;
  stone.position.y = 0.25 - stoneBottom;
  panL.add(stone);
  // carat weights: instanced little gold slugs (stamped top lighter)
  const wGeo = disp(new THREE.BoxGeometry(1.15, 0.6, 1.15)), wMat = disp(new THREE.MeshStandardMaterial({ color: '#e0ad48', roughness: 0.3, metalness: 0.75 }));
  const wts = new THREE.InstancedMesh(wGeo, wMat, CAP); wts.castShadow = true; wts.count = 0; wts.frustumCulled = false; panR.add(wts);
  const big = to <= 12, WS = big ? 2.1 : 1;   // small guesses: bigger, clearly separate weights in a neat row/ring
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), EY = new THREE.Euler();

  // ---- light ----
  scene.add(new THREE.HemisphereLight('#8ea6e0', '#2a1a10', 0.55));
  const key = R.keyLight('#ffd9a0', 1.6, [60, 70, 60], 40); key.target.position.set(0, 10, 0); key.target.updateMatrixWorld();
  const lampL = new THREE.PointLight('#ffb15c', 260, 70, 1.5); lampL.position.set(15, 6, 10); scene.add(lampL);
  const rim = new THREE.DirectionalLight('#7fa8ff', 0.9); rim.position.set(-50, 40, -60); scene.add(rim);
  const flame = R.glow('#ffb860', 1, 0.75, scene); flame.scale.set(9, 9, 1); flame.position.set(15, 5.5, 11);
  const NG = 7, glints = R.particles(NG, '#ffffff', 2.6, 1, R.starTex, scene); const gP = glints.geometry.attributes.position, gC = glints.geometry.attributes.color;
  const motes = R.particles(18, '#ffd9a0', 0.35, 0.7, R.gTex, scene); const mP = motes.geometry.attributes.position, mC = motes.geometry.attributes.color;
  const flashL = new THREE.PointLight('#e8f6ff', 0, 40, 1.3); scene.add(flashL);
  const sw = new THREE.Vector3();

  function update(t) {
    const cf = cnt.cntAt(t), count = t >= cnt.c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const k = to > 0 ? cnt.frac(t) : easeOutCubic(seg(t, cnt.c0, cnt.c1));
    const ts = t - cnt.c1, land = ts > 0 ? Math.exp(-2.6 * ts) : 0;
    // weights: one per count up to CAP; bigger guesses fill by fraction. Newest one drops in.
    const shownF = to <= CAP ? Math.min(cf, to) : k * CAP, n = Math.min(CAP, Math.floor(shownF + 1e-6) + (shownF % 1 > 0.02 ? 1 : 0)), fall = shownF % 1;
    wts.count = n;
    for (let i = 0; i < n; i++) { const [x, y, z, h] = big ? SMALL[i] : HEAP[i], drop = i === n - 1 && fall > 0.02 && t < cnt.c1 ? (1 - fall) * 4 : 0;
      M4.compose(V3.set(x, y * (big ? 1.6 : 1) + drop, z), Q.setFromEuler(EY.set(0, h * 3, big ? 0 : (h - 0.5) * 0.3)), S1.setScalar(WS)); wts.setMatrixAt(i, M4); }
    wts.instanceMatrix.needsUpdate = true;
    // beam: diamond-heavy -> level, small damped wobble on each drop and a settle at the landing
    const hit = t < cnt.c1 && n > 0 ? Math.exp(-7 * fall) * Math.cos(fall * 18) : 0;   // each landing weight kicks the beam, damped
    const wob = t < cnt.c1 ? -0.035 * hit : 0.04 * Math.exp(-4 * ts) * Math.sin(ts * 12);
    const ang = TILT0 * (1 - smooth(k)) + wob; beam.rotation.z = ang;
    const ex = Math.cos(ang) * ARM, ey = Math.sin(ang) * ARM;
    panL.position.set(PIV[0] - ex, PIV[1] - ey - HANG - 0.5, -2); panR.position.set(PIV[0] + ex, PIV[1] + ey - HANG - 0.5, -2);
    // lamp flicker
    const fl = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1); lampL.intensity = 260 * fl; flame.material.opacity = 0.7 * fl;
    // motes drifting in the lamp light
    for (let i = 0; i < 18; i++) { const u = (t * 0.08 + hash3(i, 1, 1)) % 1; mP.setXYZ(i, 10 + hash3(i, 2, 2) * 20 + Math.sin(t + i) * 0.8, 4 + u * 26, -2 + hash3(i, 3, 3) * 10); const b = Math.sin(u * Math.PI) * 0.8; mC.setXYZ(i, b, b, b); }
    mP.needsUpdate = mC.needsUpdate = true;
    // landing: flash + glints on the stone
    stone.getWorldPosition(sw); flashL.position.set(sw.x, sw.y + 3, sw.z + 8); flashL.intensity = 95 * land * smooth(seg(ts, 0, 0.08));
    glints.visible = ts > 0 && ts < 1.3;
    for (let i = 0; i < NG; i++) { const a = hash3(i, 2, 9) * 6.28, r = 1 + 3 * hash3(i, 4, 1), u = seg(ts, hash3(i, 7, 7) * 0.4, hash3(i, 7, 7) * 0.4 + 0.4), b = Math.sin(Math.PI * u) * 1.4;
      gP.setXYZ(i, sw.x + Math.cos(a) * r, sw.y + Math.sin(a) * r, sw.z + 5); gC.setXYZ(i, b, b, b); }
    gP.needsUpdate = gC.needsUpdate = true;
    const zoom = 1 + 0.035 * smooth(seg(t, cnt.c1 - 0.2, cnt.c1 + 0.7));
    R.look(1, 15, 0, zoom, camDir);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0); R.renderer.compile(scene, R.cam); R.render();   // build shaders/shadow map before the clock starts
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
