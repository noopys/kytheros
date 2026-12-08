// Dec 9 (Kytheros Day 30) answer animation: "Rockefeller Center tree lights" (To the nearest thousand, how many lights decorate the Rockefeller Center Christmas Tree?).
// Rockefeller Plaza at night: the art-deco limestone slab of 30 Rock with its setbacks rises behind the giant Norway spruce, the golden Prometheus
// (reclining figure inside his zodiac ring, on a dark granite fountain) watches over the sunken ice rink where tiny skaters glide, and the flag ring
// lines the plaza on both sides. As the count climbs the tree lights up in helical waves of multicolor LEDs spiralling up the boughs (bulbs flash white
// as they come on, then settle to red / amber / blue / cyan / pink / warm white). At the guess the star on top flares: halo, rotating glints, sparkle burst.
// The bulbs are a FIXED set (7 strands x 62) and the lit fraction follows count progress, so nothing hints at the real number; the counter runs to the guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'THOUSAND LIGHTS';
const US = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T']]; const rnd = (k) => (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10);
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  let i = n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0; if (rnd(n / US[i][0]) >= 1000 && i < 2) i++; return rnd(n / US[i][0]) + US[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- layout (1 voxel = 1 unit; cell (x,y,z) is centred on the integer) ----------------
const TZ = -12, TY0 = 4, TH = 52;            // tree centre z, foliage bottom, foliage height
const STAR_Y = 62;                            // star centre
const ICE_Y = -10;                            // sunken rink ice (top face at -9.5)

// ---------------- palette ----------------
const LIME = ['#b9b3a4', '#b1ab9c', '#c0baab'], LIME_D = '#8f8a7e', WIN = '#1c2240', WIN_L = '#ffd27a', SPAN = '#454a5e';
const GRAN = ['#4c4a55', '#46444f', '#53515c'], PAVE = ['#6a6672', '#625e6a', '#716d79'];
const NEEDLE = ['#2f7349', '#27613d', '#1e4f32', '#173f28', '#123220'];
const GOLD = '#e0ac2c', GOLD_D = '#a8781a', GOLD_L = '#ffd862';
const LED = ['#ff3346', '#ffb21f', '#2f6bff', '#2fe0ff', '#ff4fd2', '#fff1c4', '#59ff7a'];

// tree surface radius at height y (absolute) and azimuth a: 9 drooping tiers, slightly ragged bough tips
function treeR(y, a) {
  const h = clamp01((y - TY0) / TH); const k = Math.min(7, Math.floor(h * 8)); const f = h * 8 - k;
  const env = 1.0 + 16.5 * Math.pow(1 - k / 8, 1.1);
  return env * (1 - 0.42 * Math.pow(f, 0.8)) + 0.7 * Math.sin(a * 7 + k * 1.7) + 0.45 * Math.sin(a * 13 - k * 2.3);
}

// ---------------- models ----------------
function plazaVox() {
  const v = new Vox();
  // street-level plaza (behind + both sides of the sunken rink)
  for (let x = -50; x <= 50; x++) for (let z = -46; z <= 44; z++) {
    const inRink = Math.abs(x) <= 27 && z >= 7; if (inRink) continue;
    const c = ((x & 7) === 0 || (z & 7) === 0) ? '#57535f' : PAVE[hash3(x, z, 11) > 0.7 ? 2 : hash3(x, z, 12) > 0.5 ? 0 : 1];
    v.set(x, -1, z, c); v.set(x, -2, z, '#3a3842');
  }
  // rink walls (dark granite) + bronze-ish parapet on top
  for (let y = ICE_Y; y <= -1; y++) {
    for (let z = 7; z <= 46; z++) for (const x of [-28, 28]) v.set(x, y, z, GRAN[hash3(x, y, z) > 0.6 ? 2 : (y & 1)]);
    for (let x = -28; x <= 28; x++) v.set(x, y, 6, GRAN[hash3(x, y, 6) > 0.6 ? 2 : (y & 1)]);
  }
  for (let z = 6; z <= 46; z++) for (const x of [-28, 28]) { v.set(x, 0, z, '#2d2b33'); if ((z & 3) === 0) v.set(x, 1, z, '#2d2b33'); }
  // ice + white dasher boards
  for (let x = -27; x <= 27; x++) for (let z = 7; z <= 46; z++) {
    const sc = hash3(x, z, 21); const arc = Math.abs(Math.hypot((x) / 22, (z - 24) / 9) - 1) < 0.08;
    v.set(x, ICE_Y, z, arc || sc > 0.93 ? '#c6d8ec' : sc > 0.6 ? '#e3eefa' : '#dbe8f6');
    v.set(x, ICE_Y - 1, z, '#9fb2c8');
    if (Math.abs(x) === 27 || z === 7) v.set(x, ICE_Y + 1, z, (z + x) % 9 === 0 ? '#d23a3a' : '#f2f4f8');
  }
  // tree planter on the plaza
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z); if (d > 6.2) continue; for (let y = 0; y <= 1; y++) v.set(x, y, z + TZ, d > 5.2 ? '#2a2830' : '#3b2a1c'); }
  return v;
}
function towerVox() {   // 30 Rock: limestone piers + recessed window strips, two setback wings each side; fades to night with height
  const v = new Vox();
  const facade = (x0, x1, yTop, zf, side) => {
    for (let x = x0; x <= x1; x++) for (let y = 0; y <= yTop; y++) {
      const k = clamp01(y / 120); const pier = ((x - x0) % 3) === 0 || x === x1; const row = y % 3;
      let c, out = 0, glow = false;
      if (pier) { c = LIME[hash3(x, y, 1) > 0.7 ? 2 : hash3(x, y, 2) > 0.5 ? 0 : 1]; out = 1; }
      else if (row === 0) c = SPAN;
      else { const lit = hash3(x, Math.floor(y / 3), side) > 0.9; c = lit ? WIN_L : WIN; glow = lit; }
      if (y === yTop) { c = LIME_D; out = 1; glow = false; }
      // night fade: darken toward the top (baked)
      if (!glow) { const col = new THREE.Color(c); col.lerp(new THREE.Color('#252c50'), 0.32 + 0.5 * k); c = '#' + col.getHexString(); }
      v.set(x, y, zf - 1, '#22263c'); v.set(x, y, zf, c, glow); if (out) v.set(x, y, zf + 1, c);
    }
    for (let x = x0; x <= x1; x++) for (let z = zf - 6; z <= zf + 1; z++) v.set(x, yTop + 1, z, '#3c4260');
  };
  facade(-15, 15, 92, -48, 3);
  facade(-25, -16, 66, -52, 4); facade(16, 25, 66, -52, 5);
  facade(-35, -26, 40, -56, 6); facade(26, 35, 40, -56, 7);
  // low flanking buildings at the plaza edges
  facade(-52, -36, 26, -40, 8); facade(36, 52, 26, -40, 9);
  // gold "Wisdom" frieze strip above the 30 Rock entrance
  for (let x = -6; x <= 5; x++) { v.set(x, 10, -46, x % 3 === 0 ? GOLD_L : GOLD); v.set(x, 11, -46, GOLD_D); }
  return v;
}
function treeVox() {
  const v = new Vox();
  for (let y = 1; y < TY0 + 1; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.4) v.set(x, y, z, '#4a3020');
  for (let y = TY0; y <= TY0 + TH; y++) {
    const R = 22; for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z); const a = Math.atan2(z, x); const r = treeR(y, a); if (d > r) continue; if (d < r - 3 && y > TY0 + 1) continue;
      const h = (y - TY0) / TH, k = Math.min(7, Math.floor(h * 8)), f = h * 8 - k;
      const tip = d > r - 1.1; let ci = tip ? (f < 0.25 ? 0 : 1) : 2; if (f > 0.75 && !tip) ci = 3; if (d < r - 2) ci = 4;
      if (hash3(x, y, z) > 0.82) ci = Math.min(4, ci + 1); else if (hash3(x, y, z + 7) > 0.9) ci = Math.max(0, ci - 1);
      v.set(x, y, z, NEEDLE[ci]);
    }
  }
  return v;
}
function starVox() {    // crystal star: 5 long points + 5 short spikes, beveled (thick centre); local origin = star centre
  const v = new Vox(); const pts = [];
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 3.6 : 6.6; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const inside = (px, py) => { let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; };
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) {
    if (!inside(x, y)) continue; const r = Math.hypot(x, y); const th = r < 2 ? 2 : r < 4 ? 1 : 0;
    for (let z = -th; z <= th; z++) { const edge = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1); const facet = ((x + y + z) & 1) ? '#ffd65a' : '#ffe596';
      v.set(x, y, z, r < 1.5 ? '#fffbe8' : edge ? '#e7a52a' : (Math.abs(x) + Math.abs(y)) % 3 === 0 ? '#fff4c8' : facet); }
  }
  return v;
}
const PROM = [   // the figure, rows top (y 6) to bottom (y -4), x -8..7: '#' gold body, 'F' fire
  '......FF........',
  '......FF........',
  '.......#........',
  '....##.#........',
  '...####.#.......',
  '...####.#####.##',
  '....##########.#',
  '.....#######..#.',
  '......##...##...',
  '.....##.....##..',
  '....##.......#..'];
