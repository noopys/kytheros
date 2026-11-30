// Nov 30 (Kytheros Day 21) Q3: "How many branches does a Hanukkah menorah have?"
// A Hanukkah menorah in the window on a starry night: a chunky gold voxel menorah (pedestal, knobbed stem, curved nested arms,
// blue-and-white spiral candles) stands on a blue runner in front of an arched window with a glowing hanging Star of David,
// with a spinning dreidel, gelt and a sugar doughnut on the table. The branches ARE the number: the raised shamash (centre)
// lights first, then each count a new gold arm unfolds out of the stem (left, right, left, ...), its cup and candle pop up and
// a spark jumps from the shamash to light the new candle. At most CAP branches are built (the menorah is laid out for the final
// number, so a guess of 3 and a guess of 20 look right); past CAP the arms keep appearing in proportion while the counter runs
// on to the real guess. On the guess every flame flares, a halo washes the window and gold glitter rises. Count UP from 0.
// Never uses the answer: the layout depends only on the player's guess.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'BRANCHES';
export const UNIT1 = 'BRANCH';

const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const pulse = (dt, rate = 8) => (dt >= 0 && dt < 9 ? Math.exp(-rate * dt) : 0);
const bounceOut = (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; };

function counter({ from = 0, to, c0 = 0.3, c1 = 2.6 }) {
  if (to <= 3) c1 = Math.min(c1, 1.7);
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  return { c0, c1, cntAt, tAt, frac: (t) => (to > from ? clamp01((cntAt(t) - from) / (to - from)) : 1) };
}

