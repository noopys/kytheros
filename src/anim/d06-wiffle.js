// Dec 6 (Kytheros Day 27) Q4 answer animation: "Wiffle ball holes" (How many oblong holes are cut into a Wiffle ball?).
// A big white plastic Wiffle ball sits on backyard grass in front of a white picket fence, a yellow plastic bat leaning on it. One oblong slot
// pops open on the ball per count step (spiral/ring shaped by the guess only, capped at 24 drawn; the counter still runs to the real guess),
// each with a puff of white plastic chips and a little squash. At the guess the ball spins a full turn on a hop (the holey face comes back to the
// camera), a golden sparkle burst fires and the slots glow warm. Nothing on screen depends on the real answer.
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
const easeOutBack = (k) => { const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const UNIT = 'HOLES';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 88, CAP = 24;

// ---------------- models (voxel units; y up) ----------------
const R = 22;
// hollow white shell (3 voxels thick, dark inner layer shows through the holes); the slots are really carved out of it
function ballVox(slots, plugs) { const v = new Vox();
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const r = Math.hypot(x, y, z); if (r > R + 0.35 || r < R - 3.1) continue;
    let cut = false; for (let si = 0; si < slots.length; si++) { const s = slots[si]; const d = x * s.n.x + y * s.n.y + z * s.n.z; if (d < R - 6) continue; const a = x * s.right.x + y * s.right.y + z * s.right.z, b = x * s.up.x + y * s.up.y + z * s.up.z; if ((a / (s.w / 2)) ** 2 + (b / (s.h / 2)) ** 2 <= 1) { cut = true; if (plugs && r >= R - 2.1) plugs[si].set(x, y, z, '#fdfdfa'); break; } }
    if (cut) continue; if (r < R - 2.1) { v.set(x, y, z, '#ffffff', true); continue; }
    const h = hash3(x, y, z); v.set(x, y, z, h > 0.93 ? '#eef0ea' : h > 0.45 ? '#fbfbf7' : '#ffffff'); }
  return v; }
function grassVox() { const v = new Vox();
  for (let x = -46; x <= 46; x++) for (let z = -18; z <= 18; z++) { const stripe = Math.floor((x + 60) / 9) % 2; const h = hash3(x, 1, z); const top = h > 0.88 ? '#a6e35c' : stripe ? '#6bcb42' : '#5cbd38';
    v.set(x, 0, z, '#6a4a2c'); v.set(x, 1, z, '#4f8a2c'); v.set(x, 2, z, top); if (h > 0.96) v.set(x, 3, z, '#8be04a'); }
  const plate = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4]];   // home plate (pentagon)
  for (const [px, pz] of plate) v.set(-33 + px, 3, 8 + (4 - pz), '#fbfbf6'); return v; }
function fenceVox() { const v = new Vox(); const W = '#f7f4ea', WD = '#dcd6c4';
  for (let x = -46; x <= 46; x += 5) for (let dx = 0; dx < 4; dx++) { const hgt = 22 - (dx === 0 || dx === 3 ? 1 : 0); for (let y = 0; y <= hgt; y++) for (let z = 0; z <= 1; z++) v.set(x + dx, y, z, dx === 3 ? WD : W); if (dx === 1 || dx === 2) { v.set(x + dx, hgt + 1, 0, W); v.set(x + dx, hgt + 1, 1, W); } }
  v.box(-46, 5, -1, 46, 7, -1, '#d8d2bf'); v.box(-46, 15, -1, 46, 17, -1, '#d8d2bf'); return v; }
