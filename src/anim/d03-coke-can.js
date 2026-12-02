// Dec 3 (Kytheros Day 24) Q6 answer animation: "Coke can pour" (How many calories are in a 12-ounce can of Coca-Cola?).
// A red Coca-Cola can (white wave ribbon, COCA / COLA wordmark, silver top with pull tab) tips over a tall glass of ice on a red-and-white
// checkered diner counter and pours. The cola level IS the count: it rises with the calories until the glass is full at the guess (so the
// fill is always relative to the guess and nothing hints at the real number); embers rise off the drink, then the can swings back upright
// to its spot and a glowing calorie flame pops over the glass. Count UP from 0; plays for any guess.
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
export const UNIT = 'CALORIES';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.35, c1: 2.4, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- models ----------------
const CR = 10, CH_ = 38;                       // can radius / height in voxels (12 oz: ~1.9 tall : 1 wide)
const GLYPH = { C: ['111', '100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '101', '111'], A: ['010', '101', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '100', '111'] };
const canRad = (y) => y <= 1 ? CR - 1.3 : y === 2 ? CR - 0.6 : y <= CH_ - 4 ? CR : y === CH_ - 3 ? CR - 0.6 : y === CH_ - 2 ? CR - 1.5 : CR - 2.5;
function textPix(word, c, rowTop) {      // pixel (col 0..14, rows) lookup for a 4-letter word
  const ci = Math.floor(c / 4), wi = c % 4; if (ci < 0 || ci > 3 || wi > 2) return null; return (r) => { const row = rowTop - r; return row >= 0 && row < 6 && GLYPH[word[ci]][row][wi] === '1'; }; }
function canVox() {   // top centre at (0, CH_), faces +z
  const v = new Vox(); const RED = '#e1202b', REDD = '#c4161f', SIL = '#cfd4de', SILD = '#9aa0ae', WHITE = '#fbf7f0';
  for (let y = 0; y <= CH_; y++) { const rad = canRad(y);
    for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) { const r = Math.hypot(x, z); if (r > rad + 0.2) continue;
      const cap = y <= 1 || y >= CH_ - 2; if (!cap && r < rad - 1.8) continue;
      let c = RED; const th = Math.atan2(x, z), u = th * CR;
      if (cap) c = y >= CH_ - 2 ? (y === CH_ - 2 ? SILD : SIL) : (y === 0 ? SILD : SIL);
      else if (y === 2 || y === CH_ - 3) c = REDD;
      else {
        const yc = 12 + 3.6 * Math.sin(u * 0.2 + 0.35); if (Math.abs(y - yc) < 1.5) c = WHITE;           // the dynamic ribbon
        else if (Math.abs(y - yc) < 2.5 && y < yc) c = REDD;
        if (z > 0 && Math.abs(x) <= 7 && r > rad - 1.4) { const col = x + 7;
          for (const [w, top] of [['COCA', 32], ['COLA', 24]]) { const f = textPix(w, col, top); if (f && f(y)) c = WHITE; } }
      }
      v.set(x, y, z, c); } }
  // open top: dark mouth + pull tab
  for (let x = -6; x <= 6; x++) for (let z = -4; z <= 4; z++) if ((x / 5.6) ** 2 + (z / 3.6) ** 2 <= 1 && Math.hypot(x, z) < CR - 2.6) v.set(x, CH_, z, '#1b1722');
  v.box(-2, CH_, -1, 3, CH_, 1, SIL); v.set(4, CH_, 0, SILD); v.set(-3, CH_, 0, SILD);
  return v;
}
function glassVox() {   // hollow tumbler, origin at the base centre (y = 0 floor), 24 tall
  const v = new Vox();
  for (let y = 0; y < 24; y++) for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const r = Math.hypot(x, z);
    const wall = r <= 8.3 && r > 7.0 && y >= 1; const base = y < 2 && r <= 8.3; const rim = y >= 22 && r <= 8.5 && r > 6.6;
    if (!(wall || base || rim)) continue;
    const front = z > 0 && Math.hypot(x + 4.2, 0) < 1.1 && y > 3 && y < 21;     // vertical glint
    v.set(x, y, z, front ? '#ffffff' : base ? '#a8c4d8' : '#d7ecff'); }
  return v;
}
function liquidVox(col, colD) { const v = new Vox(); for (let y = 0; y < 21; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) if (Math.hypot(x, z) <= 6.7) v.set(x, y, z, hash3(x, y, z) > 0.9 ? colD : col); return v; }
function foamVox() { const v = new Vox(); for (let y = 0; y < 3; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x, z); if (r <= (y === 2 ? 5.9 : 6.7) + (hash3(x, z, y) > 0.85 ? 0.6 : 0)) v.set(x, y, z, y === 2 ? (hash3(x, z, 4) > 0.8 ? '#fff0d4' : '#f1d9ab') : '#c79a62'); } return v; }
function iceVox() { const v = new Vox(); v.box(-2, -2, -2, 2, 2, 2, '#e4f7ff'); v.box(-2, 2, -2, 2, 2, 2, '#ffffff'); v.set(1, 0, 3, '#e4f7ff'); return v; }
function flameVox() { const v = new Vox();   // teardrop flame, tip curling right
  for (let y = 0; y < 19; y++) { const t = y / 19; const w = 6.6 * Math.pow(Math.max(0, 1 - t), 0.85) * Math.min(1, (y + 1.4) / 3.4); const sway = Math.round(3.2 * t * t);
    for (let x = -8; x <= 10; x++) { const dx = Math.abs(x - sway); if (dx > w) continue; const wi = w * 0.5 * (t < 0.62 ? 1 : 0), inner = dx <= wi && y > 1, core = dx <= wi * 0.5 && y > 2 && t < 0.4;
      for (let z = -1; z <= 1; z++) v.set(x, y, z, core ? '#fff6c0' : inner ? '#ffd23a' : t > 0.55 ? '#ff4a14' : '#ff7a1c', true); } }
  return v; }
