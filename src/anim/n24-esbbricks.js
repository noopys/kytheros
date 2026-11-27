// Nov 24 Q (bricks in the Empire State Building) answer animation: "Brick by brick".
// Night in Manhattan. A stream of red bricks arcs in from the left and lands on the rising Empire State Building: floor after floor
// drops into place (limestone piers, brick spandrels, lit windows) while the camera pulls back with the build line. The tower always
// ends complete; the count (in millions of bricks) is simply the share of the build that has landed, so it stops exactly on the guess
// and nothing about the picture depends on, or reveals, the real answer. On the last brick the crown floodlights flare gold and the
// mast beacons blink.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toObject, mesh, MAT, hash3 } from './voxel.js';
import { esbModel, cityBlock, streetSlab, taxi, lamp, brick, moon, SECTIONS, H_TOTAL } from './models-n24-esbbricks.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.14, c1: 2.75, outStart: 3.32 };
export const UNIT = 'M BRICKS';

const BAND = 4;                 // build bands (voxels tall) that drop into place
const ROT = -0.5;               // tower yaw so two faces show
const NB = 110;                  // flying bricks
const FLIGHT = 0.7;            // seconds in the air
const PC = 1.7;                 // count/build ease-out power

export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const dummy = new THREE.Object3D();

  // ---------- the city (static) ----------
  const bg = (vox, x, y, z, opts = {}) => { const o = toObject(vox, { jitter: 0.04, ...opts }); return add(o, x, y, z); };
  bg(streetSlab(), 0, 0, 0, { jitter: 0.03 });
  const groundMat = new THREE.MeshStandardMaterial({ color: '#1f2346', roughness: 0.95 }); disposables.push(groundMat);
  const ground = new THREE.Mesh(box, groundMat); ground.scale.set(520, 1, 150); ground.receiveShadow = true; add(ground, 0, -1, -99);   // dark lots behind the avenue (one box, not 40k voxels)
  const cityNear = bg(cityBlock({ x0: -105, x1: 105, zc: -46, seed: 3, hmin: 12, hmax: 36, depth: 14 }), 0, 0, 0, { jitter: 0.03 });
  const cityFar = bg(cityBlock({ x0: -70, x1: 70, zc: -46, seed: 8, hmin: 12, hmax: 27, depth: 8, tanks: false }), 0, 0, 0, { jitter: 0.03, castShadow: false });   // far skyline: built at half resolution, scaled x2 (4x fewer voxels)
  cityFar.scale.setScalar(2);
  const moonO = bg(moon(), 50, 66, -120, { jitter: 0, castShadow: false, receiveShadow: false });
  const lampG = lamp(); const lampO = toObject(lampG, { jitter: 0.02 });
  for (const x of [-52, -18, 18, 52]) { const o = lampO.clone(); o.position.set(x, 0, 11.5); scene.add(o); }
  const taxiO = toObject(taxi(), { jitter: 0.03 }); const cabs = [];
  for (const [x0, sp, z] of [[-96, 62, 19], [-150, 44, 27], [-60, 90, 19]]) { const o = taxiO.clone(); o.position.set(x0, 0, z); o.scale.setScalar(1.15); scene.add(o); cabs.push({ o, x0, sp, z }); }

  // ---------- the tower, split into bands that drop into place ----------
  const { main, flood, beacon } = esbModel();
  const tower = new THREE.Group(); tower.rotation.y = ROT; scene.add(tower);
  const bands = []; const NBANDS = Math.ceil((H_TOTAL + 1) / BAND);
  const splitBands = (geo, mat, glow, castShadow, kind) => {
    if (!geo) return;
    const pos = geo.attributes.position, nrm = geo.attributes.normal, idx = geo.index.array, pa = pos.array, na = nrm.array; const per = Array.from({ length: NBANDS }, () => []);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      const y = (pa[a * 3 + 1] + pa[b * 3 + 1] + pa[c * 3 + 1]) / 3 - (na[a * 3 + 1] * 0.5);
      per[Math.max(0, Math.min(NBANDS - 1, Math.floor((y + 0.5) / BAND)))].push(a, b, c);
    }
    per.forEach((tri, j) => { if (!tri.length) return;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nrm); g.setAttribute('color', geo.attributes.color);
      g.setIndex(pos.count > 65535 ? new THREE.Uint32BufferAttribute(tri, 1) : new THREE.Uint16BufferAttribute(tri, 1)); g.boundingSphere = geo.boundingSphere; disposables.push(g);
      const m = glow ? new THREE.Mesh(g, mat.clone()) : new THREE.Mesh(g, mat); if (glow) disposables.push(m.material);
      m.castShadow = castShadow; m.receiveShadow = !glow; m.frustumCulled = false; m.visible = false; tower.add(m); bands.push({ m, j, glow, kind }); });
  };
  const solidMat = MAT.solid(); disposables.push(solidMat);
  const M1 = mesh(main, { jitter: 0.045 }), M2 = mesh(flood, { jitter: 0 }), M3 = mesh(beacon, { jitter: 0 });
  splitBands(M1.solid, solidMat, false, true, 'main'); splitBands(M1.glow, MAT.glow(), true, false, 'win');
  splitBands(M2.glow, MAT.glow(), true, false, 'flood'); splitBands(M3.glow, MAT.glow(), true, false, 'beacon');
  disposables.push(M1.solid, M1.glow, M2.glow, M3.glow);

  const capMat = new THREE.MeshStandardMaterial({ color: '#e0d6bc', roughness: 0.8 }); disposables.push(capMat);
  const cap = new THREE.Mesh(box, capMat); cap.castShadow = true; cap.receiveShadow = true; cap.frustumCulled = false; tower.add(cap);
  // ---------- bricks (instanced) ----------
  const bGeo = mesh(brick(), { scale: 1.05, jitter: 0.03, center: [1.5, 0.5, 0.5] }).solid; disposables.push(bGeo);
  const bMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: '#5a1408', emissiveIntensity: 0.55 }); disposables.push(bMat);
  const bricksM = new THREE.InstancedMesh(bGeo, bMat, NB); bricksM.frustumCulled = false; bricksM.castShadow = false; scene.add(bricksM);
  // each brick: lands when the build line reaches e = (k + 0.5) / NB; launch FLIGHT s earlier (shorter for the first few)
  const BR = Array.from({ length: NB }, (_, k) => {
    const e = (k + 0.7) / (NB + 0.4); const tl = TL.c0 + easeInv(e) * (TL.c1 - TL.c0); const fl = Math.min(FLIGHT * (0.8 + 0.4 * hash3(k, 1, 1)), tl - 0.02);
    return { k, tl, t0: tl - fl, fl, e, ox: (hash3(k, 2, 2) - 0.5) * 2, oz: (hash3(k, 3, 3) - 0.5) * 2, sy: hash3(k, 4, 4), spin: [hash3(k, 5, 5) * 6 - 3, hash3(k, 6, 6) * 6 - 3, hash3(k, 7, 7) * 4 - 2], arc: 10 + hash3(k, 8, 8) * 16 };
  });

  // ---------- sparkles / halos / stars ----------
  const NSP = 22; const spk = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), NSP); spk.frustumCulled = false; scene.add(spk); disposables.push(spk.material);
  const NSB = 40; const debris = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ff7a4a', toneMapped: false }), NSB); debris.frustumCulled = false; scene.add(debris); disposables.push(debris.material);
  const NST = 30; const stars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#fff4c0', toneMapped: false }), NST); stars.frustumCulled = false; scene.add(stars); disposables.push(stars.material);
  for (let i = 0; i < NST; i++) { dummy.position.set(-130 + hash3(i, 1, 4) * 260, 90 + hash3(i, 2, 4) * 70, -130); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(0.8 + hash3(i, 5, 5) * 1.1); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }
  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const pxPerUnit = H / 125;
  const mkHalo = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; disposables.push(g, m); scene.add(p); return p; };
  const halo = mkHalo(2, 46), halo2 = mkHalo(1, 12);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#b9c0ff', '#2a2050', 1.0));
  const moonL = new THREE.DirectionalLight('#dfe4ff', 2.0); moonL.castShadow = true; moonL.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(moonL.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 620 }); moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.08; moonL.shadow.radius = 3; scene.add(moonL); scene.add(moonL.target);
  const fill = new THREE.DirectionalLight('#ffb27a', 0.5); fill.position.set(-120, 40, 80); scene.add(fill);   // warm city glow from the left
  const streetL = new THREE.PointLight('#ffc060', 220, 110, 1.3); streetL.position.set(0, 14, 24); scene.add(streetL);
  const crownL = new THREE.PointLight('#ffc84a', 0, 90, 1.4); crownL.position.set(0, 80, 14); scene.add(crownL);

  // ---------- camera ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1500);
  const dir = new THREE.Vector3(0, 0.4, 1).normalize(); const COS = 1 / Math.hypot(1, 0.4);
  const smax = (a, b, k = 90) => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k));
  const camAt = (t) => {
    const F = H_TOTAL * prog(t); const frame = smax(58, F * COS + 31);
    const cx = -3 + 2.5 * smooth(seg(t, 0, TL.D)) - 3 * (1 - prog(t));
    return { F, frame, cx, ty: (frame / 2 - 8) / COS, hw: frame * aspect / 2 };
  };
  const target = new THREE.Vector3();
  const place = (t) => { const c = camAt(t); target.set(c.cx, c.ty, 0); cam.left = -c.hw; cam.right = c.hw; cam.top = c.frame / 2; cam.bottom = -c.frame / 2; cam.updateProjectionMatrix();
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); return c; };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.4, distanceExponent: 1.5, thickness: 3, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const sectAt = (y) => SECTIONS.find((s) => y >= s.y0 && y < s.y1) || SECTIONS[SECTIONS.length - 1];
  const rotPt = (x, z) => [x * Math.cos(ROT) + z * Math.sin(ROT), -x * Math.sin(ROT) + z * Math.cos(ROT)];
  const flare = (t) => seg(t, TL.c1 - 0.15, TL.c1 + 0.2);

  function update(t) {
    t = Math.max(0, Math.min(TL.D, t));
    const e = prog(t), c = place(t), F = c.F;
    const count = Math.min(to, Math.max(from, Math.floor(from + (to - from) * e + 1e-6)));
    const fl = flare(t), ts = Math.max(0, t - TL.c1), pulse = fl * (0.5 + 0.5 * Math.sin(ts * 16));
    // bands grow up out of the build line (squash & stretch), a slab cap rides the top so the open top never shows its insides
    let capY = -1;
    for (const b of bands) {
      const y0 = b.j * BAND; const k = clamp01((F - y0) / (BAND * 1.15));
      const sy = b.j * BAND >= 93 ? (F > y0 ? 1 : 0.0001) : (k <= 0 ? 0.0001 : 1 + 0.22 * Math.sin(k * Math.PI) * (1 - k) * 2) * (k < 1 ? smooth(Math.min(1, k * 1.3)) : 1);
      b.m.visible = F > y0 + 0.01; b.m.scale.y = Math.max(0.0001, sy); b.m.position.y = (y0 - 0.5) * (1 - b.m.scale.y);
      if (b.m.visible && b.j * BAND < 93 && !b.glow && b.kind === 'main') capY = Math.max(capY, y0 - 0.5 + BAND * b.m.scale.y);
      if (b.glow) {
        let g = 1 + 0.9 * (1 - clamp01((F - y0) / 26)) * (F > y0 ? 1 : 0);
        if (b.kind === 'flood') g = 0.75 + 0.35 * clamp01((F - y0) / 20) + 1.1 * fl * (0.6 + 0.4 * pulse) * (1 - seg(t, TL.c1 + 0.35, TL.c1 + 0.55) * 0);
        if (b.kind === 'beacon') g = 0.4 + 1.2 * (Math.sin(t * 9) > 0 ? 1 : 0.15) * (b.j >= 24 ? 1 : 0) + 0.6 * fl;
        b.m.material.color.setScalar(g);
      }
    }
    if (capY > 0 && capY < 92.5) { const sc0 = sectAt(capY - 0.6); cap.visible = true; cap.scale.set(2 * sc0.hw + 1, 0.9, 2 * sc0.hd + 1); cap.position.set(0, capY + 0.05, 0); } else cap.visible = false;
    // flying bricks
    let n = 0;
    for (const b of BR) {
      const u = (t - b.t0) / b.fl; if (u < 0 || u >= 1) { dummy.scale.setScalar(0); dummy.position.set(0, -999, 0); dummy.updateMatrix(); bricksM.setMatrixAt(n++, dummy.matrix); continue; }
      const cl = camAt(b.t0), cc = camAt(b.tl);
      const FL = H_TOTAL * b.e; const s = sectAt(Math.min(FL, 92));
      const [lx, lz] = rotPt(b.ox * (s.hw - 0.5), b.oz * (s.hd - 0.5));
      const sx = cl.cx - cl.hw - 6 - hash3(b.k, 9, 9) * 16, sy = Math.max(2, FL * 0.25 + b.sy * 14 - 4), sz = 6 + b.oz * 8;
      const ux = u * (0.55 + 0.45 * u), uy = u;
      const x = sx + (lx - sx) * ux, y = sy + (FL + 1 - sy) * uy + b.arc * 4 * u * (1 - u) * (1 - 0.6 * u), z = sz + (lz - sz) * u;
      dummy.position.set(x, y, z); const r = 1 - u * u * u; dummy.rotation.set(b.spin[0] * r * 2, b.spin[1] * r * 2 + ROT * (1 - r), b.spin[2] * r);
      dummy.scale.setScalar(1 + 0.15 * Math.sin(u * 3.14)); dummy.updateMatrix(); bricksM.setMatrixAt(n++, dummy.matrix);
    }
    bricksM.instanceMatrix.needsUpdate = true;
    // landing debris pops
    for (let i = 0; i < NSB; i++) {
      const b = BR[Math.floor(i / 2 + (i % 2) * 40) % NB]; const a = t - b.tl; const on = a > 0 && a < 0.35;
      const FL = H_TOTAL * b.e; const s = sectAt(Math.min(FL, 92)); const [lx, lz] = rotPt(b.ox * (s.hw - 0.5), b.oz * (s.hd - 0.5));
      const dx = (i % 2 ? 1 : -1) * (1 + hash3(i, 1, 1) * 3), dz = (hash3(i, 2, 1) - 0.5) * 4;
      dummy.position.set(lx + dx * a * 9, FL + 1 + 10 * a - 38 * a * a, lz + dz * a * 6); dummy.rotation.set(a * 9, a * 7, 0); dummy.scale.setScalar(on ? 0.9 * (1 - a / 0.35) : 0); dummy.updateMatrix(); debris.setMatrixAt(i, dummy.matrix);
    }
    debris.instanceMatrix.needsUpdate = true;
    // final sparkles at the mast
    for (let i = 0; i < NSP; i++) { const a = i / NSP * Math.PI * 2 + 0.3; const on = ts > 0 && ts < 0.7; const r = (3 + 14 * (1 - Math.exp(-6 * ts)) * (0.8 + 0.4 * hash3(i, 1, 2)));
      const sz = on ? 1.8 * (1 - ts / 0.7) * (i % 2 ? 1 : 0.7) : 0; dummy.position.set(Math.cos(a) * r * 0.9, 106 + Math.sin(a) * r * 0.9, 4); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(sz); dummy.updateMatrix(); spk.setMatrixAt(i, dummy.matrix); }
    spk.instanceMatrix.needsUpdate = true;
    // halos: moon + crown flare, mast beacon
    const hp = halo.geometry.attributes.position, hc = halo.geometry.attributes.color;
    hp.setXYZ(0, 50 - 0.3 * (c.cx + 3), 66, -118); hc.setXYZ(0, 0.2, 0.19, 0.1);
    const fa = Math.min(1, F / 80) * 0.1 + 0.85 * fl * (0.65 + 0.35 * pulse); hp.setXYZ(1, 0, 82, 8); hc.setXYZ(1, fa, fa * 0.7, fa * 0.16);
    hp.needsUpdate = hc.needsUpdate = true;
    const hp2 = halo2.geometry.attributes.position, hc2 = halo2.geometry.attributes.color; hp2.setXYZ(0, 0, 112, 3);
    const ba = (F > 108 ? 0.9 : 0) * (Math.sin(t * 9) > 0 ? 1 : 0.15); hc2.setXYZ(0, ba, ba * 0.12, ba * 0.08); hp2.needsUpdate = hc2.needsUpdate = true;
    crownL.intensity = 260 * Math.min(1, F / 80) * (0.4 + 1.4 * fl * (0.7 + 0.3 * pulse));
    // taxis drive left to right
    for (const c of cabs) { c.o.position.x = c.x0 + c.sp * t; }
    // parallax: far city drifts a bit slower than the camera
    cityNear.position.x = -0.12 * (c.cx + 3) * 1; cityFar.position.x = -0.25 * (c.cx + 3); moonO.position.x = 50 - 0.3 * (c.cx + 3);
    // shadow frustum follows the pull-back
    const R = Math.max(70, c.frame * 0.8); const sc = moonL.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix();
    moonL.target.position.set(c.cx, 40, 0); moonL.position.set(c.cx - 70 * R / 80, 130 * R / 80, 110 * R / 80);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); bricksM.dispose(); spk.dispose(); debris.dispose(); stars.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
