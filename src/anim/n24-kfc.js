// Nov 24 (Kytheros Day 15) answer animation: "The Secret Recipe".
// Colonel Sanders (white suit, goatee, glasses, string tie) shakes spices into a mixing bowl while a wall of spice jars fills up
// behind him, one jar per tick of the count, until the player's guess; then a striped bucket of chicken and a cheer.
// The jars only ever appear up to the player's number, so nothing hints at the real answer. Count runs UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, hash3 } from './voxel.js';
import { K, JARS, NJ, jar, colonelHead, colonelBody, bowl, mix, bucket, drumstick, cabinet, wall, counter } from './models-n24-kfc.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const outBack = (k) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
// timeline (seconds): 3.6 s including fade in/out; count 0.12 -> 2.75 s, then the cheer + hold
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'SPICES';

const CAB = { x0: -6, w: 38, y0: 29, z: -13 };      // spice cabinet (world units)
const COL = { x: -23, z: -3, s: 1.3, y: -3.5 };      // the Colonel
const COUNTER_Y = 10;

export function createScene({ canvas, W, H, from = 0, to = 11, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const PC = to <= 12 ? 1.5 : to <= 40 ? 1.8 : 2.1;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));
  const popTime = (i) => (to <= 0 ? 9 : TL.c0 + easeInv(Math.min(1, (i + 1 - 1e-4) / to)) * (TL.c1 - TL.c0));   // jar i appears when the count reaches i+1

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.24; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);

  // ---------- the kitchen ----------
  const wallO = toObject(wall(190, 130, -12), { jitter: 0.035, castShadow: false }); add(wallO, -95, -12, -17);
  const cnt = toObject(counter(150, 24), { jitter: 0.03 }); add(cnt, -75, COUNTER_Y, -7);

  // jar grid: pick the biggest jar scale whose shelves can hold `to` jars
  let S = 0.3, cols = 1, rows = 1, ph = 4, pw = 2;
  for (const s of [1, 0.8, 0.64, 0.5, 0.4, 0.3]) {
    const p_h = Math.max(4, Math.round(11 * s)); const c = Math.floor(CAB.w / (7.6 * s)); const r = Math.floor(37 / p_h);
    S = s; cols = c; rows = r; ph = p_h; if (c * r >= to) break;
  }
  pw = CAB.w / cols;
  const cab = toObject(cabinet(CAB.w, rows, ph, 6), { jitter: 0.03 }); add(cab, CAB.x0, CAB.y0, CAB.z - 1);
  const JS = 1.12 * S;                                           // world size of one jar voxel
  const slot = (i) => { const c = i % cols, r = Math.floor(i / cols) % rows; return [CAB.x0 + (c + 0.5) * pw + 0.5, CAB.y0 + r * ph + 0.5 + 0.5 * JS, CAB.z + 2.6]; };

  // ---------- jars: one instanced mesh per variant ----------
  const jarMeshes = JARS.map((_, v) => { const o = toObject(jar(v), { jitter: 0.03, center: [0, 0, 0] }); return o; });
  const jarGeo = jarMeshes.map((o) => o.children[0].geometry); const jarMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05 }); disposables.push(jarMat, ...jarGeo);
  const inst = jarGeo.map((g, v) => { const n = Math.max(1, Math.ceil((to - v) / NJ)); const m = new THREE.InstancedMesh(g, jarMat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const dummy = new THREE.Object3D(); const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  inst.forEach((m) => { for (let j = 0; j < m.instanceMatrix.count; j++) m.setMatrixAt(j, zero); });

  // ---------- the Colonel ----------
  const cG = add(new THREE.Group(), COL.x, COL.y, COL.z); cG.scale.setScalar(COL.s); cG.rotation.y = 0.8;
  const CB = colonelBody(); cG.add(toObject(CB.body, { jitter: 0.03 }));
  const mkArm = (A, piv) => { const sh = new THREE.Group(), fo = new THREE.Group(); sh.position.set(...piv); fo.position.y = CB.elbow; sh.add(toObject(A.up, { jitter: 0.025 }), fo); fo.add(toObject(A.fo, { jitter: 0.025 })); cG.add(sh); return { sh, fo }; };
  const near = mkArm(CB.armR, CB.pivotR), far = mkArm(CB.armL, CB.pivotL);
  const headG = new THREE.Group(); headG.position.set(0, CB.headY, 0); cG.add(headG); headG.add(toObject(colonelHead(), { jitter: 0.03 }));
  // jar in his shaking hand (variant follows the count)
  const hold = new THREE.Group(); near.fo.add(hold); hold.position.set(0, -13.5, 0.5); hold.scale.setScalar(0.78);
  const handJars = JARS.map((_, v) => { const o = toObject(jar(v), { jitter: 0.02 }); o.position.set(0, -4, -0.5); o.visible = v === 0; hold.add(o); return o; });
  const mouth = new THREE.Object3D(); mouth.position.set(0, 4.6, 0); hold.add(mouth);
  const grip = toObject((() => { const g = new THREE.Group(); return null; })() || (() => { const v = jar(0); v.m.clear(); v.box(-2, 0, 2, 2, 2, 2, K.skin); v.box(-2, 3, 2, 2, 3, 2, K.skinD); v.box(-2, 1, 3, -1, 2, 3, K.skin); return v; })(), { jitter: 0.02 }); grip.position.set(0, -4.2, -0.5); hold.add(grip);

  // ---------- bowl + mix + bucket ----------
  const BOWL_S = 1.25;
  const lerp = (a, b, k) => a + (b - a) * k;
  const setArmPose = (ph_, cheer) => {
    const sw = Math.sin(ph_ * 22) * (1 - cheer * 0.7);
    near.sh.rotation.set(lerp(-1.05 + 0.05 * sw, -2.75, cheer), 0, lerp(0, -0.22, cheer)); near.fo.rotation.set(lerp(-0.85 + 0.28 * sw, -0.2 + 0.1 * Math.sin(ph_ * 16), cheer), 0, 0);
    hold.rotation.set(lerp(Math.PI - (-1.9 + 0.33 * sw) + 0.2 * sw, 2.95, cheer), 0, lerp(0, 0.22, cheer));
    far.sh.rotation.set(lerp(-0.35, -2.7, cheer), 0, lerp(0.3, 0.45, cheer)); far.fo.rotation.set(lerp(-0.9, -0.15 + 0.1 * Math.sin(ph_ * 16 + 1), cheer), 0, 0);
  };
  setArmPose(0, 0); cG.updateMatrixWorld(true);
  const mp = new THREE.Vector3(); mouth.getWorldPosition(mp);
  const bowlX = mp.x, bowlZ = mp.z + 0.5, bowlY = COUNTER_Y + 0.5;
  const bowlO = toObject(bowl(), { jitter: 0.03 }); bowlO.scale.setScalar(BOWL_S); add(bowlO, bowlX, bowlY + 0.5, bowlZ);
  const mixMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); disposables.push(mixMat);
  const mixO = toObject(mix(), { jitter: 0.05 }, { solid: mixMat }); mixO.scale.setScalar(BOWL_S); add(mixO, bowlX, bowlY + 2.4 * BOWL_S, bowlZ);
  const bucketO = toObject(bucket(), { jitter: 0.03 }); bucketO.scale.setScalar(0.74); add(bucketO, 22, COUNTER_Y + 0.5, 8);
  bucketO.rotation.y = -0.4;
  [[-2.5, 0, 0.55, 0.3], [2.5, 1, -0.3, -0.5], [0.2, -2, 0.1, 0.9]].forEach(([ox, oz, rz, ry], i) => { const d = toObject(drumstick(), { jitter: 0.03 }); d.scale.setScalar(0.85); d.rotation.set(0.25 * (i - 1), ry, rz); d.position.set(ox, 14, oz); bucketO.add(d); });

  // ---------- particles ----------
  const NB = lite ? 90 : 160, ND = lite ? 28 : 44;
  const mkPool = (n) => { const m = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); scene.add(m); disposables.push(m.material); for (let i = 0; i < n; i++) m.setMatrixAt(i, zero); return m; };
  const burst = mkPool(NB), dust = mkPool(ND);
  const tmpC = new THREE.Color();
  const jarCol = (v) => JARS[v % NJ].c;
  const NSP = 18; const stars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); stars.frustumCulled = false; scene.add(stars); disposables.push(stars.material);
  for (let i = 0; i < NSP; i++) stars.setMatrixAt(i, zero);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#ffe9d0', '#3a1428', 1.0));
  const key = new THREE.DirectionalLight('#fff0dc', 1.8); key.position.set(-40, 110, 100); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -30, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.08; key.shadow.radius = 3; scene.add(key);
  key.target.position.set(2, 30, 0); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#9fb0ff', 0.55); rim.position.set(90, 50, 60); scene.add(rim);
  const lampL = new THREE.PointLight('#ffb050', 380, 120, 1.3); lampL.position.set(10, 62, 8); scene.add(lampL);
  const bowlL = new THREE.PointLight('#ffd890', 120, 40, 1.4); bowlL.position.set(bowlX, bowlY + 12, bowlZ + 6); scene.add(bowlL);

  // ---------- camera ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
  const dir = new THREE.Vector3(0, 0.36, 1).normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  const target = new THREE.Vector3(); const FRAME = 88;
  const place = (t) => {
    const f = FRAME * (1.012 - 0.012 * smooth(seg(t, 0, TL.D)));
    target.set(0, (f / 2 - 7) / up.y, 0);
    const hh = f / 2; cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.copy(target).addScaledVector(dir, 600); cam.lookAt(target);
  };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.4, distanceExponent: 1.5, thickness: 3, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const white = new THREE.Color('#ffffff'), gold = new THREE.Color('#e8bf74');
  const mouthW = new THREE.Vector3();
  function update(t) {
    const p = prog(t); const count = Math.min(to, Math.max(from, Math.floor(to * p + 1e-6))); const ts = t - TL.c1;
    place(t);
    const cheer = ts > 0 ? smooth(seg(ts, 0, 0.3)) : 0;
    const shk = t < TL.c1 ? 1 : Math.max(0, 1 - ts * 3);
    const phs = t * shk + (1 - shk) * TL.c1;
    setArmPose(t, cheer);
    headG.rotation.set(0.05 * Math.sin(t * 11) * shk + cheer * -0.12, -0.38 + 0.06 * Math.sin(t * 5.5), 0.05 * Math.sin(t * 7)); headG.position.y = CB.headY + (0.35 * Math.abs(Math.sin(t * 11)) * shk) + cheer * 1.0;
    cG.position.y = COL.y + cheer * 0.8 * Math.abs(Math.sin(ts * 9)) * (ts > 0 ? Math.exp(-ts * 2) : 0);
    cG.rotation.y = 0.8 - cheer * 0.25;
    handJars.forEach((o, v) => { o.visible = v === ((count - 1 + NJ * 4) % NJ) || (count === 0 && v === 0); });
    cG.updateMatrixWorld(true); mouth.getWorldPosition(mouthW);
    // mix in the bowl fills and turns golden with the count's progress (never the answer)
    mixO.position.y = bowlY + (2.2 + 2.0 * p) * BOWL_S; mixMat.color.lerpColors(white, gold, smooth(clamp01(p * 1.2)));
    // jars
    for (let i = 0; i < to; i++) {
      const a = t - popTime(i); const m = inst[i % NJ]; const j = Math.floor(i / NJ);
      if (a < 0) { m.setMatrixAt(j, zero); continue; }
      const k = clamp01(a / 0.26); const e = outBack(k); const sc = JS * Math.max(0.01, e);
      const [x, y, z] = slot(i); dummy.position.set(x, y - 0.5 * JS + 0.5 * JS * Math.max(0.01, e) + (1 - smooth(k)) * 5.5 * S, z); dummy.rotation.set(0, 0, (1 - k) * 0.35 * (i % 2 ? 1 : -1)); dummy.scale.setScalar(sc); dummy.updateMatrix(); m.setMatrixAt(j, dummy.matrix);
    }
    inst.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    // pop bursts: 4 small cubes in the jar's spice colour (+ a gold glint) per jar, only for the most recent jars
    let nb = 0; const i0 = Math.max(0, Math.floor(to * ease(seg(t - 0.5, TL.c0, TL.c1)) )), i1 = Math.min(to, count);
    for (let i = 0; i < NB; i++) burst.setMatrixAt(i, zero);
    for (let i = i0; i < i1; i++) {
      const a = t - popTime(i); if (a < 0 || a > 0.5) continue; const [x, y, z] = slot(i);
      for (let k = 0; k < 4; k++) {
        const idx = (i * 4 + k) % NB; const ang = (k / 4) * Math.PI * 2 + hash3(i, k, 2) * 1.5; const sp = (6 + hash3(i, k, 5) * 7) * (0.6 + 0.4 * S);
        const sz = (0.55 + hash3(i, k, 7) * 0.35) * (0.5 + 0.5 * S) * (1 - a / 0.5);
        dummy.position.set(x + Math.cos(ang) * sp * a, y + 0.8 * JS * 4 * 0.6 + Math.sin(ang) * sp * a * 0.7 - 14 * a * a + 4 * a, z + 4 + Math.cos(ang + 1) * 2 * a); dummy.rotation.set(0, 0, a * 6); dummy.scale.setScalar(Math.max(0.001, sz)); dummy.updateMatrix();
        burst.setMatrixAt(idx, dummy.matrix); burst.setColorAt(idx, tmpC.set(k === 3 ? '#ffe27a' : jarCol(i)));
      }
      nb++;
    }
    burst.instanceMatrix.needsUpdate = true; if (burst.instanceColor) burst.instanceColor.needsUpdate = true;
    // spice dust falling from the shaker into the bowl
    const on = t > TL.c0 - 0.06 && t < TL.c1 + 0.4 ? (t < TL.c1 ? 1 : Math.max(0, 1 - (t - TL.c1) / 0.4)) : 0;
    const vcol = jarCol((count + NJ * 4) % NJ || 0);
    for (let i = 0; i < ND; i++) {
      const life = 0.34, ph0 = (i / ND), age = ((t * 3.2 + ph0) % 1) * life; const te = t - age;
      const drop = Math.max(0, mouthW.y - (bowlY + 4)); const fall = Math.min(drop, 20 * age * age + 6 * age);
      const sx = (Math.sin(te * 22) - Math.sin(t * 22)) * 1.1 * 0.3;
      const live = on > 0 && fall < drop + 0.01 ? 1 : 0;
      dummy.position.set(mouthW.x + sx + (hash3(i, 3, 1) - 0.5) * 1.6, mouthW.y - fall, mouthW.z + (hash3(i, 4, 1) - 0.5) * 1.6); dummy.rotation.set(0, 0, age * 8);
      const s = live * on * (1.5 + hash3(i, 5, 1) * 0.9) * (1 - 0.5 * age / life); dummy.scale.setScalar(Math.max(0.0001, s)); dummy.updateMatrix(); dust.setMatrixAt(i, dummy.matrix);
      dust.setColorAt(i, tmpC.set(hash3(i, 9, 9) < 0.28 ? '#ffe9b0' : vcol));
    }
    dust.instanceMatrix.needsUpdate = true; if (dust.instanceColor) dust.instanceColor.needsUpdate = true;
    // end-of-count gold sparks over the shelves
    for (let i = 0; i < NSP; i++) {
      if (ts < 0 || ts > 0.7) { dummy.scale.setScalar(0); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); continue; }
      const a = (i / NSP) * Math.PI * 2 + 0.2, r = (10 + hash3(i, 2, 2) * 16) * (1 - (1 - ts / 0.7) ** 2);
      dummy.position.set(CAB.x0 + CAB.w / 2 + Math.cos(a) * r * 1.2, CAB.y0 + 17 + Math.sin(a) * r * 0.85, CAB.z + 6); dummy.rotation.set(0, 0, Math.PI / 4 + ts * 3); dummy.scale.setScalar(Math.max(0.001, (1.4 + hash3(i, 3, 3)) * (1 - ts / 0.7))); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); inst.forEach((m) => m.dispose()); burst.dispose(); dust.dispose(); stars.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
