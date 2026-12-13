// Dec 13 (Kytheros Day 34) Q5 (index 4) answer animation: "Pledge of Allegiance words"
// A big US flag wall with a cream paper in front; the pledge's 31 words (true word lengths, navy and red) drop onto it one per count step.
// The number still runs to the real guess (k/M/B/T); drawn objects are capped at 31. Plays for any guess.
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

const WORDS = [1, 6, 10, 2, 3, 4, 2, 3, 6, 6, 2, 7, 3, 2, 3, 8, 3, 5, 2, 6, 3, 6, 5, 3, 11, 4, 7, 3, 7, 3, 3];
const LAYOUT = (() => { const out = []; let x = 0, row = 0; WORDS.forEach((l) => { const w = Math.max(2, Math.round(l * 0.8)); if (x + w > 46) { x = 0; row++; } out.push({ w, x, row }); x += w + 2; });
  const rw = []; out.forEach((o) => { rw[o.row] = o.x + o.w; }); out.forEach((o) => { o.x0 = o.x - rw[o.row] / 2; }); return out; })();
const ROWS = LAYOUT[LAYOUT.length - 1].row + 1;
const PH = ROWS * 6 + 6, PT = 26 + PH / 2;
const rowY = (r) => Math.round(PT - 6 - r * 6 - 2);
const UW = [...new Set(LAYOUT.map((o) => o.w))].sort((a, b) => a - b);
function set() { const v = new Vox();
  for (let x = -70; x <= 70; x++) for (let z = -16; z <= 40; z++) v.set(x, -1, z, ((Math.floor(x / 8) + Math.floor(z / 8)) & 1) ? '#c8b99a' : '#bfae8c');
  const sh = 57 / 13;
  for (let x = -46; x <= 46; x++) for (let y = 0; y <= 56; y++) { const s = Math.floor((56 - y) / sh); let c = s % 2 === 0 ? '#c0303c' : '#f7f4ee';
    if (x <= -6 && y >= 57 - 7 * sh) { c = '#2b3a8a'; if ((x + 46) % 6 === 3 && (y - 28) % 5 === 0 && x > -46 && y > 28) c = '#ffffff'; if ((x + 46) % 6 === 0 && (y - 30) % 5 === 0 && y > 28) c = '#ffffff'; }
    v.set(x, y, -17, c); v.set(x, y, -16, c); }
  v.box(-29, PT - PH, -10, 29, PT, -9, '#b9a574'); v.box(-28, PT - PH + 1, -8, 28, PT - 1, -8, '#f4ead0');
  LAYOUT.forEach((o) => { const x = Math.round(o.x0); v.box(x, rowY(o.row) + 1, -7, x + o.w - 1, rowY(o.row) + 1, -7, '#dccfa8'); });
  return v; }
function wordBar(w, col) { const v = new Vox(); v.box(0, 0, 0, w - 1, 2, 1, col); return v; }

const CFG = {
  CAP: 31, zoom: 1.3, EL: 0.18, target: [0, 26, 0], ground: set, arc: 7, burstY: 4, sky: '#fff6e6', gnd: '#8a7a5a', keyCol: '#fff6e0',
  pcol: ['#ffffff', '#c0303c', '#2b3a8a', '#f4ead0', '#8fa0e0'],
  variants: UW.flatMap((w) => [() => wordBar(w, '#1b2a6b'), () => wordBar(w, '#b22234')]),
  pick: (i) => UW.indexOf(LAYOUT[i % 31].w) * 2 + (i % 4 === 3 ? 1 : 0),
  slot: (i) => { const o = LAYOUT[i % 31]; return { x: o.x0 + o.w / 2, y: rowY(o.row), z: -6, ry: 0 }; },
  src: (i, s) => ({ x: s.x * 0.5, y: s.y + 24, z: 6 }),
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
