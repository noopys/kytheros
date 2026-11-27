// Nov 22 Q3 (Jeanne Calment, oldest verified person) answer animation.
// Night on a Van Gogh café terrace in Arles: Jeanne (white curls, big dark glasses, navy coat, lace collar) sits on Van Gogh's
// yellow chair beside a towering three-tier birthday cake. Candles light in a wave, left to right and tier by tier, while the
// count climbs in YEARS from 0; the warm glow grows on her face. On the guess the last candle catches, a gold burst pops and
// she raises her little glass of port. Count runs UP from 0 and stops on the player's guess (never the answer).
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, hash3 } from './voxel.js';
import { calmentHead, calmentBody, vanGoghChair, cafeTable, cake, candleSlots, candle, cafeTerrace, arena, sunflowers, cobbles } from './models-n22q3.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
// timeline (seconds): 3.6 s including fade in/out; count 0.12 -> 2.75 s, then the toast beat + hold
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'YEARS';
const CAP = 40;                                                     // candle slots on the cake (more years -> each candle is a few years)

export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const PC = to <= 12 ? 1.35 : to <= 40 ? 1.8 : 2.4;               // softer ease for small guesses so each year ticks visibly
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };

  // ---------- layout (world units = voxels) ----------
  const FLOOR = -15, TABLE = -6, CX = -7, CZ = 0;                  // floor top, table top, cake centre
  add(toObject(cobbles(-64, 64, -26, 14), { jitter: 0.05 }), 0, FLOOR, 0);
  add(toObject(cafeTable(14, 9), { jitter: 0.03 }), CX, TABLE, CZ);
  const ck = cake(); add(toObject(ck.vox, { jitter: 0.03 }), CX, TABLE, CZ);
  // background: Café Terrace facade (left), the Arles arena + tower (right, far), Van Gogh stars
  add(toObject(cafeTerrace(36), { jitter: 0.04 }), -46, FLOOR, -28);
  add(toObject(arena(70), { jitter: 0.03, castShadow: false }), -8, FLOOR, -62);
  // front-left: a vase of sunflowers on a little stool
  const sf = add(toObject(sunflowers(), { jitter: 0.04 }), -25, FLOOR, 8); sf.rotation.y = 0.25;

  // ---------- Jeanne on Van Gogh's chair ----------
  const jG = add(new THREE.Group(), 14.5, FLOOR, 1); jG.rotation.y = -0.62;   // turned toward the cake and the camera
  jG.add(toObject(vanGoghChair(), { jitter: 0.03 }));
  const JB = calmentBody();
  const torsoG = new THREE.Group(); torsoG.position.set(0, 10, -1); jG.add(torsoG);   // leans from the hips
  const bodyO = toObject(JB.body, { jitter: 0.035 }); bodyO.position.set(0, -10, 1); torsoG.add(bodyO);
  const armG = new THREE.Group(); armG.position.set(JB.armPivot[0], JB.armPivot[1] - 10, JB.armPivot[2] + 1); torsoG.add(armG);
  armG.add(toObject(JB.arm, { jitter: 0.03 }));
  const JH = calmentHead();
  const headG = new THREE.Group(); headG.position.set(JB.neckTop[0], JB.neckTop[1] - 10 - 0.5, JB.neckTop[2] + 1); torsoG.add(headG);
  const headInner = new THREE.Group(); headInner.scale.setScalar(1.12); headG.add(headInner);   // caricature: big head on a tiny frame
  headInner.add(toObject(JH.head, { jitter: 0.03 }));
  const mSmile = toObject(JH.mouth.smile, { jitter: 0 }), mGrin = toObject(JH.mouth.grin, { jitter: 0 }); headInner.add(mSmile, mGrin); mGrin.visible = false;

  // ---------- candles ----------
  const slots = candleSlots(ck.tiers);
  const NV = Math.min(to, CAP);
  // choose NV slots spread evenly over the rings (top ring first for tiny guesses), then light them in a left->right wave, tier by tier
  let chosen;
  if (NV <= 7) { const top = slots.filter((s) => s.tier === 2); const ring = top.slice(0, 6), mid = top[6];
    chosen = NV === 1 ? [mid] : NV === 7 ? top.slice() : Array.from({ length: NV }, (_, i) => ring[Math.floor(i * 6 / NV)]); }
  else { const byT = [0, 1, 2].map((t) => slots.filter((s) => s.tier === t)); const tot = slots.length; let left = NV; chosen = [];
    byT.forEach((ring, ti) => { const n = ti === 2 ? left : Math.min(ring.length, Math.round(NV * ring.length / tot)); left -= n;
      for (let i = 0; i < n; i++) chosen.push(ring[Math.floor((i + 0.5) * ring.length / n)]); }); }
  chosen.sort((a, b) => a.tier - b.tier || a.x - b.x || b.z - a.z);
  const cols = ['#ff8fb1', '#7ec8ff', '#8fe3b0', '#ffe066', '#c3a3ff', '#ffffff'].map((c) => new THREE.Color(c));
  const cGeo = mesh(candle(), { center: [0, -0.5, 0], jitter: 0 }).solid; disposables.push(cGeo);
  const cMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }); disposables.push(cMat);
  const nC = Math.max(1, chosen.length);
  const candles = new THREE.InstancedMesh(cGeo, cMat, nC); candles.castShadow = true; candles.receiveShadow = true; scene.add(candles);
  const wickGeo = new THREE.BoxGeometry(0.28, 0.7, 0.28), wickMat = new THREE.MeshStandardMaterial({ color: '#2a2030' }); disposables.push(wickGeo, wickMat);
  const wicks = new THREE.InstancedMesh(wickGeo, wickMat, nC); scene.add(wicks);
  const fGeoO = new THREE.BoxGeometry(1.0, 1.9, 1.0), fGeoI = new THREE.BoxGeometry(0.55, 1.0, 0.55); disposables.push(fGeoO, fGeoI);
  const fMatO = new THREE.MeshBasicMaterial({ color: '#ff7a10', toneMapped: false }), fMatI = new THREE.MeshBasicMaterial({ color: '#fff6c8', toneMapped: false }); disposables.push(fMatO, fMatI);
  const flO = new THREE.InstancedMesh(fGeoO, fMatO, nC), flI = new THREE.InstancedMesh(fGeoI, fMatI, nC); flO.frustumCulled = flI.frustumCulled = false; scene.add(flO, flI);
  const dummy = new THREE.Object3D();
  const cPos = chosen.map((s) => new THREE.Vector3(CX + s.x, TABLE + s.y, CZ + s.z));
  cPos.forEach((p, i) => { dummy.position.set(p.x, p.y + 1, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); candles.setMatrixAt(i, dummy.matrix);
    candles.setColorAt(i, cols[Math.floor(hash3(i, 7, 3) * cols.length)]);
    dummy.position.set(p.x, p.y + 3.35, p.z); dummy.updateMatrix(); wicks.setMatrixAt(i, dummy.matrix); });
  if (!chosen.length) { candles.visible = wicks.visible = flO.visible = flI.visible = false; }
  // when candle i catches: the moment the eased progress passes (i+1)/NV (so the last one lands exactly with the count)
  const ignite = chosen.map((_, i) => TL.c0 + easeInv((i + 1) / NV) * (TL.c1 - TL.c0));

  // soft additive glow dots (THREE.Points are skipped by GTAO's normal pass, so they never cast AO)
  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const pxPerUnit = H / 62;
  const glowPts = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; disposables.push(g, m); return p; };
  const fGlow = glowPts(nC, 4.2); scene.add(fGlow);
  const fgP = fGlow.geometry.attributes.position, fgC = fGlow.geometry.attributes.color;
  // Van Gogh starry-night halos + café lamp glow (static)
  const halos = [[-24, 24, -70, 7, '#ffe27a'], [22, 23, -70, 6, '#fff0b0'], [27, 15, -70, 4, '#ffe27a'], [-12, 19, -70, 3.5, '#fff0b0']];
  const hG = glowPts(halos.length, 1); hG.material.size = 9 * pxPerUnit; scene.add(hG);
  halos.forEach(([x, y, z, , c], i) => { hG.geometry.attributes.position.setXYZ(i, x, y, z); const k = new THREE.Color(c).multiplyScalar(0.55); hG.geometry.attributes.color.setXYZ(i, k.r, k.g, k.b); });
  const starCore = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff4c0', toneMapped: false }), halos.length + 16); starCore.frustumCulled = false; scene.add(starCore); disposables.push(starCore.geometry, starCore.material);
  halos.forEach(([x, y, z, s], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(s * 0.28); dummy.updateMatrix(); starCore.setMatrixAt(i, dummy.matrix); });
  for (let i = 0; i < 16; i++) { dummy.position.set(hash3(i, 1, 4) * 100 - 50, 12 + hash3(i, 2, 4) * 22, -72); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.45); dummy.updateMatrix(); starCore.setMatrixAt(halos.length + i, dummy.matrix); }
  const lampG = glowPts(3, 7); scene.add(lampG);
  [[-15, -3, -23], [-33, -4, -26], [-25, -4, -26]].forEach(([x, y, z], i) => { lampG.geometry.attributes.position.setXYZ(i, x, y, z); lampG.geometry.attributes.color.setXYZ(i, 0.55, 0.42, 0.16); });

  // gold sparkle burst on the stop (instanced diamonds around the cake top) + a clink sparkle at the glass
  const NSP = 14; const spk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP + 6); spk.frustumCulled = false; scene.add(spk); disposables.push(spk.geometry, spk.material);
  const spkDir = Array.from({ length: NSP + 6 }, (_, i) => { const a = i < NSP ? i / NSP * Math.PI * 2 + 0.4 : -0.5 + (i - NSP) / 5 * 2.0; return [Math.cos(a), Math.sin(a) * 0.8 + 0.25, hash3(i, 3, 3)]; });   // clink sparks fan up + right, away from her face

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#b9c0ff', '#2a2050', 1.0));
  const moon = new THREE.DirectionalLight('#dfe4ff', 2.0); moon.position.set(-40, 70, 55); moon.castShadow = true; moon.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); moon.shadow.bias = -0.0003; moon.shadow.normalBias = 0.05; moon.shadow.radius = 3; scene.add(moon);
  const fill = new THREE.DirectionalLight('#a99bff', 0.5); fill.position.set(60, 20, 40); scene.add(fill);
  const cafeL = new THREE.PointLight('#ffb84a', 110, 50, 1.4); cafeL.position.set(-18, -2, -16); scene.add(cafeL);
  const candleL = new THREE.PointLight('#ffa040', 0, 70, 1.3); candleL.position.set(CX + 2, TABLE + 24, 16); scene.add(candleL);
  const faceL = new THREE.PointLight('#ffb060', 0, 26, 1.5); faceL.position.set(6, 6, 10); scene.add(faceL);
  const half = 31, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const dir = new THREE.Vector3(0, 0.4, 1).normalize(); const target = new THREE.Vector3(0, 7, 0);
  const place = (t) => { target.set(-1.5 + 2.5 * smooth(seg(t, 0, TL.D)), 7, 0); cam.position.copy(target).addScaledVector(dir, 300); cam.lookAt(target); };
  place(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tmpV = new THREE.Vector3();
  function update(t) {
    place(t);
    const p = prog(t); const ts = t - TL.c1;
    const lit = NV ? clamp01(p) : 0;                                   // fraction of candles lit (continuous)
    // candles + flames
    let litN = 0;
    for (let i = 0; i < chosen.length; i++) {
      const b = t - ignite[i]; const c = cPos[i];
      let s = 0; if (b >= 0) { litN++; s = b < 0.07 ? b / 0.07 * 1.5 : 1 + 0.5 * Math.exp(-11 * (b - 0.07)) * Math.cos((b - 0.07) * 24); }
      const fl = 1 + 0.13 * Math.sin(t * 23 + i * 1.7) + 0.07 * Math.sin(t * 41 + i * 3.1), sway = 0.12 * Math.sin(t * 17 + i * 2.3);
      dummy.rotation.set(0, 0, sway * 0.6);
      dummy.position.set(c.x + sway, c.y + 4.55 + 0.45 * (fl - 1), c.z); dummy.scale.set(s, s * fl, s); dummy.updateMatrix(); flO.setMatrixAt(i, dummy.matrix);
      dummy.position.set(c.x + sway * 0.6, c.y + 4.2, c.z + 0.35); dummy.scale.set(s, s * (0.9 + 0.4 * (fl - 1)), s); dummy.updateMatrix(); flI.setMatrixAt(i, dummy.matrix);
      fgP.setXYZ(i, c.x, c.y + 4.4, c.z + 0.5); const gk = Math.min(1.4, s) * 0.26 * (0.85 + 0.25 * (fl - 1) / 0.2); fgC.setXYZ(i, gk, gk * 0.62, gk * 0.25);
    }
    flO.instanceMatrix.needsUpdate = flI.instanceMatrix.needsUpdate = true; fgP.needsUpdate = fgC.needsUpdate = true;
    // warm light grows with the lit candles and flickers
    const fk = 1 + 0.08 * Math.sin(t * 19) + 0.05 * Math.sin(t * 31 + 1);
    const glow = NV ? litN / NV : 0;
    candleL.intensity = (20 + 150 * Math.sqrt(glow)) * fk * (NV ? 1 : 0);
    faceL.intensity = 55 * Math.sqrt(glow) * fk;
    // Jeanne: head follows the lighting wave, leans back a touch from the blaze, gentle tremble; grin + toast on the stop
    const wx = NV && litN > 0 ? cPos[Math.min(litN, NV) - 1].x : CX - 10;
    headG.rotation.y = -0.32 + 0.14 * clamp01((wx - CX + 10) / 20) + (ts > 0 ? 0.6 * smooth(clamp01(ts / 0.3)) : 0);
    headG.rotation.x = -0.05 + 0.025 * Math.sin(t * 5.5) - 0.08 * lit;
    torsoG.rotation.x = -0.06 * lit + (ts > 0 ? 0.05 * Math.exp(-5 * ts) * Math.sin(ts * 12) : 0);
    // toast: a small dip, then the glass goes up with an overshoot
    const up = ts > 0 ? smooth(clamp01(ts / 0.28)) + 0.18 * Math.exp(-7 * ts) * Math.sin(ts * 16) : -0.06 * smooth(seg(t, TL.c1 - 0.25, TL.c1));
    armG.rotation.x = -1.7 * up; armG.rotation.z = 1.0 * up;
    mGrin.visible = ts > 0; mSmile.visible = !(ts > 0);
    if (ts > 0) { const pop = Math.exp(-7 * ts) * Math.sin(ts * 20); headInner.scale.set(1.12 * (1 - 0.05 * pop), 1.12 * (1 + 0.07 * pop), 1.12 * (1 - 0.05 * pop)); } else headInner.scale.setScalar(1.12);
    // sparkle burst at the cake top + a little clink at the raised glass
    jG.updateMatrixWorld(true); const gp = armG.localToWorld(tmpV.set(-1, 0, 7));
    for (let i = 0; i < NSP + 6; i++) { const [dx, dy, dz] = spkDir[i]; const glass = i >= NSP; const b = glass ? ts - 0.22 : ts; const on = b > 0 && b < 0.55;
      const r = (glass ? 2 : 8) + (glass ? 5 : 14) * (1 - Math.exp(-6 * Math.max(0, b))) * (0.8 + 0.4 * hash3(i, 1, 2)); const sz = on ? (glass ? 1.0 : 1.5) * (1 - b / 0.55) * (i % 2 ? 1 : 0.7) : 0;
      const ox = glass ? gp.x + 1.5 : CX, oy = glass ? gp.y + 1.5 : TABLE + 15;
      dummy.position.set(ox + dx * r, oy + dy * r, (glass ? gp.z : CZ) + 6 + dz * 3); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(sz); dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    const count = Math.min(to, Math.floor(from + (to - from) * p + 1e-6));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
