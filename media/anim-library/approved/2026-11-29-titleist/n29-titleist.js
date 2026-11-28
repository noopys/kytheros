// Nov 29 (Kytheros Day 20) Q2: "Every golf ball is covered in dimples. How many are on a Titleist Pro V1?"
// "Dimpling the Pro V1": a night tee box, cut away like a diorama under the starry sky. A big white Titleist Pro V1
// (black "Titleist" script + "Pro V1" print) sits on a wooden tee and turns slowly left to right. Dimples press into the
// ball one per count at its front-left limb (each one flashes gold and spits a few white chips), so the dimpled surface
// rolls round into view as the count climbs; spin follows the count, so it eases to a stop as the count lands. On the
// guess the last dimple pops, a gleam runs over the ball and it settles on the tee. Count UP from 0; the dimples ARE the number.
// One dimple per unit up to NSLOT slots (a fixed layout that is not tied to the real answer); past that the ball dimples over
// the whole count and the counter runs on to the real guess. The real answer is never used.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3, lin } from './voxel.js';
import { pine } from './models.js';

export const UNIT = 'DIMPLES';
export const UNIT1 = 'DIMPLE';

const D = 3.45, OUT0 = 3.15, C0 = 0.3, C1 = 2.55;
const R = 38, NSLOT = 440, PUNCH = -0.75;            // ball radius (voxels), dimple slots, world longitude where dimples press in
const GROUND = -56;                                   // turf top (ball centre at y = 0)
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const wrapPi = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

const TIT = ['............##............##........................','.##......#####...........###........................','.###########........##..#.##.....................##.','.######.##......#..##..##.##.........#..........##..','........##.....#########.##.........##.......#######','.......##......#####.##.##..................#####...','......##.........##..##.##....................##....','......##.....##..##..#.##...###...##....###...##....','.....##.....###.##..####..#####..###..#####..##.....','....##......##..#...###..###.....##..###.##..#......','....##......##.##...##...####....##.##......##......','...##......##..#...###...####...##..####....#.......','.####......##.##...##...###...####....####.##.......','.###......##..##..###..###...####..##...##.##..#....','###.......####################.##########..#####....','##.........###.##...###..####...#######.....##......'];
const PRO = ['#####................###..###...##.','######................##..##...###.','##.###.###..####......##..##..####.','##.###.###..##.##.....##.###....##.','######.##..##..##.....#####.....##.','#####..##..##..##......####.....##.','##.....##...##.##......####.....##.','##.....##...####.......###....#####'];

// ---------- the ball: a voxel shell with NSLOT spherical-cup dimples carved out, plus "plugs" that fill them ----------
// The plugs are the surface faces of the carved voxels as they were on the smooth ball (AO from the smooth ball), sorted in
// press order, so drawing only plugs[rank >= n] shows exactly n dimples with one cheap setDrawRange per frame.
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const AOK = [0.5, 0.68, 0.85, 1];
function slotDirs() {
  const dirs = new Float32Array(NSLOT * 3), ga = Math.PI * (3 - Math.sqrt(5));
  for (let k = 0; k < NSLOT; k++) { const y = 1 - 2 * (k + 0.5) / NSLOT, r = Math.sqrt(1 - y * y), a = k * ga; dirs[3 * k] = Math.cos(a) * r; dirs[3 * k + 1] = y; dirs[3 * k + 2] = Math.sin(a) * r; }
  return dirs; }
