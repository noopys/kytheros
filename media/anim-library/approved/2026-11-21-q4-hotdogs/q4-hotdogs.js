// Q4 hot dog contest answer animation. Voxel hot dogs ride a conveyor left->right and get tossed into a generic contest
// eater's mouth; the count ticks UP from 0 (fast frenzy, easing into the guess) and stops on the player's number.
// Renders into a transparent canvas inside the game's tower stage, over the site's own starry sky.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
// lite: true (phones / low-end) drops GTAO + MSAA and halves the shadow map.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3, rng } from './voxel.js';
import { cloud } from './models.js';
import { HD, hotdog, eater, conveyor, table, ferrisWheel, gondola, boardwalk } from './models-q4.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
// timeline (seconds). Whole thing is 3.6 s including fade in/out.
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const meta = { from: 0, unit: 'HOT DOGS' };
const PCOUNT = 2.4; const ease = (k) => 1 - (1 - k) ** PCOUNT; const easeInv = (e) => 1 - (1 - e) ** (1 / PCOUNT);
const prog = (t) => ease(seg(t, TL.c0, TL.c1));

export function createHotdogScene({ canvas, W, H, from = 0, to = 48, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(from, to));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25; pmrem.dispose();

  // ---------- layout (world units = voxels) ----------
  const FLOOR = -15, TABLE = -9, BELT = 2, XE = 3;          // boardwalk top, table top, belt top, belt end (dog centre at hand-off)
  const SP = 13, HOP = 0.55;                                   // dog spacing on the belt, hop length (in dog units)
  const NV = Math.min(to, 10);                                 // dogs that visibly get eaten (count runs on its own)
  const u = (t) => NV * prog(t);                               // dogs eaten so far (continuous)
  const tEat = (k) => TL.c0 + easeInv(k / NV) * (TL.c1 - TL.c0);

  // boardwalk + table
  const bw = toObject(boardwalk(-60, 60, -18, 12), { jitter: 0.05 }); bw.position.y = FLOOR; scene.add(bw);
  const tb = toObject(table(1, 30, -10, 6, 5), { jitter: 0.03 }); tb.position.y = TABLE; scene.add(tb);

  // conveyor (frame static, slats periodic so they can scroll)
  const cv = conveyor(-70, XE + 2, FLOOR - BELT); const frame = toObject(cv.frame, { jitter: 0.04 }); frame.position.set(0, BELT - 1, 0); scene.add(frame);
  const slats = toObject(cv.slats, { jitter: 0.03 }); slats.position.set(0, BELT - 1, 0); scene.add(slats);
  const beltClip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), XE + 2.5); renderer.localClippingEnabled = true;
  slats.children.forEach(m => { m.material.clippingPlanes = [beltClip]; });

  // the eater (generic contestant; faces -x, turned toward the camera)
  const E = eater(); const eG = new THREE.Group(); eG.position.set(12.5, TABLE + 9, -3); eG.rotation.y = 0.85; scene.add(eG);
  const bodyO = toObject(E.body, { jitter: 0.04 }); eG.add(bodyO);
  const armG = new THREE.Group(); armG.position.set(5, 1, 0); eG.add(armG); armG.add(toObject(E.arm, { jitter: 0.04 }));
  const headG = new THREE.Group(); headG.position.set(0, 4, 0); eG.add(headG);
  const headO = toObject(E.head, { jitter: 0.04 }); headG.add(headO);
  const jawG = new THREE.Group(); jawG.position.set(7, 3.5, 0); headG.add(jawG);
  const jawO = toObject(E.jaw, { jitter: 0.04 }); jawO.position.set(-7, -3.5, 0); jawG.add(jawO);
  const mouthW = () => headG.localToWorld(new THREE.Vector3(-0.5, 3.6, 0));

  // hot dogs: NV that get eaten + extras that wait on the belt
  const dogGeo = mesh(hotdog(1), { center: [4.5, 0, 1.5], jitter: 0.05 }).solid, dogGeo2 = mesh(hotdog(2), { center: [4.5, 0, 1.5], jitter: 0.05 }).solid;
  const dogMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  const NDOG = NV + 7; const dogs = [];
  for (let k = 1; k <= NDOG; k++) { const m = new THREE.Mesh(k % 2 ? dogGeo : dogGeo2, dogMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); dogs.push(m); }

  // crumbs + mustard specks: instanced, fall from the mouth and pile up on the table
  const MAXC = 600; const cMat = new THREE.MeshStandardMaterial({ vertexColors: false, roughness: 0.7 });
  const crumbs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cMat, MAXC); crumbs.frustumCulled = false; crumbs.castShadow = true; scene.add(crumbs);
  const cCols = [HD.bunL, HD.bun, HD.bunD, HD.mustard, HD.bunL, HD.ketchup].map(c => new THREE.Color(c));
  for (let i = 0; i < MAXC; i++) crumbs.setColorAt(i, cCols[i % cCols.length]);
  const dummy = new THREE.Object3D(); let ci = 0; const G = 60;
  const putC = (x, y, z, s, rot) => { if (ci >= MAXC || s <= 0.05) return; dummy.position.set(x, y, z); dummy.rotation.set(rot, rot * 1.3, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); crumbs.setMatrixAt(ci++, dummy.matrix); };

  // the stop: gold sparkle burst around the head (same moment the count pops)
  const NSP = 12; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; scene.add(spk);
  const spkDir = Array.from({ length: NSP }, (_, i) => { const a = i / NSP * Math.PI * 2 + 0.3; return [Math.cos(a), Math.sin(a) * 0.9 + 0.15, 0.6 + hash3(i, 3, 3)]; });
  // background: Ferris wheel with glowing bulbs, a lattice tower, string lights, clouds, stars
  const fw = ferrisWheel(12); const wheelG = new THREE.Group(); wheelG.position.set(-19, 1, -40); scene.add(wheelG);
  const wheelO = toObject(fw.wheel, { jitter: 0.03, castShadow: false }); wheelG.add(wheelO);
  const baseO = toObject(fw.base, { jitter: 0.03, castShadow: false }); baseO.position.copy(wheelG.position); scene.add(baseO);
  const gCols = ['#b0508a', '#3a8ab0', '#c08a20', '#6a58b8', '#3f8a4a', '#b0403a', '#b0508a', '#3a8ab0'];
  const gonds = gCols.map((c, i) => { const g = toObject(gondola(c), { jitter: 0.03, castShadow: false }); scene.add(g); return { g, a: i / gCols.length * Math.PI * 2 }; });
  
  const clouds = [[-34, 30, -46, 4, 2], [22, 33, -48, 5, 3]].map(([x, y, z, s, sd]) => { const c = toObject(cloud(sd, s, '#3d4690'), { jitter: 0.04, castShadow: false }); c.position.set(x, y, z); scene.add(c); return { c, x }; });
  const starMat = new THREE.MeshBasicMaterial({ color: '#dfe6ff' }); const NS = 16;
  const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), starMat, NS); stars.frustumCulled = false; scene.add(stars);
  for (let i = 0; i < NS; i++) { dummy.position.set(hash3(i, 1, 4) * 90 - 45, 24 + hash3(i, 2, 4) * 26, -60); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.15));
  const sun = new THREE.DirectionalLight('#fff0d0', 2.8); sun.position.set(-30, 70, 60); sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 240 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#a99bff', 0.6); fill.position.set(60, 20, 40); scene.add(fill);
  const warm = new THREE.PointLight('#ffb35a', 120, 60, 1.6); warm.position.set(4, 14, 14); scene.add(warm);
  const half = 31, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const target = new THREE.Vector3(-1, 9, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0, 0.42, 1).normalize(), 300); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const eatT = Array.from({ length: NV }, (_, i) => tEat(i + 1));

  function update(t) {
    const uu = u(t); const ts = t - TL.c1;
    // belt slats scroll with the dogs (period 4)
    const sc = uu * SP; slats.position.x = ((sc % 4) + 4) % 4 - 4;
    // jaw: opens as the next dog flies in, snaps shut when it lands; chews after the last one
    let open = 0; const kn = Math.floor(uu) + 1;               // next dog to be eaten
    if (kn <= NV) { const d = kn - uu; open = d < HOP ? (d > 0.12 ? smooth(clamp01((HOP - d) / (HOP - 0.12))) : smooth(d / 0.12)) : 0; }
    let chew = 0; if (NV > 0) { const tl = t - eatT[Math.min(NV, Math.max(1, Math.floor(uu + 1e-6))) - 1]; if (Math.floor(uu + 1e-6) >= 1 && tl > 0 && tl < 0.9) chew = 0.22 * Math.abs(Math.sin(tl * 16)) * Math.exp(-tl * 3.2); }
    jawG.rotation.z = 0.42 * open + chew; jawG.position.y = 3.5 - 1.0 * open;
    // head bob: leans into each bite; satisfied nod at the end
    const settle = ts > 0 ? Math.exp(-4.5 * ts) * Math.sin(ts * 11) : 0;
    headG.rotation.z = -0.12 * open + 0.06 * settle; headG.position.y = 4 + 0.3 * open;
    // near arm shovels a little with each bite
    armG.rotation.z = -0.22 * open;
    // belly grows with every dog
    const belly = 1 + 0.12 * (NV ? uu / NV : 0); bodyO.scale.set(1 + (belly - 1) * 0.6, 1, belly); headO.scale.setScalar(1 + 0.04 * Math.max(0, chew / 0.22) * (ts > 0 ? 1 : 0.4));
    eG.position.y = TABLE + 9 + 0.25 * Math.sin(t * 9) * (open > 0 ? 1 : 0.3);
    eG.updateMatrixWorld(true); const M = mouthW();
    // dogs
    for (let i = 0; i < NDOG; i++) { const k = i + 1, m = dogs[i]; const d = k - uu;
      if (d <= 0 && k <= NV) { m.visible = false; continue; }
      m.visible = true;
      if (d > HOP || k > NV) { const x = XE - (d - HOP) * SP; m.position.set(x, BELT + 0.5, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.visible = x > -80; continue; }
      const s = 1 - d / HOP; const se = s * s * (3 - 2 * s) * 0.4 + s * 0.6;                          // hop: belt end -> mouth on an arc
      const x = XE + (M.x - XE) * se, y = BELT + 0.5 + (M.y - 1.5 - BELT - 0.5) * se + 7 * 4 * s * (1 - s), z = M.z * se;
      m.position.set(x, y, z); m.rotation.set(0, -0.35 * s, (0.9 - 0.6 * s) * Math.sin(Math.PI * s) + 0.25 * s); m.scale.setScalar(1 - 0.35 * smooth(clamp01((s - 0.7) / 0.3)));
    }
    // crumbs: each bite sprays crumbs + a mustard fleck that settle on the table
    ci = 0;
    for (let k = 1; k <= NV; k++) { const b = t - eatT[k - 1]; if (b < 0) break; const r = rng(k * 97 + 3);
      for (let j = 0; j < 9; j++) { const vx = -3 - r() * 9, vy = 3 + r() * 9, vz = (r() - 0.5) * 8 + 2.5, s0 = 0.45 + r() * 0.4;
        const p0x = M.x - 0.5, p0y = M.y - 1.0, p0z = M.z + 1.5; let tt = b; const y0 = p0y + vy * tt - 0.5 * G * tt * tt;
        const land = TABLE + 0.5 + s0 * 0.5; let y = y0, x = p0x + vx * tt, z = p0z + vz * tt;
        if (y0 < land) { const tl = (vy + Math.sqrt(vy * vy + 2 * G * (p0y - land))) / G; x = p0x + vx * tl; z = p0z + vz * tl; y = land; }
        putC(x, y, Math.min(z, 6), s0, y === land ? 0 : tt * 9 + j); }
    }
    if (ts > 0) for (let j = 0; j < 6; j++) { const r = rng(900 + j); const b = ts - j * 0.05; if (b < 0) continue; if (b > 0.6) continue;   // final chew crumbs
      putC(M.x - 0.5 + (r() - 0.5) * 2, M.y - 1 + 5 * b - 0.5 * G * b * b * 0.5, M.z + 1 + r() * 2, 0.45 * (1 - b / 0.6), b * 10); }
    for (let i = ci; i < MAXC; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); crumbs.setMatrixAt(i, dummy.matrix); }
    crumbs.instanceMatrix.needsUpdate = true;
    { eG.updateMatrixWorld(true); const hc = headG.localToWorld(new THREE.Vector3(4, 9, 0)); const b = ts;
      for (let i = 0; i < NSP; i++) { const [dx, dy, dz] = spkDir[i]; const on = b > 0 && b < 0.55; const r = 9 + 16 * (1 - Math.exp(-6 * Math.max(0, b))) * (0.8 + 0.4 * hash3(i, 1, 2)); const sz = on ? 1.6 * (1 - b / 0.55) * (i % 2 ? 1 : 0.7) : 0;
        dummy.position.set(hc.x + dx * r, hc.y + dy * r, hc.z + dz * 4); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.set(sz, sz, sz); dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
      spk.instanceMatrix.needsUpdate = true; }
    // head pops (squash/stretch) as the count lands
    if (ts > 0) { const pop = Math.exp(-7 * ts) * Math.sin(ts * 20); headG.scale.set(1 - 0.06 * pop, 1 + 0.08 * pop, 1 - 0.06 * pop); } else headG.scale.setScalar(1);
    // background: wheel turns slowly, gondolas hang level
    const wa = 0.25 * t + 0.6; wheelG.rotation.z = wa;
    for (const g of gonds) { const a = g.a + wa; g.g.position.set(wheelG.position.x + 12 * Math.cos(a), wheelG.position.y + 12 * Math.sin(a), wheelG.position.z + 1.5); }
    for (const { c, x } of clouds) c.position.x = x - t * 1.2;
    const count = Math.min(to, Math.floor(from + (to - from) * prog(t) + 1e-6));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createHotdogScene;