function prometheusVox() {   // gold Prometheus reclining in flight inside his bronze-gold zodiac ring, on a granite "mountain"; local origin = ring centre
  const v = new Vox(); const g = (x, y, z) => (hash3(x, y, z) > 0.55 ? GOLD_L : hash3(x, y, z + 3) > 0.4 ? '#ffc93a' : GOLD);
  // ring (zodiac band) in the xy plane, two voxels thick, darker bronze-gold, with lighter sign bosses
  for (let i = 0; i < 300; i++) { const a = i / 300 * Math.PI * 2; for (const rr of [8.0, 8.9]) { const x = Math.round(Math.cos(a) * rr), y = Math.round(Math.sin(a) * rr); v.set(x, y, -2, hash3(x, y, 1) > 0.5 ? '#b8841f' : '#a37218'); v.set(x, y, -3, '#7a5410'); } }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; v.set(Math.round(Math.cos(a) * 8.5), Math.round(Math.sin(a) * 8.5), -1, GOLD_L); }
  // granite mountain under him
  for (let x = -7; x <= 7; x++) for (let y = -9; y <= -5; y++) { const top = -5 - Math.abs(x) * 0.5 + Math.sin(x * 1.7) * 0.8; if (y > top) continue; for (let z = -3; z <= 2; z++) v.set(x, y, z, hash3(x, y, z) > 0.5 ? '#3d3b44' : '#4a4852'); }
  PROM.forEach((row, r) => { const y = 6 - r; for (let c = 0; c < row.length; c++) { const x = c - 8, ch = row[c]; if (ch === '.') continue;
    if (ch === 'F') { v.set(x, y, 1, y === 6 ? '#ffe27a' : '#ff8a1a', true); v.set(x, y, 0, '#ffb02a', true); continue; }
    const below = r + 1 < PROM.length && PROM[r + 1][c] === '#'; const thick = y >= -1 && y <= 1 && x > -6 && x < 6 ? 1 : 0;
    for (let z = -thick; z <= 1; z++) v.set(x, y, z, !below && z === 1 ? '#b5801c' : g(x, y, z)); } });
  return v;
}
function fountainVox() {   // granite fountain wall behind Prometheus + pale basin water
  const v = new Vox();
  for (let x = -13; x <= 13; x++) for (let y = ICE_Y; y <= 4; y++) for (let z = 4; z <= 5; z++) v.set(x, y, z, y === 4 || Math.abs(x) === 13 ? '#2c2a32' : hash3(x, y, 5) > 0.5 ? '#2f2d36' : '#36343d');
  for (let x = -11; x <= 11; x++) for (let z = 7; z <= 9; z++) { v.set(x, ICE_Y + 1, z, z === 9 || Math.abs(x) === 11 ? '#5a5864' : '#8fd3ff', !(z === 9 || Math.abs(x) === 11)); }
  for (const x of [-8, -4, 4, 8]) for (let y = ICE_Y + 2; y <= ICE_Y + 4 + (x & 1); y++) v.set(x, y, 8, '#d8f2ff', true);
  return v;
}
const FLAGS = [['#d8263a', '#f4f4f4', '#2a49b8'], ['#1f8a4c', '#f4f4f4', '#d8263a'], ['#f2c21f', '#2a49b8', '#d8263a'], ['#2a49b8', '#f4f4f4', '#2a49b8'], ['#111111', '#d8263a', '#f2c21f'], ['#d8263a', '#f4f4f4', '#d8263a'], ['#1f8a4c', '#f2c21f', '#d8263a'], ['#f4f4f4', '#2a49b8', '#d8263a']];
function flagVox(i) {   // 6x4 flag + pole, local origin = pole foot; flag flies toward +x
  const v = new Vox(); const [a, b, c] = FLAGS[i % FLAGS.length]; const vert = i % 3 === 1;
  for (let y = 0; y <= 18; y++) v.set(0, y, 0, '#c9ccd6'); v.set(0, 19, 0, GOLD_L);
  for (let x = 1; x <= 9; x++) for (let y = 12; y <= 17; y++) { const k = vert ? Math.min(2, Math.floor((x - 1) / 3)) : 2 - Math.min(2, Math.floor((y - 12) / 2)); v.set(x, y, Math.round(Math.sin(x * 0.9) * 0.7), [a, b, c][k]); }
  return v;
}
const COATS = ['#e03a3a', '#2f6bff', '#f2c21f', '#1f9a5a', '#d84ad0', '#ff8a1f'];
function skaterVox(i) {
  const v = new Vox(); const coat = COATS[i % COATS.length], hat = COATS[(i + 3) % COATS.length];
  v.box(-1, 0, 0, 0, 0, 1, '#20202a'); v.box(-1, 1, 0, 0, 2, 0, i & 1 ? '#2b2f4a' : '#3a2a22'); v.box(-1, 3, 0, 0, 4, 0, coat); v.set(-2, 4, 0, coat); v.set(1, 4, 0, coat);
  v.box(-1, 5, 0, 0, 5, 0, '#f0b48c'); v.box(-1, 6, 0, 0, 6, 0, hat); v.set(0, 4, 1, '#ffffff');
  return v;
}

