// Dec 8 (Kytheros Day 29) Q2 answer animation: "How many times a day does the International Space Station orbit the Earth?"
// A voxel Earth (blue oceans, green/tan continents, polar ice, a slowly drifting cloud shell) with the ISS (white truss, four gold
// solar-array wings, white modules, cupola, radiators) circling it. Every lap is one count: the ISS flies one orbit per count step and the
// track it leaves behind (a glowing ribbon, older laps deep blue, the newest laps white) shifts 22.5 degrees each lap like the real ground
// track, so the ribbon weaves a lantern around the planet that fills up as the number climbs. A sunrise glint pops on the ISS at every lap.
// At the guess the ISS swings to the front of the planet, the arrays flash and a small astronaut waves from the truss.
// Laps drawn are capped at 24 for big guesses (the gold count still runs to the real guess). Nothing depends on the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'ORBITS';
export const UNIT1 = 'ORBIT';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.25, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 74, CAP = 24, ER = 17.5, RR = 26, INCL = 0.9, DELTA = Math.PI / 8, SEGL = 56, RAD = 5;

// ---------------- models ----------------
const vnoise = (x, y, z) => { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); const fx = smooth(x - ix), fy = smooth(y - iy), fz = smooth(z - iz);
  const h = (a, b, c) => hash3(ix + a, iy + b, iz + c); const l = (a, b, k) => a + (b - a) * k;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz); };
const fbm = (x, y, z) => vnoise(x, y, z) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
const landAt = (nx, ny, nz) => fbm(nx * 2.6 + 3.1, ny * 2.6 + 1.7, nz * 2.6 + 5.3);
function earthVox() { const v = new Vox(); const R = ER;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, y, z); if (d > R + 0.4) continue; if (d < R - 2.2) { v.set(x, y, z, '#12306a'); continue; }
    const nx = x / d, ny = y / d, nz = z / d; const L = landAt(nx, ny, nz); const ice = Math.abs(ny) + (hash3(x, 5, z) - 0.5) * 0.1;
    let c; if (ice > 0.86) c = hash3(x, y, z) > 0.5 ? '#f4f8ff' : '#dfeaf8';
    else if (L > 0.5) { const dry = fbm(nx * 3.3 + 9, ny * 3.3, nz * 3.3 + 2); c = L < 0.525 ? '#d9c98a' : dry > 0.55 ? (hash3(x, y, z) > 0.5 ? '#c9a964' : '#bd9a58') : (L > 0.62 ? '#2f7f3a' : (hash3(x, y, z) > 0.5 ? '#4aa044' : '#3f9340')); }
    else c = L > 0.45 ? '#3f98e0' : (hash3(x, y, z) > 0.55 ? '#1f66c4' : '#1b5cb8');
    v.set(x, y, z, c); }
  return v; }
function cloudsVox() { const v = new Vox(); const R = ER + 1.7;
  for (let x = -R - 1; x <= R + 1; x++) for (let y = -R - 1; y <= R + 1; y++) for (let z = -R - 1; z <= R + 1; z++) { const d = Math.hypot(x, y, z); if (d > R + 0.5 || d < R - 0.5) continue; const n = fbm(x / d * 3.4 + 20, y / d * 3.4, z / d * 3.4 + 11); if (n > 0.665) v.set(x, y, z, hash3(x, y, z) > 0.4 ? '#ffffff' : '#e7f0fb'); }
  return v; }