// renderer + composer + helpers (same rig as the Day 18/19 scenes, private copy so this chunk needs only three + ./voxel.js)
function rig({ canvas, W, H, lite, VW = 96, exposure = 1.1, envI = 0.35, ao = 0.45, shadow = 2048 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disposables = [];
  // lite: no PMREM room environment (its cube render + blur shaders cost ~140 ms on a throttled phone); the scene adds a
  // little extra hemisphere light instead and the steel is less metallic so it doesn't go black without reflections
  if (!lite) { const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex; scene.environmentIntensity = envI; pmrem.dispose(); disposables.push(envTex); }
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: lite ? 0.5 : 0.34, metalness: lite ? 0.12 : 0.65 });
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, metalMat, glossMat, glowMat);
  const geoOf = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const objOf = (g, castShadow = true, mat = solidMat) => { const grp = new THREE.Group();
    if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = castShadow; m.receiveShadow = true; grp.add(m); }
    if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const vobj = (vox, o = {}) => objOf(geoOf(vox, o), o.shadow !== false, o.mat === 'metal' ? metalMat : o.mat === 'gloss' ? glossMat : solidMat);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const target = new THREE.Vector3();
  const look = (x, y, z, zoom, d) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(d, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  // lite renders straight to the canvas (tone mapping + sRGB happen in the material shaders): no half-float target, no
  // OutputPass program, no extra full-screen pass per frame. Full keeps MSAA + GTAO through the composer.
  let composer = null, gt = null;
  if (!lite) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, cam));
    if (ao > 0) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = ao; composer.addPass(gt); }
    composer.addPass(new OutputPass()); }
  const keyLight = (color, I, pos, ext = 70) => { const k = new THREE.DirectionalLight(color, I); k.position.set(...pos); k.castShadow = true; const s = lite ? Math.min(1024, shadow) : shadow; k.shadow.mapSize.set(s, s);
    Object.assign(k.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 500 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.05; k.shadow.radius = 3; scene.add(k, k.target); return k; };
  const particles = (n, color, sizeU, opacity = 1, parent = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: sizeU * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; disposables.push(t); return { c, g: c.getContext('2d'), t }; };
  return {
    renderer, scene, ov, cam, solidMat, metalMat, glossMat, glowMat, geoOf, objOf, vobj, glow, look, keyLight, particles, canvasTex, disposables, hh, VW,
    render: () => { if (composer) composer.render(); else renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}

// ---------- layout ----------
const D = 3.45, OUT0 = 3.15, CAP = 21;
const SC = 0.5;                       // menorah voxel -> world units
const DX = 6;                         // arm spacing (voxels)
const GOLD = '#efb52c', GOLDL = '#ffd966', GOLDM = '#f8cc4a', GOLDD = '#c98d15', GOLDS = '#d9a01f';
const WAX = ['#4f8cff', '#f4f7ff'];

// ---------- voxel models ----------
function shadeGold(v) {   // top edges catch light, undersides go dark, sides get a gentle gradient
  for (const o of [...v.m.values()]) { const up = v.has(o.x, o.y + 1, o.z), dn = v.has(o.x, o.y - 1, o.z), l = v.has(o.x - 1, o.y, o.z), r = v.has(o.x + 1, o.y, o.z), f = v.has(o.x, o.y, o.z + 1);
    v.set(o.x, o.y, o.z, !up ? GOLDL : !dn ? GOLDD : !l ? GOLDM : !r ? GOLDS : !f ? GOLDM : GOLD); }
  return v; }
const brush = (v, px, py, c = GOLD, r = 1) => { for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -1; z <= 1; z++) v.set(Math.round(px) + x, Math.round(py) + y, z, c); };
// layout numbers for K pairs of arms
const lay = (K) => { const ya1 = 8 + 4 * (K - 1) + 2, H = ya1 + 8; return { K, ya1, H, Hc: H + 7, ya: (k) => ya1 - 4 * (k - 1) + 0 }; };
// pedestal + knobbed stem up to the shamash cup
function bodyV(L) { const v = new Vox();
  for (let y = 0; y <= 1; y++) for (let x = -7; x <= 7; x++) for (let z = -4; z <= 4; z++) { if (Math.abs(x) === 7 && Math.abs(z) === 4) continue; v.set(x, y, z, GOLD); }
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 3; z++) v.set(x, 2, z, GOLD);
  for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) { v.set(x, 3, z, GOLD); v.set(x, 4, z, GOLD); }
  for (let y = 5; y <= L.Hc - 1; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, GOLD);
  const knob = (y) => { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) === 2 && Math.abs(z) === 2) continue; v.set(x, y, z, GOLD); } };
  knob(5); knob(6); knob(Math.round((L.Hc + 8) / 2)); knob(Math.round((L.Hc + 8) / 2) + 1);
  for (let k = 1; k <= L.K; k++) { knob(L.ya(k) - 2); knob(L.ya(k) + 2); }
  return shadeGold(v); }
// one arm, right side: lower part = along the stem then up around a quarter circle; upper = straight to the cup
function armLowerV(L, k) { const v = new Vox(), ya = L.ya(k), r = Math.min(6, DX * k), cx = DX * k - r;
  for (let x = 0; x <= cx; x++) brush(v, x, ya);
  for (let a = 0; a <= 1.0001; a += 0.02) { const t = -Math.PI / 2 + a * Math.PI / 2; brush(v, cx + r * Math.cos(t), ya + r + r * Math.sin(t)); }
  return shadeGold(v); }
function armUpperV(L, k) { const v = new Vox(), ya = L.ya(k), r = Math.min(6, DX * k);
  for (let y = ya + r; y <= L.H - 1; y++) brush(v, DX * k, y);
  return shadeGold(v); }
const cupV = () => { const v = new Vox();   // local y 0 = cup bottom
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, 0, z, GOLD);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) === 2 && Math.abs(z) === 2) continue; v.set(x, 1, z, GOLD); if (Math.abs(x) === 2 || Math.abs(z) === 2) v.set(x, 2, z, GOLD); }
  return shadeGold(v); };
const candleV = () => { const v = new Vox();   // local y 0 = cup bottom; blue-and-white spiral candle
  for (let y = 2; y <= 10; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, (x + z * 2 + y) % 4 < 2 ? WAX[0] : WAX[1]);
  v.set(0, 11, 0, '#2b2b33'); v.set(1, 9, 1, '#f4f7ff'); v.set(1, 8, 1, '#f4f7ff');
  return v; };
