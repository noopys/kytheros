// Daily #12 Q1 answer animation: "Summit snooze". Side view of a generic summit hall (no flags, no logos, no likeness).
// A delegate at the long table nods off while a speaker drones on at the lectern; Z's drift up and to the right, the big
// hourglass (the game's own icon) drains, and the count ticks up in seconds. When the count reaches the player's guess
// the delegate jolts awake (head snaps up, "!"), the Z's pop and the sand stops.
// lite: true (phones / low-end) drops GTAO + MSAA and halves the shadow map.
// createScene({ canvas, W, H, from, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { toObject, hash3, rng } from './voxel.js';
import { Q, delegateHead, seatedBody, speakerBody, podium, chair, table, nameplate, waterGlass, papers, hourglass, zed, bubble, bang, colonnade, floorSlab, voxBall, trumpHead, TR } from './models-q1.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const backOut = (k, s = 2.2) => { k = clamp01(k); return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2; };
// timeline (seconds). Whole thing is 3.6 s including fade in/out (same as the approved ship scene).
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
// Ease-out count. Small counts (a handful of seconds) use a gentler curve so each second gets its own visible tick.
let PCOUNT = 3.0; const ease = (k) => 1 - (1 - k) ** PCOUNT; const easeInv = (e) => 1 - (1 - e) ** (1 / PCOUNT);
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
const speedN = (t) => (t < TL.c0 || t >= TL.c1) ? 0 : (1 - seg(t, TL.c0, TL.c1)) ** (PCOUNT - 1);

