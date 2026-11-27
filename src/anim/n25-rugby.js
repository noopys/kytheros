// Nov 25 (Kytheros Day 16) answer animation: "Rugby" (How many players per team are on the field in rugby union?).
// Night match under floodlights. Red-and-white HOOPED players sprint onto the pitch, one per count, and scatter across it
// (a Halton scatter, so no number ever looks like a "full team"). The first player is the kicker: on the guess he swings,
// the oval ball sails through the H-shaped posts and the whole squad throws its arms up. Count UP from 0, stops on the guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const backOut = (k, c1 = 1.9) => { const c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
export const UNIT = 'PLAYERS';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.5, c1: 2.55, outStart: 3.32 };
const MAXN = 60;
const RUN = 0.5;           // seconds a player spends sprinting in

// ---------------- voxel models (all inside this file) ----------------
const C = { red: '#e8403a', redD: '#c42f2c', white: '#f6f2e8', navy: '#1b2a5c', skin: '#e9b48a', skinD: '#d89a70', boot: '#14141c', ink: '#14141c' };
const HAIRS = ['#4a3020', '#e0b050', '#1a1612', '#b4501e'];
const hoop = (y, a = 2) => (Math.floor(y / a) % 2 ? C.white : C.red);
// player faces +x. Body parts are separate so instancing can swing them. Origin (0,0,0) = feet-level centre of that part's pivot.
function torsoVox(hair) {
  const v = new Vox();
  v.box(-2, 5, -2, 1, 6, 2, C.navy);                                  // shorts
  v.box(-2, 7, -2, 1, 11, 2, (x, y) => hoop(y));                      // hooped jersey (5 wide, 5 tall)
  v.box(-1, 11, -1, 1, 11, 1, C.white);                               // collar
  v.box(-1, 12, -1, 1, 15, 1, C.skin);                                // head, 3x4x3 (face on +x)
  v.box(0, 12, -1, 2, 12, 1, C.skin); v.box(0, 13, -1, 2, 14, 1, C.skin);   // chunky face / jaw forward
  v.set(2, 14, -1, C.ink); v.set(2, 14, 1, C.ink);                    // eyes (front, both visible at 3/4)
  v.set(2, 12, 0, C.skinD);                                           // nose-ish
  v.box(-1, 16, -1, 1, 16, 1, hair); v.box(-1, 15, -1, -1, 15, 1, hair); v.box(-1, 14, -1, -1, 14, 1, hair); v.box(0, 15, -1, 1, 15, -1, hair); v.box(0, 15, 1, 1, 15, 1, hair);
  return v;
}
function legVox() { const v = new Vox(); // pivot at the hip (0,0,0) hanging down to -5
  v.box(0, -1, 0, 1, -1, 0, C.skin); v.box(0, -2, 0, 1, -3, 0, (x, y) => (y === -2 ? C.white : C.red)); v.box(0, -3, 0, 1, -3, 0, C.red);
  v.box(0, -4, 0, 1, -4, 0, C.white); v.box(0, -5, 0, 2, -5, 0, C.boot); v.set(0, 0, 0, C.navy); v.set(1, 0, 0, C.navy);
  return v; }
function armVox() { const v = new Vox(); // pivot at the shoulder (0,0,0) hanging down to -5
  v.box(0, 0, 0, 0, -2, 0, (x, y) => hoop(y + 20)); v.box(0, -3, 0, 0, -4, 0, C.skin); v.set(0, -5, 0, C.skinD); return v; }
