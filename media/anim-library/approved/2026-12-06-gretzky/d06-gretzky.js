// Dec 6 (Kytheros Day 27) Q2 answer animation: "Gretzky's goals" (How many regular-season goals did Wayne Gretzky score in the NHL?)
// Wayne Gretzky (blond feathered hair, baby face, Oilers blue-and-orange sweater with the oil-drop logo, the jersey tucked into the right hip, stick,
// skates) snaps puck after puck from the left into a red goal on the right while the rink boards and crowd scroll by. Under the rafters hangs the
// retired #99 banner. One puck per count step (puck total = the guess, capped at 40; the gold number still runs to the real guess); each puck rattles
// the net, flashes the goal lamp and joins the pile in the net. At the guess he coasts to a stop, turns to camera, stick and fist up, confetti bursts.
// Counts UP from 0; plays for any guess.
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
export const UNIT = 'GOALS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 88, NP_MAX = 40;

const BLUE = '#1f55c2', BLUE_D = '#163f94', NAVY = '#10275f', ORANGE = '#ff6a1a', ORANGE_L = '#ffa04a', WHITE = '#f4f6fb';

// ---------------- Gretzky ----------------
// 36-voxel rig: local x -4..4 body, y 0 (boots) .. 37 (hair), face +z (z = 3 is the face plane). Arms are separate (shoulder pivot, elbow pivot).
function gretzkyBody() {
  const v = new Vox(); const SK = '#f3cfaa', SKD = '#dcae86', HAIR = '#e9c35c', HAIR_D = '#c99b35', HAIR_L = '#fbe08a';
  for (const s of [-1, 1]) { const x0 = s < 0 ? -4 : 1, x1 = s < 0 ? -1 : 4;
    v.box(x0, 1, -1, x1, 13, 2, NAVY); v.box(x0, 5, -1, x1, 5, 2, ORANGE); v.box(x0, 4, -1, x1, 4, 2, WHITE);          // pants with the orange-white socks stripe
    v.box(x0, 0, -1, x1, 3, 4, WHITE);                                                                              // skate boots
    const bx = s < 0 ? -3 : 2; v.box(bx, -1, -2, bx, -1, 5, '#cbd5e8'); v.box(bx, 0, -2, bx, 0, -2, '#cbd5e8'); v.box(bx, 0, 5, bx, 0, 5, '#cbd5e8'); }
  v.box(0, 9, -1, 0, 13, 2, NAVY);
  // sweater
  v.box(-4, 13, -2, 4, 25, 2, BLUE); v.box(-4, 13, -2, 4, 14, 2, ORANGE); v.box(-4, 15, -2, 4, 15, 2, WHITE);         // hem stripes
  v.box(-4, 21, -2, 4, 22, 2, BLUE_D); v.box(-4, 23, -2, 4, 23, 2, ORANGE);                                            // chest band
  // the famous tuck: the right side of the sweater (character's right = -x) is stuffed into the pants
  v.box(-4, 13, -2, -4, 17, 2, NAVY); v.box(-3, 13, -2, -3, 15, 2, NAVY); v.box(-4, 16, 2, -4, 17, 2, BLUE); v.box(-4, 18, -2, -4, 18, 2, BLUE_D);
  // oil-drop logo on the chest: orange disc, white drop
  for (let x = -3; x <= 3; x++) for (let y = 17; y <= 23; y++) { if (Math.hypot(x, y - 20) > 3.6) continue; v.set(x, y, 3, ORANGE_L); }
  for (let x = -3; x <= 3; x++) for (let y = 17; y <= 23; y++) { if (Math.hypot(x, y - 20) > 3.6) continue; if (Math.hypot(x, y - 20) > 2.7) v.set(x, y, 3, ORANGE); }
  v.set(0, 22, 4, WHITE); v.box(-1, 20, 4, 1, 21, 4, WHITE); v.box(-1, 19, 4, 1, 19, 4, WHITE); v.set(0, 18, 4, WHITE);
  v.set(3, 24, 3, WHITE); v.set(3, 25, 3, WHITE); v.set(4, 24, 2, WHITE);                                               // captain's C on the left shoulder (tiny)
  v.box(-1, 26, -1, 1, 26, 1, SK);                                                                                      // neck
  // head: boyish rounded skull
  for (let y = 27; y <= 35; y++) for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if ((y === 27 || y === 35) && (Math.abs(x) === 4 || Math.abs(z) === 3)) continue; if (y === 28 && Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, y, z, SK); }
  v.box(-5, 30, 0, -5, 31, 1, SK); v.box(5, 30, 0, 5, 31, 1, SK);
  v.set(0, 30, 4, SKD); v.set(0, 29, 4, SKD);                                                                           // nose
  v.box(-3, 31, 3, -2, 32, 3, '#1c2433'); v.box(2, 31, 3, 3, 32, 3, '#1c2433'); v.set(-2, 32, 3, '#ffffff'); v.set(3, 32, 3, '#ffffff'); // eyes
  v.box(-3, 33, 3, -1, 33, 3, HAIR_D); v.box(1, 33, 3, 3, 33, 3, HAIR_D);                                               // light brows
  v.box(-2, 28, 3, 2, 28, 3, '#c25a64'); v.set(-3, 29, 3, '#c25a64'); v.set(3, 29, 3, '#c25a64'); v.box(-1, 27, 3, 1, 27, 3, '#e88a8a'); // grin
  v.set(-3, 29, 3, '#c25a64'); v.set(-4, 29, 3, SKD); v.set(4, 29, 3, SKD); v.set(-4, 30, 3, '#e8998a'); v.set(4, 30, 3, '#e8998a');   // cheeks
  // blond feathered 80s hair: swept bangs, volume on top, long mullet down the back and over the ears
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, 36, z, HAIR); v.set(x, 37, z, (x + z) % 2 ? HAIR : HAIR_L); }
  for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) v.set(x, 38, z, HAIR_L);
  v.box(-4, 35, -3, 4, 35, 3, HAIR); v.box(-4, 34, -3, 4, 34, -1, HAIR); v.box(-4, 28, -3, 4, 34, -3, HAIR); v.box(-4, 25, -3, 4, 27, -3, HAIR_D); v.box(-3, 23, -4, 3, 27, -4, HAIR_D);
  v.box(-4, 29, -3, -4, 34, 2, HAIR); v.box(4, 29, -3, 4, 34, 2, HAIR); v.box(-5, 28, -3, -5, 33, 0, HAIR_D); v.box(5, 28, -3, 5, 33, 0, HAIR_D);
  v.box(-4, 34, 0, 4, 34, 3, HAIR); v.box(-4, 33, 3, -3, 34, 3, HAIR); v.box(3, 33, 3, 4, 34, 3, HAIR); v.box(-2, 35, 3, 3, 35, 4, HAIR_L); v.box(-3, 34, 4, 1, 34, 4, HAIR_L); v.set(2, 34, 4, HAIR_L);
  return v;
}
function gretzkyArm(side) {
  const SK = '#f3cfaa'; const up = new Vox(), lo = new Vox();
  up.box(-1, -5, -1, 1, 1, 1, BLUE); up.box(-1, -5, -1, 1, -4, 1, ORANGE); up.box(-1, -3, -1, 1, -3, 1, WHITE); if (side > 0) up.set(1, 1, 0, WHITE);
  lo.box(-1, -4, -1, 1, 0, 1, BLUE); lo.box(-1, -2, -1, 1, -2, 1, ORANGE); lo.box(-1, -4, -1, 1, -3, 1, ORANGE); lo.box(-1, -8, -1, 1, -5, 1, ORANGE_L); lo.box(-1, -8, 1, 1, -8, 1, ORANGE);   // elbow band + orange gloves
  return [up, lo];
}
function stickVox() {   // pivot (0,0,0) = the hands; the butt end is behind/above, the blade points forward at the ice
  const v = new Vox(); const W = '#f4e3b8', WD = '#b88a4a';
  v.line([0, 4, -3], [0, -14, 10], W); v.line([1, 4, -3], [1, -14, 10], WD);
  v.box(0, 5, -4, 1, 5, -4, '#222833'); v.box(0, -15, 10, 1, -15, 18, '#121722'); v.box(0, -14, 10, 1, -14, 12, '#222833'); v.box(0, -15, 18, 1, -15, 18, '#3a4254');
  return v;
}
// ---------------- the set ----------------
function iceRink() {   // 2 voxels of ice, periodic markings so the world can scroll
  const v = new Vox(); const P = 64; for (let x = -128; x <= 127; x++) for (let z = -24; z <= 46; z++) { const m = ((x % P) + P) % P; const ice = (hash3(x >> 2, 1, z >> 2) > 0.5) ? '#e4f1ff' : '#d3e6fb'; let c = ice;
    if (m === 30 || m === 31) c = '#e8394a';                                                    // center / goal-line red stripe
    else if (m === 6 || m === 7) c = '#3b73e0';                                                  // blue line
    else if (Math.abs(Math.hypot(m - 46, z - 6) - 11) < 0.7) c = '#e8394a';                     // faceoff circle
    if (z === -24 || z === -23) c = '#c8def5'; for (let y = -2; y <= 0; y++) v.set(x, y, z, y === 0 ? c : '#9fbbe0'); } return v; }
