// Daily 2026-11-22 Q6 answer animation: "Measuring General Sherman". The giant sequoia stands in its fenced grove (ranger and
// tourists at the rail for scale). A gold surveyor's tape climbs from the roots while the camera rises with it and pulls back;
// feet tick up 0 -> guess and the tape's level line lands exactly on the treetop. The tree is always built to the PLAYER'S
// number (its tip = the guess), so it never hints at the answer. Transparent canvas over the site's starry sky.
// createShermanScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), degrade(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, hash3, rng } from './voxel.js';
import { pine } from './models.js';
import { SQ, TH, trunkR, sequoia, cone, ranger, tourist, fenceRing } from './models-n22q6.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
// timeline (seconds). Whole thing is 3.6 s including fade in/out.
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const PCOUNT = 2.6; const ease = (k) => 1 - (1 - k) ** PCOUNT;
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
const smax = (a, b, k) => { const hh = clamp01(0.5 + 0.5 * (a - b) / k); return lerp(b, a, hh) + k * hh * (1 - hh); };

export function createShermanScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const aspect = W / H;

  // ---------- scale + framing (all in feet; the tree's tip is exactly at the guess) ----------
  const s = to / TH;                                   // feet per template voxel
  const Rb = trunkR(0) * s;                            // root-flare radius
  const rf = Rb + Math.min(8, Math.max(2.5, 0.5 * to));   // fence ring radius
  const Vend = Math.max(to / 0.72, 22);                // final view height: the whole tree + ground
  const V0 = Math.min(Vend, Math.max(24, 2.6 * Rb + 16));   // first view: close on the roots, people readable
  const YAW = -0.3, EL = 0.16;                         // camera from the front-left, a little above
  const DIR = new THREE.Vector3(Math.sin(YAW) * Math.cos(EL), Math.sin(EL), Math.cos(YAW) * Math.cos(EL));
  const RIGHT = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
  const DIST = 2.2 * Vend + 200;
  const frameAt = (k) => { const c = to * k, V = V0 * (Vend / V0) ** k;
    const gEnd = 0.06 + 0.24 * clamp01((40 - to) / 30);   // small trees: keep the ground higher in the frame
    const yb = smax(-lerp(0.2, gEnd, k) * V, c - 0.75 * V, 0.06 * V); return { c, V, yb }; };

  const noCast = (o) => o.traverse((m) => { if (m.isMesh) m.castShadow = false; });

  // ---------- ground slab: forest duff, sorrel/fern patches, a path ring round the fence ----------
  const gs = Math.max(1, Vend * aspect / 150);         // ground cell size (ft)
  const zFront = rf + 10 + 0.1 * Vend, NX = Math.ceil((0.62 * Vend * aspect + 24) / gs);
  const CZ0 = -Math.ceil((0.36 * Vend + 30) / gs), CZ1 = Math.floor(zFront / gs), DEPTH = 4;
  const G = new Vox();
  const noise = (x, z, f) => { const a = Math.sin(x * f + 1.3) * Math.cos(z * f * 1.3 - 0.7) + 0.6 * Math.sin((x + z) * f * 2.1 + 2.2); return a; };
  for (let cx = -NX; cx <= NX; cx++) for (let cz = CZ0; cz <= CZ1; cz++) {
    const x = cx * gs, z = cz * gs, d = Math.hypot(x, z); const hsh = hash3(cx, 5, cz);
    let c = hsh < 0.3 ? SQ.duffL : hsh < 0.42 ? SQ.duffD : SQ.duff;
    const green = noise(x / Math.max(1, s * 6), z / Math.max(1, s * 6), 0.9);
    if (green > 0.75 && d > rf + 6) c = hsh < 0.5 ? SQ.fern : '#3f8434';
    if (d > rf + 1 && d < rf + 6) c = hsh < 0.25 ? SQ.pathD : SQ.path;   // paved loop trail
    if (hsh > 0.985 && d > rf + 6) c = SQ.rock;
    const edge = cz === CZ1 || cx === -NX || cx === NX;
    G.set(cx, -1, cz, c);
    if (edge) for (let y = -2; y >= -DEPTH; y--) G.set(cx, y, cz, y === -2 ? SQ.soil : (hash3(cx, y, cz) < 0.2 ? SQ.rock : SQ.soilD));
    if (c === SQ.fern && hash3(cx, 9, cz) < 0.35) G.set(cx, 0, cz, hash3(cx, 8, cz) < 0.5 ? SQ.fernL : SQ.fern);   // fern tufts
  }
  const ground = toObject(G, { scale: gs, center: [0, -0.5, 0], jitter: 0.05 }); noCast(ground); scene.add(ground);

  // ---------- background grove (other sequoias + firs), pushed back into the navy fog ----------
  const seq = to > 0 ? sequoia(7) : null;
  const treeObj = seq ? toObject(seq.vox, { scale: 1, center: [0, -0.5, 0], jitter: 0.06 }) : null;
  const tree = new THREE.Group(); scene.add(tree);
  if (treeObj) { treeObj.scale.setScalar(s); tree.add(treeObj); }
  else { const cn = toObject(cone(), { scale: 0.25, center: [0, -0.5, 0] }); cn.rotation.z = 1.2; cn.position.set(0, 0.25, 0); tree.add(cn); }
  const grove = new THREE.Group(); scene.add(grove);
  if (seq) {
    const bgMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: '#8a86b8' });
    const geo = treeObj.children[0].geometry; const R = rng(4);
    for (const [fx, fz, fh, mir] of [[-0.42, -0.2, 0.62, 1], [0.36, -0.26, 0.7, -1], [-0.7, -0.3, 0.5, -1], [0.66, -0.16, 0.48, 1], [0.12, -0.34, 0.55, 1]]) {
      const m = new THREE.Mesh(geo, bgMat); const k = fh * s; m.scale.set(k * mir, k, k); m.rotation.y = R() * 6.28;
      m.position.set(fx * Vend * aspect, 0, fz * Vend); m.castShadow = false; m.receiveShadow = true; grove.add(m); }
    const pg = toObject(pine(14, 3), { scale: 1, center: [0, -0.5, 0] }).children[0].geometry; const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: '#5c6296' });
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(pg, pm); const k = (0.006 + R() * 0.006) * Vend; m.scale.setScalar(k);
      const side = i % 2 ? 1 : -1; m.position.set(side * (0.22 + R() * 0.45) * Vend * aspect, 0, -(0.06 + R() * 0.2) * Vend); m.rotation.y = R() * 6.28; m.castShadow = false; grove.add(m); }
  }

  // ---------- fence ring + people at the rail (real-size: a ranger is 6 ft) ----------
  if (to >= 30) scene.add(toObject(fenceRing(rf / 0.5), { scale: 0.5, center: [0, -0.5, 0], jitter: 0.05 }));   // no rail round a sapling
  const people = new THREE.Group(); scene.add(people);
  const pz = rf + 3.2;
  const hw = V0 * aspect / 2;                         // spread along the rail so they never hide a small tree
  for (const [mdl, x, sc, ry] of [[ranger(), -0.72 * hw, 0.75, 0.15], [tourist('#e8403a', 'cap'), 0.46 * hw, 0.72, Math.PI * 0.92], [tourist('#5fd4f4'), 0.8 * hw, 0.7, Math.PI * 1.08], [tourist('#ffc21a'), 0.63 * hw, 0.45, Math.PI]]) {
    const o = toObject(mdl, { scale: sc, center: [1, -0.5, 0.5] }); o.position.set(x, 0, pz + (hash3(x, 1, 1) - 0.5)); o.rotation.y = ry + YAW; people.add(o); }

  // ---------- gold surveyor's tape, level line, ticks, sparks (overlay: always readable) ----------
  const glow = (hex) => new THREE.MeshBasicMaterial({ color: hex, toneMapped: false, depthTest: false, depthWrite: false, fog: false, transparent: true });
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const zT = (seq ? 36 * s : 2) + 3;                                         // in front of the whole crown
  let sxT = 0;                                                               // screen x of the tape: a ruler near the right edge of the view
  const tapePos = (y) => new THREE.Vector3((sxT + zT * Math.sin(YAW)) / Math.cos(YAW), y, zT);
  const mk = (m, ro = 10) => { const o = new THREE.Mesh(unit, m); o.renderOrder = ro; o.frustumCulled = false; scene.add(o); return o; };
  const tapeShadow = mk(glow('#6b4300'), 9), tape = mk(glow('#ffc21a'));
  const MAXT = 240; const ticks = new THREE.InstancedMesh(unit, glow('#ffe27a'), MAXT); ticks.renderOrder = 11; ticks.frustumCulled = false; scene.add(ticks);
  const MAXL = 90; const dashes = new THREE.InstancedMesh(unit, glow('#ffd23f'), MAXL); dashes.renderOrder = 11; dashes.frustumCulled = false; scene.add(dashes);
  const tagMat = glow('#fff1a8'); const tag = mk(tagMat, 12); const tagRim = mk(glow('#ffb020'), 11.5); const tipChev = mk(glow('#ffd23f'), 11);
  const MAXS = 160; const sparks = new THREE.InstancedMesh(unit, glow('#ffe9a0'), MAXS); sparks.renderOrder = 12; sparks.frustumCulled = false; scene.add(sparks);
  // falling sequoia needles / bark flakes (screen-wrapped; rush past as the camera climbs)
  const NN = 30; const needles = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ toneMapped: true, fog: false }), NN); needles.frustumCulled = false; scene.add(needles);
  const ncol = [SQ.leafM, SQ.leafL, SQ.leaf, SQ.leafM, SQ.barkL]; for (let i = 0; i < NN; i++) needles.setColorAt(i, new THREE.Color(ncol[i % ncol.length]));
  const dummy = new THREE.Object3D();
  const putI = (im, i, p, sx, sy, sz, rz = 0) => { dummy.position.copy(p); dummy.rotation.set(0, YAW, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); };
  const hideFrom = (im, n, max) => { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = n; i < max; i++) im.setMatrixAt(i, dummy.matrix); im.instanceMatrix.needsUpdate = true; };
  const halfWAt = (y) => { if (!seq) return 1.5; const i = Math.max(0, Math.min(TH, Math.round(y / Math.max(s, 1e-6)))); let w = 0; for (let j = Math.max(0, i - 3); j <= Math.min(TH, i + 3); j++) w = Math.max(w, seq.halfW[j]); return w * s; };

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#3a2a40', 1.15));
  const sun = new THREE.DirectionalLight('#ffe6c4', 3.1); sun.castShadow = true; const sm = lite ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm);
  sun.shadow.bias = -0.0004; sun.shadow.radius = 3; scene.add(sun); scene.add(sun.target);
  const SUND = new THREE.Vector3(-0.55, 0.75, 0.55).normalize();
  const rim = new THREE.DirectionalLight('#a99bff', 0.9); scene.add(rim); scene.add(rim.target);
  scene.fog = new THREE.Fog('#1b2150', DIST + 0.02 * Vend, DIST + 0.42 * Vend);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, DIST * 2 + Vend * 2);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const target = new THREE.Vector3();

  function place(V, yb) {
    target.set(0, (yb + V / 2) / Math.cos(EL), 0);
    cam.left = -V / 2 * aspect; cam.right = V / 2 * aspect; cam.top = V / 2; cam.bottom = -V / 2;
    cam.position.copy(target).addScaledVector(DIR, DIST); cam.lookAt(target); cam.updateProjectionMatrix();
    sun.target.position.copy(target); sun.position.copy(target).addScaledVector(SUND, DIST);
    Object.assign(sun.shadow.camera, { left: -0.8 * V, right: 0.8 * V, top: 0.8 * V, bottom: -0.8 * V, near: 1, far: DIST * 2 + Vend });
    sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.0012 * V;
    rim.target.position.copy(target); rim.position.copy(target).add(new THREE.Vector3(1, 0.4, -0.3).multiplyScalar(DIST));
    if (gt) gt.updateGtaoMaterial({ radius: 0.035 * V, distanceExponent: 1.5, thickness: 0.05 * V, scale: 1.1, samples: 12 });
  }

  const tStop = TL.c1;
  function update(t) {
    const k = prog(t); const { c, V, yb } = frameAt(k); place(V, yb);
    const px = H / V;                                                       // device px per foot
    const u = V / H;                                                        // feet per device px
    // tape from the roots to the current height
    sxT = V * aspect * (0.5 - 0.09);
    const tw = Math.max(3.2 * u, 0.0055 * V);
    tape.position.copy(tapePos(c / 2)); tape.scale.set(tw, Math.max(c, 0.001), tw); tape.rotation.y = YAW; tape.visible = c > 0.01;
    tapeShadow.position.copy(tapePos(c / 2)).addScaledVector(RIGHT, -tw * 0.7); tapeShadow.position.y -= tw * 0.7; tapeShadow.scale.copy(tape.scale); tapeShadow.rotation.y = YAW; tapeShadow.visible = tape.visible;
    // ticks: each tick's length depends only on its own rank spacing on screen (no popping when the zoom changes)
    let n = 0; const ranks = [1, 5, 10, 50, 100, 500, 1000, 5000];
    let step = ranks.find((r) => r * px >= 4) || 5000;
    for (let y = step; y <= c + 1e-6 && n < MAXT; y += step) {
      let r = step; for (const q of ranks) if (q >= step && Math.abs(y / q - Math.round(y / q)) < 1e-6) r = q;
      const L = clamp01((r * px - 4) / 46) * 0.06 * V + 2 * u; const th = Math.max(2.2 * u, 0.0035 * V);
      const p = tapePos(y).addScaledVector(RIGHT, -(tw / 2 + L / 2)); putI(ticks, n++, p, L, th, th);
    }
    hideFrom(ticks, n, MAXT);
    // level line at the current height: dashed from the tape across the tree
    const x1 = Math.min(-(halfWAt(c) + 0.05 * V), sxT - 0.1 * V); const dl = 0.028 * V, gap = 0.016 * V; const lt = Math.max(2.4 * u, 0.004 * V);
    n = 0; for (let sx = sxT - 0.03 * V; sx > x1 + dl && n < MAXL; sx -= dl + gap) {
      const q = tapePos(c).addScaledVector(RIGHT, sx - dl / 2 - sxT); putI(dashes, n++, q, dl, lt, lt); }
    hideFrom(dashes, n, MAXL);
    // tag (glowing diamond on the tape head) + chevron at the far end of the level line
    const ts = t - tStop; const pop = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 16) : 0;
    const tg = 0.034 * V * (1 + 0.5 * Math.max(0, pop)) ; tag.position.copy(tapePos(c)); tag.scale.set(tg, tg, tg); tag.rotation.set(0, YAW, Math.PI / 4);
    tagRim.position.copy(tag.position); tagRim.scale.set(tg * 1.5, tg * 1.5, tg * 1.5); tagRim.rotation.copy(tag.rotation);
    tipChev.position.copy(tapePos(c).addScaledVector(RIGHT, x1 - sxT - 0.01 * V)); tipChev.scale.set(0.02 * V, 0.02 * V, 0.02 * V); tipChev.rotation.set(0, YAW, Math.PI / 4);
    // sparks: trail off the tag while climbing, and a burst at the treetop when it stops
    n = 0;
    for (let j = 0; j < 40; j++) { const te = t - j * 0.03; if (te < TL.c0 || te > tStop) continue; const age = j * 0.03; const k2 = prog(te);
      const ce = to * k2; const rnd = hash3(Math.floor(te * 100), j, 3); const life = 0.6; if (age > life) continue; const f = 1 - age / life;
      const p = tapePos(ce).addScaledVector(RIGHT, (rnd - 0.5) * 0.06 * V + (hash3(j, 2, Math.floor(te * 100)) - 0.5) * age * 0.12 * V); p.y += -age * 0.05 * V;
      const z = 0.009 * V * f; putI(sparks, n++, p, z, z, z, rnd * 3); }
    if (ts > 0 && ts < 0.75) { const top = to; for (let j = 0; j < 36 && n < MAXS; j++) { const a = j / 36 * Math.PI * 2 + hash3(j, 1, 1) * 0.3; const sp = (0.18 + 0.12 * hash3(j, 2, 2)) * V;
        const e = 1 - Math.exp(-4 * ts); const f = 1 - ts / 0.75;
        const p = new THREE.Vector3(0, 0, zT).addScaledVector(RIGHT, Math.cos(a) * sp * e * 0.6); p.y = top + Math.sin(a) * sp * e * 0.5 - 0.05 * V * ts * ts; const z = 0.012 * V * f;
        putI(sparks, n++, p, z, z, z, a); } }
    hideFrom(sparks, n, MAXS);
    // needles drifting down; wrap within the view so the camera climb makes them rush past
    for (let i = 0; i < NN; i++) { const fx = hash3(i, 1, 7) - 0.5, base = hash3(i, 2, 7); const fall = (0.04 + 0.05 * hash3(i, 3, 7)) * t;
      const wy = (base - fall) * V0 * 3; const y = yb + (((wy - yb) / V) % 1 + 1) % 1 * V;
      const p = new THREE.Vector3().addScaledVector(RIGHT, fx * V * aspect * 1.05 + Math.sin(t * 2.4 + i) * 0.01 * V); p.y = y; p.addScaledVector(DIR, 40 * Math.max(s, 0.1));
      const z = (0.0045 + 0.003 * hash3(i, 4, 7)) * V; putI(needles, i, p, z * 1.8, z * 0.6, z * 0.6, t * (2 + 3 * hash3(i, 5, 7)) + i); }
    needles.instanceMatrix.needsUpdate = true;
    // treetop shiver when the tape lands
    tree.rotation.z = ts > 0 ? 0.008 * Math.exp(-3.5 * ts) * Math.sin(ts * 12) : 0;
    const count = t >= tStop ? to : Math.min(to, Math.max(from, Math.round(from + (to - from) * k)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); }); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createShermanScene;
