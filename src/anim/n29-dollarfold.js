// Nov 29 (Kytheros Day 20) Q3: "How many times can you fold a U.S. dollar bill back and forth before it tears?"
// A one-dollar bill (pixel-engraved front with George Washington in his oval, green back with the pyramid, the eagle and
// the big ONE) stands in a vintage brass fold tester on a green-leather banker's desk, lit warm by an off-screen banker's lamp. The tester
// grips the left half and folds the right half forward then back about the centre crease, one double fold per tick.
// Big guesses: the folds speed up into a motion blur while the counter runs on to the real guess. Wear (a whitened,
// fuzzy crease, crumple ridges, lint) grows with the COUNT only (log scale), never with the answer; the bill never tears.
// On the guess the head stops with the bill flat, a gold glint runs down the crease and the camera eases back.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3, rng } from './voxel.js';

export const UNIT = 'FOLDS';
export const UNIT1 = 'FOLD';
const D = 3.45, OUT0 = 3.15, C0 = 0.3;
const BW = 47, BH = 20, HALF = BW / 2;          // bill (world units), crease at x = 0, bottom edge y = 0
const AMP = 135 * Math.PI / 180;                // fold angle each way (as on an MIT fold tester)
const CR = 0.5;                                  // crease radius
const TW = 320, TH = 136;                        // bill texture (pixels)

const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- rig (renderer, composer, helpers)
function rig({ canvas, W, H, lite, VW }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const mats = {
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.05 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  };
  disposables.push(...Object.values(mats));
  const vobj = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.04, ...o }); const grp = new THREE.Group();
    if (g.solid) { disposables.push(g.solid); const m = new THREE.Mesh(g.solid, mats[o.mat || 'solid']); m.castShadow = o.shadow !== false; m.receiveShadow = true; grp.add(m); }
    if (g.glow) { disposables.push(g.glow); grp.add(new THREE.Mesh(g.glow, mats.glow)); }
    return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const target = new THREE.Vector3();
  const look = (x, y, z, zoom, d) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(d, 700); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const particles = (n, color, sizeU, opacity = 1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: sizeU * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const glow = (color, size, opacity) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); scene.add(m); return m; };
  return {
    renderer, scene, ov, cam, composer, mats, vobj, look, particles, glow, disposables, pxPerUnit, VW,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); ov.traverse((o) => { if (o.isPoints) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}

// ---------------------------------------------------------------- the bill (pixel-engraved canvas textures)
const PAPER = '#e2e7c9', PAPER2 = '#cfd6b6', HI = '#f2f4e2';
const FK = '#17271d', FG = '#2d4a35', FM = '#5c7660', FL = '#98a98c';      // front ink: green-black engraving
const BK = '#1f4f2c', BG = '#2f6c3e', BM = '#5f9468', BL = '#a3c0a0';      // back ink: green
const TSEAL = '#2c7d48', SER = '#2c7d48', FED = '#1c1e1d';
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function quantize(g, w, h, pal) {   // snap every pixel to the palette: crisp pixel-art engraving (kills canvas anti-aliasing)
  const P = pal.map(hexRGB), im = g.getImageData(0, 0, w, h), d = im.data, memo = new Map();   // most pixels repeat a few colours
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
    const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; let best = memo.get(key);
    if (best === undefined) { best = 0; let bd = 1e9; for (let k = 0; k < P.length; k++) { const dr = d[i] - P[k][0], dg = d[i + 1] - P[k][1], db = d[i + 2] - P[k][2]; const e = dr * dr * 0.8 + dg * dg + db * db * 0.7; if (e < bd) { bd = e; best = k; } } memo.set(key, best); }
    d[i] = P[best][0]; d[i + 1] = P[best][1]; d[i + 2] = P[best][2]; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); }
const FONT = (px) => `${px}px "Press Start 2P", monospace`;
function text(g, s, x, y, px, col, align = 'center') { g.font = FONT(px); g.textAlign = align; g.textBaseline = 'top'; g.fillStyle = col; g.fillText(s, Math.round(x), Math.round(y)); }
const MINI = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', B: '110101110101110', F: '111100110100100', L: '100100100100111' };
function mini(g, s, x, y, col) { g.fillStyle = col; let cx = x; for (const ch of s) { const m = MINI[ch]; if (m) for (let i = 0; i < 15; i++) if (m[i] === '1') g.fillRect(cx + (i % 3), y + Math.floor(i / 3), 1, 1); cx += 4; } }
function paper(g, seed) { g.fillStyle = PAPER; g.fillRect(0, 0, TW, TH); const r = rng(seed);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.7 ? PAPER2 : HI; g.fillRect(Math.floor(r() * TW), Math.floor(r() * TH), 1, 1); }
  for (let i = 0; i < 10; i++) { g.fillStyle = r() < 0.5 ? '#c7584f' : '#4f6fc7'; const x = Math.floor(r() * TW), y = Math.floor(r() * TH); g.fillRect(x, y, 1 + (r() < 0.5 ? 1 : 0), 1); } }   // red + blue security fibres
