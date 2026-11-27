// Nov 27 (Kytheros Day 18) answer animation: "Justices on the Steps" (How many justices sit on the US Supreme Court?).
// Night at the Supreme Court: the white-marble temple front (eight columns, frieze "EQUAL JUSTICE UNDER LAW", pediment with golden scales) rises
// behind marble steps. Every tick of the count a black-robed voxel justice (jabot collar, all kinds of hair) drops onto the steps and lands with
// a squash; they fill the tiers front to back, centre outward. The crowd layout is derived from the guess alone (more justices = more, smaller
// figures; past 150 each figure stands for several), so nothing in the picture hints at the real answer. On landing: a hop wave and a golden gleam.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, toObject, hash3 } from './voxel.js';

export const UNIT = 'JUSTICES';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, outStart: 3.32 };

const C = {
  mar: '#ece6d6', marD: '#d3ccb8', marL: '#f7f2e4', marS: '#b9b29c', ink: '#7b7460', gold: '#ffc83a', goldD: '#d99a1e',
  robe: '#23233a', robeL: '#36364f', robeD: '#16162a', jabot: '#f7f7fb', jabotD: '#cfd2e6', eye: '#14141c', mouth: '#8c3a36',
  slate: '#2b3263', slateD: '#222850', slateL: '#3a4380', door: '#7a4e24', doorD: '#5a3818', wall: '#c2bba6', wallD: '#a8a18c',
};
const SKINS = ['#f0b68e', '#d89a72', '#a86a46', '#7a4a30'];

// ------------------------------------------------------------------ justice (1 voxel = 1 unit; feet y=0, facing +z)
function justiceVox(skin, hairStyle, hairCol, glasses) {
  const v = new Vox(); const skinD = new (class { })(); void skinD;
  // robe: a gently flared black column with lighter fold lines and dark sleeves hanging at the sides
  for (let y = 0; y <= 9; y++) { const hw = y <= 2 ? 4 : y <= 6 ? 3.6 : 3; const hd = y <= 2 ? 2.6 : 2.3;
    for (let x = -4; x <= 3; x++) for (let z = -3; z <= 2; z++) {
      const cx = x + 0.5; if (Math.abs(cx) > hw || Math.abs(z - -0.5) > hd + 0.01) continue;
      const fold = (x + 8) % 3 === 0 && z >= 1; v.set(x, y, z, fold ? C.robeL : (hash3(x, y, z) > 0.86 ? C.robeL : (y <= 1 ? C.robeD : C.robe))); } }
  for (let y = 4; y <= 8; y++) { v.set(-4, y, 0, C.robe); v.set(3, y, 0, C.robe); v.set(-4, y, 1, C.robe); v.set(3, y, 1, C.robe); }   // sleeves
  v.set(-4, 3, 1, skin); v.set(3, 3, 1, skin);                                                                                  // hands
  // white jabot collar at the neck
  v.box(-1, 8, 2, 0, 9, 2, C.jabot); v.set(-1, 7, 2, C.jabotD); v.set(0, 7, 2, C.jabotD); v.box(-2, 9, 1, 1, 9, 2, C.jabot);
  // head (6x6x6) on the shoulders
  for (let x = -3; x <= 2; x++) for (let y = 10; y <= 15; y++) for (let z = -3; z <= 2; z++) {
    if ((x === -3 || x === 2) && (z === -3 || z === 2) ) continue; if (y === 10 && (x === -3 || x === 2)) continue;
    v.set(x, y, z, skin); }
  // face on +z: eyes, mouth (and optional glasses)
  v.set(-2, 13, 2, C.eye); v.set(1, 13, 2, C.eye); v.box(-1, 11, 2, 0, 11, 2, C.mouth);
  if (glasses) { v.box(-3, 14, 2, 2, 14, 2, C.eye); v.box(-3, 13, 2, -1, 13, 2, C.eye); v.box(0, 13, 2, 2, 13, 2, C.eye); v.set(-2, 13, 2, '#e8f0ff'); v.set(1, 13, 2, '#e8f0ff'); v.set(-3, 13, 1, C.eye); v.set(2, 13, 1, C.eye); }
  // hair
  const hc = hairCol, hd = new (class { })(); void hd;
  if (hairStyle === 'bald') { v.box(-2, 16, -2, 1, 16, 1, skin); }
  else if (hairStyle === 'short') { v.box(-3, 15, -3, 2, 16, 2, hc); v.box(-3, 14, -3, 2, 14, -2, hc); v.box(-3, 13, -3, -3, 14, -1, hc); v.box(2, 13, -3, 2, 14, -1, hc); v.box(-3, 15, 2, 2, 15, 2, skin); v.box(-2, 15, 2, 1, 15, 2, hc); }
  else if (hairStyle === 'swept') { v.box(-3, 15, -3, 2, 17, 2, hc); v.box(-3, 12, -3, 2, 14, -2, hc); v.box(-3, 13, -3, -3, 14, 0, hc); v.box(2, 13, -3, 2, 14, 0, hc); v.box(-3, 14, 2, 2, 14, 2, hc); v.box(-3, 15, 2, -2, 15, 2, hc); }
  else { // bob: longer hair framing the face down to the collar
    v.box(-3, 15, -3, 2, 16, 2, hc); v.box(-3, 10, -3, 2, 14, -2, hc); v.box(-4, 10, -3, -4, 15, 1, hc); v.box(3, 10, -3, 3, 15, 1, hc); v.box(-3, 10, -1, -3, 14, 1, hc); v.box(2, 10, -1, 2, 14, 1, hc); v.box(-3, 14, 2, 2, 14, 2, hc); v.box(-3, 15, 2, 2, 15, 2, hc); }
  return v;
}
const VARIANTS = [ // [skin, hair style, hair colour, glasses]
  [0, 'short', '#d8dae6', false], [1, 'bald', '#000', false], [0, 'bob', '#c9c9d6', true], [2, 'short', '#1a1a22', false],
  [3, 'swept', '#e8e8f2', true], [0, 'swept', '#3a2a22', false], [1, 'bob', '#2a1e1a', false], [2, 'short', '#bcbccc', true],
  [0, 'bald', '#000', true], [3, 'bob', '#16161c', false],
].map(([s, h, c, g]) => ({ s: SKINS[s], h, c, g }));

