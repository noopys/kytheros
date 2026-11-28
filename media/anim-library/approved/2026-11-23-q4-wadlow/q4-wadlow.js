// Nov 23 Q4 (Robert Wadlow, the tallest person ever recorded) answer animation: "The Gentle Giant of Alton".
// A night street in 1930s Alton, Illinois. An ordinary dad in a camel overcoat and fedora stands by the Shoes shop window next to a
// gold height gauge; Robert Wadlow (round glasses, slicked hair, pin-striped suit, huge shoes) grows up beside him, inch by inch,
// and the gauge arm rides on top of his head while the count climbs in IN. The dad's head tips back, his hat pops off as Wadlow
// passes him, and the camera pulls back. On the guess the arm locks, gold sparks pop and Robert gives a shy wave.
// The figure is built so his head always sits exactly at the player's number (never the answer). Count runs UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, hash3 } from './voxel.js';
import { wadlowHead, wadlowBody, dadHead, dadHat, dadBody, storefront, streetSlab, skyline, crescent } from './models-n23q4.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
// timeline (seconds): 3.6 s including fade in/out; count 0.12 -> 2.75 s, then the wave beat + hold
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'IN';

const VOX_H = 73;            // Wadlow template height in voxels (feet bottom -0.5 .. hair top 72.5)
const DAD_S = 1.5;           // inches per voxel for the dad (his hat top is ~72 in, a regular man)
const DAD_X = -19, DAD_Z = 3;
const HEAD_DAD = 66;         // inches: Wadlow's head passes dad's head, his hat pops