function border(g, ink, mid) {   // engraved lace border
  g.fillStyle = ink; g.fillRect(4, 4, TW - 8, 2); g.fillRect(4, TH - 6, TW - 8, 2); g.fillRect(4, 4, 2, TH - 8); g.fillRect(TW - 6, 4, 2, TH - 8);
  for (let y = 6; y < TH - 6; y++) for (let x = 6; x < TW - 6; x++) { const inBand = x < 12 || x >= TW - 12 || y < 12 || y >= TH - 12; if (!inBand) continue;
    const a = ((x + y) & 3) === 0, b = ((x - y) & 3) === 0; if (a || b) { g.fillStyle = (x + y) % 8 === 0 ? ink : mid; g.fillRect(x, y, 1, 1); } }
  g.fillStyle = ink; g.fillRect(12, 12, TW - 24, 1); g.fillRect(12, TH - 13, TW - 24, 1); g.fillRect(12, 12, 1, TH - 24); g.fillRect(TW - 13, 12, 1, TH - 24); }
function rosette(g, cx, cy, r, ink, mid, digitCol) {
  g.fillStyle = PAPER; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; g.fillStyle = k % 2 ? ink : mid; g.fillRect(Math.round(cx + Math.cos(a) * (r - 1.5)) - 1, Math.round(cy + Math.sin(a) * (r - 1.5)) - 1, 2, 2); }
  g.strokeStyle = ink; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r - 4, 0, Math.PI * 2); g.stroke();
  text(g, '1', cx + 1, cy - 7, 16, digitCol); }
function sealRing(g, cx, cy, r, col, teeth = 36) { g.fillStyle = col; g.beginPath();
  for (let k = 0; k <= teeth * 2; k++) { const a = k / (teeth * 2) * Math.PI * 2, rr = k % 2 ? r : r - 2; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill();
  g.fillStyle = PAPER; g.beginPath(); g.arc(cx, cy, r - 4, 0, Math.PI * 2); g.fill(); g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r - 6, 0, Math.PI * 2); g.stroke(); }

function washington() {   // George Washington (Gilbert Stuart's Athenaeum portrait, as on the $1): 48x62 px engraving
  const S = 4, w = 48, h = 62, c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S, S);
  const ell = (x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const line = (pts, col, lw = 1) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  g.save(); g.beginPath(); g.ellipse(24, 31, 23.5, 30.5, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = FG; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = y < 18 ? FK : FG; g.fillRect(0, y, w, 1); }   // engraved background, darker at the top
  for (let y = 1; y < h; y += 2) { g.fillStyle = FK; g.fillRect(0, y, w, 0.5); }
  // coat + collar, white jabot
  ell(24, 67, 26, 18, FK); line([[12, 53], [18.5, 58], [21, 62]], FM, 1.2); line([[36, 53], [29.5, 58], [27, 62]], FM, 1.2);
  g.fillStyle = HI; g.beginPath(); g.moveTo(17.5, 46.5); g.lineTo(30, 46.5); g.lineTo(27.5, 55); g.lineTo(24, 61.5); g.lineTo(20.5, 55); g.closePath(); g.fill();
  line([[22.2, 49], [23.2, 56]], FL, 0.7); line([[26.2, 49], [25.2, 56]], FL, 0.7);
  g.fillStyle = PAPER2; g.fillRect(19.5, 38, 8.5, 9.5); g.fillStyle = FL; g.fillRect(26, 39, 2, 7.5); g.fillRect(19.5, 43, 1.2, 4);              // neck
  // powdered hair: full and swept back, queue ribbon behind
  ell(27.5, 25, 13.2, 15.5, HI); ell(31.5, 34, 7, 7.5, HI); line([[35, 36], [38, 31], [40.3, 25]], FL, 0.7);
  g.fillStyle = FK; g.fillRect(38.5, 33, 2.6, 5); ell(41.2, 37.5, 2.6, 1.5, FK);
  // face, turned a little to the viewer's left: broad, light, with a strong jaw
  g.strokeStyle = FM; g.lineWidth = 1.1; g.beginPath(); g.ellipse(22, 28.8, 10.1, 12.9, 0, 0, Math.PI * 2); g.stroke();
  ell(22, 28.8, 9.8, 12.6, PAPER); ell(21.6, 38.2, 7.2, 4.2, PAPER); ell(28.6, 31, 3.0, 7.5, PAPER2); ell(15.6, 31, 1.6, 5, PAPER2);
  // hair over the high forehead + the side rolls over the ear
  ell(25.8, 15.3, 12, 5.3, HI); line([[15.2, 18.8], [18.5, 15.6], [24, 13.6], [31, 13.8], [36.5, 17.2]], FL, 0.6); line([[15.4, 19.6], [21, 17.8], [27, 18.2]], PAPER2, 0.9);
  line([[28, 18.5], [34, 19.6], [39, 23.5]], FL, 0.5); line([[30, 15.8], [36.5, 18], [40, 22]], FL, 0.6); line([[33, 21.5], [38.5, 25.2]], FL, 0.6);
  for (const [x, y, rx] of [[34, 25.6, 4.6], [33.6, 30.4, 4.2]]) { ell(x, y, rx, 2.4, HI); line([[x - rx + 0.5, y + 2.1], [x + rx - 0.5, y + 2.3]], FM, 0.8); g.fillStyle = FL; g.fillRect(x + rx - 2.2, y - 0.6, 1.4, 1.4); }
  ell(13.0, 25.5, 2.7, 3.6, HI); line([[11.8, 28.4], [14.4, 28.6]], FL, 0.6);
  // brows, eyes, nose, firm mouth
  line([[16.6, 23.6], [18.8, 22.8], [21, 23.3]], FG, 1.0); line([[23.8, 23.3], [26, 22.8], [28.2, 23.8]], FG, 1.0);
  ell(18.9, 25.9, 1.15, 0.7, FK); ell(25.5, 25.9, 1.15, 0.7, FK); line([[17.6, 25.1], [20.2, 25.0]], FM, 0.5); line([[24.2, 25.0], [26.8, 25.1]], FM, 0.5);
  line([[23.1, 25.4], [23.6, 30.6]], FL, 0.8); line([[22.4, 25.8], [21.4, 30.8], [20.4, 32.4]], FM, 0.8); line([[20.4, 32.6], [22.2, 33.2], [23.6, 32.4]], FM, 0.9); g.fillStyle = FG; g.fillRect(20.6, 32.3, 1, 0.9);
  line([[18.4, 36.7], [21.5, 36.2], [24.6, 36.6]], FG, 1.0); line([[19.6, 37.9], [23.4, 37.9]], FL, 0.6);
  line([[14.6, 30.5], [16.2, 36.8], [19.2, 41.3], [23.4, 42.2], [27, 40.2], [29.8, 36]], FL, 0.6);
  line([[26.6, 28.5], [28, 33]], FL, 0.6);
  g.restore();
  g.strokeStyle = FK; g.lineWidth = 1.6; g.beginPath(); g.ellipse(24, 31, 23.2, 30.2, 0, 0, Math.PI * 2); g.stroke();
  const o = document.createElement('canvas'); o.width = w; o.height = h; const og = o.getContext('2d', { willReadFrequently: true }); og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
  og.drawImage(c, 0, 0, w, h); quantize(og, w, h, [FK, FG, FM, FL, PAPER, PAPER2, HI]); return o; }