function boards() {   // periodic ad panels (period 32), orange kick plate, white dasher, blue ads
  const v = new Vox(); for (let x = -128; x <= 127; x++) { const m = ((x % 32) + 32) % 32; const ad = m < 14 ? '#1d4fb8' : m < 16 ? '#ffffff' : m < 30 ? ORANGE : '#ffffff';
    for (let y = 1; y <= 9; y++) for (let z = -26; z <= -25; z++) v.set(x, y, z, y <= 1 ? ORANGE : y <= 2 ? '#e9edf5' : (y === 9 ? '#ffffff' : ad));
    if (m === 3 || m === 7 || m === 20 || m === 24) for (let y = 4; y <= 7; y++) v.set(x, y, -24, '#ffffff'); }
  for (let x = -128; x <= 127; x++) { const m = ((x % 32) + 32) % 32; if ((m > 3 && m < 11) && x % 2 === 0) { v.set(x, 5, -24, '#ffd23a'); v.set(x, 6, -24, '#ffd23a'); } }
  return v; }
function crowd() {   // periodic (64) wall of fans: dark seats, bobbing colour flecks (orange/blue shirts, white phone lights)
  const v = new Vox(); const PW = 64; for (let x = -128; x <= 127; x++) { const m = ((x % PW) + PW) % PW; for (let y = 10; y <= 54; y++) { const row = (y - 10) >> 2; let c = row % 2 ? '#101940' : '#0b1233';
      const h = hash3(m >> 1, y >> 1, 7); if ((y % 4) < 3 && (m % 3) !== 2) { c = h > 0.84 ? '#b84a14' : h > 0.68 ? '#22459a' : '#18214f'; if ((y % 4) === 2) c = h > 0.6 ? '#8a6a58' : '#6b5246'; } if (h > 0.99) c = '#c9c6a8';
      v.set(x, y, -34, c); } } return v; }
