// Dec 6 (Kytheros Day 27) Q5 answer animation: "Corn kernels" (How many kernels are on an average ear of corn?).
// A big husked ear of corn floats and slowly turns over a wooden table. It starts as a bare pale cob; kernels pop onto it row by row from the base
// to the tip (bright gold, each one a little squash-and-glint) and the ear is exactly full at the guess, so nothing hints at the real number.
// At the guess a pat of butter drops on, the ear hops, steam and a golden sparkle burst fire. Butter dish + salt shaker sit on the table.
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
export const UNIT = 'KERNELS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- models (voxel units; ear axis = y, base at y=0, tip at y=EL) ----------------
const ROWS = 16, RINGS = 22, EL = 44, RB = 8.6, CORE = '#f1e4b8', COREL = '#fbf3d2', COREDK = '#d9c58f';
const rAt = (y) => y <= 30 ? RB : RB * Math.max(0.42, 1 - Math.pow((y - 30) / 17, 1.6) * 0.6);   // body then rounded taper
function cobVox() { const v = new Vox();   // pale bare cob (what the empty ear looks like), with a faint dimple grid
  for (let y = 0; y <= EL + 1; y++) { const rr = rAt(Math.min(y, EL)) - 1.3; if (rr < 1.2) continue; for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const r = Math.hypot(x, z); if (r > rr) continue;
    const an = Math.atan2(z, x); const dimple = r > rr - 1.4 && (Math.round(an * ROWS / (Math.PI * 2)) % 1 === 0) && y % 2 === 0 && hash3(x, y, z) > 0.55;
    v.set(x, y, z, dimple ? COREDK : (r > rr - 1.2 && y % 4 === 0 ? COREL : CORE)); } }
  return v; }
function kernelVox() { const v = new Vox(); const G = '#ffc21f', GL = '#ffe372', GD = '#e79a0c';   // one kernel: 3 wide, 2 tall, 2 deep, glossy top
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) v.set(x, y, z, z === 1 ? (y === 1 ? GL : G) : GD);
  return v; }
function leafVox() { const v = new Vox(); const OUT = '#4d9a2a', OUTD = '#3b7c20', IN = '#9fd45e', INL = '#bde67e';   // five green husk leaves peeled down from the base
  const NL = 6; for (let l = 0; l < NL; l++) { const a0 = (l / NL) * Math.PI * 2 + 0.3 + (hash3(l, 1, 7) - 0.5) * 0.3; const len = 20 + hash3(l, 2, 7) * 7;
    for (let u = -3; u <= len; u += 0.6) { const hw = u < 4 ? 6.3 + u * 0.25 : 6.3 * (1 - Math.pow((u - 4) / (len - 3.5), 1.6) * 0.85) + 0.8; const rho = RB - 0.6 + (u < 0 ? 0 : Math.pow(u, 1.55) * 0.075);
      for (let w = -hw; w <= hw; w += 0.7) { const an = a0 + w / rho; for (let th = 0; th < 2; th++) { const rr = rho + th * 0.9; const edge = Math.abs(w) > hw - 1.1; const rib = Math.abs(w) < 0.5;
        v.set(Math.cos(an) * rr, -Math.max(0, u) * 0.96 + (u < 0 ? -u * 0.4 : 0), Math.sin(an) * rr, th === 1 ? (rib ? OUTD : edge ? OUTD : (hash3(Math.round(w), Math.round(u), l) > 0.8 ? OUTD : OUT)) : (rib ? INL : IN)); } } } }
  for (let y = -26; y <= -20; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (Math.hypot(x, z) <= 3.2) v.set(x, y, z, y > -23 ? '#8a6a35' : '#6d5127'); }   // stem stub
  return v; }
function silkVox() { const v = new Vox(); for (let s = 0; s < 22; s++) { const a = hash3(s, 1, 5) * 6.283, k = 3 + hash3(s, 2, 5) * 6, h = 5 + hash3(s, 3, 5) * 7; let px = 0, py = 0, pz = 0;
    for (let i = 0; i <= 12; i++) { const f = i / 12; const x = Math.cos(a) * k * f * f * 1.3, z = Math.sin(a) * k * f * f * 1.3, y = h * Math.sin(f * 1.5) - f * f * 4; v.set(x, y, z, i < 3 ? '#efe0a0' : hash3(s, i, 8) > 0.5 ? '#d9b868' : '#bd9446'); } }
  v.box(-1, -1, -1, 1, 0, 1, '#a88a45'); return v; }
