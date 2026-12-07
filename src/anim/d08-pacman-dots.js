// Dec 8 (Kytheros Day 29) Q3 answer animation: "Pac-Man dots" (How many dots, including the four power pellets, must Pac-Man eat to clear a maze?).
// A glowing blue arcade maze (rounded neon walls, ghost house with the pink door) seen from a tilted overhead camera. Pac-Man chomps around the
// corridor loop with Blinky, Pinky, Inky and Clyde on his heels; one peach dot is eaten per count step (path shaped by the guess only, at most 36 drawn;
// the counter still runs to the real guess). Mid-run he gulps a big power pellet: the ghosts turn blue and flee. At the guess the maze flashes white
// (the "level clear" blink), Pac-Man hops around to face the camera with his mouth wide, and a golden sparkle burst fires. Nothing depends on the real answer.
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
const easeOut = (k) => 1 - (1 - k) ** 1.8;
export const UNIT = 'DOTS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.3, outStart: 3.22 };
const MAXN = 1e15, VW = 78, CAP = 24;

// ---------------- maze layout (x right, z toward camera; voxel units) ----------------
const OX = 34, OZ = 35, IX = 14, IZ = 14, WT = 2, WH = 4;          // outer / inner-block half sizes, wall thickness + height
const PX = 23, PZ = 23;                                              // corridor centre-line rectangle
const PTS = [[0, PZ], [-PX, PZ], [-PX, -PZ], [PX, -PZ], [PX, PZ], [0, PZ]];
const SEGL = PTS.slice(1).map((p, i) => Math.hypot(p[0] - PTS[i][0], p[1] - PTS[i][1])); const L = SEGL.reduce((a, b) => a + b, 0), SP = L * 0.8 / CAP;
function pathAt(s) { s = ((s % L) + L) % L; for (let i = 0; i < SEGL.length; i++) { if (s <= SEGL[i] || i === SEGL.length - 1) { const k = s / SEGL[i], a = PTS[i], b = PTS[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } s -= SEGL[i]; } return PTS[0]; }
function posAt(s, soft = 2.4) { const a = pathAt(s - soft), b = pathAt(s), c = pathAt(s + soft); return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; }
const headAt = (s, dirn = 1) => { const a = pathAt(s - 2.2), b = pathAt(s + 2.2); return Math.atan2(-(b[1] - a[1]) * dirn, (b[0] - a[0]) * dirn); };
const lerpAng = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

// rounded rectangle test
const inRR = (x, z, hx, hz, r) => { const ax = Math.abs(x) - (hx - r), az = Math.abs(z) - (hz - r); if (Math.abs(x) > hx || Math.abs(z) > hz) return false; return ax <= 0 || az <= 0 || ax * ax + az * az <= r * r; };

// ---------------- models ----------------
function mazeVox() { const v = new Vox(); const SIDE = '#1228d6', TOP = '#4a6bff', SIDE2 = '#1a36f0';
  for (let x = -OX - 1; x <= OX + 1; x++) for (let z = -OZ - 1; z <= OZ + 1; z++) {
    const ring = inRR(x, z, OX, OZ, 7) && !inRR(x, z, OX - WT, OZ - WT, 5.5);
    const inner = inRR(x, z, IX, IZ, 5) && !inRR(x, z, IX - WT, IZ - WT, 3.5);
    const house = inRR(x, z, 8, 4, 2) && !inRR(x, z, 8 - WT, 4 - WT, 1) && !(z <= -2 && z >= -4 && Math.abs(x) <= 2);   // ghost house, door gap at the back
    if (!(ring || inner || house)) continue;
    for (let y = 0; y < WH; y++) v.set(x, y, z, y === WH - 1 ? TOP : (y === 0 ? SIDE : (hash3(x, y, z) > 0.5 ? SIDE2 : SIDE))); }
  return v; }
function floorVox() { const v = new Vox();
  for (let x = -OX - 7; x <= OX + 7; x++) for (let z = -OZ - 7; z <= OZ + 7; z++) { const edge = Math.abs(x) >= OX + 7 || Math.abs(z) >= OZ + 7; const chk = ((Math.floor(x / 4) + Math.floor(z / 4)) & 1) ? '#0b1030' : '#070a22';
    v.set(x, -1, z, edge ? '#1a2468' : chk); v.set(x, -2, z, '#0a0e2c'); v.set(x, -3, z, '#141b52'); }
  // pink ghost-house door and little cherry on the inner block's front lip
  for (let x = -2; x <= 2; x++) { v.set(x, 0, -3, '#ff9ad2'); v.set(x, 1, -3, '#ff9ad2'); }
  // cherry between the ghost house and the inner front wall (decoration, floor level)
  return v; }
// Pac-Man: voxel sphere with a wedge mouth (+x forward); open = wedge half-angle (rad)
function pacVox(open) { const v = new Vox(), R = 6.2, ta = Math.tan(open);
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x + 0, y, z); if (r > R) continue; if (open > 0.01 && x > -1 && Math.abs(y) < (x + 1) * ta) continue;
    const mouthEdge = open > 0.01 && x > -1 && Math.abs(y) < (x + 1) * ta + 1.4; const h = hash3(x, y, z);
    v.set(x, y, z, mouthEdge ? '#ff9f0a' : y > 2 ? (h > 0.8 ? '#ffe83a' : '#ffd800') : y < -3 ? '#f0a800' : '#ffc800'); }
  for (const sg of [-1, 1]) for (const [ex, ey] of [[2, 3], [3, 3], [2, 4], [3, 4]]) { let zf = null; for (let z = 7; z >= 0; z--) if (v.has(ex, ey, sg * z)) { zf = z; break; } if (zf == null) continue;
    for (let d = 0; d < 2; d++) v.set(ex, ey, sg * (zf - d), '#14102b'); }
  return v; }
