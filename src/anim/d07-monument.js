// Dec 7 (Kytheros Day 28) Q6 answer animation: "Climb the Washington Monument" (How many steps lead up the inside of the Washington
// Monument to its observation level?)
// The Washington Monument as a cutaway: the white marble obelisk (with its famous colour change a third of the way up, the pyramidion and
// the aluminium tip), its ring of American flags on the grassy mound and the Reflecting Pool in front. Inside, switchback flights of iron
// stairs zigzag up the shaft and a little tourist (red shirt, ball cap) climbs them, one footstep per count tick, while the camera rises with
// him. The climb always ends at the observation level when the count reaches the guess (pace follows the count's progress, never the
// answer); then the windows light up, he waves, the camera pulls back to show the whole monument and a gold sparkle burst fires.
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
export const UNIT = 'STEPS';
export const UNIT1 = 'STEP';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 60;

const H = 112, PY = 13;                     // shaft height, pyramidion height
const RB = 8;                               // outer half-width (voxels) of the untapered shaft
const TAPER = (y) => lerp(1, 0.66, Math.max(0, Math.min(1, y / H)));   // applied to the meshed geometry, so the obelisk tapers smoothly
const hwAt = () => RB;
const WALL = 2, FL = 6;                      // wall thickness, rise per stair flight
const OBS = 104;                             // observation level floor
const M_LO = '#e6d9c0', M_LO_D = '#cdbfa4', M_HI = '#f3f0ea', M_HI_D = '#dcd8d0', COLOR_LINE = 30;

// ---------------- models (voxel units; y up, +z toward the camera) ----------------
function monumentVox() { const v = new Vox();
  for (let y = 0; y <= H; y++) { const hw = hwAt(y); const R = Math.round(hw); const lo = y < COLOR_LINE;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const inner = Math.abs(x) <= R - WALL && Math.abs(z) <= R - WALL; if (inner && y > 1 && y < OBS + 7) continue;
      // the cutaway: the camera-facing wall is open over the interior from the base to just under the top
      if (z > R - WALL - 0.5 && Math.abs(x) <= R - WALL && y > 2 && y < OBS + 6) continue;
      const block = (Math.floor(y / 2) + (Math.floor((x + z + 40) / 3))) % 2; const h = hash3(x, y, z); const edge = Math.abs(x) === R || Math.abs(z) === R;
      v.set(x, y, z, lo ? (block && h > 0.4 ? M_LO_D : M_LO) : (block && h > 0.5 ? M_HI_D : M_HI)); if (!edge) continue; }
    // cut edge trim (darker) so the cutaway reads as a section
    for (let x = -R; x <= R; x++) { if (Math.abs(x) <= R - WALL && y > 2 && y < OBS + 6) { const z = R - WALL; if (v.has(x, y, z - 1) || true) { } } } }
  // interior back wall a touch darker + lamps every few flights
  for (let y = 2; y < OBS + 6; y++) { const R = Math.round(hwAt(y)); const zb = -(R - WALL) - 1; for (let x = -(R - WALL); x <= R - WALL; x++) v.set(x, y, zb, y % 18 === 9 && x === 0 ? '#ffe7a8' : (hash3(x, y, 7) > 0.85 ? '#b8ab92' : '#c9bda5'), y % 18 === 9 && x === 0); }
  // switchback stairs on the back wall: treads 3 deep, rising one voxel per step, alternating direction each flight
  for (let y = 2; y < OBS; y++) { const R = Math.round(hwAt(y)) - WALL; const f = Math.floor((y - 2) / FL), k = ((y - 2) % FL) / (FL - 1); const x = Math.round(f % 2 ? lerp(R, -R, k) : lerp(-R, R, k)); const zb = -(R) ;
    for (let dz = 0; dz < 3; dz++) { v.set(x, y, zb + dz, '#3d4250'); v.set(x + (f % 2 ? -1 : 1), y, zb + dz, '#3d4250'); } v.set(x, y + 1, zb + 3, '#5a606e'); }
  // landing floors at the top + observation level floor
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const R = Math.round(hwAt(OBS)) - WALL; if (Math.abs(x) <= R && Math.abs(z) <= R) v.set(x, OBS, z, '#8a7f6c'); }
  // observation windows: two per face near the top (glow is driven by a separate mesh)
  // pyramidion + aluminium tip
  // (the pyramidion is a separate mesh, see pyramidionVox)
  return v; }
function pyramidionVox() { const v = new Vox(); for (let y = 0; y <= PY; y++) { const R = Math.round(RB * TAPER(H) * (1 - y / (PY + 0.8))); for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) v.set(x, y, z, (hash3(x, y, z) > 0.7 ? M_HI_D : M_HI)); }
  v.set(0, PY + 1, 0, '#c9d1dc'); v.set(0, PY + 2, 0, '#e8eef6'); return v; }
