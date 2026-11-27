// Nov 26 (Kytheros Day 17) Q6 answer animation: "Summit push" (How tall is Mount Everest in metres, per the 2020 survey?).
// Side view of Everest's summit pyramid: dark rock with the Yellow Band, snow on the ridge, the famous jet-stream plume streaming
// off the top, Lhotse and Nuptse behind and a sea of clouds below. A climber in a red down suit with an oxygen tank and ice axe
// climbs the southeast ridge left to right along a line of prayer flags; the camera rises with them. The count is altitude in
// metres; when it lands on the guess the climber tops out and plants Nepal's flag, prayer flags snapping in the wind.
// Altitude is relative to the guess (the top is always the guess), so nothing hints at the real height. Count UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';
import { cloud } from './models.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'METRES';
export const TL = { D: 3.6, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.32 };
const MAXN = 30000, VW = 88;
const SUM = new THREE.Vector3(14, 22, 0);          // summit in world units
// ridge height (relative to the summit) at world-x offset dx from the summit: long SE ridge left, steep drop right
const ridge = (dx) => dx <= 0 ? (-0.72 * -dx - (dx < -11 ? 3.5 : dx < -9 ? (-(dx + 9) / 2) * 3.5 : 0) + 1.2 * Math.sin(dx * 0.31) * clamp01(-dx / 8)) : -1.45 * dx - 0.8 * Math.sin(dx * 0.5) * clamp01(dx / 4);

