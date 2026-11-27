// Nov 28 (Kytheros Day 19) Q6: how fast can a hummingbird's heart beat, in beats per minute.
// Night garden, side view. A ruby-throated hummingbird (emerald back, ruby gorget, needle beak, blurred figure-eight wings)
// darts left to right past the flower beds, and its glowing heart draws its own heartbeat behind it: a red ECG trace across
// the night with one spike per beat. The bird decelerates with the count (bird position = count fraction, so the spikes are
// evenly spaced), tilts into a hover and dips its beak into a scarlet trumpet flower as the count lands on the guess; the heart
// flares and the whole trace lights up. Count UP from 0 to the guess. Beat count depends only on the guess. Never the answer.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'BPM';
const D = 3.45, OUT0 = 3.1, S = 0.6;
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const pulse = (dt, rate = 8) => (dt >= 0 && dt < 9 ? Math.exp(-rate * dt) : 0);

function counter({ from = 0, to, c0 = 0.12, c1 = 2.7 }) {
  if (to - from <= 3) c1 = Math.min(c1, 1.8);
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  return { c0, c1, cntAt, tAt, frac: (t) => (to > from ? easeOutCubic(seg(t, c0, c1)) : smooth(seg(t, c0, c1))) };
}

// ---------- renderer rig (same recipe as the Day 18 scenes) ----------
function rig({ canvas, W, H, lite, VW = 96 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, glowMat);
  const vobj = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, scale: o.scale ?? S, center: o.center ?? [0, 0, 0] }); const grp = new THREE.Group();
    if (g.solid) { disposables.push(g.solid); const m = new THREE.Mesh(g.solid, o.mat || solidMat); m.castShadow = o.shadow !== false; m.receiveShadow = true; grp.add(m); }
    if (g.glow) { disposables.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.12, 1).normalize(), target = new THREE.Vector3();
  const look = (x, y, z, zoom = 1) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  return {
    renderer, scene, cam, composer, solidMat, vobj, glow, look, disposables, aspect, hh, VW, pxPerUnit, gTex,
    render: () => composer.render(),
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}

