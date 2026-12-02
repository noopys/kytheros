// Dec 3 (Kytheros Day 24) Q3 answer animation: "Rocky steps" (How many stone steps climb to the entrance of the Philadelphia Museum of Art, made famous by Rocky?).
// Dawn over Philadelphia: Rocky Balboa (grey hooded sweats, black knit cap, red gloves) sprints up the museum's stone stairs with two kids
// chasing him, the sun low behind the skyline throwing long shadows. The count is steps climbed; when it lands on the guess he tops out in
// front of the columned museum and throws both gloves in the air. The staircase is a fixed 12-tread flight (the top is always the guess),
// so nothing hints at the real number. Count UP from 0; plays for any guess.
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
export const UNIT = 'STEPS';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.22 };
const MAXN = 1e15, VW = 88;
const N = 12, RISE = 3, RUN = 4, TOP = N * RISE, XT = N * RUN;   // fixed 12-tread flight, top plane y = 36, terrace from x = 48
const X_START = -17, X_END = 53;
const surf = (k) => Math.min(TOP, Math.max(0, RISE * (k + 1)));
// foot height along the flight: stay on the tread, leap the last 55% of each tread up to the next one
const footY = (x) => { if (x >= XT) return TOP; const s = x / RUN, k = Math.floor(s), f = s - k; return surf(k) + (surf(k + 1) - surf(k)) * smooth(clamp01((f - 0.45) / 0.55)); };