function windowsVox() { const v = new Vox(); const y0 = OBS + 2; const R = Math.round(hwAt(y0));
  for (const s of [-1, 1]) for (let dy = 0; dy <= 2; dy++) { v.set(R, y0 + dy, s * 2, '#ffe6a0', true); v.set(-R, y0 + dy, s * 2, '#ffe6a0', true); v.set(s * 2, y0 + dy, -R, '#ffe6a0', true); }
  return v; }
function groundVox() { const v = new Vox();
  for (let x = -110; x <= 110; x++) for (let z = -110; z <= 130; z++) { const d = Math.hypot(x, z); const mound = Math.max(0, 4 - d / 9); const top = Math.round(mound); const h = hash3(x, 4, z);
    const pool = Math.abs(x) <= 13 && z >= 50 && z <= 128; const path = (Math.abs(x) <= 2 && z > 12 && z < 50) || (d > 9.5 && d < 12) || (Math.abs(z - 40) <= 1 && Math.abs(x) < 100);
    for (let y = 0; y <= top; y++) v.set(x, y, z, y < top ? '#3f7a2c' : pool ? (h > 0.85 ? '#5b86b8' : '#3d6aa0') : path ? '#d8cfbc' : (h > 0.9 ? '#7cc24a' : (Math.floor((x + 200) / 8) + Math.floor((z + 200) / 8)) % 2 ? '#5fae38' : '#56a332'));
    if (pool && (Math.abs(x) === 13 || z === 50 || z === 128)) v.set(x, top, z, '#cfc6b2'); }
  return v; }
function flagsVox() { const v = new Vox(); const N = 50, RR = 21;
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; const x = Math.round(Math.cos(a) * RR), z = Math.round(Math.sin(a) * RR); if (v.has(x, 3, z)) continue; const base = Math.round(Math.max(0, 4 - Math.hypot(x, z) / 9));
    v.box(x, base, z, x, base + 6, z, '#e8eef6');
    // little flag flying east (+x): 3 x 2, blue canton
    for (let fx = 1; fx <= 3; fx++) for (let fy = 0; fy <= 1; fy++) v.set(x + fx, base + 5 + fy, z, fx === 1 && fy === 1 ? '#2a3f8f' : (fy ? '#f4f4f4' : '#c8202a')); }
  return v; }
function tourist() { const v = new Vox(); v.box(-1, 0, 0, -1, 2, 0, '#2a4f8f'); v.box(1, 0, 0, 1, 2, 0, '#2a4f8f'); v.box(-1, 3, -1, 1, 5, 0, '#e8343a'); v.box(-1, 6, -1, 1, 7, 0, '#f2c49a'); v.set(0, 6, 1, '#d9a57a');
  v.box(-1, 8, -1, 1, 8, 0, '#2a3f8f'); v.set(0, 8, 1, '#2a3f8f'); v.set(0, 8, 2, '#2a3f8f'); return v; }
