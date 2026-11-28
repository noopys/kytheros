// Nov 27 (Kytheros Day 18) Q2 answer animation: "Sew the baseball" (red stitches holding the cover on a regulation baseball).
// Night ballpark under the lights: green outfield wall with a yellow line, packed stands, two light towers glowing, mown grass. A big
// voxel baseball hangs over the mound; a silver needle trails red thread and sews one red chevron stitch per count along the figure-8
// seam, the ball turning so the newest stitch always faces you. Stitches are spaced over the whole seam so the seam closes exactly on the
// guess: then the needle pulls away, the ball spins once and the stadium lights flash. Relative to the guess; the real answer is never used.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'STITCHES';
export const TL = { D: 3.4, inEnd: 0.2, c0: 0.3, c1: 2.45, outStart: 3.12 };
const MAXN = 1000, VW = 88, R = 19, NMAX = 130;
// baseball seam (unit sphere): a = 0.7, b = 0.3 -> |p| = 1
const SA = 0.7, SB = 0.3, SC = 2 * Math.sqrt(SA * SB);
const seamP = (u, o = new THREE.Vector3()) => o.set(SA * Math.cos(u) + SB * Math.cos(3 * u), SA * Math.sin(u) - SB * Math.sin(3 * u), SC * Math.sin(2 * u)).normalize();
const SEAM = Array.from({ length: 720 }, (_, i) => seamP(i / 720 * Math.PI * 2));

function ballVox() {
  const v = new Vox(); const p = new THREE.Vector3();
  for (let x = -R - 1; x <= R + 1; x++) for (let y = -R - 1; y <= R + 1; y++) for (let z = -R - 1; z <= R + 1; z++) {
    const r = Math.hypot(x, y, z); if (r > R + 0.5 || r < R - 1.6) continue;
    p.set(x, y, z).divideScalar(r); let md = 9; for (let i = 0; i < SEAM.length; i += 2) { const d = p.distanceToSquared(SEAM[i]); if (d < md) md = d; } md = Math.sqrt(md) * R;
    const h = hash3(x, y, z); let c = h < 0.25 ? '#f2ede0' : h < 0.5 ? '#f7f3ea' : h < 0.75 ? '#efe9da' : '#faf7f0'; if (md < 0.8) c = '#cbbd9e'; else if (md < 1.6) c = '#e2d6bc';
    v.set(x, y, z, c);
  }
  return v;
}
function parkVox() {         // outfield wall + stands + sky-line, front face at z = 0; x -80..80
  const v = new Vox(); const crowd = ['#e8403a', '#3b82f6', '#f4ecd6', '#ffd23f', '#2a2a3a', '#ff8a1f', '#ffffff', '#5a6a8a'];
  for (let x = -80; x <= 80; x++) {
    for (let y = 0; y <= 13; y++) v.set(x, y, 0, y === 13 ? '#ffd21a' : (x % 10 === 0 ? '#16602e' : '#1d7a3a'));
    for (let tier = 0; tier < 7; tier++) { const y0 = 14 + tier * 4, z0 = -3 - tier * 3; for (let y = y0; y < y0 + 4; y++) for (let zz = z0; zz > z0 - 3; zz--) v.set(x, y, zz, y === y0 + 3 && zz === z0 ? '#3a4458' : '#2a3242');
      if (x % 2 === 0 && hash3(x, tier, 7) > 0.18) { const c = crowd[Math.floor(hash3(x, tier, 3) * crowd.length)]; v.set(x, y0 + 4, z0 - 1, c); v.set(x, y0 + 5, z0 - 1, hash3(x, tier, 5) > 0.5 ? '#f0b98a' : '#8a5a3a'); } }
    for (let y = 42; y <= 46; y++) v.set(x, y, -25, y === 46 ? '#5a6a8a' : '#2a3242');   // roof lip
  }
  // scoreboard-free sky; small banner ads on the wall
  for (const [x0, col] of [[-62, '#e8403a'], [-26, '#3b82f6'], [10, '#ff8a1f'], [46, '#e8403a']]) for (let x = x0; x < x0 + 14; x++) for (let y = 4; y <= 9; y++) v.set(x, y, 1, (y === 4 || y === 9) ? '#f4ecd6' : col);
  return v;
}
function towerVox() { const v = new Vox(); v.box(-1, 0, -1, 1, 54, 1, '#4a5466'); for (let y = 6; y < 54; y += 6) v.box(-2, y, -2, 2, y, 2, '#3a4252');
  v.box(-8, 55, -1, 8, 66, -1, '#2a3040'); for (let x = -7; x <= 7; x += 2) for (let y = 56; y <= 65; y += 2) v.set(x, y, 0, '#fff8d8', true); return v; }
