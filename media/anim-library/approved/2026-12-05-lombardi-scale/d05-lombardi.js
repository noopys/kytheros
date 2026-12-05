// Dec 5 (Kytheros Day 26) Q2 answer animation: "Lombardi on the scale" (How many pounds does the Vince Lombardi Trophy weigh?).
// A chrome-silver Vince Lombardi Trophy (tilted regulation football with laces, flared collar, tapering three-lobed pedestal) drops onto an
// old-school dial scale. The needle sweeps from zero as the gold count climbs (needle = count / guess, so it finishes in the same place for any
// guess and hints nothing about the real weight); the plate sinks and the springs squeeze. At the guess the needle overshoots and wobbles,
// the trophy glints and Super Bowl confetti rains in. Count UP from 0; plays for any guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'LB';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- models ----------------
// Trophy: local y up, origin at the plinth bottom, centred on x/z = 0.
const TH = 0.5;   // ball tilt (rad, leans right)
const BA = 13, BB = 8.2;           // ball half-length, max radius
const STEM_TOP = 19;               // stem top (ball sits on it)
const BC = [Math.sin(TH) * (BA - 3), STEM_TOP + Math.cos(TH) * (BA - 3), 0];   // ball centre
const AX = [Math.sin(TH), Math.cos(TH), 0];
function trophyBaseVox() {
  const v = new Vox(); const S0 = '#f4f7fc', S1 = '#d6dde9', S2 = '#aebbd2', S3 = '#7f8da8';
  // three-lobed pedestal, concave flare, tapering to the stem
  for (let y = 0; y <= STEM_TOP; y++) {
    const R = y < 2 ? 9.8 : y < 12 ? 3.0 + 6.4 * Math.exp(-(y - 2) / 3.4) : y < 17 ? 2.4 : y < 19 ? 3.8 : 2.8;
    const lobe = y < 12 ? 0.2 : 0; const ri = Math.ceil(R + 1);
    for (let x = -ri; x <= ri; x++) for (let z = -ri; z <= ri; z++) {
      const phi = Math.atan2(z, x); const rr = R * (1 - lobe + lobe * Math.cos(3 * phi - Math.PI / 2)); const d = Math.hypot(x, z);
      if (d > rr + 0.2) continue;
      const shade = (x * 0.55 + z * 0.8) / (rr + 1);
      v.set(x, y, z, y < 2 ? S3 : shade > 0.5 ? S0 : shade > 0.05 ? S1 : shade > -0.45 ? S2 : S3); } }
  // dark plaque band on the front of the base
  for (let x = -3; x <= 3; x++) for (let y = 4; y <= 6; y++) { for (let z = 9; z >= 0; z--) if (v.has(x, y, z)) { v.set(x, y, z, '#56627a'); break; } }
  return v;
}
function ballVox() {
  const v = new Vox(); const a = BA, b = BB; const R = Math.ceil(a + 2);
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const al = x * AX[0] + y * AX[1]; const px = x - al * AX[0], py = y - al * AX[1], pz = z; const pr = Math.hypot(px, py, pz);
    const s = Math.abs(al) / a; if (s > 1) continue; const rmax = b * Math.pow(1 - Math.pow(s, 1.7), 0.8);
    if (pr > rmax) continue;
    const nx = px, ny = py, nz = pz; const nl = Math.hypot(nx, ny, nz) || 1;
    const l = (nx * -0.5 + ny * 0.55 + nz * 0.67) / nl;
    v.set(x, y, z, l > 0.82 ? '#ffffff' : l > 0.55 ? '#f0f4fa' : l > 0.2 ? '#d5dcea' : l > -0.2 ? '#b0bdd4' : '#8493b0'); }
  const top = (x, y) => { for (let z = R; z >= -R; z--) if (v.has(x, y, z)) return z; return null; };
  // laces: dark seam down the front of the ball with raised bright cross bars
  for (let k = -4; k <= 4; k++) {
    const al = k * 1.7 + 1.5; const cx = AX[0] * al, cy = AX[1] * al;
    for (let m = -2; m <= 2; m++) { const px = Math.round(cx + Math.cos(TH) * m), py = Math.round(cy - Math.sin(TH) * m); const z = top(px, py); if (z == null) continue; if (Math.abs(m) === 2) v.set(px, py, z, '#4a5774'); else { v.set(px, py, z + 1, '#ffffff'); v.set(px, py, z, '#8591ad'); } }
  }
  for (let al = -5.4; al <= 8.4; al += 0.5) { const px = Math.round(AX[0] * al), py = Math.round(AX[1] * al); const z = top(px, py); if (z != null && !v.get(px, py, z + 1)) v.set(px, py, z, '#46526c'); }
  return v;
}
function bodyVox() {   // old dial scale: cream cabinet with rounded corners, chrome platter, dial with ticks
  const v = new Vox(); const C1 = '#ece4cf', C2 = '#d8cfb6', C3 = '#b8ae93', CHR = '#d0d6e0', CHRD = '#98a1b0';
  const rx = 16, rz = 9;
  for (let y = -17; y <= -3; y++) for (let x = -rx; x <= rx; x++) for (let z = -rz; z <= rz; z++) {
    const dx = Math.max(0, Math.abs(x) - (rx - 3)), dz = Math.max(0, Math.abs(z) - (rz - 3)); if (dx * dx + dz * dz > 9.5) continue;
    v.set(x, y, z, y <= -16 ? C3 : y >= -4 ? C2 : (x + z * 0.6) > 6 ? C2 : C1); }
  // red trim band at the top of the cabinet
  for (let x = -rx; x <= rx; x++) for (let z = -rz; z <= rz; z++) { const dx = Math.max(0, Math.abs(x) - (rx - 3)), dz = Math.max(0, Math.abs(z) - (rz - 3)); if (dx * dx + dz * dz > 9.5) continue; if (v.has(x, -5, z)) v.set(x, -5, z, '#c8362f'); }
  // chrome platter (thin, wider) on a short neck
  for (let x = -14; x <= 14; x++) for (let z = -8; z <= 8; z++) { const dx = Math.max(0, Math.abs(x) - 11), dz = Math.max(0, Math.abs(z) - 5); if (dx * dx + dz * dz > 9.5) continue;
    v.set(x, -2, z, CHRD); v.set(x, -1, z, CHR); v.set(x, 0, z, (x + z) % 7 === 0 ? '#ffffff' : '#e7ecf3'); }
  // dial: recessed white face with chrome bezel on the front (+z) face
  const DX = 0, DY = -10, DZ = rz;
  for (let x = -8; x <= 8; x++) for (let y = DY - 8; y <= DY + 8; y++) { const r = Math.hypot(x - DX, y - DY); if (r > 7.6) continue;
    if (r > 6.5) { v.set(x, y, DZ, CHRD); v.set(x, y, DZ + 1, '#e6ebf2'); } else { v.set(x, y, DZ, '#fbfaf4'); } }
  // ticks (sweep -130..130 deg around 12 o'clock; bottom gap)
  const tick = (ang, r0, r1, c) => { for (let r = r0; r <= r1; r += 0.5) v.set(DX + Math.sin(ang) * r, DY + Math.cos(ang) * r, DZ + 0, c); };
  const N = 26; for (let i = 0; i <= N; i++) { const th = (-130 + 260 * i / N) * Math.PI / 180; const big = i % 5 === 0; tick(th, big ? 3.8 : 4.8, 5.8, big ? '#2a2d36' : '#7b7f8c'); }
  // red zone-less: small bright arc end markers
  v.box(-1, DY - 6, DZ, 1, DY - 6, DZ, '#7b7f8c');
  // feet
  for (const fx of [-13, 13]) for (const fz of [-6, 6]) v.box(fx - 1, -19, fz - 1, fx + 1, -18, fz + 1, '#3b3f4a');
  return v;
}
function needleVox() {   // points +y from the pivot
  const v = new Vox(); v.box(0, 1, 0, 0, 6, 0, '#e4352f'); v.box(0, 7, 0, 0, 7, 0, '#ff6b5e'); v.box(0, -3, 0, 0, 0, 0, '#b8261f'); v.box(-1, -3, 0, 1, -3, 0, '#b8261f'); v.box(-1, 0, 1, 1, 0, 1, '#222630'); v.set(0, 0, 2, '#4a4f5c'); return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const SC = 0.98, SWEEP = 130 * Math.PI / 180;
const CONF = ['#2f6bff', '#e5352f', '#ffd23a', '#e9eef7'];

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.9; pmrem.dispose(); disposables.push(envTex);
  const chromeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45, envMapIntensity: 1.7 }); disposables.push(chromeMat);
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.6 }); disposables.push(bodyMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.025, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.55], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#3a62d8', 0, 6, -40); const halo2 = mkHalo(70, '#ffd27a', 0, 18, -39); halo2.material.opacity = 0.0;
  // stadium floodlight bokeh behind (far, soft, small)
  const lights = [[-26, 26, '#ffe9b0'], [-10, 34, '#cfe0ff'], [12, 31, '#ffe9b0'], [28, 24, '#cfe0ff']].map(([x, y, c]) => mkHalo(11, c, x, y + hh * 0.2, -45));

  // scale + trophy
  const rig = new THREE.Group(); scene.add(rig);
  const scaleG = new THREE.Group(); rig.add(scaleG);
  const bodyObj = objOf(geoOf(bodyVox(), { scale: SC, center: [0, 0, 0] }), bodyMat); scaleG.add(bodyObj);
  const plate = new THREE.Group(); scaleG.add(plate);
  const trophy = new THREE.Group(); plate.add(trophy);
  const TCEN = [0, 0, 0];
  const base = objOf(geoOf(trophyBaseVox(), { scale: SC, center: TCEN, jitter: 0.02 }), chromeMat); base.position.y = 0.5 * SC; trophy.add(base);
  const ball = objOf(geoOf(ballVox(), { scale: SC, center: [0, 0, 0], jitter: 0.02 }), chromeMat); ball.position.set(BC[0] * SC, (BC[1] + 0.5) * SC, 0); trophy.add(ball);
  const needleG = geoOf(needleVox(), { scale: SC, center: [0, 0, 0], jitter: 0 });
  const needle = new THREE.Mesh(needleG.solid, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); disposables.push(needle.material);
  const DIAL = new THREE.Vector3(0, -10 * SC, 11.3 * SC); needle.position.copy(DIAL); scaleG.add(needle);
  // plate group sits at y=0 (platter top); the rest of the scale stays put, only the platter + trophy sink
  // sparkle plane on the ball (a moving specular "glint" sprite)
  const glintTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const dx = (x - m / 2 + 0.5) / (m / 2), dy = (y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - Math.hypot(dx, dy)) ** 2 + Math.max(0, 1 - Math.abs(dx) * 7) * Math.max(0, 1 - Math.abs(dy)) * 0.9 + Math.max(0, 1 - Math.abs(dy) * 7) * Math.max(0, 1 - Math.abs(dx)) * 0.9; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a)); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(glintTex);
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glintTex, color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(glint); disposables.push(glint.geometry, glint.material);

  // confetti (instanced thin cards), bounded
  const NC = lite ? 44 : 80;
  const confGeo = new THREE.BoxGeometry(1.7, 1.0, 0.12); const confMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(confGeo, confMat);
  const conf = new THREE.InstancedMesh(confGeo, confMat, NC); conf.frustumCulled = false; scene.add(conf);
  const cD = Array.from({ length: NC }, (_, i) => ({ x: (hash3(i, 1, 31) - 0.5) * (VW * 0.92), y: hh + 3 + hash3(i, 2, 31) * 12, vy: 26 + hash3(i, 3, 31) * 22, ph: hash3(i, 4, 31) * 6.28, sw: 1 + hash3(i, 5, 31) * 3, sp: 4 + hash3(i, 6, 31) * 8, cs: hash3(i, 7, 31) * 0.45, z: 6 + hash3(i, 8, 31) * 10, col: new THREE.Color(CONF[i % 4]) }));
  cD.forEach((p, i) => conf.setColorAt(i, p.col)); conf.instanceColor.needsUpdate = true;
  const dummy = new THREE.Object3D();

  // ---------- light: warm key, cool stadium rim ----------
  scene.add(new THREE.HemisphereLight('#b9c9ff', '#40384f', 0.9));
  const key = new THREE.DirectionalLight('#fff1da', 3.0); key.position.set(-35, 55, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight('#7fa6ff', 1.8); rimL.position.set(55, 25, -30); scene.add(rimL);
  const rimR = new THREE.DirectionalLight('#ffd08a', 1.0); rimR.position.set(-55, 20, -25); scene.add(rimR);
  const pop = new THREE.PointLight('#fff2cf', 0, 90, 1.6); pop.position.set(0, 24, 22); scene.add(pop);

  // sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const ov = new THREE.Scene();
  const NB = lite ? 36 : 64; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NB * 3), 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NB * 3), 3));
  const bm = new THREE.PointsMaterial({ size: 2.4 * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const burst = new THREE.Points(bg, bm); burst.frustumCulled = false; ov.add(burst); disposables.push(bg, bm);
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 12 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(['#fff2c0', '#ffd23a', '#ffffff', '#9ec2ff'][i % 4]) }));
  { const ca = bg.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.16, 0.2, 1).normalize(); const target = new THREE.Vector3(0, 8, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const needleAng = (f) => -(lerp(-SWEEP, SWEEP, f));   // rotation.z
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1;
    const kin = smooth(seg(t, 0, 0.3)); const done = to > from ? seg(t, c1 - 0.05, c1 + 0.35) : 0;
    // trophy drops onto the platter at the start, platter squashes; keeps sinking a little as the weight "registers"
    const fall = seg(t, 0.0, 0.26); const drop = (1 - fall * fall) * 7 * (1 - kin * 0.0);
    const hit = seg(t, 0.24, 0.5); const bounce = Math.sin(hit * Math.PI) * Math.exp(-3 * hit) * 0.0 + (t > 0.26 ? Math.exp(-9 * (t - 0.26)) * Math.sin((t - 0.26) * 34) * 0.55 : 0);
    const hop = ts > 0 ? Math.sin(Math.min(1, ts / 0.5) * Math.PI) * 4.2 * Math.exp(-1.5 * ts) * (to > from ? 1 : 0) : 0;
    const sink = 1.4 * lv * SC + bounce * SC;
    plate.position.y = -sink; trophy.position.y = drop * SC + hop * SC;
    trophy.rotation.y = 0.18 * Math.sin(t * 1.3) - 0.1 + 0.25 * Math.sin(Math.min(1, Math.max(0, ts) / 0.9) * Math.PI);
    rig.position.set(0, -8 + Math.sin(t * 2.0) * 0.18, 0); rig.rotation.y = 0.0; rig.scale.setScalar(lerp(0.93, 1, kin));
    // needle: sweeps from zero with the count; springy overshoot + wobble after landing; slight shake while the weight is rising
    const wob = ts > 0 && to > from ? Math.exp(-5.5 * ts) * Math.sin(ts * 21) * 0.075 : 0;
    const jit = to > from && lv > 0 && lv < 1 ? Math.sin(t * 61) * 0.008 : 0;
    needle.rotation.z = needleAng(Math.max(0, lv + wob / (2 * SWEEP) * 2) ) + jit;
    // lights: pop of warm light + moving glint on the ball when the count lands
    pop.intensity = to > from ? 90 * Math.exp(-6 * Math.max(0, ts)) * seg(t, c1 - 0.03, c1 + 0.02) : 0;
    halo2.material.opacity = 0.55 * Math.exp(-2.4 * Math.max(0, ts)) * seg(t, c1 - 0.03, c1 + 0.05) * (to > from ? 1 : 0);
    halo.material.opacity = 0.7 + 0.2 * lv;
    lights.forEach((h, i) => { h.material.opacity = 0.45 + 0.3 * Math.sin(t * 2 + i * 1.7) + 0.5 * Math.exp(-3 * Math.max(0, ts)) * (to > from && ts > 0 ? 1 : 0); });
    // glint travelling along the ball
    rig.updateMatrixWorld(true);
    const gk = seg(t, c1 - 0.05, c1 + 0.55); const gp = ball.localToWorld(new THREE.Vector3(lerp(-3, 5, gk) * SC * 0.6, lerp(-6, 7, gk) * SC, 6.4 * SC * (1 - 0.0)));
    glint.position.set(gp.x, gp.y, gp.z + 2); glint.material.opacity = to > from ? Math.sin(Math.min(1, gk) * Math.PI) * 0.95 * (gk > 0 && gk < 1 ? 1 : 0) : 0; glint.scale.setScalar(0.8 + 0.5 * Math.sin(gk * Math.PI));
    // confetti
    for (let i = 0; i < NC; i++) { const p = cD[i]; const u = t - (c1 - 0.05 + p.cs); const vis = u > 0 && to > from;
      dummy.position.set(p.x + Math.sin(u * p.sw + p.ph) * 3, p.y - p.vy * u, p.z); dummy.rotation.set(u * p.sp, u * p.sp * 0.7 + p.ph, u * p.sp * 0.5); dummy.scale.setScalar(vis ? 1 : 0.0001); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }
    conf.instanceMatrix.needsUpdate = true;
    // gold sparkle burst from the ball tip
    { const a = bg.attributes.position; const k0 = seg(t, c1 - 0.02, c1 + 0.8); const bp = ball.localToWorld(new THREE.Vector3(0, 8 * SC, 0)); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (4 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && to > from;
      a.setXYZ(i, vis ? bp.x + Math.cos(p.a) * r * 0.85 : -999, vis ? bp.y + Math.sin(p.a) * r * 0.85 - tt * tt * 4 : -999, 11); }); a.needsUpdate = true; bm.opacity = 0.9 * (1 - k0); }
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.33 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); conf.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
