// Nov 26 (Kytheros Day 17) Q1 answer animation: "Hold the balloon" (NYC grounds Macy's parade balloons above what sustained wind?).
// Side view down a Manhattan parade route (brownstones, a water-tower prewar, the Macy's storefront with its red star) as a giant
// Tom Turkey balloon in a pilgrim hat floats left to right on ropes held by handlers in matching jumpsuits. The count is the wind
// speed: as it climbs the gusts build (flags stream out, leaves and confetti rip past, clouds race), the balloon is shoved back and
// down, the ropes slant and the handlers dig in; when the count lands on the guess a last gust dips the balloon and a cap flies off.
// Wind strength is relative to the player's guess (full strain at the guess), so nothing hints at the real limit. Count UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';
import { person, cloud } from './models.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'MPH';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.32 };
const MAXN = 500, VW = 88, P = 96;

// ---------------- models ----------------
const FONT = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], '*': ['00100', '01110', '11111', '01110', '01010', '00000', '00000'] };
function text(v, s, x0, y0, z, col) { let x = x0; for (const ch of s) { const g = FONT[ch]; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '1') v.set(x + c, y0 + 6 - r, z, col); x += ch === '*' ? 6 : 6; } }
function star(v, cx, cy, z, R, col) { const pts = []; for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.45 : R; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const inside = (x, y) => { let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (inside(x, y)) v.set(cx + x, cy + y, z, col); }
function windows(v, x0, x1, y0, y1, z, dx, dy, wall, glass, frame, seed) {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const ix = (x - x0) % dx, iy = (y - y0) % dy;
    if (ix < dx - 1 && iy < dy - 1 && ix > 0 && iy > 0) v.set(x, y, z, hash3(x >> 2, y >> 2, seed) > 0.82 ? '#ffe6a6' : glass); else if (iy === 0 && ix > 0 && ix < dx - 1) v.set(x, y, z + 1, frame); } }