function grassVox() { const v = new Vox(); for (let x = -80; x <= 80; x++) for (let z = 0; z <= 200; z++) { let c = ((z >> 3) % 2) ? '#3c9a3e' : '#46a848'; if (Math.hypot(x, (z - 62) * 1.1) < 16) c = Math.hypot(x, (z - 62) * 1.1) < 2.5 ? '#ffffff' : '#b9824e'; v.set(x, 0, z, c); }
  for (let x = -12; x <= 12; x++) for (let z = 52; z <= 72; z++) if (Math.hypot(x, (z - 62) * 1.1) < 11) v.set(x, 1, z, '#c48e58'); v.box(-2, 2, 61, 2, 2, 61, '#ffffff'); return v; }
function needleVox() { const v = new Vox(); for (let y = 0; y <= 14; y++) v.set(0, y, 0, y > 11 ? (y === 13 ? null : '#c8d0dc') : '#e4e8f0'); v.set(0, -1, 0, '#a8b0bc'); v.set(1, 13, 0, '#c8d0dc'); v.set(-1, 13, 0, '#c8d0dc'); return v; }   // tip at y -1, eye at 13

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 60, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const N = Math.max(1, Math.min(to, NMAX));              // stitches drawn (one per count up to NMAX, then each one stands for a few)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, solidMat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2; const FL = -30;
  // sky
  const skyTex = gradTex([[0, '#5a6aa0'], [0.35, '#2c3c78'], [0.7, '#18245a'], [1, '#0c1438']]); disposables.push(skyTex);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false })); sky.position.set(0, 0, -200); scene.add(sky); disposables.push(sky.geometry, sky.material);
  const park = objOf(geoOf(parkVox(), { jitter: 0.04 }), false); park.position.set(0, FL, -70); scene.add(park);
  const grass = objOf(geoOf(grassVox(), { jitter: 0.03 }), false); grass.position.set(0, FL - 1, -70); scene.add(grass);
  const towers = [-37, 37].map((x) => { const o = objOf(geoOf(towerVox(), { jitter: 0.03 }), false); o.position.set(x, FL - 14, -96); o.scale.setScalar(1.05); scene.add(o); return o; });
  const ball = new THREE.Group(); scene.add(ball); const ballObj = objOf(geoOf(ballVox(), { jitter: 0.025 })); ball.add(ballObj);
  // stitches: red chevrons, instanced along the seam
  const sw = Math.min(1.5, 0.85 * (2 * Math.PI * R * 1.05) / N);           // stitch length along the seam
  const bar = (rot) => { const g = new THREE.BoxGeometry(2.4, 0.8, 0.7); g.translate(1.2, 0, 0); g.rotateZ(rot); return g; };
  const chevG = mergeGeometries([bar(Math.PI * 0.5 - 0.95), bar(Math.PI * 0.5 + 0.95), bar(-Math.PI * 0.5 + 0.95), bar(-Math.PI * 0.5 - 0.95)]); disposables.push(chevG);
  // chevron local frame: x = along seam, y = across seam, z = out of the ball
  const stMat = new THREE.MeshStandardMaterial({ color: '#d81e1e', roughness: 0.55, emissive: '#5a0000', emissiveIntensity: 0.5 }); disposables.push(stMat);
  const st = new THREE.InstancedMesh(chevG, stMat, N); st.castShadow = true; ball.add(st);
  const U = Array.from({ length: N }, (_, i) => (i + 0.5) / N * Math.PI * 2);
  const frames = U.map((u) => { const p = seamP(u), q = seamP(u + 0.002); const tn = q.clone().sub(p).normalize(); const bn = p.clone().cross(tn).normalize(); const m = new THREE.Matrix4().makeBasis(tn, bn, p); return { p, m }; });
  const O = new THREE.Object3D(); const M4 = new THREE.Matrix4(), S4 = new THREE.Matrix4();
  // needle + thread
  const needle = objOf(geoOf(needleVox(), { jitter: 0.02 })); needle.scale.setScalar(0.9); scene.add(needle);
  const thrMat = new THREE.MeshStandardMaterial({ color: '#d81e1e', roughness: 0.6 }); disposables.push(thrMat);
  const NT = 24; const thrCurve = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, () => new THREE.Vector3())); let thr = null;

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#c8d8ff', '#20402a', 0.7));
  const key = new THREE.DirectionalLight('#fff6e0', 2.0); key.position.set(-40, 80, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, -6, 0); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#9ab8ff', 0.6); fill.position.set(50, 30, 40); scene.add(fill);
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  // light-tower glare
  const glare = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 26 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff2c8', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glare.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-37, FL - 14 + 63 * 1.05, -94, 37, FL - 14 + 63 * 1.05, -94], 3)); glare.frustumCulled = false; scene.add(glare); disposables.push(glare.geometry, glare.material);
  const NSP = lite ? 20 : 36; const sp = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 2.6 * pxPerUnit, sizeAttenuation: false, map: gTex, color: '#fff2c0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3)); sp.frustumCulled = false; ov.add(sp); disposables.push(sp.geometry, sp.material);

  // ---------- camera ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.18, 1).normalize(); const target = new THREE.Vector3(); const viewDir = dir.clone();
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(0, -1 - 1 * k, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.08 + 0.06 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const BC = new THREE.Vector3(0, 2, 0); const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(); const front = new THREE.Vector3();
  const qBall = new THREE.Quaternion(), qSpin = new THREE.Quaternion(), eul = new THREE.Euler();
  let lastYaw = 0;
  function update(t) {
    place(t);
    const cf = cntAt(t), cnt = Math.round(cf); const ts = t - c1; const kf = to > 0 ? clamp01((cf - from) / Math.max(1, to - from)) : 1;
    const shown = to > 0 ? Math.min(N, Math.floor(kf * N + 1e-6)) : 0;  // stitches sewn so far
    // ball turns so the sewing point (just ahead of the newest stitch) faces the camera
    const uc = Math.min(1, kf) * Math.PI * 2; seamP(uc, tmp);
    let yaw = Math.atan2(tmp.x, tmp.z); while (yaw - lastYaw > Math.PI) yaw -= 2 * Math.PI; while (yaw - lastYaw < -Math.PI) yaw += 2 * Math.PI; lastYaw = yaw;
    const pitch = Math.asin(Math.max(-1, Math.min(1, tmp.y)));
    eul.set(pitch * 0.8 - 0.18, -yaw + 0.35, 0, 'XYZ'); qBall.setFromEuler(eul);
    const spin = to > 0 ? smooth(seg(t, c1 + 0.05, c1 + 0.95)) : 0; qSpin.setFromAxisAngle(tmp2.set(0, 1, 0), spin * Math.PI * 2);
    ball.quaternion.copy(qSpin).multiply(qBall);
    const pop = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 16) * 0.05 : 0; ball.scale.setScalar(1 + pop);
    ball.position.set(BC.x, BC.y + Math.sin(t * 2.2) * 0.6 + (ts > 0 ? Math.sin(Math.min(1, ts * 1.6) * Math.PI) * 3 : 0), BC.z);
    // stitches
    for (let i = 0; i < N; i++) { const f = frames[i]; const age = i < shown ? (kf * N - i) : -1; let s = 0;
      if (age >= 0) { const a = Math.min(1, age / 2.2); s = a < 1 ? (a < 0.6 ? a / 0.6 * 1.35 : 1.35 - (a - 0.6) / 0.4 * 0.35) : 1; }
      M4.copy(f.m); M4.setPosition(f.p.x * (R + 0.35), f.p.y * (R + 0.35), f.p.z * (R + 0.35)); S4.makeScale(s * sw / 2.0 * 1.0, s * 1.15, s); M4.multiply(S4); st.setMatrixAt(i, M4); }
    st.instanceMatrix.needsUpdate = true;
    // needle: rides the sewing point, dipping in and out with each new stitch, then pulls away on the guess
    front.copy(tmp).applyQuaternion(ball.quaternion).multiplyScalar(R * ball.scale.x).add(ball.position);
    const phase = kf * N; const dip = to > 0 && kf < 1 ? Math.abs(Math.sin(phase * Math.PI)) : 0; const away = to > 0 ? smooth(seg(t, c1, c1 + 0.5)) : 0;
    needle.position.set(front.x + 2.5 + away * 22, front.y + 1 + dip * 2.5 + away * 18, front.z + 3 + away * 6); needle.rotation.set(0.5, 0, -0.75 - away * 0.4);
    needle.visible = away < 0.98;
    // thread from the newest stitch to the needle eye, sagging
    const ls = Math.max(0, shown - 1); const lp = tmp2.copy(frames[ls].p).multiplyScalar(R + 0.4).applyQuaternion(ball.quaternion).add(ball.position);
    const eye = new THREE.Vector3(0, 13 * 0.9, 0).applyEuler(needle.rotation).add(needle.position);
    const pts = thrCurve.points; pts[0].copy(lp); pts[4].copy(eye); for (let k = 1; k < 4; k++) pts[k].lerpVectors(lp, eye, k / 4).add(tmp.set(0, -3 * Math.sin(k / 4 * Math.PI) * (1 - away), 1.5));
    if (thr) { thr.geometry.dispose(); scene.remove(thr); } thr = new THREE.Mesh(new THREE.TubeGeometry(thrCurve, NT, 0.28, 5, false), thrMat); thr.visible = shown > 0 && away < 0.98; scene.add(thr);
    // lights flash + sparkles on the guess
    const flash = ts > 0 ? Math.exp(-2.5 * ts) : 0; glare.material.opacity = 0.5 + 0.5 * flash; key.intensity = 2.0 + 1.2 * flash;
    { const a = sp.geometry.attributes.position; for (let i = 0; i < NSP; i++) { const ang = i * 2.399 + t * 0.6, r = (R + 3) + 16 * clamp01(ts * 1.4) * (0.3 + 0.7 * hash3(i, 1, 1)); a.setXYZ(i, ball.position.x + Math.cos(ang) * r, ball.position.y + Math.sin(ang) * r * 0.9, 30); } a.needsUpdate = true; sp.material.opacity = ts > 0 ? 0.95 * Math.exp(-1.4 * ts) : 0; }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { if (thr) thr.geometry.dispose(); st.dispose?.(); scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
