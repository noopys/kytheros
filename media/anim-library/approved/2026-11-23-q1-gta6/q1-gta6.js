// Nov 23 Q1 answer animation: "Day One". Neon Vice City at night: the giant gradient VI glows over a deco skyline and a retrowave
// sun while a yellow supercar (Lucia + Jason) screeches in. Spider-Man (the $2.5B movie, affectionate caricature) sits on top of a
// hand-stacked pile of cash worth exactly $2.5B and watches a second cash tower shoot up beside him as bundles rain down. The count ticks UP from $0 (k / M / B) and the tower reaches full height exactly at the GUESS, so the scene
// never hints at the answer; everything is scaled so the tower and Spidey's $2.5B pile always share one money-to-height scale.
// At the count's end a VI flag is planted on top of the tower, sparkles burst and Spidey grabs his head.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, mesh, hash3 } from './voxel.js';
import { N, priceSign, viSign, palmSil, deco, skylineTower, sunDisc, ground, cashStack, bundle, bill, star, flagVI, spiderHead, spiderBody, spiderArm, supercar, wheel, crewHead } from './models-n23q1.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, s = 2.2) => { k = clamp01(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
const mix = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const meta = { from: 0, unit: '$' };
export const UNIT = '';
/** Exact compact dollars: 3790000000 -> "$3.79B", 950000 -> "$950,000", never rounds. */
export function FORMAT(n) {
  n = Math.max(0, Math.round(Number(n) || 0)); if (n < 1e6) return '$' + n.toLocaleString('en-US');
  const s = String(n), k = n >= 1e12 ? 12 : n >= 1e9 ? 9 : 6, ip = s.slice(0, s.length - k), fr = s.slice(s.length - k).replace(/0+$/, '');
  return '$' + Number(ip).toLocaleString('en-US') + (fr ? '.' + fr : '') + (k === 12 ? 'T' : k === 9 ? 'B' : 'M');
}
/** Longest label the count shows on the way to `to`. */
export function WIDEST(to) { const a = FORMAT(to), b = FORMAT(sig3(to * 0.999)); return b.length > a.length ? b : a; }
/** While counting show 3 significant figures; the last value is exact. */
const sig3 = (x) => { if (x < 1000) return Math.floor(x); const r = 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(Math.floor(x / r) * r); };