// ------------------------------------------------------------------ the temple front (local origin: centre, plinth top y=1)
const GLYPH = { E: '111100110100111', Q: '111101101111001', U: '101101101101111', A: '010101111101101', L: '100100100100111', J: '001001001101111', S: '111100111001111',
  T: '111010010010010', I: '111010010010111', C: '111100100100111', N: '101111111101101', D: '110101101101110', R: '110101110101101', W: '101101101111101' };
function textVox(v, str, cx, y0, z, col) {
  const w = [...str].reduce((a, ch) => a + (ch === ' ' ? 3 : 4), -1); let x = Math.round(cx - w / 2);
  for (const ch of str) { if (ch === ' ') { x += 3; continue; } const g = GLYPH[ch]; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') v.set(x + c, y0 + 4 - r, z, col); x += 4; }
}
const marble = (x, y, z) => { const h = hash3(x, y, z); return h > 0.9 ? C.marL : h < 0.16 ? C.marD : C.mar; };
function templeVox() {
  const v = new Vox(); const XS = [-32.5, -23.25, -13.95, -4.65, 4.65, 13.95, 23.25, 32.5].map(Math.round);
  v.box(-42, -3, -7, 42, 1, 8, marble); v.box(-42, 1, 8, 42, 1, 8, C.marD);                                   // plinth
  // recessed wall with a glowing bronze door and tall windows
  v.box(-36, 2, -6, 36, 36, -5, (x, y, z) => (hash3(x, y, z) > 0.88 ? C.wallD : C.wall));
  v.box(-5, 2, -5, 5, 24, -5, C.door); v.box(-4, 2, -4, -1, 22, -4, C.doorD, false); v.box(1, 2, -4, 4, 22, -4, C.doorD); v.box(-5, 25, -5, 5, 26, -5, C.marD);
  for (const wx of [-26, -17, 17, 26]) { v.box(wx - 2, 8, -4, wx + 2, 25, -4, '#ffd27a', true); v.box(wx - 2, 16, -4, wx + 2, 16, -4, C.wallD); v.box(wx, 8, -4, wx, 25, -4, C.wallD); }
  for (const cx of XS) {                                                                                       // fluted Corinthian-ish columns
    for (let y = 2; y <= 33; y++) { const r2 = y <= 3 ? 12 : y >= 31 ? 13 : 6.6;
      for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = x * x + z * z; if (d > r2) continue; const ang = Math.atan2(z, x); const flute = Math.floor((ang + Math.PI) / (Math.PI / 4.5)) % 2 === 0 && y > 4 && y < 30;
        v.set(cx + x, y, z, flute ? C.marD : marble(cx + x, y, z)); } }
    v.box(cx - 4, 34, -4, cx + 4, 35, 4, C.marL); }
  // entablature (architrave + frieze with engraved text) and cornice
  v.box(-41, 36, -5, 41, 51, 6, marble); v.box(-41, 36, 6, 41, 37, 6, C.marL); v.box(-42, 52, -5, 42, 53, 8, C.marL); v.box(-42, 52, 8, 42, 52, 8, C.marD);
  v.box(-41, 49, 6, 41, 50, 6, C.marD);
  textVox(v, 'EQUAL JUSTICE', 0, 44, 7, C.ink); textVox(v, 'UNDER LAW', 0, 38, 7, C.ink);
  v.box(-41, 36, 7, 41, 51, 7, (x, y, z) => v.get(x, y, z)?.hex || marble(x, y, z)); // (front face already carries the text voxels)
  // pediment: tympanum + raking cornice, and a golden scales-of-justice emblem
  const PY = 54, PH = 12;
  for (let y = PY; y < PY + PH; y++) { const w = Math.round(40 * (1 - (y - PY) / PH)); v.box(-w, y, -5, w, y, 4, (x, yy, z) => (z === 4 ? C.marD : marble(x, yy, z)));
    for (const s of [-1, 1]) v.box(s * w, y, 5, s * Math.max(0, w - 3), y, 7, C.marL); }
  v.box(-41, PY, 5, 41, PY, 7, C.marL);
  const G = C.gold, G2 = C.goldD; const ex = 0, ey = PY + 2;
  v.box(ex, ey, 5, ex, ey + 7, 5, G); v.box(ex - 1, ey, 5, ex + 1, ey, 5, G2); v.box(ex - 6, ey + 7, 5, ex + 6, ey + 7, 5, G); v.set(ex, ey + 8, 5, G);
  for (const s of [-1, 1]) { const px = ex + s * 6; v.line([px, ey + 6, 5], [px - 2, ey + 3, 5], G2); v.line([px, ey + 6, 5], [px + 2, ey + 3, 5], G2); v.box(px - 2, ey + 2, 5, px + 2, ey + 2, 5, G); }
  return v;
}
function lampVox() { const v = new Vox(); v.box(0, 0, 0, 0, 22, 0, '#2a2f4a'); v.box(-1, 0, -1, 1, 1, 1, '#2a2f4a'); v.box(-1, 23, -1, 1, 25, 1, '#ffe7a0', true); v.box(-2, 26, -2, 2, 26, 2, '#2a2f4a'); return v; }

