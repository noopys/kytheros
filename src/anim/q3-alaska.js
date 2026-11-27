// Daily 2026-11-23 Q3 answer animation: "Seward's Folly". William Seward (hawk nose, wild white hair, black frock coat) pours a
// bag of gold from his hand while Baron Stoeckl (huge moustache, fur hat, green uniform) welcomes it; the coins arc across the
// room and heap into a pile in front of a big standing relief map of Alaska (real outline, snowy ranges, rivers) under an aurora.
// The count ticks UP from $0 in k / M (3 significant figures while it runs, exact on the guess) and the coin pile reaches its
// full size exactly at the GUESS (log-scaled to the guess, never the answer). At the end the little pin at Sitka swaps from the
// Russian to the American flag, Seward punches the air and gold sparkles burst over the pile.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, hash3, mesh, MAT } from './voxel.js';
import { C, alaskaMap, mapPin, sewardHead, sewardBody, sewardArm, sewardLegs, stoecklHead, stoecklBody, stoecklArm, stoecklLegs, coin, moneyBag, usFlag, ruFlag, floor, easelLeg } from './models-n23q3.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, s = 2.2) => { k = clamp01(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
// timeline (seconds). Whole thing is 3.6 s including fade in/out (same as the approved scenes).
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const meta = { from: 0, unit: '$' };
export const UNIT = '';
const sig3 = (x) => { if (x < 1000) return Math.floor(x); const r = 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(Math.floor(x / r) * r); };
/** Exact compact dollars: 950 -> "$950", 12300 -> "$12.3k", 123456 -> "$123,456", 7200000 -> "$7.2M", 7234567 -> "$7.234567M" (never rounds). */
export function FORMAT(n) {
  n = Math.max(0, Math.round(Number(n) || 0)); if (n < 1000) return '$' + n;
  const trim = (s) => s.replace(/0+$/, ''); const s = String(n);
  if (n < 1e6) { if (n % 100 === 0) { const f = trim(s.slice(-3)); return '$' + s.slice(0, -3) + (f ? '.' + f : '') + 'k'; } return '$' + n.toLocaleString('en-US'); }
  const k = n >= 1e12 ? 12 : n >= 1e9 ? 9 : 6, fr = trim(s.slice(s.length - k));
  return '$' + Number(s.slice(0, s.length - k)).toLocaleString('en-US') + (fr ? '.' + fr : '') + (k === 12 ? 'T' : k === 9 ? 'B' : 'M');
}
/** Longest label the count shows on the way to `to` (inline.js sizes the count to fit it next to the Daily Dash sign). */
export function WIDEST(to) { const a = FORMAT(to), b = FORMAT(sig3(to * 0.999)); return b.length > a.length ? b : a; }

