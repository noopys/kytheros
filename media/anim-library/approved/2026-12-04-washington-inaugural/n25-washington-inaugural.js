// Dec 4 (Kytheros Day 25) Q3 answer animation: "Washington's shortest speech" (How many words long was George Washington's second inaugural address?).
// George Washington (powdered hair with side curls and queue, long nose, navy coat, buff waistcoat, white jabot, tricorn in hand) stands on the
// Philadelphia dais in front of Congress Hall and speaks: word chips fly from his mouth and a parchment banner unrolls beside him word by word.
// The count = words spoken; the banner is a fixed length (the same for any guess) so nothing hints at the real number. Count UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
export const UNIT = 'WORDS';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.22 };
const MAXN = 1e15, VW = 88;
const BL = 38, BH = 24, BY = 19;   // banner length (fixed), height, bottom y
const COLS = BL / 2;

// ---------------- models ----------------
const DEEP = new THREE.Color('#1c2150'); const deepen = (hex, y) => { if (y > -2) return hex; const k = Math.min(0.88, (-2 - y) / 30); return '#' + new THREE.Color(hex).lerp(DEEP, k).getHexString(); };
function daisVox() {
  const v = new Vox();
  for (let x = -40; x <= 78; x++) for (let z = -26; z <= 16; z++) { const edge = z >= 15 || x <= -39 || x >= 77 || z <= -25;
    v.set(x, -1, z, ((x >> 3) + 0) % 2 === 0 ? '#a8794a' : '#b8895a'); v.set(x, -2, z, '#8c6238'); v.set(x, -3, z, '#7a5230');
    if (edge) for (let y = -48; y <= -4; y++) v.set(x, y, z, deepen(y % 7 === 0 ? '#5e3f26' : '#74502f', y)); }
  for (let x = -40; x <= 78; x++) for (let z = -26; z <= 16; z++) if (x % 8 === 0) v.set(x, -1, z, '#8c6238');   // plank seams
  return v;
}
function hallVox() {   // Congress Hall, Philadelphia: red brick, white trim, tall windows, white cupola
  const v = new Vox(); const X0 = -50, X1 = 92, H = 30;
  for (let x = X0; x <= X1; x++) for (let y = 0; y <= H; y++) { const lt = (x + y) % 3 === 0; const win = ((x - X0) % 12 >= 4 && (x - X0) % 12 <= 7) && y >= 8 && y <= 24;
    const sill = ((x - X0) % 12 >= 3 && (x - X0) % 12 <= 8) && (y === 7 || y === 25);
    v.set(x, y, 0, win ? ((x - X0) % 12 === 5 || y === 16 ? '#f3ead6' : ((x - X0) % 24 < 12 ? '#ffd27a' : '#2e3a66')) : sill ? '#f3ead6' : y <= 1 ? '#d9cdb4' : y >= H - 1 ? '#f3ead6' : lt ? '#a2493e' : hash3(x, y, 2) > 0.8 ? '#8f3f37' : '#9a463c', win && (x - X0) % 24 < 12 && (x - X0) % 12 !== 5 && y !== 16); }
  for (let x = X0 - 1; x <= X1 + 1; x++) for (let z = -6; z <= 0; z++) { const k = Math.min(6, Math.max(0, z + 6)); void k; v.set(x, H + 1, z, '#3b4056'); v.set(x, H + 2 + (z > -3 ? 0 : 0), z, '#444a63'); }
  for (let x = X0; x <= X1; x++) for (let z = -5; z <= -1; z++) v.set(x, H + 3, z, '#3b4056');
  const cx = 20;   // cupola
  v.box(cx - 5, H + 3, -5, cx + 5, H + 8, -1, '#f3ead6'); v.box(cx - 3, H + 4, 0 - 1, cx + 3, H + 7, -1, '#ffe29a', true); v.box(cx - 4, H + 9, -4, cx + 4, H + 10, -2, '#e4d9bf');
  for (let i = 0; i < 5; i++) v.box(cx - 3 + i, H + 11 + i, -3, cx + 3 - i, H + 11 + i, -3, '#f3ead6');
  v.box(cx, H + 16, -3, cx, H + 22, -3, '#e0b030');
  return v;
}
// ---------- George Washington ----------
const NAVY = '#243a7a', NAVY2 = '#1b2c5e', BUFF = '#ecdcae', GOLD = '#e8b830', SKIN = '#f0c6a2', SKIN2 = '#dba583', HAIR = '#f6f4f8', HAIR2 = '#d7d3e2';
function washBody() {
  const v = new Vox();
  v.box(-3, 8, -5, 4, 15, 5, NAVY2);   // coat skirts
  v.box(-4, 7, -5, -3, 14, 5, NAVY2);
  v.box(-3, 15, -5, 3, 28, 5, NAVY);   // torso
  v.box(3, 14, -3, 3, 27, 3, BUFF);   // waistcoat front
  v.box(3, 23, -5, 3, 28, -3, NAVY2); v.box(3, 23, 3, 3, 28, 5, NAVY2);   // lapels
  for (const y of [16, 19, 22, 25]) { v.set(4, y, 0, GOLD); v.set(3, y, -4, GOLD); v.set(3, y, 4, GOLD); }   // gold buttons
  v.box(3, 24, -1, 5, 27, 1, '#fdfbf6'); v.box(4, 22, -1, 5, 24, 1, '#eee9df'); v.set(5, 25, 0, '#d9d4c8'); v.set(5, 23, 0, '#d9d4c8');   // jabot
  v.box(-3, 28, -6, 3, 28, 6, GOLD); v.box(-3, 27, -6, 3, 27, -5, GOLD); v.box(-3, 27, 5, 3, 27, 6, GOLD);   // epaulets
  v.box(-3, 28, -2, 2, 29, 2, '#fdfbf6');   // cravat band
  v.box(-4, 17, -3, -4, 26, 3, NAVY2);
  // legs: buff breeches, white stockings, black buckle shoes
  for (const z of [-3, 2]) { v.box(-1, 6, z, 2, 14, z + 1, BUFF); v.box(-1, 2, z, 1, 6, z + 1, '#fbfbf8'); v.box(-2, 0, z - 1, 3, 1, z + 2, '#1b1b22'); v.set(3, 1, z, GOLD); v.box(-1, 2, z, 1, 2, z + 1, '#2a2a38'); }
  return v;
}
function washHead() {   // origin = neck centre; face toward +x
  const v = new Vox();
  v.box(-1, -2, -2, 2, 0, 2, SKIN2);   // neck
  v.box(-4, 1, -4, 4, 10, 4, SKIN);   // head
  v.box(3, 8, -4, 4, 10, 4, '#f6d6b8');   // tall forehead
  v.box(4, 1, -4, 4, 2, 4, SKIN2);   // jaw
  v.box(4, 0, -1, 4, 0, 1, SKIN2); v.box(4, 3, -4, 4, 3, -3, '#f0a69a'); v.box(4, 3, 3, 4, 3, 4, '#f0a69a');   // chin, rosy cheeks
  // long straight nose
  v.box(5, 3, 0, 5, 7, 0, SKIN); v.box(6, 3, 0, 6, 4, 0, SKIN); v.box(5, 3, -1, 5, 3, -1, SKIN2); v.box(5, 3, 1, 5, 3, 1, SKIN2); v.set(5, 7, -1, SKIN2); v.set(5, 7, 1, SKIN2); v.set(4, 5, -1, SKIN2); v.set(4, 5, 1, SKIN2);
  // eyes: pale blue-grey, stern white brows
  for (const z of [-2, 2]) { v.set(4, 6, z, '#fdfdfd'); v.set(4, 6, z + (z < 0 ? 1 : -1), '#4a6a9a'); v.box(4, 7, z - 1, 4, 7, z + 1, HAIR2); v.set(4, 5, z, '#d29a82'); }
  v.set(4, 2, -1, '#9a4a46'); v.set(4, 2, 0, '#9a4a46'); v.set(4, 2, 1, '#9a4a46');   // firm thin lips
  // powdered hair: swept back off a high forehead, full over the ears
  v.box(-5, 8, -5, 2, 13, 5, HAIR); v.box(-5, 3, -5, -1, 12, 5, HAIR); v.box(-1, 11, -4, 3, 12, 4, HAIR); v.box(0, 13, -4, 3, 13, 4, HAIR2); v.box(-4, 14, -3, -1, 14, 3, HAIR);
  v.box(-1, 8, -5, 2, 9, -5, HAIR2); v.box(-1, 8, 5, 2, 9, 5, HAIR2);
  for (const sg of [-1, 1]) { v.box(-1, 4, sg * 5, 2, 7, sg * 6, HAIR); v.box(-1, 5, sg * 5, 2, 5, sg * 6, HAIR2); v.box(0, 3, sg * 5, 1, 3, sg * 6, HAIR2); }   // two rolled curls over each ear
  for (const sg of [-1, 1]) { v.set(-5, 13, sg * 5, null); v.set(2, 13, sg * 5, null); v.set(-5, 12, sg * 5, null); v.set(-4, 14, sg * 3, null); v.set(-5, 10, sg * 5, null); v.set(-5, 3, sg * 5, null); }
  // queue: hair tied with a black ribbon
  v.box(-8, 2, -1, -6, 9, 1, HAIR); v.box(-9, -4, -1, -7, 3, 1, HAIR); v.box(-8, 4, -2, -6, 5, 2, '#1c1c24'); v.set(-8, 4, -3, '#1c1c24'); v.set(-8, 4, 3, '#1c1c24');
  return v;
}
function mouthOpen() { const v = new Vox(); v.box(4, 0, -2, 4, 2, 2, '#3a1514'); v.set(5, 1, 0, '#3a1514'); return v; }
function hatVox() {   // black tricorn with a cockade
  const v = new Vox(); v.box(-5, 0, -5, 5, 1, 5, '#16161c'); v.box(-4, 2, -4, 4, 3, 4, '#1c1c24'); v.box(-5, 1, -6, 5, 1, -6, '#d8d8e0'); v.box(-5, 1, 6, 5, 1, 6, '#d8d8e0');
  v.box(-6, 0, -1, -6, 1, 1, '#16161c'); v.box(6, 0, -1, 7, 1, 1, '#16161c'); v.set(5, 2, 0, '#e8403a'); v.set(5, 3, 0, '#f4f4f4'); return v; }