function batVox() { const v = new Vox(); const Y = '#ffd21f', YD = '#e0a800', YL = '#fff08a'; const rad = (y) => y < 12 ? 1.6 : y < 22 ? 1.6 + (y - 12) * 0.2 : y < 38 ? 3.6 : 3.6 - (y - 38) * 0.8;
  for (let y = 0; y <= 41; y++) { const r = rad(y); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z); if (d > r) continue; const c = y < 11 ? (y % 2 ? '#2a2d3a' : '#3b3f52') : x < -r * 0.3 ? YL : x > r * 0.35 ? YD : Y; v.set(x, y, z, c); } }
  v.box(-2, 0, -2, 2, 0, 2, '#2a2d3a'); for (let y = 4; y < 38; y += 4) { /* little air holes on the barrel */ } for (let y = 26; y <= 36; y += 5) v.set(0, y, 3, '#7a5a00'); return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const FLY = 0.2;
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NN = Math.min(CAP, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (0.5 * lv + 0.5 * (1 - Math.pow(1 - lv, 1 / 3)));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.02, envMapIntensity: 0.7 }); disposables.push(mat);
  const plasticMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, envMapIntensity: 0.9 }); disposables.push(plasticMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return solid; };
  const mk = (geo, m = mat, cast = true, recv = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#ffd88a', 8, 36, -40), halo2 = mkHalo(110, '#fff0b0', 0, 24, -39); halo2.material.opacity = 0;

  // set dressing
  const grass = mk(geoOf(grassVox(), { jitter: 0.04 }), mat, false, true); grass.position.set(0, -3, 0); scene.add(grass);
  const fence = mk(geoOf(fenceVox(), { jitter: 0.02 }), mat, true, true); fence.position.set(0, 0, -17); scene.add(fence);
  const bat = mk(geoOf(batVox(), { jitter: 0.02 }), plasticMat, true, true); bat.position.set(37, 0, -4); bat.rotation.set(-0.16, 0, 0.3); bat.scale.setScalar(1.25); scene.add(bat);
  // ball + slots
  const ballRoot = new THREE.Group(); scene.add(ballRoot); const ballSpin = new THREE.Group(); ballRoot.add(ballSpin);
  const pole = new THREE.Vector3(0.03, 0.30, 1).normalize(); const Y = new THREE.Vector3(0, 1, 0);
  const e1 = new THREE.Vector3().crossVectors(Y, pole).normalize(), e2 = new THREE.Vector3().crossVectors(pole, e1);
  const SW = NN > 14 ? 4 : 6, SH = NN > 14 ? 10 : 14;
  const defs = Array.from({ length: NN }, (_, k) => { let cosT, phi;
    if (NN <= 10) { cosT = Math.cos(0.8); phi = (k / NN) * Math.PI * 2 + 0.3; if (NN === 1) cosT = 0.97; } else { cosT = 1 - (k + 0.5) / NN * (1 - Math.cos(1.15)); phi = k * 2.39996; }
    const sinT = Math.sqrt(1 - cosT * cosT); const ring = e1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(e2, Math.sin(phi));
    const n = pole.clone().multiplyScalar(cosT).addScaledVector(ring, sinT).normalize();
    const up = pole.clone().multiplyScalar(-sinT).addScaledVector(ring, cosT); if (up.lengthSq() < 1e-6) up.copy(e2); up.addScaledVector(n, -up.dot(n)).normalize();   // long axis points away from the pole
    const right = new THREE.Vector3().crossVectors(up, n).normalize(); return { n, up, right, w: SW, h: SH, ta: tInv((k + 1) / NN), k }; });
  const plugV = defs.map(() => new Vox()); const solidBall = ballVox(defs, plugV);
  const ball = mk(geoOf(solidBall, { jitter: 0.02, aoStrength: 0.8 }), plasticMat, true, true); ballSpin.add(ball);
  const { glow: ballGlow } = mesh(solidBall, { jitter: 0.02 }); const innerMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color('#2a2f4d') }); disposables.push(innerMat);
  if (ballGlow) { disposables.push(ballGlow); ballSpin.add(new THREE.Mesh(ballGlow, innerMat)); }
  const slots = defs.map((d, i) => { const c = d.n.clone().multiplyScalar(R); const g = mk(geoOf(plugV[i], { jitter: 0.02, aoStrength: 0.3, center: [c.x, c.y, c.z] }), plasticMat, false, false); g.position.copy(c); ballSpin.add(g); return { g, n: d.n, ta: d.ta, k: d.k, c }; });
  // light
  scene.add(new THREE.HemisphereLight('#fff4d8', '#4a6a2a', 1.0));
  const key = new THREE.DirectionalLight('#fff3dc', 3.0); key.position.set(-40, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -30, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffd48a', 1.6); rim.position.set(55, 30, -35); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a8c4ff', 0.55); fill.position.set(-50, 10, 40); scene.add(fill);

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NA = lite ? 14 : 30; const chips = mkPoints(NA, 1.5, 0.95);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.06, 0.34, 1).normalize(); const target = new THREE.Vector3(0, 27, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const BY = R + 0.5; const tmp = new THREE.Vector3();
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3)); const any = to > from;
    // ball: drops in, squashes a touch on every popped slot, spins a full hop-turn at the guess
    const landed = slots.filter((s) => t >= s.ta).length; const lastTa = landed ? slots[landed - 1].ta : -9; const bump = Math.exp(-13 * Math.max(0, t - lastTa)) * (landed ? 1 : 0);
    const hopK = any ? seg(t, c1 + 0.08, c1 + 0.7) : 0; const hop = Math.sin(hopK * Math.PI) * 9;
    const land = any && ts > 0.7 ? Math.exp(-9 * (ts - 0.7)) * Math.sin((ts - 0.7) * 30) * 0.07 : 0;
    ballRoot.position.set(0, BY + 0.2 + hop - 8 * (1 - kin), 0);
    ballRoot.scale.set(1 + 0.025 * bump - land * 0.6, 1 - 0.04 * bump + land, 1 + 0.025 * bump - land * 0.6);
    ballSpin.rotation.set(0, Math.sin(t * 2.2) * 0.035 + smooth(hopK) * Math.PI * 2, 0);
    // slots pop open
    slots.forEach((s) => { const u = (t - s.ta) / 0.22; if (u >= 1) { s.g.visible = false; return; } s.g.visible = true; const k = clamp01(u); s.g.position.copy(s.c).addScaledVector(s.n, 9 * k * k); const sc = 1 - 0.7 * k; s.g.scale.set(sc, sc, sc); s.g.rotation.z = 0; });
    innerMat.color.set('#2a2f4d').lerp(new THREE.Color('#ff9d3a'), any ? 0.85 * seg(t, c1 + 0.5, c1 + 0.8) * (1 - 0.3 * seg(t, c1 + 0.9, c1 + 1.2)) : 0);
    // plastic chips at each new slot
    { const a = chips.geometry.attributes.position; ballRoot.updateMatrixWorld(true); const near = slots.filter((s) => t >= s.ta && t < s.ta + 0.26).slice(-3); const per = Math.floor(NA / 3);
      for (let i = 0; i < NA; i++) { const s = near[Math.floor(i / per)]; if (!s || i >= per * 3) { a.setXYZ(i, -999, -999, 10); continue; } const k = (t - s.ta) / 0.26; const j = i % per; const an = j / per * 6.283 + s.k; const r = 2 + 9 * k;
        tmp.copy(s.n).multiplyScalar(R).applyMatrix4(ballSpin.matrixWorld); a.setXYZ(i, tmp.x + Math.cos(an) * r, tmp.y + Math.sin(an) * r * 0.9 - k * k * 3, 10); }
      a.needsUpdate = true; chips.material.opacity = 0.8; }
    // burst on the guess
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.55, c1 + 1.2); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (8 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis ? Math.cos(p.a) * r * 0.95 : -999, vis ? 28 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo.material.opacity = 0.65 + 0.2 * lv; halo2.material.opacity = any ? 0.6 * Math.exp(-3 * Math.max(0, ts - 0.5)) * seg(t, c1 + 0.6, c1 + 0.75) : 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
