// Dec 4 (Kytheros Day 25) Q4 answer animation: "Ball kid" (To the nearest thousand, how many tennis balls are used at Wimbledon each year?).
// A little ball kid (green polo, purple cap, Wimbledon colours) hurls tennis balls from the baseline into a purple crate in front of the
// purple-and-green WIMBLEDON wall, a net and a leaning racket behind. The crate fills relative to the GUESS (full + heaped when the count
// lands) so nothing hints at the real number; the kid hops, a gold sparkle pops over the pile. Count UP from 0; plays for any guess.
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
export const UNIT = 'BALLS';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); if (n >= 1e15) return '999T';
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); let k = n / u[0]; k = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; return (k >= 1000 ? 999 : k) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.35, c1: 2.4, outStart: 3.22 };
const MAXN = 1e15, VW = 88, GROUND = -30;
const PURPLE = '#4a1d78', PURPLED = '#33104f', GREEN = '#1f5a36', GREEND = '#143c25';

// ---------------- models ----------------
const FONT = { W: ['10001', '10001', '10101', '11011', '10001'], I: ['11111', '00100', '00100', '00100', '11111'], M: ['10001', '11011', '10101', '10001', '10001'], B: ['11110', '10001', '11110', '10001', '11110'],
  L: ['10000', '10000', '10000', '10000', '11111'], E: ['11111', '10000', '11110', '10000', '11111'], D: ['11110', '10001', '10001', '10001', '11110'], O: ['01110', '10001', '10001', '10001', '01110'], N: ['10001', '11001', '10101', '10011', '10001'] };
