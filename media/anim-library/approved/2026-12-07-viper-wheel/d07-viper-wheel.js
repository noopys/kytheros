// Dec 7 (Kytheros Day 28) Q1 answer animation: "Moon wheel for sale" (A NASA contractor stole a wheel off a moon rover and listed it on
// Facebook Marketplace. How many dollars was he asking?)
// On grey moon regolith under the Earth, NASA's VIPER rover (foil-gold body, dark solar panels, tall mast with a two-eyed camera head and
// headlights) sits lopsided on a rock where its front wheel used to be. A single chevron wheel track leads from it to the missing wheel, which
// stands proudly in front of a giant phone showing a Marketplace-style listing (blue header, storefront icon, photo of the wheel, price bar,
// blue "message" button), a cardboard price tag swinging from its rim. One green dollar bill flutters down onto a growing pile per count step
// (bills capped at 18; the gold "$" count still runs to the real guess) and each one pings a red notification dot on the phone.
// At the guess the wheel hops and rolls a full turn, the price tag flips, the phone screen flashes, the rover blinks its headlights and a gold
// sparkle burst fires. Nothing on screen depends on the real answer.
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
export const UNIT = '';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '$0'; if (n < 1e6) return '$' + n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return '$' + r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 74, CAP = 18;

const GOLD = '#e8b54a', GOLD_D = '#b9832a', GOLD_L = '#f8d77e', SIL = '#d9dee6', SIL_D = '#9aa3b2', SIL_L = '#f4f6fa', PANEL = '#1d2f63', PANEL_L = '#3a5aa8';
const FB = '#1877f2', FB_D = '#0f5fcc';

// ---------------- models (voxel units; y up, +z toward the camera) ----------------
function groundVox() { const v = new Vox();
  const craters = [[-14, 22, 6], [30, -14, 7], [-36, -18, 5], [12, 34, 4], [-34, 44, 6], [36, 26, 3], [24, 52, 5], [0, -30, 6]];
  for (let x = -46; x <= 46; x++) for (let z = -40; z <= 84; z++) { const h = hash3(x, 7, z); let y = 2, c = h > 0.9 ? '#8c8c8a' : h > 0.5 ? '#7c7c7b' : '#737373';
    for (const [cx, cz, r] of craters) { const d = Math.hypot(x - cx, (z - cz) * 1.3); if (d < r - 1) { y = 1; c = h > 0.6 ? '#5f5d59' : '#585652'; } else if (d < r + 0.6) { y = 3; c = '#9d9b95'; } }
    v.set(x, 0, z, '#6f6d69'); for (let yy = 1; yy <= y; yy++) v.set(x, yy, z, yy === y ? c : '#8a8884'); }
  // the single chevron track the runaway wheel left behind (rover -> wheel)
  for (let x = -16; x <= -3; x++) for (let z = 4; z <= 9; z++) { const ch = ((x - Math.abs(z - 5.5) * 0.8) % 3 + 3) % 3; if (ch < 1.2) v.set(x, 2, z, '#7f7d79'); }
  // pebbles
  for (let i = 0; i < 40; i++) { const x = Math.round(-44 + hash3(i, 1, 3) * 88), z = Math.round(-38 + hash3(i, 2, 3) * 100); v.set(x, 3, z, hash3(i, 3, 3) > 0.5 ? '#c9c7c1' : '#8d8b86'); if (hash3(i, 4, 3) > 0.6) v.set(x + 1, 3, z, '#b4b2ad'); }
  return v; }
