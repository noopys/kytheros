// Dec 4 (Kytheros Day 25) Q1 answer animation: "Bitcoin crash" (AI labs told the NSA they found cracks in some encryption; how low did Bitcoin sink?).
// A gold voxel padlock in the upper right cracks open (cyan fracture) and falls apart; a big orange Bitcoin coin (₿ embossed) rolls and drops down a
// staircase of red candlesticks, cracking a little more on every landing, and lands on the bottom candle with a spark burst and a red shock ring.
// The count ticks UP from 0 to the player's guess (ease-out); the staircase is fixed and independent of the guess, so nothing hints at the real number.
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
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, VW = 88;

// ---------------- layout ----------------
const R = 10, NS = 4, PITCH = 2 * Math.PI * R / NS, X0 = -PITCH * NS / 2 + 0;   // coin radius; 4 hops; one full roll across the staircase
const TOP = (k) => 14 - 9 * k;                       // candle top (y) for candle k = 0..4
const CX = (k) => X0 + PITCH * k - 1;
const HOP0 = 0.18;                                   // first hop starts
const IMP = (k) => HOP0 + (TL.c1 - HOP0) * k / NS;   // time coin lands on candle k (k=1..4)

// ---------------- models ----------------
const B_GLYPH = ['.X.X..', 'XXXXX.', 'XX..XX', 'XX..XX', 'XXXXX.', 'XX..XX', 'XX..XX', 'XX..XX', 'XXXXX.', '.X.X..'];
function coinVox() {   // disc in the xy plane, faces +z (front) and -z; centre (0,0)
  const v = new Vox(); const FACE = '#f7931a', RIM = '#ffb84a', RIMD = '#d9780f', EDGE = '#b8620a', RING = '#e58311', GLY = '#fff3cf';
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const r = Math.hypot(x, y); if (r > R + 0.2) continue;
    const rim = r > R - 1.6, ring = r > R - 3.6 && r <= R - 2.6; const nz = hash3(x, y, 3) > 0.9;
    for (let z = -2; z <= 1; z++) { const face = z === 1 || z === -2;
      const c = !face ? (hash3(x, y, z) > 0.7 ? EDGE : '#c96e0c') : rim ? (nz ? RIM : '#ffc15c') : ring ? RING : (hash3(x, y, 9) > 0.93 ? '#ffa238' : FACE);
      if (!face && r < R - 1.2) continue; v.set(x, y, z, c); } }
  for (let r = 0; r < B_GLYPH.length; r++) for (let c = 0; c < 6; c++) if (B_GLYPH[r][c] === 'X') { const x = c - 3 + 0, y = 4 - r; v.set(x, y, 2, GLY, true); v.set(x, y, -3, GLY, true); }
  void RIMD; return v;
}
function crackVox(stage) {  // dark fracture lines on the front face; stages 1..4 add more
  const v = new Vox(); const D = '#4a2200';
  const L = [[[8, 5], [6, 4], [5, 2], [5, -1]], [[-7, 6], [-5, 3], [-6, -1]], [[-1, -9], [1, -7], [0, -6]], [[7, -5], [5, -4], [5, -2]]];   // all kept clear of the B glyph (x -3..2, y -5..4)
  for (let s = 0; s < stage; s++) { const pl = L[s]; for (let i = 0; i < pl.length - 1; i++) v.line([pl[i][0], pl[i][1], 2], [pl[i + 1][0], pl[i + 1][1], 2], D); }
  return v;
}
function candleVox(h, base, edge, top, wick) {  // top face at y=0, body hangs down h, wick above/below
  const v = new Vox();
  for (let x = -6; x <= 6; x++) for (let y = -h; y <= 0; y++) for (let z = -3; z <= 3; z++) { const e = Math.abs(x) === 6 || z === -3 || z === 3 || y === -h; v.set(x, y, z, y === 0 ? top : e ? edge : (hash3(x, y, z) > 0.9 ? top : base)); }
  for (let y = -h - 6; y <= 5; y++) { if (y > -h && y <= 0) continue; v.set(0, y, 0, wick); }
  return v;
}
function lockVox(half) {  // gold padlock (body + shackle), split along a jagged crack. half: 0 left, 1 right
  const v = new Vox(); const jag = (y) => [0, 1, 0, -1, 0, 1, 0][((y % 7) + 7) % 7];
  const put = (x, y, z, c, any) => { if (any ? half === 0 : (x < jag(y) ? 0 : 1) === half) v.set(x, y, z, c); };   // the shackle stays whole on the left half
  for (let x = -8; x <= 8; x++) for (let y = 0; y <= 12; y++) for (let z = -3; z <= 3; z++) { const e = Math.abs(x) === 8 || y === 0 || y === 12 || Math.abs(z) === 3; put(x, y, z, e ? '#d89a16' : (hash3(x, y, z) > 0.88 ? '#ffe27a' : '#f4c542')); }
  for (let x = -6; x <= 6; x++) for (let y = 13; y <= 22; y++) { const r = Math.hypot(x, y - 16), r0 = y > 16 ? r : Math.abs(x); const inRing = y > 16 ? (r <= 6.4 && r >= 3.6) : (Math.abs(x) >= 3.6 && Math.abs(x) <= 6.4);
    void r0; if (inRing) for (let z = -1; z <= 1; z++) put(x, y, z, z === 1 ? '#e8ecf5' : '#aeb5c4', true); }
  for (let y = 4; y <= 8; y++) for (let x = -1; x <= 1; x++) if (!(y > 6 && x !== 0) || y === 8) put(x, y, 4, '#4a3208');
  return v;
}
function lockCrackVox() { const v = new Vox(); const jag = (y) => [0, 1, 0, -1, 0, 1, 0][((y % 7) + 7) % 7]; for (let y = 0; y <= 22; y++) { v.set(jag(y), y, 4, '#8ff4ff', true); v.set(jag(y) - 1, y, 4, '#8ff4ff', true); } return v; }
function bgChart() {   // faint, far candlesticks behind the staircase (green and red), no numbers
  const v = new Vox(); const P = [[-40, 6, 9, 0], [-31, 2, 12, 1], [-22, 12, 8, 0], [-13, 4, 10, 0], [-4, -2, 8, 1], [5, -8, 11, 0], [14, -6, 7, 1], [23, -16, 10, 0], [32, -22, 9, 0], [41, -26, 8, 0]];
  for (const [x, y, h, up] of P) { const col = up ? '#1f6f4c' : '#8a2736', d = up ? '#175a3d' : '#6a1b28';
    for (let i = -2; i <= 2; i++) for (let j = 0; j < h; j++) v.set(x + i, y + j, 0, j === 0 || Math.abs(i) === 2 ? d : col); for (let j = -4; j < h + 4; j++) v.set(x, y + j, 0, d); }
  return v;
}
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.7 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }); disposables.push(solidMat);
  const coinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45 }); disposables.push(coinMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.04, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  // red glow behind the chart
  const glowTex = gradTex([[0, 0.5], [0.45, 0.2], [1, 0]]); disposables.push(glowTex);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff2b3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(10, -14, -40); scene.add(halo); disposables.push(halo.geometry, halo.material);
  const bg = objOf(geoOf(bgChart(), { jitter: 0.03 }), solidMat, false, true); bg.position.set(0, -4, -14); scene.add(bg);
  // staircase of red candlesticks
  const cand = []; for (let k = 0; k <= NS; k++) { const o = objOf(geoOf(candleVox(k === NS ? 22 : 16, '#d92f3b', '#a11a28', '#ff5d62', '#c9333f'), { jitter: 0.03 })); o.position.set(CX(k), TOP(k), 0); scene.add(o); cand.push(o); }
  // coin
  const coinOuter = new THREE.Group(); const coinIn = new THREE.Group(); coinOuter.add(coinIn); scene.add(coinOuter);
  const coin = objOf(geoOf(coinVox(), { jitter: 0.03 }), coinMat); coinIn.add(coin);
  const cracks = [1, 2, 3, 4].map((s) => { const o = objOf(geoOf(crackVox(s), { jitter: 0.01 }), solidMat, false, false); o.visible = false; coinIn.add(o); return o; });
  // padlock halves + fracture glow
  const lockA = objOf(geoOf(lockVox(0), { jitter: 0.04, center: [0, 11, 0] })), lockB = objOf(geoOf(lockVox(1), { jitter: 0.04, center: [0, 11, 0] }));
  const lockG = new THREE.Group(); lockG.add(lockA, lockB); scene.add(lockG);
  const lockFx = objOf(geoOf(lockCrackVox(), { center: [0, 11, 0] }), solidMat, false, false); lockG.add(lockFx);

  scene.add(new THREE.HemisphereLight('#a9bdff', '#4a2024', 1.0));
  const key = new THREE.DirectionalLight('#fff1dc', 3.0); key.position.set(-40, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, -10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff6a55', 0.9); rim.position.set(50, 30, -30); scene.add(rim);

  // ---------- particles ----------
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, additive, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NSP = lite ? 48 : 96; const sparks = mkPoints(NSP, 2.6, 1, true, true); const spD = Array.from({ length: NSP }, (_, i) => ({ k: i % NS + 1, a: (hash3(i, 1, 2) * 0.9 + 0.05) * Math.PI, sp: 14 + hash3(i, 2, 2) * 24, g: hash3(i, 3, 2) }));
  const ND = lite ? 20 : 40; const dust = mkPoints(ND, 4.5, 0.5, false, true); const duD = Array.from({ length: ND }, (_, i) => ({ k: i % NS + 1, s: i % 2 ? 1 : -1, sp: 6 + hash3(i, 1, 4) * 9, up: hash3(i, 2, 4) * 5 }));
  const NL = lite ? 14 : 28; const shards = mkPoints(NL, 2.2, 1, true, true); const shD = Array.from({ length: NL }, (_, i) => ({ a: hash3(i, 1, 6) * 6.28, sp: 6 + hash3(i, 2, 6) * 20 }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: '#ff3b4a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); ov.add(ring); disposables.push(ring.geometry, ring.material);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.1, 0.14, 1).normalize(); const target = new THREE.Vector3();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const tI = (k) => IMP(k) * (c1 / TL.c1) + HOP0 * (1 - c1 / TL.c1);   // landings follow c1 (short guesses finish a little sooner)
  const hopT = (k) => (k === 0 ? HOP0 : tI(k));
  function update(t) {
    const cnt = Math.round(cntAt(t));
    // ---- coin along the staircase: hop k goes from candle k to k+1 ----
    let k = 0; for (let i = 0; i < NS; i++) if (t >= hopT(i)) k = i; const t0 = hopT(k), t1 = tI(k + 1); const f = clamp01((t - t0) / (t1 - t0));
    const done = t >= tI(NS);
    const ya = TOP(k) + R, yb = TOP(k + 1) + R, xa = CX(k), xb = CX(k + 1);
    let x, y;
    if (t < HOP0) { x = xa; y = ya; } else { x = lerp(xa, xb, smooth(Math.min(1, f * 1.04))); y = lerp(ya, yb, f * f) + 5.5 * Math.sin(Math.PI * f) * (1 - f * 0.6); }
    if (done) { x = CX(NS); y = TOP(NS) + R; }
    const roll = -(x - CX(0)) / R + (t < HOP0 ? 0.12 * Math.sin(t / HOP0 * Math.PI * 3) * (1 - t / HOP0) : 0);
    // landing squash/wobble on the most recent landing
    let ls = 99; for (let i = 1; i <= NS; i++) if (t >= tI(i)) ls = t - tI(i);
    const sq = ls < 0.4 ? Math.exp(-13 * ls) * Math.cos(ls * 30) * (ls === t - tI(NS) ? 0.2 : 0.13) : 0;
    coinOuter.position.set(x, y - R * sq, 1); coinOuter.scale.set(1 + sq, 1 - sq, 1); coinIn.rotation.z = roll;
    const nl = [1, 2, 3, 4].filter((i) => t >= tI(i)).length; cracks.forEach((c, i) => { c.visible = nl > i; });
    // ---- padlock: shakes, cyan fracture flashes, halves drop away ----
    const lt = t; const crackT = 0.12, splitT = 0.42;
    const sh = lt < splitT ? (0.35 * Math.sin(lt * 90) * smooth(seg(lt, 0, crackT + 0.05))) : 0;
    lockG.position.set(28 + sh, 17, -6); lockFx.visible = lt > crackT && lt < splitT + 0.12; lockFx.scale.setScalar(1 + 0.04 * Math.sin(lt * 60));
    const sp = Math.max(0, lt - splitT);
    lockA.position.set(-sp * 16, -sp * sp * 150 + sp * 14, 0); lockA.rotation.z = sp * 2.6; lockB.position.set(sp * 18, -sp * sp * 150 + sp * 6, 0); lockB.rotation.z = -sp * 3.2;
    lockG.visible = lockA.position.y > -110;
    // ---- particles ----
    { const a = sparks.geometry.attributes, pos = a.position, col = a.color;
      spD.forEach((p, i) => { const s = t - tI(p.k); const on = s > 0 && s < 0.5 && (p.k === NS || p.g > 0.45); const cx = CX(p.k) + (p.k === NS ? 0 : 0), cy = TOP(p.k) + 1;
        const sc = (p.k === NS ? 1.35 : 0.8); const px = cx + Math.cos(p.a) * p.sp * s * sc * (i % 2 ? 1 : -1), py = cy + Math.sin(p.a) * p.sp * s * sc - 60 * s * s * (0.6 + p.g);
        const k2 = on ? (1 - s / 0.5) ** 1.2 : 0; pos.setXYZ(i, on ? px : -999, on ? py : -999, 12); col.setXYZ(i, 1.0 * k2, (0.72 - 0.35 * s) * k2, 0.18 * k2); }); pos.needsUpdate = true; col.needsUpdate = true; }
    { const a = dust.geometry.attributes, pos = a.position, col = a.color;
      duD.forEach((p, i) => { const s = t - tI(p.k); const on = s > 0 && s < 0.45; const k2 = on ? (1 - s / 0.45) * 0.55 : 0; pos.setXYZ(i, on ? CX(p.k) + p.s * (4 + p.sp * s) : -999, on ? TOP(p.k) + 1.5 + p.up * s * 2 : -999, 11); col.setXYZ(i, 0.95 * k2, 0.55 * k2, 0.55 * k2); }); pos.needsUpdate = true; col.needsUpdate = true; }
    { const a = shards.geometry.attributes, pos = a.position, col = a.color; const s = lt - splitT;
      shD.forEach((p, i) => { const on = s > 0 && s < 0.5; const k2 = on ? (1 - s / 0.5) : 0; pos.setXYZ(i, on ? 28 + Math.cos(p.a) * p.sp * s : -999, on ? 17 + 11 + Math.sin(p.a) * p.sp * s - 20 * s * s : -999, 12); col.setXYZ(i, 0.55 * k2, 0.95 * k2, 1.0 * k2); }); pos.needsUpdate = true; col.needsUpdate = true; }
    { const s = t - tI(NS); const on = s > 0 && s < 0.6; ring.visible = on; if (on) { ring.position.set(CX(NS), TOP(NS) + 1, 9); ring.scale.set(4 + s * 70, (4 + s * 70) * 0.28, 1); ring.material.opacity = (1 - s / 0.6) * 0.9; } }
    halo.material.opacity = 0.85 + 0.15 * Math.sin(t * 3) + (t >= tI(NS) ? 0.35 * Math.exp(-6 * (t - tI(NS))) : 0);
    target.set(0, -2, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.94 + 0.04 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix();
    const ts = t - c1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
