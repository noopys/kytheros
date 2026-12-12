// Dec 12 (Kytheros Day 33) Q6 (index 5) answer animation: "Game of Thrones episodes" (Game of Thrones episodes across eight seasons)
// A torch-lit stone hall with the Iron Throne's fan of swords at the back. One sword drops point-down into the floor per count step, 10 across (drawn swords capped at 40).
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
export const UNIT = 'EPISODES';
export const UNIT1 = 'EPISODE';


const ROWS = [14, 8, 2, -4].map((z, i) => ({ z, y: i * 2 }));
function hall() { const v = new Vox();
  for (let x = -70; x <= 70; x++) for (let z = -33; z <= 40; z++) { let c = ((Math.floor(x / 8) + Math.floor(z / 8)) & 1) ? '#2b2f3a' : '#323744'; if (x % 8 === 0 || z % 8 === 0) c = '#1d2029'; if (Math.abs(x) <= 6 && z > -22) c = '#7a1620'; v.set(x, -1, z, c); }
  ROWS.forEach((r) => { if (r.y > 0) for (let x = -34; x <= 34; x++) for (let z = r.z - 3; z <= r.z + 3; z++) for (let y = 0; y < r.y; y++) v.set(x, y, z, y === r.y - 1 ? (Math.abs(x) <= 6 ? '#7a1620' : '#3c4150') : '#2a2e3a'); });
  for (let x = -46; x <= 46; x++) for (let y = 0; y <= 64; y++) { let c = ((x + (y >> 3)) & 7) < 7 && y % 8 !== 7 ? '#222733' : '#171b24'; if (hash3(x, y, 2) < 0.05) c = '#2a3040'; v.set(x, y, -35, c); v.set(x, y, -34, c); }
  for (const tx of [-38, -22, 22, 38]) { v.box(tx, 14, -33, tx, 26, -33, '#4a3322'); v.box(tx - 1, 27, -33, tx + 1, 30, -33, '#ff9a2e', true); v.box(tx, 31, -33, tx, 32, -33, '#ffd77a', true); }
  v.box(-14, 0, -30, 14, 2, -18, '#3a404d'); v.box(-11, 3, -29, 11, 5, -20, '#454c5a'); v.box(-7, 6, -28, 7, 10, -22, '#59616e'); v.box(-6, 11, -28, 6, 14, -26, '#59616e'); v.box(-8, 6, -28, -7, 15, -22, '#6a7380'); v.box(7, 6, -28, 8, 15, -22, '#6a7380');
  for (let k = 0; k < 26; k++) { const a = (-72 + 144 * k / 25) * Math.PI / 180; const len = 24 + Math.round(hash3(k, 4, 4) * 14); const x0 = Math.round(-9 + 18 * k / 25), y0 = 12; const col = ['#a6afbb', '#7e8794', '#c4ccd6', '#5d6674'][k % 4];
    const ex = x0 + Math.round(Math.sin(a) * len * 0.95), ey = y0 + Math.round(Math.cos(a) * len);
    v.line([x0, y0, -27], [ex, ey, -27], col); v.line([x0, y0, -26], [ex, ey, -26], col); }
  return v; }
function sword(k) { const v = new Vox(); const G = ['#c9a227', '#9aa3b0', '#5a3b22'][k];
  v.box(1, 1, 0, 2, 11, 1, '#b9c2cf'); v.box(1, 1, 1, 1, 11, 1, '#8d97a6'); v.set(1, 0, 0, '#b9c2cf');
  v.box(-1, 12, 0, 4, 12, 1, G); v.box(1, 13, 0, 2, 15, 1, '#4a3322'); v.box(1, 16, 0, 2, 16, 1, G);
  return v; }

const CFG = {
  CAP: 40, zoom: 1.15, EL: 0.4, target: [0, 22, 0], ground: hall, arc: 10, burstY: 12, sky: '#9fb4d8', gnd: '#3a2a22', keyCol: '#ffe3c0', pcol: ['#ffffff', '#ffb347', '#c4ccd6', '#ffd77a', '#ff7a2e'],
  variants: [0, 1, 2].map((k) => () => sword(k)), pick: (i) => i % 3,
  slot: (i) => { const r = Math.floor(i / 10), c = i % 10; return { x: (c - 4.5) * 6.6, y: ROWS[r].y, z: ROWS[r].z, ry: 0 }; },
  src: (i, s) => ({ x: s.x, y: s.y + 28, z: s.z }),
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