// ---------- hummingbird (voxel units, x = forward, y = up, z = toward camera) ----------
const GREENS = ['#1f8a4c', '#2a9e5a', '#36b268', '#4cc47a'];
const green = (x, y, z) => GREENS[Math.min(3, Math.floor(hash3(x, y, z) * 3.2 + (y > 3 ? 0.6 : 0)))];
function birdBody() {
  const v = new Vox();
  for (let x = -9; x <= 9; x++) for (let y = -6; y <= 6; y++) for (let z = -5; z <= 5; z++) {
    if ((x / 8.6) ** 2 + (y / 5.1) ** 2 + (z / 4.6) ** 2 > 1) continue;
    const s = y + 0.16 * x;
    let c; if (s > 0.6) c = green(x, y, z); else if (s > -0.9) c = hash3(x, y, z + 7) < 0.5 ? '#7fa58a' : '#9cb8a2'; else c = hash3(x, y, z) < 0.3 ? '#dfe4dc' : '#eef1ea';
    if (x > 5 && y > -1.5 && y < 2.5 && s <= 0.6) c = hash3(x, y, z) < 0.5 ? '#eef1ea' : '#e2e6de';   // white collar under the gorget
    v.set(x, y, z, c);
  }
  // forked tail: green coverts, dark rectrices, white tips on the outer feathers
  for (let i = 0; i <= 9; i++) { const x = -7 - i, yc = -1 - i * 0.45, hw = Math.round(1 + i * 0.3), hy = Math.round(1 + i * 0.28);   // fanned: wider in y as it spreads
    for (let dy = -hy; dy <= hy; dy++) for (let z = -hw; z <= hw; z++) { const y = Math.round(yc + dy * 0.8); if (i >= 7 && Math.abs(dy) < 1) continue;   // fork notch
      const outer = Math.abs(dy) >= hy; const c = i < 3 ? green(x, y, z) : i < 5 ? (hash3(x, y, z) < 0.5 ? '#2a6a48' : '#3a5a40') : i >= 8 && outer ? '#f2f2ee' : (hash3(x, y, z) < 0.5 ? '#1e2a24' : '#28362e');
      v.set(x, y, z, c); } }
  // tucked feet
  for (const z of [-1, 1]) { v.set(2, -5, z, '#2a2420'); v.set(3, -6, z, '#2a2420'); }
  return v;
}
// Head + gorget + beak, built around the neck point N = (6, 2, 0) so it can counter-rotate against the body pitch.
const NECK = [6, 2, 0], HC = [8.6, 3.7, 0], HR = 4.3;
function birdHead() {
  const head = new Vox(), gor = new Vox();
  for (let x = 4; x <= 13; x++) for (let y = -1; y <= 8; y++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x - HC[0], (y - HC[1]) * 1.05, z - HC[2]); if (d > HR) continue;
    const s = y - 0.35 * (x - HC[0]);
    if (s < 2.7 && y < 3.3 && x > 5) { const r = hash3(x, y, z); gor.set(x, y, z, r < 0.18 ? '#ff5a6a' : r < 0.55 ? '#e01c36' : r < 0.85 ? '#b8102a' : '#7a0a1e'); continue; }
    head.set(x, y, z, s > 3.1 ? green(x, y, z) : (hash3(x, y, z) < 0.5 ? '#3a5a44' : '#2e4a38'));
  }
  // eye (black with a white glint) and the small white spot behind it, on both sides
  for (const sz of [1, -1]) { const zs = (x, y) => sz * Math.floor(Math.sqrt(Math.max(0, HR * HR - (x - HC[0]) ** 2 - ((y - HC[1]) * 1.05) ** 2)));
    for (const [x, y] of [[10, 4], [10, 5], [11, 4], [11, 5]]) head.set(x, y, zs(x, y), '#0a0a0c');
    head.set(11, 5, zs(11, 5) + sz, '#ffffff'); head.set(8, 5, zs(8, 5), '#f4f4f0'); }
  // needle beak, slightly drooping
  for (let x = 12; x <= 27; x++) { const y = Math.round(3.2 - (x - 12) * 0.05); head.set(x, y, 0, x > 24 ? '#6a6660' : x % 3 ? '#4a4642' : '#55504a'); if (x <= 15) { head.set(x, y - 1, 0, '#3a3634'); head.set(x, y, 1, '#4a4642'); head.set(x, y, -1, '#4a4642'); } }
  return { head, gor };
}
function wingBlade() {
  const v = new Vox();
  for (let j = 0; j <= 15; j++) { const off = Math.round(-0.38 * j), w0 = j < 11 ? -2 : -1, w1 = j < 13 ? 1 : 0;
    for (let x = w0; x <= w1; x++) v.set(x + off, j, 0, x === w1 ? '#7d8c84' : j > 11 ? '#3c4842' : '#4e5c55'); }
  return v;
}
function pixelHeart() {
  const rows = ['.XX.XX.', 'XWXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']; const v = new Vox();
  rows.forEach((r, yy) => [...r].forEach((ch, x) => { if (ch !== '.') v.set(x - 3, 3 - yy, 0, ch === 'W' ? '#ffd8e0' : '#ff2848', true); }));
  return v;
}

// ---------- garden ----------
function bush(seed, rx, ry) {
  const v = new Vox(); const C = ['#143a26', '#1b4a30', '#225a38', '#2c6a42', '#10301e'];
  for (let x = -rx; x <= rx; x++) for (let y = 0; y <= ry * 1.6; y++) for (let z = -6; z <= 6; z++) {
    const n = hash3(x + seed * 31, y, z + seed * 7); const d = (x / rx) ** 2 + ((y - ry * 0.5) / ry) ** 2 + (z / 6) ** 2; if (d > 1 + (n - 0.5) * 0.5) continue;
    v.set(x, y, z, C[Math.floor(hash3(x, y + seed, z) * 4.99)]); }
  return v;
}
function salviaSpike(h, col, seed) {
  const v = new Vox(); for (let y = 0; y <= h; y++) v.set(0, y, 0, '#2a6a3a');
  for (let y = Math.floor(h * 0.45); y <= h; y += 2) for (const s of [-1, 1]) { if (hash3(y, s, seed) < 0.25) continue; v.set(s, y, 0, col); v.set(s * 2, y + 1, 0, col); }
  v.set(0, h + 1, 0, col); return v;
}
// one scarlet trumpet flower: mouth at the local origin opening toward -x, tube running +x to the calyx
function trumpet(len = 9) {
  const v = new Vox();
  for (let i = 0; i <= len; i++) { const r = i < 2 ? 2.3 - i * 0.4 : 1.3 - (i - 2) * 0.05; const ri = Math.ceil(r);
    for (let y = -ri; y <= ri; y++) for (let z = -ri; z <= ri; z++) { const d = Math.hypot(y, z); if (d > r + 0.2) continue;
      if (i === 0 && d < r - 0.9) { v.set(i, y, z, '#ffd040'); continue; }   // golden throat at the mouth
      v.set(i, y, z, i < 2 ? (hash3(i, y, z) < 0.5 ? '#ff4a3a' : '#ff3a34') : hash3(i, y, z) < 0.5 ? '#e8243a' : '#d01a30'); } }
  for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) v.set(len + 1, y, z, '#3a7a3a');
  return v;
}
function leaf(len, seed) {
  const v = new Vox(); for (let i = 0; i <= len; i++) { const w = Math.round(Math.sin((i / len) * Math.PI) * 2.2); for (let z = -w; z <= w; z++) v.set(i, Math.round(i * 0.25), z, hash3(i, z, seed) < 0.5 ? '#2c7a40' : '#246a36'); }
  return v;
}
function fern(n, seed) {
  const v = new Vox(); for (let a = 0; a < 5; a++) { const ang = -1.1 + a * 0.55; for (let i = 0; i <= n; i++) { const k = i / n, x = Math.round(Math.sin(ang) * i), y = Math.round(i * Math.cos(ang) * (1 - 0.6 * k * k));
    v.set(x, y, 0, hash3(a, i, seed) < 0.5 ? '#1a4a2c' : '#1e5232'); if (i % 2 === 0 && i > 2) { v.set(x, y, 1, '#215a34'); v.set(x, y, -1, '#215a34'); } } }
  return v;
}

