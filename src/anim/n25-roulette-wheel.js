// Dec 4 (Kytheros Day 25) Q5 answer animation: "Roulette pockets" (How many pockets are on an American roulette wheel?).
// A voxel roulette wheel (mahogany bowl, brass rim, cream ball track, gold turret with cross handle) seen from above, spinning.
// The count is pockets: they pop in around the ring one by one in red / black with green ones opposite each other, and a white ball
// spins the other way round the track, spirals in and drops into the last pocket as the count lands. The ring is divided by the GUESS
// alone (guess = number of pockets, capped at 80 drawn), so nothing hints at the real total.
// Count UP from 0; plays for any guess (drawing capped, on-screen number runs to the guess, k/M/B/T ticks via FORMAT).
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
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const UNIT = 'POCKETS';
export const UNIT1 = 'POCKET';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 88, MAXP = 80, TAU = Math.PI * 2;
// wheel radii in voxels
const R_CONE = 13, R_POCK = 23, R_TRACK = 28, R_RIM = 29.5, R_OUT = 33;
const RED = '#d4281c', BLACK = '#1b1b22', GREEN = '#1f9a4a';
const pocketColor = (i, M) => (i === 0 || (M >= 4 && i === Math.round(M / 2)) ? GREEN : i % 2 ? RED : BLACK);

