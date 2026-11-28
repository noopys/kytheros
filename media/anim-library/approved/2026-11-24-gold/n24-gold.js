// 2026-11-24 answer animation: "What is the atomic number of gold?" -> a gold atom assembles on a gold-bar conveyor.
// One gold voxel proton streams in from the left per count and lands in the nucleus; the matching electron pops onto its Bohr shell.
// Behind it hangs the "Au" element tile (symbol only, never the number); gold bars ride the belt under the atom. The count stops on
// the player's guess: the atom is always built for exactly that many protons/electrons and laid out to fill the same frame,
// so its size never hints at the real answer. A last flash + shock ring + confetti pops when the count lands.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { toObject, hash3 } from './voxel.js';
import { GC, ingot, nuggets, elementTile, beltTop, beltFrame } from './models-n24-gold.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
const FLY = 0.3;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.3, c1: 2.7, outStart: 3.32 };
export const UNIT = '';

const CAPS = [2, 8, 18, 32, 32, 18, 8];           // Bohr shell filling order (shell k holds up to CAPS[k]); the last shell takes any overflow
const TILTS = [[0.25, 0.0], [1.0, 0.5], [-0.9, -0.55], [0.5, 1.05], [-0.55, 0.25], [1.15, -1.0], [0.1, 0.8], [-1.0, 0.1]];