function frontCanvas() {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d', { willReadFrequently: true });
  paper(g, 11); border(g, FK, FM);
  for (const [x, y] of [[26, 26], [TW - 26, 26], [26, TH - 26], [TW - 26, TH - 26]]) rosette(g, x, y, 13, FK, FM, FK);
  text(g, 'THE UNITED STATES OF AMERICA', TW / 2, 16, 8, FK);
  // portrait oval + ornate frame
  g.fillStyle = FM; for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; g.fillRect(Math.round(TW / 2 + Math.cos(a) * 27.5) - 1, Math.round(62 + Math.sin(a) * 34.5) - 1, 2, 2); }
  g.drawImage(washington(), TW / 2 - 24, 31);
  // "ONE" scroll under the portrait, "ONE DOLLAR" along the bottom
  g.fillStyle = FG; g.fillRect(TW / 2 - 22, 98, 44, 11); g.fillRect(TW / 2 - 26, 100, 4, 7); g.fillRect(TW / 2 + 22, 100, 4, 7);
  text(g, 'ONE', TW / 2 + 1, 100, 8, HI);
  text(g, 'ONE DOLLAR', TW / 2, 112, 8, FK);
  // Federal Reserve seal (left, black) + Treasury seal (right, green)
  sealRing(g, 84, 66, 17, FED, 30); text(g, 'B', 85, 59, 16, FED);
  sealRing(g, TW - 82, 74, 15, TSEAL, 30);
  { // Treasury shield: balance scales on top, chevron with stars across the middle, key below
    const sx = TW - 90, sy = 64; g.fillStyle = TSEAL; g.fillRect(sx, sy, 16, 13); g.fillRect(sx + 1, sy + 13, 14, 2); g.fillRect(sx + 3, sy + 15, 10, 2); g.fillRect(sx + 6, sy + 17, 4, 1);
    g.fillStyle = PAPER; g.fillRect(sx + 2, sy + 2, 12, 1); g.fillRect(sx + 7, sy + 2, 2, 4); g.fillRect(sx + 2, sy + 4, 3, 1); g.fillRect(sx + 11, sy + 4, 3, 1);   // scales
    for (let k = 0; k < 7; k++) { g.fillRect(sx + 1 + k, sy + 11 - k, 2, 2); g.fillRect(sx + 13 - k, sy + 11 - k, 2, 2); }                                          // chevron
    g.fillStyle = TSEAL; for (let k = 1; k < 7; k += 2) { g.fillRect(sx + 2 + k, sy + 11 - k, 1, 1); g.fillRect(sx + 13 - k, sy + 11 - k, 1, 1); }                 // stars on it
    g.fillStyle = PAPER; g.fillRect(sx + 7, sy + 12, 2, 4); g.fillRect(sx + 6, sy + 11, 4, 2); g.fillRect(sx + 9, sy + 14, 2, 1); }                             // key
  // Federal Reserve district number (2 = New York, matching the "B" seal and serial prefix), serials (upper right + lower left), signatures
  text(g, '2', 52, 54, 16, FG); text(g, '2', TW - 50, 54, 16, FG);
  mini(g, 'B 17761789 F', TW - 96, 36, SER); mini(g, 'B 17761789 F', 44, 104, SER);
  g.strokeStyle = FK; g.lineWidth = 1; for (const [x0, y0] of [[60, 96], [TW - 116, 94]]) { g.beginPath(); for (let i = 0; i <= 36; i++) { const x = x0 + i, y = y0 + Math.sin(i * 0.8) * 2.2 + Math.sin(i * 0.31) * 1.4; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  quantize(g, TW, TH, [FK, FG, FM, FL, PAPER, PAPER2, HI, TSEAL, FED, '#c7584f', '#4f6fc7']);
  return c; }

function backCanvas() {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d', { willReadFrequently: true });
  paper(g, 23); border(g, BK, BM);
  for (const [x, y] of [[26, 26], [TW - 26, 26], [26, TH - 26], [TW - 26, TH - 26]]) rosette(g, x, y, 13, BK, BM, BK);
  text(g, 'THE UNITED STATES OF AMERICA', TW / 2, 16, 8, BK);
  // big ONE with IN GOD WE TRUST above
  text(g, 'IN GOD WE TRUST', TW / 2, 44, 8, BK);
  text(g, 'ONE', TW / 2 + 2, 62, 24, BM); text(g, 'ONE', TW / 2, 60, 24, BK);
  text(g, 'ONE DOLLAR', TW / 2, 112, 8, BK);
  // Great Seal circles: pyramid with the eye (left), eagle with the shield (right)
  for (const cx of [76, TW - 76]) { g.fillStyle = BL; g.beginPath(); g.arc(cx, 68, 27, 0, Math.PI * 2); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(cx, 68, 24, 0, Math.PI * 2); g.fill();
    g.strokeStyle = BK; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, 68, 24, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(cx, 68, 27, 0, Math.PI * 2); g.stroke(); }
  { const cx = 76; for (let s = 0; s < 7; s++) { const y = 86 - s * 3.4, half = 17 - s * 2.1; g.fillStyle = s % 2 ? BG : BM; g.fillRect(Math.round(cx - half), Math.round(y - 3.4), Math.round(half * 2), 3); g.fillStyle = BK; for (let x = cx - half + (s % 2 ? 2 : 4); x < cx + half; x += 5) g.fillRect(Math.round(x), Math.round(y - 3.4), 1, 3); }
    g.fillStyle = BK; g.fillRect(cx - 18, 86, 36, 2);
    for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + (k - 6.5) * 0.24; g.fillStyle = BM; g.fillRect(Math.round(cx + Math.cos(a) * 12), Math.round(56 + Math.sin(a) * 12), 1, 2); }   // rays
    g.fillStyle = BK; g.beginPath(); g.moveTo(cx, 47); g.lineTo(cx + 8, 60); g.lineTo(cx - 8, 60); g.closePath(); g.fill(); g.fillStyle = HI; g.beginPath(); g.moveTo(cx, 49.5); g.lineTo(cx + 5.8, 58.6); g.lineTo(cx - 5.8, 58.6); g.closePath(); g.fill();
    g.fillStyle = BK; g.fillRect(cx - 2, 54, 4, 2); g.fillRect(cx - 1, 53, 2, 4); }
  { const cx = TW - 76;
    g.fillStyle = BG; g.beginPath(); g.moveTo(cx - 3, 64); g.lineTo(cx - 21, 50); g.lineTo(cx - 19, 60); g.lineTo(cx - 22, 64); g.lineTo(cx - 16, 70); g.lineTo(cx - 5, 72); g.fill();   // wings
    g.beginPath(); g.moveTo(cx + 3, 64); g.lineTo(cx + 21, 50); g.lineTo(cx + 19, 60); g.lineTo(cx + 22, 64); g.lineTo(cx + 16, 70); g.lineTo(cx + 5, 72); g.fill();
    g.fillStyle = BK; for (let k = 0; k < 4; k++) { g.fillRect(cx - 19 + k * 4, 56 + k * 2, 1, 6); g.fillRect(cx + 18 - k * 4, 56 + k * 2, 1, 6); }
    g.fillStyle = HI; g.fillRect(cx - 3, 54, 6, 6); g.fillStyle = BK; g.fillRect(cx - 1, 56, 1, 1); g.fillStyle = '#d8b445'; g.fillRect(cx - 5, 57, 2, 1);   // white head, eye, beak
    g.fillStyle = BK; g.fillRect(cx - 6, 61, 12, 4); g.fillStyle = PAPER; for (let x = -5; x <= 5; x += 2) { g.fillStyle = (x + 5) % 4 ? PAPER : BK; g.fillRect(cx + x, 65, 1, 11); }
    g.fillStyle = BK; g.fillRect(cx - 6, 65, 1, 10); g.fillRect(cx + 5, 65, 1, 10); g.fillRect(cx - 5, 75, 10, 1); g.fillRect(cx - 3, 76, 6, 2);
    g.fillStyle = BM; g.fillRect(cx - 12, 79, 8, 2); g.fillRect(cx + 4, 79, 8, 2);                                                                      // olive branch + arrows
    for (let k = 0; k < 13; k++) { const a = k / 13 * Math.PI * 2; g.fillStyle = BK; g.fillRect(Math.round(cx + Math.cos(a) * 5), Math.round(45 + Math.sin(a) * 2.5), 1, 1); } }
  text(g, 'ONE', 76, 99, 8, BK); text(g, 'ONE', TW - 76, 99, 8, BK);
  quantize(g, TW, TH, [BK, BG, BM, BL, PAPER, PAPER2, HI, '#d8b445', '#c7584f', '#4f6fc7']);
  // mirror so it reads right on the back faces (u runs right-to-left seen from behind)
  const m = document.createElement('canvas'); m.width = TW; m.height = TH; const mg = m.getContext('2d', { willReadFrequently: true }); mg.translate(TW, 0); mg.scale(-1, 1); mg.drawImage(c, 0, 0); return m; }