export function createScene({ canvas, W, H, from = 0, to, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(from, to);
  const R = rig({ canvas, W, H, lite }); const { scene } = R;
  const cnt = counter({ from, to });
  const NB = to <= 0 ? 0 : Math.max(1, Math.min(to, lite ? 12 : 16, Math.round(3 + 2.6 * Math.log10(to))));

  // ---- bird ----
  const root = new THREE.Group(), pitchG = new THREE.Group(); root.add(pitchG); scene.add(root);
  pitchG.add(R.vobj(birdBody()));
  const { head, gor } = birdHead();
  const headP = new THREE.Group(); headP.position.set(NECK[0] * S, NECK[1] * S, 0); pitchG.add(headP);
  headP.add(R.vobj(head, { center: NECK }));
  const gorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.35, emissive: '#ff1838', emissiveIntensity: 0.12 }); R.disposables.push(gorMat);
  headP.add(R.vobj(gor, { center: NECK, mat: gorMat }));
  const tip = new THREE.Object3D(); tip.position.set((27.5 - NECK[0]) * S, (2.4 - NECK[1]) * S, 0); headP.add(tip);
  // wings: a solid blade + a translucent figure-eight blur fan per side (opacity weighted to the stroke reversals)
  const bladeG = mesh(wingBlade(), { scale: S, jitter: 0.04 }).solid; R.disposables.push(bladeG);
  const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, transparent: true, opacity: 0.9 }); R.disposables.push(wingMat);
  const K = lite ? 5 : 7, wings = [];
  for (const side of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(2.2 * S, 3.6 * S, side * 2.2 * S); sh.rotation.x = -side * 0.32; pitchG.add(sh);
    const solid = new THREE.Mesh(bladeG, wingMat); solid.castShadow = true; const piv = new THREE.Group(); piv.add(solid); sh.add(piv);
    const ghosts = []; for (let k = 0; k < K; k++) { const a = k / (K - 1); const m = new THREE.MeshBasicMaterial({ color: side > 0 ? '#a8c8c0' : '#7a968e', transparent: true, depthWrite: false, opacity: (0.035 + 0.11 * Math.abs(2 * a - 1) ** 2.5) * (side > 0 ? 1 : 0.6) });
      R.disposables.push(m); const g = new THREE.Mesh(bladeG, m); const gp = new THREE.Group(); gp.add(g); gp.rotation.z = lerp(-1.15, 0.95, a); sh.add(gp); ghosts.push(gp); }
    wings.push({ piv, side, ghosts });
  }
  // the glowing heart on the chest + its light
  const heart = R.vobj(pixelHeart(), { scale: 0.5, shadow: false }); heart.position.set(1.6 * S, -0.8 * S, 4.6 * S + 0.5); pitchG.add(heart);
  const hGlow = R.glow('#ff2a50', 4.5, 0.3, heart); hGlow.position.z = 0.2;
  const hLight = new THREE.PointLight('#ff3050', 0, 26, 1.4); hLight.position.set(1.8 * S, -0.6 * S, 6); pitchG.add(hLight);

  // ---- poses: flight (level, fast) -> hover (tail down, head counter-rotated) ----
  const BY = 24, X0 = -74, X1 = 0;
  const pose = (t, h) => { const k = cnt.frac(t); root.position.set(lerp(X0, X1, k), BY, 0); pitchG.rotation.z = lerp(-0.05, 0.34, h); headP.rotation.z = -0.82 * pitchG.rotation.z; };
  const wp = new THREE.Vector3();
  // flower placement: the beak tip at the final hover pose goes 2 units into the trumpet's mouth
  pose(9, 1); root.updateMatrixWorld(true); tip.getWorldPosition(wp); const TIP = wp.clone();
  pose(0, 0); root.updateMatrixWorld(true); heart.getWorldPosition(wp); const HX0 = wp.x, HY = wp.y;
  const HX1 = HX0 + (X1 - X0);

  // ---- garden: the flower the bird is heading for ----
  const fl = new THREE.Group(); scene.add(fl); const FS = 0.85, Q = FS / 0.55;
  const mouth = new THREE.Vector3(TIP.x - 2.0, TIP.y, 0);
  const stemX = mouth.x + 10 * FS + 0.5;
  { const sv = new Vox(); for (let y = -80; y <= 2; y++) { const x = Math.round(Math.sin(y * 0.07) * 1.2); sv.set(x, y, 0, '#2c6a36'); sv.set(x + 1, y, 0, '#246030'); }
    const st = R.vobj(sv, { scale: FS }); st.position.set(stemX, mouth.y, 0); fl.add(st);
    const main = R.vobj(trumpet(), { scale: FS }); main.position.copy(mouth); fl.add(main);
    const f2 = R.vobj(trumpet(8), { scale: FS }); f2.position.set(stemX + 5.4 * Q, mouth.y + 3.2 * Q, -1); f2.rotation.z = Math.PI + 0.5; fl.add(f2);
    const f3 = R.vobj(trumpet(8), { scale: FS }); f3.position.set(mouth.x + 1.2 * Q, mouth.y - 6.5 * Q, 1.5); f3.rotation.z = -0.55; fl.add(f3);
    const f4 = R.vobj(trumpet(7), { scale: FS }); f4.position.set(stemX + 4.2 * Q, mouth.y - 11 * Q, 0.5); f4.rotation.z = Math.PI + 0.35; fl.add(f4);
    for (const [dy, s, len] of [[-4, 1, 9], [-9, -1, 8], [-15, 1, 10], [-21, -1, 9], [-27, 1, 10]]) { const lf = R.vobj(leaf(len, dy), { scale: FS }); lf.position.set(stemX + 0.4, mouth.y + dy * Q, 0); lf.rotation.y = s > 0 ? 0 : Math.PI; lf.rotation.z = 0.25; fl.add(lf); }
    const bud = new Vox(); bud.box(0, 0, -1, 1, 3, 1, '#d8283a'); bud.box(0, -1, 0, 1, -1, 0, '#3a7a3a'); const b = R.vobj(bud, { scale: FS }); b.position.set(stemX - 0.2, mouth.y + 2.0 * Q, 0); fl.add(b); }

  // ---- garden beds (near) and a fern hedge behind (slight parallax) ----
  const near = new THREE.Group(), mid = new THREE.Group(); scene.add(near, mid);
  const groundV = new Vox(); for (let x = -40; x <= 40; x++) for (let z = -6; z <= 6; z++) { groundV.set(x, 0, z, hash3(x, 0, z) < 0.5 ? '#163a24' : '#1c4a2c'); groundV.set(x, -1, z, '#14301e'); }
  const gTile = R.vobj(groundV, { scale: 1.2, shadow: false }); for (let k = -3; k <= 1; k++) { const g = k === -3 ? gTile : gTile.clone(); g.position.set(k * 97, -8, 0); near.add(g); }
  const deep = new THREE.Mesh(new THREE.BoxGeometry(600, 80, 20), new THREE.MeshStandardMaterial({ color: '#0f2618', roughness: 1 })); deep.position.set(-80, -50.5, -2); near.add(deep); R.disposables.push(deep.geometry, deep.material);
  const NBU = lite ? 14 : 22;
  for (let k = 0; k < NBU; k++) { const x = -150 + k * (210 / NBU) + hash3(k, 1, 5) * 6; const bz = R.vobj(bush(k, 6 + Math.round(hash3(k, 2, 5) * 5), 4 + Math.round(hash3(k, 3, 5) * 3)), { scale: 0.75, shadow: false });
    bz.position.set(x, -7.5, -4 + hash3(k, 4, 5) * 10); near.add(bz);
    if (hash3(k, 5, 5) < 0.75) { const n = 2 + Math.floor(hash3(k, 6, 5) * 3); for (let j = 0; j < n; j++) { const col = ['#8a5ad8', '#ff4a5a', '#e84a8a', '#a070ff'][Math.floor(hash3(k, j, 7) * 3.99)];
      const sp = R.vobj(salviaSpike(10 + Math.round(hash3(k, j, 8) * 8), col, k * 10 + j), { scale: 0.6, shadow: false }); sp.position.set(x - 4 + j * 3.2 + hash3(k, j, 9) * 1.5, -3, 3 + hash3(k, j, 4) * 4); sp.rotation.z = (hash3(k, j, 3) - 0.5) * 0.3; near.add(sp); } } }
  for (let k = 0; k < (lite ? 9 : 15); k++) { const b = R.vobj(bush(k + 60, 9, 6), { scale: 0.9, shadow: false }); b.position.set(-170 + k * 17 + hash3(k, 1, 11) * 6, -5, -34); mid.add(b);
    if (k % 2 === 0) { const f = R.vobj(fern(14 + Math.round(hash3(k, 3, 11) * 6), k), { scale: 0.9, shadow: false }); f.position.set(-165 + k * 17, 1, -30); f.rotation.y = hash3(k, 4, 11) * 3; mid.add(f); } }

  // ---- the heartbeat trace: a fat line (soft glow + hot core) through a precomputed ECG polyline ----
  const ZT = -0.8, pts = [[HX0 - 80, HY]];
  const spacing = NB ? (HX1 - HX0) / NB : 1, w = Math.min(spacing * 0.9, 12), hs = Math.min(1, w / 6);
  const beatT = [];
  for (let i = 0; i < NB; i++) { const xb = HX0 + (HX1 - HX0) * (i + 0.5) / NB; beatT.push(cnt.tAt(from + (to - from) * (i + 0.5) / NB));
    for (const [dx, dy] of [[-0.5, 0], [-0.4, 0], [-0.32, 1.0], [-0.24, 0], [-0.1, 0], [-0.05, -1.4], [0, 9.5], [0.06, -3.0], [0.12, 0], [0.22, 0], [0.32, 1.9], [0.42, 0]]) pts.push([xb + dx * w, HY + dy * (dy > 5 ? lerp(0.75, 1, hs) : hs)]); }
  pts.push([HX1 + 40, HY]);
  const MAXP = pts.length + 2, posArr = new Float32Array(MAXP * 3), colArr = new Float32Array(MAXP * 3);
  const mkLine = (color, opacity) => { const g = new LineGeometry(); g.setPositions(posArr); g.setColors(colArr); const m = new LineMaterial({ color, linewidth: 1, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    m.resolution.set(W, H); const l = new Line2(g, m); l.frustumCulled = false; scene.add(l); R.disposables.push(g, m); return l; };
  const glowL = mkLine('#ff2a50', 0.55), coreL = mkLine('#ffd6de', 1);
  const out = [];
  function setTrace(headX, headY, boost) {
    out.length = 0; for (const p of pts) { if (p[0] >= headX) break; out.push(p); }
    const last = out[out.length - 1], nx = pts[out.length]; if (nx) { const k = (headX - last[0]) / Math.max(1e-6, nx[0] - last[0]); out.push([headX, lerp(last[1], nx[1], k)]); }
    out.push([headX, headY]);
    for (const L of [glowL, coreL]) { const s = L.geometry.attributes.instanceStart.data.array, c = L.geometry.attributes.instanceColorStart.data.array;
      for (let i = 0; i < out.length - 1; i++) { const a = out[i], b = out[i + 1]; s.set([a[0], a[1], ZT, b[0], b[1], ZT], i * 6);
        const fa = clamp01(0.18 + 0.82 * Math.exp(-(headX - a[0]) / 48) + boost), fb = clamp01(0.18 + 0.82 * Math.exp(-(headX - b[0]) / 48) + boost);
        c.set([fa, fa, fa, fb, fb, fb], i * 6); }
      L.geometry.attributes.instanceStart.data.needsUpdate = true; L.geometry.attributes.instanceColorStart.data.needsUpdate = true; L.geometry.instanceCount = out.length - 1; }
  }

  // fireflies
  const NF = lite ? 14 : 30; const ffG = new THREE.BufferGeometry(); ffG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3));
  const ffM = new THREE.PointsMaterial({ size: 1.4 * R.pxPerUnit, sizeAttenuation: false, map: R.gTex, color: '#d8ff80', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const ff = new THREE.Points(ffG, ffM); ff.frustumCulled = false; scene.add(ff); R.disposables.push(ffG, ffM); const ffp = ffG.attributes.position;

  // lights: cool moonlight key + sky/ground hemisphere + a cool rim from behind
  scene.add(new THREE.HemisphereLight('#7890c8', '#0c1810', 0.75));
  const key = new THREE.DirectionalLight('#c4d2f4', 1.9); key.castShadow = true; const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8aa8ff', 0.9); rim.position.set(60, 40, -80); scene.add(rim);

  // ~42 units of width in flight, ~54 at the hover; wide (desktop) stages keep at least ~46 units of height instead
  const camZoom = (up) => Math.min(96 / lerp(42, 54, up), 96 / (R.aspect * lerp(40, 46, up)));
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1;
    const hov = smooth(seg(t, cnt.c1 - 0.7, cnt.c1 + 0.05)), up = smooth(seg(t, 1.5, 2.8));
    pose(t, hov);
    root.position.y += Math.sin(t * 2 * Math.PI * 2.1) * 0.45 * hov + Math.sin(t * 9) * 0.12 * (1 - hov);
    root.position.x += hov * Math.max(0, Math.sin((t - cnt.c1) * 2 * Math.PI * 1.6)) * -0.35 * clamp01(ts * 4);   // tiny sips
    // wings: fore/aft sweep, real blade sampled at ~11 Hz, blur fan always on
    for (const wg of wings) { const ph = t * 2 * Math.PI * 11.3 + (wg.side > 0 ? 0 : 0.6); wg.piv.rotation.z = -0.1 + 1.05 * Math.sin(ph); wg.piv.rotation.x = 0.18 * Math.cos(ph) * wg.side;
      wg.ghosts.forEach((g, i) => { g.rotation.x = 0.16 * Math.cos(i) * wg.side; }); }
    // heartbeats tied to the count; on the guess a big flare, then a calm resting beat
    let p = 0; for (let i = 0; i < NB; i++) p = Math.max(p, pulse(t - beatT[i], 9));
    const fin = ts > 0 && to > 0 ? pulse(ts, 3.2) : 0; const restB = ts > 0.25 && to > 0 ? 0.35 * Math.max(0, Math.sin((ts - 0.25) * 2 * Math.PI * 1.8)) ** 6 : 0;
    const hb = Math.max(p, fin * 1.3, restB);
    heart.scale.setScalar(1 + 0.55 * hb); hGlow.material.opacity = 0.18 + 0.5 * Math.min(1, hb); hGlow.scale.setScalar(1 + 1.1 * hb);
    hLight.intensity = 6 + 120 * hb; gorMat.emissiveIntensity = 0.12 + 0.5 * hb;
    root.updateMatrixWorld(true); heart.getWorldPosition(wp);
    setTrace(Math.min(wp.x, HX1 + 0.4), lerp(HY, wp.y, hov), 0.55 * fin);
    const z = camZoom(up), lw = R.pxPerUnit * z;
    glowL.material.linewidth = 1.7 * lw * (1 + 0.5 * fin); coreL.material.linewidth = Math.max(1.5, 0.42 * lw);
    glowL.material.opacity = 0.5 + 0.35 * fin;
    // camera follows the bird, then eases back to frame the bird, the flower and the trace behind
    const cx = root.position.x + lerp(9, 3, up), cy = BY - 2;
    R.look(cx, cy, 0, z);
    key.position.set(cx - 40, 90, 70); key.target.position.set(cx, 10, 0);
    mid.position.x = cx * 0.25;   // parallax for the ortho camera
    for (let i = 0; i < NF; i++) { const ph = hash3(i, 1, 2) * 6.28; ffp.setXYZ(i, -130 + hash3(i, 2, 2) * 190 + Math.sin(t * 0.9 + ph) * 2.5, -2 + hash3(i, 3, 2) * 30 + Math.sin(t * 1.3 + ph * 2) * 1.6, 6 + hash3(i, 4, 2) * 8); }
    ffp.needsUpdate = true; ffM.opacity = 0.55 + 0.35 * Math.sin(t * 5);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
