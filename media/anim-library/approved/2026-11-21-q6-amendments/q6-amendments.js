// Q6 answer animation: "We the People... and then some". Side view of a writing desk. A long parchment scroll unrolls
// left->right out of its roll while a big voxel quill scribbles each amendment (abstract ink lines, no letters); every
// amendment gets a red wax seal plopped on it. The count climbs 0 -> guess, the quill crawls through the last one and the
// final seal thunks down exactly on the player's number. Transparent canvas over the site's starry sky.
// createAmendmentsScene({ canvas, W, H, from = 0, to }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, hash3, rng } from './voxel.js';
import { cloud } from './models.js';
import { Q6, quill, seal, roll, rod, candle, inkwell, deskFlag, books, capitol } from './models-q6.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
// timeline (seconds). Whole thing is 3.6 s including fade in/out.
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const PCOUNT = 3.0; const ease = (k) => 1 - (1 - k) ** PCOUNT; const easeInv = (e) => 1 - (1 - clamp01(e)) ** (1 / PCOUNT);
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
const speedN = (t) => (t < TL.c0 || t > TL.c1) ? 0 : (1 - seg(t, TL.c0, TL.c1)) ** (PCOUNT - 1);
const tAt = (p) => TL.c0 + easeInv(p) * (TL.c1 - TL.c0);             // time at which the count progress reaches p
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