function creaseCanvas() {   // worn crease: whitened paper fibres, fuzzy edges (alpha)
  const w = 32, h = 128, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); const r = rng(77);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.abs(x - w / 2 + 0.5) / (w / 2); const a = Math.max(0, 1 - d * (1.2 + 0.5 * r())) ** 1.6;
    if (a <= 0.02) continue; const v = 235 + Math.floor(r() * 20); g.fillStyle = `rgba(${v},${v},${v - 12},${a.toFixed(3)})`; g.fillRect(x, y, 1, 1); }
  for (let i = 0; i < 70; i++) { const y = r() * h, x = w / 2 + (r() - 0.5) * w * 0.9; g.fillStyle = 'rgba(255,255,246,0.9)'; g.fillRect(Math.floor(x), Math.floor(y), 1, 1 + Math.floor(r() * 3)); }
  return c; }

// ---------------------------------------------------------------- desk + fold tester + lamp (voxels)
const WAL = ['#5a3421', '#633a25', '#55311f'], LEA = ['#2d5a43', '#2a553f', '#30604a'], BR = ['#d9a945', '#c9963a', '#e6bb5a'];
function deskV() { const v = new Vox();
  for (let x = -62; x <= 62; x++) for (let z = -26; z <= 22; z++) {
    const sx = 0.9216 * x - 0.3871 * z; if (sx < -34.5 || sx > 37.5) continue;   // only what the fixed camera can see (+3 margin): ~40% fewer faces to mesh
    const rim = x <= -58 || x >= 58 || z <= -22 || z >= 18, tool = !rim && (x === -56 || x === 56 || z === -20 || z === 16);
    v.set(x, -1, z, rim ? WAL[Math.floor(hash3(x >> 2, 0, z) * 3)] : tool ? '#c9a44a' : LEA[Math.floor(hash3(x, 1, z) * 3)]);
    if (z === 22) for (let y = -6; y <= -2; y++) v.set(x, y, z, y === -2 ? '#6b4029' : WAL[Math.floor(hash3(x >> 3, y, 2) * 3)]); }
  return v; }