const flameV = () => { const v = new Vox();   // local y 0 = flame base
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) v.set(x, 0, z, '#ff8a1a', true);
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (x === 0 && z === 0) v.set(x, 1, z, '#ffc934', true);
  v.set(0, 1, 0, '#ffc934', true); v.set(0, 2, 0, '#fff1a8', true); v.set(0, 3, 0, '#ffd25a', true); v.set(0, 4, 0, '#ff9a2a', true);
  return v; };
// hanging Star of David (scale 0.5, two interlaced triangle outlines, glowing)
function starV(R = 9) { const v = new Vox(); const pt = (i, up) => { const a = Math.PI / 2 + (up ? 0 : Math.PI) + i * 2 * Math.PI / 3; return [R * Math.cos(a), R * Math.sin(a)]; };
  for (const up of [true, false]) for (let i = 0; i < 3; i++) { const a = pt(i, up), b = pt((i + 1) % 3, up), n = 90;
    for (let s = 0; s <= n; s++) { const x = a[0] + (b[0] - a[0]) * s / n, y = a[1] + (b[1] - a[1]) * s / n; for (let dx = 0; dx <= 1; dx++) for (let dy = 0; dy <= 1; dy++) for (let z = 0; z <= 1; z++) v.set(Math.round(x) + dx, Math.round(y) + dy, z, up ? '#cfe4ff' : '#ffffff', true); } }
  return v; }
// dreidel (scale 0.5): blue spinning top with white letters, white handle, point at the bottom
function dreidelV() { const v = new Vox(); const G = ['XXXX.', '...X.', '..XX.', '.X.X.', 'X..X.', 'X..X.', 'X..XX'], N = ['XXXXX', '....X', '....X', '....X', '....X', 'XXXXX', '.....'].reverse(), HE = ['XXXXX', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X'], SH = ['X.X.X', 'X.X.X', 'X.X.X', 'XXXXX', '..X..', '..X..', '..X..'];
  const glyphs = [G, N, HE, SH];
  for (let y = 0; y <= 5; y++) { const hw = Math.max(0, Math.round(y * 0.7)); for (let x = -hw; x <= hw; x++) for (let z = -hw; z <= hw; z++) v.set(x, y, z, y < 2 ? '#ffffff' : '#2f6fe0'); }
  for (let y = 6; y <= 14; y++) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const edge = Math.abs(x) === 4 || Math.abs(z) === 4 || y === 6 || y === 14; v.set(x, y, z, edge && (Math.abs(x) === 4 && Math.abs(z) === 4) ? '#1d4fb0' : (y === 14 || y === 6) ? '#1d4fb0' : '#2f6fe0'); }
  glyphs.forEach((g, f) => { for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === 'X') { const u = c - 2, y = 13 - 1 - r;
    if (f === 0) v.set(u, y, 5, '#ffffff'); else if (f === 1) v.set(5, y, -u, '#ffffff'); else if (f === 2) v.set(-u, y, -5, '#ffffff'); else v.set(-5, y, u, '#ffffff'); } });
  for (let y = 15; y <= 18; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, y === 18 ? '#f4f7ff' : '#e6ebf5');
  v.set(0, 19, 0, '#ffffff'); return v; }
const geltV = () => { const v = new Vox();   // gold coin, 9 across, 1 thick; lighter rim and a tiny embossed star
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z); if (d > 4.3) continue; v.set(x, 0, z, d > 3.3 ? '#ffe27a' : '#e9a91c'); }
  v.set(0, 0, 0, '#fff0a8'); v.set(1, 0, 0, '#fff0a8'); v.set(-1, 0, 0, '#fff0a8'); v.set(0, 0, 1, '#fff0a8'); v.set(0, 0, -1, '#fff0a8'); return v; };
