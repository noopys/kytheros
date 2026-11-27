// Nov 22 Q1 answer animation: "To the moon (once)". Trump (affectionate voxel caricature) plays host on the red carpet of
// his golf clubhouse while gold $TRUMP memecoins rain down and stack into three rising coin towers beside him, a voxel bar
// chart of the market cap climbing. The count ticks UP from 0 in dollars ($ / K / M / B, 3 significant figures while it runs,
// exact on the guess). When it lands on the player's guess a big medallion coin drops onto the tallest tower and spins, and
// Trump gives a double thumbs-up. The towers reach full height at the GUESS, so the scene never hints at the answer.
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
import { M, trumpHead, trumpBody, ground, ropeLine, clubhouse, puttingGreen, golfBall, stackCoin, bigCoin } from './models-n22q1.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, s = 2.2) => { k = clamp01(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
// timeline (seconds). Whole thing is 3.6 s including fade in/out (same as the approved scenes).
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const meta = { from: 0, unit: '$' };
export const UNIT = 'MKT CAP';
/** Exact compact dollars: 14500000000 -> "$14.5B", 950000 -> "$950,000", 12345678901 -> "$12.345678901B" (never rounds). */
export function FORMAT(n) {
  n = Math.max(0, Math.round(Number(n) || 0)); if (n < 1e6) return '$' + n.toLocaleString('en-US');
  const s = String(n), k = n >= 1e12 ? 12 : n >= 1e9 ? 9 : 6, ip = s.slice(0, s.length - k), fr = s.slice(s.length - k).replace(/0+$/, '');
  return '$' + Number(ip).toLocaleString('en-US') + (fr ? '.' + fr : '') + (k === 12 ? 'T' : k === 9 ? 'B' : 'M');
}
/** Longest label the count shows on the way to `to` (inline.js sizes the count to fit it next to the Daily Dash sign). */
export function WIDEST(to) { const a = FORMAT(to), b = FORMAT(sig3(to * 0.999)); return b.length > a.length ? b : a; }
/** While counting, show 3 significant figures (e.g. 3,870,000,000) so the compact label stays short; the last value is exact. */
const sig3 = (x) => { if (x < 1000) return Math.floor(x); const r = 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(Math.floor(x / r) * r); };

