// Dec 8 (Kytheros Day 29) Q6 answer animation: "Shuttlecock feathers" (How many feathers are on a feather badminton shuttlecock?).
// A giant feather shuttlecock stands cork-down on a green badminton court in front of the net: white kidskin cork dome with a navy/red tape band,
// tan cork top. One white goose feather flies in from the left and plugs into the cork per count step (evenly spaced around the ring, the
// ring shaped only by the guess, capped at 24 drawn; the counter still runs to the real guess), with a puff of down and a little squash.
// At the guess the binding threads wrap the skirt, the shuttle pops up and does a cork-first flip like a real shot, lands upright,
// the feathers glow warm and a golden sparkle burst fires. Set dressing: net with white tape, a racket leaning on the post, a shuttle tube.
// Nothing on screen depends on the real answer.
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
export const UNIT = 'FEATHERS';
export const UNIT1 = 'FEATHER';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 92, CAP = 24;

// ---------------- models (fine voxels; FS world units each; y up) ----------------
const FS = 0.5;                       // shuttle / net / racket voxel size
const CR = 17, CBAND = 8;             // cork dome radius and band height (fine voxels)
const FL = 62, CONE = 0.36;           // feather length (fine) and lean of the skirt
const R0 = 11;                        // feather sockets radius on the cork top (fine)
function corkVox() { const v = new Vox(); const top = CR + CBAND;
  for (let x = -CR; x <= CR; x++) for (let z = -CR; z <= CR; z++) for (let y = 0; y <= top; y++) {
    const rr = Math.hypot(x, z); let inside;
    if (y <= CR) inside = Math.hypot(x, y - CR, z) <= CR + 0.3; else inside = rr <= CR - 0.6 - (y - CR) * 0.12;
    if (!inside) continue; const h = hash3(x, y, z);
    let c = h > 0.6 ? '#fbfaf6' : '#f3f1ea';                                        // white kidskin dome
    if (y > CR) c = y >= top ? (h > 0.5 ? '#c99a5d' : '#b8874b') : (y <= CR + 3 ? '#1d3f8f' : y <= CR + 5 ? '#e23b3b' : '#1d3f8f');   // navy/red tape band, cork top
    if (y === top && rr < R0 - 3) c = h > 0.5 ? '#d6ad74' : '#c49559';
    v.set(x, y, z, c); }
  return v; }
function featherVox() { const v = new Vox();   // local: base at y=0, along +y; vane spans x, 1 voxel thick (z)
  const hw = (y) => y < 22 ? 0 : y < 27 ? 1.2 + (y - 22) * 0.65 : y < 50 ? 4.4 + (y - 27) * 0.1 : 6.7 * Math.sqrt(Math.max(0, 1 - ((y - 50) / (FL - 50)) ** 2));
  for (let y = 0; y <= FL; y++) { const w = hw(y);
    if (y < 24) { v.set(0, y, 0, '#efe8d6'); v.set(1, y, 0, '#e4dcc6'); continue; }
    for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) { if (Math.abs(x) > w + 0.2) continue; const h = hash3(x, y, 7);
      let c = x === 0 ? '#e9e1cc' : (Math.abs(x) >= w - 0.8 ? '#e9edf4' : h > 0.82 ? '#f2f4f8' : '#ffffff');
      if ((y + Math.abs(x) * 2) % 9 === 0 && x !== 0 && Math.abs(x) < w - 1) c = '#edf0f5';   // faint barb lines
      v.set(x, y, 0, c); } }
  return v; }
function threadVox(rad, y0) { const v = new Vox(); const n = Math.ceil(rad * 8);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; v.set(Math.cos(a) * rad, y0, Math.sin(a) * rad, '#f4efe0'); v.set(Math.cos(a) * rad, y0 + 2, Math.sin(a) * rad, '#f4efe0'); }
  return v; }
function courtVox() { const v = new Vox();
  for (let x = -50; x <= 50; x++) for (let z = -24; z <= 46; z++) { const h = hash3(x, 3, z);
    const line = (z === 9 || z === 10) || (z === 37 || z === 38) || ((x === -27 || x === -26) && z <= 38) || ((x === 27 || x === 26) && z <= 38);
    v.set(x, 0, z, '#2f6a42'); v.set(x, 1, z, line ? '#f4f4ee' : h > 0.9 ? '#3f9a5a' : h > 0.45 ? '#37905a' : '#348a53'); }
  return v; }
