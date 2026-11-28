// Nov 27 (Kytheros Day 18) Q1 answer animation: "Going, going, gone!" (record auction price of a used, complete 1985 Super Mario Bros.).
// An auction room: crimson damask walls with gold frames, a spotlit pedestal holding the complete-in-box game (black NES box with the
// Super Mario Bros. art, grey cartridge, manual), the auctioneer's lectern and gavel, and a row of bidders whose paddles shoot up as the
// bids climb. Voxel Mario (red cap with the M, mustache, blue overalls, white gloves) hops on the stage and punches a ? block that pops a
// coin with every bid. The count is the price in thousands of dollars; when it lands on the guess the gavel slams, Mario does his jump
// pose and coins burst over the box. Bids are paced relative to the guess. Count UP from 0. The real answer is never used.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'THOUSAND $';
export const TL = { D: 3.4, inEnd: 0.2, c0: 0.3, c1: 2.45, outStart: 3.12 };
const MAXN = 5000, VW = 88;
const GOLD = '#ffc21a', GOLDD = '#c98a0e';

// ---------------- models ----------------
const rows = (v, pat, pal, x0, y0, z) => pat.forEach((r, k) => [...r].forEach((ch, i) => { if (ch !== '.' && pal[ch]) v.set(x0 + i, y0 - k, z, pal[ch]); }));
function marioVox() {        // ~13 tall, facing the viewer (+z) turned a little to +x; feet at y = 0, centred on x = 0
  const v = new Vox(); const R = '#e0221c', RD = '#b0160f', B = '#2a56d8', BD = '#1d3fa8', SK = '#ffc79a', SKD = '#e8a878', BR = '#6a3a1a', HAIR = '#3a2010', MU = '#1e1208', W = '#ffffff', Y = '#ffd23f';
  v.box(-3, 0, -1, -1, 1, 2, BR); v.box(1, 0, -1, 3, 1, 2, BR); v.set(-3, 0, 3, BR); v.set(3, 0, 3, BR);           // shoes
  v.box(-3, 2, -1, -1, 4, 1, B); v.box(1, 2, -1, 3, 4, 1, B);                                                      // legs
  v.box(-3, 5, -1, 3, 7, 1, B); v.box(-3, 8, -1, 3, 9, 1, R); v.box(-2, 8, 2, -2, 9, 2, B); v.box(2, 8, 2, 2, 9, 2, B); v.set(-2, 7, 2, Y); v.set(2, 7, 2, Y);   // overalls, shirt, straps, buttons
  v.box(-3, 5, 2, 3, 7, 2, B); v.box(-1, 8, 2, 1, 9, 2, R);
  v.box(-5, 7, -1, -4, 9, 1, R); v.box(4, 7, -1, 5, 9, 1, R); v.box(-5, 5, -1, -4, 6, 1, W); v.box(4, 5, -1, 5, 6, 1, W);     // arms + gloves
  v.box(-3, 10, -2, 3, 15, 2, SK);                                                                                // head
  v.box(-3, 12, -2, -3, 14, 0, HAIR); v.box(3, 12, -2, 3, 14, 0, HAIR); v.box(-3, 10, -2, 3, 13, -2, HAIR);      // sideburns + back hair
  v.box(-1, 11, 3, 1, 12, 4, SK); v.set(0, 12, 5, SKD);                                                           // big nose
  v.box(-3, 10, 3, 3, 10, 3, MU); v.box(-2, 11, 3, -2, 11, 3, MU); v.box(2, 11, 3, 2, 11, 3, MU); v.set(-1, 10, 4, MU); v.set(1, 10, 4, MU);   // mustache
  v.set(-2, 13, 3, '#2a3a8a'); v.set(2, 13, 3, '#2a3a8a'); v.set(-2, 14, 3, W); v.set(2, 14, 3, W);               // eyes
  v.box(-4, 16, -3, 4, 18, 3, R); v.box(-3, 19, -2, 3, 19, 2, R); v.box(-4, 15, 3, 4, 15, 6, RD); v.box(-3, 16, 3, 3, 18, 3, R);                 // cap + brim
  v.box(-2, 15, 4, 2, 18, 4, W); v.box(-1, 19, 3, 1, 19, 3, W);                                                  // white badge
  rows(v, ['m...m', 'mm.mm', 'm.m.m', 'm...m'], { m: R }, -2, 18, 5);                                             // the "M"
  return v;
}
function boxVox() {          // NES black box (front at +z): x 0..11, y 0..15
  const v = new Vox(); const K = '#141418', GR = '#2c2c34';
  for (let x = 0; x <= 11; x++) for (let y = 0; y <= 15; y++) for (let z = 0; z <= 2; z++) v.set(x, y, z, (z === 2 && (x % 3 === 0 || y % 3 === 0)) ? GR : K);
  for (let x = 1; x <= 10; x++) for (let y = 6; y <= 13; y++) v.set(x, y, 3, y < 8 ? '#c87a3a' : '#6cb4ff');                       // art window: sky + bricks
  for (let x = 1; x <= 10; x++) v.set(x, 6, 3, '#a85a28');
  rows(v, ['..rrr.', '.rrrrr', '.sss..', 'sssss.', '.bbb..', 'brrb..', '.b.b..'], { r: '#e0221c', s: '#ffc79a', b: '#2a56d8' }, 3, 13, 4);          // tiny Mario on the art
  v.set(9, 12, 4, '#ffd23f'); v.set(9, 11, 4, '#ffd23f');                                                                            // ? block
  for (let x = 1; x <= 10; x++) for (let y = 2; y <= 4; y++) v.set(x, y, 3, y === 3 && x > 1 && x < 10 ? '#ffffff' : '#e0221c');     // red title band
  v.box(1, 14, 3, 4, 14, 3, '#9aa0aa');                                                                                              // NES "seal" strip
  return v;
}
function cartVox() { const v = new Vox(); v.box(0, 0, 0, 7, 9, 1, '#8a8a92'); v.box(0, 9, 0, 7, 9, 1, '#6e6e76'); for (let x = 1; x <= 6; x++) for (let y = 3; y <= 7; y++) v.set(x, y, 2, y > 5 ? '#6cb4ff' : '#e0221c'); v.box(2, 0, 2, 5, 1, 2, '#5a5a62'); return v; }
function manualVox() { const v = new Vox(); v.box(0, 0, 0, 6, 0, 8, '#e8e2d0'); v.box(1, 1, 1, 5, 1, 4, '#e0221c'); v.box(1, 1, 5, 5, 1, 7, '#6cb4ff'); return v; }
function qblockVox() { const v = new Vox(); const Y = '#ffb21f', YD = '#c8800a'; for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) for (let z = 0; z < 6; z++) v.set(x, y, z, (x === 0 || x === 5 || y === 0 || y === 5) && (z === 0 || z === 5) ? YD : Y);
  rows(v, ['.ww.', 'w..w', '..w.', '.w..', '....', '.w..'], { w: '#ffffff' }, 1, 5, 6); for (const [x, y] of [[0, 0], [5, 0], [0, 5], [5, 5]]) v.set(x, y, 6, '#8a4a10'); return v; }
