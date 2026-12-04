// Dec 5 (Kytheros Day 26) Q5 answer animation: "Stars on the Brazilian flag" (How many stars are on the flag of Brazil?).
// A big voxel Brazilian flag (green field, yellow rhombus, blue globe, white band) waves from a gold-topped pole in front of the sky,
// two fans in yellow jerseys and a palm below. The count is stars: they pop onto the blue globe one by one, bright white, the
// camera drifts in on the globe, and when the count lands every star twinkles and the flag snaps in a big flutter while the fans jump.
// The globe is filled by the GUESS alone (the first 27 slots follow a southern-sky layout, extra slots scatter, 90 drawn max) so nothing hints at the real total.
// Count UP from 0; plays for any guess (drawing capped, on-screen number runs to the guess, k/M/B/T ticks via FORMAT).
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';
import { person, palm } from './models.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const UNIT = 'STARS';
export const UNIT1 = 'STAR';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 92, MAXS = 90;

// ---- flag geometry (voxels): 10:7 ratio, rhombus corners 1.7 modules from the edges, globe radius 3.5 modules ----
const FW = 100, FH = 70, UM = FW / 20;                 // one "module" = 3.6 voxels
const HX = 8.3 * UM, HY = 5.3 * UM, GR = 3.5 * UM;    // rhombus half-width/height, globe radius
const STRIP = 2, NSTRIP = FW / STRIP;
const GREEN = '#0b9a3c', YELLOW = '#fedf16', BLUE = '#14378f', BLUE2 = '#2149b5', WHITE = '#e4e8f0';
// the white band: an arch rising to the right across the globe (disk coords -1..1, y up)
const bandY = (x) => -0.30 + 0.42 * (x + 1) - 0.22 * (x * x) + 0.1;
const BAND_HALF = 0.115;
// 27 slots in the disk: 8 above the band, 19 below (southern-cross cluster right, scorpion arc left); first 8 are "big" stars
const SLOTS = [
  [0.52, -0.18, 1], [0.52, -0.80, 1], [0.20, -0.52, 1], [0.80, -0.50, 1], [0.54, -0.50, 0],       // cross + its small star
  [-0.62, 0.55, 1], [-0.20, 0.64, 1], [0.15, 0.80, 1],
  [-0.80, 0.24, 0], [-0.50, 0.22, 0], [0.42, 0.60, 0], [0.74, 0.40, 0], [-0.38, 0.86, 0],
  [-0.82, -0.30, 0], [-0.62, -0.55, 0], [-0.44, -0.76, 0], [-0.20, -0.88, 0], [0.0, -0.84, 0],
  [-0.34, -0.40, 0], [-0.10, -0.62, 0], [-0.02, -0.34, 0], [0.30, -0.28, 0], [0.30, -0.80, 0], [-0.56, -0.10, 0], [0.9, -0.1, 0], [-0.9, -0.12, 0], [0.74, -0.12, 0],
].map(([x, y, b]) => ({ x, y, big: !!b }));
const notBand = (x, y) => Math.abs(y - bandY(x)) > BAND_HALF + 0.09;
const slotCache = [];
function slotFor(i) {
  while (slotCache.length <= i) { const n = slotCache.length; let pick = null;
    if (n < SLOTS.length && notBand(SLOTS[n].x, SLOTS[n].y)) pick = SLOTS[n];
    else for (let k = 0; k < 300 && !pick; k++) { const a = hash3(n, k, 5) * Math.PI * 2, r = 0.15 + 0.78 * Math.sqrt(hash3(n, k, 9)); const x = Math.cos(a) * r, y = Math.sin(a) * r; const md = k < 150 ? 0.2 : k < 250 ? 0.14 : 0.0;
      if (notBand(x, y) && slotCache.every((q) => Math.hypot(q.x - x, q.y - y) >= md)) pick = { x, y, big: false }; }
    slotCache.push(pick || { x: 0, y: -0.9, big: false }); }
  return slotCache[i];
}
const STAR5 = ['00100', '00100', '11111', '01110', '11011'].map((r) => r.split('').map(Number));  // chunky 5x5 star (y down)
function starVox(big) {
  const v = new Vox();
  if (big) STAR5.forEach((row, ry) => row.forEach((c, rx) => { if (c) v.set(rx - 2, 2 - ry, 0, '#ffffff', true); }));
  else { v.set(0, 0, 0, '#ffffff', true); v.set(1, 0, 0, '#ffffff', true); v.set(-1, 0, 0, '#ffffff', true); v.set(0, 1, 0, '#ffffff', true); v.set(0, -1, 0, '#ffffff', true); }
  return v;
}
function flagStrip(k) {                 // columns [k*STRIP, (k+1)*STRIP), x from -FW/2, y from -FH/2, 2 thick (z 0 front -1 back)
  const v = new Vox();
  for (let c = 0; c < STRIP; c++) { const px = k * STRIP + c; const x = px + 0.5 - FW / 2;
    for (let py = 0; py < FH; py++) { const y = py + 0.5 - FH / 2; const dx = x / HX, dy = y / HY; let col = GREEN;
      if (Math.abs(dx) + Math.abs(dy) <= 1) col = YELLOW;
      const gx = x / GR, gy = y / GR;
      if (gx * gx + gy * gy <= 1) { col = gy > 0.55 ? BLUE2 : BLUE; if (Math.abs(gy - bandY(gx)) <= BAND_HALF) col = ((px + py) % 6 === 0 && Math.abs(gy - bandY(gx)) < BAND_HALF - 0.05) ? '#2a6a3a' : WHITE; }
      v.set(px - k * STRIP, py, 0, col); v.set(px - k * STRIP, py, -1, col === YELLOW ? '#c9ae0c' : col === GREEN ? '#087530' : col === WHITE ? '#d9d9cf' : '#0e2a6c'); } }
  return v;
}
function poleVox() { const v = new Vox(); for (let y = 0; y < 100; y++) { v.set(0, y, 0, y % 4 < 2 ? '#d9d9d2' : '#bdbdb4'); v.set(1, y, 0, '#8e8e86'); } for (let x = -1; x <= 2; x++) for (let z = -1; z <= 1; z++) for (let y = 100; y < 103; y++) if (Math.abs(x - 0.5) + Math.abs(z) <= 2.2) v.set(x, y, z, y === 102 ? '#ffe680' : '#e6b422'); return v; }
function moundVox() { const v = new Vox(); const R = 62; for (let x = -R; x <= R; x++) for (let z = -22; z <= 22; z++) { const e = (x / R) ** 2 + (z / 22) ** 2; if (e > 1) continue; const h = 1 + Math.floor((1 - e) * 2.2); v.box(x, -2, z, x, h - 1, z, '#5a3a1e'); v.set(x, h, z, hash3(x, 0, z) > 0.8 ? '#4fb34a' : '#3c9a3c'); if (hash3(x, 3, z) > 0.96) v.set(x, h + 1, z, '#7bd35a'); } return v; }
function ballVox() { const v = new Vox(); const r = 2.6; for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (x * x + y * y + z * z <= r * r) v.set(x, y, z, (x + y * 2 + z * 3 + 30) % 5 === 0 ? '#222' : '#f4f4f0'); return v; }
function fanVox(shirt, skin) { const v = person({ shirt, pants: '#1a3a9a', skin }); v.set(-1, 5, 1, skin); v.set(-1, 6, 1, skin); v.set(3, 5, 1, skin); v.set(3, 6, 1, skin); v.set(-1, 4, 1, shirt); v.set(3, 4, 1, shirt); v.set(-1, 3, 1, null); v.set(3, 3, 1, null); v.set(-1, 3, 0, null); v.set(3, 3, 0, null); return v; }

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 27, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const eAt = (t) => easeOutCubic(seg(t, c0, c1));
  const cntAt = (t) => from + (to - from) * eAt(t);
  const M = Math.max(0, Math.min(to, MAXS));       // stars drawn: the guess only
  const tAppear = (i) => { const target = to * (i + 1) / Math.max(1, M); if (to <= from) return c0; const e = (target - from) / (to - from); if (e <= 0) return c0 - 0.05; return c0 + (1 - (1 - Math.min(1, e)) ** (1 / 3)) * (c1 - c0); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0, side: THREE.DoubleSide }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const root = new THREE.Group(); scene.add(root);
  const FY = 40;                                                    // flag centre height above ground
  const mound = objOf(geoOf(moundVox(), { sky: lite ? 0 : 0.3 })); mound.position.set(0, -2, 0); root.add(mound);
  const pole = objOf(geoOf(poleVox())); pole.position.set(-FW / 2 - 1, 1, 0); root.add(pole);
  const flag = new THREE.Group(); flag.position.set(0, FY, 0); root.add(flag);
  const strips = Array.from({ length: NSTRIP }, (_, k) => { const o = objOf(geoOf(flagStrip(k), { sky: lite ? 0 : 0.15 })); const x0 = k * STRIP - FW / 2; o.userData.x0 = x0; o.position.set(x0, -FH / 2, 0); flag.add(o); return o; });
  // wave: amplitude grows away from the pole; `flap` is the big snap at the landing
  const tLand = c1 + 0.06;
  const zAt = (x, t) => { const u = (x + FW / 2) / FW; const flap = 1 + 1.9 * Math.exp(-3.2 * Math.max(0, t - tLand)) * (t > tLand ? 1 : 0); return flap * 6.5 * u * Math.sin(u * 7.2 - t * 8.5) + 1.4 * u * Math.sin(u * 13 - t * 13); };
  const yAt = (x, t) => { const u = (x + FW / 2) / FW; return -1.2 * u * u * (1 + Math.sin(u * 7.2 - t * 8.5)); };

  // stars: each its own small object riding the waving cloth (shared geometry per kind)
  const gBig = geoOf(starVox(true), { jitter: 0.01 }), gSmall = geoOf(starVox(false), { jitter: 0.01 });
  const stars = Array.from({ length: M }, (_, i) => { const s = slotFor(i); const o = new THREE.Group(); const g = s.big ? gBig : gSmall; if (g.glow) o.add(new THREE.Mesh(g.glow, glowMat)); o.visible = false;
    const lx = s.x * GR, ly = s.y * GR; flag.add(o); return { o, lx, ly, t: tAppear(i), big: s.big, i }; });

  // base: palm, two fans, football
  const palmO = objOf(geoOf(palm(16, 5, 1))); palmO.position.set(FW / 2 + 16, 1, -4); palmO.scale.setScalar(1.25); root.add(palmO);
  const palmL = objOf(geoOf(palm(12, 9, -1))); palmL.position.set(-FW / 2 - 12, 1, -6); palmL.scale.setScalar(1.1); root.add(palmL);
  const fans = [['#fedf16', '#c48a58', -34], ['#fedf16', '#f1c27d', 30]].map(([sh, sk, x]) => { const o = objOf(geoOf(fanVox(sh, sk))); o.scale.setScalar(2.6); o.position.set(x, 1, 14); root.add(o); return { o, x, ph: x }; });
  const ball = objOf(geoOf(ballVox(), { jitter: 0.02 })); ball.position.set(-4, 3, 18); root.add(ball);

  // sparkles
  const gTex = (() => { const m = 32, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.5; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const tx = new THREE.DataTexture(d, m, m); tx.needsUpdate = true; return tx; })(); disposables.push(gTex);
  const ov = new THREE.Scene();
  const pxPerUnit = CH / (VW / aspect); const NSP = lite ? 36 : 72;
  const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3));
  const spM = new THREE.PointsMaterial({ size: 2.2 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff3b8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); const sparks = new THREE.Points(spG, spM); sparks.frustumCulled = false; ov.add(sparks); disposables.push(spG, spM);
  const spD = Array.from({ length: NSP }, (_, i) => ({ a: hash3(i, 1, 8) * Math.PI * 2, v: 10 + hash3(i, 2, 8) * 34, h: 4 + hash3(i, 3, 8) * 14 }));

  // light
  scene.add(new THREE.HemisphereLight('#bcd4ff', '#3a3a24', 1.0));
  const key = new THREE.DirectionalLight('#fff0d0', 3.0); key.position.set(-70, 60, 55); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -30, near: 1, far: 320 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8fb8ff', 0.7); rim.position.set(50, 30, -40); scene.add(rim);

  // camera: slightly above, from the front-right, drifting in on the globe
  const hh = VW / aspect / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1600);
  const el = 0.2, az = 0.14; const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const fit = Math.min(1.12, (hh * 2 * 0.88) / 112, (VW * 0.98) / (FW + 20));
  const tgtA = new THREE.Vector3(-2, FY + 2, 0), tgtB = new THREE.Vector3(0, FY + 3, 0);

  function update(t) {
    const cnt = Math.round(cntAt(t)); const ts2 = t - c1;
    strips.forEach((o) => { const xc = o.userData.x0 + STRIP / 2; const z = zAt(xc, t), z2 = zAt(xc + 1, t); o.position.z = z; o.position.y = -FH / 2 + yAt(xc, t); o.rotation.y = -Math.atan2(z2 - z, 1) * 0.9; });
    stars.forEach((s) => { const a = (t - s.t) / 0.22; if (a <= 0 || to === 0) { s.o.visible = false; return; } s.o.visible = true;
      const k = easeOutBack(clamp01(a)); const tw = t > tLand ? 1 + 0.35 * Math.sin((t - tLand) * 16 + s.i * 1.7) * Math.exp(-2.2 * (t - tLand)) : 1; s.o.scale.setScalar(Math.max(0.001, k * tw) * 1.0);
      const x = s.lx, z = zAt(x, t) + 1.2, z2 = zAt(x + 1, t); s.o.position.set(x, s.ly + yAt(x, t) + 0 + 4 * Math.sin(Math.PI * clamp01(a * 1.1)) * (1 - clamp01(a)), z); s.o.rotation.y = -Math.atan2(z2 - zAt(x, t), 1); });
    fans.forEach((f) => { const j = t > tLand ? Math.abs(Math.sin((t - tLand) * 9 + f.ph)) * 5 * Math.exp(-1.6 * (t - tLand)) : 0.4 * Math.abs(Math.sin(t * 5 + f.ph)); f.o.position.y = 1 + j; });
    ball.position.y = 3 + (t > tLand ? Math.abs(Math.sin((t - tLand) * 8)) * 6 * Math.exp(-1.8 * (t - tLand)) : 0); ball.rotation.z = t * 2;
    palmO.rotation.z = 0.03 * Math.sin(t * 3); palmL.rotation.z = 0.03 * Math.sin(t * 3 + 1);
    const zo = smooth(seg(t, c0, TL.D));
    const tg = tgtA.clone().lerp(tgtB, zo);
    cam.position.copy(tg).addScaledVector(dir, 800); cam.lookAt(tg); cam.zoom = (1.0 + 0.42 * zo) * fit; cam.updateProjectionMatrix();
    const sa = t - tLand; { const a = spG.attributes.position; const gx = 0, gy = FY; spD.forEach((s, i) => { const f = clamp01(sa / 1.0); const r = s.v * easeOutCubic(f) * 0.8; a.setXYZ(i, gx + Math.cos(s.a) * r, gy + Math.sin(s.a) * r * 0.8 + 0.0 * s.h, 10); }); a.needsUpdate = true; spM.opacity = sa > 0 ? 0.9 * (1 - clamp01(sa / 1.0)) : 0; }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts2 > 0 ? Math.exp(-6 * ts2) * Math.sin(ts2 * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