function plinthV() { const v = new Vox();   // walnut instrument base with brass trim (voxel = 0.5)
  for (let x = -60; x <= 60; x++) for (let y = 0; y <= 9; y++) for (let z = -14; z <= 14; z++) {
    const edge = y === 9 && (Math.abs(x) >= 59 || Math.abs(z) >= 13), foot = y <= 1 && Math.abs(x) >= 55 && Math.abs(z) >= 10;
    if (y <= 1 && !foot) continue;
    v.set(x, y, z, foot ? BR[1] : edge ? BR[(x + z) & 1 ? 0 : 2] : y === 9 ? '#4a2b1b' : WAL[Math.floor(hash3(x >> 3, y >> 1, z >> 3) * 3)]); }
  for (let x = -52; x <= -30; x++) for (let y = 3; y <= 7; y++) v.set(x, y, 15, y === 3 || y === 7 || x === -52 || x === -30 ? BR[1] : BR[2]);   // blank brass nameplate
  v.set(-24, 6, 15, '#62ff7a', true); v.set(-24, 5, 15, '#2a3a2a');                                                                 // pilot light
  return v; }
function jawV(h) { const v = new Vox();   // vertical brass clamp jaw: two cheeks + knurled knob (voxel = 0.5)
  for (let y = -2; y <= h; y++) for (const z of [-2, -1, 1, 2]) for (let x = -1; x <= 1; x++) v.set(x, y, z, Math.abs(z) === 2 ? BR[0] : BR[(y >> 1) & 1 ? 1 : 2]);
  for (let y = h + 1; y <= h + 4; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) + Math.abs(z) <= 3) v.set(x, y, z, (y + x) & 1 ? BR[1] : BR[0]);
  return v; }
function coinsV() { const v = new Vox(); const pile = (cx, cz, n, a, b) => { for (let y = 0; y < n; y++) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { if (x * x + z * z > 18) continue; v.set(cx + x, y, cz + z, x * x + z * z > 12 ? (y & 1 ? a : b) : b); } };
  pile(0, 0, 7, '#9aa3ad', '#c9d0d7'); pile(10, 3, 4, '#9aa3ad', '#c9d0d7'); pile(5, -9, 3, '#b0643a', '#d9844e');
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 18) v.set(x - 9, 0, z + 6, x * x + z * z > 12 ? '#b0643a' : '#d9844e');
  return v; }

