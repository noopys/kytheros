// Nov 22 Q1 answer animation: "The most exclusive dinner". Trump (affectionate voxel caricature) plays host at the red
// carpet of his golf clubhouse while crypto wallets, each with a gold memecoin sticking out, hop left -> right along the
// carpet, past the velvet rope, up the steps and in through the glowing door. The count ticks UP from 0 in wallets; when it
// reaches the player's guess the last wallet hops inside, the doors swing shut and Trump gives a double thumbs-up.
// Renders into a transparent canvas inside the game's tower stage, over the site's own starry sky.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
// lite: true (phones / low-end) drops GTAO + MSAA and halves the shadow map.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, mesh, hash3 } from './voxel.js';
import { palm, cloud } from './models.js';
import { M, trumpHead, trumpBody, wallet, ground, ropeLine, clubhouse, puttingGreen, golfBall } from './models-n22q1.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, s = 2.2) => { k = clamp01(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
// timeline (seconds). Whole thing is 3.6 s including fade in/out (same as the approved scenes).
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const meta = { from: 0, unit: 'WALLETS' };

export function createMemecoinScene({ canvas, W, H, from = 0, to = 100, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const span = to - from;
  const PC = span <= 12 ? 1.5 : span <= 60 ? 2.0 : 2.6;                       // gentler ease for small counts (each wallet visible)
  const prog = (t) => 1 - (1 - seg(t, TL.c0, TL.c1)) ** PC;
  const dprog = (t) => (t <= TL.c0 || t >= TL.c1) ? 0 : PC * (1 - seg(t, TL.c0, TL.c1)) ** (PC - 1) / (TL.c1 - TL.c0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const world = new THREE.Group(); world.rotation.y = 0.16; scene.add(world);
  const add = (vox, [x, y, z], opts = {}, parent = world) => { const o = toObject(vox, { jitter: 0.05, ...opts }); o.position.set(x, y, z); parent.add(o); return o; };
  const dm = new THREE.Object3D();

  // ---------- layout (world units = voxels) ----------
  const CX = 17, CZ = -12;                       // clubhouse facade front (door centred at x = CX)
  const XT = -3, ZT = -4;                         // Trump's spot, just past the end of the rope line
  const CZ0 = 3, CZ1 = 7, ZW = 5;                // carpet strip and the wallets' lane
  add(ground(-72, 50, -24, 12, { z0: CZ0, z1: CZ1, x1: CX - 4 }), [0, 0, 0], { jitter: 0.03 });
  // carpet runner up to the steps (diagonal), drawn as a second strip
  { const v = new Vox(); for (let i = 0; i <= 12; i++) for (let w = -2; w <= 2; w++) { const x = CX - 11 + Math.round(i * 0.85) + w, z = CZ1 - i; v.set(x, 0, z, Math.abs(w) === 2 ? M.redD : M.red); } add(v, [0, 0.02, 0], { jitter: 0.04 }); }
  const club = clubhouse(12); add(club.vox, [CX, 0, CZ]);
  const doorPos = new THREE.Vector3(CX, 3, CZ - 7);
  const leafL = new THREE.Group(); leafL.position.set(CX - 3, 3, CZ - 6.6); world.add(leafL); add(club.doorL, [0, 0, 0], { jitter: 0.03 }, leafL);
  const leafR = new THREE.Group(); leafR.position.set(CX + 3, 3, CZ - 6.6); world.add(leafR); add(club.doorR, [0, 0, 0], { jitter: 0.03 }, leafR);
  add(ropeLine(-67, XT - 8, 8, CZ0 - 2), [0, 0, 0]);
  const pg = puttingGreen(7); add(pg.vox, [-27, 0, -12], { jitter: 0.03 });
  const flagG = new THREE.Group(); flagG.position.set(-27 + pg.pin[0], pg.pin[1], -12); world.add(flagG); add(pg.flag, [0, 0, 0], { jitter: 0.03 }, flagG);
  add(golfBall(), [-20, 0, -8]);
  for (const [x, z, h, sd, ln] of [[-46, -16, 14, 3, 1], [-8, -19, 16, 5, -1], [40, -17, 15, 7, -1]]) add(palm(h, sd, ln), [x, 1, z], { jitter: 0.04 });
  const clouds = [[-34, 40, -50, 5, 2], [30, 44, -52, 4, 3]].map(([x, y, z, s, sd]) => { const c = add(cloud(sd, s, '#3d4690'), [x, y, z], { jitter: 0.04, castShadow: false }); return { c, x }; });
  const NS = 18; const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#dfe6ff' }), NS); stars.frustumCulled = false; world.add(stars);
  for (let i = 0; i < NS; i++) { dm.position.set(hash3(i, 1, 4) * 110 - 55, 28 + hash3(i, 2, 4) * 26, -70); dm.scale.setScalar(0.6 + hash3(i, 5, 1)); dm.updateMatrix(); stars.setMatrixAt(i, dm.matrix); }

  // ---------- Trump ----------
  const TS = 0.88, FOOT = 24.5;
  const tr = new THREE.Group(); tr.position.set(XT, 0.5 + FOOT * TS, ZT); tr.rotation.y = -0.38; tr.scale.setScalar(TS); world.add(tr);
  const TB = trumpBody(); const bodyO = add(TB.body, [0, 0, 0], {}, tr);
  const headG = new THREE.Group(); headG.scale.setScalar(1.12); tr.add(headG);
  const TH = trumpHead(); add(TH.head, [0, 0, 0], {}, headG);
  const hairG = new THREE.Group(); hairG.position.set(0, 10, -1); headG.add(hairG); add(TH.hair, [0, -10, 1], {}, hairG);
  const part = (v) => { const o = add(v, [0, 0, 0], { jitter: 0.02 }, headG); o.visible = false; return o; };
  const eyes = Object.fromEntries(Object.entries(TH.eyes).map(([k, v]) => [k, part(v)]));
  const mouths = Object.fromEntries(Object.entries(TH.mouth).map(([k, v]) => [k, part(v)]));
  const show = (set, key) => { for (const k in set) set[k].visible = k === key; };
  const arm = (s) => { const up = new THREE.Group(); up.position.set(8.5 * s - 0.5, -2, 0); tr.add(up); add(TB.upper, [0, 0, 0], {}, up);
    const fo = new THREE.Group(); fo.position.set(0, -7, 0); up.add(fo); add(TB.fore, [0, 0, 0], {}, fo); return { up, fo }; };
  const armR = arm(-1), armL = arm(1);          // his right (-x, toward the queue) and his left (+x, toward the door)

  // ---------- wallets ----------
  const WS = 0.66; const NV = Math.min(span, 16);                 // wallets that visibly hop in (the count runs on its own past 16)
  const PW = Math.min(PC, 1.5); const progW = (t) => 1 - (1 - seg(t, TL.c0, TL.c1)) ** PW;   // the queue eases less than the count so it stays busy
  const wGeo = [0, 1, 2, 3].map((k) => mesh(wallet(k), { center: [0, 0, 0], jitter: 0.05 }).solid);
  const wMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const wallets = []; for (let k = 1; k <= NV; k++) { const g = new THREE.Group(); const m = new THREE.Mesh(wGeo[(k * 3 + 1) % 4], wMat); m.scale.setScalar(WS); m.castShadow = true; m.receiveShadow = true; g.add(m); world.add(g); wallets.push({ g, m, ph: hash3(k, 9, 2) }); }
  // path: along the lane -> diagonal to the steps -> up the steps -> into the door
  const PTS = [[-90, 1, ZW], [CX - 13, 1, ZW], [CX - 1, 1, -3], [CX, 3, CZ - 2], [CX, 3, CZ - 8]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const LEN = []; let tot = 0; for (let i = 0; i < PTS.length - 1; i++) { const l = PTS[i].distanceTo(PTS[i + 1]); LEN.push(l); tot += l; }
  const SEND = tot, SDOOR = tot - PTS[3].distanceTo(PTS[4]) + 1.5, SP = Math.max(8, 44 / Math.max(1, NV)), HOPL = 8;
  const at = (s, out) => { s = Math.max(0, s); for (let i = 0; i < LEN.length; i++) { if (s <= LEN[i] || i === LEN.length - 1) return out.lerpVectors(PTS[i], PTS[i + 1], Math.min(1, s / LEN[i])); s -= LEN[i]; } return out; };
  const tmp = new THREE.Vector3();

  // ---------- sparkles (gold burst at the thumbs-up, puff at the door) ----------
  const NSP = 26; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; world.add(spk);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.1));
  const key = new THREE.DirectionalLight('#fff0d6', 2.7); key.position.set(-35, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 50, bottom: -50, near: 1, far: 260 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#a99bff', 0.6); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#9fb6ff', 1.3); rim.position.set(20, 40, -80); scene.add(rim);
  const front = new THREE.DirectionalLight('#ffd9b0', 1.1); front.position.set(-10, 0, 80); scene.add(front);   // keeps Trump's face bright
  const doorLight = new THREE.PointLight('#ffc860', 90, 34, 1.6); doorLight.position.set(CX, 9, CZ + 2); world.add(doorLight);
  const half = 32, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.56, 1).normalize();
  const setCam = (x) => { const tg = new THREE.Vector3(x, 16, 0); cam.position.copy(tg).addScaledVector(dir, 320); cam.lookAt(tg); };
  setCam(4); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    const p = prog(t), w = t - TL.c1, done = w >= 0;
    const u = NV * progW(t), rate = NV * (t <= TL.c0 || t >= TL.c1 ? 0 : PW * (1 - seg(t, TL.c0, TL.c1)) ** (PW - 1) / (TL.c1 - TL.c0));                                   // wallets inside so far, wallets per second
    setCam(1 + 5 * smooth(seg(t, 0, TL.c1 + 0.4)));
    // ---- wallets hop along the carpet; wallet k is fully inside the door when u = k
    const hopOn = clamp01(rate / 3);
    for (let i = 0; i < NV; i++) { const k = i + 1, W0 = wallets[i]; const s = SEND + (u - k) * SP;
      if (s >= SEND - 0.01) { W0.g.visible = false; continue; }
      at(s, tmp); const f = ((s / HOPL + W0.ph) % 1 + 1) % 1;
      const air = 4 * f * (1 - f), hgt = (s > SDOOR - 9 ? 1.8 : 3.0) * air * hopOn;
      const sq = 1 - 0.22 * hopOn * Math.max(0, 1 - air * 3) + 0.1 * hopOn * air;     // squash at the ground, stretch in the air
      const enter = seg(s, SDOOR - 2, SEND);
      W0.g.visible = tmp.x > -75; W0.g.position.set(tmp.x, tmp.y + hgt, tmp.z);
      W0.m.scale.set(WS / Math.sqrt(sq), WS * sq, WS / Math.sqrt(sq)); W0.g.scale.setScalar(1 - 0.75 * smooth(enter));
      W0.g.rotation.set(0, 0.5 * seg(s, PTS[1].x - PTS[0].x, SDOOR - 6), -0.22 * hopOn * (f - 0.5) * 2);
    }
    // ---- doors: open while guests arrive, swing shut after the last one
    const shut = smooth(seg(w, 0.06, 0.32)); const bang = w > 0.32 ? 0.08 * Math.exp(-9 * (w - 0.32)) * Math.sin((w - 0.32) * 30) : 0;
    const open = (1 - shut) * 1.9 + bang; leafL.rotation.y = open; leafR.rotation.y = -open;
    doorLight.intensity = 90 * (1 - 0.6 * shut);
    // ---- Trump
    const bounce = done ? Math.max(0, Math.sin(Math.min(w * 9, Math.PI))) * Math.exp(-2 * w) : 0;
    const idle = 0.18 * Math.sin(t * 6.2);
    tr.position.y = 0.5 + FOOT * TS + idle * (done ? 0 : 1) + 1.6 * bounce;
    bodyO.scale.set(1, 1 + 0.012 * Math.sin(t * 5.3), 1);
    // head follows each guest past him (eases back when the stream is fast or done)
    const follow = done ? 0 : Math.min(1, 2.2 / Math.max(0.01, rate)) * hopOn;
    const fr = ((u + 0.35) % 1 + 1) % 1;
    const yaw = done ? 0.15 * Math.exp(-5 * w) : -0.18 + 0.38 * follow * smooth(fr) + (1 - follow) * 0.12 * Math.sin(t * 2);
    headG.rotation.set(-0.04 + (done ? -0.12 * smooth(seg(w, 0, 0.15)) : 0.03 * Math.sin(t * 8)), yaw, done ? 0.05 * Math.sin(w * 10) * Math.exp(-4 * w) : 0.04 * Math.sin(t * 3.1));
    // the hair lags every move: drops on the way up, overshoots on the way down
    const hb = done ? Math.exp(-5 * w) * Math.sin(w * 15) : 0;
    hairG.rotation.set(-0.16 * hb + 0.02 * Math.sin(t * 6.2 + 1), 0, 0.03 * Math.sin(t * 4)); hairG.position.y = 10 + 0.8 * hb;
    // face
    const talk = !done && t > 0.25; const blink = (t % 1.7) < 0.08 && !done;
    show(eyes, done ? (w < 0.12 ? 'wide' : 'squint') : blink ? 'squint' : 'open');
    show(mouths, done ? 'grin' : talk ? (Math.floor(t * 7.5) % 3 === 0 ? 'o' : 'pout') : 'pout');
    // arms: left arm ushers the guests toward the door; right arm beckons the queue; double thumbs-up at the end
    const th = smooth(seg(w, 0, 0.2)), overT = backOut(seg(w, 0, 0.26), 2.4);
    const wave = Math.sin(t * 7.5);
    const lUpZ = 0.72 + 0.12 * wave, lUpX = -0.25, lFoX = -0.9 - 0.35 * wave;
    const rUpZ = -0.35 - 0.12 * Math.sin(t * 7.5 + 2), rUpX = -0.35, rFoX = -1.0 - 0.4 * Math.max(0, Math.sin(t * 7.5 + 2));
    const TU = { upZ: 0.42, upX: -0.15, foX: -1.6 };                          // thumbs-up pose (left arm; mirrored for the right)
    const mix = (a, b, k) => a + (b - a) * k;
    armL.up.rotation.set(mix(lUpX, TU.upX, th), 0, mix(lUpZ, TU.upZ, th)); armL.fo.rotation.set(mix(lFoX, TU.foX * overT, th), 0, 0);
    armR.up.rotation.set(mix(rUpX, TU.upX, th), 0, mix(rUpZ, -TU.upZ, th)); armR.fo.rotation.set(mix(rFoX, TU.foX * overT, th), 0, 0);
    // ---- sparkles: gold burst around Trump when the count lands
    tr.updateMatrixWorld(true);
    const c = new THREE.Vector3(0, 6, 4); headG.localToWorld(c); world.worldToLocal(c);
    for (let i = 0; i < NSP; i++) { const a = i / NSP * Math.PI * 2 + 0.2; const on = w > 0.05 && w < 0.7; const b = Math.max(0, w - 0.05);
      const r = 12 + 10 * (1 - Math.exp(-6 * b)) * (0.75 + 0.5 * hash3(i, 1, 2)); const sz = on ? 1.3 * (1 - b / 0.65) * (i % 2 ? 1 : 0.6) : 0;
      dm.position.set(c.x + Math.cos(a) * r, c.y - 4 + Math.sin(a) * r * 0.85, c.z + 3); dm.rotation.set(0, 0, Math.PI / 4); dm.scale.setScalar(Math.max(0, sz)); dm.updateMatrix(); spk.setMatrixAt(i, dm.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    // flag flutters, clouds drift
    flagG.rotation.y = 0.25 * Math.sin(t * 5); flagG.scale.x = 1 - 0.12 * Math.abs(Math.sin(t * 5));
    for (const { c: cl, x } of clouds) cl.position.x = x - t * 1.4;
    const count = Math.min(to, Math.floor(from + span * p + 1e-6));
    return { count, settle: done ? Math.exp(-6 * w) * Math.sin(w * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createMemecoinScene;