const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };
const rayTex = (size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const dx = (x - size / 2 + 0.5) / (size / 2), dy = (y - size / 2 + 0.5) / (size / 2); const r = Math.hypot(dx, dy);
  const ray = (u, w) => Math.max(0, 1 - Math.abs(w) / (0.035 + 0.05 * (1 - Math.abs(u)))) * Math.max(0, 1 - Math.abs(u)) ** 1.5; const q = 0.7071;
  const a = Math.max(ray(dx, dy), ray(dy, dx), 0.55 * ray((dx + dy) * q, (dx - dy) * q), 0.55 * ray((dx - dy) * q, (dx + dy) * q)) + Math.max(0, 1 - r * 3.2) ** 2;
  const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a)); } const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

// fixed LED layout: 7 helical strands x 62 bulbs; key = when the bulb lights (0..1 of count progress) -> helical wave fronts
const NS_ = 7, NP = 62, NL = NS_ * NP;
const LIGHTS = (() => { const out = []; for (let s = 0; s < NS_; s++) for (let p = 0; p < NP; p++) {
  const q = (p + hash3(s, p, 3) * 0.4) / NP; const u = 0.015 + 0.955 * (1 - Math.sqrt(1 - q * 0.985)); const a = s / NS_ * Math.PI * 2 + u * 3.4 * Math.PI * 2 + (hash3(s, p, 4) - 0.5) * 0.18;
  const y = TY0 + 0.5 + u * (TH - 2); const r = treeR(y, a) + 0.35;
  const ang = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  out.push({ x: Math.cos(a) * r, y, z: TZ + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a), key: clamp01(0.02 + 0.78 * u + 0.18 * ang / (Math.PI * 2)), c: new THREE.Color(LED[(s * 3 + p) % LED.length]), ph: hash3(s, p, 9) });
} return out; })();

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? 1 - (1 - seg(t, c0, c1)) ** 1.8 : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02, envMapIntensity: 0.5 }); disposables.push(mat);
  const goldMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.7, envMapIntensity: 1.0 }); disposables.push(goldMat);
  const starMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, emissive: new THREE.Color('#ffb52e'), emissiveIntensity: 0.2 }); disposables.push(starMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, cast = true, recv = true, m = mat) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.7], [0.35, 0.28], [1, 0]]); disposables.push(glowTex);
  const raysTex = rayTex(); disposables.push(raysTex);
  const mkSprite = (parent, size, color, tex = glowTex) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })); parent.add(h); disposables.push(h.geometry, h.material); return h; };

  const world = new THREE.Group(); scene.add(world);
  add(world, geoOf(plazaVox(), { jitter: 0.04 }), false, true);
  add(world, geoOf(towerVox(), { jitter: 0.03 }), false, true);
  const tree = add(world, geoOf(treeVox(), { jitter: 0.05 }), true, true); tree.position.set(0, 0, TZ);
  const star = add(world, geoOf(starVox(), { jitter: 0.02 }), true, false, starMat); star.position.set(0, STAR_Y, TZ);
  add(world, geoOf(fountainVox(), { jitter: 0.03 }), false, true);
  const prom = add(world, geoOf(prometheusVox(), { jitter: 0.02 }), true, true, goldMat); prom.position.set(0, ICE_Y + 7.5, 9); prom.scale.setScalar(1.12);
  const flags = []; for (let i = 0; i < 6; i++) { const side = i < 3 ? -1 : 1, j = i % 3; const f = add(world, geoOf(flagVox(i), { jitter: 0.02 }), true, true); f.position.set(side * (31 + j * 2), 0, 6 + j * 14); f.rotation.y = side < 0 ? Math.PI : 0; flags.push(f); }
  const skaters = Array.from({ length: 6 }, (_, i) => { const s = add(world, geoOf(skaterVox(i), { jitter: 0.02, center: [-0.5, 0, 0.5] }), true, true); s.scale.setScalar(1.15); return s; });

  // LED bulbs: one instanced mesh; colour per bulb per frame (off = dark glass)
  const bulbGeo = new THREE.BoxGeometry(1.0, 1.0, 1.0); const bulbMat = new THREE.MeshBasicMaterial({ toneMapped: false }); disposables.push(bulbGeo, bulbMat);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, NL); world.add(bulbs);
  { const m4 = new THREE.Matrix4(); LIGHTS.forEach((L, i) => { m4.makeTranslation(L.x, L.y, L.z); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, new THREE.Color('#1a2a20')); }); bulbs.instanceMatrix.needsUpdate = true; }

  // light
  const hemi = new THREE.HemisphereLight('#8ea2e0', '#2a2232', 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffe6c4', 1.7); key.position.set(-50, 80, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 90, bottom: -40, near: 1, far: 400 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, -6); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8fb0ff', 1.3); rim.position.set(40, 50, -80); scene.add(rim);
  const treeGlow = new THREE.PointLight('#ffc27a', 0, 90, 1.6); treeGlow.position.set(0, 26, TZ + 26); world.add(treeGlow);
  const treeGlow2 = new THREE.PointLight('#ff7ad0', 0, 70, 1.6); treeGlow2.position.set(-14, 40, TZ + 18); world.add(treeGlow2);
  const rinkL = new THREE.PointLight('#e8f2ff', 260, 60, 1.6); rinkL.position.set(0, 8, 26); world.add(rinkL);
  const promL = new THREE.PointLight('#ffd9a0', 90, 26, 1.7); promL.position.set(0, 2, 22); world.add(promL);

  // overlay: bulb halos (front-facing bulbs only), star flare, sparkles, snow
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.base = size; ov.add(p); disposables.push(g, m); return p; };
  const halos = mkPoints(NL, 3.2, 0.7, true);
  { const a = halos.geometry.attributes.position; LIGHTS.forEach((L, i) => a.setXYZ(i, L.x + L.nx * 0.8, L.y, L.z + L.nz * 0.8)); a.needsUpdate = true; }
  const starFx = new THREE.Group(); starFx.position.set(0, STAR_Y, TZ + 6); ov.add(starFx);
  const sHalo = mkSprite(starFx, 24, '#ffd77a'), sRays = mkSprite(starFx, 34, '#fff4d0', raysTex), sRays2 = mkSprite(starFx, 22, '#ffd27a', raysTex);
  const NB = lite ? 26 : 44; const burst = mkPoints(NB, 1.8, 1, true);
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 12 + hash3(i, 2, 21) * 26, ph: hash3(i, 3, 21), c: new THREE.Color(i % 3 === 0 ? '#ffffff' : LED[i % LED.length]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NSN = lite ? 40 : 70; const snow = mkPoints(NSN, 0.9, 0.55);
  const snD = Array.from({ length: NSN }, (_, i) => ({ x: (hash3(i, 5, 1) - 0.5) * 96, y: hash3(i, 6, 1), sp: 0.10 + hash3(i, 7, 1) * 0.08, w: hash3(i, 8, 1) * 6.283 }));

  // dark navy vignette band across the top so the gold counter always reads
  const bandScene = new THREE.Scene(); const bandCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const j = n - 1 - i; const k = j / (n - 1); const a = Math.pow(1 - k, 1.6) * 0.85; d[i * 4] = 10; d[i * 4 + 1] = 14; d[i * 4 + 2] = 48; d[i * 4 + 3] = Math.round(255 * a); }
    const bt = new THREE.DataTexture(d, 1, n); bt.needsUpdate = true; disposables.push(bt);
    const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); const bg = new THREE.PlaneGeometry(2, 0.5); disposables.push(bm, bg);
    const bp = new THREE.Mesh(bg, bm); bp.position.set(0, 0.75, -1); bandScene.add(bp); }
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const col = new THREE.Color(), OFF = new THREE.Color('#1c2a22'), WHITE = new THREE.Color('#ffffff');
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1;
    const fin = any ? seg(t, c1, c1 + 0.5) : 0; const pop = any ? Math.sin(Math.PI * seg(t, c1 - 0.05, c1 + 0.6)) : 0; const flare = any ? 0.6 * smooth(seg(t, c1 - 0.05, c1 + 0.15)) + 0.4 * pop : 0;
    // camera: slow drift right + gentle push in (parallax between the tree and 30 Rock)
    const k = smooth(seg(t, 0, TL.D));
    dir.set(lerp(-0.12, 0.08, k), 0.45, 1).normalize(); target.set(lerp(-1, 1, k), lerp(30, 32, smooth(seg(t, 0.1, 2.6))), 0);
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = lerp(0.95, 1.0, smooth(seg(t, 0, 2.8))) + 0.015 * fin; cam.updateProjectionMatrix();
    // bulbs + halos: helical waves. A bulb flashes white as the front passes, then settles to its colour; after the count a chase shimmer runs up
    const hc = halos.geometry.attributes.color; let lit = 0;
    const fx = dir.x, fz = dir.z;
    LIGHTS.forEach((L, i) => {
      const on = any && lv >= L.key; const age = on ? (lv - L.key) : -1;
      let b = 0;
      if (on) { lit++; const flash = Math.exp(-age * 28); const tw = 0.82 + 0.18 * Math.sin(t * 7 + L.ph * 20); const chase = fin > 0 ? 0.35 * Math.max(0, Math.sin((L.key * 4 - (t - c1) * 3.2) * Math.PI * 2)) * (1 - seg(t, c1 + 0.8, TL.D)) : 0;
        b = tw + chase + 0.25 * flare; col.copy(L.c).lerp(WHITE, Math.min(1, flash * 0.75 + chase * 0.4)).multiplyScalar(Math.min(1.2, b + flash * 0.3)); }
      else col.copy(OFF);
      bulbs.setColorAt(i, col);
      const face = smooth(clamp01((L.nx * fx + L.nz * fz + 0.08) / 0.4));
      const hb = on ? face * (0.45 + 0.4 * b) * (1 + Math.exp(-age * 24) * 0.9) : 0;
      hc.setXYZ(i, L.c.r * hb, L.c.g * hb, L.c.b * hb);
    });
    bulbs.instanceColor.needsUpdate = true; hc.needsUpdate = true;
    const zf = cam.zoom; halos.material.size = halos.userData.base * pxPerUnit * zf;
    const litF = lit / NL;
    treeGlow.intensity = 520 * litF * (1 + 0.5 * flare); treeGlow2.intensity = 180 * litF; hemi.intensity = 0.7 + 0.15 * litF;
    // star: dim crystal, warms with progress, flares at the guess
    starMat.emissiveIntensity = 0.1 + 0.25 * lv + 0.45 * flare;
    star.rotation.y = Math.sin(t * 1.3) * 0.2 * (1 - fin); star.rotation.z = any ? -smooth(fin) * Math.PI * 2 / 5 : 0; star.scale.setScalar(1 + 0.08 * flare + 0.14 * pop);
    sHalo.material.opacity = (any ? 0.1 + 0.2 * lv : 0.05) + 0.3 * flare; sHalo.scale.setScalar(1 + 0.35 * flare);
    sRays.material.opacity = 0.85 * flare; sRays.rotation.z = t * 0.6; sRays.scale.setScalar(0.5 + 0.6 * flare);
    sRays2.material.opacity = 0.6 * flare; sRays2.rotation.z = -t * 0.9 + 0.4; sRays2.scale.setScalar(0.6 + 0.5 * flare);
    // sparkle burst from the star
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1, c1 + 0.95) : 0; bD.forEach((q, i) => { const tt = k0 * (0.45 + q.ph * 0.55); const r = (2 + q.sp * tt) * (1 - 0.25 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? Math.cos(q.a) * r : -999, vis ? STAR_Y + Math.sin(q.a) * r * 0.9 - tt * tt * 10 : -999, TZ + 8); }); a.needsUpdate = true; burst.material.opacity = 0.95 * (1 - k0 * k0); burst.material.size = burst.userData.base * pxPerUnit * zf; }
    // snow
    { const a = snow.geometry.attributes.position; snD.forEach((q, i) => { const y = 92 - (((q.y + t * q.sp) % 1) * 110); a.setXYZ(i, q.x + Math.sin(t * 1.1 + q.w) * 1.5, y, 24); }); a.needsUpdate = true; snow.material.size = snow.userData.base * pxPerUnit * zf; }
    // skaters loop the rink; flags flutter
    skaters.forEach((s, i) => { const a = (i / 6) * Math.PI * 2 + t * (0.55 + 0.05 * (i % 3)) * (i % 2 ? 1 : 1); const rx = 19 - (i % 3) * 3.5, rz = 5 - (i % 3) * 1.2;
      s.position.set(Math.cos(a) * rx, ICE_Y + 0.5, 21.5 + Math.sin(a) * rz); s.rotation.set(0, -a - Math.PI, Math.sin(t * 5 + i) * 0.12 - 0.12); });
    flags.forEach((f, i) => { const side = i < 3 ? -1 : 1; f.rotation.y = (side < 0 ? Math.PI : 0) + Math.sin(t * 2.4 + i * 1.3) * 0.12; });
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.render(bandScene, bandCam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); bulbs.dispose(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
