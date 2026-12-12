// Dec 12 (Kytheros Day 33) Q1 (index 0) answer animation: "Rap God words" (Eminem's Rap God word count)
// A dark stage with a hooded rapper at a mic. Speech bubbles fly out of the mic and settle in rows on stage risers, 7 across (drawn bubbles capped at 28).
// The number still runs to the real guess (k/M/B/T); drawn objects are capped. Plays for any guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Qa']]; let i = n >= 1e15 ? 3 : n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0, k = n / U[i][0], r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
  if (r >= 1000 && i < 3) { i++; r = 1; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, PI = Math.PI;

// 3x5 pixel font (rows joined by '/'), drawn on the front (+z) face
const F3 = { A: '.#./#.#/###/#.#/#.#', B: '##./#.#/##./#.#/##.', C: '.##/#../#../#../.##', D: '##./#.#/#.#/#.#/##.', E: '###/#../##./#../###', F: '###/#../##./#../#..', G: '.##/#../#.#/#.#/.##', H: '#.#/#.#/###/#.#/#.#', I: '###/.#./.#./.#./###', L: '#../#../#../#../###', M: '#.#/###/###/#.#/#.#', N: '##./#.#/#.#/#.#/#.#', O: '###/#.#/#.#/#.#/###', P: '###/#.#/###/#../#..', Q: '###/#.#/#.#/###/..#', R: '##./#.#/##./#.#/#.#', S: '.##/#../.#./..#/##.', T: '###/.#./.#./.#./.#.', U: '#.#/#.#/#.#/#.#/###', V: '#.#/#.#/#.#/#.#/.#.', W: '#.#/#.#/###/###/#.#', 1: '.#./##./.#./.#./###', 2: '##./..#/.#./#../###', 3: '##./..#/.#./..#/##.', 4: '#.#/#.#/###/..#/..#', 5: '###/#../##./..#/##.', 6: '.##/#../###/#.#/###', 7: '###/..#/.#./.#./.#.' };
function text(v, str, x, y, z, col) { let cx = x; for (const ch of str) { const g = F3[ch]; if (g) g.split('/').forEach((r, ri) => { for (let i = 0; i < 3; i++) if (r[i] === '#') v.set(cx + i, y - ri, z, col); }); cx += 4; } return v; }
function bounds(v) { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const o of v.m.values()) { a = [Math.min(a[0], o.x), Math.min(a[1], o.y), Math.min(a[2], o.z)]; b = [Math.max(b[0], o.x), Math.max(b[1], o.y), Math.max(b[2], o.z)]; } return { a, b }; }
export const UNIT = 'WORDS';
export const UNIT1 = 'WORD';


const ROWS = [{ z: 10, y: 0 }, { z: 4, y: 3 }, { z: -2, y: 6 }, { z: -8, y: 9 }];
function stage() { const v = new Vox();
  for (let x = -70; x <= 70; x++) for (let z = -16; z <= 30; z++) { let c = '#26222f'; if (x % 7 === 0) c = '#1f1b28'; if (hash3(x, 2, z) < 0.04) c = '#2e2939'; v.set(x, -1, z, c); }
  ROWS.forEach((r) => { if (r.y > 0) for (let x = -27; x <= 27; x++) for (let z = r.z - 3; z <= r.z + 3; z++) for (let y = 0; y < r.y; y++) v.set(x, y, z, y === r.y - 1 ? (z === r.z + 3 ? '#8a6cff' : '#4a4268') : '#352f4d'); });
  for (let x = -46; x <= 46; x++) for (let y = 0; y <= 58; y++) { const d = Math.hypot(x, y - 20); let c = d < 22 ? '#3b2a66' : d < 34 ? '#2a1d4d' : '#1a1030'; if (hash3(x, y, 8) < 0.02) c = '#4a3a80'; v.set(x, y, -17, c); v.set(x, y, -16, c); }
  for (const sx of [-40, 36]) { v.box(sx, 0, -15, sx + 7, 26, -10, '#15151a'); for (const cy of [6, 17]) { for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 5) v.set(sx + 4 + dx, cy + dy, -9, '#3d3d4a'); v.set(sx + 4, cy, -9, '#6a6a7a'); } }
  const px = -39, pz = 8;
  v.box(px + 1, 0, pz, px + 3, 1, pz + 2, '#f2f2f0'); v.box(px + 5, 0, pz, px + 7, 1, pz + 2, '#f2f2f0');
  v.box(px + 1, 2, pz, px + 3, 11, pz + 1, '#2f4a7a'); v.box(px + 5, 2, pz, px + 7, 11, pz + 1, '#2f4a7a');
  v.box(px, 12, pz - 1, px + 8, 22, pz + 2, '#8a8f99'); v.box(px - 2, 13, pz, px - 1, 21, pz + 1, '#7d828c'); v.box(px + 9, 13, pz, px + 10, 21, pz + 1, '#7d828c');
  v.box(px + 3, 12, pz + 3, px + 5, 14, pz + 3, '#6f747e');
  v.box(px - 1, 23, pz - 1, px + 9, 32, pz + 3, '#7a7f89');
  v.box(px + 1, 23, pz + 3, px + 7, 30, pz + 3, '#f0c9a0'); v.set(px + 2, 27, pz + 4, '#2b2b33'); v.set(px + 6, 27, pz + 4, '#2b2b33'); v.box(px + 3, 24, pz + 4, px + 5, 24, pz + 4, '#d9a07a'); v.box(px + 1, 30, pz + 3, px + 7, 30, pz + 4, '#f2e6a0');
  v.box(-31, 0, 9, -29, 0, 11, '#2a2a33'); v.box(-30, 1, 10, -30, 24, 10, '#c4c4cc'); v.box(-31, 25, 10, -29, 28, 11, '#2a2a33'); v.box(-31, 29, 10, -29, 30, 11, '#d0d0d8');
  return v; }