function rockVox() { const v = new Vox(); for (let x = -4; x <= 4; x++) for (let y = 0; y <= 5; y++) for (let z = -3; z <= 3; z++) { if (Math.hypot(x / 4.6, y / 5.6, z / 3.6) > 1) continue; const h = hash3(x, y, z); v.set(x, y, z, h > 0.7 ? '#a19f99' : h > 0.3 ? '#8e8c87' : '#7a7873'); } return v; }
// the hero wheel, axle along z (faces the camera): bright aluminum rim with chevron grousers, six curved spokes, dark hub
function wheelVox(R = 11, half = 3) { const v = new Vox(); const NS = 6;
  for (let x = -R - 2; x <= R + 2; x++) for (let y = -R - 2; y <= R + 2; y++) { const r = Math.hypot(x, y); const a = Math.atan2(y, x);
    for (let z = -half; z <= half; z++) { const edge = Math.abs(z) === half;
      if (r <= R + 0.45 && r > R - 2.4) { v.set(x, y, z, edge ? (r > R - 1 ? SIL_D : SIL) : (r > R - 0.6 ? '#7d8594' : SIL)); continue; }   // rim + dark tread band
      if (r > R + 0.45 && r <= R + 1.8) { const ph = ((a / (Math.PI * 2)) * 14 + Math.abs(z) * 0.1 + 10) % 1; if (ph < 0.3 && !edge) v.set(x, y, z, ph < 0.15 ? '#b8bfca' : '#8f97a5'); continue; }   // chevron grousers
      if (r <= 3.4) { v.set(x, y, z, r <= 2.2 ? '#2a2e37' : (edge ? SIL_D : '#4a505c')); continue; }   // hub
      // thick straight spokes (full width) so they read at phone size
      const sa = ((a / (Math.PI * 2)) * NS + 100) % 1; const dist = Math.min(sa, 1 - sa) * (Math.PI * 2 / NS) * r; if (dist < 1.25 && Math.abs(z) <= half - 1) v.set(x, y, z, z === half - 1 ? SIL_L : SIL);
    } }
  for (const s of [-1, 1]) { v.set(0, 0, s * (half + 1), '#ffcf4a'); v.set(1, 0, s * (half + 1), '#e0a92e'); v.set(0, 1, s * (half + 1), '#e0a92e'); }
  return v; }
function roverVox() { const v = new Vox();
  // chassis: foil-gold box with a white radiator deck, x -10..10, y 9..19, z -6..6
  for (let x = -10; x <= 10; x++) for (let y = 9; y <= 19; y++) for (let z = -6; z <= 6; z++) { const h = hash3(x, y, z); v.set(x, y, z, h > 0.82 ? GOLD_L : h > 0.3 ? GOLD : GOLD_D); }
  v.box(-10, 20, -6, 10, 20, 6, '#eef0f4'); for (let x = -9; x <= 9; x += 3) v.box(x, 21, -5, x, 21, 5, '#cfd5de');
  // solar panels down the side facing the camera (and the rear)
  v.box(-9, 10, 7, 9, 18, 7, PANEL); for (let x = -9; x <= 9; x++) for (let y = 10; y <= 18; y++) if (x % 3 === 0 || y === 14) v.set(x, y, 7, PANEL_L); v.box(-10, 9, 7, 10, 9, 7, SIL_D); v.box(-10, 19, 7, 10, 19, 7, SIL_D);
  v.box(-11, 10, -5, -11, 18, 5, PANEL); for (let z = -5; z <= 5; z += 3) v.box(-11, 10, z, -11, 18, z, PANEL_L);
  // suspension struts + the rear wheels (front-right wheel is the one that went missing)
  for (const [x, z] of [[-8, 7], [-8, -7]]) { v.box(x, 6, z, x, 9, z, SIL_D); }
  v.box(8, 6, -7, 8, 9, -7, SIL_D); v.box(8, 7, 7, 9, 9, 7, SIL_D); v.set(10, 6, 7, '#5a606c');   // empty front strut, a bare axle stub
  // mast at the front with the camera head (two lens "eyes") and a headlight bar
  v.box(6, 21, 0, 7, 34, 1, SIL); v.box(6, 28, 0, 7, 28, 1, SIL_D);
  v.box(2, 35, -2, 11, 40, 3, '#eef0f4'); v.box(2, 35, -2, 11, 35, 3, SIL_D);
  for (const ex of [4, 9]) { for (let x = ex - 1; x <= ex + 1; x++) for (let y = 37; y <= 39; y++) v.set(x, y, 4, (x === ex && y === 38) ? '#0b0f1a' : '#2b3242'); v.set(ex - 1, 39, 5, '#ffffff'); }
  v.box(3, 36, 4, 10, 36, 4, '#cfd5de');
  v.box(-9, 21, -1, -8, 26, 0, SIL); v.box(-11, 27, -3, -6, 27, 2, SIL_L);   // little antenna dish post at the back
  return v; }