// ---------------- models ----------------
const DEEP = new THREE.Color('#1c2150'); const deepen = (hex, y) => { if (y > -2) return hex; const k = Math.min(0.88, (-2 - y) / 30); return '#' + new THREE.Color(hex).lerp(DEEP, k).getHexString(); };
const STONE = ['#efe5cc', '#e6dbbf', '#dccfb0'], RISER = '#c4b793', SIDE = '#d3c6a4';
function stairsVox() {
  const v = new Vox();
  for (let i = 0; i < N; i++) { const top = (i + 1) * RISE - 1;
    for (let x = i * RUN; x < (i + 1) * RUN; x++) for (let z = -16; z <= 16; z++) for (let y = Math.max(-4, top - 3); y <= top; y++) {
      const tread = y === top, riser = x === i * RUN && y >= top - 2;
      v.set(x, y, z, tread ? STONE[hash3(x >> 1, z >> 1, 1) > 0.7 ? 1 : 0] : riser ? RISER : '#bdb08c'); }
    for (let x = i * RUN; x < (i + 1) * RUN; x++) for (let z of [-18, -17, 17, 18]) for (let y = -48; y <= top + 2; y++) v.set(x, y, z, y >= top + 1 ? '#f0e7cf' : deepen(y % 8 === 0 ? '#c0b392' : SIDE, y)); }   // cheek walls
  for (let x = 0; x < XT; x++) for (let z of [-18, -17, 17, 18]) for (let y = -48; y <= 0; y++) v.set(x, y, z, deepen(y % 8 === 0 ? '#c0b392' : SIDE, y));
  return v;
}
function terraceVox() {   // wide plaza in front of the museum + the museum itself; local origin (0,0,0) at the top of the stairs
  const v = new Vox(); const X0 = XT;
  for (let x = X0; x < X0 + 96; x++) for (let z = -46; z <= 46; z++) for (let y = TOP - 3; y <= TOP - 1; y++) v.set(x, y, z, (x + z) % 9 === 0 && y === TOP - 1 ? '#dfd3b4' : hash3(x >> 2, z >> 2, 5) > 0.6 ? '#e8ddc2' : '#efe5cc');
  for (let x = X0; x <= X0 + 1; x++) for (let z = -46; z <= 46; z++) for (let y = -48; y < TOP - 3; y++) if (Math.abs(z) > 16) v.set(x, y, z, deepen(y % 8 === 0 ? '#b8ab88' : '#cfc2a0', y));
  for (let x = X0; x < X0 + 96; x++) for (const z of [-46, -45, 45, 46]) for (let y = -48; y < TOP - 3; y++) v.set(x, y, z, deepen(y % 8 === 0 ? '#b8ab88' : '#cfc2a0', y));
  const B = TOP, HC = 30, HW = HC + 4, PH = 12;   // museum base plane
  const wall = (x, y, z) => hash3(x >> 1, y >> 1, z >> 1) > 0.8 ? '#dccb9e' : '#e4d3a7';
  // central block with the pediment, behind the columns
  for (let x = X0 + 24; x < X0 + 66; x++) for (let z = -23; z <= 23; z++) for (let y = B; y < B + HW; y++) { if (x <= X0 + 25 || z >= 22 || z <= -22) v.set(x, y, z, x <= X0 + 25 && Math.abs(z) < 22 ? (x === X0 + 25 ? '#8f7e66' : '#a08f74') : wall(x, y, z)); }
  for (let x = X0 + 16; x < X0 + 66; x++) for (let z = -24; z <= 24; z++) { const ph = Math.round(PH * (1 - Math.abs(z) / 24)); for (let y = B + HW; y <= B + HW + ph; y++) if (x >= X0 + 16 && (y === B + HW + ph || x > X0 + 26)) v.set(x, y, z, y === B + HW + ph ? '#a99877' : '#8c8266'); }
  // front pediment (tympanum) facing the stairs
  for (let z = -24; z <= 24; z++) { const ph = Math.round(PH * (1 - Math.abs(z) / 24)); for (let y = B + HW; y <= B + HW + ph; y++) for (let x = X0 + 16; x <= X0 + 19; x++) {
    const edge = y >= B + HW + ph - 1 || Math.abs(z) >= 23 || y === B + HW; v.set(x, y, z, edge ? '#f3e8cc' : x <= X0 + 17 ? '#e8dcb9' : '#b9a680'); } }
  // entablature
  for (let x = X0 + 16; x <= X0 + 26; x++) for (let z = -24; z <= 24; z++) for (let y = B + HC; y < B + HW; y++) v.set(x, y, z, y === B + HW - 1 ? '#f4ead0' : y === B + HC ? '#bfae88' : '#e6d9b8');
  // eight columns
  for (let i = 0; i < 8; i++) { const cz = -17.5 + i * 5 | 0; const zc = Math.round(-17.5 + i * 5);
    for (let x = X0 + 17; x <= X0 + 19; x++) for (let z = zc - 1; z <= zc + 1; z++) for (let y = B; y < B + HC; y++) {
      const flute = (x === X0 + 17 && z === zc) || (z === zc - 1 && x === X0 + 19); v.set(x, y, z, y < B + 2 ? '#d6c8a3' : flute ? '#e9dfc4' : x === X0 + 17 ? '#f6eed6' : '#e8dcbc'); }
    for (let x = X0 + 16; x <= X0 + 20; x++) for (let z = zc - 2; z <= zc + 2; z++) { v.set(x, B + HC - 1, z, '#f4ead0'); v.set(x, B + HC - 2, z, '#e4d6b3'); v.set(x, B, z, '#d6c8a3'); } void cz; }
  // doorway and lit tall windows on the wall behind the columns
  for (let z = -3; z <= 3; z++) for (let y = B; y < B + 18; y++) v.set(X0 + 25, y, z, y < B + 14 || Math.abs(z) < 3 ? '#3b2a2a' : '#4a3a38');
  for (const zc of [-16, -10, 10, 16]) for (let z = zc - 1; z <= zc + 1; z++) for (let y = B + 6; y < B + 25; y++) v.set(X0 + 25, y, z, '#ffd27a', true);
  // low wings on both sides (x faces toward the stairs) with a parapet and warm windows
  for (const sg of [1, -1]) for (let x = X0 + 16; x < X0 + 66; x++) for (let zz = 25; zz <= 46; zz++) { const z = sg * zz; for (let y = B; y < B + 22; y++) {
      if (x <= X0 + 17 || zz >= 45 || y >= B + 20) v.set(x, y, z, y >= B + 21 ? '#f1e6c7' : y === B + 20 ? '#cdbd95' : wall(x, y, z)); } }
  for (const sg of [1, -1]) for (let k = 0; k < 4; k++) { const zc = sg * (29 + k * 5); for (let z = zc - 1; z <= zc + 1; z++) for (let y = B + 5; y < B + 17; y++) v.set(X0 + 17, y, z, (k + (sg > 0 ? 0 : 1)) % 2 ? '#ffd27a' : '#2e3a66', (k + (sg > 0 ? 0 : 1)) % 2 === 1); }
  for (let k = 0; k < 6; k++) { const xc = X0 + 22 + k * 7; for (let x = xc; x <= xc + 2; x++) for (let y = B + 5; y < B + 17; y++) v.set(x, y, 45, k % 2 ? '#ffd27a' : '#2e3a66', k % 2 === 1); }
  return v;
}
function groundVox() {
  const v = new Vox();
  for (let x = -90; x < 0; x++) for (let z = -44; z <= 44; z++) for (let y = -4; y <= -1; y++) v.set(x, y, z, y === -1 ? (((x >> 3) + (z >> 3)) & 1 ? '#8d93ad' : '#9aa0ba') : '#6f7592');
  for (let x = -90; x < 0; x++) for (const z of [-44, -43, 43, 44]) for (let y = -48; y <= -5; y++) v.set(x, y, z, deepen(hash3(x >> 2, y >> 2, 8) > 0.7 ? '#5d6382' : '#6a7090', y));
  for (let z = -44; z <= 44; z++) for (const x of [-90, -89]) for (let y = -48; y <= -5; y++) v.set(x, y, z, deepen('#5d6382', y));
  return v;
}
function lampVox() { const v = new Vox(); v.box(0, 0, 0, 0, 14, 0, '#2b3042'); v.box(-1, 0, -1, 1, 1, 1, '#2b3042'); v.box(-1, 15, -1, 1, 17, 1, '#ffd98a', true); v.box(-2, 18, -2, 2, 18, 2, '#2b3042'); return v; }
function treeVox(seed) { const v = new Vox(); v.box(-1, 0, -1, 1, 9, 1, '#5a3d2a');
  for (let x = -7; x <= 7; x++) for (let y = 6; y <= 20; y++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, (y - 13) * 1.1, z); if (d < 7.2 && hash3(x, y, z + seed) > 0.12) v.set(x, y, z, ['#e0902a', '#d4741f', '#f0b13a', '#c8571c'][Math.floor(hash3(x >> 1, y >> 1, z + seed) * 4)]); }
  return v; }
