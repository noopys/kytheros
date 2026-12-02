// Dec 3 (Kytheros Day 24) Q2 answer animation: "Heart pump" (How many gallons of blood does the average human heart pump in one day?).
// A big glossy voxel heart (aorta + blue vessels) lub-dubs at left; every beat sends a pulse of red cells along a glass aorta pipe that
// ends in a spout. Under the spout a conveyor feeds gallon jugs that fill with blood: one jug fills, glides off right, the next slides in.
// The count is gallons; it stops on the guess with a full jug under the spout (jug count is bounded; the number on screen runs to the guess).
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
export const UNIT = 'GALLONS';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.22 };
const MAXN = 1e15, VW = 88;
const HC = new THREE.Vector3(-19, 7, 0);           // heart centre
const SPX = 24, PIPE_Y = 27, BELT_Y = -36, JS = 1.6, SPACE = 28;   // spout x, pipe height, belt top, jug scale, jug spacing
const JUG_TOP = BELT_Y + 1 + 16 * JS;                // neck opening (world y)
const PATH = [[-17, 13], [-17, 21.5], [-15.5, 25.2], [-12, 27], [SPX - 3, PIPE_Y], [SPX - 0.9, PIPE_Y - 0.9], [SPX, PIPE_Y - 3], [SPX, JUG_TOP + 3]];   // blood route (heart -> aorta -> pipe -> spout -> jug)
const SEGL = []; let PLEN = 0; for (let i = 0; i < PATH.length - 1; i++) { const l = Math.hypot(PATH[i + 1][0] - PATH[i][0], PATH[i + 1][1] - PATH[i][1]); SEGL.push(l); PLEN += l; }
const pathAt = (s, out) => { s = Math.max(0, Math.min(PLEN, s)); for (let i = 0; i < SEGL.length; i++) { if (s <= SEGL[i] || i === SEGL.length - 1) { const k = s / SEGL[i]; out[0] = PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * k; out[1] = PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * k; return out; } s -= SEGL[i]; } return out; };