function cityVox() {          // one period of the parade route's far side: facades at z = 0 (front), 5 deep
  const v = new Vox(); const fill = (x0, x1, h, col, j = 0.1, seed = 1) => { for (let x = x0; x <= x1; x++) for (let y = 0; y < h; y++) for (let z = -1; z <= 0; z++) { const c = new THREE.Color(col).multiplyScalar(1 - j / 2 + j * hash3(x, y, seed)); v.set(x, y, z, '#' + c.getHexString()); } };
  // 1. brownstone row
  fill(0, 17, 33, '#7b4a38', 0.14, 2); windows(v, 1, 16, 7, 30, 0, 4, 6, '#7b4a38', '#2e3b55', '#d9c6a2', 2);
  for (let x = 0; x <= 17; x++) { v.set(x, 33, 1, '#5a3426'); v.set(x, 32, 1, '#d9c6a2'); }
  for (let k = 0; k < 5; k++) v.box(6 + k, 0, 1 + 4 - k, 11, k, 1 + 4 - k, '#8a5a44'); v.box(8, 5, 0, 10, 8, 0, '#3a2418');
  // 2. cream prewar apartment with a rooftop water tower
  fill(18, 39, 51, '#e3d4b4', 0.1, 3); windows(v, 19, 38, 4, 47, 0, 3, 5, '#e3d4b4', '#34466a', '#bfae8a', 3);
  for (let x = 17; x <= 40; x++) { v.set(x, 51, 1, '#cbb98f'); v.set(x, 52, 1, '#cbb98f'); v.set(x, 1, 1, '#a89a7c'); }
  for (const [lx, lz] of [[27, -3], [32, -3], [27, -1], [32, -1]]) v.box(lx, 51, lz, lx, 55, lz, '#3a2e26');
  for (let y = 56; y <= 63; y++) for (let x = 25; x <= 34; x++) for (let z = -6; z <= 2; z++) { const r = Math.hypot(x - 29.5, z + 2); if (r <= 4.6 && r > 3.4) v.set(x, y, z, (y % 3 === 0) ? '#4a3626' : (hash3(x, y, 5) > 0.5 ? '#8a6040' : '#7a5236')); }
  for (let k = 0; k <= 4; k++) for (let x = 25; x <= 34; x++) for (let z = -6; z <= 2; z++) if (Math.hypot(x - 29.5, z + 2) <= 4.8 - k * 1.1) v.set(x, 64 + k, z, '#5a3a26');
  // 3. Macy's Herald Square: tan stone, red awnings, white sign band with MACY*S (the star as the apostrophe)
  fill(40, 77, 41, '#c9a27a', 0.1, 4); windows(v, 41, 76, 14, 38, 0, 4, 6, '#c9a27a', '#3a3f5c', '#e8d2ae', 4);
  v.box(41, 19, 1, 76, 29, 1, '#fbf6ee'); for (let x = 41; x <= 76; x++) { v.set(x, 18, 1, '#c8102e'); v.set(x, 30, 1, '#c8102e'); }
  text(v, 'MACY', 43, 21, 2, '#e01a2f'); star(v, 67, 26, 2, 2, '#e01a2f'); text(v, 'S', 70, 21, 2, '#e01a2f');
  for (let x = 41; x <= 76; x++) { v.set(x, 10, 2, (x >> 1) % 2 ? '#c8102e' : '#e8344c'); v.set(x, 9, 3, (x >> 1) % 2 ? '#a00d24' : '#c8102e'); }
  for (let x = 42; x <= 75; x++) for (let y = 1; y <= 8; y++) if ((x - 42) % 7 !== 0) v.set(x, y, 0, (y > 6) ? '#ffe9b0' : '#ffd77a', true);
  star(v, 58, 35, 1, 3, '#e01a2f');
  for (let x = 40; x <= 77; x++) v.set(x, 41, 1, '#a8825e');
  // 4. glassy tower
  fill(78, 95, 68, '#8ea4bc', 0.08, 5); for (let x = 79; x <= 94; x++) for (let y = 3; y < 67; y++) if (x % 3 && y % 4) v.set(x, y, 0, hash3(x, y, 9) > 0.9 ? '#cfe3f5' : (y + x) % 7 === 0 ? '#6f86a3' : '#7d95b2');
  for (let x = 78; x <= 95; x++) v.set(x, 0, 1, '#59667a');
  return v;
}
function turkeyVox() {       // giant parade balloon, faces +x, centered near (0,0,0)
  const v = new Vox(); const B = '#8b5a33', BL = '#a8723f', BD = '#6e4424', SEAM = '#5e3a1f';
  for (let x = -12; x <= 12; x++) for (let y = -11; y <= 11; y++) for (let z = -9; z <= 9; z++) { const e = (x / 12.2) ** 2 + (y / 10.6) ** 2 + (z / 8.8) ** 2; if (e > 1) continue;
    let c = (x > 2 && y < -1) ? BL : B; if (Math.abs(Math.atan2(y, x) * 4 % 1) < 0.08 && e > 0.75) c = SEAM; if (y > 6 && hash3(x, y, z) > 0.7) c = BD; v.set(x, y, z, c); }
  for (let x = 4; x <= 18; x++) for (let y = 3; y <= 17; y++) for (let z = -6; z <= 6; z++) if (((x - 11) / 6.2) ** 2 + ((y - 10) / 6.2) ** 2 + (z / 5.6) ** 2 <= 1) v.set(x, y, z, BL);
  for (let x = 16; x <= 21; x++) { const r = (21 - x) * 0.45; for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (Math.hypot(y, z) <= r + 0.6) v.set(x, 9 + y * 0.8, z, x > 19 ? '#e68a10' : '#ffb21f'); }
  for (let y = 2; y <= 7; y++) for (let z = -1; z <= 1; z++) v.set(16 + (y < 4 ? 1 : 0), y, z, y < 4 ? '#c8102e' : '#e8344c'); v.set(17, 1, 0, '#a00d24');
  for (const s of [1, -1]) { v.box(13, 11, s * 5, 15, 14, s * 5, '#ffffff'); v.box(14, 11, s * 6, 15, 13, s * 6, '#141018'); v.set(15, 13, s * 6, '#ffffff'); v.box(12, 15, s * 5, 15, 15, s * 5, BD); }
  for (let y = 16; y <= 22; y++) for (let x = 5; x <= 17; x++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x - 11, z); if (y === 16 ? r <= 7.2 : r <= 4.3) v.set(x, y, z, y === 17 ? '#3a2a1a' : '#1d1a22'); }
  v.box(9, 17, 4, 13, 18, 5, '#ffc21a'); v.box(10, 17, 5, 12, 18, 5, '#1d1a22');
  // tail fan: bands of feathers behind the body
  const BANDS = ['#7a4a26', '#c8102e', '#ff7a1a', '#ffc21a'];
  for (let x = -26; x <= 8; x++) for (let y = -4; y <= 26; y++) { const dx = x + 6, dy = y - 1; const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r < 8 || r > 21 || a < 0.25 || a > 2.95) continue;
    const sec = Math.floor(a / 0.29); if (r > 19.5 && Math.abs((a / 0.29) % 1 - 0.5) > 0.36) continue; const band = Math.min(3, Math.floor((r - 8) / 3.3));
    const c = BANDS[band]; const cc = new THREE.Color(c).multiplyScalar(sec % 2 ? 0.86 : 1.05); for (const z of [-9, -8]) v.set(x, y, z, '#' + cc.getHexString()); if (r > 19.5) v.set(x, y, -7, '#' + cc.getHexString()); }
  for (const s of [1, -1]) for (let x = -7; x <= 5; x++) for (let y = -6; y <= 3; y++) if (((x + 1) / 6.5) ** 2 + ((y + 1) / 4.8) ** 2 <= 1) { v.set(x, y, s * 9, (y + x) % 4 === 0 ? BD : '#7a4a26'); v.set(x, y, s * 10, BD); }
  for (const dz of [-3, 3]) { v.box(1 + (dz > 0 ? 1 : 0), -13, dz, 2 + (dz > 0 ? 1 : 0), -11, dz, '#e68a10'); v.box(1, -13, dz - 1, 4, -13, dz + 1, '#ffb21f'); }
  return v;
}
function handlerVox(cap = true) {
  const v = person({ shirt: '#e66a1f', pants: '#2b2f45', hat: cap ? 'cap' : null });
  v.box(3, 3, 0, 3, 4, 1, null); v.box(3, 5, 0, 3, 7, 0, '#e66a1f'); v.set(3, 8, 0, '#f0b98a');      // raised rope arm
  v.box(-1, 3, 0, -1, 4, 1, null); v.box(-1, 5, 1, -1, 6, 1, '#e66a1f'); v.set(-1, 7, 1, '#f0b98a');
  v.set(1, 3, 2, '#ffd23f'); v.set(1, 4, 2, '#ffd23f');
  return v;
}
function capVox() { const v = new Vox(); v.box(0, 0, 0, 2, 0, 1, '#d8322c'); v.set(1, 1, 0, '#d8322c'); v.box(0, 0, 2, 2, 0, 2, '#a01e1a'); return v; }
function barricadeVox() { const v = new Vox(); for (let x = 0; x < 14; x++) { v.set(x, 4, 0, x % 4 < 2 ? '#2a5cc8' : '#f4f4f0'); v.set(x, 3, 0, '#1f4aa8'); }
  for (const x of [1, 12]) { v.box(x, 0, -1, x, 4, -1, '#1f3f8a'); v.box(x, 0, 1, x, 2, 1, '#1f3f8a'); } return v; }