export function createNapScene({ canvas, W, H, from = 0, to = 7, lite = false, ao = !lite }) {
  PCOUNT = Math.abs(to - from) <= 30 ? 1.6 : Math.abs(to - from) <= 300 ? 2.2 : 3.0;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const world = new THREE.Group(); world.rotation.y = 0.2; scene.add(world);
  const add = (vox, [x, y, z], opts = {}, parent = world) => { const o = toObject(vox, { jitter: 0.05, ...opts }); o.position.set(x, y, z); parent.add(o); return o; };
  const noShadow = (o) => { o.traverse(m => { if (m.isMesh) m.castShadow = false; }); return o; };

  // ---------- the hall ----------
  add(floorSlab(-46, 46, -17, 12), [0, 0, 0], { jitter: 0.03 });
  add(colonnade([-11, 17, 45], 27), [0, 0, -15]);
  add(table(-10, 31), [0, 0, 0]);
  add(chair(), [3, 0, -6]);
    add(nameplate(), [11, 10, 2.8]);
  add(waterGlass(), [-2.5, 10, 1]); add(papers(), [-3, 10, -3.5]); add(papers(), [-8, 10, -2.5]); add(waterGlass(), [28, 10, 0]);
  add(podium(), [-23, 0, -3]);

  // ---------- the sleepy delegate (head nods about the neck) ----------
  const NECK = new THREE.Vector3(3, 19.5, -6.5);
  const hero = new THREE.Group(); hero.position.copy(NECK); world.add(hero);
  const torso = add(seatedBody({ suit: TR.suit, suitD: TR.suitD, suitL: TR.suitL, tie: TR.tie, tieD: TR.tieD, skin: TR.skin, skinL: TR.skinL, skinD: TR.skinD, tieLow: -11, pocket: false }), [0, 0, 0], {}, hero);
  const headG = new THREE.Group(); hero.add(headG);
  const hd = trumpHead();
  add(hd.head, [0, 0, 0], {}, headG);
  const part = (v) => { const o = add(v, [0, 0, 0], { jitter: 0.02 }, headG); o.visible = false; return o; };
  const eyes = Object.fromEntries(Object.entries(hd.eyes).map(([k, v]) => [k, part(v)]));
  const mouths = Object.fromEntries(Object.entries(hd.mouth).map(([k, v]) => [k, part(v)]));
  const ballMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.5, roughness: 0.05, clearcoat: 1, emissive: new THREE.Color('#8fd8ff'), emissiveIntensity: 0.2, depthWrite: false });
  const ball = add(voxBall(2.2), [0, 0, 0], { jitter: 0, aoStrength: 0 }, headG); ball.children[0].material = ballMat; ball.children[0].castShadow = false; ball.visible = false;
  const show = (set, key) => { for (const k in set) set[k].visible = k === key; };

  // ---------- the speaker ----------
  const SPK = new THREE.Vector3(-23, 23.5, -6.5);
  const spk = new THREE.Group(); spk.position.copy(SPK); world.add(spk);
  const sb = speakerBody(); add(sb.body, [0, 0, 0], {}, spk);
  const armG = new THREE.Group(); armG.position.set(5, -8, 1); spk.add(armG); add(sb.arm, [0, 0, 0], {}, armG);
  const sHeadG = new THREE.Group(); spk.add(sHeadG);
  const sh = delegateHead({ hair: Q.hair2, hairD: '#1c1622', part: -1 }); add(sh.head, [0, 0, 0], {}, sHeadG);
  const sEyes = Object.fromEntries(Object.entries(sh.eyes).map(([k, v]) => { const o = add(v, [0, 0, 0], {}, sHeadG); o.visible = false; return [k, o]; }));
  const sMouth = Object.fromEntries(Object.entries(sh.mouth).map(([k, v]) => { const o = add(v, [0, 0, 0], {}, sHeadG); o.visible = false; return [k, o]; }));

  // ---------- hourglass ----------
  const HG = new THREE.Group(); HG.position.set(20, 9.5, -0.5); HG.scale.setScalar(0.82); world.add(HG);
  const hg = hourglass();
  add(hg.frame, [0, 0, 0], {}, HG);
  const glassMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1, emissive: new THREE.Color('#5fb8ff'), emissiveIntensity: 0.15, depthWrite: false });
  const glass = add(hg.glass, [0, 0, 0], { aoStrength: 0, jitter: 0 }, HG); glass.children[0].material = glassMat; glass.children[0].castShadow = false; glass.renderOrder = 3;
  const sandMat = new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: new THREE.Color('#ffb020'), emissiveIntensity: 0.18 });
  const NT = hg.top.length, NB = Math.min(hg.bottom.length, NT);
  const box1 = new THREE.BoxGeometry(1, 1, 1); const dm = new THREE.Object3D();
  const mkSand = (cells, n) => { const m = new THREE.InstancedMesh(box1, sandMat, n); cells.slice(0, n).forEach(([x, y, z], i) => { dm.position.set(x, y, z); dm.scale.setScalar(1); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); m.setColorAt(i, new THREE.Color(hash3(x, y, z) < 0.3 ? Q.sandD : Q.sand)); }); m.castShadow = false; HG.add(m); return m; };
  const sandTop = mkSand(hg.top, NT), sandBot = mkSand(hg.bottom, NB);
  const NSTREAM = Math.ceil(hg.neckY);
  const stream = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5), sandMat, NSTREAM); stream.frustumCulled = false; HG.add(stream);

  // ---------- Z's, speech bubbles, "!" ----------
  const zGeo = toObject(zed(), { jitter: 0 });
  const NZ = 6, zs = []; let last = 0.2;
  for (let i = 0; i < NZ; i++) {
    const e = (i + 0.35) / NZ * 0.9; let ts = TL.c0 + easeInv(e) * (TL.c1 - TL.c0); ts = Math.max(ts, last + 0.42); last = ts;
    const o = zGeo.clone(); o.visible = false; noShadow(o); world.add(o);
    zs.push({ ts, o, size: [0.42, 0.55, 0.68][i % 3], ph: hash3(i, 3, 7) * 6 });
  }
  const bubGeo = noShadow(toObject(bubble(), { jitter: 0 }));
  const bubbles = [0.05, 0.75, 1.45, 2.15, 2.85].map((ts, i) => { const o = bubGeo.clone(); o.visible = false; world.add(o); return { ts, o, i }; });
  const bangO = noShadow(add(bang(), [0, 0, 0])); bangO.visible = false;

  // ---------- particle bursts (Z pops, sparkle) ----------
  const MAXI = 240; const pMat = new THREE.MeshBasicMaterial({ color: '#eef0ff', toneMapped: false });
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), pMat, MAXI); parts.frustumCulled = false; world.add(parts); let ni = 0;
  const put = (x, y, z, s) => { if (ni >= MAXI || s <= 0.04) return; dm.position.set(x, y, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(s); dm.updateMatrix(); parts.setMatrixAt(ni++, dm.matrix); };

  // ---------- lights: warm key, cool fill, cool rim from behind (separates the silhouettes from the navy sky) ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.05));
  const key = new THREE.DirectionalLight('#ffe6c0', 3.0); key.position.set(-30, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#a99bff', 0.65); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#9fb6ff', 1.4); rim.position.set(20, 40, -80); scene.add(rim);
  const front = new THREE.DirectionalLight('#ffd9b0', 0.9); front.position.set(5, -5, 70); scene.add(front);   // low front bounce so a drooped face doesn't go muddy
  const lamp = new THREE.PointLight('#ffcf5a', 60, 40, 1.6); lamp.position.set(4, 30, 6); scene.add(lamp);

  // ---------- camera: slow dolly left -> right (world drifts behind), ortho side view like the ship ----------
  const half = 33, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.3, 1).normalize();
  const setCam = (x) => { const tg = new THREE.Vector3(x, 15, 0); cam.position.copy(tg).addScaledVector(dir, 320); cam.lookAt(tg); };
  setCam(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- acting ----------
  const CATCH = [1.02, 1.8];                                                            // the "head bob" catches
  const catchK = (u) => u < 0 ? 0 : u < 0.07 ? u / 0.07 : Math.exp(-(u - 0.07) * 5);
  const sleepPitch = (t) => { const s = smooth(seg(t, 0.28, 2.62)); let p = 0.5 * s; for (const c of CATCH) p -= 0.2 * catchK(t - c) * Math.min(1, s * 2); return Math.max(0, p + 0.025 * Math.sin(t * 7) * s); };
  const P1 = sleepPitch(TL.c1 - 1e-4);
  const zBase = new THREE.Vector3(8.5, 27, -4.5);
  const mouthAt = new THREE.Vector3(-19.5, 27.5, -3);

  function update(t) {
    const p = prog(t), sp = speedN(t), w = t - TL.c1, awake = w >= 0.03; ni = 0;
    setCam(-6 + 6 * smooth(seg(t, 0.0, TL.c1 + 0.3)));
    // delegate head
    let pitch, roll, jolt = 0;
    if (w < 0) { pitch = sleepPitch(t); roll = 0.24 * smooth(seg(t, 0.4, 2.6)) + 0.03 * Math.sin(t * 3.1) * seg(t, 0.4, 1); }
    else { pitch = P1 * Math.cos(w * 13) * Math.exp(-7 * w); roll = 0.24 * Math.exp(-9 * w); jolt = 0.9 * Math.sin(Math.min(w * 18, Math.PI)) * Math.exp(-5 * w); }
    headG.rotation.set(pitch, 0, -roll); headG.position.set(0, jolt * 0.6, 0);
    torso.position.y = jolt * 0.5 - 0.35 * smooth(seg(t, 0.4, 2.6)) * (w < 0 ? 1 : Math.exp(-8 * w));
    torso.scale.y = 1 + 0.012 * Math.sin(t * 5.4);
    const fl = CATCH.some(c => t > c && t < c + 0.13);
    show(eyes, w >= 0 ? (awake ? (w < 0.5 ? 'wide' : 'open') : 'shut') : t < 0.3 ? 'open' : t < 0.48 || fl ? 'half' : 'shut');
    show(mouths, w >= 0 ? (w < 0.55 ? 'o' : 'line') : t < 0.75 ? 'line' : (Math.sin(t * 7) > 0 ? 'o' : 'snore'));
    // snore bubble from the nose: grows and shrinks with each breath, pops when he jolts awake
    { const on = t > 0.85 && w < 0; const br = 0.5 - 0.5 * Math.cos((t - 0.85) * 2 * Math.PI / 0.9); const g = smooth(seg(t, 0.85, 1.4));
      ball.visible = on; const r = 0.75 * (g * (0.2 + 0.8 * br) + 0.05); ball.scale.setScalar(r); ball.position.set(1.4, 3 - 1.4 * r, 3.0 + 2.2 * r); }
    if (w > 0 && w < 0.35) { const hp = new THREE.Vector3(0.6, 1.5, 5); headG.updateWorldMatrix(true, false); hp.applyMatrix4(headG.matrixWorld); world.worldToLocal(hp);
      const r = rng(99); for (let j = 0; j < 10; j++) { const th = r() * 6.283, v = 8 + r() * 8; put(hp.x + Math.cos(th) * v * w, hp.y + Math.sin(th) * v * w, hp.z + 1, 0.6 * (1 - w / 0.35)); } }
    // speaker: talks and gestures; after the jolt he stops and side-eyes the delegate
    const talk = w < 0.08;
    armG.rotation.x = talk ? -0.35 - 0.45 * Math.max(0, Math.sin(t * 6.3)) : -0.35 * Math.exp(-6 * w);
    sHeadG.rotation.set(talk ? 0.05 * Math.sin(t * 6.3 + 1) : 0, talk ? 0.12 * Math.sin(t * 1.7) : 0.55 * smooth(seg(w, 0.08, 0.3)), 0);
    show(sEyes, !talk && w < 0.6 ? 'half' : (t % 1.3) < 0.08 ? 'shut' : 'open');
    show(sMouth, talk ? (Math.floor(t * 9) % 3 ? 'o' : 'line') : 'line');
    // hourglass: sand drains with the count; the stream stops when it does
    const nTop = Math.round(NT * (1 - 0.82 * p)); sandTop.count = nTop; sandBot.count = Math.min(NB, NT - nTop);
    let k = 0; if (sp > 0.02) { const pile = 2 + 6 * p; for (let y = Math.floor(hg.neckY) - 1; y > pile; y--) { dm.position.set(0, y - ((t * 14) % 1), 0); dm.scale.set(1, 1, 1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); stream.setMatrixAt(k++, dm.matrix); } }
    stream.count = k; stream.instanceMatrix.needsUpdate = true;
    // Z's (more of them early, following the count) and their pop on waking
    for (const z of zs) {
      const a = t - z.ts, L = 1.05, pos = (aa) => { const d = aa * (1 - 0.25 * aa); return [zBase.x + 13 * d + 1.0 * Math.sin(aa * 5 + z.ph), zBase.y + 10 * d, zBase.z + 2 * d]; };
      const popped = w > 0 && z.ts < TL.c1 && TL.c1 - z.ts < L;
      if (popped) {                                                                       // alive at the wake-up: burst
        const age = TL.c1 - z.ts, [x, y, zz] = pos(age);
        z.o.visible = w < 0.07; z.o.scale.setScalar(z.size * (1 + 0.25 * age) * (1 + 4 * w)); z.o.position.set(x, y, zz);
        if (w < 0.5) { const r = rng(17 + Math.round(z.ts * 100)); for (let j = 0; j < 9; j++) { const th = r() * 6.283, v = 9 + r() * 9; put(x + Math.cos(th) * v * w, y + Math.sin(th) * v * w - 9 * w * w, zz, 0.9 * (1 - w / 0.5)); } }
        continue;
      }
      if (a < 0 || a > L || z.ts >= TL.c1) { z.o.visible = false; continue; }
      const [x, y, zz] = pos(a); z.o.visible = true; const sIn = backOut(seg(a, 0, 0.2)), sOut = 1 - smooth(seg(a, L - 0.3, L));
      z.o.scale.setScalar(z.size * (1 + 0.25 * a) * sIn * sOut); z.o.position.set(x, y, zz); z.o.rotation.set(0, -0.2, 0.3 * Math.sin(a * 4 + z.ph));
    }
    // speech bubbles drift right from the lectern
    for (const b of bubbles) { const a = t - b.ts, L = 0.85; if (a < 0 || a > L || (w > 0.08 && b.ts > TL.c1)) { b.o.visible = false; continue; }
      b.o.visible = true; b.o.position.set(mouthAt.x + 4 * a, mouthAt.y + 1.5 + 2.5 * a, mouthAt.z); b.o.rotation.set(0, -0.2, 0);
      b.o.scale.setScalar(0.62 * backOut(seg(a, 0, 0.16)) * (1 - smooth(seg(a, L - 0.2, L)))); }
    // "!" pops above the delegate when he wakes, then a few sparkles
    if (w > 0.03) { bangO.visible = true; const s = backOut(seg(w, 0.03, 0.22), 3); bangO.scale.setScalar(0.72 * s); bangO.position.set(NECK.x + 6, NECK.y + 12.5 + 0.5 * Math.sin(w * 9) * Math.exp(-4 * w), NECK.z + 1); bangO.rotation.set(0, -0.2, -0.1 + 0.1 * Math.sin(w * 14) * Math.exp(-5 * w)); }
    else bangO.visible = false;
    for (let i = ni; i < MAXI; i++) { dm.scale.setScalar(0); dm.updateMatrix(); parts.setMatrixAt(i, dm.matrix); } parts.instanceMatrix.needsUpdate = true;
    const count = Math.round(from + (to - from) * p);
    return { count, settle: w > 0 ? Math.exp(-6 * w) * Math.sin(w * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; }, dispose: () => { composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createNapScene;   // generic scene contract used by inline.js
