// Dec 5 (Kytheros Day 26) Q6 answer animation: "A million dollars in $100 bills" (How many pounds does $1M in $100 bills weigh?).
// A cream kitchen-style dial scale (brass rim, red needle, tick-only dial, nothing printed that hints at a number) sits under a steel pan.
// Nine bricks of $100 bills (pale green, Ben Franklin oval, mustard strap, paper layers on the edges) drop onto the pan in a pyramid, one per
// ninth of the count; every landing kicks the pan, and the needle sweeps in step with count / guess so it is at full swing at the guess.
// Loose $100 bills flutter down the sides. At the guess: needle overshoot wobble, stack hop, green + gold sparkle burst.
// The nine bricks are a fixed, guess-independent set; the gold counter runs to the real guess (any value, no registry max).
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'LB';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 72, SC = 1.2;

// ---------------- models ----------------
const BRW = 14, BRH = 6, BRD = 6;   // brick: face 14 x 6 voxels (a bill is ~2.35:1), 6 deep of paper
const PAPER = ['#f0f5e4', '#b4d3a3'];
function billFace(v, x0, y0, z, strap = true) {   // a $100 front: pale green, darker border, Franklin oval, "100" marks, mustard strap
  const SK = '#e8b48a', HR = '#f7f7f7', BG = '#4f8449', OV = '#3d6b3a';
  for (let x = 0; x < BRW; x++) for (let y = 0; y < BRH; y++) {
    let c = (x === 0 || x === BRW - 1 || y === 0 || y === BRH - 1) ? '#6f9d63' : '#c3e0b2';
    if (strap && (x === 4 || x === 5)) c = x === 4 ? '#e0a820' : '#c98f12';
    v.set(x0 + x, y0 + y, z, c); }
  const p = (x, y, c) => v.set(x0 + x, y0 + y, z, c);
  // Franklin oval (x 8..12, y 1..4): dark green frame, long white hair, bald crown, face, dark coat
  for (const [x, y] of [[9, 1], [10, 1], [11, 1], [8, 2], [8, 3], [12, 2], [12, 3], [9, 4], [10, 4], [11, 4]]) p(x, y, BG);
  p(9, 2, HR); p(10, 2, '#2f3a55'); p(11, 2, HR); p(9, 3, HR); p(10, 3, SK); p(11, 3, HR); p(10, 4, '#f0c9a4'); p(9, 4, BG); p(11, 4, BG);
  p(9, 1, '#2f3a55'); p(10, 1, '#2f3a55'); p(11, 1, '#2f3a55');
  p(6, 4, OV); p(7, 4, OV); p(6, 1, OV); p(7, 1, OV); p(1, 4, OV);   // corner numerals (tiny)
  p(1, 1, OV); p(1, 2, OV); p(1, 3, OV); p(2, 3, '#7aa56d');
}
function brickVox() { const v = new Vox();
  for (let z = 0; z < BRD - 1; z++) for (let x = 0; x < BRW; x++) for (let y = 0; y < BRH; y++) { let c = PAPER[(z + (x >> 1)) & 1]; if (x === 3 || x === 4) c = x === 3 ? '#e0a820' : '#c98f12'; v.set(x, y, z, c); }
  billFace(v, 0, 0, BRD - 1); return v; }
