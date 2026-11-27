// Nov 27 (Kytheros Day 18) Q1 answer animation: "Doom drops the trailer" (first-24-hour views of the final Avengers: Doomsday trailer).
// Latverian throne-room night: a giant brushed-steel Avengers "A" logo glows red behind the stage. Voxel Doctor Doom (green hooded
// cloak, riveted steel mask with eye slits, armoured gauntlets) stands left, one fist raised crackling green energy; every surge arcs
// a bolt into a big voxel phone on the right playing a YouTube-style trailer whose red progress bar fills while its view counter ticks
// up in millions with the count. On the guess the screen flashes, the "A" flares and Doom thrusts both fists up in a burst of green
// sparks. Pacing and fill are relative to the guess; the real answer is never used. Count UP from 0.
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
export const UNIT = 'MILLION VIEWS';
export const TL = { D: 3.4, inEnd: 0.2, c0: 0.3, c1: 2.45, outStart: 3.12 };
const MAXN = 5000, VW = 88;
const GR = '#2f7a2a', GRD = '#1f5a1c', GRL = '#3f9a36', ST = '#b8c0c8', STD = '#7c848e', STL = '#dfe4ea', K = '#121418';

// ---------------- models ----------------
function doomVox() {         // ~38 tall, faces +z; feet at y = 0
  const v = new Vox();
  // cloak (behind), flaring to the floor
  for (let y = 0; y <= 27; y++) { const w = 6 + Math.round((27 - y) * 0.22); for (let x = -w; x <= w; x++) { v.set(x, y, -4, (x + y) % 7 === 0 ? GRD : GR); if (Math.abs(x) >= w - 1) v.set(x, y, -3, GRD); } }
  // boots + metal legs
  v.box(-4, 0, -1, -1, 3, 2, '#2a2e34'); v.box(1, 0, -1, 4, 3, 2, '#2a2e34'); v.box(-4, 4, -1, -1, 11, 1, STD); v.box(1, 4, -1, 4, 11, 1, STD);
  for (const x of [-3, 2]) for (let y = 5; y <= 10; y += 2) v.set(x, y, 2, ST);
  // green tunic skirt
  for (let y = 9; y <= 17; y++) { const w = 5 + Math.round((17 - y) * 0.25); for (let x = -w; x <= w; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === w || z === 2 || z === -2) v.set(x, y, z, (x === 0 && z === 2) ? GRD : GR); }
  // belt with gold buckle and pouches
  v.box(-5, 17, -2, 5, 18, 2, '#5a3a1e'); v.box(-1, 17, 3, 1, 18, 3, '#e8b830'); v.box(-4, 15, 3, -3, 17, 3, '#4a2e16'); v.box(3, 15, 3, 4, 17, 3, '#4a2e16');
  // steel chest plate
  v.box(-5, 19, -2, 5, 26, 2, ST); for (let x = -4; x <= 4; x++) v.set(x, 26, 3, STL); for (const [x, y] of [[-4, 20], [4, 20], [-4, 24], [4, 24]]) v.set(x, y, 3, STD); v.box(-1, 20, 3, 1, 23, 3, STL);
  // shoulders (cloak clasps)
  v.box(-8, 24, -3, -5, 27, 2, GR); v.box(5, 24, -3, 8, 27, 2, GR); v.set(-5, 26, 3, '#e8b830'); v.set(5, 26, 3, '#e8b830');
  // hood
  v.box(-5, 27, -4, 5, 37, 2, GR); v.box(-4, 38, -3, 4, 38, 1, GR); v.box(-5, 27, 3, 5, 27, 3, GRD); v.box(-5, 28, 3, -4, 36, 4, GRL); v.box(4, 28, 3, 5, 36, 4, GRL); v.box(-3, 36, 3, 3, 37, 4, GRL);
  // steel mask
  v.box(-3, 28, 3, 3, 35, 3, ST); v.box(-3, 29, 4, 3, 34, 4, STL); v.box(-1, 30, 5, 1, 33, 5, STL);
  v.box(-3, 32, 5, -1, 32, 5, K); v.box(1, 32, 5, 3, 32, 5, K);                          // eye slits
  v.set(-2, 32, 6, '#3a1010'); v.set(2, 32, 6, '#3a1010');
  for (let x = -2; x <= 2; x += 2) v.box(x, 28, 5, x, 29, 5, K); v.box(-2, 30, 5, 2, 30, 5, STD);     // mouth grill
  for (const [x, y] of [[-3, 34], [3, 34], [-3, 29], [3, 29]]) v.set(x, y, 5, STD);       // rivets
  return v;
}
function armVox() {          // pivot at shoulder (origin), hangs down -y; gauntlet at the end
  const v = new Vox(); v.box(-1, -9, -1, 1, 0, 1, GR); v.box(-2, -15, -2, 2, -10, 2, ST); v.box(-2, -16, -2, 2, -16, 2, STL); v.box(-2, -19, -2, 2, -17, 1, STD); v.box(-1, -20, -1, 1, -20, 1, STD); return v; }