function ghostVox(color, scared, face = 1) { const v = new Vox(), R = 5.4; const body = scared ? '#2438ff' : color, body2 = scared ? '#1a28d8' : null;
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) for (let y = 0; y <= 11; y++) { const r = Math.hypot(x, z); let ok;
    if (y <= 5) ok = r <= R; else ok = Math.hypot(r, y - 5.5) <= R + 0.2; if (!ok) continue;
    if (y === 0 && Math.floor((x + 12) / 2) % 2 === 0) continue; if (y === 1 && Math.floor((x + 13) / 2) % 4 === 0 && false) continue;
    v.set(x, y, z, (body2 && hash3(x, y, z) > 0.8) ? body2 : body); }
  const front = (y, z) => { for (let x = 7; x >= -7; x--) if (v.has(x, y, z)) return x; return null; };
  if (!scared) for (const zc of [-2.5, 2.5]) for (let dz = -1; dz <= 1; dz++) for (let y = 6; y <= 9; y++) { const z = Math.round(zc) + dz; const f = front(y, z); if (f == null) continue;
    if (Math.abs(dz) === 1 && (y === 6 || y === 9)) continue; v.set(f, y, z, '#ffffff'); v.set(f - 1, y, z, '#ffffff'); if (dz >= 0 && y <= 8 && y >= 7 && !(dz === 1 && zc < 0 && false)) v.set(f, y, z, '#2a3cff'); }
  else { for (const zc of [-2, 2]) for (let y = 7; y <= 8; y++) { const f = front(y, zc); if (f != null) v.set(f, y, zc, '#ffe0c8'); }
    for (let z = -4; z <= 4; z++) { const y = 4 + (Math.abs(z) % 2 === 0 ? 0 : 1) - 0; const f = front(y > 5 ? 5 : y, z); if (f != null) v.set(f, y > 5 ? 5 : y, z, '#ffe0c8'); } }
  return v; }