function counterVox() {   // red-and-white gingham tablecloth over a counter, top + front face
  const v = new Vox(); for (let x = -40; x <= 40; x++) for (let z = -9; z <= 9; z++) for (let y = -3; y <= 0; y++) { if (y < 0 && z < 9) continue; if (y === 0 && z === 9) { }
    const a = (Math.floor((x + 80) / 3) + Math.floor((z + 20) / 3)) & 1; const top = y === 0; const b = (Math.floor((x + 80) / 3) + Math.floor((y + 20) / 3)) & 1;
    v.set(x, y, z, top ? (a ? '#e8333a' : '#fbf1ee') : (b ? '#c4262d' : '#e9d9d6')); }
  return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const GX = 16, SC = 1.55, CS = 1.12;            // glass x / voxel scale, can voxel scale
const GROUND = -31;                            // counter surface y
const RIM = GROUND + 24 * SC;                  // top of the glass

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }); disposables.push(solidMat);
  const canMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35 }); disposables.push(canMat);
  const liqMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, envMapIntensity: 0.05 }); disposables.push(liqMat);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, envMapIntensity: 0.15, transparent: true, opacity: 0.1, depthWrite: false }); disposables.push(glassMat);
  const iceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.62, depthWrite: false }); disposables.push(iceMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2;
  // soft red glow behind the drink
  const glowTex = gradTex([[0, 0.5], [0.45, 0.2], [1, 0]]); disposables.push(glowTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff2b2b', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(-4, -2, -40); scene.add(halo); disposables.push(halo.geometry, halo.material);
  // counter
  const counter = objOf(geoOf(counterVox(), { jitter: 0.03, scale: 2 })); counter.position.set(-4, GROUND, 4); scene.add(counter);
  // glass, liquid, foam, ice
  const glass = objOf(geoOf(glassVox(), { jitter: 0.02, scale: SC }), glassMat, false, false); glass.position.set(GX, GROUND, 0); glass.children[0].renderOrder = 3; scene.add(glass);
  const FLOOR = GROUND + 2 * SC;
  const liquid = objOf(geoOf(liquidVox('#5e2006', '#7a3210'), { jitter: 0.02, scale: SC, center: [0, -0.5, 0] }), liqMat, false, false); liquid.position.set(GX, FLOOR, 0); scene.add(liquid);
  const foam = objOf(geoOf(foamVox(), { jitter: 0.04, scale: SC, center: [0, -0.5, 0] })); scene.add(foam);
  const ice = [[-2.6, 0, 1.0], [2.5, 0.4, -1.5], [0.2, -0.2, 3.2]].map(([x, ph, z], i) => { const o = objOf(geoOf(iceVox(), { jitter: 0.02, scale: 1.3 }), iceMat, false, false); o.children[0].renderOrder = 2; scene.add(o); return { o, x, ph, z, i }; });
  // can
  const can = objOf(geoOf(canVox(), { jitter: 0.035, scale: CS, center: [0, CH_ + 0.5, 0] }), canMat); const canG = new THREE.Group(); canG.add(can); scene.add(canG);
  // pour stream
  const streamMat = new THREE.MeshStandardMaterial({ color: '#6b2a12', roughness: 0.15, metalness: 0.1 }); const stream = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), streamMat); stream.castShadow = false; scene.add(stream); disposables.push(stream.geometry, streamMat);
  const streamHi = new THREE.Mesh(stream.geometry, new THREE.MeshBasicMaterial({ color: '#e8a060', toneMapped: false })); scene.add(streamHi); disposables.push(streamHi.material);
  // calorie flame
  const flame = objOf(geoOf(flameVox(), { jitter: 0.02, scale: 1.0 }), solidMat, false, false); scene.add(flame);

  // ---------- light: warm key, cool fill, red rim ----------
  scene.add(new THREE.HemisphereLight('#a9bdff', '#4a2420', 1.0));
  const key = new THREE.DirectionalLight('#fff1dc', 3.0); key.position.set(-45, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, -10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff6a55', 0.9); rim.position.set(50, 30, -30); scene.add(rim);

  // ---------- particles ----------
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, additive, target = scene, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NE = lite ? 36 : 70; const embers = mkPoints(NE, 3.4, 1, true, ov, true); const emD = Array.from({ length: NE }, (_, i) => ({ ph: hash3(i, 1, 5), x: (hash3(i, 2, 5) - 0.5) * 11, sp: 0.5 + hash3(i, 3, 5) * 0.7, dr: (hash3(i, 4, 5) - 0.5) * 8 }));
  const NB = lite ? 14 : 26; const bub = mkPoints(NB, 1.5, 0.8, false, ov); const bbD = Array.from({ length: NB }, (_, i) => ({ ph: hash3(i, 1, 6), x: (hash3(i, 2, 6) - 0.5) * 11, sp: 0.35 + hash3(i, 3, 6) * 0.5 }));
  const NF = lite ? 30 : 56; const fizz = mkPoints(NF, 2.2, 0.9, false, ov); const fzD = Array.from({ length: NF }, (_, i) => ({ a: hash3(i, 1, 7) * 6.28, sp: 10 + hash3(i, 2, 7) * 26, ph: hash3(i, 3, 7) }));
  const NSP = lite ? 16 : 30; const splash = mkPoints(NSP, 1.3, 0.7, false, ov); const spD = Array.from({ length: NSP }, (_, i) => ({ ph: hash3(i, 1, 8), vx: (hash3(i, 2, 8) - 0.5) * 14, vy: 7 + hash3(i, 3, 8) * 9 }));
  const NS = lite ? 40 : 80; const stars = mkPoints(NS, 0.9, 0.8, true, ov); const stD = Array.from({ length: NS }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 100, y: (hash3(i, 2, 9) - 0.5) * 110, ph: hash3(i, 3, 9) * 6.28 }));
  stars.visible = false;

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.1, 0.22, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const REST_TOP = GROUND + (CH_ + 0.5) * CS + 0.3, REST_X = -27;
  const setOv = (p, i, x, y, z = 10) => p.geometry.attributes.position.setXYZ(i, x, y, z);
  const tmp = new THREE.Vector3();
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const pouring = to > from;
    // can pose: swoops in and tips, tilts further as the glass fills, then swings back upright to its spot
    const kin = smooth(seg(t, 0, c0 + 0.1)), kout = smooth(seg(t, c1 + 0.02, c1 + 0.5));
    const thP = -1.75 - 0.85 * lv, thIn = lerp(-0.25, thP, kin);
    const th = lerp(thIn, 0.0, kout);
    const px0 = lerp(GX - 31, GX - 3.5, kin), py0 = lerp(RIM + 17, RIM + 10.5, kin);
    const px = lerp(px0, REST_X, kout), py = lerp(py0, REST_TOP, kout) + Math.sin(kout * Math.PI) * 5;
    canG.position.set(px, py, 3); canG.rotation.z = th;
    const bump = Math.exp(-14 * Math.max(0, ts - 0.5)) * Math.sin(Math.max(0, ts - 0.5) * 26) * 0.12; canG.position.y += kout >= 1 ? bump * 3 : 0;   // settle on the cloth
    // mouth + stream
    const ox = -Math.sin(th), oy = Math.cos(th); const mx = px + ox * 2.2, my = py + oy * 2.2;
    const level = Math.max(0.0001, lv); const surf = FLOOR + 21 * SC * level;
    const streamK = pouring ? smooth(seg(t, c0 - 0.1, c0 + 0.08)) * (1 - smooth(seg(t, c1 - 0.2, c1 + 0.02))) : 0;
    const top = Math.max(my, surf + 0.1), sh = Math.max(0.001, top - surf);
    stream.visible = streamHi.visible = streamK > 0.01 && my > surf + 0.5;
    const sw = (3.4 + 0.15 * Math.sin(t * 30)) * streamK; stream.scale.set(sw, sh, sw); stream.position.set(GX - 1.5 + 0.0 * mx, surf + sh / 2, 0.5);
    streamHi.scale.set(sw * 0.22, sh, sw * 1.05); streamHi.position.set(stream.position.x - 0.45, stream.position.y, 0.9);
    // the can's mouth drifts over the stream column
    canG.position.x += (GX - 1.5 - mx) * (1 - kout) * kin;
    // liquid + foam
    liquid.visible = pouring && lv > 0.003; liquid.scale.set(SC / SC, level, 1); liquid.scale.y = level;
    foam.visible = pouring && lv > 0.02; foam.position.set(GX, surf - 0.3, 0); foam.scale.setScalar(1);
    ice.forEach((c, i) => { const bob = Math.sin(t * 2.2 + c.ph * 5) * 0.35; const yy = Math.max(FLOOR + 1.9, surf - 1.6 + bob); c.o.position.set(GX + c.x * 1.6, yy + (c.ph > 0.3 ? 0.4 : 0), c.z * 0.7); c.o.rotation.set(0.3 * Math.sin(t * 1.5 + i), 0.5 + i, 0.2 * Math.cos(t * 1.3 + i)); c.o.visible = true; });
    // calorie flame pops over the glass
    const fk = pouring ? clamp01(seg(t, c1 - 0.05, c1 + 0.35)) : 0; const pop = fk <= 0 ? 0 : 1 + 0.35 * Math.sin(Math.min(1, fk) * Math.PI) * (1 - fk) * 2 + Math.exp(-8 * Math.max(0, ts)) * 0.0;
    const fs = smooth(fk) * 0.9 * (0.82 + 0.18 * Math.abs(Math.sin(t * 9 + 1))) * (0.9 + 0.35 * Math.sin(fk * Math.PI));
    flame.visible = fs > 0.01; flame.scale.set(fs * 1.1, fs * (1 + 0.08 * Math.sin(t * 11)), fs); flame.position.set(GX, RIM + 5 + 7 * smooth(fk) + Math.sin(t * 5) * 0.4, 1); void pop;
    // glow halo breathes with the pour
    halo.material.opacity = 0.9 + 0.1 * Math.sin(t * 3);
    // ---- overlay particles ----
    { const a = embers.geometry.attributes, pos = a.position, col = a.color; const on = pouring ? smooth(seg(t, c0 + 0.1, c0 + 0.5)) : 0;
      emD.forEach((p, i) => { const f = (p.ph + t * 0.5 * p.sp) % 1; const y = surf + 1.5 + f * (22 + 14 * lv); const x = GX + p.x * (0.6 + f * 0.7) + Math.sin(t * 3 + i + f * 6) * (1 + f * 3) + p.dr * f * 0.5;
        const k = on * (1 - f) ** 1.3 * Math.min(1, f * 8) * (0.25 + 0.55 * lv); pos.setXYZ(i, x, y, 12); col.setXYZ(i, 1.0 * k, (0.46 + 0.3 * (1 - f)) * k, 0.1 * k); });
      pos.needsUpdate = true; col.needsUpdate = true; }
    { const a = bub.geometry.attributes.position; const on = lv > 0.06 ? 1 : 0; bbD.forEach((p, i) => { const f = (p.ph + t * 0.4 * p.sp) % 1; const y = FLOOR + 2 + f * Math.max(0.01, surf - FLOOR - 3); a.setXYZ(i, GX + p.x * 0.8 * (1 - 0.2 * f) + Math.sin(t * 4 + i) * 0.4, on ? y : -999, 6); }); a.needsUpdate = true; bub.material.opacity = 0.75; }
    { const a = fizz.geometry.attributes.position; const k0 = seg(t, 0.12, 0.55); fzD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = p.sp * tt * (1 - 0.4 * tt); const vis = k0 > 0 && k0 < 1; a.setXYZ(i, vis ? mx + Math.cos(p.a) * r * 0.7 + ox * r * 0.5 : -999, vis ? my + Math.sin(p.a) * r * 0.7 + oy * r * 0.5 - tt * tt * 4 : -999, 11); }); a.needsUpdate = true; fizz.material.opacity = 0.9 * (1 - k0 * 0.6); }
    { const a = splash.geometry.attributes.position; const on = stream.visible ? 1 : 0; spD.forEach((p, i) => { const f = (p.ph + t * 1.7) % 1; const x = GX - 1.5 + p.vx * f * 0.8, y = surf + 0.8 + p.vy * f - 22 * f * f; a.setXYZ(i, on ? x : -999, on ? Math.max(surf + 0.2, y) : -999, 7); }); a.needsUpdate = true; splash.material.opacity = 0.85; }
    // camera: static, slight push-in
    target.set(-3.5, 9, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.9 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
