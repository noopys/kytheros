// Dec 5 (Kytheros Day 26) Q4 answer animation: "Earths across the Sun" (How many Earths could line up side by side across the width of the Sun?).
// A big, happy voxel Sun in sunglasses with a dotted diameter line across it; little blue-and-green voxel Earths drop onto the line one per
// count step, left to right. The Earths are sized so the GUESS exactly spans the Sun (the more you guess, the tinier they get), so nothing
// hints at the real number. A measuring bracket under the Sun pulses and the Earths do a hop wave when the count lands. Plays for any guess.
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
export const UNIT = 'EARTHS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); if (n >= 1e15) return '999T';
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); let k = n / u[0]; k = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; return (k >= 1000 ? 999 : k) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.4, c1: 2.4, outStart: 3.22 };
const MAXN = 1e15, VW = 88, R = 36, SUN_Y = -3, ROW_Y = SUN_Y - 3.5, ROW_Z = 6;

// ---------------- models ----------------
function sunVox() {   // disc on a half-size grid (2 voxels per unit): fine sunspot grain; face features are chunky 2x2-voxel blocks. 3 thick, centre -> orange rim
  const v = new Vox(); const Fq = 2;
  const box = (x0, y0, z0, x1, y1, z1, c, g) => v.box(x0 * Fq, y0 * Fq, z0, x1 * Fq + Fq - 1, y1 * Fq + Fq - 1, z1, c, g), set = (x, y, z, c, g) => box(x, y, z, x, y, z, c, g);
  for (let X = -R * Fq; X <= R * Fq; X++) for (let Y = -R * Fq; Y <= R * Fq; Y++) { const r = Math.hypot(X, Y) / Fq; if (r > R + 0.2) continue; const k = r / R; const j = hash3(X, Y, 5), j2 = hash3(X >> 2, Y >> 2, 9), j3 = hash3(X >> 1, Y >> 1, 11);
    let c = k < 0.45 ? '#ffd83e' : k < 0.72 ? '#ffc21f' : k < 0.9 ? '#ffa81a' : '#ff8f1c'; if (j2 > 0.86) c = k < 0.72 ? '#ffb41a' : '#ff8d17'; else if (j3 < 0.1) c = k < 0.72 ? '#ffe566' : '#ffbb2e'; else if (j < 0.06) c = '#fff08a'; if (r > R - 1.6) c = '#ff6f17';
    for (let z = 0; z <= 2; z++) v.set(X, Y, z, z === 2 ? c : '#ff9a1f', true); }
  const INK = '#1b1233', INKH = '#3a2f66';
  for (const sx of [-1, 1]) {   // sunglasses: chunky square lenses with a white glint, arms to the temples
    for (let x = 4; x <= 17; x++) for (let y = 9; y <= 19; y++) { if ((x === 4 || x === 17) && (y === 9 || y === 19)) continue; set(sx * x, y, 3, y >= 18 || x === 4 || x === 17 ? INKH : INK); set(sx * x, y, 4, INK); }
    for (let i = 0; i < 4; i++) { set(sx * (8 + i * 2), 17 - i * 2, 5, '#ffffff', true); set(sx * (9 + i * 2), 17 - i * 2, 5, '#cfe9ff', true); }
    box(sx * 18, 17, 3, sx * 26, 18, 3, INK); box(sx * 22, 9, 3, sx * 26, 14, 3, '#ff7a1a', true); }
  box(-3, 16, 3, 3, 17, 3, INK);
  for (let x = -17; x <= 17; x++) { const yy = -20 + Math.round(x * x / 26); box(x, yy, 3, x, yy + 2, 3, '#7a2508'); if (Math.abs(x) <= 13 && Math.abs(x) >= 3) box(x, yy + 3, 3, x, yy + 4, 3, '#fff4dc'); if (Math.abs(x) >= 16) box(x, yy + 3, 3, x, yy + 4, 3, '#7a2508'); }
  for (const sx of [-1, 1]) for (let x = -5; x <= 5; x++) for (let y = -4; y <= 4; y++) if (Math.hypot(x, y) <= 4.6) set(sx * 24 + x, -10 + y, 3, '#ff5a3a', true);
  return v; }
function raysVox() {   // 16 chunky flame spikes, plus a thinner outer set, drawn behind the disc
  const v = new Vox(); const N = 16;
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + 0.1, big = i % 2 === 0, L = big ? 10 : 6.5;
    for (let s = R - 3; s <= R + L; s += 0.5) { const w = Math.max(0.6, (big ? 4.4 : 3.2) * (1 - (s - (R - 3)) / (L + 3)));
      for (let o = -w; o <= w; o += 0.7) { const x = Math.cos(a) * s - Math.sin(a) * o, y = Math.sin(a) * s + Math.cos(a) * o; const c = s > R + L * 0.6 ? '#ff8f1c' : '#ffb521'; v.set(x, y, 0, c, true); v.set(x, y, 1, c, true); } } }
  return v; }
