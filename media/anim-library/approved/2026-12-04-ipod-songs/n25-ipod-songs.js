// Dec 4 (Kytheros Day 25) Q6 answer animation: "Songs into the iPod" (How many songs did Apple say the first iPod could hold in 2001?).
// The original white iPod (monochrome LCD, scroll wheel with four button glyphs, chrome back, white earbud cord) floats at a 3/4 angle
// over a cool glow. Colourful voxel music notes stream in from the left and get swallowed by the screen, one per count step; every
// arrival scrolls the list highlight, nudges the thumb on the wheel and fills the storage bar (bar = count / guess, so it is full at
// the guess and nothing hints at the real number). Then the iPod hops and bursts into sparkles. Count UP from 0; plays for any guess.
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
export const UNIT = 'SONGS';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- models ----------------
// iPod 1st gen proportions: 61 x 100 x 20 mm  ->  25 x 41 x 8 voxels. Local x -12..12, y 0..40, z 0..7 (front faces +z).
const BW = 12, BH = 40, BZ = 7, CR_ = 3.2;   // half width, height, top z, corner radius
const inBody = (x, y) => { const dx = Math.max(0, Math.abs(x) - (BW - CR_)), dy = Math.max(0, Math.max(CR_ - y, y - (BH - CR_))); return dx * dx + dy * dy <= CR_ * CR_ + 0.6; };
const WX = 0, WY = 14, WR = 10;   // scroll wheel centre / radius
const LCD = { x0: -8, x1: 8, y0: 27, y1: 37 };
const GRAY = '#6a6d75', DARK = '#23262e';
function ipodVox() {
  const v = new Vox(); const WHITE = '#f6f5f0', WHITE2 = '#ebeae4', EDGE = '#dcdbd4', CHR = '#cfd4de', CHRD = '#a5acbb';
  for (let y = 0; y <= BH; y++) for (let x = -BW; x <= BW; x++) { if (!inBody(x, y)) continue;
    for (let z = 0; z <= BZ; z++) { const back = z <= 2; v.set(x, y, z, back ? (z === 0 ? CHRD : CHR) : (z === BZ ? (hash3(x, y, 3) > 0.93 ? WHITE2 : WHITE) : WHITE2)); } }
  // chrome lip around the seam between the plastic front and the steel back
  for (let y = 0; y <= BH; y++) for (let x = -BW; x <= BW; x++) { if (!inBody(x, y)) continue; const edge = !inBody(x - 1, y) || !inBody(x + 1, y) || !inBody(x, y - 1) || !inBody(x, y + 1);
    if (edge) { v.set(x, y, 3, CHR); v.set(x, y, 4, '#bcc2cf'); } }
  // LCD: dark bezel, recessed pale backlit screen
  v.box(LCD.x0 - 1, LCD.y0 - 1, BZ, LCD.x1 + 1, LCD.y1 + 1, BZ, '#30333b');
  for (let x = LCD.x0; x <= LCD.x1; x++) for (let y = LCD.y0; y <= LCD.y1; y++) v.set(x, y, BZ, '#d4e4e6');
  // list rows on the screen: title bar, three track rows (a play triangle in the first column)
  const row = (y, x0, x1, c = DARK) => v.box(x0, y, BZ, x1, y, BZ, c);
  row(36, -7, -1); row(36, 4, 7);                      // title + battery
  for (const [y, x1] of [[33, 6], [31, 4], [29, 7]]) { row(y, -4, x1); v.set(-7, y, BZ, DARK); }
  // wheel: slightly cooler ring, groove, centre button
  for (let x = -WR - 1; x <= WR + 1; x++) for (let y = WY - WR - 1; y <= WY + WR + 1; y++) { const r = Math.hypot(x - WX, y - WY); if (r > WR + 0.6) continue;
    v.set(x, y, BZ, r > WR - 0.4 ? '#c9c8c0' : r < 4.6 && r > 3.6 ? '#bfbeb6' : r < 3.7 ? '#f9f9f5' : '#e1e0d9'); }
  // button glyphs: MENU bar (top), back / forward (sides), play-pause (bottom)
  v.box(-3, WY + 7, BZ, 3, WY + 7, BZ, GRAY); v.box(-2, WY + 6, BZ, 2, WY + 6, BZ, '#b9b9b6');
  for (const s of [-1, 1]) { const cx = s * 7; v.box(cx - 1, WY + 2, BZ, cx - 1, WY - 2, BZ, GRAY); v.box(cx, WY + 1, BZ, cx, WY - 1, BZ, GRAY); v.set(cx + s, WY, BZ, GRAY); v.set(cx - 2 * s, WY, BZ, '#fff0'.length ? GRAY : GRAY); }
  v.box(-2, WY - 7, BZ, -2, WY - 5, BZ, GRAY); v.box(-1, WY - 6, BZ, -1, WY - 6, BZ, GRAY); v.box(1, WY - 7, BZ, 1, WY - 5, BZ, GRAY); v.box(3, WY - 7, BZ, 3, WY - 5, BZ, GRAY);
  // top edge: headphone jack and FireWire port
  v.box(-9, BH, 3, -7, BH, 6, DARK); v.box(3, BH, 3, 8, BH, 5, '#4a4e58');
  return v;
}
function cordVox() {   // white earbud cord: leaves the jack, loops over the top, runs down the right side, two buds at the end
  const v = new Vox(); const pts = [[-8, 41], [-8, 45], [-3, 48], [5, 48.5], [14, 46], [21, 39], [24, 28], [25, 12], [23, -2]];
  const cat = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < 14; s++) { const t = s / 14; v.set(cat(p0[0], p1[0], p2[0], p3[0], t), cat(p0[1], p1[1], p2[1], p3[1], t), 3, '#f4f4f0'); v.set(cat(p0[0], p1[0], p2[0], p3[0], t) + 1, cat(p0[1], p1[1], p2[1], p3[1], t), 3, '#f4f4f0'); } }
  const bud = (cx, cy) => { v.box(cx - 1, cy - 2, 2, cx + 1, cy, 4, '#fbfbf8'); v.box(cx - 1, cy - 3, 2, cx + 1, cy - 3, 4, '#2c2f37'); };
  bud(22, -3); bud(26, -4);
  return v;
}
function noteVox(c, cD, kind) { const v = new Vox();   // eighth note (kind 0) or beamed pair (kind 1); origin at the head, stem up
  const head = (x, y) => { v.box(x - 1, y, 0, x + 1, y + 1, 1, c); v.box(x - 1, y - 1, 0, x, y - 1, 1, cD); v.set(x + 2, y + 1, 0, c); v.set(x + 2, y + 1, 1, c); };
  head(0, 0); v.box(2, 1, 0, 2, 9, 1, c);
  if (kind === 0) { v.box(3, 9, 0, 4, 9, 1, c); v.box(4, 8, 0, 5, 8, 1, c); v.box(5, 6, 0, 5, 7, 1, c); }
  else { head(6, -1); v.box(8, 0, 0, 8, 9, 1, c); v.box(2, 9, 0, 8, 9, 1, c); v.box(2, 8, 0, 8, 8, 1, cD); }
  return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const SC = 1.28, NN_MAX = 30, FLY = 0.55;
const NOTE_COL = [['#ff5fa2', '#c8317a'], ['#ffd23a', '#d99a10'], ['#58e0ff', '#2a9ac0'], ['#a58bff', '#6a4ed0']];

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NN = Math.min(NN_MAX, Math.max(0, to - from));      // notes that fly in: capped, the number on screen still runs to the guess
  const tInv = (lv) => c0 + (c1 - c0) * (0.5 * lv + 0.5 * (1 - Math.pow(1 - lv, 1 / 3)));
  const arr = Array.from({ length: NN }, (_, k) => { const ta = tInv((k + 1) / NN); const t0 = ta - FLY; return { k, ta, t0, fly: ta - t0, col: Math.floor(hash3(k, 1, 11) * 4), kind: hash3(k, 2, 11) > 0.55 ? 1 : 0,
    sy: (hash3(k, 3, 11) - 0.5) * 46, arc: 8 + hash3(k, 4, 11) * 16, spin: (hash3(k, 5, 11) - 0.5) * 2.4, sx: -50 - hash3(k, 6, 11) * 8 }; });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const whiteMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05, envMapIntensity: 0.7 }); disposables.push(whiteMat);
  const noteMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.04 }); disposables.push(noteMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = whiteMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2;
  // soft cool glow behind the player
  const glowTex = gradTex([[0, 0.55], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshBasicMaterial({ map: glowTex, color: '#5b7dff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(0, 0, -40); scene.add(halo); disposables.push(halo.geometry, halo.material);
  const halo2 = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff6fb0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 })); halo2.position.set(2, 8, -39); scene.add(halo2); disposables.push(halo2.geometry, halo2.material);

  // the iPod
  const pod = new THREE.Group(); const podRot = new THREE.Group(); pod.add(podRot); scene.add(pod);
  const CEN = [0, BH / 2, BZ / 2];
  const body = objOf(geoOf(ipodVox(), { jitter: 0.02, scale: SC, center: CEN }), whiteMat); podRot.add(body);
  const cord = objOf(geoOf(cordVox(), { jitter: 0.02, scale: SC, center: CEN }), whiteMat); podRot.add(cord);
  const vp = (x, y, z) => new THREE.Vector3((x - CEN[0]) * SC, (y - CEN[1]) * SC, (z - CEN[2]) * SC);
  // storage bar on the screen: 14 cells in a frame, filled by count / guess
  const BARN = 14; const barVox = new Vox(); barVox.box(0, 0, 0, 0, 0, 0, '#12203d'); const barG = geoOf(barVox, { jitter: 0.0, scale: SC * 0.98, center: [0, 0, 0] });
  const barMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(barMat);
  const frameV = new Vox(); frameV.box(-8, 26, BZ, 8, 26, BZ, DARK); frameV.box(-8, 28, BZ, 8, 28, BZ, DARK); frameV.box(-8, 27, BZ, -8, 27, BZ, DARK); frameV.box(8, 27, BZ, 8, 27, BZ, DARK);
  const bars = []; for (let i = 0; i < BARN; i++) { const m = new THREE.Mesh(barG.solid, barMat); m.position.copy(vp(-6.5 + i * 13 / (BARN - 1), 27, BZ + 0.35)); m.scale.set(1.0, 1.0, 0.7); m.visible = false; podRot.add(m); bars.push(m); }
  const frameMesh = objOf(geoOf(frameV, { jitter: 0, scale: SC, center: CEN }), glowMat, false, false); podRot.add(frameMesh);
  // list highlight (inverse row) that hops down the list as songs arrive; selection thumb on the wheel
  const hlV = new Vox(); hlV.box(0, 0, 0, 0, 0, 0, '#30333b'); const hlG = geoOf(hlV, { jitter: 0, scale: SC, center: [0, 0, 0] });
  const hl = new THREE.Mesh(hlG.solid, barMat); hl.scale.set(16, 1, 0.5); podRot.add(hl);
  const thV = new Vox(); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) if (Math.abs(x) + Math.abs(y) < 2 || (Math.abs(x) + Math.abs(y) === 2 && x && y)) thV.set(x, y, 0, '#6f86a8'); const thG = geoOf(thV, { jitter: 0, scale: SC, center: [0, 0, 0] });
  const thumb = new THREE.Mesh(thG.solid, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.85 })); podRot.add(thumb); disposables.push(thumb.material);
  // screen flash when the last song lands
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(17 * SC, 11 * SC), new THREE.MeshBasicMaterial({ color: '#9fdcff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); flash.position.copy(vp(0, (LCD.y0 + LCD.y1) / 2, BZ + 0.7)); podRot.add(flash); disposables.push(flash.geometry, flash.material);
  // notes
  const noteGeo = [0, 1].flatMap((kind) => NOTE_COL.map(([c, cd]) => geoOf(noteVox(c, cd, kind), { jitter: 0.03, scale: 1.0, center: [kind ? 4 : 2.5, 4, 0.5] })));
  const notes = arr.map((a) => { const g = noteGeo[a.kind * 4 + a.col]; const o = new THREE.Mesh(g.solid, noteMat); o.castShadow = false; o.visible = false; scene.add(o); return o; });

  // ---------- light: warm key, cool fill, pink rim ----------
  scene.add(new THREE.HemisphereLight('#b5c6ff', '#3a3550', 1.0));
  const key = new THREE.DirectionalLight('#fff3e0', 3.0); key.position.set(-40, 60, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7fa0ff', 1.3); rim.position.set(55, 25, -35); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#ff7ac0', 0.7); rim2.position.set(-50, -10, 20); scene.add(rim2);

  // ---------- sparkles (overlay) ----------
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, additive, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true, true);
  const bD = Array.from({ length: NB }, (_, i) => { const c = new THREE.Color(NOTE_COL[i % 4][0]); return { a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c }; });
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NS = lite ? 40 : 80; const stars = mkPoints(NS, 0.9, 0.8, true); stars.visible = false;
  const NA = lite ? 14 : 26; const arrive = mkPoints(NA, 2.2, 0.9, true);   // little pops at the screen when a note lands
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.1, 0.18, 1).normalize(); const target = new THREE.Vector3(0, -1, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const scr = vp(0, (LCD.y0 + LCD.y1) / 2, BZ);   // screen centre in pod space (for note targets)
  const POD_Y = -3, TILT = -0.42;
  const tmpV = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1;
    const kin = smooth(seg(t, 0, 0.3));
    const done = to > from ? seg(t, c1 - 0.05, c1 + 0.35) : 0;
    // iPod pose: drifts in from the right, gentle bob + sway, hops when the last song lands
    const hop = Math.max(0, ts) < 0.7 && ts > 0 ? Math.sin(Math.min(1, ts / 0.55) * Math.PI) * 7.5 * Math.exp(-1.1 * ts) : 0;
    pod.position.set(lerp(9, 6, kin), POD_Y + Math.sin(t * 2.2) * 0.7 + hop, 0);
    podRot.rotation.set(0.05 + Math.sin(t * 1.7) * 0.015, TILT + 0.06 * Math.sin(t * 1.3) + 0.16 * Math.sin(Math.min(1, Math.max(0, ts) / 0.7) * Math.PI), Math.sin(t * 1.5) * 0.02 - 0.04 * (1 - kin));
    pod.scale.setScalar(lerp(0.9, 1, kin));
    pod.updateMatrixWorld(true);
    const scrW = podRot.localToWorld(scr.clone());
    // notes: fly from the left along an arc, shrink into the screen
    let landed = 0;
    arr.forEach((a, i) => { const o = notes[i]; const u = (t - a.t0) / a.fly; if (u < 0) { o.visible = false; return; } if (u >= 1) { o.visible = false; landed++; return; }
      const e2 = u * u * (3 - 2 * u * 0.35); const x = lerp(a.sx, scrW.x, e2), y = lerp(a.sy, scrW.y, e2) + Math.sin(u * Math.PI) * a.arc, z = lerp(0, 4, u);
      o.position.set(x, y, z); o.rotation.set(0, 0, a.spin * Math.sin(u * 6) * 0.4 + (1 - u) * a.spin * 0.6); const s = 1 - 0.8 * Math.pow(u, 3) ; o.scale.setScalar(Math.max(0.05, s) * 1.7); o.visible = true; });
    const sel = landed;   // songs that have landed so far
    // screen: storage bar fills with count / guess; highlight hops down the list
    const frac = to > from ? (cnt - from) / (to - from) : 0; const nb = Math.round(frac * BARN);
    bars.forEach((m, i) => { m.visible = i < nb && t > 0.2; });
    const rowY = [33, 31, 29][sel % 3]; hl.visible = sel > 0 && t < c1 + 1.5; hl.position.copy(vp(0, rowY, BZ + 0.2)); hl.scale.set(16 * SC / SC, 1.05, 0.4); hl.position.z -= 0.25;
    // thumb orbits the wheel as songs land
    const ang = Math.PI / 2 - sel * 0.55; thumb.position.copy(vp(WX + Math.cos(ang) * 7.6, WY + Math.sin(ang) * 7.6, BZ + 0.45)); thumb.visible = sel > 0 && t < c1 + 0.2;
    // landing pops
    { const a = arrive.geometry.attributes.position; const near = arr.filter((n) => t >= n.ta && t < n.ta + 0.25).slice(-NA); const sw = scrW;
      for (let i = 0; i < NA; i++) { const n = near[i]; if (!n) { a.setXYZ(i, -999, -999, 10); continue; } const k = (t - n.ta) / 0.25; const ang2 = n.k * 2.4 + i; const r = 3 + 11 * k; a.setXYZ(i, sw.x + Math.cos(ang2) * r, sw.y + Math.sin(ang2) * r * 0.8, 10); }
      a.needsUpdate = true; arrive.material.opacity = 0.7; }
    // finale burst
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 - 0.02, c1 + 0.8); bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (5 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && to > from;
      a.setXYZ(i, vis ? scrW.x + Math.cos(p.a) * r * 0.85 : -999, vis ? scrW.y + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    flash.material.opacity = to > from ? 0.55 * Math.exp(-7 * Math.max(0, ts)) * seg(t, c1 - 0.02, c1 + 0.03) : 0;
    halo.material.opacity = 0.75 + 0.2 * lv; halo2.material.opacity = 0.65 * Math.exp(-3 * Math.max(0, ts)) * done;
    // camera: static, slight push-in
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
