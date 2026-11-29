// Nov 29 (Kytheros Day 20) Q5: "How many million crayons does Crayola make in a day?"
// Night shift on the Crayola line, cut away like a diorama under the starry sky: a red-brick factory wall with tall windows,
// a crayon molding machine with a glowing rainbow wax vat, and a long roller conveyor of classic yellow-and-green Crayola
// boxes (green chevron, tilted Crayola oval logo, a "1 MILLION" band). A steel hopper heaped with crayons rides the overhead
// I-beam left to right; crayons tumble out of its spout and drop into each box one by one until the rainbow of tips stands
// in the box, the box hops and the count ticks one more million. The boxes ARE the number (one per million). At most CAP
// boxes are built; past that the last box overflows and a mountain of crayons piles up on the floor (bigger for bigger
// guesses, log scale) while the counter runs on to the real guess. On the guess the hopper stops, its lamp turns green,
// the last box bursts with crayon confetti and the camera pulls back over the row. Count UP from 0. Never uses the answer.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'MILLION';

const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const pulse = (dt, rate = 8) => (dt >= 0 && dt < 9 ? Math.exp(-rate * dt) : 0);
const bounceOut = (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; };

function counter({ from = 0, to, c0 = 0.3, c1 = 2.6 }) {
  if (to <= 3) c1 = Math.min(c1, 1.7);
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  return { c0, c1, cntAt, tAt, frac: (t) => (to > from ? clamp01((cntAt(t) - from) / (to - from)) : 1) };
}