const glowTex = () => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.0; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * 255); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; };

/** Crowd layout from the guess alone: columns C, rows R, spacing sx, figure scale, rowd/riser (integers), shown figures. */
function layout(N) {
  const shown = Math.min(N, 150); const sxMax = shown <= 2 ? 22 : shown <= 6 ? 18 : shown <= 14 ? 15 : 14; let best = null;
  for (let c = 1; c <= 26; c++) { const sx = Math.min(sxMax, 84 / c); const rowd = Math.max(3, Math.round(sx * 0.72)); const R = Math.ceil(shown / c);
    if (R * rowd <= 30 || c === 26) { best = { c, sx, rowd, R }; break; } }
  const { c, sx, rowd, R } = best; return { shown, c, R, sx, rowd, riser: Math.max(1, Math.round(rowd * 0.38)), sc: Math.min(1.9, sx / 11.5) };
}

export function createScene({ canvas, W, H, from = 0, to = 9, lite = false }) {
  to = Math.round(to); from = Math.min(Math.round(from), to);
  const N = Math.max(1, to); const span = Math.max(1, to - from);
  const L = layout(N);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const gTex = glowTex(); disposables.push(gTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const obj = (vox, opts = {}) => toObject(vox, { jitter: 0.045, ...opts }, { solid: solidMat, glow: glowMat });

  // ---------- sky (screen-aligned) with stars and a moon ----------
  const VW = 78; const VH = VW / aspect;
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#070a2a'], [0.45, '#10186a'], [0.7, '#2a2a96'], [0.88, '#5a3a9a'], [1, '#a04a7a']];
    for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
      const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(620, 520), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyMesh.position.set(0, 40, -170); bg.add(skyMesh); disposables.push(skyMesh.geometry, skyMesh.material);
  { const sv = new Vox(); for (let i = 0; i < 90; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 230), y = Math.round(40 + hash3(i, 2, 2) * 100); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 7 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x - 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); sv.set(x, y - 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -150); so.scale.setScalar(0.8); bg.add(so); }

  // ---------- ground, steps, temple ----------
  const world = new THREE.Group(); scene.add(world);
  const { c: COLS, R: ROWS, sx: SX, rowd: ROWD, riser: RISER, sc: FSC, shown: SHOWN } = L;
  const ZF = 26;                                         // front edge of the lowest tier
  { const v = new Vox(); const X0 = -80, X1 = 80, Z0 = -60, Z1 = ZF + 60;
    for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const h = hash3(x, z, 9); const c = h > 0.88 ? C.slateL : h < 0.14 ? C.slateD : C.slate; v.set(x, -1, z, c); v.set(x, -2, z, C.slateD); }
    const g = obj(v, { jitter: 0.03, castShadow: false }); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); world.add(g); }
  { const v = new Vox();                                  // marble tiers: row r stands on tier r, each a step higher and a step further back
    for (let r = 0; r < ROWS; r++) { const z1 = ZF - r * ROWD, z0 = z1 - ROWD + 1; v.box(-46, -1, z0, 46, (r + 1) * RISER - 1, z1, marble);
      v.box(-46, (r + 1) * RISER - 1, z1, 46, (r + 1) * RISER - 1, z1, C.marL); }
    const g = obj(v, { jitter: 0.035 }); world.add(g); }
  const PTOP = ROWS * RISER;
  const temple = obj(templeVox(), { jitter: 0.03 }); temple.position.set(0, PTOP - 1, ZF - ROWS * ROWD - 7); world.add(temple);
  const TZ = ZF - ROWS * ROWD - 7;
  for (const sx of [-52, 52]) { const lp = obj(lampVox(), {}); lp.position.set(sx, 0, ZF - ROWS * ROWD * 0.5); world.add(lp);
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#ffd27a', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); hl.scale.set(30, 30, 1); hl.position.set(sx, 26, ZF - ROWS * ROWD * 0.5 + 2); disposables.push(hl.geometry, hl.material); world.add(hl); }
  const mkGlow = (col, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); return m; };
  const gleam = mkGlow('#ffd04a', 0); gleam.scale.set(34, 34, 1); gleam.position.set(0, PTOP + 62, TZ + 8); world.add(gleam);
  const doorGlow = mkGlow('#ffb04a', 0.35); doorGlow.scale.set(40, 50, 1); doorGlow.position.set(0, PTOP + 14, TZ - 2); world.add(doorGlow);

  // ---------- the justices: one InstancedMesh per look ----------
  const dummy = new THREE.Object3D(); const groups = VARIANTS.map((vr) => {
    const g = mesh(justiceVox(vr.s, vr.h, vr.c, vr.g), { jitter: 0.05 }); return { geo: g.solid, items: [] }; });
  const slots = []; // final positions
  for (let k = 0; k < SHOWN; k++) { const r = Math.floor(k / COLS), idx = k % COLS; const cnt = Math.min(COLS, SHOWN - r * COLS);
    slots.push({ k, r, idx, cnt }); }
  // centre-out order inside each row decides the drop order
  const order = []; for (let r = 0; r < ROWS; r++) { const row = slots.filter((s) => s.r === r); const cnt = row.length;
    row.forEach((s) => { s.key = Math.abs(s.idx - (cnt - 1) / 2); }); row.sort((a, b) => a.key - b.key || a.idx - b.idx); row.forEach((s) => order.push(s)); }
  order.forEach((s, rank) => { s.rank = rank; const cnt = s.cnt; s.x = (s.idx - (cnt - 1) / 2) * SX + (hash3(s.k, 1, 1) - 0.5) * SX * 0.12; s.z = ZF - s.r * ROWD - (ROWD - 1) / 2; s.y = (s.r + 1) * RISER - 1 + 0.5 + 0.5;
    s.v = Math.floor(hash3(s.k, 5, 5) * VARIANTS.length); s.ph = hash3(s.k, 6, 6) * 6.28; s.face = (hash3(s.k, 7, 7) - 0.5) * 0.22;
    // the count at which this figure appears (each figure stands for ceil(N/shown) justices past 150)
    s.thr = Math.max(1, Math.ceil((rank + 1) * N / SHOWN)); groups[s.v].items.push(s); });
  const figs = groups.map((g) => { const m = new THREE.InstancedMesh(g.geo, solidMat, Math.max(1, g.items.length)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; world.add(m); return m; });
  disposables.push(...groups.map((g) => g.geo));

  // landing dust puffs (small crowds only) and a golden sparkle burst from the scales when the count lands
  const cube = new THREE.BoxGeometry(1, 1, 1); disposables.push(cube);
  const NPUFF = SHOWN <= 60 ? SHOWN * 4 : 0; const puffMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(puffMat);
  const puffs = new THREE.InstancedMesh(cube, puffMat, Math.max(1, NPUFF)); puffs.frustumCulled = false; puffs.setColorAt(0, new THREE.Color('#fff')); world.add(puffs);
  const NSP = lite ? 14 : 24; const spMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(spMat);
  const sparks = new THREE.InstancedMesh(cube, spMat, NSP); sparks.frustumCulled = false; sparks.setColorAt(0, new THREE.Color('#fff')); world.add(sparks);
  const pcol = new THREE.Color('#e4e8ff'), gcol = new THREE.Color();

  // pacing: linear for small counts (so each justice gets its own beat), ease-out for big ones
  const cDur = Math.min(2.55, 0.5 + 0.34 * N); const c1 = TL.c0 + cDur; const lin = clamp01(1 - N / 24);
  const prog = (t) => { const x = seg(t, TL.c0, c1); return lin * x + (1 - lin) * easeOutCubic(x); };
  const tAt = (n) => { // time at which count reaches n: smallest t with ceil(span*prog) >= n  (bisection on a monotone fn)
    if (n <= from) return 0; let a = TL.c0, b = c1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (Math.ceil(span * prog(m) - 1e-9) + from >= n) b = m; else a = m; } return b; };
  slots.forEach((s) => { s.t = tAt(s.thr); });

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#8a9cff', '#2a2a4a', 0.8));
  const key = new THREE.DirectionalLight('#ffe0b0', 1.7); key.position.set(-40, 100, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 80, bottom: -40, near: 1, far: 420 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.06; key.shadow.radius = 3; scene.add(key); key.target.position.set(0, 10, 0); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#7f93ff', 0.7); rim.position.set(60, 40, 50); scene.add(rim);
  const gl = new THREE.PointLight('#ffc84a', 0, 90, 1.4); gl.position.set(0, PTOP + 62, TZ + 14); scene.add(gl);

  // ---------- camera: frame the temple + the crowd, leave the top fifth for the count ----------
  const need = PTOP + 70; const zoom = Math.min(VW / 92, (VH * 0.78) / need * 1.0); const cy = (need * 1.0) / 2 - 7 + 0.0;
  const hh = VH / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1600);
  const dir = new THREE.Vector3(0.05, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 0, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.4 * k, cy + 4 + 1.5 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = zoom * (1 + 0.025 * k); cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- per-frame ----------
  const FALL = 0.2;
  function update(t) {
    place(t);
    const done = t >= c1;
    const count = done ? to : t < TL.c0 ? from : Math.min(to, from + Math.max(0, Math.ceil(span * prog(t) - 1e-9)));   // never overshoots; lands exactly on the guess
    const ts = t - c1; const flare = ts > 0 ? Math.exp(-ts * 3.2) : 0;
    const counts = groups.map(() => 0);
    for (const s of slots) {
      const g = groups[s.v]; const i = counts[s.v]++; const a = t - s.t;
      if (a < 0) { dummy.scale.setScalar(0); dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); figs[s.v].setMatrixAt(i, dummy.matrix); continue; }
      const fk = clamp01(a / FALL); const drop = (1 - fk) ** 2 * 26;                      // gravity fall
      const sq = a < FALL ? 1 : 1 - 0.3 * Math.exp(-(a - FALL) * 11) * Math.cos((a - FALL) * 20);   // landing squash and spring
      const stretch = a < FALL ? 1 + 0.18 * (1 - fk) : sq;
      const sway = 0.035 * Math.sin(t * 3 + s.ph) * (a > FALL ? 1 : 0);
      // after the count lands: a hop wave sweeping left to right
      const wk = ts - (s.x + 50) / 100 * 0.5; const hop = wk > 0 && wk < 0.34 ? Math.sin(wk / 0.34 * Math.PI) * 3.4 : 0;
      dummy.position.set(s.x, s.y + drop * FSC + hop, s.z);
      dummy.rotation.set(0, s.face * (1 + 0.5 * Math.sin(t * 2 + s.ph)) * 0.8, sway);
      dummy.scale.set(FSC * (2 - stretch) ** 0.5, FSC * stretch, FSC * (2 - stretch) ** 0.5); dummy.updateMatrix(); figs[s.v].setMatrixAt(i, dummy.matrix);
    }
    figs.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    if (NPUFF) { for (const s of slots) for (let j = 0; j < 4; j++) { const pi = s.k * 4 + j; const pa = (t - s.t - FALL) / 0.38;
      if (pa <= 0 || pa >= 1) { dummy.scale.setScalar(0); } else { const dx = (j < 2 ? -1 : 1) * (2.5 + 4 * pa) * FSC * (j % 2 ? 1 : 0.7), dz = (j % 2 ? 1 : -0.6) * 2.5 * FSC * pa;
        dummy.position.set(s.x + dx, s.y + 0.4 + 2.6 * pa * (1 - pa) * 2 * FSC, s.z + 1 + dz); dummy.scale.setScalar((1 - pa) * 1.7 * FSC + 0.05); }
      dummy.rotation.set(0, 0.7 * j, 0); dummy.updateMatrix(); puffs.setMatrixAt(pi, dummy.matrix); puffs.setColorAt(pi, pcol); }
      puffs.instanceMatrix.needsUpdate = true; if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true; }
    for (let i = 0; i < NSP; i++) { const a = (ts - 0.02) / 0.9; if (ts < 0 || a >= 1) { dummy.scale.setScalar(0); } else { const ang = (i / NSP) * 6.283 + hash3(i, 3, 3), sp = 14 + 22 * hash3(i, 4, 4);
        dummy.position.set(Math.cos(ang) * sp * a, PTOP + 62 + Math.sin(ang) * sp * a * 0.8 - 14 * a * a, TZ + 8); dummy.scale.setScalar((1 - a) * (1 + hash3(i, 5, 5) * 1.3) + 0.05); }
      dummy.rotation.set(0, 0, a * 4); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix); sparks.setColorAt(i, gcol.set(i % 3 ? '#ffd23a' : '#fff1a8')); }
    sparks.instanceMatrix.needsUpdate = true; sparks.instanceColor.needsUpdate = true;
    gleam.material.opacity = 0.0 + 0.85 * flare + 0.12 * clamp01(count / N); gl.intensity = 40 * flare; doorGlow.material.opacity = 0.3 + 0.12 * Math.sin(t * 3) * 0.5 + 0.2 * flare;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((x) => x.dispose?.()); figs.forEach((m) => m.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