function donutV() { const v = new Vox();   // plate + sugared doughnut
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const d = Math.hypot(x, z); if (d > 12.4) continue; v.set(x, 0, z, d > 10.5 ? '#6c9bff' : '#f4f7ff'); }
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z); if (d > 8.4 || d < 2.2) continue; const h = Math.round(5 * Math.sqrt(Math.max(0, 1 - ((d - 5.3) / 3.3) ** 2)));
    for (let y = 1; y <= 1 + h; y++) v.set(x, y, z, y === 1 + h ? (hash3(x, z, 3) > 0.35 ? '#fffaf0' : '#f2dcb0') : y <= 2 ? '#c98a3d' : '#d9a05a'); }
  v.set(0, 3, 6, '#d62a3a'); v.set(1, 3, 6, '#d62a3a'); v.set(0, 3, 7, '#d62a3a'); return v; }
function tableV(x0, x1) { const v = new Vox(); const W1 = ['#8a5a34', '#946239', '#7d5030'];   // oak planks, blue-and-white runner down the middle
  for (let x = x0; x <= x1; x++) for (let z = -9; z <= 14; z++) { const run = z >= -5 && z <= 12; let c = W1[Math.floor(hash3(Math.floor(x / 5), Math.floor(z / 6), 2) * 3)]; if (((x % 5) + 5) % 5 === 0) c = '#6e4528';
    if (run) c = z === -5 || z === 12 ? '#ffffff' : z === -4 || z === 11 ? '#3d6fe0' : (Math.floor((x + z) / 2) & 1) ? '#dfe9ff' : '#cddcff';
    v.set(x, -1, z, c); if (z >= 13) for (let y = -4; y <= -1; y++) v.set(x, y, z, y === -1 ? '#a8723f' : '#6e4528'); }
  return v; }