function ballVox() { const v = new Vox(); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) <= 2) v.set(x, y, z, y > 0 ? '#ffffff' : '#e4e4dc'); return v; }
function goldBall(r, hex) { const v = new Vox(); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (x * x + y * y + z * z <= r * r + 0.6) v.set(x, y, z, y > 0 ? '#ffe17a' : hex); return v; }

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 38, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const eAt = (t) => easeOutCubic(seg(t, c0, c1));
  const cntAt = (t) => from + (to - from) * eAt(t);
  const M = Math.max(0, Math.min(to, MAXP));       // pockets drawn: the guess only
  const tAppear = (i) => { const target = to * (i + 1) / Math.max(1, M); if (to <= from) return c0; const e = (target - from) / (to - from); if (e <= 0) return c0 - 0.05; return c0 + (1 - (1 - Math.min(1, e)) ** (1 / 3)) * (c1 - c0); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  // ---- voxel wheel: static bowl, spinning cone, and one voxel wedge per pocket ----
  const bowl = new Vox(), cone = new Vox(); const pk = Array.from({ length: M }, () => new Vox());
  const RI = Math.ceil(R_OUT);
  for (let x = -RI; x <= RI; x++) for (let z = -RI; z <= RI; z++) {
    const r = Math.hypot(x, z); if (r > R_OUT) continue; const ph = (Math.atan2(z, x) + TAU) % TAU;
    if (r > R_POCK + 0.0 && r <= R_TRACK) {                     // static: ball track, cream lacquer sloping up to the rim
      const hh = r < R_POCK + 1.2 ? 0 : 1; bowl.box(x, -2, z, x, hh, z, '#3a2010'); bowl.set(x, hh, z, r > R_TRACK - 1.2 ? '#cdbf9c' : r < R_POCK + 1.2 ? '#a99468' : '#efe6cf'); continue; }
    if (r > R_TRACK) {                                           // static: brass rim then mahogany bowl wall
      const gold = r <= R_RIM; const top = gold ? 3 : r > R_OUT - 1.2 ? 2 : 3; bowl.box(x, -2, z, x, top - 1, z, '#4a2411');
      bowl.set(x, top, z, gold ? '#e7b63e' : (r > R_OUT - 1.2 ? '#6b3417' : (Math.floor(ph / TAU * 48) % 2 ? '#7a3d1b' : '#8a4722'))); continue; }
    if (r <= R_CONE) {                                           // spinning cone, stepped dome with 4 gold spokes
      const h = 1 + Math.floor((R_CONE - r) * 0.3); cone.box(x, -2, z, x, h - 1, z, '#3a1c0c');
      const sp = Math.min(...[0, 1, 2, 3].map((k) => Math.abs(((ph - k * Math.PI / 2 + Math.PI) % TAU + TAU) % TAU - Math.PI))) * r < 0.85 && r > 3;
      cone.set(x, h, z, sp ? '#e7b63e' : Math.floor(ph / TAU * 16) % 2 ? '#7a3d1b' : '#92502a'); continue; }
    if (M === 0) { bowl.set(x, 0, z, '#2a1a10'); bowl.set(x, -1, z, '#2a1a10'); continue; }
    const i = Math.min(M - 1, Math.floor(ph / TAU * M)); const edge = Math.abs(((ph / TAU * M) % 1 + 1) % 1 - 0.5) * 2;   // 1 at pocket centre... 0 at fret
    const d = (1 - edge) * Math.PI * r / M * 2 * 0.5 + 0;                                                              // ~distance (voxels) from the fret
    const fret = (1 - edge) * (TAU * r / M) / 2 < 0.55;
    const V = pk[i]; V.box(x, -2, z, x, 0, z, '#2b150a');
    if (fret) V.set(x, 1, z, '#e9d9a8'); else { const lip = r > R_POCK - 1.6; V.set(x, 1, z, lip ? '#101014' : pocketColor(i, M)); if (lip) V.set(x, 2, z, pocketColor(i, M)); }
    void d;
  }
  // turret: gold column, cross handle, brass knobs
  { const hc = 1 + Math.floor(R_CONE * 0.3); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const r = Math.hypot(x, z); if (r > 3.1) continue; const top = hc + (r < 1.5 ? 6 : r < 2.3 ? 4 : 3); for (let y = hc; y <= top; y++) cone.set(x, y, z, y === top ? '#ffd860' : '#d9a52e'); }
    const yb = hc + 8; for (let k = -7; k <= 7; k++) { cone.set(k, yb, 0, '#d9a52e'); cone.set(0, yb, k, '#d9a52e'); }
    cone.add(goldBall(1, '#d9a52e'), 7, yb, 0).add(goldBall(1, '#d9a52e'), -7, yb, 0).add(goldBall(1, '#d9a52e'), 0, yb, 7).add(goldBall(1, '#d9a52e'), 0, yb, -7).add(goldBall(2, '#d9a52e'), 0, yb + 1, 0); }

  const root = new THREE.Group(); scene.add(root);
  const bowlObj = objOf(geoOf(bowl, { sky: lite ? 0 : 0.3 })); root.add(bowlObj);
  const wheel = new THREE.Group(); root.add(wheel);
  wheel.add(objOf(geoOf(cone)));
  const pocketObjs = pk.map((v, i) => { const o = objOf(geoOf(v)); o.visible = false; wheel.add(o); return { o, t: tAppear(i) }; });
  const ball = objOf(geoOf(ballVox(), { jitter: 0.02 })); ball.scale.setScalar(1.35); root.add(ball);

  // ---- ball & wheel motion ----
  const tLand = c1 + 0.06, kL = Math.max(0, M - 1);
  const wheelA = (t) => TAU * 0.5 + TAU * 1.05 * (1 - (1 - clamp01(t / 3.4)) ** 2);
  const aPk = (k) => (k + 0.5) / Math.max(1, M) * TAU;              // pocket centre, local angle
  const PHI = TAU * 2.6, tB0 = 0.12;
  const thEnd = aPk(kL) - wheelA(tLand);
  const R_BALL = R_TRACK - 1.4, R_IN = (R_POCK + R_CONE) / 2 + 1.5;
  function placeBall(t) {
    let th, r, y;
    if (M === 0 && t >= tLand) { th = thEnd; r = (R_POCK + R_CONE) / 2 + 2; y = 1.6; }
    if (t < tLand) { const e = seg(t, tB0, tLand); th = thEnd - PHI * (1 - e) ** 1.8; const ee = smooth(seg(e, 0.62, 1));
      r = R_BALL + (R_IN - R_BALL) * ee; y = 2.3 + 0.9 * (1 - ee) * 0 - 1.2 * ee + 0.35 * Math.abs(Math.sin(t * 38)) * (1 - e) * 0.0;
      if (e > 0.78) y += 0.9 * Math.abs(Math.sin((e - 0.78) / 0.22 * Math.PI * 3)) * (1 - seg(e, 0.78, 1)); }
    else { const s = t - tLand; th = aPk(kL) - wheelA(t); r = R_IN; const hop = 2.6 * Math.exp(-7 * s) * Math.abs(Math.cos(s * 17)); y = 2.5 - 1.3 * (1 - Math.exp(-14 * s)) * 0 + hop; if (M > 0) y = 2.1 + hop; else y = 1.4 + hop; }
    ball.position.set(r * Math.cos(th), y, r * Math.sin(th)); ball.visible = t >= tB0;
  }

  // ---- sparkles at the landing ----
  const gTex = (() => { const m = 32, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.5; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const tx = new THREE.DataTexture(d, m, m); tx.needsUpdate = true; return tx; })(); disposables.push(gTex);
  const pxPerUnit = CH / (VW / aspect); const NSP = lite ? 30 : 60;
  const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3));
  const spM = new THREE.PointsMaterial({ size: 2.2 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff3b8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); const sparks = new THREE.Points(spG, spM); sparks.frustumCulled = false; ov.add(sparks); disposables.push(spG, spM);
  const spD = Array.from({ length: NSP }, (_, i) => ({ a: hash3(i, 1, 8) * TAU, v: 8 + hash3(i, 2, 8) * 20, h: 4 + hash3(i, 3, 8) * 10 }));

  // ---- light: warm key, cool fill ----
  scene.add(new THREE.HemisphereLight('#bcd4ff', '#3a2c20', 0.9));
  const key = new THREE.DirectionalLight('#ffe8c2', 3.0); key.position.set(-40, 80, 55); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7fb2ff', 0.8); rim.position.set(50, 30, -40); scene.add(rim);

  // ---- camera: tilted down onto the wheel ----
  const hh = VW / aspect / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const el = 1.0; const dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el)); const target = new THREE.Vector3(0, 1, 2);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const fit = Math.min(1, (hh * 2 * 0.9) / 72);

  function update(t) {
    const cnt = Math.round(cntAt(t)); const ts2 = t - c1;
    wheel.rotation.y = wheelA(t);
    pocketObjs.forEach((p) => { const a = (t - p.t) / 0.24; if (a <= 0 || to === 0) { p.o.visible = false; return; } p.o.visible = true; const k = easeOutBack(clamp01(a));
      p.o.scale.set(1, Math.max(0.001, k), 1); p.o.position.y = 2.2 * Math.sin(Math.PI * clamp01(a * 1.15)) * (1 - clamp01(a)); });
    placeBall(t);
    root.rotation.y = 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = (1.04 + 0.03 * smooth(seg(t, c1 - 0.8, TL.D))) * fit; cam.updateProjectionMatrix();
    const sa = t - tLand; { const a = spG.attributes.position; spD.forEach((s, i) => { const f = clamp01(sa / 1.0); const r = s.v * easeOutCubic(f) * 0.7; const cxp = Math.cos(s.a) * r, czp = Math.sin(s.a) * r * 0.6; a.setXYZ(i, ball.position.x + cxp, 6 + s.h * Math.sin(Math.PI * Math.min(1, f * 0.9)) + czp * 0.3, ball.position.z + czp); }); a.needsUpdate = true; spM.opacity = sa > 0 ? 0.9 * (1 - clamp01(sa / 1.0)) : 0; }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts2 > 0 ? Math.exp(-6 * ts2) * Math.sin(ts2 * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