function ballVox() { const v = new Vox(); const a = 3.1, b = 1.8; // oval, long axis x
  for (let x = -4; x <= 4; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { if ((x / a) ** 2 + (y / b) ** 2 + (z / b) ** 2 <= 1.05) v.set(x, y, z, Math.abs(x) === 2 ? C.white : '#8a4a22'); }
  v.set(0, 2, 0, C.white); v.set(1, 2, 0, C.white); v.set(-1, 2, 0, C.white); return v; }
function postsVox() { const v = new Vox(); const sep = 7, bar = 12, top = 38; // H plane in local x-y, centred on x=0, width along z
  for (const s of [-sep, sep]) { v.box(-1, 0, s - 1, 0, top, s, C.white); v.box(-1, top, s - 1, 0, top, s, '#ffcf5a'); for (let y = 0; y < 6; y++) v.box(-1, y, s - 1, 0, y, s, y % 2 ? C.red : C.white); } // padded base
  v.box(-1, bar, -sep, 0, bar, sep, C.white); v.box(-1, bar + 1, -sep, -1, bar + 1, sep, C.white);
  for (const s of [-sep, sep]) { v.set(-1, top + 1, s, '#ffcf5a'); } return v; }
function standVox(len, seed) { const v = new Vox(); // stepped crowd stand, front faces +z
  for (let r = 0; r < 7; r++) for (let x = 0; x < len; x++) { const y = r * 2, z = -r * 2; const h = hash3(x, r, seed);
    v.box(x, y, z, x, y + 1, z - 1, '#2a3366');
    if (h > 0.28) { const col = h > 0.9 ? C.red : h > 0.82 ? C.white : h > 0.7 ? '#ffcf5a' : h > 0.5 ? '#6f86d8' : '#3a4a8c'; v.set(x, y + 2, z, col); if (h > 0.55) v.set(x, y + 3, z, hash3(x, r, 9) > 0.5 ? '#c8906a' : '#4a3020'); } }
  return v; }
function boardVox(len) { const v = new Vox(); for (let x = 0; x < len; x++) { const c = [C.red, C.white, '#3b82f6', '#ffcf5a'][Math.floor(x / 6) % 4]; v.box(x, 0, 0, x, 2, 0, c); v.set(x, 0, 0, '#10163a'); } return v; }
function towerVox() { const v = new Vox(); v.box(0, 0, 0, 1, 70, 1, '#3a4170'); for (let y = 0; y < 70; y += 6) v.box(-1, y, 0, 2, y, 0, '#4a528a');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) v.box(-5 + c * 3, 71 + r * 2, 0, -4 + c * 3, 72 + r * 2, 0, '#fff6d0', true); v.box(-5, 70, -1, 6, 70, 1, '#2a3060'); return v; }

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export function createScene({ canvas, W, H, from = 0, to = 9, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const n = to;
  const c0 = TL.c0, c1 = n <= 3 ? 1.4 + 0.4 * Math.max(0, n - 1) : TL.c1;
  const tfs0 = c1; // kick moment
  const PC = n <= 8 ? 1 : n <= 24 ? 1.25 : 1.6;
  const easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const te = Array.from({ length: n }, (_, i) => (n === 1 ? c1 : (n <= 3 ? 0.9 : c0) + easeInv(i / Math.max(1, n - 1)) * (c1 - (n <= 3 ? 0.9 : c0))));    // arrival times
  if (n) te[n - 1] = c1;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const geoOf = (vox, scale = 1) => { const { solid, glow } = mesh(vox, { scale, jitter: 0.05 }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };

  // ---------- sky + stadium backdrop (screen-aligned) ----------
  const VW = 88; const FLOORY = -30;
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#02041a'], [0.45, '#070b40'], [0.7, '#121a66'], [0.88, '#2c2478'], [1, '#6a2f80']];
    for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; } const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB();
      d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyPlane.position.set(0, 40, -170); bg.add(skyPlane); disposables.push(skyPlane.geometry, skyPlane.material);
  { const sv = new Vox(); for (let i = 0; i < 70; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 220), y = Math.round(-6 + hash3(i, 2, 2) * 110); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 6 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x - 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); sv.set(x, y - 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -160); so.scale.setScalar(0.8); bg.add(so); }

  // ---------- the pitch (a group yawed so the kick flies toward the camera-right) ----------
  const field = new THREE.Group(); field.rotation.y = -0.62; field.position.set(-4, FLOORY, -6); scene.add(field);
  // turf: mown stripes across the length, white lines
  { const v = new Vox(); const X0 = -110, X1 = 150, Z0 = -46, Z1 = 100; const GX = 34;
    for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const stripe = Math.floor((x + 200) / 7) % 2; const h = hash3(x, z, 5);
      let c = stripe ? '#2f9a3e' : '#278a37'; if (x > GX) c = stripe ? '#237a35' : '#1e6c30'; c = h > 0.86 ? '#3aac48' : h < 0.1 ? '#22772f' : c;
      if (x === GX || x === GX - 22 || x === GX - 44 || x === GX + 11 || z === Z0 + 2 || (z === 0 && (x % 4 === 0) && false)) c = '#e9f2e0';
      v.set(x, -1, z, c); }
    const turf = toObject(v, { jitter: 0.03, castShadow: false }); turf.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); field.add(turf); }
  // ad boards and the stand behind the far touchline, floodlights
  { const board = toObject(boardVox(150), { jitter: 0.02, castShadow: true }); board.position.set(-75, 0, -46); field.add(board);
    const stand = toObject(standVox(160, 3), { jitter: 0.04, castShadow: false }); stand.position.set(-85, 0, -50); field.add(stand);
    const tw = (x, z) => { const o = toObject(towerVox(), { jitter: 0.02, castShadow: false }, { solid: solidMat, glow: glowMat }); o.position.set(x, 0, z); field.add(o);
      const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#fff2b8', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); h.scale.set(70, 70, 1); h.position.set(x, 73, z + 3); h.rotation.y = 0.62; field.add(h); disposables.push(h.geometry, h.material); };
    tw(-56, -62); tw(36, -62); }
  // posts
  const POSTX = 34; const posts = toObject(postsVox(), { jitter: 0.03 }, { solid: solidMat, glow: glowMat }); posts.rotation.y = Math.PI / 2; posts.position.set(POSTX + 2, 0, 0); posts.scale.setScalar(1); field.add(posts);
  // ball + kicker's tee
  const ballG = geoOf(ballVox(), 1.05); const ball = new THREE.Mesh(ballG.solid, solidMat); ball.castShadow = true; field.add(ball);
  const tee = toObject((() => { const v = new Vox(); v.box(0, 0, 0, 0, 0, 0, '#ffcf5a'); v.box(-1, -1, -1, 1, -1, 1, '#e7e1c8'); return v; })(), { jitter: 0 }); field.add(tee);
  const KICK = new THREE.Vector3(-9, 0, 2);       // kicker stands here (field space), tee one stride ahead
  const TEE = new THREE.Vector3(-3, 1.4, 1.2);

  // ---------- players (instanced parts, one pose per frame) ----------
  const PS = 0.92;                                  // player scale
  const tG = HAIRS.map((h) => geoOf(torsoVox(h), PS)); const lG = geoOf(legVox(), PS); const aG = geoOf(armVox(), PS);
  const slots = []; { // slot 0 = kicker; the rest a Halton scatter over the pitch
    slots.push({ x: KICK.x, z: KICK.z, hair: 0 });
    const XA = -32, XB = 30, ZA = -26, ZB = 44;
    for (let i = 0; slots.length < Math.max(1, n); i++) { const x = XA + halton(i + 3, 2) * (XB - XA), z = ZA + halton(i + 3, 3) * (ZB - ZA); if (Math.hypot(x - KICK.x, z - KICK.z) < 7 || (slots.length < 34 && x > -14 && Math.abs(z - 1) < 9)) continue; slots.push({ x, z, hair: slots.length % 4 }); }
    slots.forEach((s, i) => { s.ph = hash3(i, 7, 7) * 6.28; s.run = 26 + hash3(i, 1, 2) * 10; s.y0 = (hash3(i, 3, 3) - 0.5) * 0; }); }
  const parts = { torso: [], legA: null, legB: null, armA: null, armB: null };
  const cnts = [0, 0, 0, 0]; slots.slice(0, n).forEach((s) => { s.v = s.hair; s.idx = cnts[s.hair]++; });
  const mk = (g, c) => { const m = new THREE.InstancedMesh(g.solid, solidMat, Math.max(1, c)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = Math.max(1, c); field.add(m); return m; };
  const torsoM = tG.map((g, k) => mk(g, cnts[k])); const legAM = mk(lG, n), legBM = mk(lG, n), armAM = mk(aG, n), armBM = mk(aG, n);
  const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  const root = new THREE.Object3D(), part = new THREE.Object3D(); root.rotation.order = 'YZX'; const mtx = new THREE.Matrix4();
  const hide = () => { torsoM.forEach((m) => { for (let i = 0; i < m.count; i++) m.setMatrixAt(i, zeroM); }); for (const m of [legAM, legBM, armAM, armBM]) for (let i = 0; i < m.count; i++) m.setMatrixAt(i, zeroM); };
  const put = (m, i, rx, ry, rz, px, py, pz, sw) => { part.position.set(px, py, pz); part.rotation.set(0, 0, sw); part.updateMatrix(); mtx.multiplyMatrices(root.matrix, part.matrix); m.setMatrixAt(i, mtx); };
  // pose a player: world pos (field space), run amount 0..1 (leg swing), phase, arms up 0..1, hop, kick
  function pose(s, i, px, pz, runAmt, ph, up, hop, kickK) {
    const bounce = Math.abs(Math.sin(ph)) * (0.9 * runAmt + 0.25) * PS + hop;
    root.position.set(px, bounce + 0.0, pz); root.rotation.set(0, 0, -0.18 * runAmt); root.scale.setScalar(1); root.updateMatrix();
    const sw = Math.sin(ph) * (0.25 + 0.9 * runAmt);
    const hipY = 5 * PS, shY = 11 * PS, off = 0.5 * PS;
    const legSwA = i === 0 && kickK > -9 ? kickK : sw;
    put(torsoM[s.v], s.idx, 0, 0, 0, 0, 0, 0, 0);
    put(legAM, i, 0, 0, 0, -0.5 * PS, hipY, 1.0 * PS, legSwA); put(legBM, i, 0, 0, 0, -0.5 * PS, hipY, -1.0 * PS, -sw);
    const armUp = up * 2.9; put(armAM, i, 0, 0, 0, 0 * PS, shY, 2.6 * PS, -sw * 0.9 + armUp * (1 - 0)); put(armBM, i, 0, 0, 0, 0 * PS, shY, -2.6 * PS, sw * 0.9 + armUp);
  }

  // ---------- fx: tracer glow behind the ball + sparkles ----------
  const pxPerUnit = H / (VW / aspect);
  const NF = 40; const flashG = new THREE.BufferGeometry(); flashG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3)); flashG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3));
  const flashM = new THREE.PointsMaterial({ size: 6 * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flashG, flashM); flash.frustumCulled = false; ov.add(flash); disposables.push(flashG, flashM);
  const NS = 36; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fffbe0', toneMapped: false }), NS); spk.frustumCulled = false; ov.add(spk); disposables.push(spk.geometry, spk.material);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#9fb0ff', '#1f3a2a', 0.65));
  const key = new THREE.DirectionalLight('#fff0cc', 2.1); key.position.set(-50, 100, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#8fa8ff', 1.4); rim.position.set(60, 40, -60); scene.add(rim);

  // ---------- camera ----------
  const hh = VW / aspect / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.5, 1).normalize(); const target = new THREE.Vector3(2, -22, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(3 + 1.5 * k, -13, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.1 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ball flight: tee -> through the posts' middle above the crossbar, then on into the in-goal
  const GOAL = new THREE.Vector3(POSTX + 2, 21, 0);
  const T_KICK = c1 + 0.04, T_FLY = 0.62;
  const ballAt = (t, out) => { const k = (t - T_KICK) / T_FLY; if (k <= 0) return out.copy(TEE);
    if (k <= 1) { out.lerpVectors(TEE, GOAL, k); out.y += 11 * Math.sin(Math.PI * k) * (1 - 0.15 * k); return out; }
    const e = k - 1; out.set(GOAL.x + e * 40, GOAL.y - 11 * e * 1.0 + 4 * e * (1 - e), GOAL.z + e * 6); return out; };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), bpos = new THREE.Vector3(), prev = new THREE.Vector3();
  const spkD = new THREE.Object3D(); const fP = flashG.attributes.position, fC = flashG.attributes.color;
  const toWorld = (v, out) => out.copy(v).applyMatrix4(field.matrixWorld);
  function update(t) {
    place(t); field.updateMatrixWorld(true);
    hide();
    const ts = t - c1;
    let cnt = 0; for (let i = 0; i < n; i++) if (t >= te[i]) cnt = i + 1;
    const cheerK = seg(t, T_KICK + T_FLY * 0.7, T_KICK + T_FLY * 0.7 + 0.25);
    for (let i = 0; i < n; i++) { const s = slots[i]; const k = (t - (te[i] - RUN)) / RUN;
      if (k <= 0) continue;
      const kk = clamp01(k); const e = easeOutCubic(kk);
      let px = s.x - s.run * (1 - e), runAmt = 1 - 0.8 * smooth(clamp01((kk - 0.75) / 0.25)); if (kk >= 1) { px = s.x; runAmt = 0; }
      let ph = t * (kk >= 1 ? 7 : 20) + s.ph;
      let kickK = -9;
      if (i === 0) { px = kk >= 1 ? s.x : px; const a = t - (c1 - 0.14); if (a > 0) { kickK = a < 0.16 ? -0.9 * smooth(a / 0.16) : 1.5 * smooth((a - 0.16) / 0.1) * (1 - smooth(seg(a, 0.34, 0.7))) - 0.9 * (1 - smooth((a - 0.16) / 0.1)); } else kickK = -9; if (kk >= 1) ph = 0; }
      const hop = cheerK > 0 ? Math.abs(Math.sin((t - T_KICK) * 11 + s.ph)) * 2.4 * cheerK * (1 - 0.5 * seg(t, 3.25, 3.6)) : 0;
      const arrivalHop = kk >= 1 && t - te[i] < 0.14 ? Math.sin((t - te[i]) / 0.14 * Math.PI) * 0.9 : 0;
      pose(s, i, px, s.z, runAmt, ph, cheerK, hop + arrivalHop, kickK); }
    torsoM.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); for (const m of [legAM, legBM, armAM, armBM]) m.instanceMatrix.needsUpdate = true;
    // ball
    ballAt(t, bpos); ball.position.copy(bpos);
    const kfl = t - T_KICK; ball.rotation.set(0, 0, kfl > 0 ? -kfl * 16 : 0.0); if (kfl <= 0) ball.rotation.set(0, 0, 0.55); ball.rotation.y = 0;
    ball.visible = true; tee.position.set(TEE.x, TEE.y - 1.1, TEE.z); tee.visible = kfl < 0.02;
    // fx
    for (let i = 0; i < NF; i++) { fP.setXYZ(i, 0, 0, 0); fC.setXYZ(i, 0, 0, 0); } let fi = 0;
    if (kfl > 0) for (let j = 0; j < 10; j++) { const tt = t - j * 0.018; if (tt < T_KICK) break; ballAt(tt, prev); toWorld(prev, tmp2); const a = 0.55 * (1 - j / 10) ** 1.6 * (1 - seg(t, 3.3, 3.5)); fP.setXYZ(fi, tmp2.x, tmp2.y, tmp2.z + 2); fC.setXYZ(fi, 1.0 * a, 0.95 * a, 0.75 * a); fi++; }
    // arrival puffs of dust sparkle at the foot of each arriving player
    for (let i = Math.max(0, cnt - 8); i < cnt && fi < NF; i++) { const b = t - te[i]; if (b < 0 || b > 0.26) continue; const s = slots[i]; tmp.set(s.x, 1.0, s.z); toWorld(tmp, tmp2); const a = (1 - b / 0.26) ** 1.5 * 0.6; fP.setXYZ(fi, tmp2.x, tmp2.y + 3, tmp2.z + 3); fC.setXYZ(fi, 0.9 * a, 1.0 * a, 0.8 * a); fi++; }
    // through-the-posts burst
    const burst = t - (T_KICK + T_FLY);
    for (let i = 0; i < NS; i++) { const on = burst > 0 && burst < 0.5; if (on) { const a = i * 2.399 + 0.5; const r = 3 + 14 * (1 - Math.exp(-5 * burst)) * (0.5 + 0.5 * hash3(i, 1, 1)); tmp.set(GOAL.x - 1, GOAL.y, GOAL.z); toWorld(tmp, tmp2);
      spkD.position.set(tmp2.x + Math.cos(a) * r * 0.9, tmp2.y + Math.sin(a) * r, tmp2.z + 3); spkD.rotation.set(0, 0, Math.PI / 4); spkD.scale.setScalar(1.4 * (1 - burst / 0.5) * (i % 3 === 0 ? 1.4 : 1)); } else spkD.scale.setScalar(0); spkD.updateMatrix(); spk.setMatrixAt(i, spkD.matrix); }
    spk.instanceMatrix.needsUpdate = true; fP.needsUpdate = fC.needsUpdate = true;
    return { count: Math.min(to, cnt), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