function rafters() { const v = new Vox(); for (let x = -128; x <= 127; x++) { for (let y = 55; y <= 57; y++) v.set(x, y, -34, '#0a0f2a'); if (x % 24 === 0) for (let y = 40; y < 55; y++) v.set(x, y, -34, '#1a2250'); } return v; }
const banner99 = () => {   // retired #99 banner: orange body, blue border, white numerals, V-cut bottom
  const v = new Vox(); const W = 28, H = 40; const DG = ['01110', '10001', '10001', '01111', '00001', '00010', '01100'];
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { const cut = Math.abs(x - (W - 1) / 2) * 0.45; if (y < 8 - cut * 2 + 0 && y < 5 + (Math.abs(x - (W - 1) / 2) * -0.5 + 7)) { if (y < 6 - Math.abs(x - (W - 1) / 2) * 0.0 && y < Math.abs(x - (W - 1) / 2) * 0.55) continue; }
    const edge = x < 2 || x >= W - 2 || y >= H - 2; v.set(x, y, 0, edge ? '#17358a' : ORANGE); if (!edge && x > 1 && x < W - 2) v.set(x, y, 0, y > H - 5 ? '#17358a' : ORANGE); }
  const dig = (x0, y0) => DG.forEach((r, i) => [...r].forEach((b, x) => { if (b === '1') for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) { v.set(x0 + x * 2 + dx, y0 + (6 - i) * 2 + dy, 1, WHITE); v.set(x0 + x * 2 + dx, y0 + (6 - i) * 2 + dy, 2, '#0f2f9a'); } }));
  dig(2, 12); dig(15, 12);
  return v; };