// ISS in its own model space: x = truss, y = up, z = module axis. One voxel = 0.55 world units.
function issVox() { const v = new Vox(); const W = '#eef1f6', Wd = '#b9c1d0', G = '#e8a32c', Gd = '#8c5a14', Gl = '#f6c453', K = '#5b6578';
  // main truss with a dark lattice
  for (let x = -22; x <= 22; x++) { v.box(x, 0, 0, x, 1, 1, (x % 3 === 0) ? K : Wd); }
  // four solar-array wings (two blankets each, with a mast between and a bright grid)
  for (const cx of [-18, -7, 7, 18]) { for (const sgn of [-1, 1]) for (let dx = 0; dx < 4; dx++) { const x = cx + sgn * (2 + dx) - (sgn > 0 ? 0 : 0); for (let y = -15; y <= 16; y++) { if (y === 0 || y === 1) continue; const edge = dx === 0 || dx === 3 || y === -15 || y === 16 || y % 4 === 0; v.set(x, y, 0, edge ? Gd : (hash3(x, y, 1) > 0.5 ? G : Gl)); } }
    v.box(cx, -15, 0, cx, 16, 0, '#d6d9e0'); v.box(cx + 1, -15, 0, cx + 1, 16, 0, '#d6d9e0'); v.box(cx, -1, 0, cx + 1, 2, 1, Wd); }
  // radiators (white slats) beside the centre
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.box(s * (12 + i * 1), -9, 0, s * (12 + i * 1), -3, 1, W);
  // pressurised modules along z, under/in front of the truss
  const tube = (x0, x1, y, z, r, len, col, axis) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (a * a + b * b > r * r + 0.5) continue; for (let l = 0; l < len; l++) { const stripe = l % 6 === 0; v.set(x0 + (axis === 'z' ? a : l), y + b, z + (axis === 'z' ? l : a), stripe ? Wd : col); } } };
  tube(0, 0, -3, -10, 3, 26, W, 'z'); tube(0, 0, -3, -10, 3, 1, '#9aa3b4', 'z');
  tube(0, 0, -3, 16, 2, 6, Wd, 'z');
  tube(-7, 0, -3, 4, 2, 8, W, 'x'); tube(0, 0, -3, 4, 2, 8, W, 'x');    // lateral nodes
  // cupola (little window dome) hanging under the main module
  v.box(-1, -8, 3, 1, -7, 5, '#d4dae6'); v.box(-1, -9, 3, 1, -9, 5, '#5db7ff'); v.set(0, -9, 4, '#a9e1ff');
  // Russian-segment arrays: small blue panels on the aft module
  for (const s of [-1, 1]) for (let x = 3; x <= 8; x++) for (let z = 13; z <= 17; z++) v.set(s * x, -3, z, (x + z) % 3 === 0 ? '#9fc3ff' : '#2c58b8');
  // comms dish and a little antenna mast
  v.box(0, 2, 1, 0, 6, 1, K); v.box(-1, 7, 0, 1, 7, 2, '#f1f4f9'); v.set(0, 8, 1, '#f1f4f9');
  // Canadarm2 (red-grey articulated arm reaching out the front)
  v.box(4, -6, -9, 4, -6, -4, '#cfd4de'); v.set(4, -6, -10, '#ff5a4a'); v.set(4, -5, -4, '#ff5a4a');
  // a Crew Dragon capsule docked on the forward port (white nose cone, dark heat-shield trunk behind)
  for (let l = 0; l < 9; l++) { const r = l < 3 ? 2 : l < 6 ? 2 : 1; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (a * a + b * b > r * r + 0.5) continue; v.set(a, -3 + b, -11 - l, l < 3 ? '#2b2f3a' : (l === 8 ? '#2b2f3a' : '#f5f7fb')); } }
  v.set(0, -2, -18, '#ffb040'); v.set(1, -3, -16, '#7fd0ff'); v.set(-1, -3, -16, '#7fd0ff');
  return v; }