export function createAlaskaScene({ canvas, W, H, from = 0, to = 100, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const span = to - from;
  const PC = 2.3; const prog = (t) => 1 - (1 - seg(t, TL.c0, TL.c1)) ** PC;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const world = new THREE.Group(); world.rotation.y = 0.07; scene.add(world);
  const add = (vox, [x, y, z], opts = {}, parent = world) => { const o = toObject(vox, { jitter: 0.05, ...opts }); o.position.set(x, y, z); parent.add(o); return o; };
  const dm = new THREE.Object3D();

  // ---------- room: checker floor, easel, the big Alaska map ----------
  add(floor(64, 20, 16), [0, 0, 0], { jitter: 0.03 });
  const MS = 0.7, MY = 82;
  const map = alaskaMap(); const mapG = new THREE.Group(); mapG.position.set(0, MY, -11); mapG.scale.setScalar(MS); world.add(mapG);
  add(map, [0, 0, 0], { jitter: 0.04 }, mapG);
  for (const x of [-30, 30]) { const l = add(easelLeg(MY - 26), [x * 0.8 - 1, 0, -14.5]); l.rotation.x = 0.0; }
  add((() => { const v = new Vox(); v.box(0, 0, 0, 48, 1, 1, C.woodD); return v; })(), [-24, 20, -14.5], { jitter: 0.03 });
  // pins on the map: Sitka's flag changes hands (Russian tricolour -> Stars and Stripes) when the count lands
  const [px, py] = map.cell(86, 47);
  const pinRU = new THREE.Group(), pinUS = new THREE.Group(); const sitkaZ = 9;
  for (const g of [pinRU, pinUS]) { g.position.set(px, py, sitkaZ - 3); mapG.add(g); }
  // flags lie in the xy-plane: rows go along y; build them standing: pole along +y... use a small custom flag
  const smallFlag = (col) => { const v = new Vox(); v.box(0, 0, 0, 0, 12, 0, '#e6e6f0'); v.set(0, 13, 0, C.gold); for (let y = 0; y < 6; y++) for (let x = 1; x <= 9; x++) v.set(x, 12 - y, 0, col(x, y)); return v; };
  const ruSm = smallFlag((x, y) => (y < 2 ? '#f6f6f2' : y < 4 ? '#2a5fc8' : '#d8322c'));
  const usSm = smallFlag((x, y) => (x <= 4 && y < 3 ? (hash3(x, y, 2) < 0.4 ? '#ffffff' : '#2a4fb0') : (y % 2 === 0 ? '#d8322c' : '#ffffff')));
  const ruObj = add(ruSm, [0, 0, 0], { jitter: 0.03 }, pinRU), usObj = add(usSm, [0, 0, 0], { jitter: 0.03 }, pinUS);
  pinRU.position.set(px, py, 2); pinUS.position.set(px, py, 2); pinUS.visible = false;
  // flags at the sides of the room
  const fl = { us: new THREE.Group(), ru: new THREE.Group() };
  fl.us.position.set(47, 0, -9); fl.ru.position.set(-47, 0, -9); world.add(fl.us, fl.ru);
  add(usFlag(), [0, 0, 0], {}, fl.us); add(ruFlag(), [0, 0, 0], {}, fl.ru); fl.ru.scale.x = -1;
  fl.us.scale.setScalar(0.62); fl.ru.scale.set(-0.62, 0.62, 0.62);

  // ---------- starry-sky extras: an aurora behind the map ----------
  { const a = new Vox(); const cols = ['#2fe0a0', '#26c48c', '#1f9c88', '#2f5fb0', '#3a3a8a'];
    for (let x = -90; x <= 90; x += 2) { const top = 120 + 14 * Math.sin(x * 0.05 + 1.2) + 6 * Math.sin(x * 0.12), len = 34 + 12 * Math.sin(x * 0.07 + 0.4);
      for (let k = 0; k < len; k += 2) { const y = Math.round(top - k); const c = cols[Math.min(4, Math.floor(k / len * 5))]; for (const dx of [0, 1]) for (const dy of [0, 1]) a.set(x + dx, y + dy, 0, c, true); } }
    const auroraMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.16, depthWrite: false });
    const o = toObject(a, { jitter: 0 }, { glow: auroraMat }); o.position.set(0, -26, -44); world.add(o); o.traverse((m) => { m.castShadow = false; m.receiveShadow = false; }); }
  const NS = 22; const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#dfe6ff' }), NS); stars.frustumCulled = false; world.add(stars);
  for (let i = 0; i < NS; i++) { dm.position.set(hash3(i, 1, 4) * 140 - 70, 70 + hash3(i, 2, 4) * 55, -60); dm.scale.setScalar(0.6 + hash3(i, 5, 1)); dm.updateMatrix(); stars.setMatrixAt(i, dm.matrix); }

  // ---------- the two diplomats ----------
  const FS = 1.4, FZ = 3;
  function figure({ legs, body, headParts, armR, armL, x, ry, armY = 21 }) {
    const g = new THREE.Group(); g.position.set(x, 0, FZ); g.rotation.y = ry; g.scale.setScalar(FS); world.add(g);
    add(legs, [0, 0, 0], {}, g); const torso = add(body, [0, 0, 0], {}, g);
    const headG = new THREE.Group(); headG.position.set(0, 22, 0); g.add(headG); add(headParts.head, [0, 0, 0], {}, headG); const hair = add(headParts.hair, [0, 0, 0], {}, headG); headG.scale.setScalar(1.16);
    const aR = new THREE.Group(); aR.position.set(7, armY, 0); g.add(aR); add(armR, [0, 0, 0], {}, aR);
    const aL = new THREE.Group(); aL.position.set(-7, armY, 0); g.add(aL); add(armL, [0, 0, 0], {}, aL);
    return { g, torso, headG, hair, aR, aL };
  }
  const bagArm = (() => { const v = sewardArm(false); const b = moneyBag(), fl = new Vox(); for (const q of b.m.values()) fl.set(q.x, -q.y, q.z, q.hex); const bag = new Vox(); bag.add(fl, 0, -9, 1); v.add(bag); return v; })();
  const sew = figure({ legs: sewardLegs(), body: sewardBody(), headParts: sewardHead(), armR: sewardArm(true), armL: bagArm, x: 33, ry: -0.5 });
  const sto = figure({ legs: stoecklLegs(), body: stoecklBody(), headParts: stoecklHead(), armR: stoecklArm(), armL: stoecklArm(), x: -33, ry: 0.5 });
  // Seward holds the bag in his right hand (viewer's left); coins pour out of its mouth

  // ---------- the coin pile: log-scaled to the guess, sorted bottom-up so the heap grows as coins land ----------
  const Lv = to <= 0 ? 0 : Math.min(1, Math.log10(Math.max(1, to)) / 9);
  const coinsList = (() => {
    if (to <= 0) return [];
    const rc = 1.3 + 2.3 * Lv, Hm = 2 + 19 * Lv; const L = [];
    for (let iz = -5; iz <= 5; iz++) for (let ix = -5; ix <= 5; ix++) { const d = Math.hypot(ix + 0.15 * Math.sin(iz * 2.1), iz * 0.95 + 0.1 * Math.sin(ix * 1.7)); const f = 1 - (d / rc) ** 1.7; if (f <= 0) continue;
      const hc = Math.max(1, Math.round(Hm * f * (0.85 + 0.3 * hash3(ix, iz, 9))));
      for (let k = 0; k < hc; k++) { const off = (k & 1) ? 2 : 0; L.push({ x: ix * 4.9 + off + (hash3(ix, k, iz) - 0.5) * 0.5, z: iz * 4.9 + off * 0.8 + (hash3(iz, k, ix) - 0.5) * 0.5, k, ry: hash3(ix, iz, k) * 6.28, sort: k + hash3(ix, k, iz + 3) * 2.4 }); } }
    L.sort((a, b) => a.sort - b.sort);
    const n = Math.min(L.length, to < 12 ? Math.max(1, to) : L.length); return L.slice(0, n);
  })();
  const N = coinsList.length; const PILE = new THREE.Vector3(0, 0, 11);
  const ims = [0, 1, 2].map((k) => { const g = mesh(coin(k), { jitter: 0.05 }).solid; const im = new THREE.InstancedMesh(g, MAT.solid(), Math.max(1, N)); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; world.add(im); return im; });
  const HAND = new THREE.Vector3();   // bag mouth in world coordinates (updated each frame)
  const sEu = new THREE.Euler(), sQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), axis = new THREE.Vector3();
  const FALLT = coinsList.map((c, i) => 0.36 + 0.14 * hash3(i, 2, 8));
  const LAND = coinsList.map((c, i) => { const p = (i + 1) / N; const s = 1 - (1 - p) ** (1 / PC); return TL.c0 + 0.4 + s * (TL.c1 + 0.08 - TL.c0 - 0.4); });

  // ---------- sparkles ----------
  const NSP = 28; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; world.add(spk);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.15));
  const key = new THREE.DirectionalLight('#fff0d6', 2.6); key.position.set(-40, 90, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 85, bottom: -30, near: 1, far: 320 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#a99bff', 0.6); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#9fb6ff', 1.2); rim.position.set(20, 50, -80); scene.add(rim);
  const front = new THREE.DirectionalLight('#ffd9b0', 1.0); front.position.set(-10, 10, 90); scene.add(front);
  const aspect = W / H; const HALF0 = 66.5; const half = HALF0; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize();
  const setCam = (k) => { const hh = HALF0 - 2.0 * k; cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    const tg = new THREE.Vector3(0, 58.5 + 1.5 * k, 0); cam.position.copy(tg).addScaledVector(dir, 320); cam.lookAt(tg); };
  setCam(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const mix = (a, b, k) => a + (b - a) * k;
  function update(t) {
    const p = prog(t), w = t - TL.c1, done = w >= 0; setCam(smooth(seg(t, 0, TL.c1 + 0.4)));
    const pour = (done ? 0 : 1) * seg(t, TL.c0 - 0.1, TL.c0 + 0.1);
    const cheer = smooth(seg(w, 0.0, 0.2)) * (1 - 0.0 * seg(w, 0.4, 0.8)), pop = backOut(seg(w, 0, 0.3));
    // ---- Seward: right arm tips the bag over the pile, left arm holds the treaty; Stoeckl welcomes the money
    const tt = t * 7.0;
    sew.aL.rotation.set(mix(-0.35, -0.2, cheer), 0, mix(-1.5 + 0.12 * Math.sin(tt * 1.4), -2.6, cheer)); sew.aR.rotation.set(mix(-0.7 + 0.06 * Math.sin(tt), -0.6, cheer), 0, mix(0.25, 2.75 + 0.06 * Math.sin(tt * 1.3), cheer));
    sto.aR.rotation.set(mix(-1.0 + 0.1 * Math.sin(tt + 1), -0.6, cheer), 0, mix(0.55, 2.75 + 0.06 * Math.sin(tt * 1.2), cheer)); sto.aL.rotation.set(mix(-1.0 + 0.1 * Math.sin(tt + 2), -0.6, cheer), 0, mix(-0.55, -2.75 - 0.06 * Math.sin(tt * 1.2 + 1), cheer));
    for (const f of [sew, sto]) { const bob = Math.abs(Math.sin(tt * 0.5 + (f === sto ? 1 : 0))) * (0.5 + 1.5 * cheer); f.g.position.y = bob * (done ? 1.6 : 0.5); f.headG.rotation.z = (f === sew ? -1 : 1) * (0.05 + 0.08 * Math.sin(tt * 0.5) + 0.06 * cheer); f.hair.rotation.z = 0.04 * Math.sin(tt * 1.4); }
    sew.headG.rotation.y = 0.35 * (1 - cheer); sto.headG.rotation.y = -0.25 * (1 - cheer);
    // bag mouth world position
    sew.g.updateMatrixWorld(true); tmpV.set(0, -19, 1); sew.aL.localToWorld(tmpV); world.worldToLocal(tmpV); HAND.copy(tmpV);
    // ---- coins: spawn at the bag, arc over, land flat on the pile
    let used = [0, 0, 0], landed = 0;
    for (let i = 0; i < N; i++) { const c = coinsList[i]; const u0 = (t - (LAND[i] - FALLT[i])) / FALLT[i]; if (u0 <= 0) continue; const u = Math.min(1, u0); const k3 = c.k % 3;
      const ex = PILE.x + c.x, ey = 0.6 + c.k * 1.2, ez = PILE.z + c.z; const apex = 10 + 8 * hash3(i, 3, 3);
      const e = u * u * 0.35 + u * 0.65;                                            // faster as it drops
      dm.position.set(mix(HAND.x, ex, u), mix(HAND.y, ey, e) + 4 * apex * u * (1 - u) * (1 - 0.25 * u), mix(HAND.z, ez, u));
      axis.set(hash3(i, 1, 1) - 0.5, 1, hash3(i, 2, 2) - 0.5).normalize(); sQ.setFromAxisAngle(axis, (1 - u) * (5 + 9 * hash3(i, 4, 4)) + c.ry * u);
      if (u < 1) { sEu.set((1 - u) * 2.2 * Math.sin(i), 0, (1 - u) * 2.2 * Math.cos(i * 1.3)); dm.quaternion.setFromEuler(sEu).multiply(sQ); } else dm.quaternion.setFromAxisAngle(tmpV.set(0, 1, 0), c.ry);
      const sq = u >= 1 ? 1 - 0.3 * Math.sin(clamp01((t - LAND[i]) / 0.12) * Math.PI) : 1; dm.scale.set(1.2, 1.2 * sq, 1.2); dm.updateMatrix(); ims[k3].setMatrixAt(used[k3]++, dm.matrix); if (u >= 1) landed++; }
    ims.forEach((im, k) => { im.count = used[k]; im.instanceMatrix.needsUpdate = true; });
    // ---- Sitka: the flag changes hands when the count lands
    const sw = seg(w, 0.0, 0.25); pinRU.visible = !(sw > 0.4); pinUS.visible = sw > 0.4; const flip = Math.sin(Math.min(1, sw) * Math.PI);
    ruObj.scale.set(1, 1 - 0.5 * flip, 1); usObj.scale.set(1, 0.5 + 0.7 * (1 - flip) + 0.35 * flip * 0, 1); pinUS.scale.setScalar(1 + 0.35 * Math.sin(clamp01(w / 0.4) * Math.PI));
    const flut = Math.sin(t * 6); fl.us.scale.x = 0.62 * (1 - 0.1 * Math.abs(flut)); fl.ru.scale.x = -0.62 * (1 - 0.1 * Math.abs(Math.sin(t * 6 + 1.7)));
    // ---- sparkles over the pile when the count lands
    const spw = Math.max(0, w);
    for (let i = 0; i < NSP; i++) { const a = i / NSP * Math.PI * 2 + 0.3; const on = spw > 0.02 && spw < 0.6; const b = Math.max(0, spw - 0.02);
      const r = 8 + 20 * (1 - Math.exp(-5 * b)) * (0.7 + 0.6 * hash3(i, 1, 2)); const sz = on ? 1.5 * (1 - b / 0.58) * (i % 2 ? 1 : 0.6) : 0;
      dm.position.set(PILE.x + Math.cos(a) * r, 16 + Math.sin(a) * r * 0.7 + 4, PILE.z + 6); dm.rotation.set(0, 0, Math.PI / 4); dm.scale.setScalar(Math.max(0, sz)); dm.quaternion.setFromEuler(dm.rotation); dm.updateMatrix(); spk.setMatrixAt(i, dm.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    const raw = from + span * p; const count = raw >= to - 1e-6 ? to : Math.min(to, sig3(raw));
    return { count, settle: done ? Math.exp(-6 * w) * Math.sin(w * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createAlaskaScene;