function wallV(x0, x1, win, ytop) { const v = new Vox(); const inHole = (x, y) => win(x, y);
  for (let x = x0; x <= x1; x++) for (let y = -4; y <= ytop; y++) {
    if (inHole(x, y)) { const edge = !inHole(x - 2, y) || !inHole(x + 2, y) || !inHole(x, y + 2) || !inHole(x, y - 2); if (edge) { v.set(x, y, -9, '#eef2ff'); v.set(x, y, -10, '#eef2ff'); } else if (!inHole(x - 3, y) || !inHole(x + 3, y) || !inHole(x, y + 3) || !inHole(x, y - 3)) v.set(x, y, -10, '#7fa3f0'); continue; }
    const stripe = (((x % 8) + 8) % 8) < 4; let c = stripe ? '#2c3d82' : '#283878'; if (hash3(x, y, 9) > 0.93) c = '#324690'; if (y < 6) c = (y % 3 === 0 || ((x % 10) + 10) % 10 === 0) ? '#d9dff0' : '#eaeefa';
    v.set(x, y, -10, c); v.set(x, y, -11, '#1f2b63'); }
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 9, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const NA = Math.min(to, CAP), over = to > CAP, wet = NA > 0;   // branches built
  const K = Math.max(2, Math.ceil((NA - 1) / 2)), L = lay(K);
  const halfArm = DX * K * SC;                                        // world half-width of the arms
  const winHalf = halfArm + 6.5, Wv = 2 * winHalf + 11;               // window / frame width
  const Hu = (L.Hc + 14) * SC;                                         // world height of the shamash flame tip
  const VW = 72, zoom0 = Math.min(1.9, VW / Wv, (VW * H / W) / (Hu + 20));
  const R = rig({ canvas, W, H, lite, VW, exposure: 1.08, envI: 0.34, ao: 0, shadow: 1024 });
  const { scene } = R;
  R.renderer.localClippingEnabled = false;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 });
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, o); g.position.set(...pos); parent.add(g); return g; };
  const arch = Math.round(winHalf * 0.5), rectTop = Math.round(Hu + 12);
  const win = (x, y) => y >= 3 && Math.abs(x) <= winHalf - 0.5 && y <= rectTop + arch * Math.sqrt(Math.max(0, 1 - (x / winHalf) ** 2));
  const xw = Math.ceil(Wv / 2 + 18);

  // room: wall with the arched window (the hole shows the starry sky behind the stage), oak table with a blue runner
  add(wallV(-xw, xw, win, rectTop + arch + 6), { jitter: 0.04, sky: 0.3 }, [0, 0, 0]);
  add(tableV(-xw, xw), { jitter: 0.05 }, [0, 0, 0]);
  // star ornament hangs inside the arch
  const starY = Hu + 6.2;
  add(starV(7), { scale: SC, center: [0.5, 0.5, 0.5], jitter: 0 }, [0, starY, -6]);
  { const th = new Vox(); const topY = Math.round((rectTop + arch - 1) * 2); for (let y = Math.round((starY + 3.6) * 2); y <= topY; y++) th.set(0, y, 0, '#cfe4ff', true); add(th, { scale: SC, jitter: 0 }, [0, 0, -6]); }

  // menorah
  const mg = new THREE.Group(); mg.position.set(0, 0.25, 1); scene.add(mg);
  const mo = { scale: SC, center: [0, 0, 0], jitter: 0.03, sky: 0.45, mat: 'metal' };
  const body = R.vobj(bodyV(L), mo); mg.add(body);
  const cupG = R.geoOf(cupV(), { scale: SC, jitter: 0.03 }), candG = R.geoOf(candleV(), { scale: SC, jitter: 0.03 }), flG = R.geoOf(flameV(), { scale: SC, jitter: 0 });
  const arms = [];
  const flameMats = [];
  for (let i = 0; i < NA; i++) {
    const k = Math.ceil(i / 2), side = i % 2 ? 1 : -1, g = new THREE.Group(); mg.add(g); if (i > 0) g.scale.x = side;
    const o = { arm: g, k, i, side, lower: null, upper: null };
    if (i > 0) {
      const r = Math.min(6, DX * k);
      o.lower = R.objOf(R.geoOf(armLowerV(L, k), { scale: SC, center: [0, L.ya(k), 0], jitter: 0.03, sky: 0.45 }), true, R.metalMat); o.lower.position.set(0, L.ya(k) * SC, 0); g.add(o.lower);
      o.upper = R.objOf(R.geoOf(armUpperV(L, k), { scale: SC, center: [DX * k, L.ya(k) + r - 1, 0], jitter: 0.03, sky: 0.45 }), true, R.metalMat); o.upper.position.set(DX * k * SC, (L.ya(k) + r - 1) * SC, 0); g.add(o.upper);
    }
    const top = i === 0 ? L.Hc : L.H, tg = new THREE.Group(); tg.position.set(i === 0 ? 0 : DX * k * SC, top * SC, 0); g.add(tg);
    const cup = R.objOf(cupG, true, R.metalMat), can = R.objOf(candG, true, R.solidMat); tg.add(cup, can);
    const fl = new THREE.Group(); fl.position.set(0, 12 * SC, 0); fl.add(R.objOf(flG, false, R.glowMat)); tg.add(fl);
    const halo = R.glow('#ffb43a', 7.5, 0, tg); halo.position.set(0, 14 * SC, 2.4);
    Object.assign(o, { tg, cup, can, fl, halo }); arms.push(o);
  }
  // sparks: one per arm jumps from the shamash flame to the new candle; plus glitter for the finale
  const NG = lite ? 20 : 36, spark = R.particles(NA + NG, '#ffe08a', 1.0, 1), skP = spark.geometry.attributes.position;
  const shamashFlame = new THREE.Vector3(0, 1 + (L.Hc + 14) * SC, 3);
  // the table props
  const dre = new THREE.Group(); const dX = -(halfArm + 2.5); dre.position.set(dX, 0.25, 7); scene.add(dre);
  const dreO = R.vobj(dreidelV(), { scale: SC, center: [0, 0, 0], jitter: 0.03, sky: 0.3, mat: 'gloss' }); dreO.position.y = 0; dre.add(dreO);
  { const gx = halfArm - 1.5; add(donutV(), { scale: SC, center: [0, 0, 0], jitter: 0.04, sky: 0.3 }, [gx + 1, 0.25, 8]);
    const gg = R.geoOf(geltV(), { scale: SC, jitter: 0.02 });
    const coin = (x, y, z, ry = 0, rz = 0) => { const c = R.objOf(gg, true, R.metalMat); c.position.set(x, y, z); c.rotation.set(rz, ry, 0); scene.add(c); return c; };
    const sx = gx + 10; for (let q = 0; q < 4; q++) coin(sx, 0.25 + q * 0.6, 3.5, q * 0.4);
    coin(sx - 5, 0.55, 8.5, 0.6); coin(sx + 4, 0.55, 9.5, 1.1); }
  // lights: cool moon from behind the window, warm candle light in front that grows with every flame
  scene.add(new THREE.HemisphereLight('#9db4f0', '#4a3326', lite ? 0.85 : 0.55));
  if (lite) scene.add(new THREE.AmbientLight('#fff0dc', 0.45));
  const key = R.keyLight('#ffe0b8', 1.25, [-40, 70, 90], 80);
  const rim = new THREE.DirectionalLight('#7f9cff', 0.9); rim.position.set(30, 45, -70); scene.add(rim, rim.target);
  const candle = new THREE.PointLight('#ffb560', 0, 70, 1.25); candle.position.set(0, Hu * 0.55, 12); scene.add(candle);
  const wash = R.glow('#ffb04a', winHalf * 2.4, 0); wash.position.set(0, Hu * 0.6, -8.4);
  const dir = new THREE.Vector3(0.22, 0.2, 1).normalize();

  // ---- timeline ----
  const tAtB = (i) => over ? cnt.tAt(from + (to - from) * i / NA) : cnt.tAt(Math.min(to, from + i));
  const SPR = 0.3, LIGHT = 0.1;   // sprout duration; lit shortly after the cup/candle pop
  // branch i is lit just as the displayed count reaches i + 1 (the shamash pops up faster), so the counter and the flames stay in step
  const tS = []; for (let i = 0; i < NA; i++) tS.push(Math.max(tAtB(i + 1) - (i === 0 ? 0.3 : SPR + LIGHT), i ? tS[i - 1] + 0.075 : 0.12));
  const backOut = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  const tEnd = (tS.length ? tS[NA - 1] : 0) + SPR + LIGHT;
  const tFin = Math.max(cnt.c1, tEnd);

  function update(t) {
    const cf = cnt.cntAt(t), count = t >= cnt.c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const ts = t - tFin, fin = ts > 0 ? Math.exp(-2.4 * ts) : 0;
    let lit = 0;
    for (const a of arms) { const tt = t - tS[a.i], s = clamp01(tt / SPR);
      a.arm.visible = tt > -1e-6;
      const sLow = smooth(seg(s, 0, 0.45)), sUp = smooth(seg(s, 0.4, 0.75)), sTop = seg(s, 0.7, 1);
      if (a.i > 0) { a.lower.scale.x = Math.max(1e-4, sLow); a.lower.visible = sLow > 0; a.upper.scale.y = Math.max(1e-4, sUp); a.upper.visible = sUp > 0; }
      const pop = a.i === 0 ? clamp01(tt / 0.2) : sTop; const pv = pop > 0 ? backOut(pop) : 0;
      a.cup.scale.setScalar(Math.max(1e-4, pv)); a.can.scale.setScalar(Math.max(1e-4, pv)); a.cup.visible = a.can.visible = pop > 0;
      const tl = tt - (a.i === 0 ? 0.2 : SPR) - LIGHT, on = tl >= 0, ft = on ? Math.min(1, tl / 0.14) : 0; if (on) lit += 1;
      const flick = 1 + 0.12 * Math.sin(t * 17 + a.i * 2.1) + 0.07 * Math.sin(t * 29 + a.i * 5.3);
      const flare = 1 + 0.55 * fin * (1 + 0.3 * Math.sin(ts * 30));
      const sc = on ? (ft < 1 ? backOut(ft) : flick * flare) : 0;
      a.fl.visible = on; a.fl.scale.set(Math.max(1e-4, sc * (1 - 0.1 * Math.sin(t * 13 + a.i))), Math.max(1e-4, sc), Math.max(1e-4, sc)); a.fl.rotation.z = on ? 0.06 * Math.sin(t * 9 + a.i * 1.7) : 0;
      a.halo.material.opacity = on ? (0.34 + 0.22 * Math.sin(t * 11 + a.i) * 0.5 + 0.5 * fin) * Math.min(1, ft * 1.5) : 0; a.halo.scale.setScalar(on ? (0.9 + 0.5 * fin) * Math.min(1, 0.4 + ft) : 0.01);
    }
    // sparks jump from the shamash to each new candle
    const P = new THREE.Vector3();
    for (let n = 0; n < NA; n++) { const a = arms[n], tt = t - tS[n] - (a.i === 0 ? 0.0 : SPR) , sk = a.i === 0 ? -1 : tt / LIGHT;
      if (sk < 0 || sk > 1) { skP.setXYZ(n, 0, -999, 0); continue; }
      const tx = (a.i === 0 ? 0 : a.side * DX * a.k * SC), ty = mg.position.y + (L.H + 12) * SC; const e = sk * sk * (3 - 2 * sk);
      skP.setXYZ(n, shamashFlame.x + (tx - shamashFlame.x) * e, shamashFlame.y + (ty - shamashFlame.y) * e + Math.sin(e * Math.PI) * 4.5, 4); }
    // finale glitter drifting up from the candles
    for (let g = 0; g < NG; g++) { const idx = NA + g, life = ts / (0.55 + 0.35 * hash3(g, 1, 7));
      if (!(NA > 0) || ts < 0 || life > 1) { skP.setXYZ(idx, 0, -999, 0); continue; }
      const ai = arms[Math.floor(hash3(g, 2, 7) * NA)], ax = ai.i === 0 ? 0 : ai.side * DX * ai.k * SC, h = ((ai.i === 0 ? L.Hc : L.H) + 14) * SC;
      skP.setXYZ(idx, ax + (hash3(g, 3, 7) - 0.5) * 4 + Math.sin(life * 6 + g) * 0.8, mg.position.y + h + 18 * life * (0.6 + hash3(g, 4, 7)), 5); }
    skP.needsUpdate = true;
    // lighting grows with the flames
    const lf = NA ? lit / NA : 0;
    candle.intensity = 620 * (0.1 + 0.9 * lf) * (1 + 0.06 * Math.sin(t * 15) + 0.35 * fin);
    wash.material.opacity = (0.1 + 0.34 * lf) + 0.28 * fin;
    // dreidel spins on its point and wobbles to a stop as the count lands
    const spin = t * 13 * (1 - 0.65 * smooth(seg(t, cnt.c1, D)));
    dreO.rotation.y = spin; dre.rotation.z = 0.05 * Math.sin(t * 5) * (0.4 + fin) ; dre.position.y = 0.25 + 0.2 * Math.abs(Math.sin(t * 9)) * 0.0;
    // camera: gentle push in while the arms unfold, pull back a touch on the guess
    const pb = smooth(seg(t, cnt.c1 + 0.02, cnt.c1 + 0.55)), zoom = lerp(zoom0 * 0.96, zoom0 * 0.9, pb);
    const cy = Hu * 0.5 + 4;
    R.look(0, cy + 1.2 * pb, 0, zoom, dir);
    key.position.set(-40, 70, 90); key.target.position.set(0, 5, 0); key.target.updateMatrixWorld(); rim.target.position.set(0, 10, 0); rim.target.updateMatrixWorld();
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