function butterVox() { const v = new Vox(); v.box(-5, 0, -4, 5, 2, 4, '#ffcf3a'); v.box(-5, 3, -4, 5, 3, 4, '#ffe066'); v.box(-4, 4, -3, 2, 4, 3, '#ffeb8c'); return v; }
function dishVox() { const v = new Vox(); for (let x = -9; x <= 9; x++) for (let z = -7; z <= 7; z++) { const e = Math.abs(x) > 8 || Math.abs(z) > 6; v.set(x, 0, z, e ? '#d8e3ee' : '#f4f8fc'); if (e) v.set(x, 1, z, '#ffffff'); }
  v.box(-6, 1, -4, 5, 4, 4, '#ffe27a'); v.box(-6, 5, -4, 5, 5, 4, '#fff1ae'); v.box(-5, 3, 4, 4, 3, 4, '#e8c24e'); v.box(1, 6, -3, 5, 6, 3, '#fff6c8'); return v; }
function saltVox() { const v = new Vox(); for (let y = 0; y <= 11; y++) { const rr = y < 9 ? 3.6 : 3.2; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const r = Math.hypot(x, z); if (r > rr) continue; const wall = r > rr - 1; v.set(x, y, z, y >= 9 ? '#c9d2dc' : wall ? '#cfe6f2' : (y < 7 ? '#ffffff' : '#e8f1f7')); } }
  v.set(-1, 11, -1, '#59606a'); v.set(1, 11, 1, '#59606a'); v.set(0, 10, 2, '#59606a'); return v; }
