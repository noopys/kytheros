// Dec 10 (Kytheros Day 31) Q3 (index 2) answer animation: "Jenga tower" (How many wooden blocks are in a classic Jenga tower before anyone pulls one out?)
// A wooden plank table under the site's starry night sky. On the left, the classic wooden Jenga box (open, blocks inside out of sight) with the JENGA
// wordmark on its front. Pale beech Jenga blocks rise out of the open box and arc across, one per count tick, hover
// over their slot and drop into place in the classic pattern: three blocks per layer, each layer turned a quarter turn. The tower is turned a little so
// both alternating faces show (three end-grains on one face, one long side on the other). Blocks drawn = the guess, capped at 33 on screen; once the
// tower passes 10 layers the lower layers and the box slide down out of the bottom of the stage (endless: nothing shows a fixed total, so it never hints
// at the real number). At the guess the last block drops in, the finished tower gives a little Jenga wobble (it holds!) and gold sawdust sparkles burst
// from its top. The gold number still runs to the real guess (k/M/B/T).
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
export const UNIT = 'BLOCKS';
export const UNIT1 = 'BLOCK';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Qa']]; let i = n >= 1e15 ? 3 : n >= 1e12 ? 2 : n >= 1e9 ? 1 : 0, k = n / U[i][0], r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
  if (r >= 1000 && i < 3) { i++; r = 1; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, CAP = 33, PI = Math.PI;

// ---------------- block geometry: 1 voxel = 1 unit; a Jenga block is 3 : 1 : 0.6 (L : W : H) ----------------
// Local frame: length along x (0..BL-1), width along z (0..BW-1), thickness along y (0..BH-1). Ends (x = 0, BL-1) = end grain.
const BL = 15, BW = 5, BH = 3, GAP = 0.35;
const WOOD = ['#ecc890', '#e6c086', '#f0cf9a', '#e9c489'];   // pale beech, slight per-block variation
const GRAIN = '#d3a86a', GRAIN_D = '#c4985a', EDGE = '#c99c5e', END = '#d8ab6c', END_D = '#b98a4e', END_L = '#e6bf86';

function blockVox(variant) {
  const v = new Vox(); const base = WOOD[variant % WOOD.length];
  for (let x = 0; x < BL; x++) for (let y = 0; y < BH; y++) for (let z = 0; z < BW; z++) {
    let c = base;
    // long grain: streaks running along the length, on the long faces and the broad faces
    const streak = Math.floor(hash3(0, y + variant * 3, z) * 7);
    if ((x + streak) % 7 < 2 && hash3(Math.floor((x + streak) / 7), y, z + variant) < 0.7) c = GRAIN;
    // slightly darker arrises so each block reads as a separate piece
    if ((y === 0 || y === BH - 1) && (z === 0 || z === BW - 1)) c = EDGE;
    if (x === 0 || x === BL - 1) {   // end grain: darker, with a couple of growth-ring arcs
      const r = Math.hypot(y - 1, z - 2);
      c = r < 0.9 ? END_D : r < 1.8 ? END_L : END;
      if (y === 0 || y === BH - 1 || z === 0 || z === BW - 1) c = EDGE;
    }
    v.set(x, y, z, c);
  }
  return v;
}

// ---------------- Jenga box: wooden box with the sliding lid pushed open, JENGA wordmark on the front ----------------
const BOXW = '#d8a55e', BOXW_D = '#b8843f', BOXW_L = '#e8bd78', LID = '#cf9a54', INK = '#2a1a12';
const FONT = {   // 5x7 pixel letters
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
};
function boxVox() {
  const v = new Vox(); const X0 = 0, X1 = 33, Z0 = 0, Z1 = 9, Y1 = 9;   // outer size 34 x 10 x 10
  v.box(X0, 0, Z0, X1, Y1, Z1, BOXW);
  for (let x = X0; x <= X1; x++) { v.set(x, 0, Z1, BOXW_D); v.set(x, 0, Z0, BOXW_D); }
  // hollow inside
  v.box(X0 + 1, 2, Z0 + 1, X1 - 1, Y1, Z1 - 1, null);
  v.box(X0 + 1, 2, Z0 + 1, X1 - 1, 2, Z1 - 1, '#7a4f26');
  // wordmark on the front (+z) face (camera: +x is screen-right, +y is screen-up)
  const word = 'JENGA'; let sx = X0 + 2;
  for (const ch of word) { FONT[ch].forEach((r, ri) => { for (let i = 0; i < 5; i++) if (r[i] === '#') v.set(sx + i, 8 - ri, Z1, INK); }); sx += 6; }
  for (let x = X0; x <= X1; x++) { v.set(x, Y1, Z0, BOXW_L); v.set(x, Y1, Z1, BOXW_L); }
  return v;
}
function lidVox() { const v = new Vox(); v.box(0, 0, 0, 22, 1, 10, LID); for (let x = 0; x <= 22; x += 6) v.box(x, 1, 0, x, 1, 10, BOXW_D); v.box(0, 1, 0, 22, 1, 0, BOXW_L); return v; }

// ---------------- table ----------------
const TAB = ['#b5763c', '#ad6f37', '#bc7d42'], TAB_D = '#8a5426', TAB_L = '#c98a4c';
function tableVox() {
  const v = new Vox(); const PW = 8, ZB = -40, ZF = 110;   // back edge at z=-40: a table-top band across the lower ~55% of the stage, starry sky above it
  for (let x = -110; x <= 110; x++) for (let z = ZB; z <= ZF; z++) {
    const plank = Math.floor((z - ZB) / PW); let c = TAB[plank % 3];
    if ((z - ZB) % PW === 0) c = TAB_D;                                     // seams between planks run left-right across the screen (reads as a table top)
    const segLen = 46, o = (plank % 3) * 17, seg = Math.floor((x + 200 + o) / segLen);
    if ((x + 200 + o) % segLen === 0) c = TAB_D;                            // staggered board ends
    const h = hash3(seg, plank, 3); if (h < 0.12) c = TAB[(plank + 1) % 3];
    if (hash3(Math.floor(x / 4), plank, 8) < 0.08 && c !== TAB_D) c = TAB_L;  // grain flecks
    if (z === ZB || z === ZB + 1) c = TAB_D;                                // dark back edge against the sky
    v.set(x, -1, z, c);
  }
  return v;
}

const TGT_X = -10;                  // camera target x: keeps the Jenga box (left) and the tower (right) both in frame
const TX = 12;                      // tower centre x (hero, clear of the box on the left)
const TURN = 0.5;                   // tower yaw (radians) for the corner view
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 10, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = 0;
  const { c0, c1 } = TL; const P = 1.9;
  const lvAt = (t) => 1 - (1 - seg(t, c0, c1)) ** P;          // eased progress 0..1 of the count
  const tOfLv = (lv) => c0 + (1 - (1 - clamp01(lv)) ** (1 / P)) * (c1 - c0);
  const cntAt = (t) => to * lvAt(t);
  const N = Math.min(to, CAP);                                 // blocks drawn

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, envMapIntensity: 0.4 }); disposables.push(mat);
  const geoOf = (vox, o = {}) => { const { solid } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); return solid; };
  const add = (parent, g, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; };

  // frustum: at least 88 wide and 100 tall (design units), so short wide stages keep the whole picture
  const halfW = Math.max(44, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const AZ = 0.0, EL = 0.5;   // camera azimuth / elevation (radians): a corner view so both alternating faces of the tower show
  const dir = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)).normalize();
  const target = new THREE.Vector3();
  cam.position.copy(dir).multiplyScalar(800); cam.lookAt(0, 0, 0);

  const world = new THREE.Group(); scene.add(world);
  add(world, geoOf(tableVox(), { jitter: 0.025 }), { cast: false, recv: true });

  // Jenga box + its lid pushed back + loose blocks, to the left of the tower
  const props = new THREE.Group(); world.add(props);
  const box = new THREE.Group(); props.add(box); box.position.set(-17, 0, 3); box.rotation.y = 0.0;
  add(box, geoOf(boxVox(), { center: [16.5, 0, 4.5] }));
  const lid = new THREE.Group(); props.add(lid); lid.position.set(-17, 0, -9);
  add(lid, geoOf(lidVox(), { center: [11, 0, 5] }));
  const blockGeos = [0, 1, 2, 3].map((k) => geoOf(blockVox(k), { center: [(BL - 1) / 2, (BH - 1) / 2, (BW - 1) / 2] }));

  // tower blocks (instanced)
  const tower = new THREE.InstancedMesh(blockGeos[0], mat, Math.max(1, N)); tower.castShadow = true; tower.receiveShadow = true; tower.frustumCulled = false;
  const pivot = new THREE.Group(); pivot.position.set(TX, 0, 0); pivot.rotation.y = TURN; world.add(pivot); pivot.add(tower);   // 3/4 view of the tower while the camera stays front-on (level table edge)
  tower.count = N;
  const dummy = new THREE.Object3D();


  // lights: warm lamp key from upper left, cool sky fill, soft rim
  scene.add(new THREE.HemisphereLight('#ffe6c4', '#6a4528', 0.8));
  const key = new THREE.DirectionalLight('#fff1d8', 2.3); key.position.set(-50, 90, 40); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -90, right: 90, top: 120, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04; key.shadow.radius = 3; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9fc0ff', 0.7); rim.position.set(50, 40, -70); scene.add(rim);

  // sawdust + gold sparkle burst at the guess (screen-space overlay scene rendered on top)
  const ov = new THREE.Scene();
  const pxPerUnit = CH / (2 * halfH);
  const sprTex = (() => { const m = 32, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const al = Math.max(0, 1 - r) ** 1.2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * al); } const tx = new THREE.DataTexture(d, m, m); tx.needsUpdate = true; return tx; })(); disposables.push(sprTex);
  const NP = lite ? 26 : 44; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NP * 3), 3));
  const pm = new THREE.PointsMaterial({ size: 1.7 * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  const parts = new THREE.Points(pg, pm); parts.frustumCulled = false; ov.add(parts); disposables.push(pg, pm);
  const PCOL = ['#ffe08a', '#fff3c4', '#f2d3a0', '#ffd23f', '#e9c58c'];
  const pD = Array.from({ length: NP }, (_, i) => ({ a: PI * (0.12 + 0.76 * hash3(i, 1, 7)) + (hash3(i, 5, 7) < 0.5 ? 0 : PI), sp: 14 + hash3(i, 2, 7) * 26, ph: hash3(i, 3, 7), c: new THREE.Color(PCOL[i % 5]) }));
  { const ca = pg.attributes.color; pD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.0, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.3; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // block slot positions: layer L, index s in layer; even layers run along x, odd layers along z
  const ORD = [1, 0, 2];   // centre block of each layer goes down first, so a partial top layer is never one lonely block on the edge
  const slot = (i) => { const L = Math.floor(i / 3), s = ORD[i % 3], odd = L % 2 === 1; const off = (s - 1) * (BW + GAP);
    return { x: odd ? off : 0, y: L * BH + BH / 2, z: odd ? 0 : off, ry: odd ? PI / 2 : 0, L }; };

  // timing: block i lands when the eased progress reaches (i+1)/N, so the shown count reaches round(to*(i+1)/N)
  const tLand = (i) => tOfLv((i + 1) / N);
  const FLY = 0.4;                    // seconds a block is in the air before it lands
  const HOVER = 6;                    // hover height above the slot before the drop
  const layersOf = (placed) => Math.ceil(placed / 3);
  const VIS_LAYERS = 10;              // tower layers kept in view before the lower part slides out of the bottom
  const BASE_TY = 9;                 // camera target height at the start
  const drop = new THREE.Vector3();   // vertical scroll of the world

  // camera framing: fit design width >= 88 and put the tower nicely; screen-space mapping for particles
  const camRight = new THREE.Vector3(), camUp = new THREE.Vector3();
  const project = (v, out) => { const q = v.clone().sub(target); return out.set(q.dot(camRight) * cam.zoom, q.dot(camUp) * cam.zoom, 0); };
  const tmpP = new THREE.Vector3();

  // flight path of block i: the block comes up out of the open Jenga box (left), arcs across toward the tower while turning to
  // its layer's orientation, levels out hovering just above its own slot, then drops straight down into place. The whole path
  // stays inside the frame (the old path started 50 units to the right, off-screen, and tilted the block up on its end).
  const SRC = (() => { const wx = -15, wz = 3, dx = wx - TX, dz = wz;   // just above the open Jenga box, converted into the tower's pivot frame
    return { x: dx * Math.cos(TURN) - dz * Math.sin(TURN), y: 10, z: dx * Math.sin(TURN) + dz * Math.cos(TURN) }; })();
  function flight(s, t, tl) {
    const a = seg(t, tl - FLY, tl);
    const hx = s.x, hz = s.z;
    // cruise height: above the slot AND above the source, so the block always comes DOWN onto its slot (never slides in sideways)
    const cruise = Math.max(SRC.y + 5, s.y + BH + 7);
    const hy = cruise;
    const LIFT = 0.22, GLIDE = 0.7;        // fractions of the flight: lift out of the box, glide across, drop straight down
    let x, y, z;
    if (a < LIFT) {
      const k = smooth(seg(a, 0, LIFT));
      x = SRC.x; z = SRC.z; y = lerp(SRC.y, cruise, k);
    } else if (a < GLIDE) {
      const k = smooth(seg(a, LIFT, GLIDE));
      x = lerp(SRC.x, hx, k); z = lerp(SRC.z, hz, k); y = cruise + Math.sin(PI * k) * 2;
    } else {
      const k = seg(a, GLIDE, 1);
      x = hx; z = hz; y = lerp(hy, s.y, k * k);
    }
    return { x, y, z, tilt: 0 };
  }
  function update(t) {
    const lv = lvAt(t); const cnt = t >= c1 ? to : Math.min(to, Math.floor(to * lv + 1e-9));
    const placed = N ? Math.min(N, Math.floor(lv * N + 1e-9)) : 0;
    const fin = t - c1;
    // which block is being carried now
    let ci = -1; if (N > 0 && fin <= 0) { for (let i = 0; i < N; i++) { const tl = tLand(i); if (t < tl && t >= tl - FLY) { ci = i; break; } } if (ci < 0 && t < tLand(0) - FLY) ci = 0; }
    // scroll down once the tower is taller than VIS_LAYERS layers (the lower layers + box slide out of the bottom)
    const topLayers = layersOf(placed) + (ci >= 0 ? 0 : 0);
    // smooth scroll: the visible top follows the placed layers (and the block being carried), eased
    const carryTop = ci >= 0 ? slot(ci).L : 0;
    const topL = Math.max(layersOf(placed), carryTop + 1);
    const scrollTarget = Math.max(0, (topL - VIS_LAYERS) * BH);
    world.position.y = -scrollTarget;
    // framing: tower centre a bit right of middle, table fills the lower part; the camera follows the scroll so the top stays put
    const zoom = 1.4;
    target.set(TGT_X, BASE_TY, 0);
    cam.zoom = zoom; cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    camRight.setFromMatrixColumn(cam.matrixWorld, 0); camUp.setFromMatrixColumn(cam.matrixWorld, 1);

    // tower blocks
    for (let i = 0; i < N; i++) {
      const s = slot(i); const tl = tLand(i);
      let y = s.y, x = s.x, z = s.z, tilt = 0, vis = true;
      if (t >= tl) { const u = t - tl; y += u < 0.2 ? Math.sin(PI * u / 0.2) * 0.45 * Math.exp(-u * 7) : 0; }
      else if (i === ci) {
        ({ x, y, z, tilt } = flight(s, t, tl));
      } else vis = false;
      dummy.position.set(x, y, z); dummy.rotation.set(0, s.ry, tilt); dummy.scale.setScalar(vis ? 1 : 0); dummy.updateMatrix(); tower.setMatrixAt(i, dummy.matrix);
    }
    tower.instanceMatrix.needsUpdate = true;
    // finale: the finished tower gives a little Jenga wobble and holds
    const wob = fin > 0 ? Math.sin(fin * 13) * 0.06 * Math.exp(-fin * 2.0) : 0;
    tower.rotation.z = wob; tower.rotation.x = -wob * 0.5;
    // particles burst from the top of the tower at the guess
    { const a = pg.attributes.position; const k0 = fin > 0 ? clamp01(fin / 0.95) : 0; const on = k0 > 0 && k0 < 1;
      const s = N ? slot(N - 1) : { x: 0, y: 0, z: 0 };
      drop.set(s.x + TX, s.y + BH / 2 + world.position.y, s.z);
      pD.forEach((p, i) => { const tt = k0 * (0.5 + p.ph * 0.5); const r = p.sp * tt;
        a.setXYZ(i, on ? drop.x + Math.cos(p.a) * r * 1.2 : -9999, on ? drop.y + Math.abs(Math.sin(p.a)) * r * 0.8 - tt * tt * 22 : -9999, 0); });
      a.needsUpdate = true; pm.opacity = 0.95 * (1 - k0 ** 3); }
    return { count: cnt, settle: fin > 0 ? Math.exp(-6 * fin) * Math.sin(fin * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry?.dispose(); }); tower.dispose(); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
