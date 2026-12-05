// Dec 6 (Kytheros Day 27) Q6 answer animation: "The Rockettes kick line" (How many dancers stand in the Radio City Rockettes' famous kick line?)
// A Radio City stage: gold sunrise arch behind, a RADIO CITY marquee on top, a glossy stage. A line of Rockettes (red Santa-style costumes with white fur
// trim, red hats with pom-poms, tan tights, arms linked) grows from the centre outward, one dancer per count step (capped; the gold number still runs to
// the real guess), all kicking in perfect sync, and the camera dollies back as the line grows. At the guess the whole line hits one sky-high kick and holds
// it while gold and red sparkles burst. Counts UP from 0; plays for any guess.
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
export const UNIT = 'DANCERS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 88, ND_MAX = 40;
const SC = 0.78, SP = 8.0, BEAT = 0.4, KMAX = 1.9, RROW = 11, RISE = 11, RZ = 9, YAW = 0.65, LIFT = 3, HIPV = 16;

// ---------------- Rockette ----------------
// Local voxel coords: x -4..4, y 0 (feet) .. 41 (hat), face +z. Hip pivot at y = 13.
const SKINS = [{ s: '#f2c9a0', d: '#d9a67c', leg: '#e9bd93' }, { s: '#d49a70', d: '#b87f58', leg: '#c98c62' }, { s: '#a8704a', d: '#8a5838', leg: '#9a6540' }];
const HAIRS = ['#4a2c1a', '#1c1418', '#d8b060', '#8a3a1c'];
const RED = '#d6202e', REDD = '#a8121f', FUR = '#fbfbf7', FURD = '#dcdcd4', GOLD = '#ffd23a', SHOE = '#b8794a';
function torso(sk, hair, tilt) {
  const v = new Vox();
  v.box(-4, 13, -2, 4, 25, 2, RED);                                                    // dress body
  v.box(-4, 13, 2, 4, 14, 3, '#171217');                                               // black belt
  v.box(-1, 13, 3, 1, 14, 3, GOLD);                                                    // buckle
  v.box(-4, 9, -3, 4, 12, 3, RED); v.box(-4, 9, -3, 4, 9, 3, FUR); v.box(-4, 10, 3, 4, 10, 3, FURD);   // flared skirt with a fur hem
  v.box(-4, 11, -3, 4, 12, -3, REDD);
  v.box(-1, 15, 2, 1, 24, 2, FUR); for (const y of [17, 20, 23]) v.set(0, y, 3, GOLD);  // fur front panel + buttons
  v.box(-4, 24, -2, 4, 25, 2, FUR); v.box(-5, 23, -2, 5, 23, 2, FUR);                  // fur collar / shoulder trim
  v.box(-1, 26, -1, 1, 26, 1, sk.s);                                                    // neck
  for (let y = 27; y <= 35; y++) for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if ((y === 27 || y === 35) && (Math.abs(x) === 4 || Math.abs(z) === 3)) continue; if (y === 28 && Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, y, z, sk.s); }
  v.box(-5, 30, 0, -5, 31, 1, sk.s); v.box(5, 30, 0, 5, 31, 1, sk.s);                  // ears
  v.set(0, 30, 4, sk.d); v.set(0, 29, 4, sk.d);                                         // nose
  for (const s of [-1, 1]) { v.box(s * 2, 31, 3, s * 2, 32, 3, '#1b1620'); v.set(s * 3, 32, 4, null); v.set(s * 2, 33, 3, '#2a1c1a'); v.set(s * 3, 33, 3, '#2a1c1a'); v.set(s * 3, 29, 3, '#ec9a96'); }   // eyes, lashes, blush
  v.box(-1, 28, 3, 1, 28, 3, '#c8283a'); v.set(-2, 29, 3, '#c8283a'); v.set(2, 29, 3, '#c8283a'); v.set(0, 27, 3, '#e0707a');   // red lipstick smile
  // hair: bangs, sides and a long fall down the back (colour varies per dancer)
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, 35, z, hair); }
  v.box(-4, 34, -3, 4, 34, 3, hair); v.box(-4, 33, 3, 4, 33, 3, hair); v.box(-4, 32, 3, -3, 32, 3, hair); v.box(3, 32, 3, 4, 32, 3, hair);
  v.box(-4, 24, -3, 4, 33, -3, hair); v.box(-5, 26, -3, 5, 32, -2, hair); v.box(-4, 28, -3, -4, 33, 2, hair); v.box(4, 28, -3, 4, 33, 2, hair);
  v.box(-5, 26, -3, -4, 30, 1, hair); v.box(4, 26, -3, 5, 30, 1, hair);
  // red Santa hat: fur band, red crown, a floppy tip with a big pom-pom
  v.box(-5, 36, -3, 5, 37, 3, FUR); v.box(-5, 36, -3, 5, 36, 3, FURD);
  v.box(-4, 38, -3, 4, 39, 3, RED); v.box(-3, 40, -2, 3, 40, 2, RED); v.box(-2, 41, -1, 2, 41, 1, RED); v.box(-1, 42, -1, 1, 42, 0, REDD);
  const d = tilt; v.box(1 * d, 42, 0, 3 * d, 42, 0, RED); v.box(3 * d, 41, 0, 4 * d, 41, 0, RED); v.set(4 * d, 40, 0, REDD);
  v.box(4 * d, 37, -1, 6 * d, 39, 1, FUR); v.set(5 * d, 40, 0, FUR);                                  // pom-pom
  return new Vox().add(v, 0, LIFT, 0);   // lift the body so the legs are ~16 voxels long
}
function armVox(sk) {
  const up = new Vox(), lo = new Vox();
  up.box(-1, -5, -1, 1, 1, 1, RED); up.box(-1, 1, -1, 1, 1, 1, FUR);
  lo.box(-1, -4, -1, 1, -1, 1, RED); lo.box(-1, -5, -1, 1, -5, 1, FUR); lo.box(-1, -8, -1, 1, -6, 1, sk.s);
  return [up, lo];
}
function legVox(sk) {
  const v = new Vox(); v.box(-1, -14, -1, 1, -1, 1, sk.leg); v.box(-1, -15, -1, 1, -15, 1, sk.leg);
  v.box(-1, -17, -1, 1, -16, 3, SHOE); v.box(-1, -17, -1, 1, -17, -1, '#6a4020'); return v; }