function looseVox() { const v = new Vox(); billFace(v, 0, 0, 0, false); billFace(v, 0, 0, 1, false); return v; }
function housingVox() { const v = new Vox(); const CREAM = '#efe6d2', CREAMD = '#d9cdb2', BRASS = '#d4a640', BRASSD = '#a67c22';
  const HX = 24, HZ = 9, HY = 18;
  for (let x = -HX; x <= HX; x++) for (let y = 0; y < HY; y++) for (let z = -HZ; z <= HZ; z++) { const ex = Math.abs(x) > HX - 2 && Math.abs(z) > HZ - 2; if (ex) continue;
    v.set(x, y, z, y === 0 ? '#59514a' : (y < 3 ? CREAMD : CREAM)); }
  for (let x = -HX; x <= HX; x++) for (let z = -HZ; z <= HZ; z++) if (!(Math.abs(x) > HX - 2 && Math.abs(z) > HZ - 2)) { v.set(x, HY - 1, z, BRASS); if (Math.abs(x) === HX || Math.abs(z) === HZ) v.set(x, HY - 2, z, BRASSD); }
  // dial on the front (z = HZ + 1): brass ring, white face, tick marks over a 270 degree sweep (no numbers)
  const cx = 0, cy = 9, zz = HZ + 1;
  for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const r = Math.hypot(x, y); if (r > 8.7) continue;
    v.set(cx + x, cy + y, zz, r > 7.4 ? (x + y > 0 ? BRASSD : BRASS) : '#fbfaf4'); }
  for (let i = 0; i <= 18; i++) { const a = (-135 + i * 15) * Math.PI / 180, major = i % 3 === 0; const r0 = major ? 5.0 : 5.9, r1 = 7.0;
    for (let r = r0; r <= r1; r += 0.4) v.set(cx + Math.sin(a) * r, cy + Math.cos(a) * r, zz + 1, i === 0 ? '#e23b2e' : '#2b2f38'); }
  // feet
  for (const fx of [-18, 18]) for (const fz of [-6, 6]) { v.box(fx - 1, -1, fz - 1, fx + 1, -1, fz + 1, '#3b3530'); }
  return v; }
function panVox() { const v = new Vox(); const HX = 23, HZ = 8;
  for (let x = -HX; x <= HX; x++) for (let z = -HZ; z <= HZ; z++) { if (Math.abs(x) > HX - 1 && Math.abs(z) > HZ - 1) continue; const edge = Math.abs(x) === HX || Math.abs(z) === HZ;
    v.set(x, 0, z, edge ? '#aab1be' : (hash3(x, 0, z) > 0.9 ? '#d8dde6' : '#cfd5de')); if (edge) v.set(x, 1, z, '#e3e7ee'); }
  for (let i = -3; i <= 3; i++) v.set(i, -1, 0, '#8e96a4');   // stem
  return v; }