function logoVox() {         // Avengers "A" in a ring, front face +z; ring radius 18, A apex pokes out the top, arrow crossbar out the right
  const v = new Vox(); const R0 = 18, R1 = 14.6;
  const dseg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - dx * k, py - ay - dy * k); };
  const inA = (x, y) => dseg(x, y, 7, 22, -13, -14) < 3.0 || (x >= 4 && x <= 9.5 && y >= -17 && y <= 21 - (x - 4) * 0.2) || (y >= -6 && y <= -2 && x >= -7 && x <= 21) || (x >= 20 && x <= 26 && Math.abs(y + 4) <= (26 - x) * 0.9);
  for (let x = -R0 - 2; x <= 27; x++) for (let y = -R0 - 2; y <= 24; y++) {
    const r = Math.hypot(x, y); const ring = r <= R0 && r >= R1 && !(x > 9 && y > 2 && y < 16); const a = inA(x, y);
    if (ring || a) for (let z = 0; z <= 2; z++) v.set(x, y, z, z === 2 ? (a ? (y > 4 ? STL : ST) : ((x + y) % 6 === 0 ? STD : ST)) : STD);
  }
  return v;
}
function phoneVox() {        // body x -12..12, y -21..21, screen face at z = 2 (screen plane sits in front)
  const v = new Vox();
  for (let x = -12; x <= 12; x++) for (let y = -22; y <= 22; y++) { const cr = (Math.abs(x) > 10 && Math.abs(y) > 20) && Math.hypot(Math.abs(x) - 10, Math.abs(y) - 20) > 2; if (cr) continue; for (let z = -1; z <= 1; z++) v.set(x, y, z, z === 1 ? '#1a1c22' : '#2c3038'); }
  v.box(-3, 21, 2, 3, 21, 2, '#0a0a0c'); v.box(13, 8, -1, 13, 12, 0, '#3a3e48'); v.box(-13, 6, -1, -13, 9, 0, '#3a3e48');
  return v;
}
function standVox() { const v = new Vox(); v.box(-1, 0, -1, 1, 16, 1, '#3a3e48'); v.box(-7, 0, -3, 7, 1, 3, '#2a2e36'); v.box(-4, 16, -2, 4, 17, 2, '#4a4e58'); return v; }
function floorVox() { const v = new Vox(); for (let x = -60; x <= 60; x++) for (let z = -10; z <= 170; z++) { const tile = ((x >> 3) + (z >> 3)) % 2; const edge = (x & 7) === 0 || (z & 7) === 0; v.set(x, 0, z, edge ? '#1a1e1c' : tile ? '#2e3532' : '#272d2a'); } return v; }
function wallVox() {         // castle wall with pillars + green banners
  const v = new Vox();
  for (let x = -60; x <= 60; x++) for (let y = 0; y <= 80; y++) { const brick = ((y & 3) === 0) || (((x + ((y >> 2) & 1) * 4) & 7) === 0); v.set(x, y, 0, brick ? '#1a1e22' : (hash3(x, y, 1) > 0.5 ? '#2a3034' : '#262b2f')); }
  for (const px of [-46, 46]) { v.box(px - 4, 0, 1, px + 4, 80, 4, '#30363a'); for (let y = 0; y <= 80; y += 8) v.box(px - 5, y, 1, px + 5, y, 5, '#3c4246'); }
  for (const bx of [-34, 34]) { for (let x = bx - 5; x <= bx + 5; x++) for (let y = 22; y <= 60; y++) { const tip = y < 22 + (5 - Math.abs(x - bx)); if (tip) continue; v.set(x, y, 2, Math.abs(x - bx) === 5 ? '#c89a2a' : GRD); }
    v.box(bx - 6, 60, 2, bx + 6, 61, 3, '#c89a2a'); for (let y = 36; y <= 46; y++) for (let x = bx - 2; x <= bx + 2; x++) if (Math.hypot(x - bx, y - 41) < 3) v.set(x, y, 3, ST); }
  return v;
}