// ---------------- the set ----------------
const GLY = { R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'] };
function marquee() { const v = new Vox(); const txt = 'RADIO CITY', Wd = 33, Hh = 12;
  v.box(-Wd, 0, 0, Wd, Hh, 0, '#4a0a16'); v.box(-Wd, 0, 1, Wd, 0, 1, GOLD); v.box(-Wd, Hh, 1, Wd, Hh, 1, GOLD); v.box(-Wd, 0, 1, -Wd, Hh, 1, GOLD); v.box(Wd, 0, 1, Wd, Hh, 1, GOLD);
  v.box(-Wd + 2, 2, 1, Wd - 2, 2, 1, '#8a1426'); v.box(-Wd + 2, Hh - 2, 1, Wd - 2, Hh - 2, 1, '#8a1426');
  let x0 = -Math.round((txt.length * 6 - 1) / 2) + 0;
  for (const ch of txt) { const g = GLY[ch]; if (g) g.forEach((r, i) => [...r].forEach((b, x) => { if (b === '1') v.set(x0 + x, 10 - i + 0, 1, '#fff1b8', true); })); x0 += 6; }
  return v; }
function archVox() { const v = new Vox(); const bands = [['#3a0a18', 14], [GOLD, 18], ['#f08a22', 24], ['#8a1426', 29], [GOLD, 33], ['#c4301e', 40], ['#5a0f20', 46], ['#ffb73a', 50], ['#8a1426', 58], ['#2a0814', 64], [GOLD, 67], ['#6a1424', 90]];
  const R = 90; for (let x = -R; x <= R; x++) for (let y = 0; y <= R; y++) { const r = Math.hypot(x, y); if (r > R) continue; const b = bands.find(([, rr]) => r <= rr); v.set(x, y, 0, b[0], b[0] === GOLD && b[1] !== 67); if (b[1] > 14 && (Math.round(Math.atan2(y, x) * 40) % 7 === 0) && r > 14) v.set(x, y, 1, b[0] === GOLD ? '#ffe9a0' : b[0]); }
  return v; }
function stageFloor() { const v = new Vox(); for (let x = -110; x <= 110; x++) for (let z = -8; z <= 14; z++) { const sq = (Math.floor(x / 5) + Math.floor(z / 5)) & 1; v.set(x, 0, z, sq ? '#20132a' : '#2c1a38'); v.set(x, -1, z, '#120a1a'); }
  for (let x = -110; x <= 110; x++) { v.set(x, 0, 14, GOLD); v.set(x, 0, 13, '#f08a22'); } return v; }
function frontWall() { const v = new Vox(); for (let x = -110; x <= 110; x++) for (let y = -46; y <= -2; y++) { const band = y > -6 ? GOLD : ((x + 400) % 12 < 2 ? '#7a1426' : '#4a0f1e'); v.set(x, y, 0, band); }
  for (let x = -110; x <= 110; x += 6) v.set(x, -4, 1, '#fff1b8', true); return v; }
const flameVox = () => { const v = new Vox(); v.set(0, 0, 0, '#fff1b8', true); return v; };
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 36, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const ND = Math.min(ND_MAX, Math.max(1, to));                        // dancers on stage (one per count step up to 40)
  const tIn = (k) => { const lv = (k + 1) / ND; return c0 + (c1 - c0) * (0.5 * lv + 0.5 * (1 - Math.pow(1 - lv, 1 / 3))) - 0.12; };
  const tApex = c1 + 0.28;                                             // the final sky-high kick lands here and is held

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const stdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.04, envMapIntensity: 0.6 }); disposables.push(stdMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = stdMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  // backdrop pinned to the screen (stays the same size while the camera dollies back)
  const pins = new THREE.Group(); scene.add(pins);
  const glowTex = gradTex([[0, 0.65], [0.5, 0.25], [1, 0]]); disposables.push(glowTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ map: glowTex, color: '#e0402a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(0, -10, -48); pins.add(halo); disposables.push(halo.geometry, halo.material);
  const arch = objOf(geoOf(archVox(), { jitter: 0.02, scale: 0.9, center: [0, 0, 0] }), stdMat, false, false); arch.position.set(0, -26, -46); pins.add(arch);
  const mq = objOf(geoOf(marquee(), { jitter: 0.02, scale: 0.8, center: [0, 0, 0] }), stdMat, false, false); mq.position.set(0, 19, -40); pins.add(mq);
  const bulbV = new Vox(); bulbV.set(0, 0, 0, '#fff4c0', true); const bulbG = geoOf(bulbV, { jitter: 0, scale: 1.0 });
  const bulbs = []; { const w = (33 + 1.5) * 0.8, h = 12 * 0.8; const pts = []; for (let x = -w; x <= w; x += 2.8) { pts.push([x, -1.1]); pts.push([x, h + 1.1]); } for (let y = 2; y < h; y += 2.8) { pts.push([-w, y]); pts.push([w, y]); }
    pts.forEach(([x, y], i) => { const m = new THREE.Mesh(bulbG.solid || bulbG.glow, glowMat); m.position.set(x, 19 + y, -39); pins.add(m); bulbs.push(m); }); }
  const cones = [-1, 1, -0.4, 0.4].map((s, i) => { const g = new THREE.CylinderGeometry(1.5, 14, 130, 14, 1, true); const m = new THREE.MeshBasicMaterial({ color: i < 2 ? '#fff0c0' : '#ff9a8a', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const c = new THREE.Mesh(g, m); c.position.set(s * 38, 58, -30); c.rotation.z = -s * 0.28; pins.add(c); disposables.push(g, m); return c; });

  const world = new THREE.Group(); scene.add(world);
  const floor = objOf(geoOf(stageFloor(), { jitter: 0.02, scale: 1.5, center: [0, 0, 0] })); floor.position.set(0, -0.75, 4); world.add(floor);
  const wall = objOf(geoOf(frontWall(), { jitter: 0.02, scale: 1.5, center: [0, 0, 0] }), stdMat, false, true); wall.position.set(0, 0, 26); world.add(wall);

  // dancers: 3 skin tones x 4 hair colours, shared geometry
  const torsoG = {}, armG = SKINS.map((sk) => armVox(sk).map((a) => geoOf(a, { jitter: 0.02, scale: SC, center: [0, 0, 0] }))), legG = SKINS.map((sk) => geoOf(legVox(sk), { jitter: 0.02, scale: SC, center: [0, 0, 0] }));
  const torsoOf = (si, hi, tilt) => { const key = `${si}-${hi}-${tilt}`; return torsoG[key] ||= geoOf(torso(SKINS[si], HAIRS[hi], tilt), { jitter: 0.02, scale: SC, center: [0, 0, 0] }); };
  const nRows = Math.ceil(ND / RROW);
  const rowN = (r) => Math.min(RROW, ND - r * RROW);
  const slots = []; for (let r = 0; r < nRows; r++) { const n = rowN(r); for (let i = 0; i < n; i++) slots.push({ r, x: (i - (n - 1) / 2) * SP + (r % 2 ? SP / 2 : 0), i }); }
  const order = slots.map((_, i) => i).sort((p, q) => slots[p].r - slots[q].r || Math.abs(slots[p].x) - Math.abs(slots[q].x) || slots[p].x - slots[q].x);
  const HIP = HIPV * SC;
  for (let r = 0; r < nRows; r++) {   // risers: each row stands on its own step
    const sv = new Vox(); for (let x = -110; x <= 110; x++) for (let z = -5; z <= 4; z++) for (let y = -RISE + 1; y <= 0; y++) sv.set(x, y, z, y === 0 ? (((x + z + 400) >> 2) & 1 ? '#2c1a38' : '#20132a') : (y === -RISE + 1 + 0 ? '#2a0a14' : (z === 4 ? (y >= -1 ? GOLD : '#5a0f20') : '#3a0f1e')));
    if (r > 0) { const st = objOf(geoOf(sv, { jitter: 0.02, scale: 1, center: [0, 0, 0] }), stdMat, true, true); st.position.set(0, r * RISE - 0.5, -r * RZ); world.add(st); } }
  const dancers = order.map((si, k) => {
    const { r, x } = slots[si]; const skin = Math.floor(hash3(si, 1, 11) * 3) % 3, hair = Math.floor(hash3(si, 2, 11) * 4) % 4, tilt = hash3(si, 3, 11) < 0.5 ? 1 : -1;
    const g = new THREE.Group(); g.position.set(x, r * RISE, -r * RZ); g.rotation.y = YAW; world.add(g);
    const upper = new THREE.Group(); upper.position.y = HIP; g.add(upper);
    const to_ = objOf(torsoOf(skin, hair, tilt)); to_.position.y = -HIP; upper.add(to_);
    const mkArm = (side) => { const [up, lo] = armG[skin]; const sh = new THREE.Group(); sh.position.set(side * 6 * SC, (24 - 13) * SC, -1.2 * SC); upper.add(sh); sh.add(objOf(up));
      const el = new THREE.Group(); el.position.set(0, -5.5 * SC, 0); sh.add(el); el.add(objOf(lo)); sh.rotation.z = side * 1.38; el.rotation.z = side * 0.25; return { sh, el }; };
    mkArm(-1); mkArm(1);
    const legs = [-1, 1].map((s_) => { const p_ = new THREE.Group(); p_.position.set(s_ * 2.4 * SC, HIP, 0); p_.rotation.order = 'ZXY'; g.add(p_); p_.add(objOf(legG[skin])); return p_; });   // legs[0] = screen-left, legs[1] = screen-right
    return { g, upper, legs, r, y0: r * RISE, ti: tIn(k), ph: hash3(k, 3, 7) * 6.28 };
  });
  const sparkG = geoOf(flameVox(), { jitter: 0, scale: 1.3, center: [0, 0, 0] });

  // lights
  scene.add(new THREE.HemisphereLight('#ffd9d0', '#3a1a30', 1.0));
  const key = new THREE.DirectionalLight('#fff0dc', 2.7); key.position.set(-30, 70, 80); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -100, right: 100, top: 50, bottom: -30, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff8aa0', 1.5); rim.position.set(40, 40, -60); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#8aa8ff', 0.7); rim2.position.set(-60, 10, -20); scene.add(rim2);

  // overlay sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 44 : 90; const burst = mkPoints(NB, 2.4, 1, true);
  const COLS = ['#ffd23a', '#ff4a5a', '#ffffff', '#ffb04a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 16 + hash3(i, 2, 21) * 44, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1600);
  const dir = new THREE.Vector3(0.06, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const FLOORY = 31;   // the stage floor stays this far (view units) below the screen centre while the camera dollies back
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t));
    const fin = t - tApex; const hold = fin > 0 ? smooth(seg(fin, 0, 0.12)) : 0;
    // how many dancers are on stage (continuous) drives the dolly
    let vis = 0; for (const d of dancers) vis += smooth(seg(t, d.ti, d.ti + 0.16));
    const rowVis = Math.min(RROW, vis); const zoom = Math.max(0.85, Math.min(1.35, (VW / 2) / (rowVis * SP / 2 + 3)));
    const phi = (t - tApex) / BEAT + 0.5;                               // beat phase: the apex of the final kick (right leg) is at phi = 0.5 + 0 beats
    const bIdx = Math.floor(phi), u = phi - bIdx;                       // alternate legs each beat; bIdx = 0 is the final kick (right leg)
    const kickRight = (bIdx % 2 === 0);
    const pulse = hold > 0 ? 1 : Math.pow(Math.sin(Math.PI * u), 0.85);
    const hopY = hold > 0 ? Math.sin(Math.PI * clamp01(fin / 0.5)) * 1.6 * Math.exp(-1.2 * fin) : Math.abs(Math.sin(Math.PI * u)) * 0.5;
    dancers.forEach((d, i) => {
      const pop = smooth(seg(t, d.ti, d.ti + 0.16)); const sp = pop > 0 ? 1 + 0.18 * Math.sin(Math.PI * Math.min(1, (t - d.ti) / 0.2)) : 0;
      d.g.visible = pop > 0.001; d.g.scale.set(Math.max(0.001, pop * sp), Math.max(0.001, pop * (sp + 0.0)), Math.max(0.001, pop * sp));
      d.g.position.y = d.y0 + hopY * (d.r ? 0.5 : 1) - (1 - pop) * 5;
      const kr = hold > 0 ? true : kickRight;
      const a = hold > 0 ? KMAX : KMAX * pulse;
      const soft = 0.05 * pulse;
      d.legs[1].rotation.x = -(kr ? a : soft); d.legs[1].rotation.z = kr ? 0.2 * (a / KMAX) : 0;
      d.legs[0].rotation.x = -(kr ? soft : a); d.legs[0].rotation.z = kr ? 0 : -0.2 * (a / KMAX);
      d.upper.rotation.x = -(0.16 * (hold > 0 ? 1 : pulse)) - (d.r ? 0.0 : 0);   // lean back into the kick
      d.upper.position.y = HIP;
    });
    // camera
    const ty = FLOORY / zoom; target.set(0, ty, 0);
    cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const inv = 1 / zoom; pins.position.set(0, ty, 0); pins.scale.setScalar(inv);
    const flash = fin > 0 ? Math.exp(-3.2 * fin) : 0;
    halo.material.opacity = 0.55 + 0.3 * lv + 0.5 * flash; cones.forEach((c, i) => { c.material.opacity = 0.07 + 0.025 * Math.sin(t * 3 + i * 1.7) + 0.12 * flash; });
    bulbs.forEach((b, i) => { b.scale.setScalar(0.8 + 0.4 * (((i + Math.floor(t * 6)) % 3) === 0 ? 1 : 0) + 0.5 * flash); });
    // final burst above the line
    const k0 = fin > 0 ? clamp01(fin / 1.0) : 0; const a = burst.geometry.attributes.position; const vis0 = k0 > 0 && k0 < 1 && to > from;
    bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (4 + p.sp * tt) * (1 - 0.35 * tt); const dx = Math.cos(p.a) * r * inv * 1.6, dy = Math.sin(p.a) * r * 0.9 * inv - tt * tt * 6 * inv;
      a.setXYZ(i, vis0 ? dx : -999, vis0 ? ty + 8 / zoom + dy : -999, vis0 ? 20 : -999); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0);
    return { count: Math.min(to, Math.max(from, cnt)), settle: t > c1 ? Math.exp(-6 * (t - c1)) * Math.sin((t - c1) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createRockettes = createScene;