function earthVox() {   // R 4.6 voxel sphere: ocean, green/tan continents, white caps, a few cloud specks; spun about y in the scene
  const v = new Vox(); const RR = 4.6;
  for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) { const r = Math.hypot(x, y, z); if (r > RR) continue; const nx = x / r || 0, ny = y / r || 0, nz = z / r || 0;
    const land = Math.sin(nx * 3.1 + 0.4) * Math.sin(ny * 3.7 + 1.0) + Math.sin(nz * 4.1 + nx * 2.3) * 0.7 > 0.35;
    let c = land ? (Math.abs(ny) > 0.6 || hash3(x, y, z) > 0.88 ? '#c9b46a' : hash3(x, z, y) > 0.5 ? '#4cc255' : '#34a443') : (hash3(x, y, z) > 0.85 ? '#2a86e0' : '#1966d0');
    if (Math.abs(ny) > 0.86) c = '#f4f8ff'; else if (!land && hash3(x + 3, y, z) > 0.97) c = '#e8f2ff'; v.set(x, y, z, c); }
  return v; }
function sparkVox() { const v = new Vox(); v.box(0, -6, 0, 0, 6, 0, '#ffe45a', true); v.box(-6, 0, 0, 6, 0, 0, '#ffe45a', true); v.box(-1, -1, 0, 1, 1, 0, '#fffbe0', true); v.box(-2, -2, 0, 2, 2, 0, '#ffe45a', true); for (const [a, b] of [[-2, -2], [2, 2], [-2, 2], [2, -2]]) v.set(a, b, 0, null); return v; }
function bracketVox() {   // measuring bracket under the Sun: line + end ticks + arrowheads, bright cream
  const v = new Vox(); const C = '#fff1b8', HW = R;
  v.box(-HW + 3, 0, 0, HW - 3, 0, 1, C, true); for (const s of [-1, 1]) { v.box(s * HW, -3, 0, s * HW, 4, 1, C, true); for (let i = 1; i <= 3; i++) v.box(s * (HW - i), -i, 0, s * (HW - i), i, 1, C, true); }
  return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 }); disposables.push(solidMat);
  const earthMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, emissive: '#10306a', emissiveIntensity: 0.35 }); disposables.push(earthMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  const glowTex = gradTex([[0, 0.55], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffa72a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(0, SUN_Y, -6); scene.add(halo); disposables.push(halo.geometry, halo.material);
  const rays = objOf(geoOf(raysVox(), { jitter: 0, scale: 1, center: [0, 0, 0] }), solidMat, false, false); rays.position.set(0, SUN_Y, -2); scene.add(rays);
  const sun = objOf(geoOf(sunVox(), { jitter: 0.03, scale: 0.5, center: [0, 0, 0] })); sun.position.set(0, SUN_Y, 0); scene.add(sun);
  const bracket = objOf(geoOf(bracketVox(), { jitter: 0, scale: 1, center: [0, 0, 0] }), solidMat, false, false); bracket.position.set(0, SUN_Y - R - 7.5, 3); scene.add(bracket);
  // dotted diameter line the Earths land on (behind them, in front of the face)
  const dots = new Vox(); for (let x = -R + 1; x <= R - 1; x += 3) dots.box(x, 0, 0, x + 1, 0, 0, '#fff6d0', true);
  const dotline = objOf(geoOf(dots, { jitter: 0, scale: 1, center: [0, 0, 0] }), solidMat, false, false); dotline.position.set(0, ROW_Y, 4.2); scene.add(dotline);

  // ---- Earths: m instances sized so m of them span the Sun; the counter keeps counting past the cap ----
  const CAP = lite ? 90 : 150; const m = Math.min(to - from, CAP) || 0, N = Math.max(m, 1); const GS = 9.4;   // voxels across the Earth model ~ 9.2
  const d = Math.min(2 * R / Math.max(N, 1), 20), VS = d < 3 ? 1.5 : 1, sc = d * VS / GS, zPeak = Math.max(1, Math.min(3.0, 2.2 / d)); const x0 = -(N * d) / 2 + d / 2;
  const earthGeo = geoOf(earthVox(), { jitter: 0.03, scale: sc, center: [0, 0, 0] }); const earths = new THREE.InstancedMesh(earthGeo.solid, earthMat, N); earths.castShadow = true; earths.receiveShadow = false; earths.frustumCulled = false; scene.add(earths);
  const inv = (lv) => c0 + (1 - Math.pow(Math.max(0, 1 - lv), 1 / 3)) * (c1 - c0);   // time the eased level reaches lv
  const FT = 0.3; const tl = Array.from({ length: N }, (_, i) => Math.max(c0 + FT * 0.9, inv((i + 1) / N)));
  const sparks = [0, 1, 2].map(() => { const o = objOf(geoOf(sparkVox(), { jitter: 0, scale: 1 }), solidMat, false, false); scene.add(o); return o; });
  const SP = [[-30, 30, 8], [31, 20, 8], [4, -8, 12]];

  // ---------- light: warm key from the Sun side, cool fill ----------
  scene.add(new THREE.HemisphereLight('#ffe0b0', '#6a3a1a', 0.9));
  const key = new THREE.DirectionalLight('#fff0d0', 3.0); key.position.set(-30, 60, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.target.position.set(0, -4, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8ab8ff', 0.7); rim.position.set(40, 10, 60); scene.add(rim);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.05, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.0, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.3; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  function update(t) {
    const active = to > from, ts = t - c1, cnt = Math.round(cntAt(t));
    for (let i = 0; i < N; i++) { const tL = tl[i], tS = tL - FT;
      if (!active || t < tS) { earths.setMatrixAt(i, hide); continue; }
      const bx = x0 + i * d, by = ROW_Y + 0.0;
      if (t < tL) { const s = (t - tS) / FT, e = easeOutCubic(s); const o = Math.min(24, Math.max(5, d * 5)); p3.set(bx - o * 0.4 * (1 - e), by + o * (1 - e) * (1 - e) + 0.1 * o * Math.sin(s * Math.PI), ROW_Z + 6 * (1 - e)); eu.set(0.3, s * 7 + i * 0.6, 0); s3.setScalar(0.6 + 0.4 * e); }
      else { const k = t - tL; const wave = ts > 0 ? Math.max(0, Math.sin(Math.max(0, ts * 10 - (i / N) * 5))) * Math.exp(-2.6 * Math.max(0, ts - (i / N) * 0.5)) * Math.min(d * 0.7, 6) : 0;
        const b = Math.exp(-10 * k) * Math.abs(Math.sin(k * 18)) * d * 0.35; p3.set(bx, by + b + wave, ROW_Z); eu.set(0.3, k * 1.6 + i * 0.6 + 7, 0); s3.setScalar(1 + (k < 0.12 ? 0.12 * Math.sin(k / 0.12 * Math.PI) : 0)); }
      q.setFromEuler(eu); m4.compose(p3, q, s3); earths.setMatrixAt(i, m4); }
    earths.instanceMatrix.needsUpdate = true;
    // Sun: slow breathing, corona turns, glasses glint pulse via the whole-disc squash on landing
    rays.rotation.z = t * 0.28; const pulse = ts > 0 ? 1 + 0.035 * Math.exp(-5 * ts) * Math.sin(ts * 16) : 1; sun.scale.setScalar(pulse); rays.scale.setScalar(pulse * (1 + 0.012 * Math.sin(t * 5)));
    halo.material.opacity = 0.85 + 0.15 * Math.sin(t * 3) + (ts > 0 ? 0.25 * Math.exp(-4 * ts) : 0);
    const bk = seg(t, 0.12, 0.5); bracket.scale.set(Math.max(0.001, smooth(bk)) * (1 + (ts > 0 ? 0.03 * Math.exp(-4 * ts) * Math.sin(ts * 18) : 0)), 1 + (ts > 0 ? 0.6 * Math.exp(-5 * ts) : 0), 1); bracket.visible = bk > 0.01;
    dotline.scale.set(Math.max(0.001, smooth(seg(t, 0.05, 0.4))), 1, 1);
    sparks.forEach((sp, i) => { const k = active ? seg(t, c1 + 0.02 + i * 0.09, c1 + 0.5 + i * 0.09) : 0; const fs = 0.7 * Math.sin(Math.PI * Math.min(1, k)) ** 0.8; sp.visible = k > 0 && k < 1; sp.scale.setScalar(Math.max(0.01, fs)); sp.position.set(SP[i][0], SP[i][1] + SUN_Y + 8 * k, SP[i][2]); sp.rotation.z = t * 1.2 + i; });
    // camera: a tracking shot. Close on the Earths (so tiny ones still read) following the row's frontier, then pulls back to show the whole line
    const zIn = smooth(seg(t, 0.1, 0.5)) * (1 - smooth(seg(t, c1 - 0.05, c1 + 0.8))); const zoom = (1 + (zPeak - 1) * zIn) * (1 + 0.025 * smooth(seg(t, c1 + 0.8, TL.D)));
    const frontier = -R + 2 * R * (active ? lvAt(t) : 0), half = VW / 2 / zoom; const cx = Math.max(-R + half * 0.7, Math.min(R - half * 0.7, frontier - 0.15 * half)) * zIn;
    target.set(cx, zIn * (ROW_Y * 0.55), 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); earths.dispose?.(); disposables.forEach((x) => x.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