const GHOSTS = [{ c: '#ff1f1f', gap: 14, lat: 0 }, { c: '#ffa6dc', gap: 26, lat: 3.4 }, { c: '#19e6ff', gap: 38, lat: -3.4 }, { c: '#ffae3a', gap: 50, lat: 2.4 }];
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const { c0 } = TL; const c1 = to <= 3 ? 1.5 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? easeOut(seg(t, c0, c1)) : 0; const cntAt = (t) => from + (to - from) * lvAt(t);
  const NN = Math.min(CAP, Math.max(0, to - from)); const Lp = NN * SP;
  const kp = NN >= 5 ? Math.floor(NN * 0.55) : -1;                   // index of the power pellet

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.3; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.02, envMapIntensity: 0.6 }); disposables.push(mat);
  const toyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, envMapIntensity: 0.55 }); disposables.push(toyMat);
  const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1, envMapIntensity: 0.7, emissive: new THREE.Color('#0c1cff'), emissiveIntensity: 0.3 }); disposables.push(wallMat);
  const basic = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(basic);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const mk = (geo, m = mat, cast = true, recv = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const hh = VW / aspect / 2;
  const glowTex = gradTex([[0, 0.6], [0.45, 0.24], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, color, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };

  // maze + floor
  const floor = mk(geoOf(floorVox(), { jitter: 0.02 }).solid, mat, false, true); scene.add(floor);
  const maze = mk(geoOf(mazeVox(), { jitter: 0.02, aoStrength: 0.9 }).solid, wallMat, true, true); scene.add(maze);
  // dots
  const dotGeo = geoOf((() => { const d = new Vox(); d.box(0, 0, 0, 1, 1, 1, '#ffd9b0', true); return d; })(), { jitter: 0, center: [0.5, 0.5, 0.5] }).glow;
  const pelGeo = geoOf((() => { const d = new Vox(); for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) if (Math.hypot(x - 2, y - 2, z - 2) < 2.7) d.set(x, y, z, '#ffe9c4', true); return d; })(), { jitter: 0, center: [2, 2, 2] }).glow;
  const dots = Array.from({ length: NN }, (_, k) => { const s = (k + 1) * SP, [x, z] = pathAt(s); const big = k === kp; const m = new THREE.Mesh(big ? pelGeo : dotGeo, basic); m.position.set(x, big ? 3.2 : 2.2, z); scene.add(m); return { m, s, k, big, lv: (k + 1) / NN }; });
  // pac-man (three mouth poses) and ghosts
  const pac = new THREE.Group(); scene.add(pac); const tilt = new THREE.Group(); pac.add(tilt);
  const pacMeshes = [0, 0.36, 0.62, 0.82].map((o) => { const m = mk(geoOf(pacVox(o), { jitter: 0.03, aoStrength: 0.7 }).solid, toyMat, true, false); tilt.add(m); return m; });
  const ghosts = GHOSTS.map((g) => { const grp = new THREE.Group(); const a = mk(geoOf(ghostVox(g.c, false), { jitter: 0.03, aoStrength: 0.7 }).solid, toyMat, true, false), b = mk(geoOf(ghostVox(g.c, true), { jitter: 0.03, aoStrength: 0.7 }).solid, toyMat, true, false); grp.add(a, b); scene.add(grp); return { grp, a, b, gap: g.gap, lat: g.lat }; });
  // light
  scene.add(new THREE.HemisphereLight('#b8c8ff', '#10163c', 0.45));
  const key = new THREE.DirectionalLight('#fff0dc', 1.25); key.position.set(-35, 90, 55); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 50, bottom: -50, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#7a8cff', 1.4); rim.position.set(50, 30, -45); scene.add(rim);
  const fill = new THREE.DirectionalLight('#ffc27a', 0.3); fill.position.set(40, 20, 60); scene.add(fill);
  const pacLight = new THREE.PointLight('#ffe040', 0, 60, 1.6); scene.add(pacLight);
  const halo = mkHalo(36, '#ffe14a', 0, 7, 0); halo.material.opacity = 0;

  // sparkles (overlay)
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true); const COLS = ['#ffe21f', '#fff3b0', '#ffffff', '#ffb14a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 12 + hash3(i, 2, 21) * 26, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }
  const NA = lite ? 12 : 24; const chips = mkPoints(NA, 1.6, 0.95);

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.78, 0.62).normalize(); const target = new THREE.Vector3(0, 0, -8);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const sAt = (t) => Lp * lvAt(t); const tp = kp >= 0 ? (() => { let a = c0, b = c1; const want = (kp + 1) / NN; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (lvAt(m) < want) a = m; else b = m; } return b; })() : 1e9;
  const tmp = new THREE.Vector3(), tgt = new THREE.Vector3(); const wallCol = new THREE.Color(), blue = new THREE.Color('#0c1cff'), white = new THREE.Color('#ffffff');
  let lastYaw = Math.PI;
  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const kin = smooth(seg(t, 0, 0.3)); const s = sAt(t);
    // pac-man: runs the loop, chomps; at the guess hops around to face the camera
    const [px, pz] = posAt(s); const yawRun = headAt(s + 0.01); const faceK = any ? smooth(seg(t, c1 + 0.05, c1 + 0.45)) : 0; const yaw = lerpAng(yawRun, 0.0, faceK);
    const hopK = any ? seg(t, c1 + 0.05, c1 + 0.65) : 0; const hop = Math.sin(hopK * Math.PI) * 7; const bob = Math.abs(Math.sin(t * 20)) * 0.5 * (t > c0 && t < c1 ? 1 : 0);
    const land = any && ts > 0.65 ? Math.exp(-9 * (ts - 0.65)) * Math.sin((ts - 0.65) * 30) * 0.08 : 0;
    pac.position.set(px, 8.4 + hop + bob - 10 * (1 - kin), pz); pac.rotation.set(0, yaw, 0); tilt.rotation.x = -0.7 * faceK; { const ps = 1.34; pac.scale.set(ps * (1 - land * 0.6), ps * (1 + land), ps * (1 - land * 0.6)); }
    const ph = faceK > 0.15 ? ((ts > 0.55 && ts < 0.68) ? 0 : 2) : [1, 2, 1, 0][Math.floor(t * 9) % 4]; pacMeshes.forEach((m, i) => { m.visible = i === ph; });
    pacLight.position.set(px, 12, pz + 4); pacLight.intensity = 30 * kin;
    const zk = any ? smooth(seg(t, c1 + 0.1, c1 + 0.75)) : 0; tgt.set(lerp(0, px, zk), 0, lerp(-8, pz - 17, zk)); cam.position.copy(tgt).addScaledVector(dir, 700); cam.lookAt(tgt); cam.zoom = 1 + 0.02 * smooth(seg(t, 0, TL.D)) + 0.34 * zk; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // dots
    const eatenNow = []; dots.forEach((d) => { const gone = lv >= d.lv - 1e-9 && s >= d.s - 0.001; d.m.visible = !gone; if (gone && t - tEat(d) < 0.3) eatenNow.push(d);
      if (d.big && !gone) d.m.scale.setScalar(1 + 0.22 * Math.sin(t * 16)); else d.m.scale.setScalar(1); });
    // ghosts: queue behind pac-man; after the power pellet they turn blue, reverse and flee
    const scared = t >= tp; const flee = scared ? 0.4 * (s - sAt(tp)) : 0;
    ghosts.forEach((g, i) => { const sg = (scared ? sAt(tp) - g.gap - flee : s - g.gap); const [gx0, gz0] = posAt(sg, 3.2); const hd = headAt(sg, scared ? -1 : 1); const gx = gx0 + Math.sin(hd) * g.lat, gz = gz0 + Math.cos(hd) * g.lat;
      const bobY = Math.abs(Math.sin(t * 11 + i * 1.3)) * 0.9; const pop = scared ? 1 + 0.18 * Math.exp(-14 * (t - tp)) : 1;
      g.grp.position.set(gx, 0.4 + bobY - 10 * (1 - kin), gz); g.grp.rotation.y = hd; g.grp.scale.setScalar(pop * 1.02); g.a.visible = !scared; g.b.visible = scared; });
    // maze flashes (level clear)
    { const fl = any ? seg(t, c1 + 0.04, c1 + 0.64) : 0; const on = fl > 0 && fl < 1 && Math.floor(fl * 6) % 2 === 0; wallMat.emissive.copy(on ? white : blue); wallMat.emissiveIntensity = on ? 0.8 : 0.3 + 0.05 * Math.sin(t * 6); }
    // sparkles at the newest eaten dots
    { const a = chips.geometry.attributes.position; const near = dots.filter((d) => s >= d.s && tEat(d) > t - 0.22).slice(-3); const per = Math.floor(NA / 3);
      for (let i = 0; i < NA; i++) { const d = near[Math.floor(i / per)]; if (!d || i >= per * 3) { a.setXYZ(i, -999, -999, 10); continue; } const k = (t - tEat(d)) / 0.22; const j = i % per; const an = j / per * 6.283 + d.k; const r = 1.5 + 5 * k;
        a.setXYZ(i, d.m.position.x + Math.cos(an) * r * 0.8, d.m.position.y + 1 + Math.sin(an) * r * 0.6 * 0.8 + 0, d.m.position.z + Math.sin(an) * r * 0.8); }
      a.needsUpdate = true; chips.material.opacity = 0.85; }
    // burst on the guess (screen-ish: around pac-man)
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 + 0.3, c1 + 1.1); const cu = tmp.set(0, 1, 0).applyQuaternion(cam.quaternion); const ux = cu.x, uy = cu.y, uz = cu.z;
      bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (7 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && any; const cx = Math.cos(p.a) * r, cy = Math.sin(p.a) * r - tt * tt * 4;
        a.setXYZ(i, vis ? px + cx + ux * cy : -999, vis ? 9 + uy * cy : -999, vis ? pz + 14 + uz * cy : 10); }); a.needsUpdate = true; burst.material.opacity = 0.7 * (1 - k0); }
    halo.position.set(px, 8, pz).addScaledVector(dir, -16); halo.rotation.x = -Math.atan2(dir.y, dir.z) + Math.PI / 2 * 0 - 0.0; halo.lookAt(cam.position); halo.material.opacity = any ? 0.32 * Math.exp(-3 * Math.max(0, ts - 0.2)) * seg(t, c1 + 0.1, c1 + 0.3) + 0.12 * kin : 0.1;
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  // time each dot is eaten (lv is monotone, so invert lvAt by bisection once)
  function tEat(d) { if (d.te == null) { let a = c0, b = c1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (lvAt(m) < d.lv) a = m; else b = m; } d.te = b; } return d.te; }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