function buildBall(lonPrint, dirs) {
  const S = 2 * R + 5, O = R + 2, idx = (x, y, z) => ((x + O) * S + (y + O)) * S + (z + O);
  const st = new Int16Array(S * S * S);                // 0 empty, 1 solid, 2 + slot = carved by that dimple
  const inb = (x, y, z) => x >= -O && y >= -O && z >= -O && x < S - O && y < S - O && z < S - O;
  const R2 = R * R;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) if (x * x + y * y + z * z <= R2) st[idx(x, y, z)] = 1;
  // print: "Titleist" script over "Pro V1", wrapped round the ball at longitude lonPrint (local), centred on the equator
  const TW = TIT[0].length, TH = TIT.length, PW = PRO[0].length, PH = PRO.length, GAP = 3, BH = TH + GAP + PH;
  const ink = (x, y, z) => {
    const d = Math.sqrt(x * x + y * y + z * z), lon = wrapPi(Math.atan2(x, z) - lonPrint), lat = Math.asin(y / d);
    if (Math.abs(lon) > 1.2) return false;
    const u = lon * R, v = BH / 2 - lat * R - 0.5, row = Math.floor(v);
    if (row >= 0 && row < TH) { const col = Math.floor(u + TW / 2); return col >= 0 && col < TW && TIT[row][col] === '#'; }
    const r2 = row - TH - GAP; if (r2 >= 0 && r2 < PH) { const col = Math.floor(u + PW / 2 + 1); return col >= 0 && col < PW && PRO[r2][col] === '#'; }
    return false;
  };
  // dimple slots: a Fibonacci sphere (even spacing), cup radius ~0.43 of the spacing
  const alpha = 0.44 * Math.sqrt(4 * Math.PI / NSLOT), cosA = Math.cos(alpha), DEPTH = 2.7, reach = Math.ceil(alpha * R) + 2;
  for (let k = 0; k < NSLOT; k++) {
    const dx = dirs[3 * k], dy = dirs[3 * k + 1], dz = dirs[3 * k + 2], cx = Math.round(dx * R), cy = Math.round(dy * R), cz = Math.round(dz * R);
    for (let x = cx - reach; x <= cx + reach; x++) for (let y = cy - reach; y <= cy + reach; y++) for (let z = cz - reach; z <= cz + reach; z++) {
      if (!inb(x, y, z)) continue; const i = idx(x, y, z); if (st[i] !== 1) continue;
      const d = Math.sqrt(x * x + y * y + z * z); if (d < R - DEPTH - 1) continue;
      const c = (x * dx + y * dy + z * dz) / d; if (c < cosA) continue;
      const th = Math.acos(Math.min(1, c)) / alpha, depth = DEPTH * Math.sqrt(Math.max(0, 1 - th * th));
      if (d > R + 0.15 - depth && !ink(x, y, z)) st[i] = 2 + k;          // the print stays crisp: letters are not carved
    }
  }
  const WHITE = lin('#f3f5f8'), CUP = lin('#99a5bd'), INK = lin('#16181f'), INKC = lin('#20232c');
  const occF = (x, y, z) => inb(x, y, z) && st[idx(x, y, z)] !== 0, occC = (x, y, z) => inb(x, y, z) && st[idx(x, y, z)] === 1;
  const emit = (B, x, y, z, f, base, occ) => {
    const nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2], j = 1 + (hash3(x, y, z) - 0.5) * 0.05, start = B.p.length / 3, aos = [];
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      B.p.push(x + 0.5 * (f.n[0] + f.u[0] * su + f.v[0] * sv), y + 0.5 * (f.n[1] + f.u[1] * su + f.v[1] * sv), z + 0.5 * (f.n[2] + f.u[2] * su + f.v[2] * sv)); B.n.push(f.n[0], f.n[1], f.n[2]);
      const s1 = occ(nx + f.u[0] * su, ny + f.u[1] * su, nz + f.u[2] * su), s2 = occ(nx + f.v[0] * sv, ny + f.v[1] * sv, nz + f.v[2] * sv);
      const c = occ(nx + f.u[0] * su + f.v[0] * sv, ny + f.u[1] * su + f.v[1] * sv, nz + f.u[2] * su + f.v[2] * sv), ao = s1 && s2 ? 0 : 3 - (s1 + s2 + c);
      aos.push(ao); const k = AOK[ao] * j; B.c.push(base[0] * k, base[1] * k, base[2] * k);
    }
    if (aos[0] + aos[2] > aos[1] + aos[3]) B.i.push(start, start + 1, start + 2, start, start + 2, start + 3);
    else B.i.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
  };
  const ball = { p: [], n: [], c: [], i: [] }, plugs = Array.from({ length: NSLOT }, () => ({ p: [], n: [], c: [], i: [] }));
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const s = st[idx(x, y, z)]; if (!s) continue;
    if (x * x + y * y + z * z < (R - DEPTH - 2) ** 2) continue;                                       // deep inside: no visible faces
    let k = -1;
    for (const f of FACES) {
      const nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2], ns = inb(nx, ny, nz) ? st[idx(nx, ny, nz)] : 0;
      if (ns === 1 || (s >= 2 && ns !== 0)) continue;
      if (k < 0) k = ink(x, y, z) ? 1 : 0;
      if (s === 1 && ns !== 1) emit(ball, x, y, z, f, ns >= 2 ? (k ? INKC : CUP) : (k ? INK : WHITE), occC);       // smooth skin or dimple wall/floor
      else if (s >= 2 && ns === 0) emit(plugs[s - 2], x, y, z, f, k ? INK : WHITE, occF);                         // the smooth skin over a dimple
    }
  }
  return { ball, plugs };
}
const geoOf = (B) => { const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  g.computeBoundingSphere(); return g; };