function upperArm(top) { const v = new Vox(); v.box(-2, -8, -2, 1, 0, 1, NAVY); v.box(-2, -8, -2, 1, -7, 1, NAVY2); v.box(-2, 0, -2, 1, 1, 1, GOLD); void top; return v; }
function foreArm(hat) { const v = new Vox(); v.box(-2, -6, -2, 1, 0, 1, NAVY); v.box(-2, -8, -2, 1, -7, 1, BUFF); v.box(-2, -11, -1, 1, -9, 1, SKIN); void hat; return v; }
const crowdColors = [['#4a4054', '#d9b99a'], ['#3a4a3a', '#c9a98a'], ['#5a3a3a', '#e0c0a0'], ['#34405e', '#b88a68'], ['#4e4a3a', '#d8b896'], ['#3c3c4c', '#c89a7a']];
function crowdVox() {   // townspeople in tricorns and bonnets, seen from behind-ish in a loose row
  const v = new Vox(); let i = 0;
  for (let x = -34; x <= 82; x += 7 + (i % 3)) { const [coat, skin] = crowdColors[i % crowdColors.length]; const h = 11 + Math.floor(hash3(i, 1, 1) * 4); const bonnet = i % 4 === 2;
    v.box(x - 2, 0, 0, x + 2, h - 5, 2, coat); v.box(x - 1, h - 4, 0, x + 1, h - 1, 2, skin);
    if (bonnet) { v.box(x - 2, h - 3, 0, x + 2, h + 1, 2, '#f1e8d6'); v.box(x - 3, h - 3, 1, x - 3, h - 1, 2, '#f1e8d6'); }
    else { v.box(x - 3, h, 0, x + 3, h, 2, '#15151b'); v.box(x - 2, h + 1, 0, x + 2, h + 1, 2, '#1b1b23'); v.set(x - 3, h + 1, 1, '#15151b'); v.set(x + 3, h + 1, 1, '#15151b'); }
    v.set(x, h - 2, 3, skin); i++; }
  return v; }