function needleVox() { const v = new Vox(); v.box(0, -3, 0, 1, 6, 0, '#e23b2e'); v.box(0, 3, 1, 0, 6, 1, '#ff8a7a'); v.box(1, -3, 0, 1, 5, 0, '#c92f24'); v.box(-1, -1, 0, 2, 1, 1, '#2b2f38'); return v; }
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const NB = 9, FLY = 0.4, PAN_Y = 18;   // nine bricks (fixed, not tied to the guess)
const ROWS = [3, 3, 2, 1];
const SLOTS = (() => { const s = []; ROWS.forEach((n, r) => { for (let i = 0; i < n; i++) s.push({ x: -(n * BRW) / 2 + BRW / 2 + i * BRW, y: 2 + r * BRH }); }); return s; })();

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const tInv = (lv) => c0 + (c1 - c0) * (0.5 * lv + 0.5 * (1 - Math.pow(1 - lv, 1 / 3)));
  const arr = SLOTS.map((s, k) => { const ta = Math.max(FLY + 0.02, tInv((k + 1) / NB)); return { ...s, k, ta, t0: ta - FLY, dx: (hash3(k, 1, 5) - 0.5) * 8, rz: (hash3(k, 2, 5) - 0.5) * 0.9 }; });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.04, envMapIntensity: 0.6 }); disposables.push(mat);
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, envMapIntensity: 0.9 }); disposables.push(metal);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, m = mat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const me = new THREE.Mesh(g.solid, m); me.castShadow = shadow; me.receiveShadow = recv; grp.add(me); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  const glowTex = gradTex([[0, 0.55], [0.45, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z, op) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: op })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(130, '#3fbf7a', 0, 4, -40, 0.7), halo2 = mkHalo(90, '#ffd23a', 0, 10, -39, 0);

  const rig = new THREE.Group(); scene.add(rig);   // scale + stack
  const rigRot = new THREE.Group(); rig.add(rigRot);
  const housing = objOf(geoOf(housingVox(), { jitter: 0.02, scale: SC, center: [0, 0, 0] }), mat); rigRot.add(housing);
  const panG = new THREE.Group(); panG.position.y = PAN_Y * SC; rigRot.add(panG);
  panG.add(objOf(geoOf(panVox(), { jitter: 0.02, scale: SC, center: [0, 0, 0] }), metal));
  const needle = objOf(geoOf(needleVox(), { jitter: 0, scale: SC, center: [0.5, 0, 0] }), mat, false, false); needle.position.set(0, 9 * SC, (9 + 2.3) * SC); rigRot.add(needle);
  const brickGeo = geoOf(brickVox(), { jitter: 0.035, scale: SC, center: [BRW / 2, 0, BRD / 2] });
  const bricks = arr.map((a) => { const o = new THREE.Mesh(brickGeo.solid, mat); o.castShadow = true; o.receiveShadow = true; o.visible = false; panG.add(o); return o; });
  const looseGeo = geoOf(looseVox(), { jitter: 0.03, scale: SC * 1.15, center: [BRW / 2, BRH / 2, 1] });
  const NL = lite ? 8 : 16;
  const loose = Array.from({ length: NL }, (_, i) => { const o = new THREE.Mesh(looseGeo.solid, mat); o.visible = false; o.castShadow = false; scene.add(o);
    const side = i % 2 ? 1 : -1; return { o, x: side * (35 + hash3(i, 1, 9) * 5), z: 4 + hash3(i, 2, 9) * 8, t0: 0.05 + (i / NL) * 1.9 + hash3(i, 3, 9) * 0.1, sp: 0.9 + hash3(i, 4, 9) * 0.5, ph: hash3(i, 5, 9) * 6.28, sw: 3 + hash3(i, 6, 9) * 3 }; });

  const key = new THREE.DirectionalLight('#fff1d8', 3.0); key.position.set(-40, 70, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight('#c8ffe0', '#3a3a50', 0.95));
  const rim = new THREE.DirectionalLight('#7fffc0', 1.1); rim.position.set(55, 25, -35); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#ffd27a', 0.7); rim2.position.set(-50, -10, 20); scene.add(rim2);

  // ---------- sparkles (overlay) ----------
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NS = lite ? 40 : 80; const burst = mkPoints(NS, 2.4, 1, true);
  const COLS = ['#5bff8f', '#ffd23a', '#b6ffcf', '#ffe98a'];
  const bD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 30, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NP = 14; const pops = mkPoints(NP, 2.4, 0.8);   // dust pops where a brick lands
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(30 * SC, 30 * SC), new THREE.MeshBasicMaterial({ map: glowTex, color: '#fff7c8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); flash.position.set(0, 9 * SC, (9 + 3) * SC); rigRot.add(flash); disposables.push(flash.geometry, flash.material);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.1, 0.34, 1).normalize(); const target = new THREE.Vector3(-2, 20, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const V3 = THREE.Vector3;
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1;
    const kin = smooth(seg(t, 0, 0.3));
    const frac = to > from ? (cntAt(t) - from) / (to - from) : 0;
    // landing kicks (damped pan bounce) and brick drops
    let kick = 0; const dust = [];
    arr.forEach((a, i) => { const o = bricks[i]; const u = (t - a.t0) / FLY; if (u < 0) { o.visible = false; return; } o.visible = true;
      if (u < 1) { const f = 1 - u * u; o.position.set(a.x + a.dx * f, (a.y + 52 * f) * SC, 0); o.rotation.set(0, 0, a.rz * f); o.scale.set(1, 1, 1); }
      else { const tl = t - a.ta; const sq = Math.exp(-11 * tl) * Math.sin(tl * 26); o.position.set(a.x, a.y * SC, 0); o.rotation.set(0, 0, 0); o.scale.set(1 + 0.05 * sq, 1 - 0.12 * sq, 1 + 0.05 * sq);
        kick += Math.exp(-9 * tl) * Math.sin(tl * 24) * 0.55; if (tl < 0.3) dust.push({ a, k: tl / 0.3 }); }
      o.position.x *= SC; });
    const sag = (1.1 * Math.min(1, frac * 1.0) + kick) * SC;
    panG.position.y = PAN_Y * SC - sag; 
    // needle: -135 deg to +135 deg with count / guess; overshoot wobble when it lands
    const wob = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 20) * 0.22 : 0;
    needle.rotation.z = -(-135 + 270 * (0.012 + 0.988 * frac)) * Math.PI / 180 - wob + (1 - kin) * 0.1;
    // rig pose: a gentle sway + hop on the last brick
    const hop = ts > 0 && ts < 0.7 ? Math.sin(Math.min(1, ts / 0.55) * Math.PI) * 4.5 * Math.exp(-1.2 * ts) : 0;
    rig.position.set(lerp(-4, 0, kin), -1 + hop + (1 - kin) * -2, 0); rig.scale.setScalar(lerp(0.92, 1, kin));
    rigRot.rotation.set(0.02 + Math.sin(t * 1.7) * 0.012, -0.34 + 0.05 * Math.sin(t * 1.3) + 0.14 * Math.sin(Math.min(1, Math.max(0, ts) / 0.7) * Math.PI), 0);
    rig.updateMatrixWorld(true);
    // loose bills flutter down the sides
    loose.forEach((l) => { const u = (t - l.t0) * l.sp / 1.3; if (u < 0 || u > 1) { l.o.visible = false; return; }
      l.o.visible = true; const y = lerp(hh * 0.5 + 6, -hh * 0.45 + 10, u); l.o.position.set(l.x + Math.sin(u * l.sw + l.ph) * 3.2, y, l.z);
      l.o.rotation.set(Math.sin(u * 7 + l.ph) * 1.0 + 0.5, Math.sin(u * 3 + l.ph) * 0.8, Math.sin(u * 5 + l.ph) * 0.5); l.o.scale.setScalar(1); });
    // dust pops at landings
    { const p = pops.geometry.attributes.position; for (let i = 0; i < NP; i++) { const d = dust[i >> 1]; if (!d) { p.setXYZ(i, -999, -999, 10); continue; }
        const w = new V3(d.a.x * SC + (i & 1 ? 1 : -1) * (BRW * 0.5 + 2 + 7 * d.k) * SC * 0.6 * 2 * 0.5, (d.a.y + 1) * SC, 6 * SC); panG.localToWorld(w); rigRot.localToWorld; p.setXYZ(i, w.x, w.y + 3 * d.k, 10); } p.needsUpdate = true; pops.material.opacity = 0.55; }
    // finale burst from the dial
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 - 0.02, c1 + 0.85); const cw = rigRot.localToWorld(new V3(0, 22 * SC, 14 * SC));
      bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (4 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && to > from;
        a.setXYZ(i, vis ? cw.x + Math.cos(p.a) * r * 0.95 : -999, vis ? cw.y + Math.sin(p.a) * r * 0.8 - tt * tt * 5 : -999, 11); }); a.needsUpdate = true; burst.material.opacity = 0.95 * (1 - k0); }
    flash.material.opacity = to > from ? 0.5 * Math.exp(-7 * Math.max(0, ts)) * seg(t, c1 - 0.02, c1 + 0.03) : 0;
    halo.material.opacity = 0.7 + 0.15 * lv; halo2.material.opacity = 0.7 * Math.exp(-3 * Math.max(0, ts)) * (to > from ? seg(t, c1 - 0.05, c1 + 0.35) : 0);
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
