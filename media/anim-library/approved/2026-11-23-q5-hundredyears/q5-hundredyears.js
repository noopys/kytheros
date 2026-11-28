// Nov 23 Q5 (How many years did the Hundred Years' War actually last?) answer animation: "The Duel That Wouldn't End".
// A moonlit battlefield before a night-blue castle. An English knight (red surcoat, gold lions, red plume) and a French knight (blue
// surcoat, gold fleurs-de-lis, blue plume) trade sword blows under their two royal banners while the years tick by in YEARS: the oak
// behind them goes summer -> autumn -> snow -> blossom, leaves and snow drift past, and both knights' beards grow longer and whiter.
// On the guess the swords lock in one last gold-spark clash and everything holds (beards as long as the number says, never the answer).
// Count runs UP from 0. createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, hash3 } from './voxel.js';
import { knightBody, knightHead, swordArm, sword, shield, bannerSlices, pole, castle, oak, turf, crescent } from './models-n23q5.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
// timeline (seconds): 3.6 s including fade in/out; count 0.12 -> 2.75 s, then the final-clash hold
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'YEARS';

const SEASON = {   // cycle: summer -> autumn -> winter -> spring -> summer
  canopy: ['#3f9f45', '#e57a22', '#eef4ff', '#f4a9cc'], turf: ['#5db452', '#a77d3a', '#e8f0fb', '#7fcd62'], flake: ['#ffd34a', '#f08a2a', '#ffffff', '#ffc2dc'],
  scale: [1, 0.92, 0.5, 0.82], flakeN: [0.35, 1, 1, 0.8],
};
const sCol = (arr, ph, out) => { const n = arr.length, k = ((ph % 1) + 1) % 1 * n, i = Math.floor(k), f = smooth(k - i); return out.set(arr[i % n]).lerp(_c.set(arr[(i + 1) % n]), f); };
const sNum = (arr, ph) => { const n = arr.length, k = ((ph % 1) + 1) % 1 * n, i = Math.floor(k), f = smooth(k - i); return arr[i % n] + (arr[(i + 1) % n] - arr[i % n]) * f; };
const _c = new THREE.Color();