function flagVox() { const v = new Vox(); for (let x = 0; x < 13; x++) for (let y = 0; y < 7; y++) { let c = y % 2 ? '#f6f6f2' : '#c8102e'; if (x < 6 && y >= 3) c = (x + y) % 2 ? '#f6f6f2' : '#22346e'; v.set(-x, -y, 0, c); } return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 30, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const windAt = (t) => to <= 0 ? 0.08 : 0.08 + 0.92 * smooth(seg(t, c0, c1) ** 0.8);   // relative to the guess

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(solidMat);
  const balloonMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02 }); disposables.push(balloonMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const cbox = (w, h, d, col) => { const g = new THREE.BoxGeometry(w, h, d); const c = new THREE.Color(col); const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); disposables.push(g); return g; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  // ---------- sky + clouds ----------
  const hh = VW / aspect / 2; const STREET = -31;
  const bgTex = gradTex([[0, '#5d9bd6'], [0.45, '#8dbbe6'], [0.8, '#cfe0ef'], [1, '#e8eef2']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(420, 340), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bg.position.set(0, 30, -160); scene.add(bg); disposables.push(bg.geometry, bg.material);
  const clouds = []; for (let i = 0; i < 4; i++) { const c = objOf(geoOf(cloud(11 + i, 7 + i % 2 * 2), { jitter: 0.03 }), solidMat, false); c.position.set(-60 + i * 40, 36 + (i % 2) * 9, -110); c.scale.setScalar(1.3); scene.add(c); clouds.push(c); }

  // ---------- city (two wrapping tiles) + street ----------
  const cityG = geoOf(cityVox(), { jitter: 0.04 }); const city = []; for (let k = 0; k < 2; k++) { const c = objOf(cityG, solidMat, false); c.position.set(0, STREET + 1, -34); scene.add(c); city.push(c); }
  const st = new Vox(); const PH = P / 2;     // street at 2-unit voxels (half the triangles)
  for (let x = 0; x < PH; x++) for (let z = -16; z <= 15; z++) { let c;
    if (z < -13) c = (x % 3 === 0 || z === -14) ? '#b9b4aa' : '#cfcac0'; else if (z > 8) c = (x % 3 === 0 || z === 9) ? '#b9b4aa' : '#d3cec4';
    else c = (z === -1 && x % 4 < 2) ? '#f2c230' : hash3(x, z, 3) > 0.9 ? '#55596a' : '#4a4e5e'; st.set(x, z < -13 || z > 8 ? 0.5 : 0, z, c); }
  const stG = geoOf(st, { jitter: 0.03, scale: 2 }); const street = []; for (let k = 0; k < 2; k++) { const s = objOf(stG, solidMat, false); s.position.set(0, STREET - 2, 0); scene.add(s); street.push(s); }
  // crowd + police barricades on the near sidewalk (one tile, wrapping)
  const cr = new Vox(); const SH = ['#3b82f6', '#e8403a', '#3fbf4a', '#9b6cf0', '#ffd23f', '#f4ecd6', '#5fd4f4', '#ff8a1f', '#c48a58', '#2a2f44'];
  for (let i = 0; i < 26; i++) { const x = Math.floor(i * (P / 26) + hash3(i, 1, 4) * 2); const z = -32 + Math.floor(hash3(i, 2, 4) * 4); const pv = person({ shirt: SH[i % SH.length], pants: hash3(i, 3, 4) > 0.5 ? '#2a3550' : '#4a3a2a', hat: hash3(i, 4, 4) > 0.75 ? 'cap' : null, dress: hash3(i, 5, 4) > 0.8 });
    cr.add(pv, x, 2, z); if (hash3(i, 6, 4) > 0.7) { cr.box(x + 3, 6, z + 1, x + 3, 9, z + 1, '#f6f6f2'); cr.box(x + 3, 9, z + 1, x + 6, 11, z + 1, i % 2 ? '#c8102e' : '#22346e'); } }
  for (let x = 2; x < P; x += 16) cr.add(barricadeVox(), x, 2, -26);
  for (let x = 9; x < P; x += 24) cr.add(barricadeVox(), x, 2, 26);
  const crG = geoOf(cr, { jitter: 0.05 }); const crowd = []; for (let k = 0; k < 2; k++) { const c = objOf(crG, solidMat, true); c.position.set(0, STREET - 1, 0); scene.add(c); crowd.push(c); }

  // ---------- flags on poles (wrap with the world) ----------
  const fG = geoOf(flagVox(), { jitter: 0.03 }); const fBase = Float32Array.from(fG.solid.attributes.position.array);
  const flags = []; for (let i = 0; i < 2; i++) { const pole = new THREE.Mesh(cbox(0.8, 30, 0.8, '#3a3e4a'), solidMat);
    const fl = new THREE.Mesh(fG.solid, solidMat); fl.castShadow = true; const fg = new THREE.Group(); fg.add(fl); pole.castShadow = true; scene.add(pole, fg); flags.push({ pole, fg, x0: i * P * 0.5 + 30 }); }
  const fPos = fG.solid.attributes.position;

  // ---------- the balloon, its handlers and ropes ----------
  const tG = geoOf(turkeyVox(), { jitter: 0.04 }); const balloon = objOf(tG, balloonMat, true); balloon.children[0].frustumCulled = false; scene.add(balloon);
  const BS = 1.12; balloon.scale.setScalar(BS);
  const hG = geoOf(handlerVox(true), { jitter: 0.04 }), hG2 = geoOf(handlerVox(false), { jitter: 0.04 });
  const HAND = [[-13, 8], [-6, 13], [1, 9], [8, 14], [-17, 15], [13, 9]];
  const handlers = HAND.map(([x, z], i) => { const g = objOf(i === 2 ? hG2 : hG); g.rotation.y = Math.PI / 2; g.scale.setScalar(1.15); scene.add(g); return { g, x, z, ph: hash3(i, 1, 5) * 6.28 }; });
  const cap = objOf(geoOf(capVox()), solidMat, true); cap.scale.setScalar(0.95); scene.add(cap);
  const ANCH = [[-8, -9, 4], [-3, -10, -4], [2, -10, 4], [6, -9, -3], [-10, -7, -4], [9, -8, 3]];
  const ropeMat = solidMat; const ropeGeo = cbox(0.32, 1, 0.32, '#f2ead8'); ropeGeo.translate(0, 0.5, 0);
  const ropes = HAND.map(() => { const m = new THREE.Mesh(ropeGeo, ropeMat); m.castShadow = true; scene.add(m); return m; });

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#cfe6ff', '#6a5a4a', 1.05));
  const key = new THREE.DirectionalLight('#fff2dc', 2.6); key.position.set(40, 110, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 360 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, -10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9cc4ff', 0.7); rim.position.set(-60, 30, -40); scene.add(rim);

  // ---------- overlay fx: wind streaks + flying leaves / confetti ----------
  const streakMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false });
  const NS = lite ? 9 : 14; const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), streakMat, NS); streaks.frustumCulled = false; ov.add(streaks); disposables.push(streaks.geometry, streakMat);
  const ND = lite ? 36 : 60;
  const DC = ['#d8822a', '#c8502a', '#e8b23a', '#a85a22', '#ffffff', '#e8344c', '#ffd23f', '#3b82f6', '#3fbf4a'];
  const debs = DC.map((c) => { const m = new THREE.InstancedMesh(cbox(1, 1, 0.3, c), solidMat, Math.ceil(ND / DC.length)); m.frustumCulled = false; m.castShadow = false; scene.add(m); return m; });
  const dD = Array.from({ length: ND }, (_, i) => ({ x: hash3(i, 1, 2) * 140, y: -28 + hash3(i, 2, 2) * 66, z: -20 + hash3(i, 3, 2) * 40, sp: 0.6 + hash3(i, 4, 2) * 0.7, ph: hash3(i, 5, 2) * 6.28, s: 0.6 + hash3(i, 6, 2) * 0.7 }));
  const sD = Array.from({ length: NS }, (_, i) => ({ x: hash3(i, 1, 8) * 140, y: -20 + hash3(i, 2, 8) * 62, l: 8 + hash3(i, 3, 8) * 12, sp: 0.8 + hash3(i, 4, 8) * 0.5 }));
  const O = new THREE.Object3D();

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.44, 1).normalize(); const target = new THREE.Vector3();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.5, -1.5 - 1.2 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.13 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.5; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const scrollAt = (t) => 7 * t;          // the parade marches right; the world drifts left
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function update(t) {
    place(t);
    const cf = cntAt(t), cnt = Math.round(cf), w = windAt(t), sc = scrollAt(t);
    const gust = seg(t, c1 - 0.05, c1 + 0.25) * (1 - seg(t, c1 + 0.45, c1 + 1.1));
    const wrap = (arr, speed, ph = 0) => { const sh = -((((sc * speed - ph) % P) + P) % P) - P * 0.5; arr.forEach((m, k) => m.position.x = sh + k * P); };
    wrap(city, 0.7, 30); wrap(street, 1); wrap(crowd, 1, 10);
    clouds.forEach((c, i) => { c.position.x = ((((-60 + i * 40) - t * (3 + 30 * w) - sc * 0.2) % 180) + 270) % 180 - 90; });
    // flags: droop -> stream out to the left, flapping harder with the wind
    flags.forEach((f, i) => { const x = ((((f.x0 - sc) % P) + P * 1.5) % P) - P * 0.5; f.pole.position.set(x, STREET + 15, -25); f.fg.position.set(x - 0.4, STREET + 29.5, -25); f.fg.rotation.z = (1 - w) * 1.25 - 0.04 + 0.05 * Math.sin(t * 9 + i); });
    { const arr = fPos.array; for (let i = 0; i < arr.length; i += 3) { const x = fBase[i]; const k = clamp01(-x / 13); arr[i + 2] = fBase[i + 2] + Math.sin(t * (7 + 12 * w) + x * 0.7) * k * (0.4 + 2.2 * w); arr[i + 1] = fBase[i + 1] + Math.sin(t * (6 + 10 * w) + x * 0.5) * k * 0.5 * w; } fPos.needsUpdate = true; }
    // balloon: shoved back and down by the wind, wobbling and denting
    const wob = (0.015 + 0.07 * w) * Math.sin(t * (2.2 + 6 * w)) + 0.03 * w * Math.sin(t * 13.1 + 1);
    const bx = 2 - 7 * w - 3 * gust, by = 14 - 8 * w - 5 * gust + Math.sin(t * 1.8) * 1.2 * (1 - w * 0.5);
    balloon.position.set(bx, by, -2); balloon.rotation.set(0.06 * w * Math.sin(t * 5), 0, 0.05 + 0.22 * w + 0.12 * gust + wob);
    balloon.scale.set(BS * (1 + 0.05 * w + 0.03 * gust), BS * (1 - 0.06 * w - 0.05 * gust + 0.02 * Math.sin(t * 9)), BS);
    balloon.updateMatrixWorld(true);
    // handlers dig in and lean into the wind; ropes follow
    handlers.forEach((h, i) => { const lean = -(0.04 + 0.24 * w + 0.08 * gust); const step = Math.abs(Math.sin(t * 7 + h.ph)) * (1 - 0.6 * w);
      h.g.position.set(h.x + 1.4 * w * Math.sin(h.ph), STREET + 0.5 + step * 0.7, h.z); h.g.rotation.set(0, Math.PI / 2, 0); h.g.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), lean); h.g.updateMatrixWorld(true);
      a.set(...ANCH[i]); balloon.localToWorld(a); b.set(i === 2 ? -1 : 3, 8.4, 0.5); h.g.localToWorld(b);
      const r = ropes[i]; r.position.copy(b); const d = a.clone().sub(b); r.scale.set(1, d.length(), 1); r.quaternion.setFromUnitVectors(up, d.normalize()); });
    // the cap on handler 2 flies off in the final gust
    { const h = handlers[2].g; const k = seg(t, c1 + 0.05, c1 + 1.0); a.set(0.5, 8.6, 0.5); h.localToWorld(a);
      if (k <= 0 || to <= 0) { cap.position.copy(a); cap.rotation.set(0, Math.PI / 2, h.rotation.z); }
      else { cap.position.set(a.x - 34 * k, a.y + 22 * Math.sin(k * 2.4) * (1 - k * 0.3), a.z + 4 * k); cap.rotation.set(k * 9, Math.PI / 2 + k * 4, k * 7); } }
    // debris + streaks race right -> left with the wind
    const nd = Math.round(ND * (0.15 + 0.85 * w));
    for (let i = 0; i < ND; i++) { const d = dD[i]; if (i >= nd) { O.scale.setScalar(0); O.updateMatrix(); debs[i % DC.length].setMatrixAt(Math.floor(i / DC.length), O.matrix); continue; }
      const x = ((((d.x - t * (14 + 70 * w + 30 * gust) * d.sp) % 140) + 210) % 140) - 70; O.position.set(x, d.y + Math.sin(t * 3 + d.ph + x * 0.1) * (2 + 4 * w), d.z); O.rotation.set(t * 6 * d.sp + d.ph, t * 4 + d.ph, t * 5 * d.sp); O.scale.setScalar(d.s); O.updateMatrix(); debs[i % DC.length].setMatrixAt(Math.floor(i / DC.length), O.matrix); }
    debs.forEach((m) => m.instanceMatrix.needsUpdate = true);
    for (let i = 0; i < NS; i++) { const s = sD[i]; const x = ((((s.x - t * (40 + 110 * w) * s.sp) % 140) + 210) % 140) - 70; O.position.set(x, s.y, 30); O.rotation.set(0, 0, 0); O.scale.set(s.l * (0.5 + w), 0.35, 0.35); O.updateMatrix(); streaks.setMatrixAt(i, O.matrix); }
    streaks.instanceMatrix.needsUpdate = true; streakMat.opacity = 0.42 * smooth(w) * (1 - seg(t, 3.1, 3.5));
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