// YouTube-style screen, drawn into a canvas
function drawScreen(g, Wc, Hc, cnt, prog, hrs, flash) {
  g.fillStyle = '#0f0f12'; g.fillRect(0, 0, Wc, Hc);
  g.fillStyle = '#ffffff'; g.font = 'bold 14px "Press Start 2P", monospace'; g.textBaseline = 'top';
  g.fillStyle = '#ff2a2a'; g.beginPath(); g.roundRect(14, 14, 30, 21, 6); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(25, 19); g.lineTo(25, 30); g.lineTo(35, 24.5); g.fill();
  g.font = 'bold 15px "Press Start 2P", monospace'; g.fillText('ViewTube', 52, 18);
  // thumbnail: dark green cosmic + doom mask silhouette + title
  const ty = 52, th = Math.round(Wc * 9 / 16); const gr = g.createLinearGradient(0, ty, 0, ty + th); gr.addColorStop(0, '#0a2a12'); gr.addColorStop(1, '#03080a'); g.fillStyle = gr; g.fillRect(0, ty, Wc, th);
  g.fillStyle = 'rgba(80,255,110,0.18)'; for (let i = 0; i < 40; i++) g.fillRect((i * 73) % Wc, ty + (i * 41) % th, 3, 3);
  const mx = Wc * 0.5, my = ty + th * 0.42; g.fillStyle = '#2f7a2a'; g.beginPath(); g.roundRect(mx - 44, my - 50, 88, 104, 30); g.fill();
  g.fillStyle = '#b8c0c8'; g.fillRect(mx - 28, my - 34, 56, 70); g.fillStyle = '#121418'; g.fillRect(mx - 22, my - 10, 18, 6); g.fillRect(mx + 4, my - 10, 18, 6); for (let i = -1; i <= 1; i++) g.fillRect(mx + i * 10 - 2, my + 16, 4, 12);
  g.fillStyle = '#ffffff'; g.font = 'bold 13px "Press Start 2P", monospace'; g.textAlign = 'center'; g.fillText('AVENGERS', mx, ty + th - 34); g.fillStyle = '#5aff6a'; g.fillText('DOOMSDAY', mx, ty + th - 18); g.textAlign = 'left';
  // progress bar
  g.fillStyle = '#3a3a40'; g.fillRect(0, ty + th, Wc, 6); g.fillStyle = '#ff1a1a'; g.fillRect(0, ty + th, Wc * prog, 6); g.beginPath(); g.arc(Wc * prog, ty + th + 3, 7, 0, Math.PI * 2); g.fill();
  // title + views
  let y = ty + th + 22; g.fillStyle = '#ffffff'; g.font = 'bold 12px "Press Start 2P", monospace'; g.fillText('Avengers: Doomsday', 14, y); g.fillText('Final Trailer', 14, y + 18);
  y += 50; g.fillStyle = '#9aa0aa'; g.font = '11px "Press Start 2P", monospace'; g.fillText(`${hrs} hours ago`, 14, y);
  // big view counter
  y += 30; g.fillStyle = flash > 0 ? `rgba(255,${Math.round(255 - flash * 120)},${Math.round(255 - flash * 200)},1)` : '#ffffff'; g.font = 'bold 34px "Press Start 2P", monospace';
  const s = cnt.toLocaleString('en-US') + 'M'; let fs = 34; while (g.measureText(s).width > Wc - 28 && fs > 14) { fs -= 2; g.font = `bold ${fs}px "Press Start 2P", monospace`; } g.fillText(s, 14, y);
  g.fillStyle = '#9aa0aa'; g.font = 'bold 13px "Press Start 2P", monospace'; g.fillText('views', 14, y + 44);
  // like / share row
  y += 76; g.fillStyle = '#26262c'; g.beginPath(); g.roundRect(14, y, 112, 34, 17); g.fill(); g.beginPath(); g.roundRect(136, y, Wc - 150, 34, 17); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(28, y + 14, 6, 12); g.beginPath(); g.moveTo(36, y + 26); g.lineTo(36, y + 14); g.lineTo(44, y + 6); g.lineTo(48, y + 8); g.lineTo(46, y + 14); g.lineTo(56, y + 14); g.lineTo(54, y + 26); g.fill();
  g.font = '10px "Press Start 2P", monospace'; g.fillText('LIKE', 64, y + 12); g.fillText('SHARE', 150, y + 12);
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${0.55 * flash})`; g.fillRect(0, 0, Wc, Hc); }
}

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 60, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  const NS = Math.max(1, Math.min(to - from, 7)); const surgeT = Array.from({ length: NS }, (_, i) => tAt(from + (to - from) * (i + 1) / NS));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 }); disposables.push(solidMat);
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.75 }); disposables.push(metalMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, shadow = true, mat = solidMat) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2; const FL = -34;
  const wall = objOf(geoOf(wallVox(), { jitter: 0.04 }), false); wall.position.set(0, FL, -40); scene.add(wall);
  const floor = objOf(geoOf(floorVox(), { jitter: 0.03 }), false); floor.position.set(0, FL - 1, -40); scene.add(floor);
  // red halo behind the logo
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })(); disposables.push(gTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ map: gTex, color: '#ff2a1a', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.position.set(-2, 10, -34); scene.add(halo); disposables.push(halo.geometry, halo.material);
  const logo = objOf(geoOf(logoVox(), { jitter: 0.03 }), false, metalMat); logo.position.set(-2, 10, -32); logo.scale.setScalar(1.0); scene.add(logo);
  const doom = objOf(geoOf(doomVox(), { jitter: 0.04 })); doom.position.set(-21, FL, -2); doom.scale.setScalar(1.12); doom.rotation.y = 0.32; scene.add(doom);
  const armL = objOf(geoOf(armVox())), armR = objOf(geoOf(armVox())); doom.add(armL, armR); armL.position.set(-7, 25, 0); armR.position.set(7, 25, 0);
  const phone = new THREE.Group(); phone.position.set(19, -3, 2); phone.rotation.set(-0.04, -0.26, 0.03); scene.add(phone);
  const pb = objOf(geoOf(phoneVox(), { jitter: 0.02 })); pb.scale.setScalar(1.05); phone.add(pb);
  const stand = objOf(geoOf(standVox())); stand.position.set(19, FL, 0); scene.add(stand);
  const SC = document.createElement('canvas'); SC.width = 240; SC.height = 420; const sg = SC.getContext('2d');
  const scrTex = new THREE.CanvasTexture(SC); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 4; disposables.push(scrTex);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 41.1), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false })); screen.position.set(0, 0, 1.62 * 1.05 + 0.05); phone.add(screen); disposables.push(screen.geometry, screen.material);
  const scrGlow = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshBasicMaterial({ map: gTex, color: '#a8c8ff', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scrGlow.position.set(19, -3, -6); scene.add(scrGlow); disposables.push(scrGlow.geometry, scrGlow.material);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#b8d0c8', '#1a201c', 0.55));
  const key = new THREE.DirectionalLight('#fff0e0', 1.7); key.position.set(-30, 70, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, FL, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff5a40', 0.9); rim.position.set(10, 30, -60); scene.add(rim);
  const greenL = new THREE.PointLight('#5aff6a', 0, 40, 2); scene.add(greenL);
  // energy bolts (lines) + sparks
  const NB = 2, BP = 12; const boltMat = [new THREE.MeshBasicMaterial({ color: '#b8ffb0', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), new THREE.MeshBasicMaterial({ color: '#3aff4a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })]; disposables.push(...boltMat);
  const bolts = Array.from({ length: NB }, (_, j) => ({ pts: Array.from({ length: BP }, () => new THREE.Vector3()), mesh: null, j }));
  const pxPerUnit = CH / (VW / aspect);
  const orb = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ map: gTex, color: '#5aff6a', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(orb); disposables.push(orb.geometry, orb.material);
  const NSP = lite ? 24 : 44; const sp = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 2.2 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#8aff7a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3)); sp.frustumCulled = false; ov.add(sp); disposables.push(sp.geometry, sp.material);

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.16, 1).normalize(); const target = new THREE.Vector3();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0, -2 - 1 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.06 + 0.05 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const hand = new THREE.Vector3(), tgt = new THREE.Vector3(); let lastKey = '';
  function update(t) {
    place(t);
    const cf = cntAt(t), cnt = Math.round(cf); const ts = t - c1; const kf = to > from ? clamp01((cf - from) / (to - from)) : 1;
    let li = -1; for (let i = 0; i < NS; i++) if (surgeT[i] <= t) li = i; const since = li >= 0 ? t - surgeT[li] : 9;
    const win = to > 0 ? smooth(seg(t, c1, c1 + 0.35)) : 0;
    // Doom: right fist raised and pumping with each surge; left arm points at the phone; both up on the guess
    const pump = Math.exp(-10 * since) * (since < 9 ? 1 : 0);
    armL.rotation.set(0, 0, -Math.PI * (0.8 + 0.12 * win) - 0.06 * Math.sin(t * 5) + 0.15 * pump);
    armR.rotation.set(0.25, 0, Math.PI * (0.47 + 0.4 * win) - 0.04 * Math.sin(t * 4) - 0.06 * pump);
    doom.position.y = FL + 0.4 * Math.sin(t * 2.2) + win * Math.sin(Math.min(1, ts * 2) * Math.PI) * 1.5;
    // fist position (end of left arm, pointing toward the phone)
    doom.updateMatrixWorld(true); hand.set(0, -20, 0); armR.localToWorld(hand);
    orb.position.copy(hand).add(tgt.set(0, 0, 3)); const orbS = 0.6 + 0.6 * pump + 0.8 * win * Math.exp(-2 * Math.max(0, ts)) + 0.1 * Math.sin(t * 17); orb.scale.setScalar(orbS); orb.material.opacity = 0.75;
    greenL.position.copy(hand).add(tgt.set(4, 0, 8)); greenL.intensity = 60 + 260 * pump + 400 * win * Math.exp(-2 * Math.max(0, ts));
    // bolts from fist to phone at each surge
    const show = to > 0 ? Math.exp(-7 * since) * (since < 9 ? 1 : 0) : 0;
    bolts.forEach((b, j) => { const seed = (li + 1) * 7 + j * 3 + Math.floor(t * 24); tgt.set(9, -3 + (hash3(seed, 2, 1) - 0.5) * 22, 4);
      for (let i = 0; i < BP; i++) { const k = i / (BP - 1); const e = (i === 0 || i === BP - 1) ? 0 : 1; b.pts[i].set(hand.x + (tgt.x - hand.x) * k + e * (hash3(seed, i, 5) - 0.5) * 4, hand.y + (tgt.y - hand.y) * k + e * (hash3(seed, i, 9) - 0.5) * 5 + Math.sin(k * Math.PI) * 3, 8); }
      const op = Math.max(show, win * Math.exp(-3 * Math.max(0, ts))) * (j === 0 ? 1 : 0.7);
      if (b.mesh) { b.mesh.geometry.dispose(); scene.remove(b.mesh); b.mesh = null; }
      if (op > 0.02) { const crv = new THREE.CatmullRomCurve3(b.pts, false, 'catmullrom', 0.1); const core = new THREE.Mesh(new THREE.TubeGeometry(crv, 40, 0.35, 4, false), boltMat[0]); const glow = new THREE.Mesh(new THREE.TubeGeometry(crv, 40, 1.1, 5, false), boltMat[1]);
        b.mesh = new THREE.Group(); b.mesh.add(core, glow); b.mesh.geometry = { dispose: () => { core.geometry.dispose(); glow.geometry.dispose(); } }; scene.add(b.mesh); }
      boltMat[0].opacity = Math.max(show, win * Math.exp(-3 * Math.max(0, ts))); boltMat[1].opacity = boltMat[0].opacity * 0.6; });
    // the phone: bounces on each surge, screen updates
    const bump = Math.exp(-12 * since) * (since < 9 ? 1 : 0);
    phone.position.set(19, -3 + bump * 1.2 + Math.sin(t * 1.7) * 0.4, 2); phone.rotation.z = 0.03 + 0.03 * bump;
    const flash = ts > 0 ? Math.exp(-3.5 * ts) : 0;
    const hrs = Math.max(1, Math.round(24 * kf)); const key2 = `${cnt}|${hrs}|${Math.round(kf * 60)}|${Math.round(flash * 12)}`;
    if (key2 !== lastKey) { lastKey = key2; drawScreen(sg, SC.width, SC.height, Math.min(to, Math.max(from, cnt)), Math.max(0.02, kf), hrs, flash); scrTex.needsUpdate = true; }
    scrGlow.material.opacity = 0.22 + 0.4 * flash + 0.15 * bump;
    // logo flare
    halo.material.opacity = 0.45 + 0.25 * kf + 0.6 * flash; halo.scale.setScalar(1 + 0.25 * flash);
    logo.rotation.y = 0.12 * Math.sin(t * 0.9); logo.scale.setScalar(1 + 0.08 * flash);
    // sparks on the guess
    { const a = sp.geometry.attributes.position; for (let i = 0; i < NSP; i++) { const ang = i * 2.399 + t * 0.5, r = 3 + 30 * clamp01(ts * 1.3) * (0.3 + 0.7 * hash3(i, 1, 1)); a.setXYZ(i, hand.x + Math.cos(ang) * r, hand.y + Math.sin(ang) * r * 0.9 - 12 * clamp01(ts) ** 2, 40); } a.needsUpdate = true; sp.material.opacity = ts > 0 ? 0.95 * Math.exp(-1.3 * ts) : 0; }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { bolts.forEach((b) => b.mesh?.geometry.dispose()); scene.traverse((o) => { if (o.isMesh && o.geometry?.dispose) { o.geometry.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