export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const PC = to <= 12 ? 1.5 : to <= 40 ? 1.8 : 2.1;                  // softer ease for small guesses so each year ticks visibly
  const ease = (k) => 1 - (1 - k) ** PC;
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));
  const CYC = Math.max(1, Math.min(4, to / 20));                      // seasons cycles over the run (1 year per season for tiny guesses)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const tintMat = (hex) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, color: hex }); disposables.push(m); return m; };
  const tinted = (vox, hex, opts = {}) => { const m = tintMat(hex); const g = toObject(vox, { jitter: 0.03, ...opts }, { solid: m }); return { g, m }; };

  // ---------- ground ----------
  const TF = turf();
  const turfO = tinted(TF.turf, SEASON.turf[0], { jitter: 0.02 }); add(turfO.g, 0, 0, 0);
  add(toObject(TF.dirt, { jitter: 0.03 }), 0, 0, 0);
  add(toObject(TF.stones, { jitter: 0.04 }), 0, 0, 0);
  const tuftO = tinted(TF.tufts, SEASON.turf[0], { jitter: 0.04, castShadow: false }); add(tuftO.g, 0, 0, 0);

  // ---------- castle (far, dimmed night blue) + moon ----------
  const cas = toObject(castle(), { jitter: 0.03, castShadow: false }); cas.scale.setScalar(1.5); add(cas, 0, 0, -34);
  cas.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material.color.set('#8d97c0'); } });

  // ---------- oaks (canopy tinted by the season) ----------
  const oaks = [];
  const mkOak = (x, z, sc, seed) => { const O = oak(seed, 1); const g = new THREE.Group(); add(g, x, 0.5, z); g.scale.setScalar(sc); g.add(toObject(O.trunk, { jitter: 0.03 }));
    const can = tinted(O.canopy, SEASON.canopy[0], { jitter: 0.07 }); const pv = new THREE.Group(); pv.position.y = 17; can.g.position.y = -17; pv.add(can.g); g.add(pv); oaks.push({ pv, m: can.m, sway: seed }); return g; };
  mkOak(-30, -9, 1.0, 1); mkOak(31, -11, 1.05, 2); mkOak(-50, -14, 1.1, 3); mkOak(50, -16, 1.0, 4);

  // ---------- banners ----------
  const banners = [];
  const mkBanner = (team, x) => {
    const P = add(toObject(pole(66, 14), { jitter: 0.03 }), x, 0.5, -3);
    const sl = bannerSlices(team, 6, 2, 26); let parent = new THREE.Group(); parent.position.set(-6, 65 - 26 + 1.4, 0.2); P.add(parent); const links = [];
    sl.forEach((vox, i) => { const g = new THREE.Group(); g.position.x = i === 0 ? 0 : 2; parent.add(g); g.add(toObject(vox, { jitter: 0.03, castShadow: true })); links.push(g); parent = g; });
    banners.push({ links, ph: team === 'england' ? 0 : 1.7 });
  };
  mkBanner('england', -22); mkBanner('france', 22);

  // ---------- knights ----------
  const knights = []; const KS = 1.3;
  const mkKnight = (team, x, side) => {   // side: +1 -> shield on local +x (right knight), -1 -> shield on local -x (left knight)
    const g = add(new THREE.Group(), x, 0.5, 0); g.rotation.y = -side * 0.3; g.scale.setScalar(KS); const bodyG = new THREE.Group(); g.add(bodyG);
    bodyG.add(toObject(knightBody(team), { jitter: 0.03 }));
    const sh = toObject(shield(team), { jitter: 0.03 }); sh.position.set(side * 6.2, 6.5, 3.4); sh.rotation.y = side * 0.12; bodyG.add(sh);
    const hd = new THREE.Group(); hd.position.set(0, 21.5, 0); bodyG.add(hd);
    const HD = knightHead(team, -side); hd.add(toObject(HD.head, { jitter: 0.03 }));
    const faceM = tintMat('#7a4a2a'), beardM = tintMat('#7a4a2a'); disposables.push(faceM, beardM);
    const face = toObject(HD.face, { jitter: 0.02, castShadow: false }, { solid: faceM }); hd.add(face);
    const bp = new THREE.Group(); bp.position.y = 0.5; hd.add(bp); const beard = toObject(HD.beard, { jitter: 0.05, castShadow: false }, { solid: beardM }); beard.position.y = -0.5; bp.add(beard);
    const arm = new THREE.Group(); arm.position.set(-side * 6, 18, 0); bodyG.add(arm); arm.add(toObject(swordArm(), { jitter: 0.03 }));
    const sw = add(toObject(sword(), { jitter: 0.02 }), 0, 0, 0); sw.children.forEach((c) => { c.position.x = 0.5; }); sw.scale.setScalar(KS);
    knights.push({ team, g, bodyG, hd, bp, arm, sw, side, x0: x, faceM, beardM });
  };
  mkKnight('england', -12, -1); mkKnight('france', 12, 1);

  // ---------- braziers (warm light + flicker) ----------
  const flames = [];
  const mkBrazier = (x) => { const v = new THREE.Group(); add(v, x, 0.5, 6);
    const iron = '#3a3f58'; const B = new THREE.BoxGeometry(1, 1, 1); disposables.push(B);
    const im = new THREE.MeshStandardMaterial({ color: iron, roughness: 0.6, metalness: 0.5 }); disposables.push(im);
    const part = (w, h, d, px, py, pz, mat) => { const m = new THREE.Mesh(B, mat); m.scale.set(w, h, d); m.position.set(px, py, pz); m.castShadow = true; m.receiveShadow = true; v.add(m); return m; };
    part(1, 5, 1, -2, 2.5, -2, im); part(1, 5, 1, 2, 2.5, -2, im); part(1, 5, 1, -2, 2.5, 2, im); part(1, 5, 1, 2, 2.5, 2, im); part(6, 1.4, 6, 0, 5.2, 0, im); part(6, 1, 6, 0, 6.2, 0, im);
    const fm = new THREE.MeshBasicMaterial({ color: '#ff8a1f', toneMapped: false }); const fm2 = new THREE.MeshBasicMaterial({ color: '#ffd45a', toneMapped: false }); const fm3 = new THREE.MeshBasicMaterial({ color: '#fff6c0', toneMapped: false }); disposables.push(fm, fm2, fm3);
    const f1 = new THREE.Mesh(B, fm); f1.position.set(0, 8, 0); v.add(f1); const f2 = new THREE.Mesh(B, fm2); f2.position.set(0.3, 8.6, 0); v.add(f2); const f3 = new THREE.Mesh(B, fm3); f3.position.set(0, 8.4, 0); v.add(f3);
    const L = new THREE.PointLight('#ff9a3c', 50, 60, 1.5); L.position.set(x * 0.6, 10, 12); scene.add(L); flames.push({ f1, f2, f3, L, x });
  };
  mkBrazier(-26); mkBrazier(26);

  // ---------- sparks, drifting leaves/snow, stars ----------
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box); const dummy = new THREE.Object3D();
  const NSP = 22; const spk = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; scene.add(spk); disposables.push(spk.material);
  const NSN = lite ? 40 : 70; const flake = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NSN); flake.frustumCulled = false; scene.add(flake); disposables.push(flake.material);
  const NST = 26; const stars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#fff4c0', toneMapped: false }), NST); stars.frustumCulled = false; scene.add(stars); disposables.push(stars.material);
  for (let i = 0; i < NST; i++) { dummy.position.set(-60 + hash3(i, 1, 4) * 120, 62 + hash3(i, 2, 4) * 50, -80); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(0.5 + hash3(i, 5, 5) * 0.8); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }
  const moon = toObject(crescent(), { jitter: 0, castShadow: false, receiveShadow: false }); moon.scale.setScalar(1.6); add(moon, -17, 74, -70);
  const spkDir = Array.from({ length: NSP }, (_, i) => { const a = i / NSP * Math.PI * 2 + 0.3; return [Math.cos(a), Math.sin(a) * 0.9 + 0.25, hash3(i, 3, 3), 0.6 + hash3(i, 8, 3) * 0.8]; });

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#b9c0ff', '#2a2050', 1.0));
  const moonL = new THREE.DirectionalLight('#dfe4ff', 2.1); moonL.position.set(-40, 90, 80); moonL.castShadow = true; moonL.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(moonL.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 400 }); moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.08; moonL.shadow.radius = 3; scene.add(moonL);
  moonL.target.position.set(0, 20, 0); scene.add(moonL.target);
  const fill = new THREE.DirectionalLight('#a99bff', 0.5); fill.position.set(80, 30, 60); scene.add(fill);
  const clashL = new THREE.PointLight('#ffd070', 0, 45, 1.4); clashL.position.set(0, 26, 12); scene.add(clashL);

  // ---------- camera ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
  const dir = new THREE.Vector3(0, 0.3, 1).normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  const hh = Math.max(38, 28.5 / aspect); const target = new THREE.Vector3(0, (hh - 5) / up.y, 0);
  cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.4, distanceExponent: 1.5, thickness: 3, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---------- the duel ----------
  const PER = 0.46, HIT = 0.78;                                // one exchange of blows every 0.46 s, contact at 78 % of the cycle
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const swing = (ph) => {   // k: 0 = sword drawn back, 1 = blades meet; lunge: body forward/back
    const k = ph < 0.12 ? 1 - 0.25 * (ph / 0.12) : ph < 0.6 ? 0.75 * (1 - smooth((ph - 0.12) / 0.48)) : ph < HIT ? ((ph - 0.6) / (HIT - 0.6)) ** 2 : 1;
    return { k, lunge: -0.5 * (1 - k) + 0.9 * k - 0.35 * (ph < 0.12 ? 0 : 0) };
  };
  function update(t) {
    const p = prog(t); const h = to * p; const ts = t - TL.c1; const run = t < TL.c1 ? Math.max(0, t - TL.c0) : TL.c1 - TL.c0;
    const lin = seg(t, TL.c0, TL.c1);
    // seasons + ageing
    const ph = CYC * (0.5 * p + 0.5 * lin);
    sCol(SEASON.turf, ph, turfO.m.color); tuftO.m.color.copy(turfO.m.color);
    const canopyScale = sNum(SEASON.scale, ph);
    for (const o of oaks) { sCol(SEASON.canopy, ph + 0.02 * o.sway, o.m.color); const sc = canopyScale; o.pv.scale.set(sc, sc * (0.9 + 0.1 * sc), sc); o.pv.rotation.z = 0.02 * Math.sin(t * 2.2 + o.sway); }
    const age = clamp01(h / 120);
    for (const k of knights) { k.faceM.color.set('#6a3f22').lerp(_c.set('#f2f2f2'), smooth(clamp01(age * 1.15))); k.beardM.color.copy(k.faceM.color); k.bp.scale.y = 0.18 + 0.7 * smooth(age); k.bp.scale.x = 0.85 + 0.15 * age; }
    // clash cycle (frozen into a lock after the count ends)
    const tc = run; const n = Math.floor(tc / PER); const phase = t < TL.c1 ? (tc % PER) / PER : 1;
    const S = t < TL.c1 ? swing(phase) : { k: 1, lunge: 0.3 };
    const lockT = Math.max(0, ts); const tre = ts > 0 ? 0.012 * Math.sin(lockT * 45) * Math.exp(-2.5 * lockT) : 0;
    for (const k of knights) {
      const dirx = k.side > 0 ? -1 : 1;
      k.g.position.x = k.x0 + dirx * (S.lunge * 1.3 + (ts > 0 ? 0.6 * smooth(clamp01(ts / 0.2)) : 0));
      k.g.position.y = 0.5 + 0.3 * Math.abs(Math.sin(tc / PER * Math.PI));
      k.bodyG.rotation.z = dirx * (-0.04 + 0.07 * S.lunge); k.bodyG.rotation.x = 0.02 * Math.sin(t * 9 + k.side);
      k.hd.rotation.x = 0.04 * Math.sin(t * 7) + 0.08 * S.lunge + (ts > 0 ? 0.1 * smooth(clamp01(ts / 0.4)) : 0);
      k.g.updateMatrixWorld(true);
      // hand target in world space (mirrored for the right knight); the arm stretches/aims at it, the blade rides on it
      const kk = S.k, hx = -dirx * 0, hxw = dirx * (-(6.5 - 1.3 * kk)), hyw = 48 - 19 * kk, bAng = -0.62 + 1.07 * kk + tre;
      tmp.set(hxw, hyw, 5); k.bodyG.worldToLocal(tmp); const sh = k.arm.position; const dx = tmp.x - sh.x, dy = tmp.y - sh.y, dz = tmp.z - sh.z; const L = Math.hypot(dx, dy, dz) || 1;
      k.arm.quaternion.setFromUnitVectors(down, tmp2.set(dx / L, dy / L, dz / L)); k.arm.scale.y = Math.max(0.5, Math.min(2.1, L / 12));
      k.sw.position.set(hxw, hyw, 5 + (k.side < 0 ? 0.6 : 0)); k.sw.rotation.z = -dirx * bAng;
    }
    // sparks at every contact + a bigger burst on the last one
    const lastHit = t < TL.c1 ? (n + HIT) * PER + TL.c0 : null; let hitT = -1, big = false;
    if (t >= TL.c1) { hitT = TL.c1; big = true; } else { const hn = phase >= HIT ? n : n - 1; if (hn >= 0) hitT = TL.c0 + (hn + HIT) * PER; }
    const age2 = hitT < 0 ? 9 : t - hitT; const sx = 0, sz = 7, sy = 29 + 5.2 / Math.tan(0.45);
    for (let i = 0; i < NSP; i++) { const d = spkDir[i]; const live = age2 >= 0 && age2 < (big ? 0.5 : 0.28); const r = (big ? 14 : 9) * d[3] * (1 - (1 - age2 / (big ? 0.5 : 0.28)) ** 2);
      dummy.position.set(sx + d[0] * r, sy + d[1] * r - (age2 > 0 ? 9 * age2 * age2 : 0), sz + 2 + d[2] * 3); dummy.rotation.set(0, 0, Math.PI / 4 + age2 * 6); dummy.scale.setScalar(live ? (big ? 1.5 : 1.1) * (1 - age2 / (big ? 0.5 : 0.28)) + 0.05 : 0.001); dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    clashL.intensity = age2 >= 0 && age2 < 0.18 ? 70 * (1 - age2 / 0.18) * (big ? 1.8 : 1) : 0;
    // drifting leaves / petals / snow
    sCol(SEASON.flake, ph, flake.material.color); const fn = sNum(SEASON.flakeN, ph);
    for (let i = 0; i < NSN; i++) { const sp = 7 + hash3(i, 4, 1) * 8, x = -48 + (((hash3(i, 1, 7) * 96 + 6 * Math.sin(t * 1.5 + i) - t * 3) % 96) + 96) % 96; const y = ((((hash3(i, 2, 7) * 90 - t * sp) % 90) + 90) % 90) - 3;
      dummy.position.set(x, y, 4 + hash3(i, 3, 7) * 26); dummy.rotation.set(0, 0, 0.6 + t + i); dummy.scale.setScalar(hash3(i, 9, 7) < fn ? 0.55 + hash3(i, 6, 7) * 0.45 : 0.001); dummy.updateMatrix(); flake.setMatrixAt(i, dummy.matrix); }
    flake.instanceMatrix.needsUpdate = true;
    // banners flutter
    for (const b of banners) b.links.forEach((l, i) => { l.rotation.y = 0.2 * Math.sin(t * 5 - i * 0.9 + b.ph) + 0.05; });
    // braziers
    for (const f of flames) { const fl = 1 + 0.2 * Math.sin(t * 17 + f.x) + 0.1 * Math.sin(t * 29); f.f1.scale.set(3.4, 3.4 * fl, 3.4); f.f2.scale.set(2.2, 3.4 * fl, 2.2); f.f3.scale.set(1.1, 2.6 * fl, 1.1); f.f1.position.y = 7.9 + 0.2 * fl; f.f2.position.y = 8.8 + 0.4 * fl; f.f3.position.y = 8.6 + 0.3 * fl; f.L.intensity = 50 * (0.9 + 0.1 * fl); }
    const cs = ts > 0 ? 0.35 * Math.exp(-9 * ts) * Math.sin(ts * 55) : 0;
    cam.position.copy(target).addScaledVector(dir, 600); cam.position.x += cs; cam.position.y += cs * 0.6; cam.lookAt(target.x, target.y, target.z);
    const count = Math.min(to, Math.max(from, Math.floor(h + 1e-6)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); spk.dispose(); stars.dispose(); flake.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
