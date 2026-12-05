// Dec 2 (Kytheros Day 23) Q5 answer animation: "Denali rope team" (How tall is Denali, North America's highest peak, in feet?).
// Night on Denali: a moonlit rope team of three in big parkas (red, teal, orange) hauls up the West Buttress toward the twin summits
// (higher South summit, lower North summit right behind it) under green aurora curtains and the Big Dipper; a high camp tent glows on
// a shoulder. The count is altitude in feet; when it lands on the guess the leader tops out, plants the Alaska flag (Big Dipper and North
// Star on blue) and the team raises ice axes. Altitude is relative to the guess (the top is always the guess), so nothing hints at the
// real height. Count UP from 0; plays for any guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const UNIT = 'FEET';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.6, outStart: 3.22 };
const MAXN = 1e15, VW = 88;
const SUM = new THREE.Vector3(14, 22, 0);           // South summit in world units
// ridge height relative to the summit at world-x offset dx: long West Buttress left, saddle + lower North summit right
const RP = [[0, 0], [5, -5], [13, -18], [19, -16], [25, -8.5], [30, -9], [40, -30], [62, -58], [80, -86]];
const ridge = (dx) => { if (dx <= 0) { const u = -dx; return -(0.34 * u + 0.0072 * u * u) + 1.1 * Math.sin(u * 0.33) * clamp01(u / 10) * clamp01((60 - u) / 20); }
  let i = 0; while (i < RP.length - 2 && dx > RP[i + 1][0]) i++; const [x0, y0] = RP[i], [x1, y1] = RP[i + 1]; return y0 + (y1 - y0) * smooth(clamp01((dx - x0) / (x1 - x0))); };

// ---------------- models ----------------
function mountainVox() {     // voxels are 2 world units; summit at voxel (0, 0)
  const v = new Vox();
  for (let xv = -70; xv <= 42; xv++) { const top = Math.floor(ridge(xv * 2) / 2); const bot = Math.min(top - 8, -80);
    const slope = Math.abs(Math.floor(ridge(xv * 2 + 2) / 2) - Math.floor(ridge(xv * 2 - 2) / 2));
    for (let yv = top; yv >= bot; yv--) { const depth = top - yv; const wy = yv * 2;
      // big readable faces: snow with a soft altitude gradient, a few thin rock ribs near the surface, no blocky recesses
      const streak = (xv + yv) % 15 < 1 && hash3(xv >> 2, yv >> 3, 11) > 0.5;
      const rib = streak && depth > 0 && depth < 5 && slope >= 1 && wy < -6;
      const band = hash3(xv >> 1, yv >> 1, 2); const alt = clamp01(1 + wy / 150);
      const snowC = alt > 0.7 ? (band > 0.6 ? '#eef3ff' : '#e2eafb') : alt > 0.4 ? (band > 0.6 ? '#dbe5f8' : '#cfdcf4') : (band > 0.6 ? '#c6d4f0' : '#b8c8ea');
      const c = depth === 0 ? '#f6f9ff' : rib ? (hash3(xv, yv, 3) > 0.6 ? '#6a6f86' : '#7a7f96') : snowC;
      const zmin = depth <= 2 ? -6 : 1; for (let zv = zmin; zv <= 3; zv++) v.set(xv, yv, zv, depth === 0 && zv < 3 && zv > -6 ? '#f2f6ff' : c); } }
  return v;
}
function peakVox(h, w, seed, rock, snow) { const v = new Vox(); for (let x = -w; x <= w; x++) { const top = Math.round(h * (1 - Math.abs(x) / w) ** 1.1 + 0.8 * Math.sin(x * 0.35 + seed)); for (let y = -70; y <= top; y++) v.set(x, y, 0, y > top - 3 - (hash3(x, y, seed) > 0.5 ? 2 : 0) || y > h * 0.55 ? snow : rock); } return v; }
function climberVox(parka) {   // faces +x, feet at y = 0
  const v = new Vox(); const [A, B] = parka; const FUR = '#e8e2d6';
  v.box(0, 3, -1, 2, 8, 1, A); v.box(0, 5, -1, 2, 5, 1, B);                                  // down parka with a contrast band
  v.box(-3, 3, -1, -1, 9, 1, '#2f3548'); v.box(-3, 10, -1, -2, 10, 0, '#c8ccd4'); v.box(-4, 4, -1, -4, 8, 1, '#ff8a1f');   // big pack + rolled pad
  v.box(0, 9, -1, 2, 11, 1, '#f0b98a'); v.box(2, 10, -1, 3, 10, 1, '#262b3a'); v.box(2, 9, 0, 3, 9, 0, '#3a4256');         // face, goggles, buff
  v.box(-1, 12, -1, 2, 12, 1, A); v.box(-1, 9, -1, -1, 11, 1, FUR); v.box(0, 11, -1, 3, 11, -1, FUR); v.box(0, 11, 1, 3, 11, 1, FUR); v.box(3, 9, -1, 3, 11, -1, FUR); v.box(3, 9, 1, 3, 11, 1, FUR);    // hood with fur ruff
  v.set(3, 12, 0, '#fff7c0', true); v.set(2, 12, 0, '#fff7c0', true);                        // headlamp
  v.box(3, 7, 1, 4, 7, 1, A);
  return v;
}
function legVox(c) { const v = new Vox(); v.box(0, -3, 0, 1, 0, 0, c); v.box(0, -4, 0, 2, -4, 0, '#1a1a22'); v.set(0, -5, 0, '#9aa0aa'); v.set(2, -5, 0, '#9aa0aa'); return v; }
function axeVox() { const v = new Vox(); v.box(0, -5, 0, 0, 3, 0, '#3a3e4a'); v.box(-2, 3, 0, 2, 3, 0, '#c8ccd4'); v.set(-2, 2, 0, '#c8ccd4'); return v; }
function alaskaFlagVox() { const v = new Vox(); v.box(0, -16, 0, 0, 0, 0, '#c8ccd4'); const B = '#0b2f84', G = '#ffd23a';
  for (let x = 1; x <= 12; x++) for (let y = -8; y <= 0; y++) v.set(x, y, 0, B);
  [[2, -6], [3, -4], [4, -3], [6, -3], [8, -2], [8, 0], [10, 0]].forEach(([x, y]) => v.set(x, y - 0, 1, G, true));   // Big Dipper (approx.)
  v.set(10, -7, 1, G, true); v.set(11, -7, 1, G, true); v.set(10, -6, 1, G, true); v.set(11, -6, 1, G, true);       // North Star (bigger)
  return v; }