function headlightVox() { const v = new Vox(); v.box(0, 0, 0, 1, 1, 0, '#fff6c8', true); v.box(4, 0, 0, 5, 1, 0, '#fff6c8', true); return v; }
// giant phone stuck in the dust showing the listing; the screen is emissive
function phoneVox() { const v = new Vox(); const X0 = -14, X1 = 14, Y0 = 0, Y1 = 48;
  for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) { const corner = (Math.abs(x - (x < 0 ? X0 : X1)) + Math.abs(y - (y < 24 ? Y0 : Y1))) <= 2 && (x === X0 || x === X1 || y === Y0 || y === Y1 || (Math.abs(x - (x < 0 ? X0 : X1)) + Math.abs(y - (y < 24 ? Y0 : Y1))) < 2); if (corner && (Math.abs(x - (x < 0 ? X0 : X1)) + Math.abs(y - (y < 24 ? Y0 : Y1))) < 2) continue;
    for (let z = -2; z <= 0; z++) v.set(x, y, z, z === -2 ? '#2a2e38' : '#15171d'); }
  const S = (x, y, c) => v.set(x, y, 1, c, true);
  const sx0 = X0 + 2, sx1 = X1 - 2, sy0 = Y0 + 4, sy1 = Y1 - 3;
  for (let x = sx0; x <= sx1; x++) for (let y = sy0; y <= sy1; y++) S(x, y, '#f4f6fa');
  for (let x = sx0; x <= sx1; x++) for (let y = sy1 - 5; y <= sy1; y++) S(x, y, FB);                           // blue header
  // Marketplace storefront icon (awning + door) in the header
  for (let x = sx0 + 2; x <= sx0 + 7; x++) { S(x, sy1 - 1, '#ffffff'); S(x, sy1 - 2, (x % 2) ? '#ffffff' : '#cfe0ff'); }
  for (let x = sx0 + 2; x <= sx0 + 7; x++) for (let y = sy1 - 5 + 1; y <= sy1 - 3; y++) S(x, y, '#ffffff'); S(sx0 + 4, sy1 - 4, FB); S(sx0 + 5, sy1 - 4, FB); S(sx0 + 4, sy1 - 3, FB); S(sx0 + 5, sy1 - 3, FB);
  for (let x = sx0 + 10; x <= sx0 + 19; x++) { S(x, sy1 - 2, '#ffffff'); S(x, sy1 - 3, '#ffffff'); }              // header title bar
  // photo: moon-grey backdrop with the wheel
  const py0 = sy1 - 22, py1 = sy1 - 7; for (let x = sx0 + 1; x <= sx1 - 1; x++) for (let y = py0; y <= py1; y++) S(x, y, y < py0 + 4 ? '#9d9b96' : '#1b2550');
  const pcx = Math.round((sx0 + sx1) / 2), pcy = py0 + 8; for (let x = pcx - 7; x <= pcx + 7; x++) for (let y = pcy - 7; y <= pcy + 7; y++) { const r = Math.hypot(x - pcx, y - pcy); if (r <= 6.6 && r > 4.6) S(x, y, '#dfe3ea'); else if (r <= 1.6) S(x, y, '#3a3f4a'); else if (r < 4.6 && (Math.abs(x - pcx) < 1 || Math.abs(y - pcy) < 1)) S(x, y, '#c3c9d3'); }
  S(sx1 - 3, py1 - 2, '#ffffff');
  // price bar (bold dark) + title lines + location line
  for (let x = sx0 + 1; x <= sx0 + 12; x++) { S(x, py0 - 2, '#1c1e21'); S(x, py0 - 3, '#1c1e21'); }
  for (let x = sx0 + 1; x <= sx1 - 3; x++) S(x, py0 - 6, '#8a8d91'); for (let x = sx0 + 1; x <= sx0 + 14; x++) S(x, py0 - 8, '#b0b3b8');
  // blue "message" button
  for (let x = sx0 + 1; x <= sx1 - 1; x++) for (let y = sy0 + 1; y <= sy0 + 4; y++) S(x, y, FB_D); for (let x = pcx - 4; x <= pcx + 4; x++) S(x, sy0 + 3, '#ffffff'); for (let x = pcx - 3; x <= pcx + 3; x++) S(x, sy0 + 2, '#ffffff');
  // camera notch + home bar on the bezel
  for (let x = -3; x <= 3; x++) v.set(x, Y1 - 1, 1, '#2f3440'); for (let x = -4; x <= 4; x++) v.set(x, Y0 + 2, 1, '#4a5060');
  return v; }