function tableVox() { const v = new Vox(); for (let x = -46; x <= 46; x++) for (let z = -17; z <= 17; z++) for (let y = -4; y <= -1; y++) { const plank = Math.floor((x + 46) / 12); const seam = (x + 46) % 12 === 0; const g = hash3(plank, y, Math.floor(z / 5)) > 0.6;
  v.set(x, y, z, seam ? '#6f4521' : y === -1 ? (g ? '#c78d52' : '#d39a5e') : (g ? '#9a6334' : '#a96d3a')); } return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NK = ROWS * RINGS;   // kernel cells on the ear (fixed; the counter runs to the real guess)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.55; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.04, envMapIntensity: 0.7 }); disposables.push(mat);
  const steelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.55, envMapIntensity: 1.0 }); disposables.push(steelMat);
  const buttMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0, envMapIntensity: 0.9 }); disposables.push(buttMat);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.0 }); disposables.push(glassMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return solid; };
  const mk = (geo, m = mat, cast = true, recv = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#ff9d3a', 0, 28, -40), halo2 = mkHalo(100, '#ffe08a', 0, 30, -39); halo2.material.opacity = 0;

  const table = mk(geoOf(tableVox(), { jitter: 0.04 }), mat, false, true); table.position.set(0, -8, 3); scene.add(table);
  // ear: tilt group (hop/bob) > spin group (slow turn about its own axis)
  const tilt = new THREE.Group(); scene.add(tilt); const spin = new THREE.Group(); tilt.add(spin);
  const cob = mk(geoOf(cobVox(), { jitter: 0.02 }), mat, true, true); spin.add(cob);
  const leaves = mk(geoOf(leafVox(), { jitter: 0.03 }), mat, true, true); spin.add(leaves);
  const silk = mk(geoOf(silkVox(), { jitter: 0.03 }), mat, false, true); silk.position.set(0, EL - 1, 0); spin.add(silk);
  const kGeo = geoOf(kernelVox(), { jitter: 0.02, center: [1.5, 1, 1] });
  const kMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 0.9 }); disposables.push(kMat);
  const ks = new THREE.InstancedMesh(kGeo, kMat, NK); ks.castShadow = true; ks.receiveShadow = true; ks.frustumCulled = false; spin.add(ks);
  const cells = []; for (let r = 0; r < RINGS; r++) for (let j = 0; j < ROWS; j++) { const y = 1.6 + r * ((EL - 3.6) / (RINGS - 1)); const rr = rAt(y); const an = (j + (r % 2 ? 0 : 0)) / ROWS * Math.PI * 2;
    cells.push({ y, an, rr, sc: Math.min(1, rr / RB) * 0.97, col: new THREE.Color().setHSL(0.125 + (hash3(r, j, 3) - 0.5) * 0.02, 0.98, 0.5 + (hash3(r, j, 4) - 0.5) * 0.1) }); }
  cells.forEach((c, i) => ks.setColorAt(i, c.col)); ks.instanceColor.needsUpdate = true;
  const mM = new THREE.Matrix4(), qq = new THREE.Quaternion(), vp = new THREE.Vector3(), vs = new THREE.Vector3(), ax = new THREE.Vector3(0, 1, 0), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  // props
  const dish = mk(geoOf(dishVox(), { jitter: 0.03 }), mat, true, true); dish.position.set(-24, -7.6, 9); dish.rotation.y = 0.35; scene.add(dish);
  const salt = mk(geoOf(saltVox(), { jitter: 0.03 }), mat, true, true); salt.position.set(29, -7.6, 8); scene.add(salt);
  const pat = mk(geoOf(butterVox(), { jitter: 0.02 }), buttMat, true, true); pat.visible = false; scene.add(pat);

  // light
  scene.add(new THREE.HemisphereLight('#ffe9c8', '#5a3b22', 1.0));
  const key = new THREE.DirectionalLight('#fff0d8', 3.0); key.position.set(-40, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -30, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffb96e', 1.5); rim.position.set(55, 30, -35); scene.add(rim);
  const fill = new THREE.DirectionalLight('#9fb8ff', 0.5); fill.position.set(-50, 10, 40); scene.add(fill);

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true); const COLS = ['#ffd23a', '#ffb14a', '#fff0b0', '#ff8a3a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NA = lite ? 14 : 26; const arrive = mkPoints(NA, 2.0, 0.9);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.06, 0.34, 1).normalize(); const target = new THREE.Vector3(0, 27, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const TILT = -0.62, EX = 0, EY = 31, ECZ = 22; const PAT_T = c1 + 0.22;
  const padv = new THREE.Vector3();
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3)); const any = to > from;
    // kernels pop on base -> tip; the newest few squash-and-glint
    const f = any ? lv * NK : 0; const nFull = Math.floor(f);
    for (let i = 0; i < NK; i++) { const c = cells[i]; if (i >= Math.ceil(f) + 0) { ks.setMatrixAt(i, hide); continue; }
      const age = f - i; const pop = age >= 6 ? 1 : age < 0 ? 0 : (age < 1.6 ? (age / 1.6) * 1.35 : 1 + 0.35 * Math.max(0, 1 - (age - 1.6) / 4.4));
      const glint = age < 4 ? 1 : 0; const rr = c.rr - 1.0 + 0.5 * pop;
      qq.setFromAxisAngle(ax, Math.PI / 2 - c.an); vp.set(Math.cos(c.an) * rr, c.y, Math.sin(c.an) * rr); vs.set(c.sc * 0.84 * Math.min(1.25, pop), c.sc * 0.74 * Math.min(1.25, pop), c.sc * Math.min(1.25, pop) * (1 + 0.3 * glint));
      mM.compose(vp, qq, vs); ks.setMatrixAt(i, mM); }
    ks.instanceMatrix.needsUpdate = true;
    // ear: settles in, turns slowly, bobs, hops when the butter lands
    const hop = any && ts > 0.18 && ts < 0.75 ? Math.sin(seg(t, c1 + 0.18, c1 + 0.6) * Math.PI) * 2.6 : 0; const bob = Math.sin(t * 3.2) * 0.5 * (1 - seg(t, c1, c1 + 0.3));
    tilt.position.set(EX, EY + hop + bob - 8 * (1 - kin), 0); tilt.rotation.set(0, 0, TILT); spin.rotation.y = -0.2 + 1.4 * smooth(seg(t, 0, c1 + 0.2)); spin.position.set(0, -ECZ, 0);
    // butter pat drops on at the guess
    const pd = seg(t, PAT_T - 0.28, PAT_T); pat.visible = any && t > PAT_T - 0.28;
    tilt.updateMatrixWorld(true); padv.set(0, 22 - ECZ + 4, RB + 1.6); tilt.localToWorld(padv); const sq = pd >= 1 ? Math.exp(-9 * (t - PAT_T)) * Math.sin((t - PAT_T) * 26) * 0.12 : 0;
    pat.position.set(padv.x, padv.y + lerp(34, 0, pd * pd) + hop, padv.z + 0.5); pat.rotation.set(-0.3, 0.2, TILT); pat.scale.set(1.35 + sq * 0.6, 1.35 - sq, 1.35 + sq * 0.6);
    // burst + steam
    { const a = burst.geometry.attributes.position; const k0 = seg(t, PAT_T - 0.04, PAT_T + 0.78); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (6 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis ? padv.x + Math.cos(p.a) * r * 0.95 : -999, vis ? padv.y + 4 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    { const a = arrive.geometry.attributes.position; const k1 = seg(t, PAT_T + 0.1, TL.D); for (let i = 0; i < NA; i++) { const ph = hash3(i, 1, 51), k = (k1 * 1.6 + ph) % 1; const vis = any && k1 > 0 && k1 < 1;
      a.setXYZ(i, vis ? padv.x + (ph - 0.5) * 18 + Math.sin(k * 6 + i) * 3 : -999, vis ? padv.y + 6 + k * 24 : -999, 10); } a.needsUpdate = true; arrive.material.opacity = 0.5 * (1 - seg(t, TL.outStart - 0.2, TL.D)); }
    halo.material.opacity = 0.55 + 0.35 * lv; halo2.material.opacity = any ? 0.6 * Math.exp(-3 * Math.max(0, t - PAT_T)) * seg(t, PAT_T - 0.1, PAT_T + 0.05) : 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.04 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
