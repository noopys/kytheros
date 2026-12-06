// Dec 7 (Kytheros Day 28) Q4 answer animation: "God's number" (What is the fewest moves guaranteed to solve any scrambled Rubik's Cube,
// counting a half-turn as one move?)
// A classic Rubik's Cube (black plastic, white/yellow/red/orange/blue/green stickers) sits scrambled on a speedcuber's mat on a wooden desk
// under a warm lamp. Every count step is one real face turn (quarter or half turn, layers really rotate); the turns come fast at first like a
// speedcuber, then slow down, and the last turn solves the cube exactly when the count reaches the guess (turns capped at 20 for big guesses;
// the scramble is built backwards from the turn list so it always ends solved; the gold count still runs to the real guess). At the guess the
// solved cube hops, spins a victory turn, the stickers flash and a gold sparkle burst fires. Nothing on screen depends on the real answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, rng, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'MOVES';
export const UNIT1 = 'MOVE';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.2, outStart: 3.22 };
const MAXN = 1e15, VW = 74, CAP = 20;

// sticker colours (standard scheme: white opposite yellow, red opposite orange, blue opposite green)
const COL = { px: '#c8102e', nx: '#ff6a13', py: '#f4f4f4', ny: '#ffd500', pz: '#00a651', nz: '#0046ad' };
const S = 9;   // voxels per cubie edge

// ---------------- models ----------------
function cubieVox(cx, cy, cz) { const v = new Vox(); const h = (S - 1) / 2;
  for (let x = -h; x <= h; x++) for (let y = -h; y <= h; y++) for (let z = -h; z <= h; z++) { if (Math.abs(x) < h && Math.abs(y) < h && Math.abs(z) < h) continue; const c = (Math.abs(x) === h && Math.abs(y) === h) || (Math.abs(y) === h && Math.abs(z) === h) || (Math.abs(x) === h && Math.abs(z) === h); v.set(x, y, z, c ? '#151515' : '#1d1d1f'); }
  const st = (axis, sgn, col) => { for (let a = -h + 1; a <= h - 1; a++) for (let b = -h + 1; b <= h - 1; b++) { if (Math.abs(a) === h - 1 && Math.abs(b) === h - 1) continue; const p = [0, 0, 0]; p[axis] = sgn * h; p[(axis + 1) % 3] = a; p[(axis + 2) % 3] = b; v.set(p[0], p[1], p[2], col); } };
  if (cx === 1) st(0, 1, COL.px); if (cx === -1) st(0, -1, COL.nx); if (cy === 1) st(1, 1, COL.py); if (cy === -1) st(1, -1, COL.ny); if (cz === 1) st(2, 1, COL.pz); if (cz === -1) st(2, -1, COL.nz);
  return v; }
function deskVox() { const v = new Vox();
  for (let x = -46; x <= 46; x++) for (let z = -40; z <= 70; z++) { const plank = Math.floor((z + 100) / 9); const grain = hash3(Math.floor(x / 5) + plank * 7, 1, plank); const seam = (z + 100) % 9 === 0; v.set(x, 0, z, seam ? '#6a3f22' : grain > 0.6 ? '#b07440' : grain > 0.3 ? '#a26a3a' : '#9a6234'); }
  // speedcube mat (dark blue felt with a lighter border)
  for (let x = -20; x <= 20; x++) for (let z = -14; z <= 20; z++) { const b = Math.abs(x) >= 19 || z <= -13 || z >= 19; v.set(x, 1, z, b ? '#3b5bd6' : (hash3(x, 2, z) > 0.8 ? '#24326e' : '#1f2b60')); }
  return v; }