function tentVox() { const v = new Vox(); for (let x = -4; x <= 4; x++) { const h = 4 - Math.abs(x); for (let y = 0; y <= h; y++) for (let z = -2; z <= 2; z++) v.set(x, y, z, y === h ? '#2f6ee0' : '#1f4aa8'); } v.box(-1, 0, 2, 1, 2, 2, '#ffe9a0', true); return v; }

const gradTex = (stops, size = 256) => { const d = new Uint8Array(size * 4); for (let i = 0; i < size; i++) { const u = 1 - i / (size - 1); let a = stops[0], b = stops.at(-1); for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
  const k = (u - a[0]) / (b[0] - a[0] || 1); const c = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k).convertLinearToSRGB(); d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, size); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t; };

const PARKAS = [['#d8322c', '#ffcf3a'], ['#16a8a0', '#f4f1e6'], ['#ff8a1f', '#2a3a6a']];   // leader red, teal, orange
const GAP = [0, 11.5, 23];

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.6 : TL.c1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const progAt = (t) => to > from ? 1 - (1 - smooth(seg(t, c0 - 0.2, c1))) ** 1.6 : seg(t, c0, c1);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.28; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }); disposables.push(solidMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.05, ...o }); disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = solidMat, shadow = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };

  const hh = VW / aspect / 2;
  // night sky
  const bgTex = gradTex([[0, '#050a22'], [0.45, '#0c1a4a'], [0.8, '#1b3a7a'], [1, '#2c5a92']]); disposables.push(bgTex);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(520, 440), new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false, depthWrite: false })); bg.position.set(0, 0, -240); scene.add(bg); disposables.push(bg.geometry, bg.material);
  // aurora curtains: additive ribbons whose vertices ripple
  const AUR = [{ y: 34, z: -200, h: 34, ph: 0, c: ['#38ff9a', '#1fd2b0', '#6a4cff'] }, { y: 26, z: -210, h: 40, ph: 2.1, c: ['#7dff7a', '#25c8a8', '#a24cff'] }, { y: 44, z: -190, h: 26, ph: 4.0, c: ['#2dffb0', '#1a9ad0', '#5a3cd8'] }];
  const NX = lite ? 28 : 48, ROWS = 4;
  const aur = AUR.map((a, ai) => { const g = new THREE.BufferGeometry(); const pos = new Float32Array((NX + 1) * ROWS * 3), col = new Float32Array((NX + 1) * ROWS * 4), idx = [];
    for (let r = 0; r < ROWS; r++) for (let i = 0; i <= NX; i++) { const o = (r * (NX + 1) + i) * 4; const k = r / (ROWS - 1); const c = new THREE.Color(k < 0.5 ? a.c[0] : a.c[1]).lerp(new THREE.Color(k < 0.5 ? a.c[1] : a.c[2]), (k % 0.5) * 2 * (k >= 0.5 ? 1 : 1)); const al = [0.0, 0.5, 0.32, 0][r] * (0.6 + 0.4 * Math.sin(i * 0.7 + ai)); col.set([c.r, c.g, c.b, al], o); }
    for (let r = 0; r < ROWS - 1; r++) for (let i = 0; i < NX; i++) { const p = r * (NX + 1) + i; idx.push(p, p + 1, p + NX + 1, p + 1, p + NX + 2, p + NX + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); disposables.push(g, m.material); return { m, a, pos }; });
  // far Alaska Range (Foraker / Hunter) and low cloud
  const peaks = [[70, 130, 3, -70, -10, '#1c2548', '#5a72ae'], [44, 100, 7, 78, -6, '#1a2244', '#566ca8'], [34, 90, 11, -130, -14, '#202a52', '#6379b4'], [30, 80, 5, 140, -12, '#202a52', '#6379b4']].map(([h, w, sd, x, y, r, s]) => { const p = objOf(geoOf(peakVox(h, w, sd, r, s), { jitter: 0.04 }), solidMat, false); p.position.set(x, y, -120); scene.add(p); return { p, x, y }; });
  // the mountain
  const mtn = objOf(geoOf(mountainVox(), { jitter: 0.05, scale: 2 })); mtn.position.copy(SUM).add(new THREE.Vector3(0, 0, -4)); scene.add(mtn);
  const ridgeY = (x) => SUM.y + ridge(x - SUM.x) + 1;
  // high camp tents on shoulders
  const tents = [-22, -38].map((dx, i) => { const t = objOf(geoOf(tentVox(), { jitter: 0.04 })); const x = SUM.x + dx; t.position.set(x, ridgeY(x) - 0.2, 4.2); t.scale.setScalar(1.4); t.rotation.z = Math.atan((ridgeY(x + 1) - ridgeY(x - 1)) / 2) * 0.9; scene.add(t); return t; });
  // fixed rope / wands along the route
  const wandMat = new THREE.MeshBasicMaterial({ color: '#ff5a2a' }); disposables.push(wandMat);
  const wands = []; for (let i = 0; i < 9; i++) { const x = SUM.x - 6 - i * 5.6; const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 0.4), new THREE.MeshStandardMaterial({ color: '#3a3e4a' })); w.position.set(x, ridgeY(x) + 1.6, 3.6); const f = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.2), wandMat); f.position.set(0.9, 1.2, 0); w.add(f); wands.push(w); scene.add(w); disposables.push(w.geometry, w.material); }
  disposables.push(new THREE.BoxGeometry(1, 1, 1)); wands.forEach((w) => disposables.push(w.children[0].geometry));
  // rope team
  const team = PARKAS.map((pk, i) => { const body = objOf(geoOf(climberVox(pk), { jitter: 0.04 })); const legA = objOf(geoOf(legVox(i === 0 ? '#1a1f33' : '#262c44'))), legB = objOf(geoOf(legVox(i === 0 ? '#1a1f33' : '#262c44'))); const axe = objOf(geoOf(axeVox()));
    const g = new THREE.Group(); legA.position.set(0.5, 3, 0.6); legB.position.set(0.5, 3, -0.6); axe.position.set(5, 6, 1.4); g.add(body, legA, legB, axe); g.scale.setScalar(1.45); scene.add(g); return { g, legA, legB, axe }; });
  const ropeMat = new THREE.MeshBasicMaterial({ color: '#e8b04a' }); disposables.push(ropeMat);
  const ropes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 0.22), ropeMat); scene.add(m); disposables.push(m.geometry); return m; });
  const flag = objOf(geoOf(alaskaFlagVox(), { jitter: 0.03 })); flag.scale.setScalar(1.35); scene.add(flag);

  // ---------- light: moon key, cool fill ----------
  scene.add(new THREE.HemisphereLight('#7f9be0', '#1c2448', 1.05));
  const key = new THREE.DirectionalLight('#cfdcff', 3.0); key.position.set(-50, 80, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#58ffb0', 0.7); rim.position.set(40, 40, -30); scene.add(rim);   // aurora bounce

  // ---------- overlay: summit plume, drifting snow, stars ----------
  const pxPerUnit = CH / (VW / aspect);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(gTex);
  const mkPoints = (n, size, color, opacity, target = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, toneMapped: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; target.add(p); disposables.push(g, m); return p; };
  const NP = lite ? 60 : 110; const plume = mkPoints(NP, 3.2, '#dfe9ff', 0.24, scene); const plD = Array.from({ length: NP }, (_, i) => ({ ph: hash3(i, 1, 3), dy: (hash3(i, 2, 3) - 0.5), sp: 0.6 + hash3(i, 3, 3) * 0.6 }));
  const NS = lite ? 36 : 64; const snow = mkPoints(NS, 1.1, '#ffffff', 0.8, ov); const snD = Array.from({ length: NS }, (_, i) => ({ x: hash3(i, 1, 4) * 140, y: (hash3(i, 2, 4) - 0.5) * 120, sp: 0.7 + hash3(i, 3, 4) * 0.8, ph: hash3(i, 4, 4) * 6.28 }));
  const NST = lite ? 40 : 80; const stars = mkPoints(NST, 1.0, '#ffffff', 0.9, scene); const stD = Array.from({ length: NST }, (_, i) => ({ x: (hash3(i, 1, 9) - 0.5) * 240, y: hash3(i, 2, 9) * 100 - 10, ph: hash3(i, 3, 9) * 6.28 }));
  // lamp glows (headlamps + tent)
  const lampsP = mkPoints(4, 7, '#fff2b0', 0.55, scene);

  // ---------- camera: rises with the team ----------
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.12, 0.2, 1).normalize(); const target = new THREE.Vector3();
  const X0 = SUM.x - 50, X1 = SUM.x - 2.5;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.45; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const flagUp = new THREE.Vector3(); const A = new THREE.Vector3(), B = new THREE.Vector3();
  function update(t) {
    const cf = cntAt(t), cnt = Math.round(cf), pr = progAt(t); const ts = t - c1;
    const lx = X0 + (X1 - X0) * pr; const walk = pr < 0.999 ? t * 8.5 : 0;
    const top = pr >= 0.999; const raise = to > 0 ? smooth(seg(t, c1 + 0.12, c1 + 0.5)) : 0;
    const lamp = lampsP.geometry.attributes.position;
    team.forEach((m, i) => { const x = Math.min(lx - GAP[i] * (1 - 0.0), SUM.x - 2.5 - GAP[i] * 0.0 - (i ? GAP[i] : 0)); const px = i === 0 ? lx : lx - GAP[i]; const y = ridgeY(px); const slope = ridgeY(px + 0.5) - ridgeY(px - 0.5);
      const ph = walk + i * 1.7; const stepB = top ? 0 : Math.abs(Math.sin(ph)) * 0.5;
      m.g.position.set(px, y + stepB * 0.4, 1.5); m.g.rotation.z = Math.atan(slope) * 0.3 + (top ? 0 : 0.1);
      m.legA.rotation.z = 0.5 * Math.sin(ph); m.legB.rotation.z = -0.5 * Math.sin(ph);
      m.axe.rotation.z = !top ? -0.6 + 0.4 * Math.sin(ph * 0.5) : -0.6 + 0.8 * raise; m.axe.position.set(5 - 0.5 * raise, 6 + 5.5 * raise, 1.4);
      lamp.setXYZ(i, px + 6, y + 21, 3); void x; });
    lamp.setXYZ(3, tents[0].position.x, tents[0].position.y + 3, 4); lamp.needsUpdate = true;
    // rope between the climbers
    for (let r = 0; r < 2; r++) { A.copy(team[r].g.position).add(new THREE.Vector3(-4, 9.5, 0.5)); B.copy(team[r + 1].g.position).add(new THREE.Vector3(5.5, 11, 0.5)); const d = A.clone().sub(B); ropes[r].position.copy(A).add(B).multiplyScalar(0.5); ropes[r].position.y -= 0.8; ropes[r].scale.x = d.length(); ropes[r].rotation.z = Math.atan2(d.y, d.x); }
    // summit: plant the Alaska flag
    const plant = to > 0 ? seg(t, c1, c1 + 0.35) : 0;
    { const kk = smooth(plant), lp = team[0].g.position;   // carried on the leader's pack, then raised and planted on the summit
      flagUp.set(lp.x - 3 + (SUM.x + 1.6 - (lp.x - 3)) * kk, lp.y + 25 + (SUM.y + 1 + 16 * 1.35 - (lp.y + 25)) * kk + Math.sin(kk * Math.PI) * 3, 4.5);
      flag.position.copy(flagUp); flag.scale.setScalar(0.62 + 0.73 * kk); flag.rotation.z = (1 - kk) * 0.18; flag.rotation.y = (0.12 + 0.1 * kk) * Math.sin(t * 7); }
    // camera follow (rise), slight push-in at the summit
    const cy = ridgeY(lx); target.set(lx + 13, cy + 13, 0); cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.78 + 0.05 * smooth(seg(t, c1 - 0.6, TL.D)); cam.updateProjectionMatrix();
    // far layers parallax with the camera
    peaks.forEach((p) => { p.p.position.set(p.x + target.x * 0.8, p.y - 30 + target.y * 0.85, -120); });
    bg.position.set(target.x * 0.98, target.y * 0.9 + 6, -240);
    aur.forEach(({ m, a, pos }, ai) => { const cx0 = target.x * 0.9 + 24, cy0 = a.y - 56 + target.y * 0.9; const sw = 1 + 0.12 * Math.sin(t * 0.9 + a.ph);
      for (let r = 0; r < ROWS; r++) for (let i = 0; i <= NX; i++) { const u = i / NX; const x = cx0 + (u - 0.5) * 300; const wob = Math.sin(u * 9 + t * 1.3 + a.ph) * 4 + Math.sin(u * 23 - t * 2.1) * 1.4; const y = cy0 + wob + (r / (ROWS - 1)) * a.h * (0.7 + 0.3 * Math.sin(u * 14 + t * 1.7 + a.ph)) * sw; pos.set([x, y, a.z], (r * (NX + 1) + i) * 3); }
      m.geometry.attributes.position.needsUpdate = true; });
    { const a = stars.geometry.attributes.position; stD.forEach((s, i) => a.setXYZ(i, target.x * 0.97 + s.x, target.y * 0.9 - 46 + s.y, -230 + 0.01 * Math.sin(t * 3 + s.ph))); a.needsUpdate = true; stars.material.opacity = 0.9; }
    // plume streams off the summit to the right
    { const a = plume.geometry.attributes.position; plD.forEach((p, i) => { const f = (p.ph + t * 0.35 * p.sp) % 1; a.setXYZ(i, SUM.x + 2 + f * 60, SUM.y + 12 - f * 6 + p.dy * (2 + f * 14) + Math.sin(t * 2 + i) * 0.8, -2 + p.dy * 6); }); a.needsUpdate = true; plume.material.opacity = 0.24 + 0.3 * Math.exp(-9 * Math.max(0, t - c1)) * (t >= c1 ? 1 : 0); }
    { const a = snow.geometry.attributes.position; snD.forEach((s, i) => { const x = target.x + ((((s.x + t * 40 * s.sp) % 140) + 140) % 140) - 70; a.setXYZ(i, x, target.y + s.y + Math.sin(t * 3 + s.ph) * 2, 10); }); a.needsUpdate = true; }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