export function createAmendmentsScene({ canvas, W, H, from = 0, to = 25, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.min(from, to);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0); renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();

  // ---------- layout ----------
  const span = to - from;
  const NSEAL = Math.min(span, 30);                                    // one seal per amendment (grouped above 30)
  const SP = 5.2;                                                      // parchment length per seal (world units)
  const SCROLL = Math.max(26, NSEAL * SP);                             // parchment that passes under the quill
  const scroll = (t) => SCROLL * prog(t);
  const PX = 5, RX = PX + 5.2;                                         // quill nib x, roll centre x (both fixed on screen)
  const U0 = PX - 7;                                                   // world x of parchment u=0 at t=0
  const uPen = (t) => (PX - U0) + scroll(t);
  const ULEN = Math.ceil(PX - U0 + SCROLL + 16);
  const clip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), RX)];     // parchment only exists left of the roll
  const solidMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, clippingPlanes: clip });
  const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const noShadowCast = (o) => o.traverse(m => { if (m.isMesh) m.castShadow = false; });

  // ---------- desk: periodic in x so it can wrap while scrolling ----------
  const PER = 48, X0 = -96, X1 = 143; const md = (x) => ((x % PER) + PER) % PER;
  const D = new Vox();
  for (let x = X0; x <= X1; x++) { const m = md(x);
    for (let z = -15; z <= 10; z++) {
      const inset = z >= -8 && z <= 8;                                 // green leather writing inset with gold tooling
      const tool = z === -8 || z === 8;
      D.set(x, -1, z, tool ? Q6.brassD : inset ? ((m + z) % 7 === 0 && hash3(m, 4, z) < 0.5 ? Q6.leatherD : Q6.leather) : (m % 12 === 0 ? Q6.walnutD : (hash3(m, 1, z) < 0.25 ? Q6.walnutL : Q6.walnut)));
    }
    for (let y = -4; y <= -2; y++) D.set(x, y, 10, y === -2 ? Q6.brass : y === -4 ? Q6.walnutD : (m % 16 === 0 ? Q6.walnutD : Q6.walnut));
    for (let y = -4; y <= -2; y++) D.set(x, y, 9, Q6.walnutD);
  }
  const desk = new THREE.Group(); scene.add(desk); desk.add(toObject(D, { jitter: 0.05 }));
  const propsObj = [
    [candle(7), -15, -11.5, 0.56], [inkwell(), -8, -11, 0.62], [books(2), 12, -12, 0.55], [deskFlag(), 30, -11.5, 0.6],
  ];
  for (const [vx, px, pz, s] of propsObj) { const geo = toObject(vx, { scale: s, jitter: 0.04 });
    for (let x = px - PER * 4; x <= X1; x += PER) if (x >= X0) { const o = geo.clone(); o.position.set(x, -0.5, pz); desk.add(o); } }

  // ---------- parchment (moves with the count; clipped where it enters the roll) ----------
  const parchG = new THREE.Group(); scene.add(parchG);
  const PV = new Vox();
  for (let u = 0; u <= ULEN; u++) for (let z = -6; z <= 6; z++) {
    const e = Math.abs(z) >= 6; const h = hash3(u, 3, z);
    PV.set(u, 0, z, e ? Q6.parchE : h < 0.12 ? Q6.parchD : (h > 0.94 ? Q6.parchL : Q6.parch));
  }
  for (let u = 0; u <= ULEN; u++) for (const s of [-1, 1]) { PV.set(u, 0, s * 7, Q6.parchD); PV.set(u, 1, s * 7, hash3(u, 5, s) < 0.3 ? Q6.parchE : Q6.parchD); }   // curled edges
  const parchObj = toObject(PV, { jitter: 0.035 }, { solid: solidMat() }); parchG.add(parchObj);
  const startRod = toObject(rod(7), { scale: 1, center: [0.5, 0, 0], jitter: 0.04 }, { solid: solidMat() }); startRod.position.set(-0.6, 1, 0); parchG.add(startRod);

  // ---------- ink: abstract scribble lines per amendment (instanced thin bars, revealed as the nib passes) ----------
  const sealU = [], sealT = [];                                        // parchment u + landing time of every seal
  for (let k = 1; k <= NSEAL; k++) { const vk = from + Math.ceil(k * span / NSEAL); const p = (vk - from) / span; sealT.push(tAt(p)); sealU.push(PX - U0 + SCROLL * p - (k === NSEAL ? 3.6 : 2.2)); }
  const dashes = []; const R = rng(27);
  const colW = Math.min(SP, SCROLL / Math.max(1, NSEAL));
  for (let k = 0; k < NSEAL; k++) {
    const uR = PX - U0 + SCROLL * (k + 1) / NSEAL - 0.5, uL = Math.max(PX - U0 + SCROLL * k / NSEAL + 0.5, uR - colW + 0.9);
    const rows = [-0.4, 1.7, 3.8];
    rows.forEach((z, ri) => { let a = uL + (ri === 0 ? 0.6 : 0); const end = ri === rows.length - 1 ? uL + (uR - uL) * (0.35 + R() * 0.4) : uR;
      while (a < end - 0.35) { const len = Math.min(end - a, 0.7 + R() * 1.6); dashes.push([a, a + len, z + (R() - 0.5) * 0.2]); a += len + 0.5 + R() * 0.35; } });
  }
  const inkMat = new THREE.MeshStandardMaterial({ color: Q6.ink, roughness: 0.35, metalness: 0.0, clippingPlanes: clip });
  const ink = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), inkMat, Math.max(1, dashes.length)); ink.castShadow = false; ink.receiveShadow = true; ink.frustumCulled = false; parchG.add(ink);
  const dummy = new THREE.Object3D();

  // ---------- wax seals ----------
  const sealGeo = toObject(seal(4, 4), { scale: 0.42, jitter: 0.05 }, { solid: solidMat() });
  const sealBig = toObject(seal(6, 9, true), { scale: 0.44, jitter: 0.05 }, { solid: solidMat() });
  const seals = sealU.map((u, k) => { const last = k === NSEAL - 1; const o = (last ? sealBig : sealGeo).clone(); o.position.set(u, 0.45, -3.4); o.rotation.y = (hash3(k, 2, 2) - 0.5) * 0.9; o.visible = false; parchG.add(o); return o; });

  // ---------- the parchment roll (fixed on screen at RX, spins as paper leaves it) ----------
  const RR = 2.6; const rollG = new THREE.Group(); rollG.add(toObject(roll(5, 14), { scale: 0.5, jitter: 0.04 })); rollG.position.set(RX, 0.5 + RR, 0); scene.add(rollG);

  // ---------- the quill (hero) ----------
  const QS = 0.7; const quillG = new THREE.Group(); const qObj = toObject(quill(), { scale: QS, center: [0, 0, 0], jitter: 0.03 }); quillG.add(qObj); scene.add(quillG);
  quillG.rotation.order = 'YXZ';

  // ---------- particles: ink flecks (fly then stay as blots on the parchment), seal sparkles ----------
  const MAXP = 900; const pMat = new THREE.MeshStandardMaterial({ vertexColors: false, color: '#ffffff', roughness: 0.6, clippingPlanes: clip });
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMat, MAXP); parts.frustumCulled = false; parts.castShadow = false; parchG.add(parts);
  const colInk = new THREE.Color(Q6.ink), colGold = new THREE.Color('#ffd23f'), colWhite = new THREE.Color('#fff6d8'), colWax = new THREE.Color(Q6.waxL);
  parts.setColorAt(0, colInk); let np = 0;
  const putP = (x, y, z, sx, sy, sz, c) => { if (np >= MAXP || sx <= 0.03) return; dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); parts.setMatrixAt(np, dummy.matrix); parts.setColorAt(np, c); np++; };
  const NF = 34, flecks = []; const RF = rng(1787);
  for (let i = 0; i < NF; i++) { const p = (i + RF()) / NF * 0.97; const s0 = tAt(p); flecks.push({ s0, vx: -2 - RF() * 7, vy: 3 + RF() * 5, vz: (RF() - 0.5) * 4, z0: 0.5 + RF() * 3.5, sz: 0.35 + RF() * 0.35 }); }
  const G = 46;

  // ---------- far parallax: Capitol + Washington Monument silhouettes, clouds, voxel stars ----------
  const far = new THREE.Group(); scene.add(far);
  const flat = { solid: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }; const cap = toObject(capitol(), { scale: 0.42, jitter: 0.03 }, flat); noShadowCast(cap); cap.traverse(m => { if (m.isMesh) m.receiveShadow = false; }); cap.position.set(-8, -12, -42); far.add(cap);
  const ob = new Vox(); for (let y = 0; y < 34; y++) { const r = y < 2 ? 3 : 2; ob.box(-r, y, -r, r, y, r, y % 8 === 0 ? Q6.skyT : Q6.sky2); } ob.box(-1, 34, -1, 1, 35, 1, Q6.sky2); ob.set(0, 36, 0, Q6.sky2); ob.set(0, 37, 0, '#ff5a5a', true); ob.set(0, 26, 3, Q6.win, true);
  const obj = toObject(ob, { scale: 0.42, jitter: 0.03 }, flat); noShadowCast(obj); obj.position.set(24, -12, -44); far.add(obj);
  const clouds = [[-24, 8, -30, 4, 2], [34, 13, -32, 4, 3], [70, 9, -31, 5, 5]].map(([x, y, z, s, sd]) => { const c = toObject(cloud(sd, s, '#3d4690'), { jitter: 0.04 }); c.position.set(x, y, z); noShadowCast(c); c.traverse(m => { if (m.isMesh) m.receiveShadow = false; }); scene.add(c); return { c, x }; });
  const starMat = new THREE.MeshBasicMaterial({ color: '#dfe6ff' }); const NS = 20;
  const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), starMat, NS); stars.frustumCulled = false; scene.add(stars);
  const starPos = Array.from({ length: NS }, (_, i) => [hash3(i, 1, 1) * 100 - 50, 2 + hash3(i, 2, 1) * 20, -50]);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.15));
  const sun = new THREE.DirectionalLight('#fff0d0', 3.0); sun.position.set(-34, 70, 56); sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 200 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#a99bff', 0.65); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffd9a0', 0.8); rim.position.set(20, 30, -60); scene.add(rim);   // warm back light: candle-ish edge glow on the quill
  const half = 21, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const target = new THREE.Vector3(2.5, 14.2, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0.17, 0.45, 1).normalize(), 300); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.65; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const lastT = sealT.length ? sealT[sealT.length - 1] : TL.c1;
  function update(t) {
    const sc = scroll(t), sp = speedN(t), up = uPen(t);
    desk.position.x = -md(sc); parchG.position.x = U0 - sc;
    far.position.x = -sc * 0.14;
    for (const { c, x } of clouds) c.position.x = ((x - sc * 0.3 + 45) % 110 + 110) % 110 - 45;
    starPos.forEach(([x, y, z], i) => { dummy.position.set(((x - sc * 0.08 + 50) % 100 + 100) % 100 - 50, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }); stars.instanceMatrix.needsUpdate = true;
    rollG.rotation.z = -sc / RR;
    rollG.scale.setScalar(1 - 0.12 * prog(t));                         // the roll gets visibly thinner as it unrolls
    rollG.position.y = 0.5 + RR * (1 - 0.12 * prog(t));

    // ink reveal
    dashes.forEach(([a, b, z], i) => { const vis = Math.max(0, Math.min(b, up) - a);
      dummy.position.set(a + vis / 2, 0.62, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(vis > 0.02 ? vis : 0, 0.28, 0.85); dummy.updateMatrix(); ink.setMatrixAt(i, dummy.matrix); });
    ink.instanceMatrix.needsUpdate = true;

    // quill: scribbles (z sweep + little lifts) while writing, lifts off with a damped settle when the count stops
    const phase = 2 * Math.PI * (4.2 * t + 5.5 * prog(t));
    const writing = t < TL.c1 ? 0.3 + 0.7 * Math.min(1, sp * 2.5) : 0;
    const ts = t - TL.c1; const lift = ts > 0 ? 2.6 * easeOutBack(clamp01(ts / 0.35)) : 0; const wob = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 16) : 0;
    const tipZ = 1.8 + 2.3 * Math.sin(phase) * writing;
    quillG.position.set(PX + 0.25 * Math.sin(phase * 2) * writing, 0.66 + 0.32 * Math.abs(Math.sin(phase * 1.5)) * writing + lift, tipZ);
    const swing = ts > 0 ? easeOutBack(clamp01(ts / 0.42)) : 0;
    quillG.rotation.set(-0.42 + 0.06 * Math.cos(phase) * writing + 0.2 * swing, 0.18, 0.52 + 0.1 * sp + 0.07 * Math.sin(phase) * writing - 0.62 * swing + 0.1 * wob);

    // seals: drop in from above, squash on impact (volume-preserving), damped wobble; the last one is bigger and thunks harder
    seals.forEach((o, k) => { const a = t - sealT[k] + 0.11; const last = k === seals.length - 1;
      if (a < 0) { o.visible = false; return; } o.visible = true;
      const tf = 0.11; let y = 0.45, sq = 1;
      if (a < tf) { const k2 = a / tf; y = 0.45 + (last ? 7 : 4.5) * (1 - k2 * k2); sq = 1.15; }
      else { const b = a - tf; sq = 1 - (last ? 0.42 : 0.32) * Math.exp(-9 * b) * Math.cos(b * 30); }
      const w = 1 / Math.sqrt(sq); o.scale.set(w, sq, w); o.position.y = y; });

    // particles
    np = 0;
    for (const f of flecks) { const a = t - f.s0; if (a < 0) continue; const u0 = uPen(f.s0) + 0.3, y0 = 1.2;
      const tau = (f.vy + Math.sqrt(f.vy * f.vy + 2 * G * (y0 - 0.55))) / G;
      if (a < tau) putP(u0 + f.vx * a + (sc - scroll(f.s0)), y0 + f.vy * a - 0.5 * G * a * a, f.z0 + f.vz * a, f.sz, f.sz, f.sz, colInk);
      else { const ul = u0 + f.vx * tau; const zl = f.z0 + f.vz * tau; if (zl > -6 && zl < 6) putP(ul, 0.55, zl, f.sz * 1.5, 0.12, f.sz * 1.3, colInk); } }
    seals.forEach((o, k) => { const b = t - sealT[k]; const last = k === seals.length - 1; const life = last ? 0.75 : 0.42; if (b < 0 || b > life) return;
      const r = rng(100 + k); const n = last ? 34 : 9; const u = sealU[k];
      for (let j = 0; j < n; j++) { const th = r() * Math.PI * 2, spd = (last ? 7 : 4.5) * (0.6 + r() * 0.6), vy = (last ? 11 : 6) * (0.5 + r());
        const y = 0.8 + vy * b - 0.5 * G * 0.6 * b * b; if (y < 0.4) continue; const s = (last ? 0.55 : 0.4) * (1 - b / life) + 0.08;
        putP(u + Math.cos(th) * spd * b, y, -3.4 + Math.sin(th) * spd * b * 0.8, s, s, s, j % 3 === 0 ? colWhite : (j % 5 === 1 ? colWax : colGold)); }
      if (last) for (let j = 0; j < 22; j++) { const th = j / 22 * Math.PI * 2, rr = 1.8 + b * 9; putP(u + Math.cos(th) * rr, 0.6, -3.4 + Math.sin(th) * rr * 0.75, 0.55 * (1 - b / life), 0.2, 0.55 * (1 - b / life), colGold); } });
    for (let i = np; i < MAXP; i++) { dummy.scale.setScalar(0); dummy.position.set(0, -99, 0); dummy.updateMatrix(); parts.setMatrixAt(i, dummy.matrix); }
    parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;

    const count = t >= TL.c1 ? to : Math.min(to, from + Math.floor(span * prog(t) + 1e-6));
    const tl = t - (lastT + 0.0);
    return { count, settle: tl > 0 ? Math.exp(-6 * tl) * Math.sin(tl * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); renderer.dispose(); composer.dispose?.(); } };
}
export const createScene = createAmendmentsScene;