function flagVoxCol(c) {   // one 2-voxel-wide column of a 15-star US flag; canton on the first 9 columns
  const v = new Vox(); const W = 26, H = 17;
  for (let y = 0; y < H; y++) for (let k = 0; k < 2; k++) { const x = k, gx = c * 2 + k; if (gx >= W) continue; const stripe = Math.floor(y / (H / 13)) % 2 === 0; const row = H - 1 - y;
    const canton = gx < 11 && row < 9; const star = canton && gx % 3 === 1 && row % 3 === 1;
    v.set(x, y, 0, canton ? (star ? '#ffffff' : '#2a3c8c') : stripe ? '#d7392f' : '#f6f2ea'); }
  return v; }
function swordPole() { const v = new Vox(); v.box(0, 0, 0, 0, 62, 0, '#8a6a3a'); v.box(-1, 62, -1, 1, 64, 1, GOLD); v.set(0, 65, 0, GOLD); return v; }
function bannerCol(c) {   // one 2-voxel-wide column of the parchment banner, with its share of the ink
  const v = new Vox();
  for (let k = 0; k < 2; k++) { const x = c * 2 + k;
    for (let y = BY; y < BY + BH; y++) { const hem = y === BY || y === BY + BH - 1; v.set(x, y, 0, hem ? '#d2a84e' : (hash3(x, y, 4) > 0.86 ? '#e8d6a2' : '#f4e7c3')); }
    v.set(x, BY + BH, 0, '#7a5230'); v.set(x, BY + BH + 1, 0, '#8a6038'); v.set(x, BY + BH, 1, '#6a4428');   // wooden hanging rod
    v.set(x, BY - 1, 0, '#e8d6a2'); if (hash3(x, 7, 7) > 0.5) v.set(x, BY - 2, 0, '#e0cb92'); }   // ragged lower edge
  // ink: four rows of words, the last one short
  const rows = [BY + 18, BY + 13, BY + 8, BY + 3]; const rowEnd = [BL - 3, BL - 2, BL - 4, 17];
  rows.forEach((ry, ri) => { let x = ri === 0 ? 5 : 2, wi = 0; while (x < rowEnd[ri]) { const w = 3 + Math.floor(hash3(x, ri, 11) * 5); const e = Math.min(x + w, rowEnd[ri]);
    for (let xx = x; xx < e; xx++) { if (Math.floor(xx / 2) !== c) continue; v.set(xx, ry, 0, '#2c2018'); if (hash3(xx, ri, 5) > 0.35) v.set(xx, ry + 1, 0, '#3a2a1e'); }
    x = e + 2; wi++; } });
  if (c <= 2) for (let y = BY + 17; y <= BY + 21; y++) for (let k = 0; k < 2; k++) { const x = c * 2 + k; if (x <= 3) v.set(x, y, 0, '#a2332c'); }   // illuminated initial
  return v; }