// speedcube timer (black base, two blue hand pads, a small glowing display) for a sense of place
function timerVox() { const v = new Vox(); for (let x = -12; x <= 12; x++) for (let z = -5; z <= 5; z++) { if (Math.abs(x) === 12 && Math.abs(z) === 5) continue; v.set(x, 0, z, '#1e2028'); v.set(x, 1, z, '#2a2d38'); }
  for (const sx of [-1, 1]) for (let x = 3; x <= 11; x++) for (let z = -4; z <= 4; z++) if (Math.hypot((x - 7) / 4.4, z / 4.2) <= 1) v.set(sx * x, 2, z, Math.hypot((x - 7) / 4.4, z / 4.2) > 0.75 ? '#1d4fb8' : '#2f6fe0');
  v.box(-2, 2, -3, 2, 5, -2, '#16181f'); for (let x = -1; x <= 1; x++) v.set(x, 4, -1, '#ff4040', true); v.set(-1, 3, -1, '#ff4040', true); v.set(1, 3, -1, '#ff4040', true);
  return v; }
function cupVox() { const v = new Vox(); for (let y = 0; y <= 9; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, z); if (d > 3.3 || (d < 2.3 && y > 0)) continue; v.set(x, y, z, y % 3 === 0 ? '#c94a4a' : '#e05c5c'); }
  for (const [x, z, h, c] of [[-1, 0, 16, '#f2c230'], [1, 1, 14, '#3b8de0'], [0, -1, 15, '#f2c230']]) { v.box(x, 2, z, x, h, z, c); v.set(x, h + 1, z, '#f2b8a0'); } return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NM = Math.min(CAP, Math.max(0, to - from));
  const tInv = (lv) => c0 + (c1 - c0) * (1 - Math.pow(1 - lv, 1 / 3));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.6 }); disposables.push(mat);
  const cubeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 0.9 }); disposables.push(cubeMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.03, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = true; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#ffdca0', 0, 30, -50); halo.material.opacity = 0.55;
  const winHalo = mkHalo(90, '#fff2c0', 0, 24, -30); winHalo.material.opacity = 0;

  // set
  const desk = obj(deskVox(), mat, { cast: false, sky: 0.3 }); desk.position.set(0, -1, 0); scene.add(desk);
  const timer = obj(timerVox(), mat); timer.position.set(-22, 0, 25); timer.rotation.y = 0.35; scene.add(timer);
  const cup = obj(cupVox(), mat); cup.position.set(29, 0, -10); scene.add(cup);

  // cube: 26 visible cubies in a group; each has an integer slot + orientation quaternion
  const SC = 1.05; const cubeRoot = new THREE.Group(); scene.add(cubeRoot); const cube = new THREE.Group(); cube.scale.setScalar(SC); cubeRoot.add(cube);
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { if (!x && !y && !z) continue; const g = geo(cubieVox(x, y, z), { jitter: 0.02, aoStrength: 0.6 });
    const m = new THREE.Mesh(g.solid, cubeMat); m.castShadow = true; m.receiveShadow = true; cube.add(m); cubies.push({ m, p0: new THREE.Vector3(x, y, z), q0: new THREE.Quaternion(), p: new THREE.Vector3(), q: new THREE.Quaternion() }); }
  // the turn list (deterministic per guess), no two turns in a row on the same axis
  const R = rng(1337 + (NM * 7919) % 100003); const moves = []; let lastAx = -1;
  for (let i = 0; i < NM; i++) { let a; do { a = Math.floor(R() * 3); } while (a === lastAx); lastAx = a; const layer = R() < 0.5 ? -1 : 1; const q = R() < 0.25 ? 2 : (R() < 0.5 ? 1 : -1); moves.push({ a, layer, q, t0: tInv(i / NM), t1: tInv((i + 1) / NM) }); }
  const qTmp = new THREE.Quaternion(); const vTmp = new THREE.Vector3();
  const apply = (mv, frac) => { const ang = (mv.q === 2 ? Math.PI : mv.q * Math.PI / 2) * frac; qTmp.setFromAxisAngle(AX[mv.a], ang);
    for (const c of cubies) { if (Math.round(c.p.getComponent(mv.a)) !== mv.layer) continue; c.p.applyQuaternion(qTmp); c.q.premultiply(qTmp); if (frac === 1 || frac === -1) { c.p.set(Math.round(c.p.x), Math.round(c.p.y), Math.round(c.p.z)); } } };
  // start state = solved with the inverse turns applied in reverse order
  for (const c of cubies) { c.p.copy(c.p0); c.q.identity(); }
  for (let i = moves.length - 1; i >= 0; i--) apply(moves[i], -1);
  for (const c of cubies) { c.p0.copy(c.p); c.q0.copy(c.q); }

  // light
  scene.add(new THREE.HemisphereLight('#fff4e0', '#6a4a30', 0.8));
  const key = new THREE.DirectionalLight('#fff0d6', 2.7); key.position.set(-50, 80, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -40, near: 1, far: 360 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffd6a0', 1.3); rim.position.set(60, 40, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a8c0ff', 0.6); fill.position.set(50, 10, 60); scene.add(fill);

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NS = lite ? 40 : 80; const burst = mkPoints(NS, 2.4, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a', COL.px, COL.pz, COL.nz, COL.ny];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 16 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % COLS.length]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NW = lite ? 8 : 16; const whoosh = mkPoints(NW, 1.3, 0.6);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.04, 0.36, 1).normalize(); const target = new THREE.Vector3(0, 19, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const any = to > from; const HALF = 1.5 * S * SC;   // cube half-size in world units
  const view = new THREE.Euler(0.0, -0.62, 0, 'YXZ');

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3));
    // replay the turns up to time t (cheap: <= 20 turns x 26 cubies)
    for (const c of cubies) { c.p.copy(c.p0); c.q.copy(c.q0); }
    let cur = null, curK = 0, lastEnd = -9;
    for (const mv of moves) { if (t >= mv.t1) { apply(mv, 1); lastEnd = mv.t1; continue; } if (t > mv.t0) { const d = mv.t1 - mv.t0; const k = clamp01((t - mv.t0) / Math.max(0.06, d)); cur = mv; curK = easeOutCubic(k); apply(mv, curK); } break; }
    for (const c of cubies) { c.m.position.copy(c.p).multiplyScalar(S); c.m.quaternion.copy(c.q); }
    // whole cube: sits on the mat, a small nudge with every turn; at the guess it hops and spins a victory turn
    const nudge = lastEnd > 0 ? Math.exp(-14 * Math.max(0, t - lastEnd)) : 0;
    const hopK = any ? seg(t, c1 + 0.08, c1 + 0.7) : 0; const hop = Math.sin(hopK * Math.PI) * 10;
    const land = any && ts > 0.7 ? Math.exp(-9 * (ts - 0.7)) * Math.sin((ts - 0.7) * 30) * 0.05 : 0;
    cubeRoot.position.set(0, HALF + 1 + hop - 6 * (1 - kin) - nudge * 0.4, 6);
    cubeRoot.scale.set(1 + land * 0.5 + nudge * 0.015, 1 - land - nudge * 0.02, 1 + land * 0.5 + nudge * 0.015);
    cubeRoot.rotation.set(0, -0.62 + smooth(hopK) * Math.PI * 2 + Math.sin(t * 1.3) * 0.03, 0); cube.rotation.set(cur ? 0.012 * Math.sin(t * 60) : 0, 0, 0);
    // sticker flash on the solve
    const fl = any ? Math.exp(-5 * Math.max(0, ts - 0.05)) * seg(t, c1, c1 + 0.06) : 0; cubeMat.emissive.setScalar(0.1 * fl); winHalo.material.opacity = 0.6 * fl;
    // little motion streaks off the turning layer
    { const a = whoosh.geometry.attributes.position; for (let i = 0; i < NW; i++) { if (!cur || curK > 0.85) { a.setXYZ(i, -999, -999, 0); continue; } const an = (i / NW) * 6.283 + t * 8; const r = HALF * 1.2 + (i % 3);
        const y0 = cur.a === 1 ? cubeRoot.position.y + cur.layer * S * SC : cubeRoot.position.y + Math.sin(an) * r * 0.6; a.setXYZ(i, Math.cos(an) * r, y0, 10); } a.needsUpdate = true; whoosh.material.opacity = 0.35; }
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.5, c1 + 1.15) : 0; sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (10 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1;
      a.setXYZ(i, vis ? Math.cos(p.a) * r * 0.95 : -999, vis ? cubeRoot.position.y + Math.sin(p.a) * r * 0.85 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo.material.opacity = 0.5 + 0.12 * lv;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.96 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); scene.environment = null; composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
