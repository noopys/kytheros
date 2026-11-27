// Nov 23 Q6 answer animation: "Valves" (How many valves does a standard modern trumpet have?).
// A gleaming brass trumpet floats under a gold spotlight on a rooftop jazz-club stage (open case, night skyline). It starts as a plain
// natural horn (nothing to change its tube length, the source fact). On every count a valve pops onto the tube with a ding, a pearl
// button, a flash and a musical note blown out of the bell; on the guess the valves play a quick ta-da wave. The horn is always built
// to the PLAYER'S number (never the answer). Count runs UP from 0 and stops on the guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3 } from './voxel.js';
import { TC, layout, trumpetBody, valveUnit, piston, note, stageFloor, trumpetCase, caseLid, skyline, micStand, wedge } from './models-n23q6.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
export const UNIT = 'VALVES';
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const MAXN = 400;                                      // safety cap on built valves (registry max keeps real guesses far below)

export function createScene({ canvas, W, H, from = 0, to = 3, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const n = to;
  // count timeline: tiny counts get a slow drum-roll (one valve at a time), bigger ones an ease-out ripple that slows near the guess
  const c0 = TL.c0, c1 = n <= 3 ? Math.min(TL.c1, 0.55 + 0.62 * n) : TL.c1;
  const tf = Math.max(c1, 2.0);                            // when the ta-da wave + big notes play (tiny counts wait for the drum-roll to feel finished)
  const PC = n <= 6 ? 1 : n <= 14 ? 1.5 : n <= 40 ? 1.9 : 2.5;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const te = Array.from({ length: n }, (_, i) => c0 + easeInv((i + 1) / n) * (c1 - c0)); if (n) te[n - 1] = c1;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.2; pmrem.dispose();
  disposables.push(envTex);

  // ---------- the horn (built to n valves) ----------
  const L = layout(n); const body = trumpetBody(n);
  const cx = L.xEnd / 2 - 1, cy = -3;                       // pivot near the middle of the horn
  const brass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.72, envMap: envTex, envMapIntensity: 1.6 }); disposables.push(brass);
  const hero = new THREE.Group(); scene.add(hero);
  const bodyO = toObject(body.vox, { jitter: 0.03, center: [cx, cy, 0] }, { solid: brass }); hero.add(bodyO);
  const unitGeoms = Array.from({ length: Math.min(3, Math.max(1, n)) }, (_, i) => mesh(valveUnit(L, i), { jitter: 0.03 }).solid);
  const pistonGeo = mesh(piston(L), { jitter: 0.02 }).solid; disposables.push(pistonGeo, ...unitGeoms);
  const pearl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25, envMap: envTex, envMapIntensity: 0.8 }); disposables.push(pearl);
  const nU = Math.max(1, n);
  const unitMeshes = unitGeoms.map((g, k) => { const cnt = Math.ceil((nU - k) / 3); const m = new THREE.InstancedMesh(g, brass, Math.max(1, cnt)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; hero.add(m); return m; });
  const pistons = new THREE.InstancedMesh(pistonGeo, pearl, nU); pistons.castShadow = true; pistons.receiveShadow = true; pistons.frustumCulled = false; hero.add(pistons);
  const vx = (i) => L.xv0 + L.P * (i + 0.5) - cx;           // valve i's x in hero space
  const dummy = new THREE.Object3D();
  const hideAll = () => { dummy.scale.setScalar(0); dummy.updateMatrix(); unitMeshes.forEach((m) => { for (let j = 0; j < m.count; j++) m.setMatrixAt(j, dummy.matrix); }); for (let j = 0; j < nU; j++) pistons.setMatrixAt(j, dummy.matrix); };
  hideAll();
  const ypiston = 7.6 - cy;

  // ---------- stage (scaled with the horn so a huge guess still fits) ----------
  const VW = Math.max(88, (L.xEnd + 26) * 1.0); const sc = VW / 88;
  const FLOORY = -29;
  const bg = new THREE.Group(); bg.position.y = FLOORY; bg.scale.setScalar(sc); scene.add(bg);
  const floorO = toObject(stageFloor(-130, 130, -66, Math.round(100 + 70 * (sc - 1))), { jitter: 0.04, castShadow: false }); floorO.position.y = 0; bg.add(floorO);
  const sky = toObject(skyline(280), { jitter: 0.03, castShadow: false }, { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: '#a9a6d6' }) }); sky.position.set(-4, 0, -68); bg.add(sky);
  const sky2 = toObject(skyline(280, 11), { jitter: 0.03, castShadow: false }, { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: '#6d6aa8' }) }); sky2.position.set(6, 5, -82); sky2.scale.set(1, 1.15, 1); bg.add(sky2);
  const cs = toObject(trumpetCase(), { jitter: 0.04 }); cs.position.set(-22, 0.5, 52); cs.rotation.y = 0.3; bg.add(cs);
  const lid = toObject(caseLid(), { jitter: 0.04 }); lid.position.set(0, 5, -8); lid.rotation.x = -0.32; cs.add(lid);
  const mic = toObject(micStand(), { jitter: 0.04 }); mic.position.set(37, 0.5, 30); mic.rotation.y = -0.4; bg.add(mic);
  const wd = toObject(wedge(), { jitter: 0.04 }); wd.position.set(10, 0.5, 66); wd.rotation.y = 0.12; bg.add(wd);
  // crescent moon (glow voxels), upper right, like the other scenes
  const moon = new THREE.Group(); { const mv = toObject(crescent(), { jitter: 0 }); moon.add(mv); } moon.position.set(26, 66, -90); moon.scale.setScalar(1.15); bg.add(moon);

  // ---------- notes (instanced voxel eighth notes, tinted) + flashes + sparks ----------
  const noteGeo = mesh(note(), { center: [0, 0, 0.5], jitter: 0, aoStrength: 0.4 }).solid; disposables.push(noteGeo);
  const noteMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(noteMat);
  const NN = 30; const notes = new THREE.InstancedMesh(noteGeo, noteMat, NN); notes.frustumCulled = false; ov.add(notes);
  const ncol = ['#ffd23f', '#ff7ab0', '#5fd4f4', '#ffffff', '#b79cff', '#7dffb0'].map((c) => new THREE.Color(c)); for (let i = 0; i < NN; i++) notes.setColorAt(i, ncol[i % ncol.length]);
  const noteJobs = [];   // { t0, dir:[dx,dy], size, i }
  const E = Math.min(n, 22); for (let j = 0; j < E; j++) { const vi = n <= 22 ? j : Math.min(n - 1, Math.round((j + 1) * n / E) - 1); noteJobs.push({ t0: te[vi] + 0.03, big: false, a: (hash3(j, 3, 9) - 0.5) * 0.9, i: j }); }
  for (let k = 0; k < 6; k++) noteJobs.push({ t0: tf + 0.06 + k * 0.1, big: true, a: -1.1 + k * 0.44 + (hash3(k, 5, 1) - 0.5) * 0.2, i: E + k });
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const pxPerUnit = H / (VW / aspect);
  const glowPts = (cnt, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cnt * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cnt * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; disposables.push(g, m); return p; };
  const flashN = Math.min(nU, 60); const flash = glowPts(flashN + 2, 11 * Math.max(0.55, 1 / Math.sqrt(sc))); ov.add(flash);
  const fP = flash.geometry.attributes.position, fC = flash.geometry.attributes.color;
  // star glints (4 diamonds) that fly off a valve button on its ding
  const NS = 36; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff0a8', toneMapped: false }), NS); spk.frustumCulled = false; ov.add(spk); disposables.push(spk.geometry, spk.material);

  // ---------- light: warm stage key, cool rim, gold spotlight beams + pool on the floor ----------
  scene.add(new THREE.HemisphereLight('#b9b4ff', '#3a2450', 0.95));
  const key = new THREE.DirectionalLight('#ffe2b4', 2.7); key.position.set(-50, 90, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  const sb = 62 * sc; Object.assign(key.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 1, far: 400 * sc }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.position.multiplyScalar(sc); scene.add(key);
  const rim = new THREE.DirectionalLight('#9d8bff', 1.5); rim.position.set(60, 30, -50); scene.add(rim);
  const warm = new THREE.PointLight('#ffb050', 0, 160, 1.3); scene.add(warm);
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }); disposables.push(beamMat);
  const beams = [];
  for (const sx of [-1, 1]) { const H0 = 150 * sc, R0 = 24 * sc; const g = new THREE.ConeGeometry(R0, H0, 28, 16, true); const pos = g.attributes.position; const col = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) { const k = clamp01((pos.getY(i) + H0 / 2) / H0); const a = k < 0.5 ? 0.075 * (k * 2) ** 1.4 : 0.075 * Math.max(0, 1 - (k - 0.5) * 2) ** 0.7; col.set([1, 0.82, 0.42, a], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); disposables.push(g);
    const m = new THREE.Mesh(g, beamMat); m.renderOrder = 3; m.frustumCulled = false; const tip = new THREE.Vector3(sx * 62 * sc, 118 * sc + FLOORY, -26 * sc); const tgt = new THREE.Vector3(sx * -4, FLOORY + 2, 0);
    // cone's tip is at +y; point it from the lamp (tip) to the stage
    const dir = new THREE.Vector3().subVectors(tgt, tip).normalize(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); m.position.copy(tip).addScaledVector(dir, H0 / 2); beams.push(m); ov.add(m); }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#ffcf70', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, toneMapped: false })); disposables.push(pool.geometry, pool.material);
  pool.rotation.x = -Math.PI / 2; pool.scale.set(90 * sc, 50 * sc, 1); pool.position.set(0, FLOORY + 0.2, 6 * sc); pool.renderOrder = 2; ov.add(pool);

  // ---------- camera ----------
  const hh = VW / aspect / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400 * sc);
  const dir = new THREE.Vector3(0.12, 0.25, 1).normalize(); const target = new THREE.Vector3(0, -4, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(5.5 + 2.4 * k, -5, 0); cam.position.copy(target).addScaledVector(dir, 700 * sc); cam.lookAt(target); cam.zoom = 1.02 - 0.05 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6 * Math.max(1, sc * 0.6), distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmpV = new THREE.Vector3(), mouth = new THREE.Vector3(), mdir = new THREE.Vector3(), up3 = new THREE.Vector3(0, 1, 0), btn = new THREE.Vector3();
  const nrm = (p) => p;
  function update(t) {
    place(t);
    const ts = t - c1, tfs = t - tf;
    // hero pose: hover bob, a slow turn that shows the bell, and a little squash when the valves play
    const bob = 1.1 * Math.sin(t * 2.3);
    hero.position.set(0, 0.5 + bob, 0); hero.rotation.set(0, -0.5 + 0.12 * smooth(seg(t, 0, TL.D)), 0.4 + 0.012 * Math.sin(t * 1.7));
    const nudge = tfs > 0 ? Math.exp(-7 * tfs) * Math.sin(tfs * 22) : 0; hero.rotation.z += 0.012 * nudge; hero.scale.setScalar(1 + 0.012 * nudge);
    hero.updateMatrixWorld(true);
    // valves: pop onto the tube (backOut), a finger-press dip on arrival, and a left-to-right press wave on the stop
    let cnt = 0;
    for (let i = 0; i < n; i++) {
      const b = t - te[i]; let s = 0, dip = 0;
      if (b >= 0) { cnt++; s = b < 0.15 ? Math.max(0.001, backOut(b / 0.15)) : 1; const b2 = b - 0.1; dip = b2 > 0 && b2 < 0.3 ? Math.sin(Math.min(1, b2 / 0.3) * Math.PI) * 2.9 * (1 + 0.1 * Math.cos(b2 * 20)) : 0; }
      const wv = tfs - 0.04 - (n > 1 ? 0.5 * i / Math.max(1, n - 1) : 0); const wdip = wv > 0 && wv < 0.24 ? Math.sin(wv / 0.24 * Math.PI) * 3.1 : 0;
      const x = vx(i); const um = unitMeshes[i % 3]; const j = Math.floor(i / 3);
      dummy.position.set(x, -cy, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); um.setMatrixAt(j, dummy.matrix);
      dummy.position.set(x, -cy + 7.6 * s - dip * s - wdip * s, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); pistons.setMatrixAt(i, dummy.matrix);
      // flash at the valve button
      if (i < flashN) { const fb = t - te[i], wf = tfs - 0.04 - (n > 1 ? 0.5 * i / Math.max(1, n - 1) : 0); const k = (fb >= 0 ? Math.exp(-fb * 8) * 0.9 : 0) + (wf > 0 ? Math.exp(-wf * 9) * 0.5 : 0);
        btn.set(x, -cy + 13.2, 1.5).applyMatrix4(hero.matrixWorld); fP.setXYZ(i, btn.x, btn.y, btn.z); fC.setXYZ(i, 1.0 * k, 0.82 * k, 0.4 * k); }
    }
    unitMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); pistons.instanceMatrix.needsUpdate = true;
    // bell mouth in world space (notes + flash come out of it)
    mouth.set(L.xEnd - cx, -cy, 0).applyMatrix4(hero.matrixWorld); mdir.set(1, 0.12, 0).transformDirection(hero.matrixWorld);
    const bellK = Math.min(1.2, (tfs > 0 ? Math.exp(-tfs * 4) * 1.2 : 0) + (n ? cnt / Math.max(8, n) * 0.18 : 0));
    fP.setXYZ(flashN, mouth.x, mouth.y, mouth.z + 2); fC.setXYZ(flashN, 1.0 * bellK, 0.78 * bellK, 0.36 * bellK); fP.setXYZ(flashN + 1, mouth.x, mouth.y, mouth.z); fC.setXYZ(flashN + 1, 0, 0, 0);
    fP.needsUpdate = fC.needsUpdate = true;
    // notes fly out of the bell: along the bell axis, drifting up, wobbling, shrinking away
    const camRight = tmpV.set(1, 0, 0).applyQuaternion(cam.quaternion);
    let ni = 0;
    for (const job of noteJobs) { const b = t - job.t0; if (b < 0 || b > 1.25 || ni >= NN) continue;
      const k = b / 1.25; const sp = job.big ? 30 : 20; const grow = job.big ? 0.8 : 0.6;
      const sz = grow * Math.min(1, b / 0.12) * (1 - smooth(seg(k, 0.72, 1))) * (job.big ? 1.1 : 1) * (0.9 + 0.2 * hash3(job.i, 1, 1));
      const away = 1 - Math.exp(-3.2 * b);
      dummy.position.set(mouth.x + mdir.x * sp * away * 0.55 + camRight.x * Math.sin(b * 5 + job.i) * 1.6, mouth.y + 6 * away + 15 * b * (0.6 + job.a * 0.5) + (job.big ? 10 : 4) * away, mouth.z + mdir.z * sp * away * 0.55 + 6 + camRight.z * 0);
      dummy.position.x += job.a * 17 * away * (job.big ? 1.2 : 0.8) - (job.big ? 10 : 0) * away;
      dummy.rotation.set(0, Math.atan2(dir.x, dir.z), 0.18 * Math.sin(b * 6 + job.i * 2)); dummy.scale.setScalar(Math.max(0.0001, sz)); dummy.updateMatrix(); notes.setMatrixAt(ni, dummy.matrix);
      notes.setColorAt(ni, ncol[job.i % ncol.length]); ni++; }
    dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = ni; i < NN; i++) notes.setMatrixAt(i, dummy.matrix);
    notes.instanceMatrix.needsUpdate = true; if (notes.instanceColor) notes.instanceColor.needsUpdate = true;
    // spark glints on the stop (a ring around the first/last valve + the bell)
    for (let i = 0; i < NS; i++) { const b = tfs - 0.02 - (i % 6) * 0.03; const on = tfs > 0 && b > 0 && b < 0.5; const a = i / NS * Math.PI * 2 + 0.7 * hash3(i, 2, 2); const r = 4 + 18 * (1 - Math.exp(-6 * Math.max(0, b))) * (0.7 + 0.5 * hash3(i, 7, 7));
      const org = i % 3 === 0 ? mouth : (btn.set(vx(Math.max(0, n - 1)), -cy + 12, 2).applyMatrix4(hero.matrixWorld), btn);
      dummy.position.set(org.x + Math.cos(a) * r * (i % 3 === 0 ? 1.1 : 0.9), org.y + Math.sin(a) * r * 0.8, org.z + 8); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(on ? 1.5 * (1 - b / 0.5) * (i % 2 ? 1 : 0.7) : 0); dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    // warm light follows the action and swells with the count
    const prog = n ? cnt / n : 0; warm.position.set(mouth.x - 20, mouth.y + 18, mouth.z + 40); warm.intensity = 40 + 260 * prog * (n ? 1 : 0) + (tfs > 0 ? 320 * Math.exp(-tfs * 5) : 0);
    pool.material.opacity = 0.45 + 0.1 * Math.sin(t * 3) + (tfs > 0 ? 0.35 * Math.exp(-tfs * 4) : 0);
    return { count: Math.min(to, cnt), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}

// small crescent moon (glow voxels)
import { Vox } from './voxel.js';
function crescent() { const v = new Vox(); for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const d = Math.hypot(x, y), d2 = Math.hypot(x - 4, y - 2); if (d <= 8.6 && d2 > 7.4) v.set(x, y, 0, '#fff1b8', true); } return v; }