// renderer + composer + helpers (same rig as the Day 18/19 scenes, private copy so this chunk needs only three + ./voxel.js)
function rig({ canvas, W, H, lite, VW = 96, exposure = 1.1, envI = 0.35, ao = 0.45, shadow = 2048 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disposables = [];
  // lite: no PMREM room environment (its cube render + blur shaders cost ~140 ms on a throttled phone); the scene adds a
  // little extra hemisphere light instead and the steel is less metallic so it doesn't go black without reflections
  if (!lite) { const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex; scene.environmentIntensity = envI; pmrem.dispose(); disposables.push(envTex); }
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: lite ? 0.5 : 0.34, metalness: lite ? 0.12 : 0.65 });
  const glossMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, metalMat, glossMat, glowMat);
  const geoOf = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.05, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const objOf = (g, castShadow = true, mat = solidMat) => { const grp = new THREE.Group();
    if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = castShadow; m.receiveShadow = true; grp.add(m); }
    if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const vobj = (vox, o = {}) => objOf(geoOf(vox, o), o.shadow !== false, o.mat === 'metal' ? metalMat : o.mat === 'gloss' ? glossMat : solidMat);
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const target = new THREE.Vector3();
  const look = (x, y, z, zoom, d) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(d, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  // lite renders straight to the canvas (tone mapping + sRGB happen in the material shaders): no half-float target, no
  // OutputPass program, no extra full-screen pass per frame. Full keeps MSAA + GTAO through the composer.
  let composer = null, gt = null;
  if (!lite) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, cam));
    if (ao > 0) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = ao; composer.addPass(gt); }
    composer.addPass(new OutputPass()); }
  const keyLight = (color, I, pos, ext = 70) => { const k = new THREE.DirectionalLight(color, I); k.position.set(...pos); k.castShadow = true; const s = lite ? Math.min(1024, shadow) : shadow; k.shadow.mapSize.set(s, s);
    Object.assign(k.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 500 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.05; k.shadow.radius = 3; scene.add(k, k.target); return k; };
  const particles = (n, color, sizeU, opacity = 1, parent = ov) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: sizeU * pxPerUnit, sizeAttenuation: false, map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; disposables.push(t); return { c, g: c.getContext('2d'), t }; };
  return {
    renderer, scene, ov, cam, solidMat, metalMat, glossMat, glowMat, geoOf, objOf, vobj, glow, look, keyLight, particles, canvasTex, disposables, hh, VW,
    render: () => { if (composer) composer.render(); else renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}

// ---------- layout (world units) ----------
const D = 3.45, OUT0 = 3.15, CAP = 10;
const S = 19, X0 = 0;                  // box spacing, first box x
const FLOOR = -26, BELT = -20, RIM = BELT + 18;   // floor top, conveyor top (box base), box rim
const SPOUT = 3.5, RAIL = 19.5;        // hopper spout bottom, I-beam centre
const WALLZ = -10;
const YEL = '#f9c512', YELD = '#e2a90c', GRN = '#0d8a3e', GRND = '#086c30', KRAFT = '#c9995a';
const CRAY = ['#ed0a3f', '#ff8833', '#fbe14a', '#1cac78', '#1f75fe', '#8359a3', '#af593e', '#ff5fa2', '#80daeb', '#c5e17a', '#ff681f', '#2b2b33'];

// ---------- voxel models ----------
// classic Crayola box (scale 0.5): yellow carton, green chevron, green base band, kraft lining, front edge dips to show the tips
function boxV() { const v = new Vox();
  for (let x = -15; x <= 14; x++) for (let z = -7; z <= 6; z++) {
    const xc = (x + 0.5) / 14.5, wallX = x <= -14 || x >= 13, wallZ = z <= -6 || z >= 5, outer = x === -15 || x === 14 || z === -7 || z === 6;
    const front = z === 6, top = front ? 35 - Math.round(2.6 * (1 - xc * xc)) : 35;
    for (let y = 0; y <= top; y++) {
      if (y > 1 && !wallX && !wallZ) continue;                        // open box: floor (2 thick) + 2-thick walls
      let c = outer ? YEL : KRAFT;
      if (outer) {
        const ax = Math.abs(x + 0.5), vy = 22 + ax * 0.62;            // chevron: a V pointing down across the front/back
        if ((front || z === -7) && y >= vy && y <= vy + 3.6) c = GRN;
        if ((x === -15 || x === 14) && y >= 27 && y <= 30) c = GRN;    // side stripe
        if (y <= 4) c = y === 4 ? GRND : GRN;                         // base band (label goes on it)
        if (y === top && !front) c = YELD;
        if (!front && z !== -7 && !(x === -15 || x === 14)) c = YELD;
      } else if (y === top) c = '#e8c07a';
      v.set(x, y, z, c);
    }
  }
  return v; }
// one crayon (scale 0.5, white so instance colours tint it): 3x3 wrapper, two black wave bands, light label ring, cone tip
function crayonV() { const v = new Vox();
  for (let y = 0; y <= 9; y++) for (let x = 0; x <= 2; x++) for (let z = 0; z <= 2; z++) {
    const band = y === 1 || y === 8 || ((y === 2 || y === 7) && (x + z) % 2 === 0), label = y >= 4 && y <= 5;
    v.set(x, y, z, band ? '#18181c' : label ? '#ffffff' : '#d9d9d9'); }
  for (let x = 0; x <= 2; x++) for (let z = 0; z <= 2; z++) v.set(x, 10, z, '#f2f2f2');
  for (const [x, z] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) v.set(x, 11, z, '#f2f2f2');
  v.set(1, 12, 1, '#ffffff');
  return v; }
// overhead hopper (scale 0.5): riveted steel bin heaped with crayons, funnel and spout; centred on x, bottom of spout at y 0
function hopperV() { const v = new Vox(); const St = '#95a3b6', Sd = '#76849a', Sl = '#b4c0cf', Rv = '#5b6678';
  for (let y = 0; y <= 3; y++) for (let x = -3; x <= 2; x++) for (let z = -3; z <= 2; z++) { if ((x === -3 || x === 2) && (z === -3 || z === 2)) continue; if (Math.abs(x + 0.5) < 2 && Math.abs(z + 0.5) < 2 && y < 3) continue; v.set(x, y, z, y === 0 ? Sd : St); }
  for (let y = 4; y <= 13; y++) { const hw = 3 + Math.round((y - 4) * 1.15), hd = 3 + Math.round((y - 4) * 0.45);
    for (let x = -hw; x < hw; x++) for (let z = -hd; z < hd; z++) { const edge = x === -hw || x === hw - 1 || z === -hd || z === hd - 1; if (!edge && y < 13) continue; v.set(x, y, z, z === hd - 1 ? (y % 3 === 0 ? Sd : St) : x === -hw ? Sl : Sd); } }
  for (let y = 14; y <= 23; y++) for (let x = -14; x <= 13; x++) for (let z = -7; z <= 6; z++) { const edge = x === -14 || x === 13 || z === -7 || z === 6; if (!edge) continue;
    const rib = y === 14 || y === 23 || y === 19; const rivet = (y === 15 || y === 22) && x % 4 === 0 && z === 6;
    v.set(x, y, z, rivet ? Rv : rib ? Sl : x === -14 ? Sl : z === 6 ? St : Sd); }
  // heaped crayons on top (coloured voxels in a mound)
  for (let x = -13; x <= 12; x++) for (let z = -6; z <= 5; z++) { const h = 24 + Math.round(3.2 * (1 - ((x + 0.5) / 13) ** 2) * (1 - ((z + 0.5) / 6.5) ** 2) + hash3(x, z, 5) * 1.2);
    for (let y = 23; y <= h; y++) { const c = CRAY[Math.floor(hash3(Math.floor((x + 20) / 2), y, Math.floor((z + 10) / 2)) * 11)]; v.set(x, y, z, y === h && hash3(x, z, 9) > 0.6 ? '#ffffff' : c); } }
  // hangers up to the trolley
  for (const hx of [-10, 9]) for (let y = 24; y <= 31; y++) { v.set(hx, y, 0, Rv); v.set(hx, y, -1, Rv); }
  for (let x = -12; x <= 11; x++) for (let y = 31; y <= 32; y++) for (let z = -2; z <= 1; z++) v.set(x, y, z, Sd);
  for (const wx of [-9, 8]) for (let y = 33; y <= 35; y++) for (let z = -3; z <= 2; z++) { if (y !== 34 && (z === -3 || z === 2)) continue; v.set(wx, y, z, '#3c4454'); v.set(wx + 1, y, z, '#3c4454'); }
  return v; }
// crayon molding machine (scale 1): teal steel cabinet, glowing rainbow wax vat behind a window, gauges, pipe to the ceiling
function moldV() { const v = new Vox(); const T = '#2d7f8c', Td = '#236773', Tl = '#3d97a5';
  for (let x = -7; x <= 7; x++) for (let y = 0; y <= 17; y++) for (let z = -5; z <= 4; z++) { const e = x === -7 || x === 7 || y === 0 || y === 17 || z === -5 || z === 4; if (!e) continue;
    let c = z === 4 ? (y % 6 === 0 ? Td : T) : x === -7 ? Tl : Td;
    if (z === 4 && x >= -5 && x <= 5 && y >= 7 && y <= 14) {                     // window onto the vats: one tube of melted wax per colour
      const tube = Math.floor((x + 5) / 2), wall = (x + 5) % 2 === 1 && x < 5, lvl = 9 + Math.round(hash3(tube, 1, 4) * 4);
      if (wall || y === 14) { v.set(x, y, z, '#c9d6e3'); continue; }
      if (y > lvl) { v.set(x, y, z, '#1d3440'); continue; }
      c = ['#ff3d5e', '#ff9a3c', '#ffe45c', '#35d08a', '#3d8bff', '#a070e0'][tube]; v.set(x, y, z, y === lvl ? '#ffffff' : c, true); continue; }
    v.set(x, y, z, c); }
  for (let x = -6; x <= 6; x++) { v.set(x, 6, 5, '#9aa7b8'); v.set(x, 14, 5, '#9aa7b8'); }
  for (const gx of [-4, 0, 4]) { v.set(gx, 3, 5, '#e9eef3'); v.set(gx, 4, 5, '#e9eef3'); v.set(gx + 1, 4, 5, gx === 0 ? '#ff4b4b' : '#2b2b33'); }
  v.set(5, 3, 5, '#7bff8a', true);
  for (let y = 18; y <= 46; y++) for (let x = 2; x <= 4; x++) for (let z = -2; z <= 0; z++) v.set(x, y, z, y % 7 === 0 ? '#6f7c90' : '#8c99ac');
  return v; }
function wallV(x0, x1) { const v = new Vox(); const B = ['#8a3a2c', '#933f30', '#7f3427', '#9a4635'], M = '#5a2a22';
  const win = (x, y) => { const k = ((x - x0) % 26 + 26) % 26; if (k < 9 || k > 17) return false; if (y < -14 || y > 6) return false; if (y > 3) { const dx = Math.abs(k - 13); return dx <= Math.round(Math.sqrt(Math.max(0, 16 - (y - 3) ** 2 * 1.7))); } return true; };
  for (let x = x0; x <= x1; x++) for (let y = FLOOR; y <= 12; y++) {
    if (win(x, y)) { if ((((x - x0) % 26 + 26) % 26) === 13 || y === -4) v.set(x, y, WALLZ + 1, '#3a2620'); continue; }
    const row = Math.floor((y - FLOOR) / 2), off = (row & 1) * 2, gy = (y - FLOOR) % 2 === 0, gx = ((x + off) % 4 + 4) % 4 === 0;
    let c = gy || gx ? M : B[Math.floor(hash3(Math.floor((x + off) / 4), row, 3) * 4)];
    if (y >= 10) c = y === 12 ? '#b9b2a6' : '#a89f92';
    v.set(x, y, WALLZ, c); v.set(x, y, WALLZ - 1, M);
    const k = ((x - x0) % 26 + 26) % 26; if (y === -15 && k >= 8 && k <= 18) v.set(x, y, WALLZ + 1, '#b9b2a6');
  }
  return v; }
function floorV(x0, x1) { const v = new Vox(); const C = ['#4a5272', '#505979', '#454d6b', '#535d7f'];
  for (let x = x0; x <= x1; x++) for (let z = WALLZ; z <= 15; z++) { const safety = z === 9 || z === 10; const g = ((x % 6) + 6) % 6 === 0 && hash3(x, z, 1) > 0.3;
    v.set(x, FLOOR, z, safety ? ((Math.floor(x / 3) & 1) ? '#f3c623' : '#24242c') : g ? '#41486a' : C[Math.floor(hash3(x, z, 5) * 4)]);
    if (z === 15) for (let y = FLOOR - 4; y < FLOOR; y++) v.set(x, y, z, y === FLOOR - 1 ? '#8e97b3' : '#6f7899'); }
  return v; }
function conveyorV(x0, x1) { const v = new Vox();   // roller conveyor (scale 0.5): black belt, steel side rails with rollers, legs
  for (let x = x0; x <= x1; x++) for (let z = -9; z <= 8; z++) {
    const rail = z === -9 || z === 8;
    v.set(x, -1, z, rail ? '#6c7a90' : ((x & 3) === 0 ? '#2a2f3d' : '#343a4a'));
    if (rail) for (let y = -6; y <= -2; y++) { const roll = (((x % 8) + 8) % 8) < 3 && y >= -5 && y <= -3; v.set(x, y, z, roll ? (y === -4 && (((x % 8) + 8) % 8) === 1 ? '#d6dde6' : '#9aa7b8') : y === -2 ? '#f3c623' : '#5d6b80'); }
  }
  for (let x = x0 + 2; x <= x1 - 2; x += 24) for (const z of [-8, 7]) for (let y = -12; y <= -7; y++) { v.set(x, y, z, '#4b5568'); v.set(x + 1, y, z, '#4b5568'); }
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 12, lite = false }) {
  const R = rig({ canvas, W, H, lite, VW: 72, exposure: 1.08, envI: 0.34, ao: 0.42, shadow: 2048 });
  const { scene } = R; to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 });
  const N = Math.max(1, Math.min(to, CAP)), over = to > CAP, wet = to > 0;
  const FILLK = over ? 0.72 : 1;
  const lastX = X0 + S * (N - 1), x0 = -52, x1 = lastX + 64;
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, o); g.position.set(...pos); parent.add(g); return g; };

  // the long repeating pieces (wall, floor, I-beam, conveyor) are meshed as ONE periodic tile and reused (shared geometry):
  // meshing the whole 290-unit run was ~450 ms of createScene on a throttled phone
  const tiles = (vox, o, n, dx, pos) => { const g = R.geoOf(vox, o), mat = o.mat === 'metal' ? R.metalMat : R.solidMat;
    for (let k = 0; k < n; k++) { const obj = R.objOf(g, true, mat); obj.position.set(pos[0] + dx * k, pos[1], pos[2]); scene.add(obj); } };
  const span = x1 - x0 + 1;

  // factory
  tiles(wallV(x0, x0 + 51), { jitter: 0.04 }, Math.ceil(span / 52), 52, [0, 0, 0]);      // window period 26, brick period 4
  tiles(floorV(x0, x0 + 53), { jitter: 0.05 }, Math.ceil(span / 54), 54, [0, 0, 0]);     // stripe/groove period 6
  add(moldV(), { jitter: 0.03, mat: 'metal' }, [-25, FLOOR + 1, -3]);
  { const ca = -24, cb = Math.round((lastX + 12) * 2), P = 96, nf = Math.floor((cb - ca + 1) / P), co = { scale: 0.5, center: [-0.5, -0.5, -0.5], jitter: 0.04 };
    if (nf) tiles(conveyorV(ca, ca + P - 1), co, nf, P * 0.5, [0, BELT, 0]);                // rollers period 8, legs period 24 (half-voxels)
    if (ca + nf * P <= cb) add(conveyorV(ca + nf * P, cb), co, [0, BELT, 0]); }
  // conveyor legs reach the floor
  { const lv = new Vox(); for (let x = -10; x <= lastX + 10; x += 11) for (const z of [-4, 4]) for (let y = FLOOR + 1; y <= BELT - 4; y++) lv.set(x, y, z, '#4b5568'); add(lv, { jitter: 0.03 }, [0, 0, 0]); }
  // I-beam overhead
  { const bv = new Vox(); for (let x = x0; x <= x0 + 51; x++) { for (let z = -2; z <= 1; z++) { bv.set(x, 0, z, '#5f6b7e'); bv.set(x, 3, z, '#6c788c'); } bv.set(x, 1, 0, '#56627a'); bv.set(x, 2, 0, '#56627a'); bv.set(x, 1, -1, '#56627a'); bv.set(x, 2, -1, '#56627a'); }
    tiles(bv, { jitter: 0.03, mat: 'metal' }, Math.ceil(span / 52), 52, [0, RAIL - 1.5, 0]);
    const hv = new Vox(); for (let x = x0 + 6; x <= x1; x += 30) for (let y = 0; y <= 6; y++) { hv.set(x, y, 0, '#4a5466'); } add(hv, { jitter: 0.02 }, [0, RAIL + 2, 0]); }

  // decals: ONE canvas atlas + ONE material (same shader program) for the Crayola oval logo (top half) and the green
  // "1 MILLION" band (rows 160-192). Logo per the trademark: green wordmark above a rainbow "smile" (inverted arch of
  // orange, yellow, green, blue, purple) inside a green oval on yellow, the whole emblem tilted up to the right.
  const atlas = R.canvasTex(256, 256); { const g = atlas.g; g.save(); g.translate(128, 64); g.rotate(-0.16);
    g.fillStyle = '#0b6e33'; g.beginPath(); g.ellipse(0, 0, 122, 56, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createLinearGradient(-110, 0, 110, 0); gr.addColorStop(0, '#ffe23d'); gr.addColorStop(0.65, '#ffd21f'); gr.addColorStop(1, '#ff9f1c');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 111, 47, 0, 0, Math.PI * 2); g.fill();
    // the smile: a solid crescent under the word, split into five colour bands left to right, thin green keyline
    const smile = () => { g.beginPath(); g.moveTo(-66, 16); g.quadraticCurveTo(0, 62, 66, 16); g.quadraticCurveTo(0, 32, -66, 16); g.closePath(); };
    g.save(); smile(); g.clip(); const sm = ['#ff7f1e', '#ffe600', '#16a34a', '#1f6fe5', '#8a3fc6'];
    for (let i = 0; i < 5; i++) { g.fillStyle = sm[i]; g.fillRect(-66 + i * 26.4, 10, 27.4, 34); } g.restore();
    smile(); g.lineWidth = 2.5; g.strokeStyle = '#0b6e33'; g.stroke();
    g.font = '900 50px "Arial Black", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff3b0'; g.strokeText('Crayola', 0, -11); g.fillStyle = '#0b7a3b'; g.fillText('Crayola', 0, -11); g.restore();
    g.fillStyle = GRN; g.fillRect(0, 160, 256, 32); g.fillStyle = '#ffffff'; g.font = '18px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1 MILLION', 128, 177);
    atlas.t.needsUpdate = true; }
  const uvRect = (geo, v0, v1) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0)); return geo; };
  const decalM = new THREE.MeshStandardMaterial({ map: atlas.t, transparent: true, roughness: 0.58, alphaTest: 0.05 });
  const bandLastM = decalM.clone();   // same program; brightened through its colour when the count lands
  const logoG = uvRect(new THREE.PlaneGeometry(13.4, 6.7), 0.5, 1), bandG = uvRect(new THREE.PlaneGeometry(14.2, 1.78), 0.25, 0.375);
  const logoM = decalM, bandM = decalM;
  R.disposables.push(decalM, bandLastM, logoG, bandG);

  // hopper (moves along x)
  const hop = new THREE.Group(); scene.add(hop);
  add(hopperV(), { scale: 0.5, center: [-0.5, -0.5, -0.5], jitter: 0.03, sky: 0.55, mat: 'metal' }, [0, SPOUT, 0], hop);
  { const lg = new THREE.Mesh(uvRect(new THREE.PlaneGeometry(12.4, 6.2), 0.5, 1), logoM); lg.position.set(0, SPOUT + 9.5, 3.56); hop.add(lg); R.disposables.push(lg.geometry); }
  const lampM = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#ffb22e', toneMapped: false }); R.disposables.push(lampM);   // same program as glowMat
  { const lb = new THREE.BoxGeometry(1.1, 1.1, 1.1); lb.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lb.attributes.position.count * 3).fill(1), 3));
    const lp = new THREE.Mesh(lb, lampM); lp.position.set(5.8, SPOUT + 13.8, 2.6); hop.add(lp); R.disposables.push(lp.geometry); }
  const lampGlow = R.glow('#ffb22e', 7, 0.55, hop); lampGlow.position.set(5.8, SPOUT + 13.8, 3.4);
  const spoutGlow = R.glow('#ffd28a', 9, 0, hop); spoutGlow.position.set(0, SPOUT - 1, 4);

  // boxes
  const bg = R.geoOf(boxV(), { scale: 0.5, center: [-0.5, -0.5, -0.5], jitter: 0.025, sky: 0.55 });
  const boxes = [];
  for (let i = 0; i < N; i++) { const g = new THREE.Group(); g.position.set(X0 + S * i, BELT, 0); scene.add(g);
    const inner = new THREE.Group(); g.add(inner); inner.add(R.objOf(bg, true, R.solidMat));
    const lg = new THREE.Mesh(logoG, logoM); lg.position.set(0, 8.6, 3.56); inner.add(lg);
    const bd = new THREE.Mesh(bandG, i === N - 1 ? bandLastM : bandM); bd.position.set(0, 1.25, 3.56); inner.add(bd);
    g.rotation.y = (hash3(i, 4, 1) - 0.5) * 0.06;
    boxes.push({ g, inner }); }

  // crayons: one InstancedMesh for box fills + falling stream + overflow heap
  const cg = R.geoOf(crayonV(), { scale: 0.5, center: [1, -0.5, 1], jitter: 0.02 });
  const crayM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0 }); R.disposables.push(crayM);
  const PER = 16, ND = lite ? 12 : 20, NH = over ? (lite ? 150 : 260) : 0, NS = over ? 10 : 0, NC = wet ? (lite ? 22 : 36) : 0;
  const NI = N * PER + ND + NH + NS + NC, CI = NI - NC;   // last NC instances: crayon confetti for the landing burst
  const cr = new THREE.InstancedMesh(cg.solid, crayM, NI); cr.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cr.frustumCulled = false; cr.castShadow = !lite; cr.receiveShadow = true; scene.add(cr);
  const colA = CRAY.map((c) => new THREE.Color(c));
  const slotCol = [0, 1, 2, 3, 4, 5, 6, 7, 10, 7, 8, 9, 11, 2, 4, 0];
  for (let i = 0; i < NI; i++) cr.setColorAt(i, colA[i < N * PER ? slotCol[i % PER] : i >= CI ? (i - CI) % 11 : Math.floor(hash3(i, 7, 3) * 11)]);
  cr.instanceColor.needsUpdate = true;
  const NSK = lite ? 14 : 26, spark = R.particles(NSK, '#ffe08a', 1.0, 1), skP = spark.geometry.attributes.position;

  // lights: warm work-light key from the upper left, cool rim from the back right, warm glow under the hopper
  scene.add(new THREE.HemisphereLight('#aebff0', '#3a2a24', lite ? 0.8 : 0.62));
  if (lite) scene.add(new THREE.AmbientLight('#fff6ea', 0.45));   // lite: stands in for the room environment (no extra shader cost)
  const key = R.keyLight('#ffe2bf', 1.85, [-45, 80, 95], 80);
  const rim = new THREE.DirectionalLight('#86a8ff', 0.7); rim.position.set(60, 40, -80); scene.add(rim, rim.target);
  const hopL = new THREE.PointLight('#ffcf8a', 0, 55, 1.3); scene.add(hopL);
  const vatL = new THREE.PointLight('#ff8fb0', 140, 40, 1.4); vatL.position.set(-25, FLOOR + 11, 6); scene.add(vatL);
  const dir = new THREE.Vector3(0.3, 0.27, 1).normalize();

  // count -> boxes. p in [0, N]: box i fills while p goes i -> i+0.8 (last box: -> N), then the hopper slides on.
  const pAt = (t) => wet ? Math.min(N, N * cnt.frac(t) / FILLK) : 0;
  const fillOf = (i, p) => i < N - 1 ? clamp01((p - i) / 0.8) : clamp01(p - i);
  const hopXAt = (p) => { const i = Math.min(N - 1, Math.floor(p)), f = p - i; return X0 + S * i + (i < N - 1 ? S * smooth(clamp01((f - 0.8) / 0.2)) : 0); };
  const tFull = Array.from({ length: N }, (_, i) => { const pf = i < N - 1 ? i + 0.8 : N; return wet ? cnt.tAt(from + (to - from) * Math.min(1, pf / N * FILLK)) : 99; });
  const tOff = cnt.c1, t0 = 0.12;
  // slots in a box: back row (taller) and front row, filled in a shuffled order
  const slots = []; for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) slots.push({ x: -5.6 + 1.6 * k + (r ? 0.5 : 0) * 0, z: r ? 0.9 : -1.4, top: RIM - BELT + (r ? 2.3 : 3.6) + (hash3(k, r, 2) - 0.5) * 0.7, tilt: (hash3(k, r, 3) - 0.5) * 0.16 });
  const order = slots.map((_, j) => j).sort((a, b) => hash3(a, 1, 8) - hash3(b, 1, 8)); const rank = []; order.forEach((j, r) => { rank[j] = r; });
  // overflow heap: crayons lying in a mound on the floor right of the last box, revealed in growing cone shells
  const heap = []; const HX = lastX + 16, HZ = 3;
  if (over) { const K = clamp01(0.32 + 0.2 * Math.log10(to / CAP)); const sc = 0.7 + 0.55 * K;
    for (let k = 0; k < NH; k++) { const u = hash3(k, 1, 31), a = hash3(k, 2, 31) * Math.PI * 2, rn = Math.sqrt(hash3(k, 3, 31)) * (1 - u);
      heap.push({ x: HX + Math.cos(a) * rn * 8 * sc, z: HZ + Math.sin(a) * rn * 5 * sc, y: FLOOR + 0.7 + u * 11 * sc, ry: hash3(k, 4, 31) * Math.PI * 2, rz: Math.PI / 2 + (hash3(k, 5, 31) - 0.5) * 0.7, key: u + rn }); }
    heap.sort((a, b) => a.key - b.key); heap.lim = Math.round(NH * K); }

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(1, 1, 1), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const lampOn = new THREE.Color('#ffb22e'), lampDone = new THREE.Color('#4dff7a');

  function update(t) {
    const cf = cnt.cntAt(t), count = t >= cnt.c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const ts = t - cnt.c1, land = ts > 0 ? Math.exp(-2.6 * ts) : 0;
    const p = pAt(t), hx = hopXAt(p), done = wet && ts >= 0;
    const vel = wet ? (hopXAt(pAt(t + 0.03)) - hopXAt(pAt(t - 0.03))) / 0.06 : 0;
    hop.position.set(hx, 0, 0); hop.rotation.z = Math.max(-0.12, Math.min(0.12, -vel * 0.0016)) + (done ? 0.05 * Math.exp(-4 * ts) * Math.sin(ts * 16) : 0);
    // camera: trucks right with the hopper, then pulls back over the row on the guess
    const camF = Math.max(-4, Math.min(lastX - 4, X0 + S * Math.max(0, p - 0.4) - 4));
    const pb = smooth(seg(t, cnt.c1 + 0.02, cnt.c1 + 0.55)), zf = N >= 4 || over ? (lite ? 0.76 : 0.72) : N >= 2 ? 0.9 : 0.97;
    const camE = Math.max(-4, (over ? HX + 13 : lastX + 15) - R.VW / zf / 2 + 4);
    const cx = lerp(camF, camE, pb), zoom = lerp(1, zf, pb);
    R.look(cx + 3, 2.5 + 4.5 * pb, 0, zoom, dir);
    key.position.set(cx - 45, 80, 95); key.target.position.set(cx, -5, 0); key.target.updateMatrixWorld(); rim.position.set(cx + 60, 40, -80); rim.target.position.set(cx, -5, 0); rim.target.updateMatrixWorld();
    // pouring
    const on = wet ? clamp01((t - t0) / 0.12) * (t < tOff ? 1 : 0) : 0;
    spoutGlow.material.opacity = 0.35 * on; hopL.position.set(hx, SPOUT - 2, 8); hopL.intensity = 220 * (wet ? clamp01((t - t0) / 0.12) * (0.55 + 0.45 * Math.exp(-3 * Math.max(0, t - tOff))) : 0.3);
    lampM.color.copy(done ? lampDone : lampOn); lampGlow.material.color.copy(lampM.color); lampGlow.material.opacity = 0.5 + (done ? 0.4 * land : 0.1 * Math.sin(t * 20));
    let ii = 0;
    // boxes fill: crayons drop into their slots one by one; the box hops when it is full (last one on the guess)
    for (let i = 0; i < N; i++) { const B = boxes[i], lv = fillOf(i, p);
      const tc = i === N - 1 ? Math.max(tFull[i], cnt.c1) : tFull[i], ct = t - tc, kick = wet && ct >= 0 ? pulse(ct, 7) : 0;
      const sq = kick * Math.sin(Math.min(ct, 0.6) * 22) * 0.07; B.inner.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); B.inner.position.y = wet && ct >= 0 ? 0.9 * Math.max(0, Math.sin(Math.min(1, ct / 0.22) * Math.PI)) : 0;
      for (let j = 0; j < PER; j++, ii++) { const sl = slots[j], st = lv * (PER + 2) - rank[j] * 1.0; // local progress of this crayon
        if (!wet || st <= 0) { cr.setMatrixAt(ii, ZERO); continue; }
        const k = clamp01(st / 2.2), drop = (1 - bounceOut(k)) * 9;
        E.set(0, 0, sl.tilt + (1 - k) * 1.3 * (hash3(i, j, 6) - 0.5)); Q.setFromEuler(E);
        P3.set(B.g.position.x + sl.x * (1 + sq * 0.5), BELT + B.inner.position.y + (sl.top - 6.5) * (1 - sq) + drop, sl.z); M4.compose(P3, Q, ONE); cr.setMatrixAt(ii, M4); } }
    // falling stream from the spout
    const TP = 0.42, G = 70;
    for (let k = 0; k < ND; k++, ii++) { const ph = (k / ND) * TP, cyc = Math.floor((t - ph) / TP), born = cyc * TP + ph, age = t - born;
      if (!(wet && born >= t0 && born < tOff - 0.05 && cyc >= 0)) { cr.setMatrixAt(ii, ZERO); continue; }
      const y = SPOUT - 1 - 4 * age - 0.5 * G * age * age; if (y < RIM + 0.5) { cr.setMatrixAt(ii, ZERO); continue; }
      const a = hash3(k, cyc, 11), b = hash3(k, cyc, 12), c = hash3(k, cyc, 13);
      E.set(c * 6 + age * (4 + 6 * a), a * 3, b * 6 + age * (3 + 5 * c)); Q.setFromEuler(E);
      P3.set(hx + (a - 0.5) * 2.2 * (0.4 + age * 3), y, (b - 0.5) * 1.4 - 0.5); S3.setScalar(0.9); M4.compose(P3, Q, S3); cr.setMatrixAt(ii, M4); }
    // overflow heap grows over the last part of the count
    if (over) { const hk = smooth(seg(cnt.frac(t), FILLK * 0.98, 1)), shown = Math.round(heap.lim * hk);
      for (let k = 0; k < NH; k++, ii++) { const h = heap[k]; if (k >= shown) { cr.setMatrixAt(ii, ZERO); continue; }
        const age = (hk * heap.lim - k) / 6, dropY = Math.max(0, 1 - age) * 3;
        E.set(0, h.ry, h.rz); Q.setFromEuler(E); P3.set(h.x, h.y + dropY, h.z); M4.compose(P3, Q, ONE); cr.setMatrixAt(ii, M4); } }
    // spill: crayons tumbling over the last box's rim onto the heap while it grows
    if (over) { const hk = seg(cnt.frac(t), FILLK * 0.98, 1);
      for (let k = 0; k < NS; k++, ii++) { const TPs = 0.5, ph = k / NS * TPs, cyc = Math.floor((t - ph) / TPs), born = cyc * TPs + ph, age = t - born;
        const bornF = seg(cnt.frac(born), FILLK * 0.98, 1);
        if (!(cyc >= 0 && bornF > 0 && born < tOff) || age > 0.5) { cr.setMatrixAt(ii, ZERO); continue; }
        const a = hash3(k, cyc, 21), b = hash3(k, cyc, 22);
        P3.set(lastX + 6.5 + (4 + 7 * a) * age * 2, RIM + 2.5 + 7 * age - 40 * age * age, 1 + (b - 0.5) * 4); if (P3.y < FLOOR + 2) { cr.setMatrixAt(ii, ZERO); continue; }
        E.set(age * 9 * (a + 0.5), b * 3, -age * 10 - 0.6); Q.setFromEuler(E); M4.compose(P3, Q, ONE); cr.setMatrixAt(ii, M4); } }
    // last box: band glows gold, crayon confetti + sparkle burst
    { const e = done ? 0.2 + 0.7 * land : 0; bandLastM.color.setRGB(1 + 0.6 * e, 1 + 0.5 * e, 1 + 0.15 * e); }
    const bx = lastX, by = RIM + 2;
    for (let k = 0; k < NC; k++) { if (!done) { cr.setMatrixAt(CI + k, ZERO); continue; }
      const a = hash3(k, 1, 4) * Math.PI * 2, sp = 9 + 11 * hash3(k, 2, 4), up = 22 + 14 * hash3(k, 3, 4), life = ts;
      if (life > 0.5) { cr.setMatrixAt(CI + k, ZERO); continue; }
      P3.set(bx + Math.cos(a) * sp * life, by + up * life - 60 * life * life, Math.sin(a) * sp * 0.5 * life + 2); E.set(life * 9 + k, life * 7, k); Q.setFromEuler(E);
      const s = 0.5 * Math.max(0, 1 - Math.max(0, life - 0.3) / 0.2); S3.setScalar(s); M4.compose(P3, Q, S3); cr.setMatrixAt(CI + k, M4); }
    cr.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < NSK; k++) { const a = hash3(k, 1, 6), b = hash3(k, 2, 6), c = hash3(k, 3, 6); const life = ts / (0.3 + 0.15 * c);
      if (!done || life > 1) { skP.setXYZ(k, 0, -999, 0); continue; } const ang = a * Math.PI * 2, r = (5 + 9 * b) * Math.sqrt(life);
      skP.setXYZ(k, bx + Math.cos(ang) * r, by + 2 + Math.sin(ang) * r * 0.8 + 3 * life, 8); }
    skP.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