// ---------------- models ----------------
function heartVox() {      // glossy anatomical-pixel heart, 3D from an implicit heart curve; voxel = 1 world unit, centred on 0
  const v = new Vox(); const R = 15.5;
  const f = (x, y) => { const X = x / R, Y = (y + 1.5) / R * 1.04; const a = X * X + Y * Y - 1; return a * a * a - X * X * Y * Y * Y; };
  for (let z = -6; z <= 6; z++) { const s = Math.abs(z) === 6 ? 0.92 : Math.abs(z) === 5 ? 0.97 : 1; for (let y = -17; y <= 17; y++) for (let x = -18; x <= 18; x++) {
    if (f(x / s, y / s) > 0) continue;
    // colour by lighting: highlight up-left on the front, deep red lower-right
    const lit = clamp01(0.36 + (-x * 0.6 + y * 0.8) / 30 + (z / 8) * 0.22); const edge = hash3(x, y, z) * 0.08;
    const c = lit > 0.9 ? '#ff5d6c' : lit > 0.72 ? '#ea2640' : lit > 0.48 ? '#cc1636' : lit > 0.3 ? '#a40f33' : '#7a0b2c';
    v.set(x, y, z, edge > 0.07 && lit > 0.3 ? '#d81c3a' : c); } }
  // groove between the ventricles + coronary vessels on the front face
  for (let i = 0; i <= 26; i++) { const x = Math.round(5 - i * 0.55 - (i > 14 ? 0 : 0)), y = 11 - i; for (let z = 8; z >= 2; z--) if (v.has(x, y, z)) { v.set(x, y, z, '#7d1230'); break; } }
  for (let i = 0; i <= 9; i++) { const x = Math.round(-9 + i * 0.8), y = 7 - i; for (let z = 8; z >= 2; z--) if (v.has(x, y, z)) { v.set(x, y, z, i % 3 === 0 ? '#ff8f78' : '#e8566a'); break; } }
  // specular glints
  for (const [x, y] of [[-10, 8], [-9, 9], [-8, 10], [-11, 7], [-10, 9]]) for (let z = 9; z >= 2; z--) if (v.has(x, y, z)) { v.set(x, y, z, '#ffd6d6'); break; }
  return v;
}
function tubeVox(pts, r, col, col2, filled = false) {     // round voxel tube along a polyline in the xy plane (world units == voxels)
  const v = new Vox(); const p = [0, 0];
  for (let i = 0; i < pts.length - 1; i++) { const n = Math.ceil(SEGL_OF(pts, i)); for (let k = 0; k <= n; k++) { const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / n, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / n;
    for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) for (let dz = -r; dz <= r; dz++) { if (dx * dx + dy * dy + dz * dz > r * r + 0.5) continue;
      const xx = Math.round(x + dx), yy = Math.round(y + dy); const shell = dx * dx + dy * dy + dz * dz > (r - 1.2) ** 2; if (!v.has(xx, yy, dz)) v.set(xx, yy, dz, filled ? col : shell ? (dz > 0 && dy > 0 ? col2 : col) : null); } } }
  return v;
}
const SEGL_OF = (pts, i) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
function jugVox() {       // milk-jug: shell only (rendered translucent) + solid rim/base/handle
  const shell = new Vox(), solid = new Vox();
  const W = (y) => y <= 10 ? 4 : y === 11 ? 4 : y === 12 ? 3 : y === 13 ? 3 : y === 14 ? 2 : 2;
  for (let y = 0; y <= 16; y++) { const w = y >= 15 ? 2 : W(y), d = y >= 15 ? 2 : y >= 13 ? 2 : 3;
    for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) { const edge = Math.abs(x) === w || Math.abs(z) === d || y === 0; if (!edge) continue; if (y === 0) solid.set(x, y, z, '#cfd8f2'); else shell.set(x, y, z, y > 12 && y < 15 ? '#e6eeff' : '#d8e4ff'); } }
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 2 || (Math.abs(x) === 2 && Math.abs(z) === 2)) solid.set(x, 16, z, '#ffffff');
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 3) solid.set(x, 1, z, '#aab6dc');   // base ring
  // handle (right) and label band
  for (const [y, xs] of [[14, [5, 6]], [13, [5, 6]], [12, [6]], [11, [6]], [10, [6]], [9, [6]], [8, [5, 6]], [7, [5]]]) for (const x of xs) for (let z = -1; z <= 1; z++) solid.set(x, y, z, '#f2f6ff');
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) if ((Math.abs(x) === 4 || Math.abs(z) === 3) && y_in(6, 8, x, z)) solid.set(x, 7, z, '#3f7ee8');
  return { shell, solid };
}
const y_in = () => true;
function cellVox() { const v = new Vox(); v.box(-1, -1, -1, 0, 0, 0, '#ff4a60'); v.set(1, 0, 0, '#ff3048'); v.set(-1, 0, 1, '#ff3048'); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 2500, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  // jug-units travelled: bounded (<= 6.7 jugs) whatever the guess; lands on "a full jug under the spout"
  const U = to <= from ? 0 : Math.min(6, Math.max(0, Math.log10(Math.max(1, to - from)) * 1.5)); const UEND = to <= from ? 0 : Math.floor(U) + 0.7;
  const uAt = (t) => UEND * easeOutCubic(seg(t, c0, c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }); disposables.push(solidMat);
  const heartMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 1.6 }); disposables.push(heartMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const glassMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false }); disposables.push(glassMat);
  const pipeGlass = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }); disposables.push(pipeGlass);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  // night sky + a soft red glow behind the heart
  const bgTex = gradTex([[0, '#050a22'], [0.5, '#0c1a4a'], [0.85, '#1b2f6a'], [1, '#2a2f6e']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(520, 440), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bg.position.set(0, 0, -240); scene.add(bg); disposables.push(bg.geometry, bg.material);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.8; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: gTex, color: '#ff2a50', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); halo.position.set(HC.x, HC.y, -30); scene.add(halo); disposables.push(halo.geometry, halo.material);
  const NST = lite ? 40 : 80; { const g = new THREE.BufferGeometry(); const a = new Float32Array(NST * 3); for (let i = 0; i < NST; i++) { a[i * 3] = (hash3(i, 1, 9) - 0.5) * 200; a[i * 3 + 1] = (hash3(i, 2, 9) - 0.5) * 120; a[i * 3 + 2] = -200; } g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: '#ffffff', transparent: true, opacity: 0.7, map: gTex, depthWrite: false, toneMapped: false }); m.size = Math.max(2, CH / 190); scene.add(new THREE.Points(g, m)); disposables.push(g, m); }

  // heart + vessels
  const heartG = new THREE.Group(); heartG.position.copy(HC); heartG.rotation.z = -0.2; heartG.scale.setScalar(1.0); scene.add(heartG);
  const heart = objOf(geoOf(heartVox(), { jitter: 0.03 }), heartMat); heartG.add(heart);
  const bluePts = [[-28, 12], [-30, 20], [-27, 25], [-23, 23]]; const bl = objOf(geoOf(tubeVox([[-23, 13], [-25, 20], [-22, 25], [-19.5, 24]], 2.6, '#3c6fd8', '#6f9cf5'), { jitter: 0.03 })); bl.position.z = -2; scene.add(bl);
  const vc = objOf(geoOf(tubeVox([[-8, 10], [-6, 17], [-6, 22]], 2.4, '#2f58b8', '#5f8fe8'), { jitter: 0.03 })); vc.position.z = -2.5; scene.add(vc);
  // aorta + pipe (glass tube over a dark-red core so red cells read inside it)
  const pipeP = PATH.slice(0, PATH.length).map((p) => [p[0], p[1]]);
  const pipeG = objOf(geoOf(tubeVox(pipeP, 3.4, '#8aa2f0', '#b4c6ff'), { jitter: 0.02 }), pipeGlass, false); scene.add(pipeG);
  const core = objOf(geoOf(tubeVox(pipeP, 2.4, '#8c1030', '#8c1030', true), { jitter: 0.02 }), glowMat, false); core.position.z = -0.4; scene.add(core);
  // spout (solid nozzle) + pipe flanges
  { const v = new Vox(); for (let y = 0; y <= 4; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (x * x + z * z <= 11) v.set(x, y, z, y === 0 ? '#aeb8d8' : '#8a96bc'); const sp = objOf(geoOf(v, { jitter: 0.02 })); sp.position.set(SPX, JUG_TOP + 3, 0); scene.add(sp);
    const fl = new Vox(); fl.box(-1, -4, -4, 1, 4, 4, '#c9d3f0'); for (const x of [-12, SPX - 12]) { const f = objOf(geoOf(fl, { jitter: 0.02 })); f.position.set(x, PIPE_Y, 0); f.scale.set(1, 1.25, 0.8); scene.add(f); } }
  // belt + stand
  const beltV = new Vox(); for (let x = -64; x <= 64; x++) for (let z = -6; z <= 6; z++) for (let y = 0; y < 3; y++) beltV.set(x, y, z, y === 2 ? (((x % 6) + 6) % 6 < 3 ? '#4a5380' : '#3b4370') : '#2a3158');
  const belt = objOf(geoOf(beltV, { jitter: 0.02 })); belt.position.set(0, BELT_Y - 2.5, 0); scene.add(belt);
  { const st = new Vox(); st.box(-70, 0, -6, 70, 9, 6, '#1b2148'); st.box(-70, 9, -6, 70, 9, 6, '#262e5a'); const s = objOf(geoOf(st, { jitter: 0 })); s.position.set(0, BELT_Y - 14, 0); scene.add(s); }
  // jugs (pool of 4)
  const JG = jugVox(); const jgS = geoOf(JG.shell, { jitter: 0.02 }), jgO = geoOf(JG.solid, { jitter: 0.02 });
  const fillGeo = new THREE.BoxGeometry(1, 1, 1); disposables.push(fillGeo);
  const bloodMat = new THREE.MeshBasicMaterial({ color: '#b00a20', toneMapped: false }); disposables.push(bloodMat);
  const topMat = new THREE.MeshBasicMaterial({ color: '#ff5468', toneMapped: false }); disposables.push(topMat);
  const jugs = Array.from({ length: 4 }, () => { const g = new THREE.Group(); const sh = new THREE.Mesh(jgS.solid, glassMat); const so = new THREE.Mesh(jgO.solid, solidMat); so.castShadow = true; so.receiveShadow = true;
    const fill = new THREE.Mesh(fillGeo, bloodMat); fill.castShadow = false; const top = new THREE.Mesh(fillGeo, topMat); g.add(fill, top, so, sh); g.scale.setScalar(JS); scene.add(g); return { g, fill, top }; });
  // blood stream + flowing cells (instanced)
  const streamMat = new THREE.MeshBasicMaterial({ color: '#d40f2a', toneMapped: false }); disposables.push(streamMat);
  const stream = new THREE.Mesh(fillGeo, streamMat); scene.add(stream);
  const NB = 8, PER = lite ? 4 : 6; const NC = NB * PER; const cellG = geoOf(cellVox(), { jitter: 0 });
  const cells = new THREE.InstancedMesh(cellG.solid, glowMat, NC); cells.frustumCulled = false; scene.add(cells);
  const BEAT0 = 0.22, BEATDT = 0.42, SPEED = 36; const dummy = new THREE.Object3D(); const pp = [0, 0];

  // light: warm key, cool rim
  scene.add(new THREE.HemisphereLight('#9fb4f0', '#2a2050', 0.95));
  const key = new THREE.DirectionalLight('#fff0dc', 3.1); key.position.set(-45, 70, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7fa4ff', 0.9); rim.position.set(50, 30, -30); scene.add(rim);
  const heartLight = new THREE.PointLight('#ff5a70', 0, 90); heartLight.position.set(HC.x + 6, HC.y + 2, 24); scene.add(heartLight);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400); cam.position.set(0, 0, 400); cam.lookAt(0, 0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const beatPulse = (t) => { // lub-dub: two quick thumps per beat
    if (t < BEAT0) return 0; const ph = ((t - BEAT0) % BEATDT); return Math.exp(-ph * 16) * 1 + 0.55 * Math.exp(-Math.max(0, ph - 0.14) * 18) * (ph > 0.14 ? 1 : 0); };
  function update(t) {
    const cf = cntAt(t), cnt = Math.round(cf); const u = uAt(t); const n = Math.floor(u + 1e-9), r = u - n;
    const fill = clamp01(r / 0.7), move = smooth(clamp01((r - 0.7) / 0.3)); const travel = n + move;
    const pu = beatPulse(t); heartG.scale.setScalar(1.12 + 0.08 * Math.min(1.2, pu)); halo.material.opacity = 0.26 + 0.28 * Math.min(1, pu); heartLight.intensity = 1.5 * Math.min(1, pu) * 120;
    belt.position.x = ((travel * SPACE) % 6) * 1;
    const valve = to > from ? (1 - smooth(seg(t, c1 + 0.05, c1 + 0.3))) * (r > 0.7 && r < 0.9999 ? 0 : 1) * smooth(seg(t, c0 - 0.1, c0 + 0.1)) : 0;
    // jugs
    jugs.forEach((j) => { j.g.visible = false; });
    for (let i = n - 1; i <= n + 2; i++) { const j = jugs[((i % 4) + 4) % 4]; const x = SPX - (i - travel) * SPACE; j.g.visible = true; j.g.position.set(x, BELT_Y + 0.5, 0);
      const f = i < n ? 1 : i === n ? fill : 0; const body = 10.4; const h = Math.max(0.001, f * body); j.fill.visible = f > 0.002; j.top.visible = f > 0.002;
      j.fill.scale.set(7.0, h, 5.0); j.fill.position.set(0, 1.2 + h / 2, 0); j.top.scale.set(7.0, 0.25, 5.0); j.top.position.set(0, 1.2 + h, 0); }
    // stream from spout into the open neck
    { const topY = JUG_TOP + 3; const w = 2.8 * valve; const bottom = JUG_TOP - 1; stream.visible = valve > 0.02; stream.scale.set(w * (0.85 + 0.15 * Math.sin(t * 40)), topY - bottom, w * 0.9); stream.position.set(SPX, (topY + bottom) / 2, 0.3); }
    // cells riding the beat pulses
    let ci = 0; for (let b = 0; b < NB; b++) { const tb = BEAT0 + b * BEATDT; for (let k = 0; k < PER; k++) { const s = (t - tb - k * 0.05) * SPEED + 2; const on = s > 0 && s < PLEN - 2 && t >= tb;
      if (on) { pathAt(s, pp); const jx = (hash3(b, k, 1) - 0.5) * 1.6, jy = (hash3(b, k, 2) - 0.5) * 1.6; const horiz = Math.abs(pp[1] - PIPE_Y) < 0.5; dummy.position.set(pp[0] + (horiz ? 0 : jx), pp[1] + (horiz ? jy : 0), 0.2 + (hash3(b, k, 3) - 0.5) * 1.5); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1.9); }
      else { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.0001); }
      dummy.updateMatrix(); cells.setMatrixAt(ci++, dummy.matrix); } }
    cells.instanceMatrix.needsUpdate = true;
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); cells.dispose(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
