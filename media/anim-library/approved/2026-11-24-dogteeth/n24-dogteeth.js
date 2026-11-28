// Nov 24 (Kytheros Day 15) answer animation: "Teeth" (How many teeth does an adult dog have?).
// A golden retriever howls at the moon with a GUMMY mouth (no teeth at all). On every count a voxel tooth pops into the gum line with a
// sparkle: canines first, then incisors, premolars, molars (the real dental order); past the real set it grows extra rows like a shark.
// At the guess the jaw CHOMPS once. The jaws are always built to the PLAYER'S number, never the answer. Count UP from 0, stops on the guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3, Vox } from './voxel.js';
import { G, dogHead, dogJaw, dogTongue, dogBody, toothVox, teethSlots, moonVox, grassField, picketFence, treeSil, house, bone, ball, bowl } from './models-n24-dogteeth.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, c1 = 2.4) => { const c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
export const UNIT = 'TEETH';
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const MAXN = 126;
const TIP_H = { incisor: 1.3, canine: 3.1, premolar: 1.9, molar: 1.4 };
const TYPES = ['incisor', 'canine', 'premolar', 'molar'];

export function createScene({ canvas, W, H, from = 0, to = 42, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const n = to;
  const c0 = TL.c0, c1 = n <= 3 ? Math.min(TL.c1, 0.6 + 0.55 * n) : TL.c1;
  const tf = Math.max(c1, 1.9);
  const PC = n <= 8 ? 1 : n <= 24 ? 1.25 : n <= 60 ? 1.6 : 2.1;
  const easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const te = Array.from({ length: n }, (_, i) => c0 + easeInv((i + 1) / n) * (c1 - c0)); if (n) te[n - 1] = c1;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = W / H; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.28; pmrem.dispose();
  disposables.push(envTex);

  const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 }); disposables.push(fur);
  const wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0, envMap: envTex, envMapIntensity: 0.7 }); disposables.push(wet);

  // ---------- the dog ----------
  const dog = new THREE.Group(); scene.add(dog);                       // yaw (3/4 view)
  const bodyO = toObject(dogBody(), { jitter: 0.04 }, { solid: fur }); dog.add(bodyO);
  const neckPivot = new THREE.Group(); neckPivot.position.set(-8, -34, 0); dog.add(neckPivot);
  const head = new THREE.Group(); head.position.set(8, 34, 0); neckPivot.add(head);
  head.add(toObject(dogHead(), { jitter: 0.05 }, { solid: fur }));
  const jawPivot = new THREE.Group(); jawPivot.position.set(...G.hinge); head.add(jawPivot);
  jawPivot.add(toObject(dogJaw(), { jitter: 0.05 }, { solid: fur }));
  jawPivot.add(toObject(dogTongue(), { jitter: 0.04 }, { solid: wet }));

  // ---------- teeth (instanced per type per jaw) ----------
  const slots = teethSlots(n).slice(0, n);
  const toothMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, envMap: envTex, envMapIntensity: 0.9, emissive: '#000000', emissiveIntensity: 0 }); disposables.push(toothMat);
  const geos = {}; for (const ty of TYPES) { geos[ty] = mesh(toothVox(ty), { scale: 0.66, jitter: 0.03 }).solid; disposables.push(geos[ty]); }
  const meshes = {}; const counts = {};
  for (const s of slots) { const k = s.jaw + s.type; counts[k] = (counts[k] || 0) + 1; s.idx = counts[k] - 1; s.key = k; }
  for (const k of Object.keys(counts)) { const jaw = +k[0]; const ty = k.slice(1); const m = new THREE.InstancedMesh(geos[ty], toothMat, counts[k]); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; (jaw ? jawPivot : head).add(m); meshes[k] = m; }
  const dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
  const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  const setTooth = (s, k) => { const m = meshes[s.key]; if (k <= 0) { m.setMatrixAt(s.idx, zeroM); return; }
    const sc = Math.max(0.0001, backOut(clamp01(k))); dummy.position.set(s.p[0], s.p[1], s.p[2]); dummy.rotation.set(s.jaw ? Math.PI : 0, s.yaw, 0); dummy.scale.set(sc, Math.max(0.01, sc * (1 + 0.45 * (s.row || 0))), sc); dummy.updateMatrix(); m.setMatrixAt(s.idx, dummy.matrix); };
  slots.forEach((s) => setTooth(s, 0)); Object.values(meshes).forEach((m) => { m.instanceMatrix.needsUpdate = true; });

  // ---------- backyard ----------
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const VW = 88; const FLOORY = -43;
  const bg = new THREE.Group(); scene.add(bg);
  const skyTex = (() => { const hgt = 256, d = new Uint8Array(hgt * 4); const stops = [[0, '#02041a'], [0.45, '#070b40'], [0.7, '#14146a'], [0.88, '#3a1c7a'], [1, '#8a2f86']];
    const col = (hex) => new THREE.Color(hex); for (let i = 0; i < hgt; i++) { const u = 1 - i / (hgt - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; } const k = (u - a[0]) / (b[0] - a[0] || 1); const c = col(a[1]).lerp(col(b[1]), k).convertLinearToSRGB();
      d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 1, hgt); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; })(); disposables.push(skyTex);
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, depthWrite: false })); skyPlane.position.set(0, 40, -150); bg.add(skyPlane); disposables.push(skyPlane.geometry, skyPlane.material);
  { const sv = new Vox(); for (let i = 0; i < 70; i++) { const x = Math.round((hash3(i, 1, 1) - 0.5) * 220), y = Math.round(-6 + hash3(i, 2, 2) * 110); const c = i % 5 === 0 ? '#ffe9a8' : '#cfd6ff'; sv.set(x, y, 0, c, true); if (i % 6 === 0) { sv.set(x + 1, y, 0, c, true); sv.set(x - 1, y, 0, c, true); sv.set(x, y + 1, 0, c, true); sv.set(x, y - 1, 0, c, true); } }
    const so = toObject(sv, { jitter: 0, castShadow: false }); so.position.set(0, 0, -140); so.scale.setScalar(0.8); bg.add(so); }
  const moon = toObject(moonVox(), { jitter: 0 }); moon.position.set(31, 4, -110); moon.scale.setScalar(0.62); bg.add(moon);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gTex, color: '#fff0b0', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.set(80, 80, 1); halo.position.set(31, 4, -112); bg.add(halo); disposables.push(halo.geometry, halo.material);
  const sil = (v, x, y, z, s = 1, col = '#4a4a8c') => { const o = toObject(v, { jitter: 0.03, castShadow: false }, { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, color: col }) }); o.position.set(x, y, z); o.scale.setScalar(s); bg.add(o); return o; };
  sil(treeSil(40, 1), -84, FLOORY + 1, -60, 1.4, '#ffffff'); sil(treeSil(34, 4), 70, FLOORY + 1, -66, 1.3, '#ffffff');
  sil(house(), -62, FLOORY + 1, -84, 1.25, '#ffffff');
  const fence = sil(picketFence(260), -120, FLOORY, -34, 1.0, '#ffffff'); fence.scale.set(1, 1, 1);
  const grass = toObject(grassField(-120, 120, -34, 130), { jitter: 0.04, castShadow: false }); grass.position.set(0, FLOORY, 0); grass.scale.setScalar(1); grass.receiveShadow = true; bg.add(grass);
  const prop = (v, x, y, z, ry = 0, s = 1) => { const o = toObject(v, { jitter: 0.04 }); o.position.set(x, FLOORY + y, z); o.rotation.y = ry; o.scale.setScalar(s); bg.add(o); return o; };
  prop(bone(), -8, 3.2, 46, 0.35, 1.2); prop(ball(), 34, 4.4, 44, 0, 1.15); prop(bowl(), 44, 0.5, 18, 0, 1);

  // ---------- fx: sparkle flashes at each tooth + glint diamonds ----------
  const pxPerUnit = H / (VW / aspect);
  const NF = 28; const flashG = new THREE.BufferGeometry(); flashG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3)); flashG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3));
  const flashM = new THREE.PointsMaterial({ size: 7.5 * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flashG, flashM); flash.frustumCulled = false; ov.add(flash); disposables.push(flashG, flashM);
  const NS = 40; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fffbe0', toneMapped: false }), NS); spk.frustumCulled = false; ov.add(spk); disposables.push(spk.geometry, spk.material);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#8f9cff', '#2a1a44', 0.55));
  const key = new THREE.DirectionalLight('#ffd9a8', 1.9); key.position.set(-60, 90, 80); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#9fb4ff', 2.2); rim.position.set(50, 40, -70); scene.add(rim);
  const mouthLight = new THREE.PointLight('#ff9ab0', 0, 90, 1.4); scene.add(mouthLight);

  // ---------- camera ----------
  const hh = VW / aspect / 2; const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.1, 0.2, 1).normalize(); const target = new THREE.Vector3(0, -4, 0);
  const place = (t) => { const k = smooth(seg(t, 0, TL.D)); target.set(7 + 1.2 * k, -8, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 1.2 + 0.03 * k; cam.updateProjectionMatrix(); };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.65; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmp = new THREE.Vector3(); const tipV = new THREE.Vector3(); const fP = flashG.attributes.position, fC = flashG.attributes.color;
  const tipOf = (s, out) => { out.set(s.p[0], s.p[1] + (s.jaw ? 1 : -1) * TIP_H[s.type] * 0.9, s.p[2] + (s.type === 'incisor' ? 0 : 0.5)); (s.jaw ? jawPivot : head).localToWorld(out); return out; };
  function update(t) {
    place(t);
    const ts = t - c1, tfs = t - tf;
    // pose: howl at the moon, a little bob; every tooth nudges the head; one big CHOMP on the guess
    let nudge = 0; for (let i = 0; i < n; i++) { const b = t - te[i]; if (b > 0 && b < 0.3) nudge += Math.sin(b * 22) * Math.exp(-b * 11) * (n > 40 ? 0.35 : 1); }
    dog.position.set(0, 0, 0); dog.rotation.set(0, -0.32, 0);
    const bob = 0.7 * Math.sin(t * 2.4);
    neckPivot.position.set(-8, -34 + bob + 0.6 * nudge, 0); neckPivot.rotation.set(0, 0, 0.10 + 0.012 * Math.sin(t * 1.7) + 0.014 * nudge);
    const chomp = tfs > 0 ? (tfs < 0.12 ? smooth(tfs / 0.12) : tfs < 0.4 ? 1 - smooth((tfs - 0.12) / 0.28) : 0) : 0;
    const open = 0.8 + 0.02 * Math.sin(t * 3.1) - 0.5 * chomp;       // jaw angle (rad), 0 = shut
    jawPivot.rotation.set(0, 0, -open);
    head.rotation.set(0, 0, 0.3 + 0.08 * (tfs > 0 && tfs < 0.5 ? Math.sin(tfs * 6.3) * Math.exp(-tfs * 5) : 0));
    // tooth pops
    let cnt = 0; for (let i = 0; i < n; i++) { const k = (t - te[i]) / 0.18; if (t >= te[i]) cnt = i + 1; setTooth(slots[i], k); }
    Object.values(meshes).forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    dog.updateMatrixWorld(true);
    // flashes + glints
    for (let i = 0; i < NF; i++) { fP.setXYZ(i, 0, 0, 0); fC.setXYZ(i, 0, 0, 0); }
    let fi = 0; for (let i = Math.max(0, cnt - NF); i < Math.min(n, cnt + 0); i++) { const b = t - te[i]; if (b < 0 || b > 0.34 || fi >= NF) continue; tipOf(slots[i], tipV); const a = (1 - b / 0.34) ** 1.6; fP.setXYZ(fi, tipV.x, tipV.y, tipV.z + 4); fC.setXYZ(fi, 1.0 * a, 0.92 * a, 0.7 * a); fi++; }
    // the ta-da shine after the chomp: sparkles run down the near teeth
    if (tfs > 0.04 && tfs < 0.5) { const m = Math.min(n, 14); for (let j = 0; j < m && fi < NF; j++) { const s = slots[Math.floor((j / m) * Math.min(n, 42))]; const b = tfs - 0.04 - j * 0.02; if (b < 0 || b > 0.2) continue; tipOf(s, tipV); const a = (1 - b / 0.2); fP.setXYZ(fi, tipV.x, tipV.y, tipV.z + 4); fC.setXYZ(fi, a, 0.95 * a, 0.75 * a); fi++; } }
    fP.needsUpdate = fC.needsUpdate = true;
    for (let i = 0; i < NS; i++) { const idx = Math.max(0, cnt - 1 - i * (n > NS ? Math.ceil(n / NS) : 1)); const s = slots[idx]; const ok = s && i < Math.min(n, NS); const b = ok ? t - te[idx] - 0.02 : -1; const on = ok && b > 0 && b < 0.4 && (idx % 3 === 0 || tfs > 0);
      if (on) { tipOf(s, tipV); const r = 2 + 6 * (1 - Math.exp(-7 * b)); const a = i * 2.4 + idx; dummy.position.set(tipV.x + Math.cos(a) * r, tipV.y + Math.sin(a) * r * 0.9, tipV.z + 5); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(1.2 * (1 - b / 0.4)); } else dummy.scale.setScalar(0);
      dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    tmp.set(14, -6, 8); head.localToWorld(tmp); mouthLight.position.copy(tmp).add(new THREE.Vector3(10, 0, 20)); mouthLight.intensity = 30 + 50 * (n ? cnt / n : 0);
    return { count: Math.min(to, cnt), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