export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const PC = to <= 12 ? 1.5 : to <= 40 ? 1.9 : 2.3;                 // softer ease for small guesses so each inch ticks visibly
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };

  // ---------- the street (1 voxel = 2 inches) ----------
  const bg = (vox, x, y, z, opts = {}) => { const o = toObject(vox, { jitter: 0.04, ...opts }); o.scale.setScalar(2); return add(o, x, y, z); };
  bg(streetSlab(), 0, -1, 0, { jitter: 0.03 });
  bg(storefront(), 0, 1, -24, { jitter: 0.045 });
  const sky = bg(skyline(), 0, 0, -90, { jitter: 0.03, castShadow: false, receiveShadow: false });
  const moon = bg(crescent(3), 26, 64, -96, { jitter: 0, castShadow: false, receiveShadow: false });

  // ---------- Dad (the regular man) ----------
  const dG = add(new THREE.Group(), DAD_X, 0.5 * DAD_S, DAD_Z); dG.scale.setScalar(DAD_S); dG.rotation.y = 0.5;
  const DB = dadBody(); dG.add(toObject(DB.body, { jitter: 0.035 }));
  const dArmL = new THREE.Group(), dArmR = new THREE.Group(); dArmL.position.set(...DB.pivotL); dArmR.position.set(...DB.pivotR); dG.add(dArmL, dArmR);
  dArmL.add(toObject(DB.armL, { jitter: 0.03 })); dArmR.add(toObject(DB.armR, { jitter: 0.03 }));
  const DH = dadHead(); const dHeadG = new THREE.Group(); dHeadG.position.set(0, 35, 0); dG.add(dHeadG);
  dHeadG.add(toObject(DH.head, { jitter: 0.03 }));
  const dSmile = toObject(DH.mouth.smile, { jitter: 0 }), dOh = toObject(DH.mouth.oh, { jitter: 0 }); dHeadG.add(dSmile, dOh); dOh.visible = false;
  const hatG = new THREE.Group(); hatG.position.set(0, 5, 0); dHeadG.add(hatG); hatG.add(toObject(dadHat(), { jitter: 0.03 }));

  // ---------- Robert Wadlow ----------
  const wG = add(new THREE.Group(), 0, 0, 0); wG.rotation.y = -0.2;
  const WB = wadlowBody(); wG.add(toObject(WB.body, { jitter: 0.035 }));
  const wArmL = new THREE.Group(), wArmR = new THREE.Group(); wArmL.position.set(...WB.pivotL); wArmR.position.set(...WB.pivotR); wG.add(wArmL, wArmR);
  const wForeL = new THREE.Group(), wForeR = new THREE.Group(); wForeL.position.y = wForeR.position.y = WB.elbow; wArmL.add(toObject(WB.armL.up, { jitter: 0.03 }), wForeL); wArmR.add(toObject(WB.armR.up, { jitter: 0.03 }), wForeR);
  wForeL.add(toObject(WB.armL.fore, { jitter: 0.03 })); wForeR.add(toObject(WB.armR.fore, { jitter: 0.03 }));
  const WH = wadlowHead(); const wHeadG = new THREE.Group(); wHeadG.position.set(0, 59, 0); wG.add(wHeadG);
  const wHeadIn = new THREE.Group(); wHeadG.add(wHeadIn); wHeadIn.add(toObject(WH.head, { jitter: 0.03 }));
  const wSmile = toObject(WH.mouth.smile, { jitter: 0 }), wGrin = toObject(WH.mouth.grin, { jitter: 0 }); wHeadIn.add(wSmile, wGrin); wGrin.visible = false;

  // ---------- the gold height gauge ----------
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffc21a', roughness: 0.38, metalness: 0.25, emissive: '#6a4300', emissiveIntensity: 0.55 });
  const goldDMat = new THREE.MeshStandardMaterial({ color: '#c98a0e', roughness: 0.5, emissive: '#3a2200', emissiveIntensity: 0.5 });
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(goldMat, goldDMat, box);
  const mk = (mat, shadow = true) => { const m = new THREE.Mesh(box, mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
  const post = mk(goldMat), base = mk(goldDMat), armBar = mk(goldMat), collar = mk(goldDMat), tipDiamond = mk(goldMat, false);
  const NT = Math.ceil(to / 6) + 4; const ticks = new THREE.InstancedMesh(box, goldMat, NT); ticks.frustumCulled = false; ticks.castShadow = false; scene.add(ticks);
  const dummy = new THREE.Object3D();

  // ---------- sparkles + glow dots ----------
  const NSP = 16; const spk = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; scene.add(spk); disposables.push(spk.material);
  const spkDir = Array.from({ length: NSP }, (_, i) => { const a = i / NSP * Math.PI * 2 + 0.3; return [Math.cos(a), Math.sin(a) * 0.8 + 0.2, hash3(i, 3, 3)]; });
  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const pxPerUnit = H / 120;
  const glowPts = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; disposables.push(g, m); scene.add(p); return p; };
  const halo = glowPts(3, 20);
  [[22, 57, -14, 0.6, 0.48, 0.22], [-24, 30, -22, 0.5, 0.34, 0.1], [52, 24, -22, 0.3, 0.22, 0.08]].forEach(([x, y, z, r, g, b], i) => { halo.geometry.attributes.position.setXYZ(i, x, y, z); halo.geometry.attributes.color.setXYZ(i, r, g, b); });
  // a few stars over the roofline
  const NST = 22; const stars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#fff4c0', toneMapped: false }), NST); stars.frustumCulled = false; scene.add(stars); disposables.push(stars.material);
  for (let i = 0; i < NST; i++) { dummy.position.set(-120 + hash3(i, 1, 4) * 260, 66 + hash3(i, 2, 4) * 60, -98); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(0.7 + hash3(i, 5, 5) * 0.8); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }

  // light snow drifting through the lamplight (cheap instanced flakes)
  const NSN = lite ? 26 : 48; const snow = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#f4f8ff', toneMapped: false, transparent: true, opacity: 0.85 }), NSN); snow.frustumCulled = false; scene.add(snow); disposables.push(snow.material);
  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#b9c0ff', '#2a2050', 1.05));
  const moonL = new THREE.DirectionalLight('#dfe4ff', 2.0); moonL.position.set(-70, 130, 110); moonL.castShadow = true; moonL.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(moonL.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 520 }); moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.08; moonL.shadow.radius = 3; scene.add(moonL);
  moonL.target.position.set(0, 20, 0); scene.add(moonL.target);
  const fill = new THREE.DirectionalLight('#a99bff', 0.55); fill.position.set(120, 40, 80); scene.add(fill);
  const lampL = new THREE.PointLight('#ffc060', 260, 90, 1.3); lampL.position.set(22, 56, 0); scene.add(lampL);
  const shopL = new THREE.PointLight('#ffb040', 300, 110, 1.3); shopL.position.set(-22, 18, -4); scene.add(shopL);

  // ---------- camera: pulls back as Robert grows ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
  const dir = new THREE.Vector3(0, 0.4, 1).normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  const target = new THREE.Vector3(); let frame = 120;
  const smax = (a, b, k = 120) => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k));
  const place = (h, t) => {
    frame = smax(104, 1.15 * h + 10);
    const XG = 33 + Math.max(0, h - 95) * 0.45;
    const cosT = up.y, m = 7;
    const cx = 4 + (XG - 33) * 0.5 + 1.5 * smooth(seg(t, 0, TL.D));
    target.set(cx, (frame / 2 - m) / cosT, 0);
    const hh = frame / 2; cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.copy(target).addScaledVector(dir, 600); cam.lookAt(target);
    return { XG, hh };
  };
  place(0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.6, distanceExponent: 1.5, thickness: 3, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.65; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tCross = to > HEAD_DAD ? TL.c0 + easeInv(HEAD_DAD / to) * (TL.c1 - TL.c0) : 1e9;
  function update(t) {
    const p = prog(t); const h = to * p; const ts = t - TL.c1;
    const { XG, hh } = place(h, t);
    const gs = Math.max(1, frame / 123);                                    // gauge thickness grows with the camera pull-back
    const s = Math.max(h, 0.02) / VOX_H;
    // Robert grows: feet fixed on the sidewalk, head at h inches
    wG.scale.setScalar(s); wG.position.set(0, 0.5 * s, 0); wG.visible = h > 0.05;
    const wave = ts > 0 ? smooth(clamp01(ts / 0.28)) + 0.14 * Math.exp(-7 * ts) * Math.sin(ts * 16) : 0;
    const osc = ts > 0 ? Math.sin(ts * 17) * 0.22 * smooth(clamp01(ts / 0.4)) : 0;
    wArmL.rotation.z = -1.35 * wave; wForeL.rotation.z = -1.5 * wave + osc * wave * 1.6; wForeR.rotation.z = 0.08;
    const breathe = Math.sin(t * 6) * 0.01;
    wHeadG.rotation.z = 0.04 * Math.sin(t * 4) * (1 - wave) + -0.06 * wave; wHeadG.rotation.x = breathe;
    const pop = ts > 0 ? Math.exp(-7 * ts) * Math.sin(ts * 20) : 0;
    wHeadIn.scale.set(1 + 0.05 * pop, 1 - 0.07 * pop, 1 + 0.05 * pop); wSmile.visible = !(ts > 0); wGrin.visible = ts > 0;
    // dad: looks down at a toddler-sized Robert, then tips his head all the way back; hat pops when Robert passes his head
    const look = 0.12 - 0.62 * smooth(clamp01(h / 95));
    dHeadG.rotation.x = look; dHeadG.rotation.y = -0.18 * smooth(clamp01(h / 40));
    const dt = t - tCross; const hop = dt > 0 && dt < 0.5 ? Math.sin(dt / 0.5 * Math.PI) : 0;
    hatG.position.set(0, 5 + 17 * hop + (dt >= 0.5 ? 0 : 0), 0); hatG.rotation.z = dt > 0 && dt < 0.5 ? 0.9 * Math.sin(dt / 0.5 * Math.PI * 2) : 0;
    const awe = smooth(seg(h, 55, 80)); dOh.visible = h > 45; dSmile.visible = !(h > 45);
    dArmL.rotation.z = -0.3 * awe - 0.05 * Math.sin(t * 7) * awe; dArmR.rotation.z = 0.3 * awe + 0.05 * Math.sin(t * 7 + 1) * awe;
    // gauge (world inches)
    const gx = XG, topY = h + 0.6 * gs;
    post.position.set(gx, (h + 14 * gs) / 2, -1); post.scale.set(2.4 * gs, h + 14 * gs, 2.2 * gs);
    base.position.set(gx, 1.2 * gs, -1); base.scale.set(9 * gs, 2.4 * gs, 7 * gs);
    const tipX = -2 * s; const barL = gx - tipX;
    armBar.position.set((gx + tipX) / 2, topY + 0.6 * gs, -0.5); armBar.scale.set(barL, 1.3 * gs, 2.2 * gs);
    collar.position.set(gx, topY + 0.5 * gs, -1); collar.scale.set(4.4 * gs, 4.6 * gs, 3.6 * gs);
    tipDiamond.position.set(gx, topY + 5.2 * gs, -1); tipDiamond.rotation.set(0, 0, Math.PI / 4); tipDiamond.scale.set(2.8 * gs, 2.8 * gs, 2.2 * gs);
    for (let i = 0; i < NT; i++) { const y = (i + 1) * 6; const foot = (i + 1) % 2 === 0; const vis = y <= h + 1; const len = (foot ? 7 : 3.8) * gs;
      dummy.position.set(gx - 1.2 * gs - len / 2, y, -0.2); dummy.rotation.set(0, 0, 0); dummy.scale.set(vis ? len : 0.0001, (foot ? 1.0 : 0.7) * gs, 1.6 * gs); dummy.updateMatrix(); ticks.setMatrixAt(i, dummy.matrix); }
    ticks.instanceMatrix.needsUpdate = true;
    // sparkles on the lock
    for (let i = 0; i < NSP; i++) { const [dx, dy, dz] = spkDir[i]; const b = ts; const on = b > 0 && b < 0.6;
      const r = (4 + 11 * (1 - Math.exp(-6 * Math.max(0, b))) * (0.8 + 0.4 * hash3(i, 1, 2))) * gs; const sz = on ? 1.7 * gs * (1 - b / 0.6) * (i % 2 ? 1 : 0.7) : 0;
      dummy.position.set(gx + dx * r, topY + 5 * gs + dy * r, dz * 3 + 2); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(sz); dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NSN; i++) { const sp = 9 + hash3(i, 4, 1) * 9, wd = 130 * (1 + 0.2 * smooth(clamp01(frame / 200))); const k = 0.5 * wd + (frame - 100) * 0.4;
      const x = target.x - wd / 2 + ((hash3(i, 1, 7) * wd + 6 * Math.sin(t * 1.5 + i)) % wd + wd) % wd; const y = (((hash3(i, 2, 7) * 150 - t * sp) % 150) + 150) % 150 * (frame / 104) ;
      dummy.position.set(x, y, 8 + hash3(i, 3, 7) * 30); dummy.rotation.set(0, 0, 0.6 + t); dummy.scale.setScalar(0.5 + hash3(i, 6, 7) * 0.5 * Math.max(1, frame / 104)); dummy.updateMatrix(); snow.setMatrixAt(i, dummy.matrix); }
    snow.instanceMatrix.needsUpdate = true;
    // shadow frustum follows the pull-back
    const R = Math.max(80, frame * 0.7); const sc = moonL.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix();
    moonL.target.position.set(target.x, 20, 0); moonL.position.set(target.x - 70 * R / 80, 130 * R / 80, 110 * R / 80);
    const count = Math.min(to, Math.max(from, Math.floor(h + 1e-6)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); ticks.dispose(); spk.dispose(); stars.dispose(); snow.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