function skylineVox() {
  const v = new Vox(); let x = -160;
  while (x < 190) { const w = 6 + Math.floor(hash3(x, 1, 7) * 10), h = 18 + Math.floor(hash3(x, 2, 7) * 40) + (Math.abs(x - 30) < 40 ? 14 : 0);
    for (let xx = x; xx < x + w; xx++) for (let y = 0; y < h; y++) { const win = xx > x && xx < x + w - 1 && y % 4 === 2 && y > 3 && y < h - 2 && hash3(xx, y, 3) > 0.72; v.set(xx, y, 0, win ? '#ffe29a' : hash3(x, 3, 4) > 0.5 ? '#2b3578' : '#323d86', win); }
    if (hash3(x, 5, 7) > 0.8) v.box(x + (w >> 1), h, 0, x + (w >> 1), h + 6, 0, '#2b3578');
    x += w + Math.floor(hash3(x, 4, 7) * 3); }
  return v; }
// A runner faces +x with feet at y = 0 (origin). Parts hang from pivots (hip, knee, shoulder, elbow) so a real run cycle is possible.
function runnerParts({ top, topShade, pants, skin, hat, glove, hair, cap }) {
  const body = new Vox(); const fur = topShade; const jaw = cap ? '#8a5a44' : '#b98a6c';
  body.box(-2, 11, -3, 2, 19, 3, top); body.box(-2, 11, -3, 2, 12, 3, topShade); body.box(-1, 13, -3, 2, 14, 3, top); body.box(2, 11, -2, 2, 14, 2, topShade);   // hoodie, hem + pouch
  body.box(-3, 17, -2, -3, 20, 2, fur); body.box(-2, 18, -3, 1, 20, 3, fur); if (cap) { body.box(-3, 16, -3, -3, 17, 3, fur); body.box(2, 18, -2, 2, 18, 2, '#d8dce4'); }   // hood bunched at the neck, drawstrings
  body.box(-2, 20, -2, 3, 25, 2, skin);   // head
  body.set(4, 21, 0, skin); body.set(4, 22, 0, skin); body.set(4, 21, 1, '#c98c68'); body.box(3, 19, -2, 3, 20, 2, jaw); body.box(3, 20, -1, 3, 20, 1, '#7a3a30');   // broken nose, stubbled jaw, wide mouth
  body.set(3, 22, -1, '#18181c'); body.set(3, 22, 1, '#18181c'); body.set(3, 22, -2, '#f6efe0'); body.set(3, 22, 2, '#f6efe0'); body.box(3, 24, -2, 3, 24, -1, '#2a1c16'); body.box(3, 24, 1, 3, 24, 2, '#2a1c16');   // eyes + heavy brows
  body.set(-2, 22, -3, skin); body.set(-2, 22, 3, skin);
  if (cap) { body.box(-3, 25, -3, 3, 27, 3, hat); body.box(-3, 25, -3, 3, 25, 3, '#2e3038'); body.box(-2, 28, -2, 2, 28, 2, hat); body.set(0, 29, 0, '#c9ccd4'); }   // black knit cap w/ cuff + bobble
  else { body.box(-3, 25, -3, 3, 26, 3, hair); body.box(-3, 22, -3, -3, 24, 3, hair); body.box(3, 25, -3, 3, 25, 3, hair); }
  const thigh = new Vox(); thigh.box(-1, -5, -1, 1, 0, 1, pants);
  const shin = new Vox(); shin.box(-1, -3, -1, 1, 0, 1, pants); shin.box(-1, -4, -1, 3, -5, 1, '#2a2a30'); shin.box(-1, -5, -1, 3, -5, 1, '#ece8dc');   // sweatpants + sneaker
  const upper = new Vox(); upper.box(-1, -5, -1, 1, 0, 1, top); upper.box(-1, -5, -1, 1, -5, 1, topShade);
  const fore = new Vox(); fore.box(-1, -3, -1, 1, 0, 1, top); fore.box(-2, -8, -2, 2, -3, 2, glove); if (cap) fore.box(-2, -3, -2, 2, -3, 2, '#f4f1e6');   // sleeve + red glove w/ white cuff
  return { body, thigh, shin, upper, fore };
}
const ROCKY = { top: '#5c6372', topShade: '#474e5c', pants: '#515866', skin: '#e0a67a', hat: '#1f2024', glove: '#d8322c', cap: true };
const KID1 = { top: '#2f7de0', topShade: '#2461b8', pants: '#394468', skin: '#d99a72', glove: '#d99a72', hair: '#3a2417', cap: false };
const KID2 = { top: '#f2b630', topShade: '#cf9622', pants: '#33406a', skin: '#b9825c', glove: '#b9825c', hair: '#1b1410', cap: false };

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const progAt = (t) => 1 - (1 - smooth(seg(t, c0 - 0.2, c1))) ** 1.6;      // sprint that eases off as he tops out
  const xAt = (t) => X_START + (X_END - X_START) * progAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, VW / aspect / 2, -VW / aspect / 2, 1, 1600); scene.add(cam);
  const hh = VW / aspect / 2;
  // ---------- dawn sky ----------
  const bgTex = gradTex([[0, '#070d2c'], [0.4, '#1a2466'], [0.66, '#5b3a8a'], [0.82, '#c4566e'], [0.93, '#ff9a5a'], [1, '#ffc67a']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(560, 460), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); cam.add(bg); disposables.push(bg.geometry, bg.material);
  const glowTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(glowTex);
  const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff9c58', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); cam.add(sunHalo); disposables.push(sunHalo.geometry, sunHalo.material);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(15, 24), new THREE.MeshBasicMaterial({ color: '#fff1b8', toneMapped: false, depthWrite: false })); cam.add(sun); disposables.push(sun.geometry, sun.material);
  const skyline = objOf(geoOf(skylineVox(), { jitter: 0 }), solidMat, false); cam.add(skyline);
  const skylineFar = objOf(geoOf(skylineVox(), { jitter: 0 }), glowMat, false); skylineFar.scale.set(0.8, 0.7, 1); skyline.scale.set(0.6, 0.55, 1); cam.add(skylineFar);
  // ---------- stage ----------
  const ground = objOf(geoOf(groundVox(), { jitter: 0.02 })); scene.add(ground);
  const stairs = objOf(geoOf(stairsVox(), { jitter: 0.03 })); scene.add(stairs);
  const museum = objOf(geoOf(terraceVox(), { jitter: 0.03 })); scene.add(museum);
  const lamps = [[-36, -26], [-62, -24], [-14, -34]].map(([x, z]) => { const l = objOf(geoOf(lampVox(), { jitter: 0.02 })); l.position.set(x, 0, z); scene.add(l); return l; });
  const trees = [[-22, -36, 1], [-50, -34, 2], [-76, -30, 3]].map(([x, z, s]) => { const tr = objOf(geoOf(treeVox(s * 17), { jitter: 0.05 })); tr.position.set(x, 0, z); tr.scale.setScalar(1.15); scene.add(tr); return tr; });
  // ---------- runners ----------
  const mkRunner = (cfg, sc) => { const p = runnerParts(cfg); const body = objOf(geoOf(p.body)); const lean = new THREE.Group(); lean.add(body);
    const mkLimb = (up, lo, len) => { const U = objOf(geoOf(up)); const Lw = objOf(geoOf(lo)); const piv = new THREE.Group(); piv.add(U); const k = new THREE.Group(); k.position.set(0, -len, 0); k.add(Lw); piv.add(k); return { piv, k }; };
    const L = [mkLimb(p.thigh, p.shin, 5), mkLimb(p.thigh, p.shin, 5)]; const A = [mkLimb(p.upper, p.fore, 5), mkLimb(p.upper, p.fore, 5)];
    L[0].piv.position.set(0, 10.6, 1.7); L[1].piv.position.set(0, 10.6, -1.7); A[0].piv.position.set(0, 18, 4.4); A[1].piv.position.set(0, 18, -4.4); lean.add(L[0].piv, L[1].piv, A[0].piv, A[1].piv);
    const g = new THREE.Group(); g.add(lean); g.scale.setScalar(sc); scene.add(g); return { g, lean, L, A, sc }; };
  const rocky = mkRunner(ROCKY, 0.86);
  const kids = [[KID1, 0.52, 9.5, 6.5, 0.0], [KID2, 0.48, 16, -5.5, 1.3]].map(([cfg, sc, gap, z, ph]) => ({ ...mkRunner(cfg, sc), gap, z, ph }));
  // ---------- light: low warm sun from the left, cool sky fill ----------
  scene.add(new THREE.HemisphereLight('#a8b8ff', '#5a4a6a', 1.15));
  const key = new THREE.DirectionalLight('#ffc98f', 3.4); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 62, bottom: -62, near: 1, far: 420 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.07; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7f9bff', 0.8); rim.position.set(60, 50, -40); scene.add(rim);

  // ---------- points: stars, lamp halos, victory sparkles ----------
  const pxPerUnit = CH / (VW / aspect);
  const mkPoints = (n, size, color, opacity, target = scene) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: glowTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NST = lite ? 30 : 60; const stars = mkPoints(NST, 0.9, '#ffffff', 0.85, cam); const stD = Array.from({ length: NST }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 220, y: 16 + hash3(i, 2, 9) * 70, ph: hash3(i, 3, 9) * 6.28 }));
  const lampHalo = mkPoints(3, 8, '#ffd98a', 0.5);
  const NSP = lite ? 26 : 48; const sparks = mkPoints(NSP, 2.0, '#ffe27a', 0.0, scene); const spD = Array.from({ length: NSP }, (_, i) => ({ a: hash3(i, 1, 5) * 6.283, s: 14 + hash3(i, 2, 5) * 22, up: 0.4 + hash3(i, 3, 5) }));

  // ---------- camera: tracks the sprint, then pulls out to show the museum ----------
  const dir = new THREE.Vector3(-0.62, 0.2, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const pose = (r, x, z, t, ph, cheer, kid) => {   // r: runner, x: world x, cheer 0..1 (arms up, standing)
    const y = footY(x); const run = 1 - cheer; const phi = x / RUN * Math.PI + ph;
    const bob = run * Math.abs(Math.sin(phi)) * 0.9 * r.sc + (cheer > 0 ? Math.abs(Math.sin(Math.max(0, t - c1 - 0.15 * (kid ? 1 : 0)) * 9)) * Math.exp(-2.2 * Math.max(0, t - c1)) * 3.2 * cheer * r.sc : 0);
    r.g.position.set(x, y + bob, z); r.g.rotation.y = -cheer * (kid ? 1.1 : 1.45);
    r.lean.rotation.z = -0.13 * run;
    const s = Math.sin(phi), c = Math.cos(phi);
    [0, 1].forEach((i) => { const sg = i ? -1 : 1; const si = sg * s, ci = sg * c;
      r.L[i].piv.rotation.z = run * 0.85 * si + cheer * 0.0; r.L[i].k.rotation.z = -run * (0.15 + 1.0 * Math.max(0, ci)) - cheer * 0.05;
      const pump = Math.sin((t - c1) * 11) * 0.12 * (i ? -1 : 1);
      r.A[i].piv.rotation.z = run * (-0.85 * si + 0.25) + cheer * (2.85 + pump); r.A[i].k.rotation.z = run * 1.35 + cheer * 0.12;
      r.A[i].piv.rotation.x = (i ? -1 : 1) * cheer * 0.45; });
  };
  const tmp = new THREE.Vector3();
  function update(t) {
    const p = progAt(t), x = xAt(t); const cnt = Math.round(from + (to - from) * clamp01(x / X_END));
    const top = p >= 0.999; const cheer = to > 0 || true ? smooth(seg(t, c1 + 0.02, c1 + 0.3)) : 0;
    pose(rocky, x, 0, t, 0, cheer, false);
    kids.forEach((k) => { const kx = Math.min(x - k.gap, X_END - k.gap * 0.55); const mv = top ? 0 : 1; pose(k, kx + (top ? 0 : 0), k.z, t, k.ph, cheer * smooth(seg(t, c1 + 0.12, c1 + 0.4)) * 0 + (top ? smooth(seg(t, c1 + 0.12, c1 + 0.4)) : 0), true); void mv; });
    // camera
    const ry = footY(x); const open = smooth(seg(t, c1 - 0.7, c1 + 0.2));
    target.set(x + 15 + 12 * open, ry + 14 + 8 * open, 0); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = 1.3 - 0.2 * open + 0.04 * smooth(seg(t, c1, TL.D)); cam.updateProjectionMatrix();
    key.position.set(target.x - 120, target.y + 70, target.z + 90); key.target.position.copy(target);
    // distant layers parallax
    { const dz = 1250, dx = -x * 0.12; bg.position.set(0, 0, -dz); sun.position.set(-hh * 0.12 + dx * 0.4 - 4, -hh * 0.18, -dz + 2); sunHalo.position.set(sun.position.x, sun.position.y, -dz + 1);
      skyline.position.set(-60 + dx * 0.8, -hh * 0.62, -dz + 10); skylineFar.position.set(-45 + dx * 0.5, -hh * 0.7, -dz + 20); }
    { const a = stars.geometry.attributes.position; stD.forEach((s, i) => a.setXYZ(i, ((s.x * 0.5 - x * 0.04 + 200) % 100) - 50 || 0, hh * (0.2 + 0.75 * ((s.y - 16) / 70)), -1200 + 0.01 * Math.sin(t * 3 + s.ph))); a.needsUpdate = true; stars.material.opacity = 0.8; }
    { const a = lampHalo.geometry.attributes.position; lamps.forEach((l, i) => a.setXYZ(i, l.position.x, 16.5, l.position.z + 2)); a.needsUpdate = true; }
    // victory sparkles burst from Rocky's gloves
    { const a = sparks.geometry.attributes.position; const ts = Math.max(0, t - c1 - 0.12); spD.forEach((s, i) => { const d = s.s * (1 - Math.exp(-3.2 * ts)) / 3.2; a.setXYZ(i, x + 3 + Math.cos(s.a) * d, ry + 26 + Math.sin(s.a) * d * 0.9 + s.up * 4 - ts * ts * 6, 4 + Math.sin(s.a * 3) * 4); });
      a.needsUpdate = true; sparks.material.opacity = t > c1 + 0.12 ? 0.95 * Math.max(0, 1 - ts / 0.9) : 0; }
    tmp.set(0, 0, 0); void tmp;
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