function astroParts() { const body = new Vox(), arm = new Vox(), arm2 = new Vox(); const W = '#f4f6fb', Wd = '#c8cfdb', Au = '#ffcf4a', Or = '#ff7a2a';
  body.box(-1, 0, 0, 1, 3, 1, W); body.box(-1, 0, 0, 0, 0, 1, Wd); body.box(-1, 4, -1, 1, 6, 1, W); body.box(-1, 4, 2, 1, 5, 2, Au); body.set(0, 6, 2, Au);
  body.box(-1, 3, -2, 1, 5, -2, Wd); body.box(-2, -2, 0, -1, -1, 1, W); body.box(1, -2, 0, 2, -1, 1, W); body.box(-2, -3, 0, -1, -3, 1, Wd); body.box(1, -3, 0, 2, -3, 1, Wd);
  body.set(0, 3, 2, Or); body.set(-1, 3, 2, '#7ac0ff');
  for (let y = 0; y <= 2; y++) arm.set(0, y, 0, y === 2 ? Wd : W); arm.set(0, 3, 0, Wd);
  arm2.box(0, 0, 0, 0, 2, 0, W); arm2.set(0, 3, 0, Wd);
  return { body, arm, arm2 }; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.6 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? (() => { const k = seg(t, c0, c1); return 0.55 * k + 0.45 * easeOutCubic(k); })() : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NL = Math.max(0, Math.min(CAP, to - from));        // laps drawn (the number still runs to the guess)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0 }); disposables.push(mat);
  const issMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15, emissive: new THREE.Color('#ffb040'), emissiveIntensity: 0 }); disposables.push(issMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;
  const sprTex = gradTex([[0, 1], [0.35, 0.5], [1, 0]], 64); disposables.push(sprTex);
  const atmoTex = gradTex([[0, 0.0], [0.66, 0.0], [0.76, 0.5], [0.8, 0.42], [1, 0]], 256); disposables.push(atmoTex);

  // world (planet + orbit ribbon share one frame)
  const world = new THREE.Group(); scene.add(world);
  const earth = obj(earthVox(), mat, { cast: true, aoStrength: 0.5 }); world.add(earth);
  const clouds = obj(cloudsVox(), mat, { cast: true, aoStrength: 0.3 }); world.add(clouds);
  const atmo = new THREE.Sprite(new THREE.SpriteMaterial({ map: atmoTex, color: '#6cb8ff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); atmo.scale.setScalar(ER * 2 / 0.76 * 1.02); atmo.position.set(0, 0, -ER * 1.4); scene.add(atmo); disposables.push(atmo.material);

  // orbit math: plane tilted by INCL, yaw advances DELTA (22.5 deg) per lap, like the real ground track shifting west every orbit
  let Y0 = 0.5; const vA = new THREE.Vector3(), AXx = new THREE.Vector3(1, 0, 0), AXy = new THREE.Vector3(0, 1, 0);
  const pathAt = (P, ph0, out = vA) => { const a = ph0 + P * Math.PI * 2; out.set(Math.cos(a) * RR, 0, Math.sin(a) * RR).applyAxisAngle(AXx, INCL).applyAxisAngle(AXy, Y0 + P * DELTA); return out; };
  // choose the phase so the final ISS pose lands at the front-centre of the planet (toward the camera, a bit above the equator)
  let phEnd = 0; { let best = -1e9; const tmp = new THREE.Vector3(); let bestY = Y0;
    for (let yy = 0; yy < 24; yy++) { Y0 = yy / 24 * Math.PI * 2; for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2; pathAt(NL, a - NL * Math.PI * 2, tmp); const s = tmp.z - 0.5 * Math.abs(tmp.x) - 0.8 * Math.abs(tmp.y - 1); if (s > best) { best = s; phEnd = a; bestY = Y0; } } }
    Y0 = bestY; }
  const ph0 = phEnd - NL * Math.PI * 2;

  // the ribbon the ISS leaves behind: one continuous tube along the whole path, revealed with drawRange
  let ribbon = null, TS = 0, ribbonMat = null;
  if (NL > 0) { TS = NL * SEGL; const pts = []; for (let i = 0; i <= TS; i++) pts.push(pathAt(i / SEGL, ph0, new THREE.Vector3()));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1); const g = new THREE.TubeGeometry(curve, TS, lite ? 0.42 : 0.38, RAD, false); disposables.push(g);
    const col = new Float32Array(g.attributes.position.count * 3); const cA = new THREE.Color('#2a55d8'), cB = new THREE.Color('#bfe9ff'), cC = new THREE.Color(); const per = RAD + 1;
    for (let j = 0; j <= TS; j++) { const age = j / TS; cC.copy(cA).lerp(cB, Math.pow(age, 1.4)); for (let i = 0; i < per; i++) { const k = (j * per + i) * 3; col[k] = cC.r; col[k + 1] = cC.g; col[k + 2] = cC.b; } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    ribbonMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, toneMapped: false, depthWrite: false }); disposables.push(ribbonMat);
    ribbon = new THREE.Mesh(g, ribbonMat); ribbon.renderOrder = 2; world.add(ribbon); }

  // ISS + astronaut (the ISS keeps a fixed, camera-friendly attitude: truss across the screen, arrays facing us)
  const ISC = 0.5; const iss = new THREE.Group(); const issBody = obj(issVox(), issMat, { aoStrength: 0.7 }); issBody.scale.setScalar(ISC); iss.add(issBody); scene.add(iss);
  const ap = astroParts(); const astro = new THREE.Group(); const aBody = obj(ap.body, mat, { aoStrength: 0.7 }); astro.add(aBody);
  const armL = new THREE.Group(); const armLm = obj(ap.arm, mat); armL.add(armLm); armL.position.set(1.6, 4, 0); astro.add(armL);
  const armR = new THREE.Group(); const armRm = obj(ap.arm2, mat); armR.add(armRm); armR.position.set(-1.6, 4, 0); astro.add(armR);
  astro.scale.setScalar(0.9); astro.position.set(29, -2, 2); iss.add(astro);
  // tether
  const tetherG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)]); const tether = new THREE.Line(tetherG, new THREE.LineBasicMaterial({ color: '#ffd23a' })); disposables.push(tetherG, tether.material); iss.add(tether);

  // lights: warm sun from upper left-front, cool earthshine rim from behind
  scene.add(new THREE.HemisphereLight('#a9c6ff', '#0a1030', 0.55));
  const key = new THREE.DirectionalLight('#fff1d6', 3.0); key.position.set(-55, 45, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#6ea8ff', 1.3); rim.position.set(60, 20, -50); scene.add(rim);

  // overlay sparkles (sunrise glint on the ISS each lap, finale burst)
  const pxPerUnit = CH / (VW / aspect);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const glint = mkPoints(1, 11, 1); const glintCore = mkPoints(1, 5, 1);
  const NS = lite ? 36 : 70; const burst = mkPoints(NS, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a', '#9fd4ff', '#6cb8ff'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 26, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % COLS.length]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.04, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 4, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.0, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.3; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const tmpV = new THREE.Vector3(), tmpC = new THREE.Vector3(), camDir = dir.clone();

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.35));
    world.rotation.y = -0.35 + t * 0.03; world.updateMatrixWorld(true); clouds.rotation.y = t * 0.16;
    const P = NL * lv;
    // ISS rides the ribbon head
    pathAt(P, ph0, tmpV); world.localToWorld(tmpV); const hover = any && ts > 0.1 ? Math.sin((ts - 0.1) * 3.2) * 0.35 : 0;
    iss.position.copy(tmpV).add(new THREE.Vector3(0, hover, 0)); iss.rotation.set(0.3, -0.3 + Math.sin(t * 1.4) * 0.03, 0); iss.scale.setScalar((0.25 + 0.75 * kin) * (1 + 0.28 * (any ? smooth(seg(t, c1 - 0.45, c1 + 0.2)) : 1)));
    // arrays flash at the guess
    const fl = any ? Math.exp(-4.5 * Math.max(0, ts)) * seg(t, c1 - 0.05, c1 + 0.05) : 0; issMat.emissiveIntensity = 0.55 * fl;
    // ribbon reveal
    if (ribbon) { const n = Math.min(TS, Math.ceil(P * SEGL)); ribbon.geometry.setDrawRange(0, n * RAD * 6); ribbonMat.opacity = 0.92; }
    // astronaut: pops out of the truss after the last lap and waves; tether pulls tight
    const ak = any ? smooth(seg(t, c1 + 0.12, c1 + 0.5)) : 1; astro.visible = ak > 0.01; astro.scale.setScalar(0.9 * (0.2 + 0.8 * ak)); astro.rotation.set(0.1, -0.2 + Math.sin(t * 2) * 0.05, Math.sin(t * 1.8) * 0.08);
    armL.rotation.z = -2.4 + Math.sin(ts * 11) * 0.45 * ak; armR.rotation.z = 0.5;
    { const a = tether.geometry.attributes.position; a.setXYZ(0, 23.5, 0.5, 1); a.setXYZ(1, astro.position.x - 0.5, astro.position.y + 1, astro.position.z); a.needsUpdate = true; tether.visible = ak > 0.3; }
    // glint at every lap (only when the ISS is in front of the planet's disc, not hidden behind it)
    { const pr = (P % 1), lapNo = Math.floor(P); const front = tmpV.z > -2 || tmpV.x * tmpV.x + tmpV.y * tmpV.y > (ER + 1) ** 2; const live = any && lv > 0 && lv < 1 && NL > 0 && front; const age = lapNo > 0 || P > 0.98 ? pr : 1; const f = live ? Math.exp(-pr * 18) * (lapNo > 0 ? 1 : 0) : 0;
      const a = glint.geometry.attributes.position; a.setXYZ(0, f > 0.02 ? tmpV.x : -999, tmpV.y + 2.5, 12); a.needsUpdate = true; glint.material.opacity = f; const b = glintCore.geometry.attributes.position; b.setXYZ(0, f > 0.02 ? tmpV.x : -999, tmpV.y + 2.5, 12); b.needsUpdate = true; glintCore.material.opacity = Math.min(1, f * 1.4); void age; }
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.04, c1 + 0.75) : 0; sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (7 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? iss.position.x + Math.cos(p.a) * r : -999, vis ? iss.position.y + Math.sin(p.a) * r * 0.9 - tt * tt * 3 : -999, 12); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    cam.position.copy(target).addScaledVector(camDir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