function coinVox() { const v = new Vox(); for (let x = -2; x <= 2; x++) for (let y = -3; y <= 3; y++) if ((x / 2.4) ** 2 + (y / 3.4) ** 2 <= 1) v.set(x, y, 0, Math.abs(x) === 0 && Math.abs(y) < 2 ? GOLDD : GOLD); return v; }
function gavelVox() { const v = new Vox(); v.box(-4, 0, -2, 4, 3, 1, '#7a4220'); v.box(-5, 0, -2, -5, 3, 1, GOLD); v.box(5, 0, -2, 5, 3, 1, GOLD); v.box(-1, -12, -1, 0, -1, 0, '#9a5a2a'); return v; }   // head at origin, handle down
function roomVox() {         // back wall (z 0 front face) with damask, frames, wainscot; x -60..60, y 0..70
  const v = new Vox();
  for (let x = -60; x <= 60; x++) for (let y = 0; y <= 74; y++) { let c = (Math.abs(((x + 60) % 8) - 4) + Math.abs((y % 10) - 5)) < 3 ? '#a8203a' : '#8c1830'; if (y < 14) c = (x % 6 === 0) ? '#4a2614' : y === 13 ? '#c08a3a' : '#6a3a1e'; if (y === 14) c = GOLDD; v.set(x, y, 0, c); v.set(x, y, -1, '#3a0a14'); }
  const frame = (x0, y0, w, h, art) => { for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) { const e = x === x0 || x === x0 + w - 1 || y === y0 || y === y0 + h - 1; v.set(x, y, 1, e ? GOLD : art(x - x0, y - y0)); if (e) v.set(x, y, 2, (x + y) % 2 ? GOLD : GOLDD); } };
  frame(-50, 30, 14, 18, (x, y) => y < 6 ? '#3a8a3a' : (Math.hypot(x - 7, y - 11) < 4 ? '#ffd23f' : '#6cb4ff'));                // landscape with a sun
  frame(34, 32, 16, 14, (x, y) => (x > 3 && x < 12 && y > 2 && y < 11) ? ((x + y) % 2 ? '#c87a3a' : '#a85a28') : '#2a2a3a');    // brick still life
  return v;
}
function floorVox() { const v = new Vox(); for (let x = -60; x <= 60; x++) for (let z = 31; z <= 90; z++) v.set(x, -9, z, (x + z) % 2 ? '#3a1420' : '#44182a'); for (let x = -60; x <= 60; x++) for (let z = -2; z <= 30; z++) v.set(x, 0, z, ((x >> 2) + (z >> 1)) % 2 ? '#8a5a32' : '#9c6a3a'); for (let x = -60; x <= 60; x++) { v.set(x, 0, 30, '#5a3a20'); for (let y = -8; y < 0; y++) v.set(x, y, 30, '#6a3a1e'); } return v; }
function pedestalVox() { const v = new Vox(); for (let x = 0; x <= 13; x++) for (let z = 0; z <= 9; z++) for (let y = 0; y <= 14; y++) { const edge = y === 14 || y === 0; if (!edge && (x === 0 || x === 13 || z === 0 || z === 9) === false) continue; v.set(x, y, z, edge ? '#e8e0d0' : (x + y) % 9 === 0 ? '#d8d0c0' : '#f4efe4'); } return v; }
function lecternVox() { const v = new Vox(); for (let x = 0; x <= 9; x++) for (let y = 0; y <= 16; y++) for (let z = 0; z <= 6; z++) { if (y < 15 && x > 0 && x < 9 && z > 0 && z < 6) continue; v.set(x, y, z, y >= 15 ? '#4a2614' : (x === 4 || x === 5) && z === 6 && y > 4 && y < 12 ? GOLD : '#6a3a1e'); } v.box(1, 17, 1, 3, 17, 3, '#3a1e0e'); return v; }
function bidderVox(seed) {   // seen from behind: shoulders + head, ~10 tall
  const v = new Vox(); const SH = ['#2a2f44', '#4a3a5a', '#3a4a3a', '#5a2a2a', '#2a3a5a'][seed % 5], HR = ['#2a1a10', '#6a4a2a', '#c8a060', '#1a1a1a', '#8a8a8a'][(seed * 3) % 5];
  for (let x = -4; x <= 4; x++) for (let y = 0; y <= 5; y++) for (let z = -2; z <= 1; z++) if (Math.abs(x) <= 4 - (y > 3 ? y - 3 : 0)) v.set(x, y, z, SH);
  v.box(-2, 6, -2, 2, 10, 1, '#f0b98a'); v.box(-2, 7, -2, 2, 10, 1, HR); v.box(-2, 11, -1, 2, 11, 0, HR); return v; }