function billVox() { const v = new Vox(); for (let x = -4; x <= 4; x++) for (let z = -2; z <= 2; z++) { const edge = Math.abs(x) === 4 || Math.abs(z) === 2; const c = edge ? '#4f8a4a' : (Math.hypot(x, z * 1.6) < 1.8 ? '#cfe8bf' : '#7fbf6a'); v.set(x, 0, z, c); } return v; }
function tagVox() { const v = new Vox(); const C = '#e2b56f', CD = '#b98544', INK = '#2f5a2a';
  for (let x = -4; x <= 4; x++) for (let y = -7; y <= 4; y++) { if (y > 1 && Math.abs(x) > 4 - (y - 1)) continue; v.set(x, y, 0, (Math.abs(x) === 4 || y === -7) ? CD : C); }
  v.set(0, 3, 0, null); v.set(0, 3, 1, '#6b4a22');
  const D = ['.###.', '#.#..', '.###.', '..#.#', '.###.']; D.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') v.set(i - 2, -1 - j, 1, INK); })); v.set(0, 0, 1, INK); v.set(0, -6, 1, INK);
  return v; }
function earthVox(R = 6) { const v = new Vox(); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const r = Math.hypot(x, y, z); if (r > R + 0.3 || r < R - 1.6) continue;
  const n = hash3(Math.floor((x + 20) / 4), Math.floor((y + 20) / 4), Math.floor((z + 20) / 4)) + 0.15 * hash3(x, y, z); const cloud = hash3(Math.floor(x / 2) + 9, Math.floor(y / 2), Math.floor(z / 2)) > 0.9 || Math.abs(y) > R - 1;
  v.set(x, y, z, cloud ? '#f4f8ff' : n > 0.8 ? '#4f9e46' : n > 0.66 ? '#78b450' : '#2a63c9', true); } return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NB = Math.min(CAP, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3));   // inverse of the count easing: bill k lands when the count crosses k/NB

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.6 }); disposables.push(mat);
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.35, envMapIntensity: 1.1 }); disposables.push(metalMat);
  const foilMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.25, envMapIntensity: 1.0 }); disposables.push(foilMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const screenMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(0.92, 0.92, 0.92) }); disposables.push(screenMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}, gm = glowMat) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, gm)); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z, parent = scene) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); parent.add(h); disposables.push(h.geometry, h.material); return h; };

  // set
  const ground = obj(groundVox(), mat, { cast: false, sky: 0.5 }); ground.position.set(0, -3, 0); scene.add(ground);
  const earth = obj(earthVox(), mat); earth.position.set(-26, 36, -70); scene.add(earth);
  const earthHalo = mkHalo(34, '#7fb0ff', -26, 36, -78); earthHalo.material.opacity = 0.55;
  const sunHalo = mkHalo(170, '#ffe2a8', 18, 30, -60); sunHalo.material.opacity = 0.5;
  // rover (left), front corner slumped onto a rock
  const roverRoot = new THREE.Group(); roverRoot.position.set(-25, 0, -6); roverRoot.rotation.set(0, 0.5, -0.15); roverRoot.scale.setScalar(0.88); scene.add(roverRoot);
  const rover = obj(roverVox(), foilMat, { sky: 0.4 }); roverRoot.add(rover); rover.position.y = -1.2;
  const rearWheel = obj(wheelVox(5, 1.5), metalMat); rearWheel.position.set(-8, 4.3, 9); roverRoot.add(rearWheel);
  const rearWheel2 = obj(wheelVox(5, 1.5), metalMat); rearWheel2.position.set(-8, 4.3, -9); roverRoot.add(rearWheel2);
  const frontWheel2 = obj(wheelVox(5, 1.5), metalMat); frontWheel2.position.set(8, 4.3, -9); roverRoot.add(frontWheel2);
  const rock = obj(rockVox(), mat); rock.position.set(-17.5, -0.5, 2); rock.rotation.y = 0.3; scene.add(rock);
  const lights = obj(headlightVox()); lights.position.set(3.5, 35.7, 4.6); rover.add(lights);
  const lampMat = lights.children[0].material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true }); disposables.push(lampMat);
  const lampHalo = mkHalo(16, '#fff2b0', 6, 36, 6, rover); lampHalo.material.opacity = 0;
  // phone with the listing (right)
  const phoneRoot = new THREE.Group(); phoneRoot.position.set(21, -1, -12); phoneRoot.rotation.set(-0.1, -0.24, 0.02); phoneRoot.scale.setScalar(0.86); scene.add(phoneRoot);
  const phone = obj(phoneVox(), mat, { sky: 0.2 }, screenMat); phoneRoot.add(phone);
  const screenHalo = mkHalo(70, '#9cc4ff', 0, 26, -6, phoneRoot); screenHalo.material.opacity = 0.35;
  const dot = obj((() => { const v = new Vox(); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (Math.hypot(x, y) <= 2.3) v.set(x, y, 0, '#ff3b4a', true); v.set(0, 1, 1, '#ffffff', true); v.set(0, 0, 1, '#ffffff', true); v.set(0, -1, 1, '#ffffff', true); return v; })());
  dot.position.set(10, 45, 2); phoneRoot.add(dot);
  // the hero wheel + swinging tag
  const WR = 11; const wheelRoot = new THREE.Group(); scene.add(wheelRoot); const wheelSpin = new THREE.Group(); wheelRoot.add(wheelSpin);
  wheelSpin.add(obj(wheelVox(WR, 3), metalMat, { sky: 0.15 })); wheelRoot.rotation.y = -0.22;
  const tagPivot = new THREE.Group(); tagPivot.position.set(0, WR + 1.5, 4); wheelRoot.add(tagPivot);
  const string = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6, 0.35), new THREE.MeshStandardMaterial({ color: '#f1e6cf', roughness: 1 })); string.position.set(3, 1, 0); string.rotation.z = -0.9; tagPivot.add(string); disposables.push(string.geometry, string.material);
  const tagHang = new THREE.Group(); tagHang.position.set(5.6, 2.6, 0.5); tagPivot.add(tagHang); const tag = obj(tagVox(), mat); tag.position.set(0, -3.6, 0); tagHang.add(tag);
  const WX = 5, WZ = 7;
  // bill pile (front of the phone) + falling bills
  const billV = billVox(); const billG = geo(billV, { jitter: 0.05 }).solid;
  const PX = 19, PZ = 13;
  const bills = Array.from({ length: NB }, (_, k) => { const m = new THREE.Mesh(billG, mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const col = k % 2, lay = Math.floor(k / 2);
    return { m, ta: tInv((k + 1) / NB), x: PX + col * 9.5 + (hash3(k, 1, 9) - 0.5) * 2, y: 0.6 + lay * 1.02, z: PZ + (hash3(k, 2, 9) - 0.5) * 2, ry: (hash3(k, 3, 9) - 0.5) * 0.6, sx: (hash3(k, 4, 9) - 0.5) * 30 }; });
  // light: low warm sun from the left (lunar south-pole light), cool earthshine fill, warm rim
  scene.add(new THREE.HemisphereLight('#e8ecff', '#5a5650', 0.7));
  const key = new THREE.DirectionalLight('#fff6ea', 2.9); key.position.set(-70, 60, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -40, near: 1, far: 360 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffd08a', 1.4); rim.position.set(60, 30, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight('#9fb8ff', 0.6); fill.position.set(30, 15, 60); scene.add(fill);

  // sparkles + dust (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false, blending = THREE.AdditiveBlending) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NS = lite ? 36 : 70; const burst = mkPoints(NS, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const ND = lite ? 16 : 32; const dust = mkPoints(ND, 1.6, 0.7, false, THREE.NormalBlending); dust.material.color.set('#cfccc4');

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.05, 0.26, 1).normalize(); const target = new THREE.Vector3(0, 23, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const tmp = new THREE.Vector3(); const any = to > from;

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // bills: flutter down (side-to-side, tumbling) and land on the pile
    let lastLand = -9, landed = 0;
    bills.forEach((b) => { const fall = Math.min(0.42, Math.max(0.12, b.ta - c0 + 0.02)); const u = (t - (b.ta - fall)) / fall;
      if (u < 0) { b.m.visible = false; return; } b.m.visible = true; const k = clamp01(u);
      if (k < 1) { const e = k * k; b.m.position.set(b.x + b.sx * (1 - k) * 0.4 + Math.sin(k * 9 + b.ry * 5) * 2.2 * (1 - k), lerp(58, b.y, e), b.z); b.m.rotation.set(Math.sin(k * 11) * 0.7 * (1 - k), b.ry + k * 2.5, Math.cos(k * 8) * 0.5 * (1 - k)); }
      else { const st = t - b.ta; const bounce = Math.exp(-14 * st) * Math.abs(Math.sin(st * 22)) * 0.9; b.m.position.set(b.x, b.y + bounce, b.z); b.m.rotation.set(0, b.ry + 2.5, 0); landed++; lastLand = b.ta; } });
    // notification dot pings with each landed bill
    const ping = landed ? Math.exp(-10 * Math.max(0, t - lastLand)) : 0; dot.visible = landed > 0; dot.scale.setScalar(landed ? 1 + 0.6 * ping : 0.001);
    // wheel: idle wobble, then at the guess a hop and a full forward roll
    const hopK = any ? seg(t, c1 + 0.05, c1 + 0.7) : 0; const hop = Math.sin(hopK * Math.PI) * 8;
    const land = any && ts > 0.7 ? Math.exp(-9 * (ts - 0.7)) * Math.sin((ts - 0.7) * 30) * 0.06 : 0;
    const roll = -smooth(hopK) * Math.PI * 2 + Math.sin(t * 2.4) * 0.04;
    wheelRoot.position.set(WX + Math.sin(hopK * Math.PI) * 1.5, WR + 1.6 + hop - 5 * (1 - kin), WZ);
    wheelRoot.scale.set(1 - land * 0.5, 1 + land, 1); wheelSpin.rotation.z = roll;
    // price tag: pendulum swing (kicked by every bill and by the hop), flips round at the guess
    const kick = landed ? Math.exp(-4 * Math.max(0, t - lastLand)) * Math.sin((t - lastLand) * 12) * 0.25 : 0;
    tagHang.rotation.z = Math.sin(t * 3.1) * 0.18 + kick + (hopK > 0 ? Math.sin(hopK * Math.PI * 2) * 0.5 * (1 - hopK) : 0);
    tagHang.rotation.y = any ? smooth(seg(t, c1 + 0.2, c1 + 0.75)) * Math.PI * 2 : 0;
    tagPivot.rotation.z = -roll;   // the tag string stays on top while the wheel rolls
    // rover: lopsided idle sway; head turns to watch its wheel; headlights blink at the guess
    roverRoot.rotation.z = -0.15 + Math.sin(t * 1.7) * 0.008; rover.rotation.y = 0;
    const blink = any ? (Math.sin(seg(t, c1 + 0.15, c1 + 0.95) * Math.PI * 4) > 0 && ts > 0.15 && ts < 0.95 ? 1 : 0) : 0;
    lampMat.opacity = 0.35 + 0.65 * blink; lampHalo.material.opacity = 0.75 * blink;
    // phone: screen flash at the guess
    const flash = any ? Math.exp(-5 * Math.max(0, ts - 0.1)) * seg(t, c1 + 0.05, c1 + 0.12) : 0;
    screenMat.color.setScalar(0.92 + 0.25 * flash); screenHalo.material.opacity = 0.35 + 0.5 * flash;
    // dust puff where the wheel lands after the hop + small puffs on each bill
    { const a = dust.geometry.attributes.position; const k = any ? seg(t, c1 + 0.68, c1 + 1.25) : 0; for (let i = 0; i < ND; i++) { if (k <= 0 || k >= 1) { a.setXYZ(i, -999, -999, 0); continue; } const an = hash3(i, 5, 1) * Math.PI; const r = 3 + 14 * easeOutCubic(k) * (0.5 + hash3(i, 6, 1));
      a.setXYZ(i, WX + Math.cos(an) * r * (hash3(i, 7, 1) > 0.5 ? 1 : -1), 1 + Math.sin(an) * r * 0.25 + 3 * k, 12); } a.needsUpdate = true; dust.material.opacity = 0.7 * (1 - k); }
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.55, c1 + 1.2) : 0; sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (8 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? WX + Math.cos(p.a) * r * 0.95 : -999, vis ? 18 + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    sunHalo.material.opacity = 0.42 + 0.12 * lv;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