function wallVox() {   // dark-green hedge-green wall with a purple banner and the white wordmark; 70 wide, scale 1.5
  const v = new Vox(); const word = 'WIMBLEDON', W0 = -50, H = 26;
  for (let x = W0; x < 50; x++) for (let y = 0; y < H; y++) { const band = y >= 12 && y < 24; const j = hash3(x, y, 2);
    let c = band ? (j > 0.93 ? '#55238a' : PURPLE) : (((x >> 1) + (y >> 1)) & 1 ? GREEN : '#1a4f2f'); if (y === 24 || y === 11) c = '#e8e0f2'; if (y === 25) c = GREEND; if (!band && y < 3) c = GREEND; v.set(x, y, 0, c); }
  const x0 = -Math.round((word.length * 6 - 1) / 2);
  [...word].forEach((ch, i) => FONT[ch].forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') { v.set(x0 + i * 6 + c, 19 - r, 1, '#ffffff'); } })));
  return v; }
function courtVox() {   // mown grass stripes + baseline, top face
  const v = new Vox(); for (let x = -40; x <= 40; x++) for (let z = -20; z <= 20; z++) for (let y = -2; y <= 0; y++) { if (y < 0 && z < 20 && Math.abs(x) < 40) continue;
    const s = (Math.floor((x + 80) / 5) & 1); let c = s ? '#5fc23c' : '#4fae33'; if (hash3(x, z, 3) > 0.9) c = s ? '#6bd044' : '#58b93a'; if (y < 0) c = '#2f6d22';
    if (y === 0 && z === -16 && Math.abs(x) < 40) c = '#f3f6ee'; v.set(x, y, z, c); }
  return v; }
function netVox() {   // 80 wide net with white tape on top, thin posts
  const v = new Vox(); for (let x = -40; x <= 40; x++) for (let y = 0; y < 13; y++) { const tape = y >= 12; const mesh_ = (x & 1) === 0 || (y & 1) === 0; if (tape) v.set(x, y, 0, '#ffffff'); else if (mesh_) v.set(x, y, 0, '#cfd8cf'); }
  for (const px of [-41, 41]) v.box(px, 0, -1, px, 13, 0, '#e8e8e2'); return v; }
function binVox() {   // open purple crate 30 x 12 x 8, white rim stripe, green plank band
  const v = new Vox(); const X = 15, Z = 6, Hh = 8;
  for (let x = -X; x <= X; x++) for (let z = -Z; z <= Z; z++) for (let y = 0; y < Hh; y++) { const edge = Math.abs(x) >= X - 1 || Math.abs(z) >= Z - 1; if (y > 0 && !edge) continue;
    let c = (((x >> 1) + y) & 1) ? PURPLE : '#55238a'; if (y === Hh - 1) c = '#ffffff'; else if (y === 1 || y === 2) c = (z === Z || z === -Z) ? GREEN : c; if (y === 0) c = PURPLED; v.set(x, y, z, c); }
  for (const sx of [-X, X]) for (const sz of [-Z, Z]) v.box(sx, 0, sz, sx, Hh - 1, sz, PURPLED);
  return v; }
function ballVox() {   // tennis ball: optic-yellow sphere with the white seam
  const v = new Vox(); const R = 2.6;
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { const r = Math.hypot(x, y, z); if (r > R) continue;
    const seam = Math.abs(y - 1.5 * Math.sin(Math.atan2(z, x) * 2)) < 0.7 && r > R - 1.3; v.set(x, y, z, seam ? '#f7f7e6' : hash3(x, y, z) > 0.75 ? '#d8f21a' : '#c2e010'); }
  return v; }
function kidBody() {   // ball kid, faces +z, 22 tall; right-arm lives in kidArm()
  const v = new Vox(); const SK = '#f0b98a', SKD = '#d0946a', POLO = '#1f5a36', POLOD = '#164529', SHORT = '#162447';
  v.box(1, 0, 0, 2, 0, 3, '#fafafa'); v.box(5, 0, 0, 6, 0, 3, '#fafafa'); v.box(1, 1, 0, 2, 2, 2, '#ffffff'); v.box(5, 1, 0, 6, 2, 2, '#ffffff'); v.box(1, 3, 0, 2, 5, 2, SK); v.box(5, 3, 0, 6, 5, 2, SK);
  v.box(1, 6, 0, 6, 8, 2, SHORT); v.box(0, 9, 0, 7, 15, 3, POLO); v.box(0, 9, 3, 7, 9, 3, POLOD); v.box(3, 15, 1, 4, 15, 2, SK);
  v.box(0, 11, 0, 7, 11, 3, '#5b2a86'); v.box(0, 12, 3, 7, 12, 3, POLO);
  v.box(-1, 10, 0, -1, 15, 2, POLO); v.box(-1, 8, 0, -1, 9, 2, SK);   // left arm at the side
  v.box(1, 16, 0, 6, 22, 4, SK); v.box(1, 22, 0, 6, 23, 4, '#5b2a86'); v.box(1, 24, 1, 6, 24, 4, '#5b2a86'); v.box(2, 24, 5, 5, 24, 7, '#33104f');   // head + cap + brim
  v.box(1, 22, 0, 6, 22, 0, '#5b2a86'); v.set(2, 19, 4, '#17122b'); v.set(5, 19, 4, '#17122b'); v.box(3, 17, 4, 4, 17, 4, '#b25a3a');
  v.box(1, 16, 4, 1, 17, 4, SKD); v.box(6, 16, 4, 6, 17, 4, SKD);
  return v; }
function kidArm() {   // hangs down from the shoulder at (0,0); swings about x
  const v = new Vox(); v.box(0, -2, 0, 1, 0, 2, '#1f5a36'); v.box(0, -6, 0, 1, -3, 2, '#f0b98a'); v.box(0, -8, 0, 1, -7, 2, '#f0b98a'); v.set(0, -9, 1, '#d2e824'); return v; }
function racketVox() {   // oval head with strings + grip, faces +z
  const v = new Vox(); const cy = 22;
  for (let x = -7; x <= 7; x++) for (let y = 12; y <= 32; y++) { const e = Math.hypot(x / 7.4, (y - cy) / 10.4); if (e > 1.04) continue; const frame = e > 0.84; if (frame) v.set(x, y, 0, '#2a1b3e'), v.set(x, y, 1, '#2a1b3e'); else if ((x & 1) === 0 || (y & 1) === 0) v.set(x, y, 0, '#e9eadf'); }
  v.box(-1, 5, 0, 1, 11, 1, '#2a1b3e'); v.box(-1, 11, 0, 1, 12, 1, '#6b33a8'); v.box(-1, 0, 0, 1, 5, 1, '#7ad03a'); v.box(-1, 1, 1, 1, 1, 1, '#4fae33'); v.box(-1, 3, 1, 1, 3, 1, '#4fae33'); return v; }
function sparkVox() { const v = new Vox(); v.box(0, -6, 0, 0, 6, 0, '#ffd23a', true); v.box(-6, 0, 0, 6, 0, 0, '#ffd23a', true); v.box(-1, -1, 0, 1, 1, 0, '#fff6c0', true); v.box(-2, -2, 0, 2, 2, 0, '#ffd23a', true); v.set(-2, -2, 0, null); v.set(2, 2, 0, null); v.set(-2, 2, 0, null); v.set(2, -2, 0, null); return v; }

const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const BX = 4, BZ = 4, BIN_H = 8, BS = 0.72, BR = 2.6 * BS;       // crate centre x / z, crate height, ball voxel scale, ball radius
const HAND = [-21.5, GROUND + 23, 5];

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 }); disposables.push(solidMat);
  const ballMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(ballMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  const glowTex = gradTex([[0, 0.5], [0.5, 0.18], [1, 0]]); disposables.push(glowTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: glowTex, color: '#b07bff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(0, 4, -40); scene.add(halo); disposables.push(halo.geometry, halo.material);
  const wall = objOf(geoOf(wallVox(), { jitter: 0.03, scale: 1.25 }), solidMat, false, true); wall.position.set(0, GROUND + 2, -30); scene.add(wall);
  const court = objOf(geoOf(courtVox(), { jitter: 0.03, scale: 2.2 }), solidMat, false, true); court.position.set(0, GROUND, 4); scene.add(court);
  const net = objOf(geoOf(netVox(), { jitter: 0.02, scale: 1.1 }), solidMat, true, true); net.position.set(0, GROUND + 1.2, -14); scene.add(net);
  const bin = objOf(geoOf(binVox(), { jitter: 0.03, scale: 1, center: [0, 0, 0] })); bin.position.set(BX, GROUND + 2.2, BZ); scene.add(bin);
  const racket = objOf(geoOf(racketVox(), { jitter: 0.03, scale: 0.95 })); racket.position.set(35, GROUND + 2.6, 11.5); racket.rotation.set(-0.1, -0.15, 0.8); racket.scale.setScalar(0.85); scene.add(racket);
  const kid = objOf(geoOf(kidBody(), { jitter: 0.03, scale: 1.0, center: [3.5, 0, 1.5] })); const kidG = new THREE.Group(); kidG.add(kid); scene.add(kidG);
  const arm = objOf(geoOf(kidArm(), { jitter: 0.03, scale: 1.0 })); const armG = new THREE.Group(); armG.add(arm); armG.position.set(5.2, 14, 1.0); kidG.add(armG);
  const KX = -31, KY = GROUND + 0.2; kidG.position.set(KX, KY, 6); kidG.rotation.y = 0.85; kidG.scale.setScalar(1.15);
  // ---- ball slots in the crate: layered, shrinking mound ----
  const NB = lite ? 110 : 160; const slots = [];
  for (let L = 0; L < 12 && slots.length < NB + 20; L++) { const cell = BR * 2.02; const rx = 12.4 - L * 1.6, rz = 4.0 - L * 0.36; if (rx < 2.2) break;
    const lay = []; for (let i = -9; i <= 9; i++) for (let j = -3; j <= 3; j++) { const x = (i + (L & 1) * 0.5) * cell, z = (j + (L & 1) * 0.5) * cell; if ((x / rx) ** 2 + (z / Math.max(rz, 1.2)) ** 2 <= 1.0) lay.push({ x, z, y: L * BR * 1.62 + BR + 0.3, h: hash3(i, j, L) }); }
    lay.sort((a, b) => a.h - b.h); slots.push(...lay); }
  slots.length = Math.min(slots.length, NB); const N = slots.length;
  const binTop = GROUND + 2.2 + BIN_H;
  const ballGeo = geoOf(ballVox(), { jitter: 0.03, scale: BS }); const balls = new THREE.InstancedMesh(ballGeo.solid, ballMat, N); balls.castShadow = true; balls.receiveShadow = true; balls.frustumCulled = false; scene.add(balls);
  const inv = (lv) => c0 + (1 - Math.pow(Math.max(0, 1 - lv), 1 / 3)) * (c1 - c0);   // time the level reaches lv
  const FT = 0.46; const tl = slots.map((_, i) => Math.max(c0 + FT * 0.9, inv((i + 1) / N)));
  const spark = objOf(geoOf(sparkVox(), { jitter: 0, scale: 1.0 }), solidMat, false, false); scene.add(spark);

  // ---------- light: warm key, cool fill ----------
  scene.add(new THREE.HemisphereLight('#bcd0ff', '#2c4a22', 1.0));
  const key = new THREE.DirectionalLight('#fff3de', 3.0); key.position.set(-40, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, -10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#b88cff', 0.8); rim.position.set(50, 30, -30); scene.add(rim);

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.08, 0.3, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1, active = to > from; const throwing = active && t > c0 - 0.15 && t < c1 + 0.05;
    // balls
    for (let i = 0; i < N; i++) { const S = slots[i], tL = tl[i], tS = tL - FT;
      if (!active || t < tS) { balls.setMatrixAt(i, hide); continue; }
      const sx = BX + S.x, sy = binTop - 6.2 + S.y + 0.0 - 0.6, sz = BZ + S.z;
      if (t < tL) { const s = (t - tS) / FT; const x = lerp(HAND[0], sx, s), y = lerp(HAND[1], sy, s) + 15 * 4 * s * (1 - s) * (0.7 + 0.5 * hash3(i, 1, 1)), z = lerp(HAND[2], sz, s);
        eu.set(s * 9 + i, s * 7, s * 5); p3.set(x, y, z); s3.setScalar(1); }
      else { const k = t - tL; const b = Math.exp(-9 * k) * Math.abs(Math.sin(k * 16)) * 1.2; eu.set(0.4 * i, 0.9 * i, 0.3 * i); p3.set(sx, sy + b, sz); s3.setScalar(1); }
      q.setFromEuler(eu); m4.compose(p3, q, s3); balls.setMatrixAt(i, m4); }
    balls.instanceMatrix.needsUpdate = true;
    // kid: crouch-throw loop while balls fly, hop on the finish
    const cyc = t * 11, win = throwing ? 1 : 0; const sw = Math.sin(cyc);
    armG.rotation.x = win ? (-0.5 - 1.6 * (0.5 + 0.5 * sw)) : lerp(-0.1, 0.1, 0.5);
    const hop = active ? Math.max(0, Math.sin(Math.max(0, ts - 0.0) * 9)) * Math.exp(-3 * Math.max(0, ts)) * (ts > 0 ? 5 : 0) : 0;
    kidG.position.set(KX, KY + (win ? 0.5 * Math.abs(sw) : 0) + hop, 6); kidG.rotation.y = 0.85 + (win ? 0.07 * sw : 0);
    // sparkle over the pile when full
    const fk = active ? seg(t, c1 - 0.1, c1 + 0.4) : 0; const fs = 0.65 * smooth(fk) * (0.8 + 0.2 * Math.sin(t * 12)) * (1.1 - 0.1 * fk);
    spark.visible = fs > 0.02; spark.scale.set(fs, fs, fs); spark.position.set(BX + 9, binTop + 13 + 3 * smooth(fk), 8); spark.rotation.z = t * 0.9;
    halo.material.opacity = 0.9 + 0.1 * Math.sin(t * 3);
    // camera: static, slight push-in
    target.set(-2, -3, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.05 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); balls.dispose?.(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