function paddleVox(n) { const v = new Vox(); v.box(0, -7, 0, 0, 0, 0, '#7a4a26'); for (let x = -4; x <= 4; x++) for (let y = 1; y <= 9; y++) if (Math.hypot(x, (y - 5) * 0.85) <= 4.4) v.set(x, y, 0, '#f6f2ea');
  const col = ['#e0221c', '#2a56d8', '#3fae3a', '#ffb21f'][n % 4]; for (let x = -4; x <= 4; x++) for (let y = 1; y <= 9; y++) { const r = Math.hypot(x, (y - 5) * 0.85); if (r <= 4.4 && r > 3.2) v.set(x, y, 1, col); } v.box(-1, 4, 1, 1, 6, 1, col); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 60, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  const NB = Math.max(1, Math.min(to - from, 9)); const bidT = Array.from({ length: NB }, (_, i) => tAt(from + (to - from) * (i + 1) / NB));   // bid moments

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2; const FL = -26;
  const room = objOf(geoOf(roomVox(), { jitter: 0.04 }), false); room.position.set(0, FL, -24); scene.add(room);
  const floor = objOf(geoOf(floorVox(), { jitter: 0.03 }), false); floor.position.set(0, FL, -24); scene.add(floor);
  const ped = objOf(geoOf(pedestalVox())); ped.position.set(-1, FL + 1, -12); ped.scale.set(1.5, 1.0, 1.3); scene.add(ped);
  const box = objOf(geoOf(boxVox(), { jitter: 0.03 })); box.position.set(1, FL + 16, -9); box.scale.setScalar(1.55); box.rotation.y = -0.1; scene.add(box);
  const cart = objOf(geoOf(cartVox(), { jitter: 0.03 })); cart.position.set(14, FL + 16, -1); cart.scale.setScalar(1.3); cart.rotation.set(-0.12, -0.35, 0); scene.add(cart);
  const man = objOf(geoOf(manualVox(), { jitter: 0.03 })); man.position.set(-6, FL + 16, -3); man.scale.setScalar(1.3); man.rotation.y = 0.35; scene.add(man);
  const lect = objOf(geoOf(lecternVox())); lect.position.set(26, FL + 1, -14); scene.add(lect);
  const block = objOf(geoOf(lecternVox().size ? (() => { const v = new Vox(); v.box(0, 0, 0, 4, 1, 3, '#3a1e0e'); return v; })() : null)); block.position.set(27, FL + 18, -11); scene.add(block);
  const gavel = objOf(geoOf(gavelVox())); scene.add(gavel);
  const mario = objOf(geoOf(marioVox(), { jitter: 0.04 })); mario.scale.setScalar(1.45); scene.add(mario);
  const qb = objOf(geoOf(qblockVox(), { jitter: 0.03 })); qb.scale.setScalar(1.15); scene.add(qb);
  const coinG = geoOf(coinVox(), { jitter: 0.02 }); const NCN = 22; const coins = new THREE.InstancedMesh(coinG.solid, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6, emissive: '#5a3a00', emissiveIntensity: 0.6 }), NCN); coins.frustumCulled = false; scene.add(coins); disposables.push(coins.material);
  // bidders + paddles in the foreground
  const NBD = 7; const bidders = Array.from({ length: NBD }, (_, i) => { const b = objOf(geoOf(bidderVox(i + 2), { jitter: 0.05 })); b.position.set(-36 + i * 12 + (i % 2) * 2, FL - 6, 30 + (i % 2) * 3); b.scale.setScalar(1.25); scene.add(b);
    const p = objOf(geoOf(paddleVox(i))); p.scale.setScalar(1.25); scene.add(p); return { b, p, x: -36 + i * 12 + (i % 2) * 2 + 4, z: 31 + (i % 2) * 3 }; });

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#ffe6d0', '#4a2a20', 0.8));
  const key = new THREE.DirectionalLight('#fff0dc', 1.6); key.position.set(30, 90, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, FL, 0); scene.add(key, key.target);
  const spot = new THREE.SpotLight('#fff4d8', 9000, 160, 0.32, 0.6, 1.6); spot.position.set(6, FL + 80, 10); spot.target.position.set(7, FL + 16, -6); scene.add(spot, spot.target);
  // spotlight cone (additive) over the box
  const coneTex = (() => { const w = 32, h = 64, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs((x + 0.5) / w - 0.5) * 2, vv = y / h; const a = Math.max(0, 1 - u / (0.35 + 0.65 * (1 - vv))) * (0.35 + 0.65 * (1 - vv)); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a * a); } const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; return t; })(); disposables.push(coneTex);
  const cone = new THREE.Mesh(new THREE.PlaneGeometry(30, 70), new THREE.MeshBasicMaterial({ map: coneTex, color: '#fff2c8', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); cone.position.set(7, FL + 50, -12); scene.add(cone); disposables.push(cone.geometry, cone.material);
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const NSP = lite ? 20 : 34; const sp = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 2.4 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff2b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3)); sp.frustumCulled = false; ov.add(sp); disposables.push(sp.geometry, sp.material);

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.3, 1).normalize(); const target = new THREE.Vector3();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0.5 + 1 * k, -2 - 1 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.12 + 0.05 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const O = new THREE.Object3D(); const MX = -24, QX = -24, QY = FL + 42;
  function update(t) {
    place(t);
    const cf = cntAt(t), cnt = Math.round(cf); const ts = t - c1;
    // last bid and time since it
    let li = -1; for (let i = 0; i < NB; i++) if (bidT[i] <= t) li = i; const since = li >= 0 ? t - bidT[li] : 9;
    // Mario: a hop that peaks at each bid (punching the ? block), then his big jump on SOLD
    let hop = 0; for (let i = 0; i < NB; i++) { const d = t - (bidT[i] - 0.16); if (d > 0 && d < 0.32) hop = Math.max(hop, Math.sin(d / 0.32 * Math.PI)); }
    const big = to > 0 ? seg(t, c1 + 0.08, c1 + 0.62) : 0; const jump = Math.sin(big * Math.PI);
    mario.position.set(MX + 1.5 * Math.sin(t * 1.3), FL + 1 + hop * 6.5 + jump * 11, -2); mario.rotation.set(0, 0.35 + 0.1 * Math.sin(t * 2), (big > 0 && big < 1 ? -0.15 : 0));
    // ? block bumps when hit
    const bump = Math.exp(-14 * since) * (since < 9 ? 1 : 0); qb.position.set(QX - 3.4, QY + bump * 1.6, -5.4);
    // coins: one pops from the block per bid; burst over the box on SOLD
    for (let i = 0; i < NCN; i++) { O.rotation.set(0, t * 9 + i, 0); O.scale.setScalar(0); O.position.set(0, -999, 0);
      if (i < NB) { const d = t - bidT[i]; if (d > 0 && d < 0.55) { const k = d / 0.55; O.position.set(QX, QY + 8 + 14 * Math.sin(k * Math.PI * 0.8), -2.5); O.scale.setScalar(1.1 * (1 - k * 0.3)); } }
      else if (i >= 10 && to > 0) { const d = t - c1 - 0.05; if (d > 0) { const j = i - 10, a = -Math.PI / 2 + (j / 11 - 0.5) * 2.4 + Math.PI, sp2 = 26 + 10 * hash3(j, 1, 2); const k = Math.min(d, 1.1);
        const ang = (j / 11 - 0.5) * 2.6; O.position.set(10 + Math.sin(ang) * 30 * k, FL + 40 + 34 * k * Math.cos(ang) - 30 * k * k, 6); O.scale.setScalar(1.1); } }
      O.updateMatrix(); coins.setMatrixAt(i, O.matrix); }
    coins.instanceMatrix.needsUpdate = true;
    // bidders: a paddle shoots up on each bid (cycling through the room), others drift down
    bidders.forEach((b, j) => { let up = 0; for (let i = 0; i < NB; i++) if ((i * 3 + 1) % NBD === j) { const d = t - (bidT[i] - 0.12); if (d > 0) up = Math.max(up, d < 0.18 ? d / 0.18 : Math.max(0, 1 - (d - 0.18) / 0.9)); }
      if (big > 0) up = Math.max(up, 0.3 + 0.7 * Math.sin(Math.min(1, (t - c1) * 3) * Math.PI / 2) * (j % 2 ? 1 : 0.6));
      b.b.position.y = FL - 6 + Math.abs(Math.sin(t * 3 + j)) * 0.3 + up * 0.8; b.p.position.set(b.x, FL - 2 + up * 12, b.z + 1); b.p.rotation.z = 0.25 * Math.sin(t * 4 + j) * up - 0.15; });
    // gavel: taps with each bid, slams on SOLD
    const slam = to > 0 ? seg(t, c1 - 0.12, c1) : 0; const rebound = ts > 0 ? Math.exp(-7 * ts) * Math.abs(Math.sin(ts * 18)) : 0;
    const tap = Math.exp(-16 * since) * 0.35; const lift = (1 - slam) * (0.25 + 0.35 * smooth(seg(t, c1 - 0.6, c1 - 0.12))) + rebound * 0.4;
    gavel.position.set(33, FL + 20.5, -9); gavel.rotation.set(0, 0, 0.6 + lift * 1.4 - tap);
    // sparkles over the box after SOLD
    { const a = sp.geometry.attributes.position; for (let i = 0; i < NSP; i++) { const ang = i * 2.399 + t, r = 6 + 14 * clamp01(ts * 1.5) * (0.4 + 0.6 * hash3(i, 1, 1)); a.setXYZ(i, 8 + Math.cos(ang) * r, FL + 24 + Math.sin(ang) * r * 0.8, 6); } a.needsUpdate = true; sp.material.opacity = ts > 0 ? 0.9 * Math.exp(-1.2 * ts) : 0.15; }
    cone.material.opacity = 0.18 + 0.15 * (ts > 0 ? Math.exp(-2 * ts) : 0);
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); coins.dispose?.(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
