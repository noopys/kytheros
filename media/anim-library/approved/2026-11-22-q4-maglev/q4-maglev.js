// Nov 22 Q4 answer animation: the JR Central L0 Series maglev races left->right along the Yamanashi test guideway with
// Mt. Fuji behind. The count is its speedometer: km/h tick UP from 0 while the train accelerates (the world scrolls faster
// with the count, speed lines stretch), easing into the player's guess and cruising there. Never shows the real answer.
// Renders into a transparent canvas inside the game's tower stage, over the site's own starry sky.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
// lite: true (phones / low-end) drops GTAO + MSAA and uses a smaller shadow map.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { toObject, hash3 } from './voxel.js';
import { cloud } from './models.js';
import { l0Lead, l0Mid, guideway, ground, foothills, fuji } from './models-n22q4.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
// timeline (seconds). Whole thing is 3.6 s including fade in/out.
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const PCOUNT = 2.6; const ease = (k) => 1 - (1 - k) ** PCOUNT;
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
// visual speed: grows with the km/h shown but saturates, so a wild guess is still readable and nothing hints at the answer
const VMAX = 105;                                                     // world units / s at "very fast"
const vis = (kmh) => VMAX * (1 - Math.exp(-kmh / 380));

export function createMaglevScene({ canvas, W, H, from = 0, to = 450, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(from, to));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const kmh = (t) => from + (to - from) * prog(t);
  // scroll distance = integral of speed (pre-integrated at 240 Hz so update(t) is O(1) and frame-rate independent)
  const N = Math.ceil(TL.D * 240) + 2, dist = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) dist[i] = dist[i - 1] + vis(kmh((i - 0.5) / 240)) / 240;
  const scroll = (t) => { const f = Math.min(N - 1, Math.max(0, t * 240)); const i = Math.min(N - 1, Math.floor(f)); return dist[i] + (dist[i + 1] - dist[i]) * (f - i); };
  const vN = (t) => vis(kmh(t)) / VMAX;                               // 0..1

  // ---------- foreground: guideway + viaduct + ground + train, angled a little toward the camera ----------
  const S = 0.78, TH = -0.22, PER = 48;
  const FG = new THREE.Group(); FG.scale.setScalar(S); FG.rotation.y = TH; scene.add(FG);
  const world = new THREE.Group(); FG.add(world);                    // scrolls (wraps every PER voxels)
  const GX0 = -100, GX1 = 140;                                      // covers the widest stage (desktop, ~2.1:1) plus one wrap period
  world.add(toObject(guideway({ x0: GX0, x1: GX1, per: PER }), { jitter: 0.035 }));
  const gr = toObject(ground({ x0: GX0, x1: GX1, per: PER }), { jitter: 0.05 }); gr.position.y = -15; world.add(gr);
  const hills = toObject(foothills({ x0: -110, x1: 160 }), { jitter: 0.05 }); hills.position.set(0, -15, -26); FG.add(hills);
  hills.children.forEach((m) => { m.castShadow = false; });

  // the L0: lead car (nose to +x) + one intermediate car trailing off the left edge
  const train = new THREE.Group(); FG.add(train);
  train.add(toObject(l0Lead({ len: 60 }), { jitter: 0.02 }));
  const mid = toObject(l0Mid({ len: 44 }), { jitter: 0.02 }); mid.position.x = -60 - 46; train.add(mid);
  const TX0 = -14;                                                    // nose root x (voxels) at rest

  // ---------- background: Mt. Fuji + clouds (unrotated, far back, barely moves) ----------
  const fj = toObject(fuji({ R: 36, H: 23 }), { jitter: 0.03 }); fj.position.set(-4, -28, -80); fj.children.forEach((m) => { m.castShadow = false; m.receiveShadow = false; }); scene.add(fj);
  const clouds = [[-44, -9, -60, 4, 3], [30, -11, -62, 5, 7], [80, -8, -60, 4, 9]].map(([x, y, z, s, sd]) => { const c = toObject(cloud(sd, s, '#4a54a0'), { jitter: 0.04 }); c.position.set(x, y, z); c.children.forEach((m) => { m.castShadow = false; m.receiveShadow = false; }); scene.add(c); return { c, x }; });

  // ---------- speed lines (instanced, in the track's frame) ----------
  const NL = lite ? 34 : 52; const lineMat = new THREE.MeshBasicMaterial({ color: '#dff1ff', transparent: true, opacity: 0.75, toneMapped: false, depthWrite: false });
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.26, 0.26), lineMat, NL); lines.frustumCulled = false; FG.add(lines);
  const L = Array.from({ length: NL }, (_, i) => ({ x: hash3(i, 1, 9) * 150 - 75, ...(i % 3 === 2 ? { y: -12 + hash3(i, 2, 9) * 8, z: 16 + hash3(i, 4, 9) * 18 } : { y: 1 + hash3(i, 2, 9) * 12, z: -(10 + hash3(i, 4, 9) * 12) }), on: 0.18 + 0.7 * hash3(i, 5, 9), k: 1.4 + hash3(i, 6, 9) * 0.8 }));
  const dummy = new THREE.Object3D();

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#d4d0ff', '#2a2050', 1.25));
  const sun = new THREE.DirectionalLight('#fff2dc', 3.0); sun.position.set(-30, 70, 60); sun.castShadow = true; const sm = lite ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 45, bottom: -45, near: 1, far: 260 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#a99bff', 0.7); fill.position.set(60, 20, 40); scene.add(fill);
  const half = 30, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const target = new THREE.Vector3(4, 4, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0, 0.42, 1).normalize(), 320); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    const sc = scroll(t) / S, v = vN(t), ts = t - TL.c1;            // scroll in voxels
    world.position.x = -(((sc % PER) + PER) % PER);
    hills.position.x = -(((sc * 0.4 % 64) + 64) % 64);
    fj.position.x = -4 - sc * S * 0.012;
    for (const { c, x } of clouds) c.position.x = x - sc * S * 0.05 - t * 1.5;
    // train: eases forward as it picks up speed, lifts off its wheels (maglev) once moving, a faint high-speed shimmer
    const lift = 0.9 * seg(kmh(t), 20, 160);
    train.position.set(TX0 + 4 * v, lift + 0.12 * v * Math.sin(t * 61) * (ts > 0 ? 0.5 : 1), 0);
    // speed lines: appear as the speed builds, stretch with it
    let ni = 0;
    for (const l of L) { if (v < l.on * 0.85) { dummy.scale.setScalar(0); }
      else { const len = 2 + 26 * v * l.k * clamp01((v - l.on * 0.85) * 5); const x = ((l.x - sc * l.k + 75) % 150 + 150) % 150 - 75; dummy.position.set(x, l.y, l.z); dummy.scale.set(len, 1, 1); }
      dummy.updateMatrix(); lines.setMatrixAt(ni++, dummy.matrix); }
    lines.instanceMatrix.needsUpdate = true;
    const count = Math.min(to, Math.floor(kmh(t) + 1e-6));
    return { count: t >= TL.c1 ? to : count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createMaglevScene;
