// Magellan answer animation (ship scene). The Victoria sails left->right while the world scrolls right->left; the count
// ticks down from 270 and sailors tumble off the stern into the wake; it decelerates and stops on the player's number.
// Renders into a transparent canvas inside the game's tower stage, over the site's own starry sky.
// lite: true (phones / low-end) drops GTAO + MSAA and halves the shadow map.
// createShipScene({ canvas, W, H, from, to }) -> { D, update(t) -> { count, pop, fade }, render(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, mesh, hash3, rng } from './voxel.js';
import { carrack, person, cloud } from './models.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
// timeline (seconds). Whole thing is 3.6 s including fade in/out.
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const PCOUNT = 3.0; const ease = (k) => 1 - (1 - k) ** PCOUNT; const easeInv = (e) => 1 - (1 - e) ** (1 / PCOUNT);
const prog = (t) => ease(seg(t, TL.c0, TL.c1));                       // 0..1 progress of the count
const speedN = (t) => (t < TL.c0 || t > TL.c1) ? 0 : (1 - seg(t, TL.c0, TL.c1)) ** (PCOUNT - 1);   // normalised speed (1 at start)

export function createShipScene({ canvas, W, H, from = 270, to = 25, lite = false, ao = !lite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const SCROLL = 78;                                                    // world units scrolled over the whole count
  const scroll = (t) => SCROLL * prog(t);

  // ---------- sea strip: periodic in x so it can wrap while scrolling ----------
  const P = 40, X0 = -60, X1 = 59, Z0 = -14, Z1 = 10, BOT = -8; const md = (x) => ((x % P) + P) % P;
  const wave = (x, z) => Math.round(0.55 * Math.sin(x * 2 * Math.PI * 3 / P + z * 0.5) + 0.4 * Math.sin(x * 2 * Math.PI / P - z * 0.33 + 1.3));
  const S = new Vox(), WATER = new Vox(), CAPS = new Vox();
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const m = md(x);
    S.set(x, BOT - 1, z, (m + z) % 3 ? '#3a4378' : '#2e3668'); S.set(x, BOT - 2, z, '#2a3160'); S.set(x, BOT, z, hash3(m, 0, z) < 0.3 ? '#f2c46b' : '#ffd98a');
    const top = wave(x, z);
    for (let y = BOT + 1; y <= top; y++) WATER.set(x, y, z, y === top ? (hash3(m, 2, z) < 0.05 ? '#4fcdf6' : '#1fb2f0') : (y > BOT + 3 ? '#139ee6' : '#0c7fd2'));
    if (z > Z0 + 1 && z < Z1 - 1 && hash3(m, 9, z) < 0.012) for (let k = 0; k < 2 + (m & 1); k++) CAPS.set(x + k, top + 1, z, '#ffffff');   // whitecaps
  }
  const sea = new THREE.Group(); scene.add(sea);
  sea.add(toObject(S, { jitter: 0.04 }));
  const waterMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.88, roughness: 0.12, emissive: new THREE.Color('#0e9cf0'), emissiveIntensity: 0.7, clearcoat: 1, clearcoatRoughness: 0.2 });
  const water = new THREE.Mesh(mesh(WATER, { jitter: 0.03, aoStrength: 0 }).solid, waterMat); water.receiveShadow = true; water.renderOrder = 2; sea.add(water);
  const caps = toObject(CAPS, { jitter: 0.02 }); caps.position.y = -0.4; caps.children.forEach(m => { m.castShadow = false; }); sea.add(caps);

  // ---------- the Victoria (hull below the waterline removed so no keel shows through the water) ----------
  const SC = 0.9, SX = 5;
  const sv = carrack({ seed: 5, furlCourse: true, shrouds: false }).vox; for (const [k, v] of [...sv.m]) if (v.y < 3) sv.m.delete(k);
  const shipG = new THREE.Group(); shipG.add(toObject(sv, { center: [15, 0, 0], jitter: 0.05 }));
  shipG.scale.setScalar(SC); shipG.rotation.order = 'YXZ'; shipG.rotation.y = 0.22; scene.add(shipG);
  const baseY = -3.6 * SC;
  const pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const geoCache = new Map(); const sailorGeo = (o) => { const k = JSON.stringify(o); if (!geoCache.has(k)) geoCache.set(k, toObject(person(o), { scale: 0.8, center: [1, 0, 0.5] }).children[0].geometry); return geoCache.get(k); };
  for (const [x, y, z, o, ry] of [[3, 11.7, 1.5, { shirt: '#8a1e1a', hat: 'captain', beard: true }, 0.3], [10, 9.2, 2.5, { shirt: '#e85a4f', hat: 'cap' }, 0.2], [13, 9.2, -1, { shirt: '#f4ecd6', beard: true }, -0.4], [17.5, 9.2, 2.6, { shirt: '#5cc46a', hat: 'cap' }, 0.6], [25, 10.7, 1.2, { shirt: '#9b7cf0' }, 0.1]]) {
    const m = new THREE.Mesh(sailorGeo(o), pmat); m.position.set(x - 15, y, z); m.rotation.y = ry; m.castShadow = true; shipG.add(m); }
  // ship group space (keel x 0..30 is centred: -15..15) -> world, ignoring the small bob
  const cy = Math.cos(0.22), sy = Math.sin(0.22);
  const toWorld = (lx, ly, lz) => new THREE.Vector3(SX + (lx * cy + lz * sy) * SC, baseY + ly * SC, (-lx * sy + lz * cy) * SC);

  // ---------- falling sailors: more early (they follow the count, which drops fastest at the start) ----------
  const NF = 10, R = rng(11); const shirts = ['#5fd4f4', '#ffb340', '#e85a4f', '#f4ecd6', '#5cc46a', '#9b7cf0', '#ff7aa8', '#4a8cf0'];
  const G = 46;                                                          // gravity (voxel units / s^2)
  const fallers = [];
  let last = -1;
  for (let i = 0; i < NF; i++) {
    const e = (i + 0.5) / NF * 0.9; let tl = TL.c0 + 0.08 + easeInv(e) * (TL.c1 - TL.c0); tl = Math.max(tl, last + 0.16); last = tl;
    const p0 = toWorld(-15 + 0.5 + R() * 4, 13, 0.5 + R() * 2.5);
    const v = new THREE.Vector3(-9 - R() * 5, 8 + R() * 4, 0.5 + R() * 1.8); const spin = (R() < 0.5 ? -1 : 1) * (6 + R() * 6);
    // time to hit the water (y = 0): p0.y + v.y τ - G/2 τ^2 = 0
    const tau = (v.y + Math.sqrt(v.y * v.y + 2 * G * p0.y)) / G;
    const m = new THREE.Mesh(sailorGeo({ shirt: shirts[i % shirts.length], hat: R() < 0.4 ? 'cap' : null }), pmat); m.castShadow = true; m.visible = false; scene.add(m);
    fallers.push({ tl, ti: tl + tau, p0, v, spin, m, rx: R() * 0.6, ry: R() * Math.PI });
  }

  // ---------- foam particles: wake, bow wave, splashes (one instanced mesh) ----------
  const MAXI = 1400; const foamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, emissive: new THREE.Color('#bfe8ff'), emissiveIntensity: 0.35 });
  const foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), foamMat, MAXI); foam.frustumCulled = false; foam.castShadow = false; scene.add(foam);
  const dummy = new THREE.Object3D(); let ni = 0;
  const put = (x, y, z, s) => { if (ni >= MAXI || s <= 0.05) return; dummy.position.set(x, y, z); dummy.scale.setScalar(s); dummy.updateMatrix(); foam.setMatrixAt(ni++, dummy.matrix); };
  const stern = toWorld(-15 - 1, 4, 0), bow = toWorld(-15 + 31, 4, 0);
  const EMIT = 50;                                                       // wake emissions per second

  // ---------- parallax: low voxel clouds + a few voxel stars ----------
  const clouds = [[-25, 5, -26, 4, 2], [26, 8, -28, 4, 3], [62, 6, -27, 5, 5]].map(([x, y, z, s, sd]) => { const c = toObject(cloud(sd, s, '#3d4690'), { jitter: 0.04 }); c.position.set(x, y, z); c.children.forEach(m => { m.castShadow = false; m.receiveShadow = false; }); scene.add(c); return { c, x }; });
  const starMat = new THREE.MeshBasicMaterial({ color: '#dfe6ff' }); const NS = 22;
  const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), starMat, NS); stars.frustumCulled = false; scene.add(stars);
  const starPos = Array.from({ length: NS }, (_, i) => [hash3(i, 1, 1) * 100 - 50, 14 + hash3(i, 2, 1) * 26, -40]);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.2));
  const sun = new THREE.DirectionalLight('#fff0d0', 3.0); sun.position.set(-30, 70, 60); sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 240 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#a99bff', 0.7); fill.position.set(60, 20, 40); scene.add(fill);
  const half = 27, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const target = new THREE.Vector3(1, 11, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0, 0.42, 1).normalize(), 300); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    const sc = scroll(t), sp = speedN(t);
    sea.position.x = -md(sc);
    for (const { c, x } of clouds) c.position.x = ((x - sc * 0.35 + 45) % 110 + 110) % 110 - 45;
    starPos.forEach(([x, y, z], i) => { dummy.position.set(((x - sc * 0.1 + 50) % 100 + 100) % 100 - 50, y, z); dummy.scale.setScalar(1); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }); stars.instanceMatrix.needsUpdate = true;
    // ship: sailing bob, then a damped settle when it stops
    const ts = t - TL.c1; const settle = ts > 0 ? Math.exp(-4.5 * ts) * Math.sin(ts * 11) : 0;
    shipG.position.set(SX + (ts > 0 ? 0.6 * settle : 0), baseY + 0.22 * Math.sin(t * 7.5) * (0.3 + 0.7 * sp) - 0.35 * settle, 0);
    shipG.rotation.z = 0.025 + 0.03 * sp + 0.02 * Math.sin(t * 6.1) * (0.4 + 0.6 * sp) - 0.05 * settle;
    // foam
    ni = 0;
    const k1 = Math.floor(t * EMIT);
    for (let k = Math.max(0, k1 - 90); k <= k1; k++) { const s0 = k / EMIT; const age = t - s0; if (age < 0) continue; const v0 = speedN(s0); if (v0 < 0.03) continue;
      const life = 0.9 + 0.8 * v0; if (age > life) continue; const drift = sc - scroll(s0); const fade = 1 - age / life;
      for (const side of [-1, 1]) { if (hash3(k, side, 5) > 0.35 + 0.65 * v0) continue;
        const z = side * (1.6 + age * (3.5 + 4 * v0)); put(stern.x - drift - 0.5 - hash3(k, side, 6), Math.max(0.15, 0.55 * fade), Math.round(z), 0.75 + 0.35 * fade); }
      if (age < 0.35 && hash3(k, 0, 7) < v0) put(stern.x - drift - 0.2, 0.6, Math.round((hash3(k, 3, 3) - 0.5) * 3), 0.9 * fade);      // churn right behind the stern
      if (age < 0.3 && hash3(k, 0, 8) < v0 * 0.8) for (const side of [-1, 1]) put(bow.x - 1.5 - drift * 0.6, 0.6 + 0.6 * fade, side * (2 + age * 10), 0.8 * fade); // bow wave
    }
    // fallers + splashes
    for (const f of fallers) {
      const a = t - f.tl; if (a < 0) { f.m.visible = false; continue; }
      if (t < f.ti) { f.m.visible = true; f.m.position.set(f.p0.x + f.v.x * a, f.p0.y + f.v.y * a - 0.5 * G * a * a, f.p0.z + f.v.z * a); f.m.rotation.set(f.rx, f.ry, a * f.spin); f.m.scale.setScalar(1); continue; }
      const b = t - f.ti, drift = sc - scroll(f.ti); const xi = f.p0.x + f.v.x * (f.ti - f.tl) - drift, zi = f.p0.z + f.v.z * (f.ti - f.tl);
      if (b < 0.3) { f.m.visible = true; f.m.position.set(xi, -1.0 - b * 8, zi); f.m.rotation.set(f.rx, f.ry, Math.PI); f.m.scale.setScalar(1 - b * 1.5); } else f.m.visible = false;   // head-first under
      if (b < 0.7) { const r = rng(Math.floor(f.ti * 1000));
        for (let j = 0; j < 12; j++) { const vx = (r() - 0.5) * 7, vy = 7 + r() * 9, vz = (r() - 0.5) * 5; const y = vy * b - 0.5 * G * b * b; if (y < -0.3) continue; put(xi + vx * b, 0.6 + y, zi + vz * b, 0.9 * (1 - b / 0.7) + 0.2); }
        for (let j = 0; j < 14; j++) { const th = j / 14 * Math.PI * 2, rr = 1.2 + b * 6; put(xi + Math.cos(th) * rr, 0.35, zi + Math.sin(th) * rr * 0.7, 0.8 * (1 - b / 0.7)); } }
    }
    for (let i = ni; i < MAXI; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); foam.setMatrixAt(i, dummy.matrix); }
    foam.instanceMatrix.needsUpdate = true;
    const count = Math.round(from - (from - to) * prog(t));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; }, dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createShipScene;   // generic scene contract used by inline.js
