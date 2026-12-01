// Dec 2 (Kytheros Day 23) Q3: "How many chromosomes are in a typical human cell?"
// A magnifying glass over a voxel human cell: a glassy cell with a dark nucleus. Chromosomes (banded X-shaped rods, colourful
// like a lab karyotype) pop out of the nucleolus one by one and settle into the nucleus in a sunflower pack, in step with the
// count. The pack holds at most CAP chromosomes (a cap on meshes only; the number on screen runs to the guess); for guesses above
// CAP the nucleus fills in proportion to the progress, so nothing in the picture says the real answer. Count UP from 0.
import * as THREE from 'three';
import { Vox, mesh, hash3 } from './voxel.js';
import { person } from './models.js';

export const UNIT = 'chromosomes';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };

const D = 3.45, OUT0 = 3.15, C0 = 0.3;
const CAP = 48, CY = 4, SP = 5.85;                       // pack size, cell centre y, sunflower spacing
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const invOutCubic = (x) => 1 - (1 - x) ** (1 / 3);
const outBack = (k) => { const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const GOLDEN = 2.399963;
const CHROM_COLS = [['#ffae00', '#ffe066'], ['#00bfff', '#7fe3ff'], ['#ff3d2e', '#ff9a86'], ['#5fd62a', '#b4f27c'], ['#b45cff', '#e0b0ff']];

// ---------- the cell: glassy ellipsoid shell, cytoplasm plate with organelles, nucleus plate ----------
function cellV() {
  const v = new Vox(), RX = 53, RZ = 20;
  for (let x = -RX; x <= RX; x++) for (let y = -RX; y <= RX; y++) for (let z = -RZ; z <= RZ; z++) {
    const q = (x * x + y * y) / (RX * RX) + (z * z) / (RZ * RZ);
    if (q <= 1 && q > 0.9) v.set(x, y, z, hash3(x, y, z) > 0.7 ? '#ffe3f0' : '#f6c6de');
  }
  return v;
}
function plateV() {
  const v = new Vox();
  for (let x = -52; x <= 52; x++) for (let y = -52; y <= 52; y++) {
    const r = Math.hypot(x, y); if (r > 52) continue; const h = hash3(x, y, 5);
    if (r <= 45) v.set(x, y, -7, r > 43.5 ? '#6a58c8' : h > 0.85 ? '#3b2f86' : h > 0.4 ? '#32286f' : '#2c2362');
    else v.set(x, y, -7, h > 0.6 ? '#f0a6c8' : '#e895bd');
  }
  // organelles in the cytoplasm ring: bean mitochondria + dots (placed on the ring r 46..51)
  const bean = (a, rr) => { const cx = Math.round(Math.cos(a) * rr), cy = Math.round(Math.sin(a) * rr), dx = -Math.sin(a), dy = Math.cos(a);
    for (let k = -3; k <= 3; k++) for (const w of [0, 1]) { const px = Math.round(cx + dx * k + Math.cos(a) * w), py = Math.round(cy + dy * k + Math.sin(a) * w); v.set(px, py, -6, w ? '#ff9a3c' : '#ffb85c'); v.set(px, py, -5, '#ffcf80'); } };
  for (let i = 0; i < 9; i++) bean(i * 0.72 + 0.3, 48.5);
  for (let i = 0; i < 16; i++) { const a = i * 0.41 + 0.1, rr = 47 + 3 * hash3(i, 1, 1); v.set(Math.cos(a) * rr, Math.sin(a) * rr, -6, '#fff1a8'); }
  return v;
}
function nucRimV() { // nuclear envelope: thin glassy ring
  const v = new Vox();
  for (let a = 0; a < 720; a++) { const t = a / 720 * Math.PI * 2; for (const z of [-6, -5, -4, 4, 5, 6]) v.set(Math.cos(t) * 45, Math.sin(t) * 45, z, a % 5 === 0 ? '#c9bfff' : '#8e80e8'); }
  return v;
}
function nucleolusV() { const v = new Vox(); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -2; z <= 2; z++) if (x * x + y * y + z * z <= 9) v.set(x, y, z, hash3(x, y, z) > 0.5 ? '#9a7cff' : '#7d62f0'); return v; }
// magnifying glass: brass rim + handle
function lensV() {
  const v = new Vox();
  for (let a = 0; a < 1400; a++) { const t = a / 1400 * Math.PI * 2; for (let rr = 55.2; rr <= 59.2; rr += 0.6) for (let z = -2; z <= 3; z++) v.set(Math.cos(t) * rr, Math.sin(t) * rr, z, (rr > 58.3 || z === -2) ? '#a9741a' : (rr < 56 ? '#ffe28a' : (z === 3 ? '#ffdc70' : '#e8b02a'))); }
  const ux = Math.SQRT1_2, uy = -Math.SQRT1_2;
  for (let s = 0; s <= 26; s++) for (let w = -2; w <= 2; w++) for (let z = -1; z <= 2; z++) { const px = ux * (59 + s) - uy * w * 0.9, py = uy * (59 + s) + ux * w * 0.9; const wood = s > 6; v.set(px, py, z, wood ? (w < 0 ? '#7a4726' : (z === 2 ? '#c88a52' : '#a8703c')) : '#e8b02a'); }
  return v;
}
// banded X chromosome (q arms longer than p arms), centred on the centromere
const chromCache = new Map();
function chromGeo(size, col) {
  const key = size + ':' + col; if (chromCache.has(key)) return chromCache.get(key);
  const [c0, c1] = CHROM_COLS[col], L = 4 + size, Lp = Math.round(L * 0.6), v = new Vox();
  const arm = (sx, sy, len) => { for (let s = 1; s <= len; s++) { const x = Math.round(sx * s * 0.55); for (const dx of [-1, 0, 1]) for (const z of [0, 1, 2]) v.set(x + dx, sy * s, z, (Math.floor(s / 2) % 2) ? c1 : c0); } };
  arm(1, 1, Lp); arm(-1, 1, Lp); arm(1, -1, L); arm(-1, -1, L);
  for (const x of [-1, 0, 1]) for (const z of [0, 1, 2]) v.set(x, 0, z, '#3a2270');       // centromere pinch
  v.set(0, 0, 2, '#1c1040');
  const g = mesh(v, { jitter: 0.05, center: [0, -(L - Lp) / 2, 1] }); chromCache.set(key, g); return g;
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(), disp = [];
  const mk = (o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o }); disp.push(m); return m; };
  const solid = mk({ roughness: 0.8 }), brass = mk({ roughness: 0.35, metalness: 0.5 });
  const glass = mk({ roughness: 0.1, transparent: true, opacity: 0.13, depthWrite: false });
  const chromMat = mk({ roughness: 0.55, emissive: 0xffa030, emissiveIntensity: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disp.push(glowMat);
  const vobj = (vox, { mat = solid, cast = false, recv = true, order = 0 } = {}) => { const g = mesh(vox, { jitter: 0.05 }); const grp = new THREE.Group();
    if (g.solid) { disp.push(g.solid); const m = new THREE.Mesh(g.solid, mat); m.castShadow = cast; m.receiveShadow = recv; m.renderOrder = order; grp.add(m); }
    if (g.glow) { disp.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } return grp; };

  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x7a5a9a, 0.8));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.5); key.position.set(-50, 70, 90); key.castShadow = true; key.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -64, right: 64, top: 64, bottom: -64, near: 1, far: 400 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.4; scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fb4ff, 1.1); rim.position.set(70, 30, -60); scene.add(rim);

  const world = new THREE.Group(); world.position.set(0, CY, 0); scene.add(world);
  world.add(vobj(plateV(), { recv: true, cast: false }));
  const nucRim = vobj(nucRimV(), { mat: glass }); world.add(nucRim);
  const cellG = vobj(cellV(), { mat: glass, recv: false, order: 3 }); world.add(cellG);
  const nucleolus = vobj(nucleolusV(), { cast: true }); nucleolus.position.set(0, 0, 1); world.add(nucleolus);
  const lens = vobj(lensV(), { mat: brass, cast: true, order: 4 }); world.add(lens);

  // a tiny human peeking at their own cell (so it reads: a *human* cell)
  const pg = mesh(person({ shirt: '#3b82f6', pants: '#3a3f66' }), { jitter: 0.05, scale: 2.4, center: [1, 0, 0.5] }); disp.push(pg.solid);
  const human = new THREE.Mesh(pg.solid, solid); human.castShadow = true; human.position.set(-54, -CY - 52, 6); world.add(human);
  // chromosome slots (sunflower pack), sizes/colours/spins from hashes so everyone sees the same cell
  const N = CAP, slots = [];
  const NV = Math.min(Math.max(to, 1), CAP);
  for (let i = 0; i < N; i++) {
    const r = SP * Math.sqrt(i + 0.6), a = i * GOLDEN, size = Math.floor(hash3(i, 7, 1) * 4), col = Math.floor(hash3(i, 8, 1) * 5);
    const g = chromGeo(size, col); const grp = new THREE.Group();
    if (g.solid) { const m = new THREE.Mesh(g.solid, chromMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
    grp.visible = false; world.add(grp);
    slots.push({ grp, x: Math.cos(a) * r, y: Math.sin(a) * r, rot: (hash3(i, 9, 1) - 0.5) * 2.6, ph: hash3(i, 10, 1) * 6.28 });
  }
  disp.push(...[...chromCache.values()].flatMap((g) => [g.solid, g.glow].filter(Boolean)));
  // lens glare: two white streaks on the glass that flare when the count lands
  const glareM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, toneMapped: false, depthWrite: false }); disp.push(glareM);
  const glare = new THREE.Group(); world.add(glare); glare.position.set(-27, 27, 9); glare.rotation.z = Math.PI / 4;
  for (const [w, h, ox] of [[3.2, 26, 0], [1.6, 15, 6]]) { const g = new THREE.BoxGeometry(w, h, 0.5); disp.push(g); const m = new THREE.Mesh(g, glareM); m.position.set(ox, 0, 0); m.renderOrder = 6; glare.add(m); }
  // sparks for the landing burst
  const NS = 26, sparkG = new THREE.BoxGeometry(2.8, 2.8, 2.8), sparkM = new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false, transparent: true });
  const sparks = new THREE.InstancedMesh(sparkG, sparkM, NS); sparks.frustumCulled = false; world.add(sparks); disp.push(sparkG, sparkM);
  const dummy = new THREE.Object3D();

  // camera: ortho, straight on with a slight lift
  const aspect = W / H, VW = Math.max(128, 126 * aspect), hh = VW / aspect / 2;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.04, 1).normalize(), tgt = new THREE.Vector3();
  const look = (x, y, zoom) => { tgt.set(x, y, 0); cam.position.copy(tgt).addScaledVector(dir, 800); cam.lookAt(tgt); cam.zoom = zoom; cam.updateProjectionMatrix(); };

  const c1 = to <= 3 ? 1.6 : 2.3;
  const ease = (t) => easeOutCubic(seg(t, C0, c1));
  const birth = (i) => C0 + (c1 - C0) * invOutCubic(Math.min(1, (i + 1) / NV));
  function update(t) {
    t = Math.max(0, t);
    const e = ease(t), count = t >= c1 ? to : Math.round(from + (to - from) * e);
    const fullT = to > 0 ? birth(Math.min(NV, CAP) - 1) : c1;
    const pulse = t > c1 ? Math.exp(-5 * (t - c1)) * Math.sin((t - c1) * 22) : 0;
    for (let i = 0; i < N; i++) {
      const s = slots[i], vis = to > 0 && (i < NV), a = vis ? t - birth(i) : -1;
      if (a < 0) { s.grp.visible = false; continue; }
      s.grp.visible = true; const k = clamp01(a / 0.3), fly = easeOutCubic(k), sc = Math.max(0.01, outBack(clamp01(a / 0.26)));
      s.grp.position.set(s.x * fly, s.y * fly + Math.sin(Math.PI * k) * 7, 2 + 4 * (1 - fly));
      s.grp.rotation.z = s.rot * fly + (1 - fly) * 3.2 * (s.ph > 3 ? 1 : -1) + 0.1 * Math.sin(t * 3.1 + s.ph) * fly;
      s.grp.scale.setScalar(sc * (1 + 0.06 * pulse));
    }
    chromMat.emissiveIntensity = t > c1 ? 0.22 * Math.max(0, Math.exp(-4 * (t - c1))) : 0.12 * Math.max(0, 1 - Math.abs(t - 1.0) * 2) * 0;
    // nucleolus throbs while it spits chromosomes out
    const act = to > 0 && t > C0 && t < c1 ? 1 : 0; nucleolus.scale.setScalar(1 + act * 0.16 * Math.sin(t * 26) + 0.18 * Math.max(0, pulse));
    nucleolus.rotation.z = t * 1.2;
    // cell breathes; settle pop on the lens
    const br = 1 + 0.006 * Math.sin(t * 5); cellG.scale.set(br, 1 / br, 1);
    human.position.y = -CY - 52 + Math.abs(Math.sin(t * 7)) * 0.9 * (t < c1 ? 1 : 0); human.scale.set(1, 1 + 0.04 * Math.max(0, pulse), 1);
    lens.rotation.z = 0.012 * Math.sin(t * 3.4) + 0.02 * Math.max(0, pulse); lens.position.set(0, 0, 0);
    glareM.opacity = 0.22 + 0.1 * Math.sin(t * 2.2) + 0.55 * Math.max(0, Math.exp(-4 * Math.max(0, t - c1)) * (t > c1 ? 1 : 0));
    glare.position.x = -27 + (t > c1 ? 6 * (1 - Math.exp(-5 * (t - c1))) : 0);
    // sparks at the end
    const tp = t - c1;
    for (let i = 0; i < NS; i++) {
      if (tp < 0 || tp > 0.6 || to === 0) { dummy.position.set(0, -9999, 0); dummy.scale.setScalar(0.001); }
      else { const a = i * 0.2513 + hash3(i, 1, 2) * 0.4, sp = 40 + 50 * hash3(i, 2, 2), k = tp / 0.6;
        dummy.position.set(Math.cos(a) * sp * tp * 1.3, Math.sin(a) * sp * tp * 1.3 - 20 * tp * tp, 8); dummy.scale.setScalar(Math.max(0.05, 1 - k)); }
      dummy.rotation.set(0, 0, t * 4 + i); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true; sparkM.opacity = 1;
    look(0, CY + 0.5, 1.0 + 0.03 * smooth(seg(t, 0, c1)) - 0.02 * smooth(seg(t, c1, D)));
    return { count, settle: tp > 0 ? Math.exp(-6 * tp) * Math.sin(tp * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return {
    D, update,
    render: () => renderer.render(scene, cam),
    dispose: () => { scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); }); disp.forEach((d) => d.dispose?.()); chromCache.clear(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