export function createScene({ canvas, W, H, from = 0, to = 79, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.max(0, Math.min(Math.round(from) || 0, to));
  const N = to;
  const PC = N <= 12 ? 1.5 : 1.9;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const disposables = [];
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const goldMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15, emissive: '#6a4300', emissiveIntensity: 0.55 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(solidMat, goldMat, glowMat);
  const obj = (v, o = {}) => toObject(v, { jitter: 0.045, ...o }, { solid: o.gold ? goldMat : solidMat, glow: glowMat });
  const put = (parent, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#b4c0ff', '#243060', 1.1));
  const key = new THREE.DirectionalLight('#fff4e0', 2.3); key.position.set(-30, 80, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 300 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#8fb0ff', 0.6); fill.position.set(60, 25, 50); scene.add(fill);
  const AY = 33;                                              // atom centre height
  const core = new THREE.PointLight('#ffd060', 30, 70, 1.4); core.position.set(0, AY, 8); scene.add(core);
  const half = 44, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize(); const target = new THREE.Vector3(0, 33, 4);
  const place = (t) => { target.set(1.5 - 3 * smooth(seg(t, 0, TL.D)), 33, 4); cam.position.copy(target).addScaledVector(dir, 400); cam.lookAt(target); };
  place(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.65; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
    const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const upx = H / (2 * half);                                  // pixels per world unit

  // ---------- the stage: element tile + conveyor with gold bars ----------
  const tile = put(scene, obj(elementTile(54, 3), { jitter: 0.03 }), 0, AY + 3, -34);
  const BL = 156, PER = 6, SPEED = 26;
  const beltG = put(scene, new THREE.Group(), 0, 0, 2);
  const beltMesh = put(beltG, obj(beltTop(BL, 17), { jitter: 0.02 }), 0, 0, 0);
  put(beltG, obj(beltFrame(BL, 17), { jitter: 0.02 }), 0, 0, 0);
  const ing = ingot(), nug = nuggets();
  const barRow = new THREE.Group(); beltG.add(barRow); const SP = 21, NB = 8; const bars = [];
  for (let i = 0; i < NB; i++) {
    const g = new THREE.Group(); const kind = i % 4;
    if (kind === 3) g.add(put(g, obj(nug, { jitter: 0.05, gold: true }), 0, 2, 0));
    else { g.add(put(g, obj(ing, { jitter: 0.04, gold: true }), 0, 2, 0)); if (kind === 1) put(g, obj(ing, { jitter: 0.04, gold: true }), 0.5, 7, 0).rotation.y = 0.2; }
    g.position.set(-(NB * SP) / 2 + i * SP, 0, (i % 2 ? 1.2 : -1)); barRow.add(g); bars.push(g);
  }

  // ---------- the atom ----------
  // shell assignment: electron e -> shell by Bohr filling; shell sizes are laid out to always fill the same frame
  const shellOf = []; const perShell = [];
  { let left = N, k = 0; while (left > 0) { const c = k < CAPS.length - 1 ? Math.min(CAPS[k], left) : left; perShell.push(c); for (let j = 0; j < c; j++) shellOf.push([k, j]); left -= c; k++; } }
  const S = perShell.length; const R1 = 14, RM = 31;
  const shellR = (k) => S === 1 ? 17 : R1 + k * (RM - R1) / (S - 1);
  const atom = new THREE.Group(); atom.position.set(0, AY, 0); scene.add(atom);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#8aa0ff', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }); disposables.push(ringMat);
  const rings = [];
  for (let k = 0; k < S; k++) {
    const g = new THREE.Group(); g.rotation.set(TILTS[k % TILTS.length][0], 0, TILTS[k % TILTS.length][1]); atom.add(g);
    const geo = new THREE.TorusGeometry(shellR(k), 0.2, 5, 120); geo.rotateX(Math.PI / 2); disposables.push(geo);
    const m = new THREE.Mesh(geo, ringMat); g.add(m); m.visible = false; rings.push({ g, m, first: Infinity });
  }
  // electrons (glowing cyan cubes + soft halos)
  const eGeo = new THREE.BoxGeometry(1, 1, 1); const eMat = new THREE.MeshBasicMaterial({ color: '#46c4ff', toneMapped: false }); disposables.push(eGeo, eMat);
  const elec = new THREE.InstancedMesh(eGeo, eMat, Math.max(1, N)); elec.frustumCulled = false; elec.castShadow = true; scene.add(elec);
  const haloGeo = new THREE.BufferGeometry(); const haloPos = new Float32Array(Math.max(1, N) * 3); haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3)); haloGeo.setDrawRange(0, 0);
  const haloMat = new THREE.PointsMaterial({ size: 6.5 * upx, sizeAttenuation: false, map: gTex, color: '#2f9cff', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const halo = new THREE.Points(haloGeo, haloMat); halo.frustumCulled = false; scene.add(halo); disposables.push(haloGeo, haloMat);
  // nucleus: a ball of gold cubes on a lattice, filled centre-out, sized to hold exactly N protons
  const NR = 8.2;
  const lat = []; { let rad = 0; const pts = (r) => { const o = []; const m = Math.ceil(r) + 1; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) { const d = Math.hypot(i, j, k); if (d <= r + 1e-6) o.push({ i, j, k, d: d + hash3(i, j, k) * 0.35 }); } return o; };
    let o = pts(rad); while (o.length < N && rad < 12) { rad += 0.25; o = pts(rad); } o.sort((a, b) => a.d - b.d); lat.push(...o.slice(0, N)); lat.rad = Math.max(rad, 0.6); }
  const cell = Math.min(7, NR / lat.rad); const pSize = cell * 0.94;
  const pGeo = new THREE.BoxGeometry(1, 1, 1); const pMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, metalness: 0.2, emissive: '#7a4e00', emissiveIntensity: 0.7 }); disposables.push(pGeo, pMat);
  const prot = new THREE.InstancedMesh(pGeo, pMat, Math.max(1, N)); prot.frustumCulled = false; prot.castShadow = true; prot.receiveShadow = true; scene.add(prot);
  const pCols = ['#ffc21a', '#ffd23f', '#f2b010', '#ffe27a'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) prot.setColorAt(i, pCols[Math.floor(hash3(i, 3, 3) * 4)]);
  const land = Array.from({ length: N }, (_, i) => TL.c0 + FLY * 0.5 + easeInv(Math.min(0.9999, (i + 0.5) / N)) * (TL.c1 - TL.c0 - FLY * 0.5));
  const start = Array.from({ length: N }, (_, i) => new THREE.Vector3(-52 - hash3(i, 1, 9) * 8, AY + (hash3(i, 2, 9) - 0.5) * 38, (hash3(i, 3, 9) - 0.5) * 16));
  const arc = Array.from({ length: N }, (_, i) => (hash3(i, 4, 9) - 0.5) * 14);
  const rotP = Array.from({ length: Math.max(1, N) }, (_, i) => new THREE.Euler(hash3(i, 1, 1) * 6.28, hash3(i, 2, 1) * 6.28, hash3(i, 3, 1) * 6.28));
  const fGeo = new THREE.BufferGeometry(); const fPos = new Float32Array(Math.max(1, N) * 3); fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fGeo.setDrawRange(0, 0);
  const fMat = new THREE.PointsMaterial({ size: 12 * upx, sizeAttenuation: false, map: gTex, color: '#ffb81a', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const fly = new THREE.Points(fGeo, fMat); fly.frustumCulled = false; scene.add(fly); disposables.push(fGeo, fMat);
  // central glow that swells as protons gather
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, AY, 2], 3));
  const cMat = new THREE.PointsMaterial({ size: 46 * upx, sizeAttenuation: false, map: gTex, color: '#ffd24a', transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const cGlow = new THREE.Points(cGeo, cMat); cGlow.frustumCulled = false; scene.add(cGlow); disposables.push(cGeo, cMat);
  // shock ring + confetti when the count lands
  const shGeo = new THREE.RingGeometry(0.86, 1, 64); const shMat = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); disposables.push(shGeo, shMat);
  const shock = new THREE.Mesh(shGeo, shMat); shock.position.set(0, AY, 6); shock.visible = false; shock.rotation.x = -0.4; scene.add(shock);
  const NC = 40; const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NC); conf.frustumCulled = false; scene.add(conf); disposables.push(conf.geometry, conf.material);
  const cCols = ['#ffc21a', '#ffe27a', '#fff6c2', '#58d0ff', '#ffc21a', '#ffffff'].map((c) => new THREE.Color(c)); for (let i = 0; i < NC; i++) conf.setColorAt(i, cCols[i % cCols.length]);
  const cDir = Array.from({ length: NC }, (_, i) => { const a = (i / NC) * Math.PI * 2 + hash3(i, 5, 5); const sp = 14 + hash3(i, 6, 5) * 20; return [Math.cos(a) * sp, Math.sin(a) * sp * 0.8 + 6, hash3(i, 7, 5) * 12 - 3, hash3(i, 8, 5) * 5]; });
  const dummy = new THREE.Object3D(); const v3 = new THREE.Vector3(); const lp = new THREE.Vector3();
  const HIDE = (m, i) => { dummy.scale.setScalar(0); dummy.position.set(0, -50, 0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  if (N === 0) { elec.visible = false; prot.visible = false; }

  function update(t) {
    place(t);
    const ts = t - TL.c1; const spin = 0.55 * t - 0.4;
    atom.rotation.y = spin; atom.updateMatrixWorld(true);
    // belt + bars glide left -> right
    const sh = (t * SPEED) % PER; beltMesh.position.x = sh;
    barRow.position.x = (t * SPEED) % SP;
    tile.position.y = AY + 3 + 0.5 * Math.sin(t * 2.2);
    // protons stream in from the left, one per count
    let n = 0, nf = 0;
    for (let i = 0; i < N; i++) {
      const L = lat[i]; const tl = land[i]; const ts0 = tl - FLY;
      if (t < ts0) { HIDE(prot, i); continue; }
      v3.set(L.i * cell, L.j * cell, L.k * cell).applyAxisAngle(THREE.Object3D.DEFAULT_UP, spin).add(atom.position);
      const u = clamp01((t - ts0) / FLY); let sc = pSize;
      if (u < 1) { const e = u * u * (3 - 2 * u) * 0.35 + u ** 2.2 * 0.65; dummy.position.set(lerp(start[i].x, v3.x, e), lerp(start[i].y, v3.y, e) + Math.sin(Math.PI * u) * arc[i], lerp(start[i].z, v3.z, e)); sc *= 0.9 + 0.4 * Math.sin(Math.PI * u); fPos[nf * 3] = dummy.position.x; fPos[nf * 3 + 1] = dummy.position.y; fPos[nf * 3 + 2] = dummy.position.z; nf++; }
      else { dummy.position.copy(v3); n++; const q = t - tl; sc *= 1 + 0.4 * Math.exp(-16 * q) * Math.cos(q * 34); }
      dummy.rotation.set(rotP[i].x * (1 - u) + 0, rotP[i].y * (1 - u) + spin * u, rotP[i].z * (1 - u)); dummy.scale.setScalar(sc); dummy.updateMatrix(); prot.setMatrixAt(i, dummy.matrix);
    }
    prot.instanceMatrix.needsUpdate = true; fGeo.setDrawRange(0, nf); fGeo.attributes.position.needsUpdate = true;
    // electrons pop onto their shells as each proton lands
    let shown = 0;
    for (let e = 0; e < N; e++) {
      const [k, j] = shellOf[e]; const tl = land[e]; const q = t - tl;
      if (q < 0) { HIDE(elec, e); continue; }
      const R = shellR(k); const cnt = perShell[k]; const dirK = k % 2 ? -1 : 1; const w = dirK * (2.6 - 0.28 * k) ;
      const a = (j / cnt) * Math.PI * 2 + w * t + k;
      lp.set(Math.cos(a) * R, 0, Math.sin(a) * R); rings[k].g.localToWorld(lp);
      const pop = q < 0.22 ? 1 + 1.3 * Math.sin(Math.PI * q / 0.22) * (1 - q / 0.22 * 0.4) : 1; dummy.position.copy(lp); dummy.rotation.set(a, a * 0.7, 0);
      dummy.scale.setScalar(1.4 * pop * smooth(clamp01(q / 0.08))); dummy.updateMatrix(); elec.setMatrixAt(e, dummy.matrix);
      haloPos[e * 3] = lp.x; haloPos[e * 3 + 1] = lp.y; haloPos[e * 3 + 2] = lp.z; shown = e + 1;
      if (rings[k].first === Infinity) rings[k].first = tl;
    }
    elec.instanceMatrix.needsUpdate = true; haloGeo.setDrawRange(0, shown); haloGeo.attributes.position.needsUpdate = true;
    rings.forEach((r, k) => { const q = t - r.first; r.m.visible = q >= 0; if (q >= 0) { const s = 0.6 + 0.4 * smooth(clamp01(q / 0.25)); r.m.scale.setScalar(s); } });
    ringMat.opacity = 0.5 * (1 - 0.0);
    // flash on the stop
    const prr = prog(t); cMat.opacity = 0.25 + 0.55 * prr * (N ? 1 : 0) + 0.7 * (ts > 0 ? Math.exp(-5 * ts) : 0); core.intensity = 24 + 40 * prr + 60 * (ts > 0 ? Math.exp(-6 * ts) : 0);
    shock.visible = ts > 0 && ts < 0.6; if (shock.visible) { const q = ts / 0.6; shock.scale.setScalar(4 + 46 * (1 - (1 - q) ** 2.2)); shMat.opacity = 0.9 * (1 - q) ** 1.5; }
    for (let i = 0; i < NC; i++) {
      const [vx, vy, vz, dl] = cDir[i]; const q = ts - dl * 0.01;
      if (q < 0 || q > 0.95) { HIDE(conf, i); continue; }
      dummy.position.set(vx * q, AY + vy * q - 36 * q * q, 6 + vz * q); dummy.rotation.set(q * 9 + i, q * 7, i); dummy.scale.setScalar((1.6 + hash3(i, 9, 5) * 1.2) * (1 - smooth(seg(q, 0.6, 0.95)))); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix);
    }
    conf.instanceMatrix.needsUpdate = true;
    return { count: N ? Math.min(N, n) : 0, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); if (o.material && !disposables.includes(o.material)) o.material.dispose?.(); }); for (const d of disposables) d.dispose?.(); prot.dispose?.(); elec.dispose?.(); conf.dispose?.(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