export function createMemecoinScene({ canvas, W, H, from = 0, to = 100, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const span = to - from;
  const PC = span <= 12 ? 1.5 : span <= 60 ? 2.0 : 2.6;                       // gentler ease for small counts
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
  const CZ0 = 3, CZ1 = 7, ZW = 5;                // carpet strip
  add(ground(-72, 50, -24, 12, { z0: CZ0, z1: CZ1, x1: CX - 4 }), [0, 0, 0], { jitter: 0.03 });
  // carpet runner up to the steps (diagonal), drawn as a second strip
  { const v = new Vox(); for (let i = 0; i <= 12; i++) for (let w = -2; w <= 2; w++) { const x = CX - 11 + Math.round(i * 0.85) + w, z = CZ1 - i; v.set(x, 0, z, Math.abs(w) === 2 ? M.redD : M.red); } add(v, [0, 0.02, 0], { jitter: 0.04 }); }
  const club = clubhouse(12); add(club.vox, [CX, 0, CZ]);
  const doorPos = new THREE.Vector3(CX, 3, CZ - 7);
  const leafL = new THREE.Group(); leafL.position.set(CX - 3, 3, CZ - 6.6); world.add(leafL); add(club.doorL, [0, 0, 0], { jitter: 0.03 }, leafL);
  const leafR = new THREE.Group(); leafR.position.set(CX + 3, 3, CZ - 6.6); world.add(leafR); add(club.doorR, [0, 0, 0], { jitter: 0.03 }, leafR);
  leafL.rotation.y = 1.9; leafR.rotation.y = -1.9;      // doors stand open, the clubhouse glows behind the towers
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

  // ---------- coin towers (a voxel bar chart of the market cap) ----------
  // Three stacks step up toward the door; every coin drops from the sky, spins and lands. Towers are full at the GUESS.
  const CS = 0.95, CR = 3;                                                     // coin scale and radius (voxels)
  const TOW = [{ x: 7, z: 6, n: span ? 10 : 0 }, { x: 16, z: 4, n: span ? 17 : 0 }, { x: 25, z: 2, n: span ? 25 : 0 }];
  if (span > 0 && span < 25) { TOW[0].n = Math.max(1, Math.round(span * 0.4)); TOW[1].n = Math.max(1, Math.round(span * 0.68)); TOW[2].n = span; }
  const NC = TOW.reduce((a, T) => a + T.n, 0);
  const cGeo = [0, 1, 2].map((k) => mesh(stackCoin(CR, k), { center: [0, 0, 0], jitter: 0.05 }).solid);
  const cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.35, emissive: '#3a2600', emissiveIntensity: 0.25 });
  const coinIM = cGeo.map((g) => { const im = new THREE.InstancedMesh(g, cMat, Math.max(1, NC)); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; world.add(im); return im; });
  const coins = []; TOW.forEach((T, ti) => { for (let k = 0; k < T.n; k++) coins.push({ ti, k, v: (k + ti) % 3, ox: (hash3(k, ti, 1) - 0.5) * 0.7, oz: (hash3(k, ti, 2) - 0.5) * 0.7, ry: hash3(k, ti, 3) * 6.28, ph: hash3(k, ti, 4) }); });
  for (const T of TOW) add((() => { const v = new Vox(); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 18) v.set(x, 0, z, (x * x + z * z > 10) ? M.redD : '#3a1420'); return v; })(), [T.x, 0.02, T.z], { jitter: 0.02 });   // dark "shadow plinth" so each tower sits on the carpet
  // a few loose coins already scattered on the carpet
  for (const [x, z, k] of [[2, 9, 0], [12, 9, 1], [20, 8, 2], [29, 6, 1]]) { const o = add(stackCoin(CR, k), [x, 0.6, z], { jitter: 0.05 }); o.scale.setScalar(CS * 0.8); o.rotation.set(0.12 * (k - 1), k, 0.1); }
  const DROP = 18, FALLU = 0.9;                                                // drop height (voxels) and how long a coin falls (in coins of progress)
  // the medallion that crowns the tallest tower at the end
  const medG = new THREE.Group(); world.add(medG); const med = add(bigCoin(5), [0, 0, 0], { jitter: 0.04 }, medG); med.position.set(0, 0, -0.5); medG.scale.setScalar(1.05); medG.visible = false;
  const qY = new THREE.Quaternion(), eul = new THREE.Euler();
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
    setCam(1 + 5 * smooth(seg(t, 0, TL.c1 + 0.4)));
    // ---- coins: tower T has T.n * p coins landed; the next ones are in the air
    const used = [0, 0, 0]; let land = 0;
    for (const C of coins) { const T = TOW[C.ti]; const u = T.n * p; const d = u - C.k;            // d >= 1: landed; 1-FALLU..1: falling
      if (d <= 1 - FALLU && !(done && C.k < T.n)) continue;
      const fall = clamp01((d - (1 - FALLU)) / FALLU); const g = done ? 1 : fall; const im = coinIM[C.v]; const i = used[C.v]++;
      const yL = 0.5 + C.k * CS, y = yL + DROP * (1 - g * g);
      const tilt = (1 - g) * (1.1 + C.ph), spin = C.ry + (1 - g) * 9;
      if (g >= 1) land = Math.max(land, 1 - clamp01((d - 1) / 0.4));
      dm.position.set(T.x + C.ox * (g < 1 ? 1.6 : 1), y, T.z + C.oz * (g < 1 ? 1.6 : 1)); eul.set(tilt * Math.sin(C.ph * 6), spin, tilt * Math.cos(C.ph * 6)); dm.quaternion.setFromEuler(eul);
      const sq = g >= 1 && d < 1.25 ? 1 - 0.25 * Math.sin(clamp01((d - 1) / 0.25) * Math.PI) : 1;
      dm.scale.set(CS, CS * sq, CS); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }
    coinIM.forEach((im, k) => { im.count = used[k]; im.instanceMatrix.needsUpdate = true; });
    // ---- medallion: drops onto the tallest tower when the count lands, then spins
    const TT = TOW[2], md = seg(w, 0.0, 0.22);
    medG.visible = done && span > 0; if (medG.visible) { const yTop = 0.5 + TT.n * CS + 6.2; medG.position.set(TT.x, yTop + 16 * (1 - backOut(md, 1.4)), TT.z); medG.rotation.set(0, -0.5 + 6 * smooth(seg(w, 0.1, 0.8)) + 0.6 * w, 0); }
    doorLight.intensity = 90;
    // ---- Trump
    const bounce = done ? Math.max(0, Math.sin(Math.min(w * 9, Math.PI))) * Math.exp(-2 * w) : 0;
    const idle = 0.18 * Math.sin(t * 6.2);
    tr.position.y = 0.5 + FOOT * TS + idle * (done ? 0 : 1) + 1.6 * bounce;
    bodyO.scale.set(1, 1 + 0.012 * Math.sin(t * 5.3), 1);
    // head turns to admire the towers (toward +x), with a little nod as coins land
    const yaw = done ? 0.15 * Math.exp(-5 * w) : 0.22 + 0.1 * Math.sin(t * 2.3) + 0.05 * land;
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
    if (medG.visible) { c.lerp(medG.position, 0.5); }
    for (let i = 0; i < NSP; i++) { const a = i / NSP * Math.PI * 2 + 0.2; const on = w > 0.05 && w < 0.7; const b = Math.max(0, w - 0.05);
      const r = 12 + 10 * (1 - Math.exp(-6 * b)) * (0.75 + 0.5 * hash3(i, 1, 2)); const sz = on ? 1.3 * (1 - b / 0.65) * (i % 2 ? 1 : 0.6) : 0;
      dm.position.set(c.x + Math.cos(a) * r, c.y - 4 + Math.sin(a) * r * 0.85, c.z + 3); dm.rotation.set(0, 0, Math.PI / 4); dm.scale.setScalar(Math.max(0, sz)); dm.updateMatrix(); spk.setMatrixAt(i, dm.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    // flag flutters, clouds drift
    flagG.rotation.y = 0.25 * Math.sin(t * 5); flagG.scale.x = 1 - 0.12 * Math.abs(Math.sin(t * 5));
    for (const { c: cl, x } of clouds) cl.position.x = x - t * 1.4;
    const raw = from + span * p; const count = raw >= to - 1e-6 ? to : Math.min(to, sig3(raw));
    return { count, settle: done ? Math.exp(-6 * w) * Math.sin(w * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createMemecoinScene;