function armV() { const v = new Vox(); v.box(0, -3, 0, 0, 0, 0, '#e8343a'); v.set(0, -3, 0, '#f2c49a'); return v; }
function capitolVox() { const v = new Vox(); v.box(-26, 0, 0, 26, 7, 4, '#eeeae2'); v.box(-8, 8, 0, 8, 10, 4, '#e6e1d6');
  for (let y = 11; y <= 22; y++) { const r = y < 14 ? 7 : 7 * Math.sqrt(Math.max(0, 1 - ((y - 14) / 9) ** 2)); for (let x = -8; x <= 8; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, (z - 2) * 1.2) <= r) v.set(x, y, z, y === 13 ? '#cfc8ba' : '#f4f1ea'); }
  v.box(0, 23, 2, 0, 25, 2, '#d8d2c4'); for (let x = -24; x <= 24; x += 3) v.box(x, 1, 5, x, 6, 5, '#d4cdbf'); return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.6 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const winMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(0.35, 0.35, 0.35) }); disposables.push(winMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}, gm = glowMat) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, gm)); return grp; };
  const glowTex = gradTex([[0, 0.6], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const dusk = mkHalo(220, '#ffc890', 10, 40, -90); dusk.material.opacity = 0.45;

  // set
  const ground = obj(groundVox(), mat, { cast: false, sky: 0.3 }); ground.position.set(0, -4, 0); scene.add(ground);
  const capitol = obj(capitolVox(), mat, { cast: false }); capitol.position.set(-70, -4, -100); capitol.scale.setScalar(0.5); scene.add(capitol);
  const taper = (grp) => { grp.traverse((o) => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const f = TAPER(a.getY(i)); a.setX(i, a.getX(i) * f); a.setZ(i, a.getZ(i) * f); } a.needsUpdate = true; o.geometry.computeBoundingSphere(); }); return grp; };
  const mon = taper(obj(monumentVox(), mat, { sky: 0.35 })); scene.add(mon);
  const pyr = obj(pyramidionVox(), mat); pyr.position.y = H + 0.5; scene.add(pyr);
  const wins = taper(obj(windowsVox(), mat, {}, winMat)); scene.add(wins);
  const winHalo = mkHalo(40, '#ffe2a0', 0, OBS + 3, 8); winHalo.material.opacity = 0;
  const flags = obj(flagsVox(), mat); flags.position.y = -4; scene.add(flags);
  // the tourist
  const man = new THREE.Group(); scene.add(man); const body = obj(tourist(), mat); man.add(body);
  const armR = new THREE.Group(); armR.position.set(2, 5, 0); man.add(armR); armR.add(obj(armV(), mat)); const armL = new THREE.Group(); armL.position.set(-2, 5, 0); man.add(armL); armL.add(obj(armV(), mat));
  // light: warm low sun from the left, cool sky fill
  scene.add(new THREE.HemisphereLight('#e8eeff', '#5a7a40', 0.85));
  const key = new THREE.DirectionalLight('#ffe8c8', 2.6); key.position.set(-60, 90, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 150, bottom: -40, near: 1, far: 400 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 40, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffc890', 1.3); rim.position.set(60, 40, -50); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a8c0ff', 0.6); fill.position.set(50, 20, 60); scene.add(fill);
  const shaftLight = new THREE.PointLight('#ffe0a0', 14, 26, 1.5); scene.add(shaftLight);

  // sparkles (overlay)
  const pxPerUnit0 = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit0, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NS = lite ? 36 : 70; const burst = mkPoints(NS, 2.0, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ff5a5a', '#7aa8ff'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 34, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % COLS.length]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const hh = VW / aspect / 2;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1600);
  const dir = new THREE.Vector3(0.18, 0.2, 1).normalize(); const target = new THREE.Vector3(0, 20, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const any = to > from;
  // where the climber stands at height y (on the switchback treads, 2 voxels off the back wall)
  const pathAt = (yy) => { const y = Math.max(2, Math.min(OBS, yy)); const R = Math.round(hwAt(y)) - WALL; const f = Math.floor((y - 2) / FL), k = ((y - 2) % FL) / (FL - 1); const RR = R - 1.2; const x = f % 2 ? lerp(RR, -RR, Math.min(1, k)) : lerp(-RR, RR, Math.min(1, k)); const tf = TAPER(y); return { x: x * tf, y, z: (-R + 1.5) * tf, dirx: f % 2 ? -1 : 1 }; };
  const Y0 = 2.5;

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // climber: height follows the count's progress, so he reaches the observation floor exactly at the guess
    const cy = any ? lerp(Y0, OBS + 1, lv) : Y0; const p = pathAt(cy); const walking = any && t > c0 && t < c1;
    const stepPh = walking ? (cy * 1.6) : 0; const bob = walking ? Math.abs(Math.sin(stepPh * Math.PI)) * 0.5 : 0;
    const top = any && t >= c1; const tx = top ? 0 : p.x;
    man.position.set(tx, (top ? OBS + 1 : p.y) + bob, top ? 1 : p.z); man.rotation.y = top ? 0 : (p.dirx > 0 ? Math.PI / 2 : -Math.PI / 2);
    armL.rotation.x = walking ? Math.sin(stepPh * Math.PI) * 0.7 : 0; armR.rotation.x = walking ? -Math.sin(stepPh * Math.PI) * 0.7 : 0;
    const wave = top ? Math.sin(ts * 14) * 0.35 : 0; armR.rotation.z = top ? 2.6 + wave : 0;
    shaftLight.position.set(man.position.x, man.position.y + 6, 6);
    // windows light up at the guess
    const wl = any ? seg(t, c1, c1 + 0.25) : 0; winMat.color.setScalar(0.35 + 0.75 * wl); winHalo.material.opacity = 0.75 * wl * (0.85 + 0.15 * Math.sin(t * 9));
    // camera: follows him up; after the guess pulls back to the whole monument
    const follow = Math.max(22, Math.min(OBS - 14, cy + 8)); const pull = any ? smooth(seg(t, c1 + 0.12, c1 + 0.8)) : 0;
    target.set(lerp(0, 2, pull), lerp(follow, 64, pull), 0); const zoom = lerp(1, 0.44, pull);
    cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom * (0.98 + 0.02 * kin); cam.updateProjectionMatrix();
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.55, c1 + 1.1) : 0; sD.forEach((q, i) => { const tt = k0 * (0.4 + q.ph * 0.6); const r = (8 + q.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? Math.cos(q.a) * r * 0.95 : -999, vis ? OBS + 6 + Math.sin(q.a) * r * 0.85 - tt * tt * 5 : -999, 30); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); burst.material.size = 2.0 * pxPerUnit0 * Math.max(0.6, zoom); }
    dusk.material.opacity = 0.42 + 0.1 * lv;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