function netVox() { const v = new Vox(); const X = 92, NB = 22, NT = 60, POST = '#2b3550';
  for (const sx of [-1, 1]) { for (let y = 0; y <= NT + 4; y++) for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) v.set(sx * (X + dx), y, dz, POST);
    v.box(sx * (X - 2), 0, -2, sx * (X + 3), 1, 3, '#1d2438'); v.box(sx * X, NT + 4, 0, sx * (X + 1), NT + 5, 1, '#e8e8e8'); }
  for (let x = -X + 2; x <= X - 2; x++) for (let y = NB; y <= NT; y++) { if (y >= NT - 2) { v.set(x, y, 0, '#f6f6f2'); continue; }
    if (x % 4 === 0 || y % 4 === 0) v.set(x, y, 0, (x + y) % 8 === 0 ? '#3b4566' : '#2a3150'); }
  for (let x = -X + 2; x <= X - 2; x++) v.set(x, NB - 1, 0, '#f6f6f2');
  return v; }
function racketVox() { const v = new Vox(); const FR = '#1a2b6d', FR2 = '#e23b3b', STR = '#f1f1ea';   // local: handle bottom at y=0, head up, in the x-y plane
  const cy = 98, ax = 18, ay = 24;
  for (let x = -ax - 2; x <= ax + 2; x++) for (let y = cy - ay - 2; y <= cy + ay + 2; y++) { const e = (x / ax) ** 2 + ((y - cy) / ay) ** 2; const e2 = (x / (ax - 2)) ** 2 + ((y - cy) / (ay - 2)) ** 2;
    if (e <= 1.0 && e2 >= 0.94) { v.set(x, y, 0, (y > cy + 8 && x > 0 && x < 9) ? FR2 : FR); v.set(x, y, 1, FR); } else if (e2 < 0.94 && (x % 3 === 0 || (y - cy) % 3 === 0)) v.set(x, y, 0, STR); }
  for (let y = 36; y <= cy - ay; y++) { v.set(0, y, 0, FR); v.set(0, y, 1, FR); if (y > cy - ay - 8) { const s = Math.round((y - (cy - ay - 8)) * 0.9); v.set(-s, y, 0, FR); v.set(s, y, 0, FR); } }
  for (let y = 0; y < 36; y++) for (let x = -2; x <= 2; x++) for (let z = -1; z <= 2; z++) { if (Math.abs(x) === 2 && (z === -1 || z === 2)) continue; v.set(x, y, z, y < 2 ? '#1a1d2b' : (y + x) % 5 === 0 ? '#d9d9d2' : '#f5f5ef'); }
  return v; }