// ---------------------------------------------------------------- scene
export function createScene({ canvas, W, H, from = 0, to = 12, lite = false }) {
  const R = rig({ canvas, W, H, lite, VW: 60 });
  const { scene } = R; to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const add = (vox, o, pos) => { const g = R.vobj(vox, o); g.position.set(...pos); scene.add(g); return g; };

  // ---- timeline. Small guesses (<= 6): one double fold per tick, ticks exactly when the bill lies flat again.
  // Bigger guesses: the count eases out to the guess while the tester runs NV visible double folds (blurred at speed).
  const tied = to <= 6;
  const C1 = to === 0 ? 1.0 : tied ? C0 + Math.min(2.3, 0.45 * to + 0.75) : 2.6;
  const NV = tied ? to : Math.min(9, 6 + Math.floor(1.5 * Math.log10(to / 6)));
  const easeIOs = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);
  const psiAt = (t) => { const s = seg(t, C0, C1); if (tied) return to * easeIOs(s); return NV * (1 - (1 - s) ** 2) * smooth(Math.min(1, s / 0.12)); };
  const cntAt = (t) => { if (t >= C1) return to; if (tied) return Math.min(to, Math.floor(psiAt(t) + 1e-6)); return Math.min(to, Math.max(from, Math.floor(from + (to - from) * easeOutCubic(seg(t, C0, C1)) + 1e-6))); };
  const wearOf = (c) => clamp01(Math.log10(1 + c) / Math.log10(1 + 60000)) ** 0.85;   // from the COUNT only
  const WEND = wearOf(to);
  const thetaAt = (t) => { const p = psiAt(t); return AMP * Math.sin(2 * Math.PI * p) * (t >= C1 ? 0 : 1); };
  // fold peaks (one per half cycle) for lint puffs
  const peaks = []; if (to > 0) for (let j = 0; j < NV * 2; j++) { const want = j / 2 + 0.25; let a = C0, b = C1; for (let it = 0; it < 30; it++) { const m = (a + b) / 2; if (psiAt(m) < want) a = m; else b = m; } peaks.push({ t: (a + b) / 2, dir: j % 2 ? -1 : 1 }); }

  // ---- desk, tester, lamp, coins
  add(deskV(), { jitter: 0.04 }, [0, -6.5, 0]);
  add(plinthV(), { scale: 0.5, jitter: 0.03, sky: 0.55 }, [0, -6.0, 0]);
  const YT = -6 + 5;                                              // plinth top (world y)
  const jawL = add(jawV(44), { scale: 0.5, mat: 'metal', jitter: 0.02, sky: 0.55 }, [-HALF - 0.6, YT + 1.0, 0]);
  add(coinsV(), { scale: 0.5, jitter: 0.02, mat: 'metal' }, [26, -6, 13]);
  const brass = new THREE.MeshStandardMaterial({ color: '#d9a945', roughness: 0.28, metalness: 0.85 }); R.disposables.push(brass);
  const cyl = (r, l, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, l, seg); R.disposables.push(g); const m = new THREE.Mesh(g, brass); m.castShadow = true; m.receiveShadow = true; return m; };
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); R.disposables.push(g); const m = new THREE.Mesh(g, brass); m.castShadow = true; m.receiveShadow = true; return m; };
  // folding head: turret at the crease foot, an arm out to a jaw that grips the free edge
  const turret = cyl(2.0, 1.2, 32); turret.position.set(0, YT + 0.6, 0); scene.add(turret);
  const mark = box(0.5, 0.25, 2.0); mark.position.set(0, 0.7, 1.0); turret.add(mark);
  const arm = box(1, 0.6, 1.2); scene.add(arm);
  const jaw = jawL.clone(); scene.add(jaw);   // same geometry as the fixed jaw (meshed once)
  // crank wheel on the plinth front (spins with the head)
  const wheel = new THREE.Group(); wheel.position.set(17, YT - 2.6, 7.6); scene.add(wheel);
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 10, 28), brass); R.disposables.push(rim.geometry); wheel.add(rim);
    for (let k = 0; k < 3; k++) { const s = box(0.35, 4.2, 0.3); s.rotation.z = k * Math.PI / 3; wheel.add(s); }
    const hub = cyl(0.6, 0.6, 14); hub.rotation.x = Math.PI / 2; wheel.add(hub); const pin = cyl(0.3, 0.9, 10); pin.rotation.x = Math.PI / 2; pin.position.set(1.7, 0, 0.4); wheel.add(pin); }

  // ---- bill meshes (CPU-bent grids)
  const mkTex = (c, nearest = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (nearest) t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; R.disposables.push(t); return t; };
  const texF = mkTex(frontCanvas()), texB = mkTex(backCanvas());
  // one double-sided material (one shader program, one draw per half): the front print on front faces, the back print behind
  const matF = new THREE.MeshStandardMaterial({ map: texF, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  matF.onBeforeCompile = (sh) => { sh.uniforms.mapB = { value: texB };
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D mapB;')
      .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = gl_FrontFacing ? texture2D( map, vMapUv ) : texture2D( mapB, vMapUv );\ndiffuseColor *= sampledDiffuseColor;'); };
  matF.customProgramCacheKey = () => 'billFB';
  matF.shadowSide = THREE.DoubleSide; R.disposables.push(matF);
  // grid over the bill: x samples (dense near the crease), y samples
  const xsL = [], xsR = []; { const n = lite ? 18 : 26; for (let i = 0; i <= n; i++) { const k = i / n; const d = HALF * (k < 0.3 ? (k / 0.3) ** 2 * 0.12 : 0.12 + (k - 0.3) / 0.7 * 0.88); xsR.push(d); xsL.push(-HALF + (HALF - d)); } xsL.sort((a, b) => a - b); }
  const NY = lite ? 8 : 12;
  const grid = (xs) => { const nx = xs.length, ny = NY + 1, pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), idx = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; pos[k * 3] = xs[i]; pos[k * 3 + 1] = BH * j / NY; uv[k * 2] = (xs[i] + HALF) / BW; uv[k * 2 + 1] = j / NY; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); R.disposables.push(g);
    return { g, xs, nx, ny }; };
  // crumple ridges: a few random straight creases (triangle-wave ridges), fixed per bill
  const RID = Array.from({ length: 7 }, (_, k) => { const a = hash3(k, 3, 9) * Math.PI; return { cx: Math.cos(a), cy: Math.sin(a), f: 0.06 + 0.08 * hash3(k, 5, 9), ph: hash3(k, 7, 9), A: 0.5 + 0.5 * hash3(k, 8, 9) }; });
  const crumple = (x, y) => { let s = 0; for (const r of RID) { const u = (x * r.cx + y * r.cy) * r.f + r.ph; s += r.A * (Math.abs(u - Math.floor(u) - 0.5) - 0.25); } return s; };
  const bendAt = (d, th, out) => { const a = Math.abs(th), sg = th < 0 ? -1 : 1, L = CR * a;
    let px, pz, nx, nz; if (d < L) { const u = d / CR; px = CR * Math.sin(u); pz = CR * (1 - Math.cos(u)); nx = -Math.sin(u); nz = Math.cos(u); }
    else { px = CR * Math.sin(a) + (d - L) * Math.cos(a); pz = CR * (1 - Math.cos(a)) + (d - L) * Math.sin(a); nx = -Math.sin(a); nz = Math.cos(a); }
    out[0] = px; out[1] = sg * pz; out[2] = nx; out[3] = sg * nz; return out; };
  const B4 = [0, 0, 0, 0];
  const left = grid(xsL), flap = grid(xsR);
  const crumpleL = new Float32Array(left.nx * left.ny), crumpleR = new Float32Array(flap.nx * flap.ny);
  for (let j = 0; j < left.ny; j++) for (let i = 0; i < left.nx; i++) crumpleL[j * left.nx + i] = crumple(left.xs[i], BH * j / NY);
  for (let j = 0; j < flap.ny; j++) for (let i = 0; i < flap.nx; i++) crumpleR[j * flap.nx + i] = crumple(flap.xs[i], BH * j / NY);
  const billGroup = new THREE.Group(); billGroup.position.set(0, YT + 1.0, 0); scene.add(billGroup);
  for (const G of [left.g, flap.g]) { const f = new THREE.Mesh(G, matF); f.castShadow = true; f.receiveShadow = true; billGroup.add(f); }
  // motion ghosts of the flap (fast folding blur)
  const NG = lite ? 3 : 5, ghosts = [];
  for (let k = 0; k < NG; k++) { const G = grid(xsR); const m = new THREE.MeshBasicMaterial({ map: texF, color: '#dfe6cc', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); R.disposables.push(m);
    const me = new THREE.Mesh(G.g, m); me.renderOrder = 2; billGroup.add(me); ghosts.push({ G, m, me }); }
  // worn crease strip (both faces)
  const cTex = mkTex(creaseCanvas(), false); const xsC = []; for (let i = 0; i <= 12; i++) xsC.push(-0.7 + 1.4 * i / 12);
  const crease = grid(xsC); const cm = new THREE.MeshBasicMaterial({ map: cTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: true, color: '#fffdf2' }); R.disposables.push(cm);
  { const uv = crease.g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (crease.xs[k % crease.nx] + 0.7) / 1.4); uv.needsUpdate = true; }
  const creaseF = new THREE.Mesh(crease.g, cm); creaseF.renderOrder = 3; billGroup.add(creaseF);

  const place = (Gd, th, crum, offN, kind) => {   // kind 'L' (fixed half), 'R' (flap), 'C' (crease strip)
    const p = Gd.g.attributes.position, nx = Gd.nx;
    for (let j = 0; j < Gd.ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = Gd.xs[i], y = BH * j / NY, cr = crum ? crum[k] * crumAmp : 0;
      if (x <= 0 && kind !== 'R') { p.setXYZ(k, x, y, cr + (kind === 'C' ? offN : 0)); continue; }
      const d = Math.max(0, x); bendAt(d, th, B4);
      const o = cr + offN; p.setXYZ(k, B4[0] + B4[2] * o, y, B4[1] + B4[3] * o); }
    p.needsUpdate = true; };
  let crumAmp = 0;

  // ---- particles: lint puffs off the crease at each fold, a gold glint down the crease on the guess
  const lintM = new THREE.MeshStandardMaterial({ color: '#eef1de', roughness: 0.9 }); R.disposables.push(lintM);
  const PER = lite ? 4 : 7, NL = Math.max(1, peaks.length * PER);
  const lintG = new THREE.BoxGeometry(0.32, 0.32, 0.32); R.disposables.push(lintG);
  const lint = new THREE.InstancedMesh(lintG, lintM, NL); lint.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lint.frustumCulled = false; scene.add(lint);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), E = new THREE.Euler();
  const NSK = lite ? 18 : 34, spark = R.particles(NSK, '#ffe08a', 1.0, 1), skP = spark.geometry.attributes.position;
  const glint = R.glow('#fff1b0', 6, 0);

  // ---- lights: cool moonlit fill, warm key from the upper left, the banker's lamp, a rim from behind
  scene.add(new THREE.HemisphereLight('#a9c2f5', '#2a2438', 0.55));
  const key = new THREE.DirectionalLight('#fff0d8', 1.7); key.position.set(-40, 70, 70); key.castShadow = true;
  key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -55, right: 55, top: 45, bottom: -30, near: 1, far: 300 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04; key.shadow.radius = 3; key.target.position.set(0, 6, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9cc0ff', 0.7); rim.position.set(30, 30, -60); scene.add(rim);
  const lampL = new THREE.PointLight('#ffcf85', 240, 70, 1.4); lampL.position.set(-34, 9, -4); scene.add(lampL);
  const pool = R.glow('#ffcc77', 30, 0.16); pool.rotation.x = -Math.PI / 2; pool.position.set(-26, -6.3, -2);
  const camDir = new THREE.Vector3(0.42, 0.36, 1).normalize();

  function update(t) {
    const count = cntAt(t);
    const th = thetaAt(t);
    const ts = t - C1, landed = to > 0 && ts >= 0;
    // wear follows the count shown
    const wNow = to === 0 ? 0 : (t >= C1 ? WEND : wearOf(Math.max(count, tied ? psiAt(t) : (to * easeOutCubic(seg(t, C0, C1))))));
    crumAmp = 0.9 * wNow;
    const rest = landed ? (WEND > 0 ? 0.12 * WEND * Math.exp(-3 * ts) * Math.cos(ts * 16) : 0) : 0;   // little shiver when it stops
    const thV = th + rest;
    place(left, 0, crumpleL, 0, 'L'); place(flap, thV, crumpleR, 0, 'R');
    left.g.computeVertexNormals(); flap.g.computeVertexNormals();
    // crease strip: just off the front face (it follows the bend), fades in with wear
    place(crease, thV, null, 0.06, 'C'); cm.opacity = 0.72 * clamp01(wNow * 1.3);
    // ghosts (motion blur) when the head is fast
    const dt = 1 / 60, rate = Math.abs(psiAt(t + dt) - psiAt(t - dt)) / (2 * dt);   // double folds per second
    const blur = clamp01((rate - 1.6) / 4.5);
    for (let k = 0; k < NG; k++) { const gh = ghosts[k]; const tg = t - (k + 1) * (0.06 / NG); const o = blur * (lite ? 0.24 : 0.18) * (1 - k / (NG + 1));
      gh.me.visible = o > 0.01; gh.m.opacity = o; if (gh.me.visible) place(gh.G, thetaAt(tg), crumpleR, 0, 'R'); }
    // tester parts follow the head
    bendAt(HALF + 0.25, thV, B4); const ex = B4[0], ez = B4[1];
    jaw.position.set(ex, YT + 1.0, ez); jaw.rotation.y = -thV;
    const al = Math.hypot(ex, ez); arm.scale.x = al; arm.position.set(ex / 2, YT + 0.5, ez / 2); arm.rotation.y = -Math.atan2(ez, ex);
    turret.rotation.y = -thV; wheel.rotation.z = -2 * Math.PI * psiAt(t);
    // lint puffs
    let li = 0;
    for (let j = 0; j < peaks.length; j++) { const pk = peaks[j], age = t - pk.t; const wk = wearOf(to * (j + 1) / peaks.length);
      for (let s = 0; s < PER; s++, li++) { const a = hash3(j, s, 3), b = hash3(j, s, 4), c = hash3(j, s, 5); const life = 0.55 + 0.35 * c;
        const on = age > 0 && age < life && (s + 1) / PER <= 0.25 + wk * 1.1 && t < C1 + 0.4;
        if (!on) { M4.makeScale(0, 0, 0); lint.setMatrixAt(li, M4); continue; }
        const vx = (a - 0.5) * 7, vy = 2 + 5 * b, vz = -pk.dir * (3 + 6 * c);
        P3.set(vx * age, YT + 1 + 2 + 16 * a + vy * age - 9 * age * age, 0.4 * -pk.dir + vz * age);
        const sc = (1 - age / life) * (0.6 + 0.8 * b); E.set(age * 9 * a, age * 7 * b, 0); Q.setFromEuler(E); S3.set(sc, sc, sc); M4.compose(P3, Q, S3); lint.setMatrixAt(li, M4); } }
    lint.instanceMatrix.needsUpdate = true;
    // gold glint runs down the crease on the guess + sparkle
    const gk = landed ? seg(ts, 0, 0.45) : 0;
    glint.position.set(0, YT + 1 + BH * (1 - gk), 0.8); glint.material.opacity = landed && to > 0 ? 0.9 * Math.sin(Math.PI * gk) : 0;
    for (let k = 0; k < NSK; k++) { const a = hash3(k, 1, 6), b = hash3(k, 2, 6), c = hash3(k, 3, 6); const st = ts - 0.45 * a; const life = st / (0.5 + 0.3 * c);
      if (!landed || to === 0 || st < 0 || life > 1) { skP.setXYZ(k, 0, -999, 0); continue; }
      const ang = b * Math.PI * 2, r = (2 + 5 * c) * Math.sqrt(life); skP.setXYZ(k, Math.cos(ang) * r, YT + 1 + BH * (1 - a) + Math.sin(ang) * r * 0.7 + 2 * life, 1.5); }
    skP.needsUpdate = true;
    // camera: a slow push in on the crease while it folds, then eases back on the guess; drifts left -> right
    const pk = to > 0 ? smooth(seg(t, 0.1, C1)) : smooth(seg(t, 0, 2));
    const pb = landed ? smooth(seg(ts, 0.02, 0.6)) : 0;
    const zoom = lerp(0.98, 1.06, pk) - 0.08 * pb;
    R.look(lerp(0, 3, smooth(seg(t, 0, D))), 8 + 1.0 * pb, 0, zoom, camDir);
    return { count, settle: landed ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
export default createScene;