const goalVox = () => {   // profile of a hockey goal: opening faces -x (to the shooter); red frame, white mesh, depth along z (side plane at z = +-12)
  const v = new Vox(); const R = '#e8283a', RD = '#a91626', M = '#eef2fa';
  for (const z of [-12, 12]) { v.box(0, 0, z, 0, 13, z, R); v.line([0, 13, z], [11, 9, z], R); v.box(11, 0, z, 12, 9, z, RD); v.box(0, 0, z, 12, 0, z, R);
    for (let x = 1; x <= 10; x++) for (let y = 1; y <= 12; y++) { const topY = 13 - Math.round(x * 4 / 11); if (y >= topY) continue; if ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) v.set(x, y, z, M); } }
  v.box(0, 13, -12, 0, 13, 12, R); v.box(11, 9, -12, 11, 9, 12, RD); v.box(12, 0, -12, 12, 9, -12, RD); v.box(0, 0, -12, 12, 0, -12, R); v.box(0, 0, 12, 12, 0, 12, R);
  for (let z = -11; z <= 11; z++) { if (z % 3 !== 0) continue; v.box(1, 13 - 1, z, 10, 9, z, M); v.box(12, 1, z, 12, 8, z, M); } for (let z = -11; z <= 11; z++) for (let y = 1; y <= 8; y++) if ((z + y) % 3 === 0) v.set(12, y, z, M);
  return v; };