function bubble(k) { const v = new Vox(); const C = ['#ffffff', '#ffe14d', '#7be0ff', '#ff9ad5'][k];
  v.box(0, 2, 0, 7, 8, 1, C); for (const [cx, cy] of [[0, 2], [7, 2], [0, 8], [7, 8]]) { v.set(cx, cy, 0, null); v.set(cx, cy, 1, null); }
  v.box(1, 0, 0, 2, 1, 1, C); v.set(1, 1, 0, C);
  v.box(1, 7, 2, 5, 7, 2, '#2b2b33'); v.box(1, 5, 2, 6, 5, 2, '#2b2b33'); v.box(1, 3, 2, 3, 3, 2, '#2b2b33');
  return v; }

const CFG = {
  CAP: 28, zoom: 1.12, EL: 0.4, target: [0, 24, 0], ground: stage, arc: 10, burstY: 12, sky: '#b9a6ff', gnd: '#2a1c4a', keyCol: '#ffe8f6',
  pcol: ['#ffffff', '#c9b8ff', '#ffe14d', '#7be0ff', '#ff9ad5'],
  variants: [0, 1, 2, 3].map((k) => () => bubble(k)), pick: (i) => i,
  slot: (i) => { const r = Math.floor(i / 7), c = i % 7; return { x: (c - 3) * 7.6, y: ROWS[r].y, z: ROWS[r].z, ry: 0 }; },
  src: () => ({ x: -30, y: 28, z: 11 }),
};

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 10, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = 0;
  const C = CFG; const { c0, c1 } = TL; const P = 1.9;
  const lvAt = (t) => 1 - (1 - seg(t, c0, c1)) ** P;
  const tOfLv = (lv) => c0 + (1 - (1 - clamp01(lv)) ** (1 / P)) * (c1 - c0);
  const N = Math.min(to, C.CAP);                                 // objects drawn (the number still counts to the real guess)
  const FLY = 0.4;
  const tLand = (i) => tOfLv((i + 1) / N);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, envMapIntensity: 0.4 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); const g = solid || new THREE.BufferGeometry(); g.userData.glow = glow; return g; };
  const add = (parent, g, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); if (g.userData.glow) m.add(new THREE.Mesh(g.userData.glow, glowMat)); return m; };

  const halfW = Math.max(44, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const EL = C.EL ?? 0.5; const dir = new THREE.Vector3(0, Math.sin(EL), Math.cos(EL)).normalize();
  const target = new THREE.Vector3(...C.target);
  cam.zoom = C.zoom; cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);

  const world = new THREE.Group(); scene.add(world);
  if (C.ground) add(world, geoOf(C.ground(), { jitter: 0.025 }), { cast: false, recv: true });
  const hero = C.setup ? C.setup({ THREE, world, add, geoOf }) || {} : {};

  // the counted objects: one per count step (capped), each a variant mesh; they fly from the hero prop to their slot
  const variants = C.variants.map((mk) => { const v = mk(); const { a, b } = bounds(v); return geoOf(v, { center: [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2] }); });
  const items = Array.from({ length: N }, (_, i) => { const m = new THREE.Mesh(variants[C.pick(i) % variants.length], mat); m.castShadow = true; m.receiveShadow = true; m.visible = false; world.add(m); return m; });
  const slots = Array.from({ length: N }, (_, i) => C.slot(i, N)); const srcs = Array.from({ length: N }, (_, i) => C.src(i, slots[i]));

  scene.add(new THREE.HemisphereLight(C.sky ?? '#ffe6c4', C.gnd ?? '#6a4528', 0.8));
  const key = new THREE.DirectionalLight(C.keyCol ?? '#fff1d8', 2.3); key.position.set(-50, 90, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -90, right: 90, top: 120, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9fc0ff', 0.7); rim.position.set(50, 40, -70); scene.add(rim);

  // gold sparkle burst at the guess (3D points)
  const sprTex = (() => { const m = 32, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const al = Math.max(0, 1 - r) ** 1.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * al); } const tx = new THREE.DataTexture(d, m, m); tx.needsUpdate = true; return tx; })();
  const NP = lite ? 26 : 44; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NP * 3), 3));
  const pm = new THREE.PointsMaterial({ size: 1.7 * CH / (2 * halfH) * C.zoom, sizeAttenuation: false, map: sprTex, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  const parts = new THREE.Points(pg, pm); parts.frustumCulled = false; scene.add(parts); disposables.push(pg, pm, sprTex);
  const PCOL = C.pcol || ['#ffe08a', '#fff3c4', '#ffd23f', '#ffffff', '#ffc857'];
  const pD = Array.from({ length: NP }, (_, i) => ({ a: PI * (0.12 + 0.76 * hash3(i, 1, 7)) + (hash3(i, 5, 7) < 0.5 ? 0 : PI), sp: 14 + hash3(i, 2, 7) * 26, ph: hash3(i, 3, 7), c: new THREE.Color(PCOL[i % 5]) }));
  { const ca = pg.attributes.color; pD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.0, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.3; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    const lv = lvAt(t); const cnt = t >= c1 ? to : Math.min(to, Math.floor(to * lv + 1e-9));
    const fin = t - c1; let last = -1;
    for (let i = 0; i < N; i++) {
      const tl = tLand(i), m = items[i], s = slots[i];
      if (t >= tl) { last = i; const u = t - tl; let y = s.y + (u < 0.2 ? Math.sin(PI * u / 0.2) * 0.45 * Math.exp(-u * 7) : 0);
        if (fin > 0) { const w = fin - i * 0.018; if (w > 0 && w < 0.3) y += Math.sin(PI * w / 0.3) * 1.3; }
        if (C.bob) y += Math.abs(Math.sin(t * 11 + i * 1.7)) * 0.35;
        m.position.set(s.x, y, s.z); m.rotation.set(0, s.ry || 0, 0); m.scale.setScalar(1); m.visible = true; }
      else if (t >= tl - FLY) { const e = smooth((t - (tl - FLY)) / FLY), a = srcs[i];
        m.position.set(lerp(a.x, s.x, e), lerp(a.y, s.y, e) + Math.sin(PI * e) * (C.arc ?? 8), lerp(a.z, s.z, e)); m.rotation.set(0, (s.ry || 0) + (1 - e) * 2.2, 0); m.scale.setScalar(lerp(0.35, 1, e)); m.visible = true; }
      else m.visible = false;
    }
    const since = last >= 0 ? t - tLand(last) : 9;
    if (hero.tick) hero.tick(t, { lv, fin, cnt, last, since, N });
    // sparkle burst from the last object at the guess
    { const a = pg.attributes.position; const k0 = fin > 0 ? clamp01(fin / 0.95) : 0; const on = k0 > 0 && k0 < 1; const s = N ? slots[N - 1] : { x: 0, y: 0, z: 0 }; const hh = C.burstY ?? 8;
      pD.forEach((p, i) => { const tt = k0 * (0.5 + p.ph * 0.5); const r = p.sp * tt; a.setXYZ(i, on ? s.x + Math.cos(p.a) * r * 1.2 : -9999, on ? s.y + hh + Math.abs(Math.sin(p.a)) * r * 0.8 - tt * tt * 22 : -9999, on ? s.z + 6 : 0); });
      a.needsUpdate = true; pm.opacity = 0.95 * (1 - k0 ** 3); }
    return { count: cnt, settle: fin > 0 ? Math.exp(-6 * fin) * Math.sin(fin * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