// ---------- tee box (voxel units; ball centre at the origin) ----------
function teeV() { const v = new Vox(); const W = ['#e4c48e', '#d9b67c', '#ebd0a0'];
  for (let y = GROUND - 2; y <= -36; y++) {
    const r = y >= -38 ? 9.2 - (y === -36 ? 0.8 : 0) : y >= -45 ? 3.2 + 6 * ((y + 45) / 7) ** 1.6 : 2.6;
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const q = Math.hypot(x, z); if (q > r) continue;
      if (y >= -37 && q < r - 1.6 && x * x + z * z + (y + 0) ** 2 < (R + 0.6) ** 2) continue;              // the cup
      v.set(x, y, z, W[Math.floor(hash3(x, y >> 1, z) * 3)]); } }
  return v; }
function turfV(lite) { const v = new Vox(); const X0 = -84, X1 = 84, Z0 = -78, Z1 = 34, DEEP = 11;
  const G = ['#2f7a3c', '#2b7238', '#33823f'], G2 = ['#3a8c46', '#36864a', '#3f9349'];
  const soil = (x, y, z) => { const d = GROUND - y, h = hash3(x, y, z);
    if (d <= 2) return h > 0.5 ? '#3b2a1e' : '#35251a';                                                  // dark loam under the turf
    if (h > 0.93) return h > 0.97 ? '#8b8f98' : '#767a84';                                               // pebbles
    if (d >= DEEP - 2) return h > 0.5 ? '#6e5a44' : '#66533e';
    return h > 0.5 ? '#5b4130' : '#54392a'; };
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const band = Math.floor((x + 200) / 14) & 1, C = band ? G2 : G;                                        // mowing stripes
    v.set(x, GROUND, z, C[Math.floor(hash3(x, z, 3) * 3)]);
    if (z === Z1) { for (let y = GROUND - DEEP; y < GROUND; y++) v.set(x, y, z, soil(x, y, z)); if (hash3(x, 7, 7) > 0.8) v.set(x, GROUND - 1, z + 1, G[Math.floor(hash3(x, 1, 7) * 3)]); }   // cut-away front with grass lip
    if (x === X0 || x === X1) for (let y = GROUND - DEEP; y < GROUND; y++) v.set(x, y, z, soil(x, y, z));
    const h = hash3(x, z, 11); if (h > (lite ? 0.93 : 0.86) && Math.abs(x) + Math.abs(z) > 14) { v.set(x, GROUND + 1, z, G2[Math.floor(h * 30) % 3]); if (h > 0.975) v.set(x, GROUND + 2, z, '#4aa055'); }   // tufts
  }
  // tee markers: two round navy-and-white markers either side of the tee box, a broken tee or two
  for (const mx of [-50, 50]) for (let x = -3; x <= 3; x++) for (let y = 0; y <= 5; y++) for (let z = -3; z <= 3; z++) {
    if (x * x + (y - 2.5) ** 2 * 1.3 + z * z > 10.5) continue; v.set(mx + x, GROUND + 1 + y, -38 + z, y >= 3 ? '#f1f3f7' : '#25407a'); }
  v.box(-30, GROUND + 1, 10, -24, GROUND + 1, 11, '#d9b67c'); v.box(-23, GROUND + 1, 9, -22, GROUND + 2, 12, '#e4c48e');
  v.box(30, GROUND + 1, 4, 34, GROUND + 1, 5, '#e4c48e');
  return v; }