const MOVIE = 2.5e9;                       // Spider-Man: Brand New Day's whole theatrical run
export function createGta6Scene({ canvas, W, H, from = 0, to = 1, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const span = to - from;
  const PC = 2.3;
  const prog = (t) => 1 - (1 - seg(t, TL.c0, TL.c1)) ** PC;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const world = new THREE.Group(); world.rotation.y = 0.14; scene.add(world);
  const add = (vox, [x, y, z], opts = {}, parent = world) => { const o = toObject(vox, { jitter: 0.05, ...opts }); o.position.set(x, y, z); parent.add(o); return o; };
  const dm = new THREE.Object3D();

  // ---------- one money-to-height scale for the tower AND Spidey's $2.5B pile ----------
  const PER_B = Math.min(8, 36 / Math.max(0.01, to / 1e9));            // voxels per $1B (tower never taller than 40)
  const HF = to > 0 ? Math.max(1, Math.round(PER_B * to / 1e9)) : 0;   // tower height in voxels
  const HS = Math.max(3, Math.round(PER_B * MOVIE / 1e9));              // Spidey's pile ($2.5B)
  const PILE_X = -17, TOW_X = 18, SZ = -2, BASE = 0.5;

  // ---------- scenery ----------
  add(ground(-80, 80), [0, 0, 0], { jitter: 0.03 });
  const vi = viSign(); const VS = 0.9;
  { const g = new THREE.Group(); g.position.set(1 - vi.w * VS / 2, 15.6, -15.5); g.scale.setScalar(VS); world.add(g); add(vi.vox, [0, 0, 0], { jitter: 0.02, castShadow: false }, g); }
  { const R = 64, data = new Uint8Array(R * R * 4);                                   // radial pink -> violet -> clear halo behind the VI (no DOM needed)
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const d = Math.hypot(x - R / 2 + 0.5, y - R / 2 + 0.5) / (R / 2), i = (y * R + x) * 4; const k = Math.max(0, 1 - d);
      const m = d < 0.45 ? 1 - d / 0.45 : 0; data[i] = Math.round(120 + 135 * m); data[i + 1] = Math.round(40 + 50 * m); data[i + 2] = Math.round(200 - 30 * m); data[i + 3] = Math.round(255 * (k * k * 0.9 + 0.1 * m)); }
    const tex = new THREE.DataTexture(data, R, R, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(64, 52), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, toneMapped: false })); pl.position.set(1, 26, -24); world.add(pl); }
  add(deco({ w: 26, h: 14, d: 8, seed: 5, dark: true, trim: N.teal }), [-12, 0.5, -20], { jitter: 0.04 });
  add(deco({ w: 12, h: 9, d: 7, seed: 8, dark: true, trim: N.pink }), [-30, 0.5, -17], { jitter: 0.04 });
  add(deco({ w: 14, h: 11, d: 7, seed: 9, dark: true, trim: N.hot }), [16, 0.5, -19], { jitter: 0.04 });
  add(deco({ w: 14, h: 8, d: 7, seed: 10, dark: true, trim: N.teal }), [37, 0.5, -17], { jitter: 0.04 });
  [[-52, 26], [-42, 34], [-36, 24], [-22, 30], [-2, 36], [28, 31], [40, 24], [50, 33], [60, 27]].forEach(([x, h], i) => add(skylineTower(8 + (i % 3), h, i + 2), [x, 0.5, -30 - (i % 2) * 3], { jitter: 0.03, castShadow: false }));
  add(sunDisc(24), [3, 4, -44], { jitter: 0, castShadow: false, receiveShadow: false });
  for (const [x, z, h, sd, ln, c] of [[-31, -8, 20, 3, 1, 0], [38, -9, 19, 6, -1, 0], [60, 3, 17, 7, -1, 0], [-58, 3, 18, 9, 1, 0], [-45, -6, 16, 4, -1, 1]]) add(palmSil(h, sd, ln, c ? '#4a2480' : '#3a1a6a', c ? '#3a1a6a' : '#2a1250'), [x, 0.5, z], { jitter: 0.03 });
  // street lamps (neon)
  for (const x of [-40, 6, 52]) { const l = new Vox(); l.box(0, 0, 0, 0, 13, 0, '#3a2e80'); l.box(0, 13, 0, 3, 13, 0, '#3a2e80'); l.box(2, 12, -1, 4, 12, 1, N.pinkL, true); add(l, [x, 0.5, 6], { jitter: 0.02 }); }
  const NS = 22; const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#dfe6ff' }), NS); stars.frustumCulled = false; world.add(stars);
  for (let i = 0; i < NS; i++) { dm.position.set(hash3(i, 1, 4) * 120 - 60, 40 + hash3(i, 2, 4) * 24, -60); dm.scale.setScalar(0.6 + hash3(i, 5, 1)); dm.updateMatrix(); stars.setMatrixAt(i, dm.matrix); }

  // ---------- Spidey's $2.5B pile ----------
  add(cashStack(18, 10, HS, 3), [PILE_X, BASE + 0.5, SZ], { jitter: 0.04 });
  { const sg = priceSign('$2.5B'); const o = add(sg.vox, [PILE_X - sg.w / 2, BASE + Math.max(2, HS - 12), SZ + 5.6], { jitter: 0.02, castShadow: false }); o.rotation.x = 0; }
  const loose = [[-5, 1, 0.4], [3, 1, -0.5]]; for (const [dx, dz, ry] of loose) { const o = add(bundle(), [PILE_X + dx, BASE + 0.5, 6 + dz], { jitter: 0.05 }); o.rotation.y = ry; }

  // ---------- the tower (layer meshes so it can grow continuously without clip planes) ----------
  const towerVox = cashStack(14, 11, Math.max(1, HF), 11);
  const tg = mesh(towerVox, { jitter: 0.05 }).solid; const tMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  const layers = [];
  if (tg && HF > 0) {
    const pos = tg.attributes.position, nor = tg.attributes.normal, col = tg.attributes.color, idx = tg.index.array; const buckets = Array.from({ length: HF }, () => []);
    for (let i = 0; i < idx.length; i += 3) { const cy = (pos.getY(idx[i]) + pos.getY(idx[i + 1]) + pos.getY(idx[i + 2])) / 3; const L = Math.max(0, Math.min(HF - 1, Math.floor(cy - 0.001 + 0.5))); buckets[L].push(idx[i], idx[i + 1], idx[i + 2]); }
    buckets.forEach((ids, L) => { const P = [], No = [], C = [], I = []; const map = new Map();
      for (const k of ids) { if (!map.has(k)) { map.set(k, P.length / 3); P.push(pos.getX(k), pos.getY(k) - (L - 0.5), pos.getZ(k)); No.push(nor.getX(k), nor.getY(k), nor.getZ(k)); C.push(col.getX(k), col.getY(k), col.getZ(k)); } I.push(map.get(k)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, tMat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.position.set(TOW_X, BASE + L - 0.5 + 0.5, SZ); m.visible = false; world.add(m); layers.push(m); });
  }
  // rain of bundles
  const NB = 12; const bGeo = mesh(bundle(), { center: [2.5, 1, 1.5], jitter: 0.05 }).solid;
  const bIM = new THREE.InstancedMesh(bGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), NB); bIM.castShadow = true; bIM.frustumCulled = false; bIM.count = 0; world.add(bIM);
  const bills = new THREE.InstancedMesh(mesh(bill(), { center: [2.5, 0, 1.5], jitter: 0.03 }).solid, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), 20); bills.frustumCulled = false; bills.count = 0; world.add(bills);
  // flag planted on the tower at the end
  const flagG = new THREE.Group(); world.add(flagG); const flag = add(flagVI(), [0, 0, 0], { jitter: 0.03 }, flagG); flag.position.set(-0.5, 0, 0); flagG.visible = false;
  const NSP = 24; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; world.add(spk);
  const spk2 = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff5fb0', toneMapped: false }), NSP); spk2.frustumCulled = false; world.add(spk2);

  // ---------- Spider-Man on the pile ----------
  const SB = spiderBody(), SH = spiderHead(), SA = spiderArm();
  const sp = new THREE.Group(); sp.position.set(PILE_X + 1, BASE + HS + 3.5, SZ - 3); sp.rotation.y = 0.12; sp.scale.setScalar(1.2); world.add(sp);
  const torso = add(SB.body, [0, 0, 0], {}, sp);
  const legL = new THREE.Group(); legL.position.set(0, 0, 0); sp.add(legL); add(SB.legL, [0, 0, 0], {}, legL);
  const legR = new THREE.Group(); sp.add(legR); add(SB.legR, [0, 0, 0], {}, legR);
  const headG = new THREE.Group(); headG.position.set(0, 9, 0); sp.add(headG); add(SH.head, [0, 0, 0], {}, headG);
  const eyes = Object.fromEntries(Object.entries(SH.eyes).map(([k, v]) => { const o = add(v, [0, 0, 0], { jitter: 0.02 }, headG); o.visible = false; return [k, o]; }));
  const showEyes = (key) => { for (const k in eyes) eyes[k].visible = k === key; };
  const arm = (s) => { const up = new THREE.Group(); up.position.set(s > 0 ? 4 : -5, 7, 0); sp.add(up); add(SA.upper, [0, 0, 0], {}, up); const fo = new THREE.Group(); fo.position.set(0, -5, 0); up.add(fo); add(SA.fore, [0, 0, 0], {}, fo); return { up, fo }; };
  const armL = arm(1), armR = arm(-1);

  // ---------- the supercar with Lucia + Jason ----------
  const car = new THREE.Group(); car.position.set(-50, BASE, 15); car.scale.setScalar(1.2); world.add(car);
  const carBody = new THREE.Group(); car.add(carBody); add(supercar(), [0, 0, 0], { jitter: 0.04 }, carBody);
  const wheels = []; for (const [x, z] of [[-9, -6], [-9, 5], [8, -6], [8, 5]]) { const wg = new THREE.Group(); wg.position.set(x, 3, z); carBody.add(wg); add(wheel(), [0, 0, 0], { jitter: 0.02 }, wg).position.set(0, 0, 0); wheels.push(wg); }
  const crew = []; for (const [who, x, z, shirt] of [['lucia', -1, 1, N.hot], ['jason', -5, -2, N.teal]]) { const g = new THREE.Group(); g.position.set(x, 7.5, z + 0.5); carBody.add(g); const v = crewHead(who); v.box(-2, -5, -1, 1, 0, 1, shirt); add(v, [0, 0, 0], {}, g); crew.push(g); }
  const smoke = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#c9b8e8', transparent: true, opacity: 0.8 }), 10); smoke.frustumCulled = false; world.add(smoke);
  const glowCar = new THREE.PointLight('#27e0d0', 50, 30, 1.6); glowCar.position.set(0, 3, 15); world.add(glowCar);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#d8b8ff', '#2a1458', 1.15));
  const key = new THREE.DirectionalLight('#ffe6f2', 2.5); key.position.set(-35, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 58, bottom: -50, near: 1, far: 280 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#ff7ac0', 0.7); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#5ff0e0', 1.3); rim.position.set(20, 40, -80); scene.add(rim);
  const front = new THREE.DirectionalLight('#ffd9f0', 1.0); front.position.set(-10, 0, 80); scene.add(front);
  const viLight = new THREE.PointLight('#ff5fb0', 120, 60, 1.5); viLight.position.set(1.5, 24, -6); world.add(viLight);
  const half = 37.5, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.5, 1).normalize();
  const setCam = (x) => { const tg2 = new THREE.Vector3(x, 23, 0); cam.position.copy(tg2).addScaledVector(dir, 320); cam.lookAt(tg2); };
  setCam(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const headWorld = new THREE.Vector3();
  function update(t) {
    const p = prog(t), w = t - TL.c1, done = w >= 0;
    setCam(-1 + 2 * smooth(seg(t, 0, TL.c1 + 0.4)));
    const top = HF * (span > 0 ? (from + span * p - from) / span * 1 : 0);   // tower top in voxels (continuous)
    const topY = BASE + 0.5 + top;
    // ---- tower layers
    layers.forEach((m, L) => { const k = clamp01(top - L); m.visible = k > 0.002; m.scale.y = Math.max(0.001, k); });
    // ---- raining bundles (+ loose bills) land on the rising top
    let nb = 0, nl = 0; const rainOn = span > 0 && t >= TL.c0 && t < TL.c1 + 0.02 && HF > 0;
    if (rainOn) for (let i = 0; i < NB; i++) { const P = 0.55; const u = (((t - TL.c0) / P + hash3(i, 1, 5)) % 1); const k = u;
      const fall = (1 - k) * (1 - k); const x = TOW_X + (hash3(i, 2, 5) - 0.5) * 8, z = SZ + (hash3(i, 3, 5) - 0.5) * 5, y = topY + 0.8 + 38 * fall;
      if (y > topY + 38) continue; dm.position.set(x, y, z); dm.rotation.set(k * 5 * (hash3(i, 4, 5) - 0.3), k * 6, k * 3); dm.scale.setScalar(0.62); dm.updateMatrix(); bIM.setMatrixAt(nb++, dm.matrix); }
    bIM.count = nb; bIM.instanceMatrix.needsUpdate = true;
    if (rainOn) for (let i = 0; i < 20; i++) { const P = 0.8; const u = (((t - TL.c0) / P + hash3(i, 6, 5)) % 1); const x = TOW_X + (hash3(i, 7, 5) - 0.5) * 24, z = SZ + 1 + (hash3(i, 8, 5)) * 7, y = topY + 46 - 66 * u;
      if (y < 1.2) continue; dm.position.set(x, y, z); dm.rotation.set(u * 7, u * 5 + i, u * 4); dm.scale.setScalar(0.5); dm.updateMatrix(); bills.setMatrixAt(nl++, dm.matrix); }
    bills.count = nl; bills.instanceMatrix.needsUpdate = true;
    // ---- supercar rolls in from the left and stops by the VI
    const cd = seg(t, 0.0, 0.95), ce = 1 - (1 - cd) ** 3; const cx = mix(-60, 9, ce);
    const brake = Math.exp(-9 * Math.max(0, t - 0.95)) * Math.sin(Math.max(0, t - 0.95) * 18) * (t > 0.95 ? 1 : 0);
    car.position.x = cx; carBody.rotation.z = -0.06 * Math.max(0, brake) * 1.2 + 0.015 * Math.sin(t * 20) * (1 - cd); carBody.position.y = 0.25 * Math.sin(t * 24) * (1 - cd) + 0.3 * brake;
    wheels.forEach((wg) => { wg.rotation.z = -cx / 3.2; });
    glowCar.position.x = cx; glowCar.intensity = 50 + 18 * Math.sin(t * 9);
    crew.forEach((g, i) => { g.rotation.z = (0.06 * Math.sin(t * 7 + i)) - 0.12 * (1 - cd) * (i ? 1 : 1.2) + 0.35 * brake; g.rotation.y = done ? 0.35 * smooth(seg(w, 0, 0.2)) : 0; });
    // smoke puffs at the screech
    let ns = 0; for (let i = 0; i < 10; i++) { const a = t - 0.78 - i * 0.025; if (a < 0 || a > 0.55) continue; const k = a / 0.55; dm.position.set(cx - 12 - k * 7 - i * 0.6, 1.5 + k * 3.5, 21 - (i % 2) * 11); dm.rotation.set(0, k, 0); dm.scale.setScalar((0.6 + hash3(i, 2, 2)) * (1 + 3 * k) * (1 - k)); dm.updateMatrix(); smoke.setMatrixAt(ns++, dm.matrix); }
    smoke.count = ns; smoke.instanceMatrix.needsUpdate = true;
    // ---- Spider-Man watches the tower grow
    const sy = sp.position.y + 17;
    const dy = topY - sy, dx = TOW_X - PILE_X; const look = Math.atan2(dy, dx);
    const breathe = Math.sin(t * 5.3);
    torso.scale.set(1, 1 + 0.012 * breathe, 1);
    const jolt = done ? Math.max(0, Math.sin(Math.min(w * 9, Math.PI))) * Math.exp(-2 * w) : 0;
    sp.position.y = BASE + HS + 3.5 + 2.2 * jolt;
    headG.rotation.set(-clamp01(look * 0.9 + 0.1) * 0.9 + (done ? -0.15 : 0), 0.32 + (done ? 0.1 : 0) + 0.06 * Math.sin(t * 2.6), 0.03 * Math.sin(t * 3.1));
    showEyes(done ? 'wide' : (t % 1.9) < 0.07 ? 'squint' : (p > 0.55 ? 'wide' : 'open'));
    const kick = done ? 0 : 0.14 * Math.sin(t * 6.8);
    legL.rotation.x = kick; legR.rotation.x = -kick;
    const th = smooth(seg(w, 0, 0.22)), over = backOut(seg(w, 0, 0.28), 2.0);
    // arms at rest: hands on knees; at the end: both hands clutch the head
    armL.up.rotation.set(mix(-0.55, 0, th), 0, mix(-0.12, 2.2, th * over)); armL.fo.rotation.set(mix(-0.9, 0, th), 0, mix(0, 1.78, th));
    armR.up.rotation.set(mix(-0.55, 0, th), 0, mix(0.12, -2.2, th * over)); armR.fo.rotation.set(mix(-0.9, 0, th), 0, mix(0, -1.78, th));
    // ---- end: VI flag planted on the tower, gold/pink sparkles
    flagG.visible = done && HF > 0 && span > 0; if (flagG.visible) { const k = backOut(seg(w, 0.0, 0.3), 1.8); flagG.position.set(TOW_X, topY - 0.5, SZ); flagG.scale.setScalar(Math.max(0.001, k)); flag.rotation.y = 0.06 * Math.sin(t * 9); }
    const cc = new THREE.Vector3(TOW_X, topY + 8, SZ + 3);
    for (let i = 0; i < NSP; i++) { const a = i / NSP * Math.PI * 2 + 0.3; const on = done && span > 0 && w > 0.05 && w < 0.7; const b = Math.max(0, w - 0.05);
      const r = 9 + 11 * (1 - Math.exp(-6 * b)) * (0.75 + 0.5 * hash3(i, 1, 2)); const sz = on ? 1.3 * (1 - b / 0.65) * (i % 2 ? 1 : 0.6) : 0;
      dm.position.set(cc.x + Math.cos(a) * r, cc.y - 4 + Math.sin(a) * r * 0.85, cc.z); dm.rotation.set(0, 0, Math.PI / 4); dm.scale.setScalar(Math.max(0, sz)); dm.updateMatrix(); (i % 2 ? spk : spk2).setMatrixAt(i, dm.matrix); }
    spk.instanceMatrix.needsUpdate = true; spk2.instanceMatrix.needsUpdate = true;
    viLight.intensity = 120 + 20 * Math.sin(t * 8) + (done ? 40 * Math.exp(-5 * w) : 0);
    const raw = from + span * p; const count = raw >= to - 1e-6 ? to : Math.min(to, sig3(raw));
    return { count, settle: done ? Math.exp(-6 * w) * Math.sin(w * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createGta6Scene;