function sealVox() { const v = new Vox(); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 10) v.set(x, y, 1, '#c2302c'); v.box(-1, -1, 2, 1, 1, 2, '#e0584a'); v.box(-3, -4, 1, -2, -3, 1, '#a2282a'); v.box(2, -4, 1, 3, -3, 1, '#a2282a'); return v; }
function quillVox() { const v = new Vox(); v.line([0, 0, 0], [7, 11, 0], '#f7f4ee'); v.line([1, 0, 0], [8, 10, 0], '#e2ddd3'); v.line([0, 1, 0], [6, 11, 0], '#fffdf8'); v.set(0, 0, 0, '#2a2018'); v.set(1, 1, 0, '#2a2018'); v.set(8, 12, 0, '#f7f4ee'); v.box(0, -1, 0, 1, 0, 0, '#0d0a14'); v.set(2, 1, 0, '#0d0a14'); v.set(0, 0, 0, '#0d0a14'); v.set(1, 1, 0, '#0d0a14'); return v; }
function lampPost() { const v = new Vox(); v.box(0, 0, 0, 0, 16, 0, '#2b3042'); v.box(-1, 0, -1, 1, 1, 1, '#2b3042'); v.box(-1, 17, -1, 1, 19, 1, '#ffd98a', true); v.box(-2, 20, -2, 2, 20, 2, '#2b3042'); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = TL.c1;
  const progAt = (t) => 1 - (1 - smooth(seg(t, c0 - 0.15, c1))) ** 1.5;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const part = (vox, o, shadow = true) => objOf(geoOf(vox, o), solidMat, shadow);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, VW / aspect / 2, -VW / aspect / 2, 1, 1800); scene.add(cam);
  const hh = VW / aspect / 2;
  // ---------- sky: cold winter morning over Philadelphia ----------
  const bgTex = gradTex([[0, '#070d2c'], [0.45, '#17205e'], [0.7, '#33458c'], [0.88, '#7b6aa8'], [1, '#e9a98a']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(620, 520), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); cam.add(bg); disposables.push(bg.geometry, bg.material);
  const glowTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(glowTex);
  // ---------- stage ----------
  const dais = part(daisVox(), { jitter: 0.02 }); scene.add(dais);
  const hall = part(hallVox(), { jitter: 0.03 }, false); hall.position.set(0, 0, -34); scene.add(hall);
  const crowd = part(crowdVox(), { jitter: 0.05 }); crowd.position.set(0, 0, -11); scene.add(crowd);
  const lamps = [-30, 24, 74].map((x) => { const l = part(lampVox(), { jitter: 0.02 }); l.position.set(x, 0, -20); scene.add(l); return l; });
  function lampVox() { return lampPost(); }
  // ---------- Washington ----------
  const G = new THREE.Group(); scene.add(G); const WX = -15, WZ = -1, WYAW = -1.0;
  const wBody = part(washBody()); const neck = new THREE.Group(); neck.position.set(0, 29, 0); neck.scale.setScalar(1.18); const head = part(washHead(), { jitter: 0.03 }); neck.add(head);
  const mouth = part(mouthOpen(), { jitter: 0 }, false); neck.add(mouth);
  const lean = new THREE.Group(); lean.add(wBody, neck); G.add(lean);
  const mkArm = (sx) => { const piv = new THREE.Group(); piv.position.set(0, 27, sx * 6.6); const u = part(upperArm()); piv.add(u); const el = new THREE.Group(); el.position.set(0, -8, 0); const f = part(foreArm()); el.add(f); piv.add(el); lean.add(piv); return { piv, el }; };
  const armL = mkArm(-1), armR = mkArm(1);   // armL = his far (left) arm reaching to the banner pole; armR = near arm holding the hat
  const hat = part(hatVox(), { jitter: 0.02 }); hat.position.set(0.5, -12, 0); hat.rotation.set(0.1, 0, 0.5); hat.scale.setScalar(0.7); void hat;
  G.position.set(WX, 0, WZ); G.rotation.y = WYAW; G.scale.setScalar(1.12);
  // arms: far arm up toward the banner's pole; near arm hangs with the hat
  armL.piv.rotation.z = 1.0; armL.el.rotation.z = 0.75; armL.piv.rotation.x = 0.0;
  armR.piv.rotation.z = 0.12; armR.el.rotation.z = 0.5;
  G.updateMatrixWorld(true);
  const handW = new THREE.Vector3(0, -11, 0); armL.el.localToWorld(handW);   // banner pole is planted at his raised hand
  const PX = handW.x + 1.5, PZ = handW.z;
  // ---------- banner ----------
  const poleG = part(swordPole(), { jitter: 0 }); poleG.position.set(PX, 0, PZ); scene.add(poleG);
  const cols = []; const banner = new THREE.Group(); banner.position.set(PX + 1, 0, PZ); scene.add(banner);
  for (let c = 0; c < COLS; c++) { const o = part(bannerCol(c), { jitter: 0.015 }); o.visible = false; banner.add(o); cols.push(o); }
  const tail = part(Object.assign(new Vox(), {}).box(0, BY + 9, 0, 0, BY + 14, 0, '#c4a45c'), { jitter: 0 }, false); tail.visible = false; void tail;
  const edgeBar = (() => { const v = new Vox(); v.box(0, BY - 2, 0, 1, BY + BH + 2, 1, '#6a4428'); v.box(-1, BY + BH + 2, -1, 2, BY + BH + 4, 2, GOLD); v.box(-1, BY - 4, -1, 2, BY - 3, 2, GOLD); return part(v, { jitter: 0 }); })(); banner.add(edgeBar);
  const seal = part(sealVox(), { jitter: 0.02 }); seal.position.set(BL - 8, BY + 7, 0); seal.scale.setScalar(0); banner.add(seal);
  const quill = part(quillVox(), { jitter: 0 }, false); quill.scale.setScalar(1.1); banner.add(quill);
  // flag over the dais
  const flagPole = part(swordPole(), { jitter: 0 }); flagPole.position.set(-34, 0, -8); scene.add(flagPole);
  const flagCols = []; for (let c = 0; c < 13; c++) { const o = part(flagVoxCol(c), { jitter: 0.02 }, false); scene.add(o); flagCols.push(o); }
  // ---------- light: low warm sun from the left-front, cool sky fill ----------
  scene.add(new THREE.HemisphereLight('#aab8ff', '#5a4a6a', 1.15));
  const key = new THREE.DirectionalLight('#ffd7a8', 3.2); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 62, bottom: -62, near: 1, far: 500 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.07; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7f9bff', 0.8); rim.position.set(60, 50, -40); scene.add(rim);
  // ---------- points: stars, lamp halos, word chips, seal sparkles ----------
  const pxPerUnit = CH / (VW / aspect);
  const mkPoints = (n, size, color, opacity, target = scene) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: glowTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NST = lite ? 30 : 60; const stars = mkPoints(NST, 0.9, '#ffffff', 0.8, cam); const stD = Array.from({ length: NST }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 200, y: 14 + hash3(i, 2, 9) * 70, ph: hash3(i, 3, 9) * 6.28 }));
  const lampHalo = mkPoints(3, 8, '#ffd98a', 0.5);
  const NCH = lite ? 12 : 18; const chips = new THREE.Group(); scene.add(chips);
  const chipGeo = new THREE.BoxGeometry(4.2, 2.4, 1), chipMat = new THREE.MeshBasicMaterial({ color: '#fff6df', toneMapped: false }), inkGeo = new THREE.BoxGeometry(2.7, 0.6, 0.4), inkMat = new THREE.MeshBasicMaterial({ color: '#1b1428', toneMapped: false }); disposables.push(chipGeo, chipMat, inkGeo, inkMat);
  const chipM = Array.from({ length: NCH }, (_, i) => { const m = new THREE.Mesh(chipGeo, chipMat); const ink = new THREE.Mesh(inkGeo, inkMat); ink.position.z = 0.55; ink.scale.x = 0.6 + 0.4 * hash3(i, 4, 4); m.add(ink); m.visible = false; m.frustumCulled = false; chips.add(m); return m; });
  const NSP = lite ? 24 : 40; const sparks = mkPoints(NSP, 2.0, '#ffe27a', 0.0, scene); const spD = Array.from({ length: NSP }, (_, i) => ({ a: hash3(i, 1, 5) * 6.283, s: 8 + hash3(i, 2, 5) * 14 }));
  // word-chip launch times: chip k leaves his mouth when the speech progress reaches k / NCH
  const launch = Array.from({ length: NCH }, (_, k) => { let lo = 0, hi = c1; const target = (k + 0.5) / NCH; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (progAt(m) < target) lo = m; else hi = m; } return hi; });
  // ---------- camera ----------
  const dir = new THREE.Vector3(-0.2, 0.13, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const mouthPos = new THREE.Vector3(); const tmp = new THREE.Vector3();
  function update(t) {
    const p = progAt(t), cnt = Math.round(from + (to - from) * p); const lead = BL * p; const done = t >= c1;
    // speaking: head nods and the mouth flaps on each word; at the end he lowers his head and lifts the hand
    const phase = p * NCH * Math.PI * 2 * 0.5 * 2; const talk = (1 - smooth(seg(t, c1 - 0.05, c1 + 0.15))) * smooth(seg(t, c0 - 0.2, c0 + 0.1));
    const flap = Math.sin(phase) > -0.1 ? 1 : 0; mouth.visible = flap * talk > 0.5;
    neck.rotation.z = -0.05 * Math.abs(Math.sin(phase * 0.5)) * talk - 0.07 * smooth(seg(t, c1, c1 + 0.35)); neck.rotation.y = -0.42 + 0.05 * Math.sin(t * 2.2);
    lean.rotation.z = -0.02 * Math.sin(phase * 0.5) * talk; lean.position.y = Math.abs(Math.sin(phase * 0.5)) * 0.35 * talk;
    const wave = Math.sin(phase * 0.5) * 0.06 * talk;
    armL.piv.rotation.z = 1.0 + wave; armL.el.rotation.z = 0.75 - wave * 1.3;
    armR.piv.rotation.z = 0.12 + Math.sin(t * 2) * 0.01; hat.rotation.z = 0.5 + 0.04 * Math.sin(phase * 0.5) * talk;
    // banner unrolls
    cols.forEach((o, c) => { o.visible = c * 2 + 2 <= lead + 0.001; }); const bw = lead; edgeBar.position.set(Math.min(BL, bw) - 0.5, 0, 0.0); edgeBar.visible = lead > 0.5;
    // quill scribbles at the leading edge
    quill.position.set(lead + 2.5, BY + 13 + Math.sin(t * 6.5) * 7 + Math.sin(t * 24) * 0.8, 3); quill.rotation.z = -0.35 + Math.sin(t * 17) * 0.1; quill.visible = !done || t < c1 + 0.12;
    if (done) quill.position.set(lead + 2.5 + (t - c1) * 22, BY + 13 + (t - c1) * 40, 3);
    // seal stamps after the last word
    const sk = seg(t, c1 + 0.04, c1 + 0.2); { const sq = t >= c1 + 0.2 ? Math.exp(-14 * (t - c1 - 0.2)) : 0; const u = sk > 0 ? (sk < 1 ? 1.5 - 0.5 * smooth(sk) : 1 + 0.08 * Math.exp(-8 * (t - c1 - 0.2)) * Math.sin((t - c1) * 40)) : 0.0001; seal.scale.set(u * (1 + 0.3 * sq), u * (1 - 0.25 * sq), u); }
    // flag waves
    flagCols.forEach((o, c) => { const w = Math.sin(t * 3.3 - c * 0.55) * (0.5 + c * 0.1); o.position.set(-33 + c * 2, 44 + w, -8 + Math.sin(t * 2.4 - c * 0.5) * 0.6); });
    // word chips fly from his mouth to the pen
    { mouthPos.set(5, 2, 0); neck.localToWorld(mouthPos); const tipX = lead + 1.5, tipY = BY + BH + 8, tipZ = PZ + 2;
      for (let i = 0; i < NCH; i++) { const m = chipM[i]; const k = (t - launch[i]) / 0.5; if (k < 0 || k > 1) { m.visible = false; continue; } m.visible = true;
        const e = smooth(k); const sx = mouthPos.x + 6, sy = mouthPos.y + 3; m.position.set(sx + (tipX - sx) * e, sy + (tipY - sy) * e + Math.sin(e * Math.PI) * 16, mouthPos.z + (tipZ - mouthPos.z) * e + 3); m.rotation.z = Math.sin(k * 6 + i) * 0.25; m.scale.setScalar((0.3 + 0.7 * Math.min(1, k / 0.25)) * (k > 0.85 ? 1 - (k - 0.85) / 0.15 * 0.7 : 1)); } }
    // camera
    const open = smooth(seg(t, c1 - 0.5, c1 + 0.3));
    target.set(7, 31, 0); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = 1.0 + 0.06 * smooth(seg(t, 0, TL.D)) - 0.0 * open; cam.updateProjectionMatrix();
    key.position.set(target.x - 110, target.y + 85, target.z + 100); key.target.position.copy(target);
    { const dx = -t * 0.3; bg.position.set(0, 0, -1300); void dx; const a = stars.geometry.attributes.position; stD.forEach((s, i) => a.setXYZ(i, ((s.x * 0.5 + 200) % 100) - 50 || 0, hh * (0.2 + 0.75 * ((s.y - 14) / 70)), -1200 + 0.01 * Math.sin(t * 3 + s.ph))); a.needsUpdate = true; stars.material.opacity = 0.8; }
    { const a = lampHalo.geometry.attributes.position; lamps.forEach((l, i) => a.setXYZ(i, l.position.x, 19.5, l.position.z + 2)); a.needsUpdate = true; }
    { const a = sparks.geometry.attributes.position; const ts = Math.max(0, t - c1 - 0.2); spD.forEach((s, i) => { const d = 5 + s.s * (1 - Math.exp(-3.2 * ts)) / 3.2; a.setXYZ(i, PX + 1 + BL - 8 + Math.cos(s.a) * d, BY + 7 + Math.sin(s.a) * d * 0.9 - ts * ts * 4, PZ + 4); });
      a.needsUpdate = true; sparks.material.opacity = t > c1 + 0.2 ? 0.95 * Math.max(0, 1 - ts / 0.4) : 0; }
    void tmp;
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