const lampVox = () => { const v = new Vox(); v.box(-2, 0, -2, 2, 0, 2, '#4a1018'); v.box(-1, 1, -1, 1, 4, 1, '#ff2a3a', true); v.box(-2, 2, -2, -2, 3, 2, '#ff2a3a', true); v.box(2, 2, -2, 2, 3, 2, '#ff2a3a', true); return v; };
const puckVox = () => { const v = new Vox(); v.box(-1, 0, -1, 1, 1, 1, '#0e1017'); v.box(-1, 2, -1, 1, 2, 1, '#2a3350'); v.set(0, 2, 0, '#ffffff'); return v; };
const trailVox = () => { const v = new Vox(); v.set(0, 0, 0, '#9fc8ff', true); return v; };
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const GX = -23, NX = 20, NS = 1.5;   // Gretzky x, net mouth x, net scale
const FLIGHT = 0.3;
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 894, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NP = Math.min(lite ? 28 : NP_MAX, Math.max(0, to - from));           // pucks shot (one per count step up to the cap)
  const tLand = (k) => { const lv = (k + 1) / Math.max(1, NP); return c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3)); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const stdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.04, envMapIntensity: 0.6 }); disposables.push(stdMat);
  const iceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.1, envMapIntensity: 1.1 }); disposables.push(iceMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = stdMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  const glowTex = gradTex([[0, 0.6], [0.5, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, col, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#2c58d0', 0, 20, -36), halo2 = mkHalo(80, '#ff8a3a', -6, 30, -30); halo2.material.opacity = 0.5;
  const cones = [-1, 1].map((s) => { const g = new THREE.CylinderGeometry(1.5, 16, 66, 16, 1, true); const m = new THREE.MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const c = new THREE.Mesh(g, m); c.position.set(s * 26, 26, -20); c.rotation.z = -s * 0.18; scene.add(c); disposables.push(g, m); return c; });

  const world = new THREE.Group(); scene.add(world);
  const roll = new THREE.Group(); world.add(roll);       // scrolls left behind Gretzky
  const iceO = objOf(geoOf(iceRink(), { jitter: 0.02, scale: 1, center: [0, 0, 0] }), iceMat, false, true); roll.add(iceO);
  const boardO = objOf(geoOf(boards(), { jitter: 0.03, scale: 1, center: [0, 0, 0] })); roll.add(boardO);
  const crowdO = objOf(geoOf(crowd(), { jitter: 0.05, scale: 1, center: [0, 0, 0] }), stdMat, false, false); crowdO.position.set(0, 0, 0); world.add(crowdO);
  const crowdRoll = new THREE.Group(); world.remove(crowdO); crowdRoll.add(crowdO); world.add(crowdRoll);
  const raftO = objOf(geoOf(rafters(), { jitter: 0.02, scale: 1, center: [0, 0, 0] }), stdMat, false, false); world.add(raftO);
  const bannerO = objOf(geoOf(banner99(), { jitter: 0.02, scale: 0.78, center: [14, 40, 0] }), stdMat, false, false); bannerO.position.set(3, 48, -20); world.add(bannerO);
  const bGlow = mkHalo(46, '#ffa040', 3, 36, -22); bGlow.material.opacity = 0.0;
  { const rope = new Vox(); for (const x of [-9, 9]) rope.box(x, 0, 0, x, 8, 0, '#2a3566'); const r = objOf(geoOf(rope, { jitter: 0, scale: 0.8, center: [0, 0, 0] }), stdMat, false, false); r.position.set(3, 49, -20); world.add(r); }

  // Gretzky
  const sc = 1.5; const GY = 1.5;
  const G = new THREE.Group(); G.position.set(GX, GY, 0); world.add(G);
  const pose = new THREE.Group(); G.add(pose);   // bob/lean/turn
  const bo = objOf(geoOf(gretzkyBody(), { jitter: 0.02, scale: sc, center: [0, 0, 0] })); pose.add(bo);
  const mkArm = (side) => { const [up, lo] = gretzkyArm(side); const sh = new THREE.Group(); sh.position.set(side * 6 * sc, 24 * sc, 0); pose.add(sh); sh.add(objOf(geoOf(up, { jitter: 0.02, scale: sc, center: [0, 0, 0] })));
    const el = new THREE.Group(); el.position.set(0, -5.5 * sc, 0); sh.add(el); el.add(objOf(geoOf(lo, { jitter: 0.02, scale: sc, center: [0, 0, 0] }))); return { sh, el }; };
  const aL = mkArm(1), aR = mkArm(-1);
  const stick = new THREE.Group(); stick.position.set(0, 14.5 * sc, 11 * sc); pose.add(stick); stick.add(objOf(geoOf(stickVox(), { jitter: 0.02, scale: sc, center: [0, 0, 0] })));
  const shot = new THREE.Group(); shot.position.set(0, 0, 0);

  // the goal + the pile of pucks in it
  const goalG = objOf(geoOf(goalVox(), { jitter: 0.02, scale: NS, center: [0, 0, 0] }), stdMat, true, true); goalG.position.set(NX, 0, 0); world.add(goalG);
  const lampG = objOf(geoOf(lampVox(), { jitter: 0, scale: 1.5, center: [0, 0, 0] }), stdMat, false, false); lampG.position.set(NX + 17, 21, -8); world.add(lampG);
  const lampLight = new THREE.PointLight('#ff2a3a', 0, 70); lampLight.position.set(NX + 14, 24, 8); world.add(lampLight);
  const lampHalo = mkHalo(30, '#ff3040', NX + 17, 24, -6); lampHalo.material.opacity = 0;
  const puckG = geoOf(puckVox(), { jitter: 0.02, scale: 1.45, center: [0, 0, 0] }); const trailG = geoOf(trailVox(), { jitter: 0, scale: 1.1, center: [0, 0, 0] });
  const PIX = (k) => { const col = k % 6, layer = Math.floor(k / 6); return [NX + 12.5 + col * 1.3 - (layer % 2) * 0.65 - layer * 0.35, 1.3 + layer * 1.8 + 0.0, ((k * 7) % 5 - 2) * 2.6]; };
  const tPos = (k) => { const L = hash3(k, 4, 8); return [NX + 3, 3 + L * 6, (hash3(k, 5, 8) - 0.5) * 7]; };
  const pucks = Array.from({ length: NP }, (_, k) => { const m = new THREE.Mesh(puckG.solid, stdMat); m.castShadow = true; m.visible = false; world.add(m);
    const tr = [0, 1].map(() => { const q = new THREE.Mesh(trailG.glow || trailG.solid, glowMat); q.visible = false; world.add(q); return q; });
    const tl = tLand(k); const rel = Math.max(0.03, tl - FLIGHT); return { m, tr, rel, tl, peak: 5 + hash3(k, 1, 3) * 8, tp: tPos(k), pile: PIX(k), k }; });
  const confG = ['#ff6a1a', '#2f63d8', '#ffffff', '#ffd23a'].map((c) => { const v = new Vox(); v.box(0, 0, 0, 1, 1, 0, c); return geoOf(v, { jitter: 0, scale: 0.9, center: [0, 0, 0] }); });
  const NCF = lite ? 24 : 44; const confetti = Array.from({ length: NCF }, (_, i) => { const m = new THREE.Mesh(confG[i % 4].glow || confG[i % 4].solid, glowMat); m.visible = false; world.add(m);
    return { m, x0: -34 + hash3(i, 1, 5) * 68, y0: 56 + hash3(i, 2, 5) * 10, z0: -4 + hash3(i, 3, 5) * 14, sp: 24 + hash3(i, 4, 5) * 16, d: hash3(i, 5, 5) * 0.4, sw: hash3(i, 6, 5) * 6.28 }; });

  // lights
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#2a2050', 1.0));
  const key = new THREE.DirectionalLight('#fff3e0', 2.7); key.position.set(-30, 70, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -58, right: 58, top: 55, bottom: -55, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff8a40', 1.4); rim.position.set(50, 25, -35); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#7fa0ff', 0.8); rim2.position.set(-50, 10, 20); scene.add(rim2);

  // overlay sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: true, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 30 : 60; const burst = mkPoints(NB, 2.2, 1);
  const COLS = ['#ffd23a', '#ff8a3a', '#6fa0ff', '#ffffff'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 34, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.3, 1).normalize(); const target = new THREE.Vector3(0, 0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.38; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const burstO = new THREE.Vector3(); const tmp = new THREE.Vector3();
  // where the blade is at the moment of a shot (pucks leave from here)
  const P0 = new THREE.Vector3(GX + 11, 3.2, 14);

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1, kin = smooth(seg(t, 0, 0.3));
    const fin = to > from ? ts : -1; const fk = fin > 0 ? Math.min(1, fin / 0.7) : 0; const turn = fin > 0 ? smooth(seg(fin, 0.05, 0.5)) : 0;
    // swing phase: the most recent/next shot drives the stick sweep + shoulder turn
    let sw = 0; for (let i = 0; i < pucks.length; i++) { const u = (t - pucks[i].rel) / 0.2; if (u > -1 && u < 1) sw = Math.max(sw, 1 - Math.abs(u)); }
    sw = smooth(sw) * (1 - turn);
    const skate = Math.sin(t * 10) ;
    const coast = 1 - fk;
    // Gretzky: skates in place (the rink scrolls), knees bob, leans into the shot; at the end coasts, turns to the camera, stick overhead
    pose.position.y = Math.abs(Math.sin(t * 5)) * 0.5 * coast + (fin > 0 && fin < 0.8 ? Math.sin(Math.min(1, fin / 0.8) * Math.PI) * 4 * Math.exp(-0.6 * fin) : 0);
    pose.rotation.y = lerp(0.95 + 0.05 * Math.sin(t * 2), -0.05, turn); pose.rotation.x = lerp(0.14 + 0.05 * sw, 0, turn); pose.rotation.z = lerp(0.03 * skate, 0, turn);
    G.position.y = GY;
    const kneeUp = turn;
    stick.rotation.set(lerp(-0.35 * sw + 0.1, -2.6 + 0.0, turn), lerp(0.55 - 1.1 * sw, 0.4, turn), lerp(0.05, -0.4, turn));
    stick.position.set(lerp(0, 8 * sc, turn), lerp(14.5 * sc, 17 * sc, turn), lerp(11 * sc, 6 * sc, turn));
    // arms hold the stick, push with the swing; at the finish the left fist goes up and the right arm hoists the stick
    aL.sh.rotation.set(lerp(-1.0 - 0.15 * sw, -0.2, turn), lerp(0.35 - 0.7 * sw, 0, turn), lerp(-0.35, 0.0 + 2.55, turn)); aL.el.rotation.set(lerp(-0.7, 0, turn), 0, lerp(0, 0, turn));
    aR.sh.rotation.set(lerp(-1.1 - 0.2 * sw, -0.5, turn), lerp(0.55 - 0.7 * sw, 0, turn), lerp(0.25, -1.9, turn)); aR.el.rotation.set(lerp(-0.6, -0.9, turn), 0, 0);
    // the rink scrolls left (skating to the right); coasts to a stop
    const dist = t < c1 ? t * 30 : c1 * 30 + 30 * (1 - Math.exp(-4 * Math.max(0, t - c1))) / 4;
    roll.position.x = -((dist % 64) + 64) % 64; crowdRoll.position.x = -(((dist * 0.35) % 64) + 64) % 64;
    // pucks
    let landed = 0, lampK = 0, rattle = 0;
    pucks.forEach((p) => {
      const u = (t - p.rel) / (p.tl - p.rel);
      if (to <= from || u < 0) { p.m.visible = false; p.tr.forEach((q) => { q.visible = false; }); return; }
      if (u < 1) { const x = lerp(P0.x, p.tp[0], u), z = lerp(P0.z, p.tp[2], u), y = lerp(P0.y, p.tp[1], u) + Math.sin(u * Math.PI) * p.peak;
        p.m.visible = true; p.m.position.set(x, y, z); p.m.rotation.set(0, u * 14, 0);
        p.tr.forEach((q, j) => { const uu = Math.max(0, u - 0.07 * (j + 1)); q.visible = u > 0.06 * (j + 1); q.position.set(lerp(P0.x, p.tp[0], uu), lerp(P0.y, p.tp[1], uu) + Math.sin(uu * Math.PI) * p.peak, lerp(P0.z, p.tp[2], uu)); q.scale.setScalar(1 - 0.35 * j); });
      } else { const w = seg(t - p.tl, 0, 0.14); p.tr.forEach((q) => { q.visible = false; }); p.m.visible = true; p.m.rotation.set(0, 14, 0);
        p.m.position.set(lerp(p.tp[0], p.pile[0], easeOutCubic(w)), lerp(p.tp[1], p.pile[1], w * w), lerp(p.tp[2], p.pile[2], w)); landed++;
        const since = t - p.tl; if (since < 0.22) { lampK = Math.max(lampK, Math.exp(-since * 9)); rattle = Math.max(rattle, Math.exp(-since * 9) * Math.sin(since * 60)); } }
    });
    goalG.position.x = NX + rattle * 0.45; goalG.rotation.z = rattle * 0.02;
    const fl = fin > 0 ? Math.max(lampK, 0.55 + 0.45 * Math.sin(fin * 22)) * (1 - smooth(seg(t, TL.outStart - 0.1, TL.outStart + 0.1))) : lampK;
    lampG.scale.setScalar(1 + 0.15 * fl); lampLight.intensity = 260 * fl; lampHalo.material.opacity = 0.85 * fl; lampHalo.scale.setScalar(0.8 + 0.5 * fl);
    // banner glow + confetti at the finish
    bGlow.material.opacity = fin > 0 ? 0.7 * Math.exp(-1.6 * fin) + 0.25 : 0.12 + 0.1 * lv; bGlow.scale.setScalar(1 + 0.05 * Math.sin(t * 6));
    confetti.forEach((c) => { const u = (fin - c.d) / 0.9; if (u < 0 || u > 1 || fin < 0) { c.m.visible = false; return; } c.m.visible = true; c.m.position.set(c.x0 + Math.sin(c.sw + u * 6) * 3, c.y0 - c.sp * u, c.z0); c.m.rotation.set(u * 9 + c.sw, u * 7, u * 5); c.m.scale.setScalar(1 - smooth(seg(u, 0.75, 1)) * 0.9); });
    halo2.material.opacity = 0.35 + 0.2 * lv + 0.3 * (fin > 0 ? Math.exp(-3 * fin) : 0); halo.material.opacity = 0.7 + 0.2 * lv;
    cones.forEach((c, i) => { c.material.opacity = 0.04 + 0.015 * Math.sin(t * 3 + i) + 0.07 * (fin > 0 ? Math.exp(-3 * fin) : 0); });
    world.position.y = lerp(-3, 0, kin) - 31;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    { const w = new THREE.Vector3(0, 30, 3); pose.localToWorld(w); burstO.copy(w); }
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 - 0.02, c1 + 0.85); const rt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (4 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && to > from; const dx = Math.cos(p.a) * r, dy = Math.sin(p.a) * r * 0.9 - tt * tt * 6;
        a.setXYZ(i, vis ? burstO.x + rt.x * dx + up.x * dy : -999, vis ? burstO.y + rt.y * dx + up.y * dy : -999, vis ? burstO.z + rt.z * dx + up.z * dy : -999); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createGretzky = createScene;