function backV() { const v = new Vox();                                                                     // far fairway + green with the pin + a clubhouse
  for (let x = -110; x <= 110; x++) for (let z = -170; z <= -79; z++) v.set(x, GROUND - 1, z, ((Math.floor((z + 300) / 9)) & 1) ? '#21503a' : '#1c4732');
  for (let x = 38; x <= 72; x++) for (let z = -136; z <= -108; z++) { const e = ((x - 55) / 17) ** 2 + ((z + 122) / 13) ** 2; if (e <= 1) v.set(x, GROUND, z, e > 0.8 ? '#2d6b3c' : '#3c8a49'); }
  v.box(55, GROUND + 1, -122, 55, GROUND + 25, -122, '#e9edf2');
  // clubhouse (left, behind the trees' gap): pale walls, dark roof, warm windows
  const cx = -47, cz = -168;
  v.box(cx - 14, GROUND, cz - 5, cx + 14, GROUND + 11, cz + 5, (x, y) => (y % 4 === 0 ? '#9aa3b8' : '#a9b1c4'));
  for (let i = 0; i <= 6; i++) v.box(cx - 16 + i, GROUND + 12 + i, cz - 7, cx + 16 - i, GROUND + 12 + i, cz + 7, '#2a3049');
  for (const wx of [-10, -4, 2, 8]) v.box(cx + wx, GROUND + 4, cz + 6, cx + wx + 3, GROUND + 8, cz + 6, '#ffcf6a', true);
  return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disp = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  scene.environment = envTex; scene.environmentIntensity = 0.3; disp.push(envTex);
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const ballMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const darkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, color: 0x6a7aa0 });
  disp.push(solid, ballMat, glowMat, darkMat);
  const vobj = (vox, { cast = true, mat = solid, scale = 1 } = {}) => { const g = mesh(vox, { jitter: 0.05, scale }); const grp = new THREE.Group();
    if (g.solid) { disp.push(g.solid); const m = new THREE.Mesh(g.solid, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); }
    if (g.glow) { disp.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; })();
  disp.push(gTex);

  // ---- camera: ortho side view, a touch above ----
  const VW = 124, aspect = W / H, hh = VW / aspect / 2, pxPerUnit = W / VW;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize(), tgt = new THREE.Vector3();
  const look = (x, y, z, zoom) => { tgt.set(x, y, z); cam.position.copy(tgt).addScaledVector(dir, 800); cam.lookAt(tgt); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const camY = -73.5 + hh;                                                // turf's cut-away front edge sits at the bottom of the frame
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 2, scale: 1.0, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---- lights: raking warm key from the upper left (makes the dimples read), cool sky fill, cyan rim from behind right ----
  scene.add(new THREE.HemisphereLight(0x8fa6ff, 0x1c3a2a, 0.42));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(-190, 120, 45); key.castShadow = true;
  const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); Object.assign(key.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 600 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.35; key.shadow.radius = 3; scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0x6f86d8, 0.4); fill.position.set(150, 20, 140); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x8fe6ff, 1.5); rim.position.set(140, 60, -160); scene.add(rim);
  const gleam = new THREE.PointLight(0xffffff, 0, 200, 1.4); scene.add(gleam);

  // ---- world ----
  const world = new THREE.Group(); scene.add(world);
  world.add(vobj(turfV(lite))); world.add(vobj(teeV()));
  const back = vobj(backV(), { cast: false }); world.add(back);
  const pines = [[-64, -150, 30, 3], [-34, -200, 34, 5], [-14, -192, 28, 7], [8, -200, 36, 4], [28, -192, 28, 6], [64, -196, 32, 8], [80, -172, 28, 11], [-80, -170, 32, 2]];
  for (const [x, z, h, s] of pines) { const p = vobj(pine(Math.round(h / 3), s), { cast: false, scale: 3 }); p.position.set(x, GROUND - 1, z); p.traverse((o) => { if (o.material === solid) o.material = darkMat; }); world.add(p); }
  // soft contact shadow under the ball (the raking key throws the real one far off to the right)
  const csM = new THREE.MeshBasicMaterial({ map: gTex, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), csM); cs.rotation.x = -Math.PI / 2; cs.position.set(4, GROUND + 0.55, 0); world.add(cs); disp.push(cs.geometry, csM);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(46, 18), new THREE.MeshBasicMaterial({ map: gTex, color: 0xffb347, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  winGlow.position.set(-46, GROUND + 6, -160); world.add(winGlow); disp.push(winGlow.geometry, winGlow.material);
  // flag on the far green (cloth waves)
  const flagG = new THREE.Group(); flagG.position.set(55.5, GROUND + 21, -122); world.add(flagG);
  const flagV = new Vox(); for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) flagV.set(x, y, 0, (x + y) % 2 ? '#ffcf3a' : '#ffc21a');
  const flag = vobj(flagV, { cast: false }); flagG.add(flag);

  // ---- the ball ----
  const nEnd = Math.min(to, NSLOT);                                           // dimples shown at the end
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, C0, to <= 3 ? Math.min(C1, 1.7) : C1));
  const c1 = to <= 3 ? Math.min(C1, 1.7) : C1;
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return C0 + (c1 - C0) * (1 - Math.cbrt(1 - k)); };
  const dimAt = (t) => (to > 0 ? nEnd * (cntAt(t) / to) : 0);                  // real-valued dimples pressed at time t
  const drift = (t) => 0.22 * smooth(seg(t, 0, D));
  // press order: by longitude, so the dimple pressing in is always at the front-left limb; spin follows
  const dirs = slotDirs();
  const keyOf = new Float32Array(NSLOT); let order = Array.from({ length: NSLOT }, (_, k) => k);
  for (let k = 0; k < NSLOT; k++) { const L = Math.atan2(dirs[3 * k], dirs[3 * k + 2]); let a = (PUNCH - L) % TAU; if (a < 0) a += TAU; keyOf[k] = a; }
  order.sort((a, b) => keyOf[a] - keyOf[b]);
  const SPARSE = nEnd <= 24;
  if (nEnd > 0 && SPARSE) {                                                     // tiny guesses: press the slots nearest the front-left equator, in plain view
    const score = (k) => keyOf[k] + 2.4 * Math.abs(Math.asin(dirs[3 * k + 1]) - 0.1);
    const pick = order.slice().sort((a, b) => score(a) - score(b)).slice(0, nEnd).sort((a, b) => keyOf[a] - keyOf[b]), inPick = new Set(pick);
    order = [...pick, ...order.filter((k) => !inPick.has(k))];
  }
  const FL = SPARSE ? 0.8 : 0.4, FK = SPARSE ? 4 : 9, CPER = SPARSE ? 6 : 2;    // flash life / decay, chips per dimple
  const keys = order.map((k) => keyOf[k]);
  const psiOf = (c) => { if (c <= 0) return 0; const r = Math.min(Math.floor(c), NSLOT) ; const f = c - Math.floor(c);
    const a = r === 0 ? 0 : keys[r - 1], b = r < NSLOT ? keys[r] : TAU; return r >= NSLOT ? TAU : lerp(a, b, f); };
  const psiAt = (t) => psiOf(dimAt(t)) + drift(t);
  const B = buildBall(0.25 - psiAt(D), dirs);                                         // print faces the camera when the spin stops
  const ballG = new THREE.Group(); ballG.position.set(0, 0, 0); world.add(ballG);
  const ballGeo = geoOf(B.ball); disp.push(ballGeo);
  const ballMesh = new THREE.Mesh(ballGeo, ballMat); ballMesh.castShadow = true; ballMesh.receiveShadow = true; ballG.add(ballMesh);
  const P = { p: [], n: [], c: [], i: [] }, starts = new Int32Array(NSLOT + 1);
  for (let r = 0; r < NSLOT; r++) { const pl = B.plugs[order[r]], off = P.p.length / 3; starts[r] = P.i.length;
    for (const v of pl.p) P.p.push(v); for (const v of pl.n) P.n.push(v); for (const v of pl.c) P.c.push(v); for (const v of pl.i) P.i.push(v + off); }
  starts[NSLOT] = P.i.length;
  const plugGeo = geoOf(P); disp.push(plugGeo);
  const plugMesh = new THREE.Mesh(plugGeo, ballMat); plugMesh.receiveShadow = true; plugMesh.castShadow = false; ballG.add(plugMesh);
  const shownAt = (n) => { plugGeo.setDrawRange(starts[n], starts[NSLOT] - starts[n]); plugMesh.visible = n < NSLOT; };
  // press times per rank
  const tPress = new Float32Array(nEnd); for (let r = 0; r < nEnd; r++) tPress[r] = tAt(from + (to - from) * ((r + 1) / nEnd));
  // gold flash per new dimple (overlay, additive), white chips
  const NG = Math.min(nEnd, 220);
  const flashG = new THREE.BufferGeometry(); flashG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NG * 3 + 3), 3)); flashG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NG * 3 + 3), 3));
  const flashM = new THREE.PointsMaterial({ size: 7 * pxPerUnit, sizeAttenuation: false, map: gTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flashG, flashM); flash.frustumCulled = false; ov.add(flash); disp.push(flashG, flashM);
  const NC = lite ? 70 : 150, chipGeo = new THREE.BoxGeometry(1, 1, 1), chipMat = new THREE.MeshStandardMaterial({ color: 0xf3f5f8, roughness: 0.5 });
  const chips = new THREE.InstancedMesh(chipGeo, chipMat, NC); chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage); chips.frustumCulled = false; scene.add(chips); disp.push(chipGeo, chipMat);
  // landing sparkle + soft glow behind the press point
  const NS = 26, spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3));
  const spM = new THREE.PointsMaterial({ size: 4.2 * pxPerUnit, sizeAttenuation: false, map: gTex, color: 0xffd65a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const spark = new THREE.Points(spG, spM); spark.frustumCulled = false; ov.add(spark); disp.push(spG, spM);
  const haloM = new THREE.MeshBasicMaterial({ map: gTex, color: 0xffc21a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), haloM); ov.add(halo); disp.push(halo.geometry, haloM);

  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), M4 = new THREE.Matrix4();
  const worldDir = (k, psi, out) => { const x = dirs[3 * k], y = dirs[3 * k + 1], z = dirs[3 * k + 2], c = Math.cos(psi), s = Math.sin(psi); return out.set(x * c + z * s, y, -x * s + z * c); };
  const hideM = new THREE.Matrix4().makeScale(0, 0, 0);

  function update(t) {
    const cf = cntAt(t), count = t >= c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const dn = dimAt(t), shown = t >= c1 ? nEnd : Math.min(nEnd, Math.floor(dn + 1e-6)), ts = t - c1;
    const psi = psiAt(t);
    // ball: spin about Y; a tiny hop + settle on the tee when the count lands
    const hop = ts > 0 ? Math.max(0, Math.sin(Math.min(1, ts / 0.32) * Math.PI)) * 1.4 * Math.exp(-2 * ts) : 0;
    ballG.rotation.set(0, psi, 0); ballG.position.y = hop;
    shownAt(shown);
    // flashes on the newest dimples (front-facing only)
    const fp = flashG.attributes.position.array, fc = flashG.attributes.color.array; let nf = 0;
    for (let r = shown - 1; r >= 0 && nf < NG; r--) { const age = t - tPress[r]; if (age > FL) break; if (age < 0) continue;
      worldDir(order[r], psi, V); if (V.z < 0.12) continue; const a = Math.exp(-FK * age) * (SPARSE ? 1.5 : 1) * (r === nEnd - 1 && ts > 0 ? 1.6 : 1);
      fp[3 * nf] = V.x * (R + 1); fp[3 * nf + 1] = V.y * (R + 1) + hop; fp[3 * nf + 2] = V.z * (R + 1) + 4; fc[3 * nf] = 1 * a; fc[3 * nf + 1] = 0.78 * a; fc[3 * nf + 2] = 0.25 * a; nf++; }
    for (let i = nf; i < NG; i++) { fp[3 * i + 1] = -9999; }
    flashG.attributes.position.needsUpdate = true; flashG.attributes.color.needsUpdate = true;
    // chips: 2 per recent dimple, flung out of the cup, then fall (world space, from where the dimple was when pressed)
    let nc = 0;
    for (let r = shown - 1; r >= 0 && nc < NC; r--) { const age = t - tPress[r]; if (age > 0.6) break; if (age < 0) continue;
      const k = order[r]; worldDir(k, psiAt(tPress[r]), V); if (V.z < -0.2) continue;
      for (let s = 0; s < CPER && nc < NC; s++) { const h1 = hash3(k, s, 1), h2 = hash3(k, s, 2), h3 = hash3(k, s, 3);
        const vx = V.x * 16 + (h1 - 0.5) * 18 - 6, vy = V.y * 16 + 10 + h2 * 10, vz = V.z * 16 + (h3 - 0.5) * 10;
        const px = V.x * (R + 0.5) + vx * age, py = V.y * (R + 0.5) + vy * age - 45 * age * age, pz = V.z * (R + 0.5) + vz * age;
        if (py < GROUND + 0.5) continue;
        const sc = 0.9 * (1 - age / 0.6) + 0.2; E.set(age * 9 + h1 * 6, age * 7 + h2 * 6, 0); Q.setFromEuler(E); S3.set(sc, sc, sc); V.set(px, py, pz); M4.compose(V, Q, S3); chips.setMatrixAt(nc++, M4); } }
    for (let i = nc; i < NC; i++) chips.setMatrixAt(i, hideM);
    chips.instanceMatrix.needsUpdate = true;
    // warm halo at the press point while pressing; brightens on the last dimple
    const pressing = shown > 0 && t < c1 + 0.3 ? (t < c1 ? 0.35 * smooth(seg(t, C0, C0 + 0.2)) * (1 - 0.6 * seg(t, c1 - 0.5, c1)) : 0.55 * Math.exp(-6 * ts)) : 0;
    halo.position.set(Math.sin(PUNCH + drift(t)) * (R - 2), 4 + hop, Math.cos(PUNCH + drift(t)) * (R - 2) + 6); haloM.opacity = pressing;
    // landing sparkle around the last dimple
    const sp = spG.attributes.position.array;
    if (ts > 0 && ts < 0.7 && nEnd > 0) { worldDir(order[nEnd - 1], psi, V); const bx = V.x * (R + 1), by = V.y * (R + 1) + hop, bz = V.z * (R + 1) + 5;
      for (let i = 0; i < NS; i++) { const a = hash3(i, 1, 4) * TAU, rr = (6 + 14 * hash3(i, 2, 4)) * Math.sqrt(ts / 0.7); sp[3 * i] = bx + Math.cos(a) * rr; sp[3 * i + 1] = by + Math.sin(a) * rr * 0.9 + 3 * ts; sp[3 * i + 2] = bz; }
      spM.opacity = 1 - ts / 0.7; } else { for (let i = 0; i < NS; i++) sp[3 * i + 1] = -9999; spM.opacity = 0; }
    spG.attributes.position.needsUpdate = true;
    // gleam: a white point light sweeps over the ball's face after the land
    const gk = seg(t, c1 + 0.05, c1 + 0.6); gleam.intensity = ts > 0 ? 800 * Math.sin(gk * Math.PI) : 0; gleam.position.set(lerp(-60, 60, smooth(gk)), 30, 70);
    // flag waves
    flag.rotation.y = 0.25 * Math.sin(t * 5.2); flag.scale.x = 1 - 0.12 * (0.5 + 0.5 * Math.sin(t * 7.1));
    // camera: very slow push-in, then a breath out on the land
    look(0 + 3 * smooth(seg(t, 0, D)), camY, 0, 1.0 + 0.03 * smooth(seg(t, 0, c1)) - 0.015 * smooth(seg(t, c1, D)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return {
    D, update,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints) o.geometry?.dispose?.(); }); disp.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