// ---------------- models ----------------
function mountainVox() {     // voxels are 2 world units; summit at voxel (0, 0)
  const v = new Vox();
  for (let xv = -64; xv <= 26; xv++) { const top = Math.floor(ridge(xv * 2) / 2); const bot = Math.min(top - 6, -70);
    for (let yv = top; yv >= bot; yv--) { const depth = top - yv; const wy = yv * 2;          // wy relative to summit
      const yellow = wy < -30 - xv * 0.18 && wy > -38 - xv * 0.18; const snow = depth <= 0 || (depth <= 1 && hash3(xv, yv, 1) > 0.3) || (hash3(xv >> 1, yv >> 2, 5) > 0.9 && depth < 10);
      let c = snow ? (depth === 0 ? '#f6f9ff' : '#e2eaf6') : yellow ? (hash3(xv, yv, 2) > 0.5 ? '#c9a45a' : '#b8924c') : ((yv + (xv >> 2)) % 5 === 0 ? '#4a4858' : hash3(xv, yv, 3) > 0.5 ? '#5e5a6c' : '#6a6578');
      if (!snow && depth > 2 && (yv % 6 === 0) && hash3(xv >> 1, yv, 7) > 0.55) c = '#e6edf7';
      const zmin = depth <= 2 ? -6 : 1; for (let zv = zmin; zv <= 3; zv++) v.set(xv, yv, zv, depth === 0 && zv < 3 && zv > -6 ? '#f6f9ff' : c); } }
  return v;
}
function peakVox(h, w, seed, rock, snow) { const v = new Vox(); for (let x = -w; x <= w; x++) { const top = Math.round(h * (1 - Math.abs(x) / w) ** 1.1 + 2 * Math.sin(x * 0.7 + seed)); for (let y = 0; y <= top; y++) v.set(x, y, 0, y > top - 3 - (hash3(x, y, seed) > 0.5 ? 2 : 0) || y > h * 0.62 ? snow : rock); } return v; }
function climberVox() {      // faces +x, feet at y = 0, ~7 wide incl. pack
  const v = new Vox(); const R = '#d8322c', RD = '#a82020', Y = '#ffcf3a';
  v.box(0, 3, -1, 2, 7, 1, R); v.box(0, 5, -1, 2, 5, 1, Y);                       // down suit torso (yellow band)
  v.box(-2, 3, -1, -1, 7, 1, '#ff8a1f'); v.box(-2, 8, 0, -2, 9, 0, '#c8ccd4'); v.box(-1, 7, 0, -1, 8, 0, '#c8ccd4');   // pack + oxygen bottle
  v.box(0, 8, -1, 2, 10, 1, '#f0b98a'); v.box(2, 9, -1, 3, 9, 1, '#262b3a'); v.box(2, 8, 0, 3, 8, 0, '#3a4256');      // head, goggles, mask
  v.box(-1, 11, -1, 2, 11, 1, Y); v.box(0, 10, -1, 1, 10, -1, Y); v.box(0, 10, 1, 1, 10, 1, Y);                       // helmet
  v.box(3, 6, 1, 4, 6, 1, R); v.set(5, 6, 1, '#262b3a');                                                              // reaching arm
  return v;
}
function legVox() { const v = new Vox(); v.box(0, -3, 0, 1, 0, 0, '#a82020'); v.box(0, -4, 0, 2, -4, 0, '#1a1a22'); v.set(0, -5, 0, '#9aa0aa'); v.set(2, -5, 0, '#9aa0aa'); return v; }
function axeVox() { const v = new Vox(); v.box(0, -5, 0, 0, 3, 0, '#3a3e4a'); v.box(-2, 3, 0, 2, 3, 0, '#9aa0aa'); v.set(-2, 2, 0, '#9aa0aa'); return v; }
function nepalFlagVox() { const v = new Vox(); v.box(0, -14, 0, 0, 0, 0, '#3a3e4a');
  const tri = (y0, h, w) => { for (let y = 0; y < h; y++) { const ww = Math.round(w * (1 - y / h)) + 1; for (let x = 1; x <= ww; x++) v.set(x, y0 - h + 1 + y, 0, x === ww || y === h - 1 ? '#1f3a8a' : '#c8102e'); } };
  tri(-5, 5, 6); tri(0, 5, 5); v.set(2, -3, 1, '#ffffff'); v.set(2, -7, 1, '#ffffff'); v.set(3, -7, 1, '#ffffff'); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const progAt = (t) => to > from ? 1 - (1 - smooth(seg(t, c0 - 0.2, c1))) ** 1.6 : seg(t, c0, c1);   // climber progress (relative to the guess)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2;
  const bgTex = gradTex([[0, '#1c3f8c'], [0.4, '#3a6fc0'], [0.75, '#7fb0e4'], [1, '#d8e8f6']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(500, 420), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bg.position.set(0, 0, -200); scene.add(bg); disposables.push(bg.geometry, bg.material);
  // far peaks (Lhotse / Nuptse / range) + sea of clouds
  const peaks = [[60, 46, 3, -34, -10, '#8ea2c4', '#eef4fc'], [44, 40, 7, 52, -8, '#7f94b8', '#e6eef8'], [30, 34, 11, -64, -14, '#9cb0cf', '#f0f5fc'], [26, 30, 5, 86, -12, '#9cb0cf', '#f0f5fc']].map(([h, w, sd, x, y, r, s]) => { const p = objOf(geoOf(peakVox(h, w, sd, r, s), { jitter: 0.04 }), solidMat, false); p.position.set(x, y, -120); p.scale.setScalar(1.0); scene.add(p); return { p, x, y }; });
  const cl = []; for (let i = 0; i < 9; i++) { const c = objOf(geoOf(cloud(31 + i, 8 + (i % 3) * 2), { jitter: 0.03 }), solidMat, false); c.scale.setScalar(1.6); scene.add(c); cl.push({ c, x: -90 + i * 24, y: -46 + (i % 3) * 3, z: -60 + (i % 2) * 30 }); }
  // the mountain
  const mtn = objOf(geoOf(mountainVox(), { jitter: 0.05, scale: 2 })); mtn.position.copy(SUM).add(new THREE.Vector3(0, 0, -4)); scene.add(mtn);
  const ridgeY = (x) => SUM.y + ridge(x - SUM.x) + 1;
  // prayer flags along the ridge to the summit
  const PF = ['#2a6ad8', '#f6f6f2', '#d8322c', '#3fbf4a', '#ffcf3a']; const NF = 34; const pfMat = new THREE.MeshStandardMaterial({ vertexColors: false, roughness: 0.7, side: THREE.DoubleSide }); disposables.push(pfMat);
  const pfs = PF.map((c) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1.7, 0.2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }), Math.ceil(NF / 5)); m.castShadow = true; m.frustumCulled = false; scene.add(m); disposables.push(m.geometry, m.material); return m; });
  const lineMat = new THREE.MeshBasicMaterial({ color: '#4a3a2a' }); disposables.push(lineMat);
  const poleA = new THREE.Vector3(SUM.x - 34, ridgeY(SUM.x - 34) + 4, 2), poleB = new THREE.Vector3(SUM.x + 0.5, SUM.y + 7, 2);
  const line = new THREE.Mesh(new THREE.BoxGeometry(1, 0.18, 0.18), lineMat); disposables.push(line.geometry); scene.add(line);
  { const d = poleB.clone().sub(poleA); line.position.copy(poleA).addScaledVector(d, 0.5); line.scale.x = d.length(); line.rotation.z = Math.atan2(d.y, d.x); }
  const stake = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), lineMat); disposables.push(stake.geometry); stake.position.set(poleB.x, poleB.y - 3.5, 2); scene.add(stake);
  // climber
  const body = objOf(geoOf(climberVox(), { jitter: 0.04 })); const legA = objOf(geoOf(legVox())), legB = objOf(geoOf(legVox())); const axe = objOf(geoOf(axeVox()));
  const climber = new THREE.Group(); body.position.set(0, 0, 0); legA.position.set(0.5, 3, 0.6); legB.position.set(0.5, 3, -0.6); axe.position.set(5, 6, 1.4); climber.add(body, legA, legB, axe); climber.scale.setScalar(1.6); scene.add(climber);
  const flag = objOf(geoOf(nepalFlagVox(), { jitter: 0.03 })); flag.scale.setScalar(1.15); scene.add(flag);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#5a6680', 1.0));
  const key = new THREE.DirectionalLight('#fff4e0', 2.8); key.position.set(-50, 80, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);

  // ---------- overlay: summit plume + blowing snow ----------
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const mkPoints = (n, size, color, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); disposables.push(g, m); return p; };
  const NP = lite ? 70 : 130; const plume = mkPoints(NP, 4.2, '#ffffff', 0.5); const plD = Array.from({ length: NP }, (_, i) => ({ ph: hash3(i, 1, 3), dy: (hash3(i, 2, 3) - 0.5), sp: 0.6 + hash3(i, 3, 3) * 0.6 }));
  const NS = lite ? 40 : 70; const snow = mkPoints(NS, 1.2, '#ffffff', 0.85); const snD = Array.from({ length: NS }, (_, i) => ({ x: hash3(i, 1, 4) * 140, y: (hash3(i, 2, 4) - 0.5) * 120, sp: 0.7 + hash3(i, 3, 4) * 0.8, ph: hash3(i, 4, 4) * 6.28 }));

  // ---------- camera: rises with the climber ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.12, 0.2, 1).normalize(); const target = new THREE.Vector3();
  const X0 = SUM.x - 48, X1 = SUM.x - 7.5;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const O = new THREE.Object3D(); const flagUp = new THREE.Vector3();
  function update(t) {
    const cf = cntAt(t), cnt = Math.round(cf), pr = progAt(t); const ts = t - c1;
    const cx = X0 + (X1 - X0) * pr, cy = ridgeY(cx); const slope = (ridgeY(cx + 0.5) - ridgeY(cx - 0.5));
    const walk = pr < 0.999 ? t * 9 : 0; const stepB = Math.abs(Math.sin(walk)) * 0.5;
    climber.position.set(cx, cy + stepB * 0.4, 1.5); climber.rotation.z = Math.atan(slope) * 0.25 + (pr < 0.999 ? 0.08 : 0);
    legA.rotation.z = 0.5 * Math.sin(walk); legB.rotation.z = -0.5 * Math.sin(walk);
    // summit: plant the flag, raise the axe
    const plant = to > 0 ? seg(t, c1, c1 + 0.35) : 0;
    axe.rotation.z = pr < 0.999 ? -0.6 + 0.4 * Math.sin(walk * 0.5) : -0.6 + 0.75 * smooth(seg(t, c1 + 0.15, c1 + 0.5));
    axe.position.set(5 - 0.5 * smooth(seg(t, c1 + 0.15, c1 + 0.5)), 6 + 5 * smooth(seg(t, c1 + 0.15, c1 + 0.5)), 1.4);
    flagUp.set(SUM.x + 1, SUM.y + 1 + 14 * 1.15 - (1 - plant) * 4, 2.5); flag.position.copy(flagUp); flag.visible = plant > 0; flag.rotation.z = (1 - plant) * 0.6;
    // camera follow (rise), slight push-in at the summit
    const k = smooth(seg(t, 0, TL.D)); target.set(cx + 10, cy + 8, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.12 + 0.08 * smooth(seg(t, c1 - 0.6, TL.D)); cam.updateProjectionMatrix();
    // far layers parallax with the camera
    peaks.forEach((p) => { p.p.position.set(p.x + target.x * 0.8, p.y - 52 + target.y * 0.85, -120); });
    cl.forEach((c, i) => { c.c.position.set(((c.x + target.x * 0.3 - t * 3 + 260) % 220) - 110 + target.x * 0.0, c.y + target.y * 0.35, c.z); });
    // prayer flags flap
    let idx = PF.map(() => 0);
    for (let i = 0; i < NF; i++) { const u = (i + 0.5) / NF; O.position.copy(poleA).lerp(poleB, u); O.position.y -= Math.sin(u * Math.PI) * 2.2 + 0.9; O.position.x += 0.4 * Math.sin(t * 12 + i);
      O.rotation.set(0.5 * Math.sin(t * 14 + i * 1.7), 0.6 * Math.sin(t * 11 + i), 0.15 * Math.sin(t * 9 + i)); O.scale.setScalar(1); O.updateMatrix(); const m = i % 5; pfs[m].setMatrixAt(idx[m]++, O.matrix); }
    pfs.forEach((m) => m.instanceMatrix.needsUpdate = true);
    // plume streams off the summit to the right
    { const a = plume.geometry.attributes.position; plD.forEach((p, i) => { const f = (p.ph + t * 0.35 * p.sp) % 1; a.setXYZ(i, SUM.x + 2 + f * 70, SUM.y + 2 - f * 10 + p.dy * (3 + f * 26) + Math.sin(t * 2 + i) * 0.8, -2 + p.dy * 6); }); a.needsUpdate = true; plume.material.opacity = 0.42; }
    { const a = snow.geometry.attributes.position; snD.forEach((s, i) => { const x = target.x + ((((s.x + t * 40 * s.sp) % 140) + 140) % 140) - 70; a.setXYZ(i, x, target.y + s.y + Math.sin(t * 3 + s.ph) * 2, 10); }); a.needsUpdate = true; }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