function tubeVox() { const v = new Vox(); const L = 56, RT = 8;   // shuttle tube lying along x, fine voxels
  for (let x = 0; x <= L; x++) for (let y = -RT; y <= RT; y++) for (let z = -RT; z <= RT; z++) { const r = Math.hypot(y, z); if (r > RT + 0.3) continue;
    if (x < L - 1 && r < RT - 1.2) continue;
    let c = x < 6 ? '#e8e8e2' : (x > 22 && x < 34) ? (x > 26 && x < 30 ? '#e23b3b' : '#f6f6f0') : (hash3(x, y, z) > 0.8 ? '#24489e' : '#1d3f8f');
    if (x >= L - 1 && r < RT - 1.2) c = '#151a2a'; v.set(x, y, z, c); }
  for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(y, z); if (d > 6) continue; const xx = L - 1 + Math.round(Math.sqrt(Math.max(0, 36 - d * d)) * 0.6); v.set(xx, y, z, '#f3f1ea'); }   // a cork peeking out
  return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NN = Math.min(CAP, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3));   // time at which lvAt reaches lv
  const any = to > from;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02, envMapIntensity: 0.6 }); disposables.push(mat);
  const featherMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0 }); disposables.push(featherMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return solid; };
  const mk = (geo, m = mat, cast = true, recv = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#ffc98a', 0, 34, -40), halo2 = mkHalo(110, '#fff0b8', 0, 34, -30); halo2.material.opacity = 0;
  const shadowTex = gradTex([[0, 0.55], [0.6, 0.25], [1, 0]]); disposables.push(shadowTex);

  // set dressing
  const court = mk(geoOf(courtVox(), { jitter: 0.03 }), mat, false, true); court.position.set(0, -2, 0); scene.add(court);
  const net = mk(geoOf(netVox(), { jitter: 0.02, scale: FS }), mat, true, true); net.position.set(0, 0, -16); scene.add(net);
  const racket = mk(geoOf(racketVox(), { jitter: 0.02, scale: FS }), mat, true, true); racket.scale.setScalar(0.78); racket.position.set(36, 0.2, -13.4); racket.rotation.set(-0.1, 0.3, 0.2); scene.add(racket);
  const tube = mk(geoOf(tubeVox(), { jitter: 0.02, scale: FS }), mat, true, true); tube.position.set(-38, 4, 10); tube.rotation.set(0, -0.28, 0); scene.add(tube);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), new THREE.MeshBasicMaterial({ map: shadowTex, color: '#000000', transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.set(0, 0.06, 0); scene.add(blob); disposables.push(blob.geometry, blob.material);

  // the shuttlecock: root (hop) > flip pivot (centre of mass) > body (cork + feathers)
  const root = new THREE.Group(); scene.add(root); const flip = new THREE.Group(); root.add(flip); const body = new THREE.Group(); flip.add(body);
  const PIV = 22, S = 1.3; flip.position.y = PIV; body.position.y = -PIV;
  const cork = mk(geoOf(corkVox(), { jitter: 0.02, scale: FS, center: [0, 0, 0], aoStrength: 0.7 }), mat, true, true); body.add(cork);
  const corkTop = (CR + CBAND) * FS; const sockY = corkTop - 1.6;
  const fGeo = geoOf(featherVox(), { jitter: 0.02, scale: FS, aoStrength: 0.4 });
  const up = new THREE.Vector3(), rad = new THREE.Vector3(), tan = new THREE.Vector3(), zz = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const feathers = Array.from({ length: NN }, (_, k) => { const phi = Math.PI / 2 + (k / Math.max(1, NN)) * Math.PI * 2 * (k % 2 ? 1 : 1);   // start front-centre, go round
    // insertion order: alternate front/back halves so the ring fills evenly
    const c = Math.cos(phi), s = Math.sin(phi);
    up.set(Math.sin(CONE) * c, Math.cos(CONE), Math.sin(CONE) * s); tan.set(-s, 0, c); zz.crossVectors(tan, up);
    const q = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(tan, up, zz));
    const pos = new THREE.Vector3(R0 * FS * c, sockY, R0 * FS * s);
    const o = mk(fGeo, featherMat, true, true); o.visible = false; body.add(o);
    return { o, q, pos, phi }; });
  // order of arrival: spread around the ring (golden-ratio stepping) so partial skirts look balanced
  const order = feathers.map((f, k) => ({ f, key: ((k * 0.618034) % 1) })).sort((a, b) => a.key - b.key).map((x) => x.f);
  order.forEach((f, j) => { f.ta = tInv((j + 1) / NN); f.j = j; f.qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9 + hash3(j, 1, 3) * 0.6, -0.8, 1.3 + hash3(j, 2, 3) * 0.8));
    f.start = new THREE.Vector3(-58 - hash3(j, 3, 3) * 8, 46 + hash3(j, 4, 3) * 10, 8 + hash3(j, 5, 3) * 6); });
  const threadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, transparent: true, opacity: 0 }); disposables.push(threadMat);
  const threads = [16, 26].map((h) => { const r = R0 + h * Math.sin(CONE) + 0.6, y = (sockY / FS) + h * Math.cos(CONE); const g = geoOf(threadVox(r, Math.round(y)), { jitter: 0.02, scale: FS, aoStrength: 0 }); const o = mk(g, threadMat, false, false); body.add(o); return o; });

  // light: warm gym key, cool fill, warm rim
  scene.add(new THREE.HemisphereLight('#fff6e4', '#3a5a40', 0.95));
  const key = new THREE.DirectionalLight('#fff1d6', 2.9); key.position.set(-45, 85, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -30, near: 1, far: 320 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, 18, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffcf8a', 1.5); rim.position.set(55, 35, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a9c2ff', 0.6); fill.position.set(-50, 12, 45); scene.add(fill);

  // particles (overlay): down puffs at each new feather, gold burst at the guess
  const hh = VW / aspect / 2; const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false, additive = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 72; const burst = mkPoints(NB, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 16 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const PER = lite ? 5 : 8; const down = mkPoints(PER * 3, 1.6, 0.9, false, false);
  const ND = lite ? 10 : 18; const dust = mkPoints(ND, 2.2, 0.5, false, false); dust.material.color.set('#e9f2e4');

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.36, 1).normalize(); const target = new THREE.Vector3(0, 29, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmp = new THREE.Vector3(), qTmp = new THREE.Quaternion(); const FLY = 0.34;
  function update(t) {
    const cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // feathers fly in from the left, tumbling, and plug into the cork
    let lastTa = -9;
    order.forEach((f) => { const dur = Math.min(FLY, Math.max(0.12, f.ta - 0.06)); const u = (t - (f.ta - dur)) / dur;
      if (u < 0) { f.o.visible = false; return; } f.o.visible = true; if (t >= f.ta) lastTa = Math.max(lastTa, f.ta);
      const k = clamp01(u); const e = 1 - (1 - k) ** 2;
      if (k >= 1) { const dt = t - f.ta; const wob = Math.exp(-14 * dt) * Math.sin(dt * 50) * 0.06; f.o.position.copy(f.pos); f.o.quaternion.copy(f.q); if (wob) { qTmp.setFromAxisAngle(tmp.set(Math.cos(f.phi), 0, Math.sin(f.phi)).cross(up.set(0, 1, 0)).normalize(), wob); f.o.quaternion.premultiply(qTmp); } return; }
      f.o.position.lerpVectors(f.start, f.pos, e); f.o.position.y += Math.sin(k * Math.PI) * 10 + (1 - k) * 4 * Math.sin(k * 9);
      f.o.position.addScaledVector(tmp.set(Math.cos(f.phi), 0.6, Math.sin(f.phi)), (1 - e) * 0);
      f.o.quaternion.slerpQuaternions(f.qs, f.q, smooth(clamp01(k * 1.15))); });
    const bump = lastTa > 0 ? Math.exp(-12 * (t - lastTa)) : 0;
    // finale: threads wrap, pop up + cork-first flip, land, glow
    const hopK = any ? seg(t, c1 + 0.12, c1 + 0.72) : 0; const hop = Math.sin(hopK * Math.PI) * 9;
    const lk = ts - 0.72; const land = any && lk > 0 ? Math.exp(-9 * lk) * Math.sin(lk * 28) * 0.08 : 0;
    root.position.set(0, hop - 6 * (1 - kin), 0);
    root.scale.set(S * (1 + 0.03 * bump - land * 0.6), S * (1 - 0.045 * bump + land), S * (1 + 0.03 * bump - land * 0.6));
    const fk = smooth(hopK); flip.rotation.set(0, Math.sin(t * 1.7) * 0.06, -fk * Math.PI * 2);
    const thK = any && NN >= 2 ? smooth(seg(t, c1 - 0.05, c1 + 0.2)) : 0; threadMat.opacity = thK; threads.forEach((o, i) => { o.visible = thK > 0.01; const s = 1 + 0.25 * (1 - thK); o.scale.set(s, 1, s); o.rotation.y = (1 - thK) * (i ? -2 : 2); });
    featherMat.emissiveIntensity = any ? 0.42 * seg(t, c1 + 0.55, c1 + 0.8) * (1 - 0.45 * seg(t, c1 + 0.9, c1 + 1.25)) : 0;
    blob.scale.setScalar(1 - 0.35 * Math.sin(hopK * Math.PI)); blob.material.opacity = 1 - 0.5 * Math.sin(hopK * Math.PI);
    net.rotation.x = Math.sin(t * 2.1) * 0.006; racket.rotation.z = 0.2 + (any ? Math.exp(-8 * Math.max(0, ts - 0.75)) * Math.sin(Math.max(0, ts - 0.75) * 30) * 0.015 * (ts > 0.75 ? 1 : 0) : 0);
    // down puffs at the three newest sockets
    { const a = down.geometry.attributes.position; root.updateMatrixWorld(true); const near = order.filter((f) => t >= f.ta && t < f.ta + 0.32).slice(-3);
      for (let i = 0; i < PER * 3; i++) { const f = near[Math.floor(i / PER)]; if (!f) { a.setXYZ(i, -999, -999, 10); continue; } const k = (t - f.ta) / 0.32; const j = i % PER; const an = j / PER * 6.283 + f.j;
        tmp.copy(f.pos).applyMatrix4(body.matrixWorld); a.setXYZ(i, tmp.x + Math.cos(an) * (1.5 + 7 * k), tmp.y + 1 + Math.sin(an) * (1 + 4 * k) + 3 * k - 4 * k * k, tmp.z + 10); }
      a.needsUpdate = true; down.material.opacity = 0.85 * (near.length ? 1 - clamp01(((t - (near[near.length - 1]?.ta ?? t)) / 0.32) ** 2) * 0.5 : 0); }
    // court dust puff where the cork lands after the flip
    { const lk2 = ts - 0.72; const a = dust.geometry.attributes.position; const on = any && lk2 > 0 && lk2 < 0.5; const k = clamp01(lk2 / 0.5);
      for (let i = 0; i < ND; i++) { const an = (i / ND) * 6.283 + 0.3; a.setXYZ(i, on ? Math.cos(an) * (7 + 14 * easeOutCubic(k)) : -999, on ? 1.5 + Math.abs(Math.sin(an)) * 2 + 3 * k - 3 * k * k : -999, on ? Math.sin(an) * 6 + 12 : -999); }
      a.needsUpdate = true; dust.material.opacity = 0.55 * (1 - k); }
    // burst on the guess
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.62, c1 + 1.25); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (8 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && any;
      a.setXYZ(i, vis ? Math.cos(p.a) * r * 0.95 : -999, vis ? 36 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 30); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo.material.opacity = 0.38 + 0.14 * lvAt(t); halo2.material.opacity = any ? 0.55 * Math.exp(-3 * Math.max(0, ts - 0.6)) * seg(t, c1 + 0.6, c1 + 0.75) : 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
