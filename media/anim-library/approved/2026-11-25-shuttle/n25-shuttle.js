// Nov 25 (Kytheros Day 16) answer animation: "Mission Control Trail".
// A voxel Space Shuttle stack (white orbiter with black nose + wing edges, orange external tank, twin white SRBs) lifts off the pad
// and pitches over toward orbit. Every tick of the count pins one colourful mission patch onto the exhaust trail behind it, and when the
// count lands on the guess the twin boosters separate. The patches only ever go up to the player's number, so nothing hints at the answer.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';

export const UNIT = 'MISSIONS';
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const outBack = (k) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };

// ------------------------------------------------------------------ models (1 voxel = 1 unit; scene scales the groups)
const C = {
  white: '#f4f5f8', whiteD: '#d9dde8', whiteS: '#c4c9d8', black: '#1b1c28', blackL: '#2f3142', steel: '#5b6078', steelD: '#3a3e52',
  et: '#ec7b2a', etD: '#c9601d', etL: '#f7974a', etBand: '#b5531a', blue: '#2a4ad0', red: '#d8322c', gold: '#ffc21a',
  pad: '#9ea3b4', padD: '#767b8e', padL: '#c1c5d3', conc: '#b6baca', grass: '#5cc23a', grassD: '#3f9a2c', grassL: '#86dc4e', sand: '#f2d48a', sandD: '#dcb86a',
  tower: '#cf4a2c', towerD: '#a03520', towerL: '#e8694a', rust: '#7a4030',
};

function cylY(v, cx, cz, y0, y1, r, colorFn) {
  for (let y = y0; y <= y1; y++) { const rr = typeof r === 'function' ? r(y) : r; const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z <= rr * rr + 0.35) v.set(cx + x, y, cz + z, colorFn(x, y, z, rr)); }
}

/** Orbiter, local origin: tail end y=0, centre-line x=0,z=0, nose +y, top (payload doors, tail fin) +z, belly -z. */
function orbiter() {
  const v = new Vox();
  const hwAt = (y) => (y < 30 ? 3 : Math.max(0.6, 3 - (y - 30) * 0.17));
  const zlo = (y) => (y < 30 ? -3 : -3 + (y - 30) * 0.16);
  const zhi = (y) => (y < 33 ? 3 : 3 - (y - 33) * 0.16);
  for (let y = 0; y <= 44; y++) {
    const hw = Math.round(hwAt(y)), lo = Math.round(zlo(y)), hi = Math.round(zhi(y));
    for (let x = -hw; x <= hw; x++) for (let z = lo; z <= hi; z++) {
      if (hw >= 3 && Math.abs(x) === hw && (z === lo || z === hi)) continue;          // rounded corners
      let c = C.white;
      if (z <= lo + 1) c = C.black;                                                  // belly tiles
      else if (Math.abs(x) === hw && z <= lo + 2) c = C.black;
      if (y >= 39) c = C.black;                                                     // black nose cone
      if (y < 3) c = C.whiteS;
      v.set(x, y, z, c);
    }
  }
  // cockpit windows + bay door seam + flag/worm marks
  for (const [y, x0, x1] of [[35, -2, 2], [34, -1, 1]]) for (let x = x0; x <= x1; x++) { const z = Math.round(zhi(y)); v.set(x, y, z, C.black); }
  for (let y = 9; y <= 29; y++) v.set(0, y, 3, C.whiteD);
  for (let x = -2; x <= 2; x++) v.set(x, 22, 3, C.red);
  // OMS pods
  for (const s of [-1, 1]) { v.box(s * 3, 1, 2, s * 4, 9, 4, C.white); v.box(s * 3, 1, 4, s * 4, 1, 4, C.whiteD); v.set(s * 3, 0, 3, C.black); v.set(s * 4, 0, 3, C.black); v.set(s * 3, 0, 4, C.black); v.set(s * 4, 0, 4, C.black); }
  // main engines
  for (const [x, z] of [[-1.5, 0.5], [1.5, 0.5], [0, 2.5]]) { const X = Math.round(x), Z = Math.round(z); v.box(X, -2, Z, X + (x > 0 ? 0 : 0), -1, Z + 1, C.steelD); v.set(X, -2, Z, C.steel); v.set(X, -2, Z + 1, C.black); }
  v.box(-1, -2, 0, 0, -1, 1, C.steelD); v.box(1, -2, 0, 2, -1, 1, C.steelD); v.box(-1, -2, 2, 0, -1, 3, C.steelD);
  // vertical tail fin (swept back)
  for (let z = 3; z <= 17; z++) {
    const yle = Math.round(15 - 0.55 * (z - 3)), yte = z > 9 ? 3 : 3;
    for (let y = yte; y <= yle; y++) {
      let c = z >= 16 ? C.black : y <= 5 ? C.whiteD : C.white; if (y >= yle - 0 && z > 4) c = C.black === c ? c : C.whiteD;
      v.set(0, y, z, c); if (z <= 8) { v.set(-1, y, z, c); v.set(1, y, z, c); } else if (z <= 12 && y < yle) v.set(1, y, z, c);
    }
  }
  // wings (delta) + strake
  for (const s of [-1, 1]) {
    for (let x = 3; x <= 14; x++) {
      const yle = Math.round(26 - 2 * (x - 3)); const ytr = x >= 12 ? 3 : 2;
      for (let y = ytr; y <= yle; y++) for (const z of [-2, -1]) {
        let c = z === -2 ? C.black : C.white; if (y >= yle - 1) c = C.black; else if (y <= ytr + 1) c = z === -1 ? C.whiteD : C.black;
        v.set(s * x, y, z, c);
      }
    }
    for (let y = 26; y <= 34; y++) { const xe = 3 + Math.floor((34 - y) * 0.28); for (let x = 3; x <= xe; x++) for (const z of [-2, -1]) v.set(s * x, y, z, z === -2 || x === xe ? C.black : C.white); }
  }
  for (let x = 8; x <= 11; x++) for (let y = 8; y <= 10; y++) v.set(-x, y, -1, y === 10 ? C.red : C.blue);   // flag on the port wing
  return v;
}

/** External tank + orbiter, base of the tank at y=0, axis x=0,z=0. */
function tankAndOrbiter() {
  const v = new Vox();
  const etR = (y) => (y < 0 ? 4.6 : y <= 43 ? 5.5 : 5.5 * Math.pow(Math.max(0, 1 - Math.pow((y - 43) / 15, 1.9)), 0.62) + 0.3);
  cylY(v, 0, 0, -1, 57, etR, (x, y, z, r) => {
    if (y >= 31 && y <= 36) return C.etBand;                                      // intertank
    if (y < 1) return C.etD;
    return x < -r * 0.45 ? C.etD : x > r * 0.45 ? C.etL : C.et;
  });
  v.set(0, 58, 0, C.white); v.set(0, 59, 0, C.white); v.set(0, 60, 0, C.white); v.set(0, 61, 0, C.red);
  v.add(orbiter(), 0, 3, 9);
  return v;
}

/** Solid rocket booster, base of the nozzle at y=-5. */
function srb() {
  const v = new Vox();
  cylY(v, 0, 0, -5, -3, (y) => 1.6 + (y + 5) * -0.0 + (y === -5 ? 0.9 : y === -4 ? 0.5 : 0), () => C.steelD);   // nozzle bell
  cylY(v, 0, 0, -2, 0, 3, (x, y) => (y === 0 ? C.whiteS : C.white));                                           // aft skirt
  cylY(v, 0, 0, 1, 40, 2.5, (x, y, z) => ((y === 10 || y === 21 || y === 31) ? C.whiteS : (x < 0 && z >= 0 ? C.whiteD : C.white)));
  cylY(v, 0, 0, 41, 51, (y) => 2.5 * Math.pow(Math.max(0, 1 - Math.pow((y - 41) / 11, 1.8)), 0.6) + 0.2, (x, y) => (y >= 50 ? C.black : C.white));
  for (let y = 2; y <= 9; y++) for (const z of [-3]) v.set(0, y, 0, C.white);
  return v;
}

/** Mission patch, 9x9 disc facing +z; variant picks the colours. */
const PATCHES = [['#2a4ad0', '#ffc21a'], ['#d8322c', '#ffffff'], ['#7a3ad8', '#ffd23f'], ['#12a6a0', '#ffffff'], ['#ff8a1f', '#17122b'], ['#2fa84a', '#ffd23f']];
function patch(i) {
  const [fill, dot] = PATCHES[i % PATCHES.length]; const v = new Vox();
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const d = Math.hypot(x, y); if (d > 4.4) continue;
    const c = d > 3.3 ? '#f6f4ee' : (Math.abs(x) <= 1 && Math.abs(y) <= 1) || (Math.abs(x) + Math.abs(y) === 2 && x * y === 0 && false) ? dot : (y - x > 1 && y - x < 3 && d < 3.3 ? '#ffffff' : fill);
    v.set(x, y, 0, c); v.set(x, y, 1, d > 3.3 ? '#cfcab8' : fill); }
  v.set(0, 2, 0, dot); v.set(0, -2, 0, dot); v.set(2, 0, 0, dot); v.set(-2, 0, 0, dot);
  return v;
}

/** Launch tower (fixed service structure): red lattice, white platforms, lightning mast. Base y=0, x=0,z=0. */
function launchTower(h = 66) {
  const v = new Vox();
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) v.box(x, 0, z, x, h, z, C.tower);
  for (let y = 0; y <= h; y += 11) { v.box(-3, y, -3, 3, y, 3, C.white); if (y > 0) { v.box(-2, y, -2, 2, y, 2, C.whiteD); } }
  for (let y = 0; y < h - 1; y += 11) { for (const s of [-3, 3]) { v.line([s, y, -3], [-s, y + 11, -3], C.towerD); v.line([s, y, 3], [-s, y + 11, 3], C.towerD); v.line([-3, y, s], [-3, y + 11, -s], C.towerD); v.line([3, y, s], [3, y + 11, -s], C.towerD); } }
  v.box(-1, h + 1, -1, 1, h + 1, 1, C.white); v.box(0, h + 2, 0, 0, h + 12, 0, C.white); v.set(0, h + 12, 0, C.red); v.set(0, h + 8, 0, C.red); v.set(0, h + 4, 0, C.red);
  // service arms toward the stack (+x side), crew-access arm
  v.box(4, h - 24, -1, 12, h - 24, 1, C.whiteD); v.box(4, h - 24, -1, 12, h - 23, -1, C.white); v.box(12, h - 25, -2, 13, h - 22, 2, C.white);
  v.box(4, h - 44, -1, 12, h - 44, 1, C.whiteD); v.box(12, h - 45, -2, 13, h - 42, 2, C.white);
  v.box(4, 8, -1, 10, 8, 1, C.whiteD);
  return v;
}
function lightningMast(h = 60) { const v = new Vox(); v.box(0, 0, 0, 0, h, 0, C.whiteD); v.box(-1, 0, -1, 1, 3, 1, C.steel); v.set(0, h + 1, 0, C.red); for (let y = 6; y < h; y += 12) v.box(-1, y, 0, 1, y, 0, C.white); return v; }
function padMound() {
  const v = new Vox();
  v.box(-20, 0, -12, 20, 3, 12, C.conc); v.box(-20, 4, -12, 20, 4, 12, C.padL); v.box(-9, 4, -5, 9, 4, 5, C.padD);
  for (let x = -20; x <= 20; x++) for (const z of [-12, 12]) v.set(x, 5, z, C.pad);
  v.box(-8, 5, -4, 8, 6, 4, C.padD);                                         // flame deflector hump
  for (const s of [-1, 1]) v.box(s * 8, 5, -5, s * 8, 7, 5, C.padL);
  return v;
}
function groundSlab(w0, w1, d0, d1) {
  const v = new Vox(); for (let x = w0; x <= w1; x++) for (let z = d0; z <= d1; z++) { const k = hash3(x, 3, z); v.set(x, 0, z, k < 0.1 ? C.grassL : k < 0.28 ? C.grassD : C.grass); v.set(x, -1, z, C.grassD); } return v;
}
function beach(w0, w1, d0, d1) { const v = new Vox(); for (let x = w0; x <= w1; x++) for (let z = d0; z <= d1; z++) { const k = hash3(x, 5, z); v.set(x, 0, z, k < 0.2 ? C.sandD : C.sand); v.set(x, -1, z, C.sandD); } return v; }
function palmTree(h = 12, seed = 1) {
  const v = new Vox(); for (let y = 0; y < h; y++) v.set(Math.round(Math.sin(y * 0.25 + seed) * 1.2), y, 0, y % 2 ? '#8a5a30' : '#a8703c');
  const tx = Math.round(Math.sin((h - 1) * 0.25 + seed) * 1.2);
  for (const [dx, dz, dy] of [[1, 0, 0], [2, 0, -1], [3, 0, -2], [-1, 0, 0], [-2, 0, -1], [-3, 0, -2], [0, 1, 0], [0, 2, -1], [0, 3, -2], [0, -1, 0], [0, -2, -1], [0, -3, -2]]) v.set(tx + dx, h + dy, dz, dy === 0 ? '#4fb048' : '#2f8a3a');
  v.set(tx, h, 0, '#2f8a3a'); v.set(tx, h + 1, 0, '#4fb048'); return v;
}
function cloudVox(seed = 1, s = 6) {
  const v = new Vox(); const r = (i) => hash3(seed, i, 7);
  for (let i = 0; i < 6; i++) { const cx = (r(i) - 0.5) * s * 1.8, cy = r(i + 9) * s * 0.3, cz = (r(i + 19) - 0.5) * s * 0.5, rr = s * (0.32 + r(i + 29) * 0.28);
    for (let x = -rr; x <= rr; x++) for (let y = -rr; y <= rr; y++) for (let z = -rr; z <= rr; z++) if (x * x + y * y * 1.8 + z * z <= rr * rr && y > -rr * 0.4) v.set(Math.round(cx + x), Math.round(cy + y), Math.round(cz + z), y > 0 ? '#ffffff' : '#dbe5f6'); }
  return v;
}

// ------------------------------------------------------------------ scene
export function createScene({ canvas, W, H, from = 0, to = 12, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3; pmrem.dispose();
  const disposables = [];
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);
  const dummy = new THREE.Object3D(); const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpC = new THREE.Color();

  // ---- count progress (rises, then settles) and rocket arclength
  const pOf = (t) => { const k = seg(t, TL.c0, TL.c1); return 0.5 * smooth(k) + 0.5 * (1 - (1 - k) ** 1.8); };
  const TAB = 400; const pTab = []; for (let i = 0; i <= TAB; i++) pTab.push(pOf(TL.c0 + (TL.c1 - TL.c0) * i / TAB));
  const timeOfP = (p) => { let lo = 0, hi = TAB; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pTab[m] < p) lo = m; else hi = m; } return TL.c0 + (TL.c1 - TL.c0) * ((lo + (p - pTab[lo]) / Math.max(1e-9, pTab[hi] - pTab[lo])) / TAB); };
  const popTime = (i) => (to <= 0 ? 9 : timeOfP(Math.min(1, (i + 1 - 1e-4) / to)));        // patch i is pinned when the count reaches i+1
  const S = 58, TQ = 2.9, SQ = 1.45; const sC1 = S * Math.pow(TL.c1 / TQ, SQ), vC1 = S * SQ / TQ * Math.pow(TL.c1 / TQ, SQ - 1);
  const sOf = (t) => (t <= TL.c1 ? S * Math.pow(clamp01(t / TQ), SQ) : sC1 + vC1 * 0.45 * (t - TL.c1));                                        // rocket arclength: accelerates
  const theta = (s) => 1.02 * smooth(clamp01(s / (S * 1.0))) ** 1.1;                         // pitch from vertical (rad)
  // path table: centre of the stack in env coordinates, arclength -> position
  const NP = 500, SMAX = S * 1.4; const px = [0], py = [0];
  for (let i = 1; i <= NP; i++) { const s0 = (i - 1) / NP * SMAX, s1 = i / NP * SMAX, sm = (s0 + s1) / 2, th = theta(sm); px.push(px[i - 1] + Math.sin(th) * (s1 - s0)); py.push(py[i - 1] + Math.cos(th) * (s1 - s0)); }
  const P = (s) => { const f = clamp01(s / SMAX) * NP, i = Math.min(NP - 1, Math.floor(f)), k = f - i; return [lerp(px[i], px[i + 1], k), lerp(py[i], py[i + 1], k)]; };
  const FOLLOW = 0.4, CLK = 2.0, RS = 0.92, X0 = -14, Y0 = -14;   // camera follows 60% of the path; rocket scale; start centre (world)

  // ---- groups
  const env = new THREE.Group(); scene.add(env);
  const gnd = new THREE.Group(); env.add(gnd);                  // pad + ground: sinks away faster once the stack clears the tower                 // scrolls with the path
  const rocket = new THREE.Group(); scene.add(rocket);          // follows the path (pitch group, yaw group, stack)
  const pitchG = new THREE.Group(); rocket.add(pitchG); const yawG = new THREE.Group(); pitchG.add(yawG); yawG.scale.setScalar(RS);
  const stackG = new THREE.Group(); stackG.position.y = -28; yawG.add(stackG);
  const mats = { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 }) }; disposables.push(mats.solid);
  const obj = (vox, o = {}) => toObject(vox, { jitter: 0.035, ...o });

  // ---- the stack
  stackG.add(obj(tankAndOrbiter()));
  const srbL = new THREE.Group(), srbR = new THREE.Group(); const srbV = srb();
  [[srbL, -8.4], [srbR, 8.4]].forEach(([g, x]) => { g.position.set(x, 0, 0); g.add(obj(srbV)); stackG.add(g); });
  // ---- engine flames (glowing cubes, rebuilt each frame in stack-local units)
  const NF = 260; const flame = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), NF); flame.frustumCulled = false; flame.setColorAt(0, tmpC.set('#fff')); stackG.add(flame); disposables.push(flame.material);
  const FL = [[-8.4, -5, 0, 2.9, 34, 0], [8.4, -5, 0, 2.9, 34, 1], [-1.5, 1, 10.5, 1.4, 20, 2], [1.5, 1, 10.5, 1.4, 20, 3], [0, 3, 10.5, 1.4, 20, 4]];   // x, y0, z, radius, length, id
  const FCOL = ['#ffffff', '#fff6c0', '#ffe27a', '#ffb02e', '#ff7a1f', '#e8431a', '#a82a1a'];
  const SPN = 22; const sparks = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), SPN); sparks.frustumCulled = false; sparks.setColorAt(0, tmpC.set('#fff')); stackG.add(sparks); disposables.push(sparks.material);
  for (let i = 0; i < SPN; i++) sparks.setMatrixAt(i, zero);

  // ---- environment: ground, pad, towers, beach/ocean, palms, clouds
  const PAD_Y = Y0 - 28 * RS - 3.6 * RS;     // pad top (env == world coordinates at the start)
  const addEnv = (o, x, y, z, s = 1, par = gnd) => { o.position.set(x, y, z); o.scale.setScalar(s); par.add(o); return o; };
  const G = obj(groundSlab(-110, 40, -34, 14), { castShadow: false }); addEnv(G, X0, PAD_Y - 3.6 * RS - 0.4, 0, 1.0);
  addEnv(obj(beach(41, 52, -34, 14), { castShadow: false }), X0, PAD_Y - 3.6 * RS - 0.4, 0, 1.0);
  const seaG = new THREE.BoxGeometry(150, 3, 70); const seaM = new THREE.MeshStandardMaterial({ color: '#2f8ae0', roughness: 0.35, metalness: 0.1 }); disposables.push(seaG, seaM);
  const sea = new THREE.Mesh(seaG, seaM); sea.receiveShadow = true; addEnv(sea, X0 + 53 + 75, PAD_Y - 3.6 * RS - 1.0, -10); sea.position.y += 0;
  const padO = obj(padMound()); addEnv(padO, X0, PAD_Y - 3.6 * RS + 0.1, 0, 1); padO.position.y = PAD_Y - 3.4 * RS - 0.3; padO.scale.setScalar(RS);
  const tw = obj(launchTower(62)); addEnv(tw, X0 - 15.5 * RS, PAD_Y + 0.9, -1, RS);
  for (const [dx, dz, h] of [[-52, -22, 46], [28, -26, 46], [44, 8, 46]]) addEnv(obj(lightningMast(h)), X0 + dx * RS, PAD_Y + 0.9, dz, RS);
  const tank = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshStandardMaterial({ color: '#f4f5f8', roughness: 0.5 })); disposables.push(tank.geometry, tank.material); tank.castShadow = true;
  addEnv(tank, X0 - 38, PAD_Y + 10, -16);
  const tankLeg = obj((() => { const v = new Vox(); v.box(-1, 0, -1, 1, 10, 1, C.whiteD); return v; })()); addEnv(tankLeg, X0 - 38, PAD_Y + 0.9, -16, 1);
  for (const [x, z, h, sd] of [[X0 + 48, 6, 12, 1], [X0 + 44, -8, 10, 2], [X0 + 50, -18, 13, 3], [X0 - 54, 6, 11, 4], [X0 - 70, -10, 12, 5]]) addEnv(obj(palmTree(h, sd)), x, PAD_Y - 3.6 * RS + 0.7, z, 1.0);
  // far buildings (VAB)
  const vab = obj((() => { const v = new Vox(); v.box(-14, 0, -6, 14, 34, 6, C.whiteD); v.box(-14, 0, -6, 14, 0, 6, C.padD); for (let y = 6; y <= 30; y += 12) v.box(-14, y, 7, 14, y + 1, 7, C.whiteS); v.box(-10, 8, 6, -4, 33, 6, C.black); v.box(4, 8, 6, 10, 33, 6, C.black); v.box(-9, 32, 7, -7, 34, 7, C.blue); v.box(-14, 35, -6, -10, 35, 6, C.whiteS); return v; })(), { castShadow: false });
  addEnv(vab, X0 - 70, PAD_Y + 0.9, -24, 1.0);
  const clouds = new THREE.Group(); scene.add(clouds); const cloudList = [];
  const mkCloud = (seed, s, sx, sy, tm) => { const o = obj(cloudVox(seed, s), { jitter: 0.02, castShadow: false }); const [qx, qy] = P(sOf(tm)); o.position.set(sx + CLK * qx, sy + CLK * qy, -28 - hash3(seed, 1, 1) * 8); clouds.add(o); cloudList.push(o); return o; };
  [[1, 7, 30, -8, 0.7], [2, 9, -34, 8, 1.0], [3, 6, 34, 26, 1.25], [4, 10, -24, -14, 1.45], [5, 8, 26, 4, 1.7], [6, 9, -36, 20, 1.9], [7, 7, 14, -26, 2.1], [8, 8, 38, -10, 2.3]].forEach(([sd, s, dx, dy, tm]) => mkCloud(sd, s, dx, dy, tm));

  // ---- exhaust smoke (cubes in env coordinates, emitted along the path)
  const RATE = 95, LIFE = 1.5; const NS = Math.ceil(RATE * LIFE) + 4;
  const smoke = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, emissive: '#aab2c6', emissiveIntensity: 0.45 }), NS); smoke.frustumCulled = false; smoke.setColorAt(0, tmpC.set('#fff')); env.add(smoke); disposables.push(smoke.material);
  smoke.castShadow = false;
  const SMC = ['#ffffff', '#eef1f8', '#dfe4ef', '#c9d0e0', '#f6f2ea'];

  // ---- mission patches (instanced per colour variant), pinned along the trail
  const NV = PATCHES.length;
  const patchGeo = []; for (let v = 0; v < NV; v++) { const o = obj(patch(v), { jitter: 0.02 }); patchGeo.push(o.children[0].geometry); }
  const patchMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 }); disposables.push(patchMat, ...patchGeo);
  const patchInst = patchGeo.map((g, v) => { const n = Math.max(1, Math.ceil((to - v) / NV)); const m = new THREE.InstancedMesh(g, patchMat, n); m.castShadow = true; m.frustumCulled = false; env.add(m); inst0(m); return m; });
  function inst0(m) { for (let j = 0; j < m.instanceMatrix.count; j++) m.setMatrixAt(j, zero); }
  const PSIZE = Math.max(3.4, Math.min(9, 1.5 * (sC1) / Math.max(1, to)));   // world diameter of one patch
  const PSC = PSIZE / 9;
  const sPatch = []; for (let i = 0; i < to; i++) sPatch.push(sOf(popTime(i)));

  // ---- lights
  scene.add(new THREE.HemisphereLight('#dfeeff', '#4a4660', 1.05));
  const key = new THREE.DirectionalLight('#fff3e0', 2.0); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 500 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.08; key.shadow.radius = 3; scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#9fc0ff', 0.6); rim.position.set(80, 40, -60); scene.add(rim);
  const glowL = new THREE.PointLight('#ff9a3a', 0, 90, 1.5); scene.add(glowL);

  // ---- camera (orthographic, 3/4 side view), sky + stars ride on the camera
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1500); scene.add(cam);
  const dir = new THREE.Vector3(0, 0.3, 1).normalize(); const FRAME = 104;
  const hh = FRAME / 2; cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
  const camBase = new THREE.Vector3().copy(dir).multiplyScalar(700); cam.position.copy(camBase); cam.lookAt(0, 0, 0);
  const skyU = { uA: { value: 0 }, uAsp: { value: aspect } };
  const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, depthWrite: false, depthTest: false, transparent: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uA; uniform float uAsp;
      vec3 srgb(vec3 c){ return pow(c, vec3(2.2)); }
      void main(){
        float a = uA;
        vec3 topL = mix(mix(vec3(0.30,0.62,1.0), vec3(0.09,0.20,0.62), smoothstep(0.0,0.45,a)), vec3(0.025,0.04,0.16), smoothstep(0.35,0.9,a));
        vec3 botL = mix(mix(vec3(0.86,0.95,1.0), vec3(0.34,0.58,0.92), smoothstep(0.0,0.4,a)), vec3(0.04,0.07,0.24), smoothstep(0.4,0.95,a));
        vec3 c = mix(botL, topL, pow(vUv.y, 0.8));
        // distant Earth limb rising into view with altitude
        vec2 p = vec2((vUv.x-0.5)*uAsp, vUv.y);
        float cy = -2.6 + 0.55*smoothstep(0.45, 1.0, a) ; float R = 2.9; float d = length(p - vec2(0.0, cy));
        float on = smoothstep(0.42, 0.8, a);
        float inside = 1.0 - smoothstep(R-0.012, R+0.012, d);
        float rimG = exp(-abs(d-R)*22.0) * on * 0.9;
        vec3 earth = mix(vec3(0.10,0.34,0.78), vec3(0.18,0.52,0.92), smoothstep(R-0.5, R, d));
        c = mix(c, earth, inside*on);
        c += vec3(0.35,0.62,1.0)*rimG*smoothstep(R-0.2,R+0.05,d)*(1.0-inside*0.0);
        gl_FragColor = vec4(c, 1.0); }` });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2 * hh * aspect * 1.02, 2 * hh * 1.02), skyMat); sky.position.set(0, 0, -1200); sky.renderOrder = -10; sky.frustumCulled = false; cam.add(sky); disposables.push(sky.geometry, skyMat);
  const NST = 70; const stars = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NST); stars.frustumCulled = false; cam.add(stars); disposables.push(stars.material);
  const stP = []; for (let i = 0; i < NST; i++) stP.push([hash3(i, 1, 1), hash3(i, 2, 1), hash3(i, 3, 1), hash3(i, 4, 1)]);
  stars.renderOrder = -9; stars.material.depthTest = false; stars.material.depthWrite = false;

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 3, scale: 1.0, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const hv = new THREE.Vector3();
  function update(t) {
    const p = pOf(t); const count = Math.min(to, Math.max(from, Math.floor(to * p + 1e-6))); const ts = t - TL.c1;
    const s = sOf(t); const [pxs, pys] = P(s); const th = theta(s);
    const ax = X0 + pxs - FOLLOW * pxs, ay = Y0 + pys - FOLLOW * pys;              // rocket world position
    env.position.set(-FOLLOW * pxs, -FOLLOW * pys, 0); clouds.position.set(-CLK * pxs, -CLK * pys, 0); gnd.position.set(-14 * smooth(seg(t, 0.9, 2.0)), -70 * smooth(seg(t, 0.9, 2.0)), 0); gnd.visible = t < 2.1;
    const [ex, ey] = [0, 0];
    // liftoff rumble
    const shake = (1 - smooth(seg(t, 0.0, 0.9))) * 0.35; const sx = Math.sin(t * 90) * shake, sy = Math.sin(t * 77 + 1) * shake;
    cam.position.set(camBase.x + sx, camBase.y + sy, camBase.z); cam.lookAt(sx, sy, 0);
    rocket.position.set(ax, ay, 0); pitchG.rotation.z = -th;
    yawG.rotation.y = -0.95 + 0.4 * smooth(seg(t, 0, TL.D));
    // sky altitude
    const alt = clamp01(pys / (P(S * 1.0)[1] * 1.05)); skyU.uA.value = alt; clouds.visible = alt < 0.85;
    // stars (screen space, fade in with altitude)
    const sv = smooth(seg(alt, 0.5, 0.9));
    for (let i = 0; i < NST; i++) { const [a, b, c, d] = stP[i]; const vis = sv > c * 0.8 + 0.05 ? 1 : 0; const tw = 0.75 + 0.25 * Math.sin(t * (3 + d * 5) + i);
      const x = (((a - t * 0.012 * (0.4 + d)) % 1) + 1) % 1; dummy.position.set((x - 0.5) * 2 * hh * aspect, (b - 0.5) * 2 * hh, -900); const z = vis * (0.3 + 0.55 * d) * tw; dummy.scale.setScalar(Math.max(0.0001, z * 1.0)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }
    stars.instanceMatrix.needsUpdate = true;

    // ---- flames
    let nf = 0; const ign = smooth(seg(t, -0.05, 0.12)); const sep = ts > 0 ? 1 : 0;
    const flick = (k) => 0.82 + 0.18 * Math.sin(t * 60 + k * 11) + 0.1 * Math.sin(t * 37 + k * 5);
    for (const [fx, fy, fz, fr, fl, id] of FL) {
      if (id < 2 && sep) continue;
      const slices = id < 2 ? 15 : 9, per = id < 2 ? 3 : 2;
      for (let k = 0; k < slices; k++) { const u = k / (slices - 1); const rr = fr * (1.0 - 0.55 * u) * flick(k + id) * ign + 0.01; const y = fy - u * fl * flick(id) * ign - 0.5;
        for (let m = 0; m < per; m++) { if (nf >= NF) break; const an = (m / per) * 6.283 + k * 1.3 + t * 20 + id; const off = rr * 0.5 * (k === 0 ? 0 : 1);
          dummy.position.set(fx + Math.cos(an) * off, y, fz + Math.sin(an) * off); dummy.rotation.set(an, an * 0.7, 0); dummy.scale.setScalar(Math.max(0.0001, rr * 1.35 * (1 - 0.1 * m)));
          dummy.updateMatrix(); flame.setMatrixAt(nf, dummy.matrix); flame.setColorAt(nf, tmpC.set(id < 2 ? FCOL[Math.min(6, Math.floor(u * 6.4))] : (u < 0.3 ? '#cfe6ff' : FCOL[Math.min(6, 1 + Math.floor(u * 6))]))); nf++; } } }
    for (; nf < NF; nf++) flame.setMatrixAt(nf, zero);
    flame.instanceMatrix.needsUpdate = true; if (flame.instanceColor) flame.instanceColor.needsUpdate = true;
    // booster separation: they peel off outward + backward and tumble
    [srbL, srbR].forEach((g, i) => { const sg = i ? 1 : -1; const e = Math.max(0, ts);
      g.position.set(sg * (8.4 + e * 14 + e * e * 20), -e * 20 - e * e * 30, 0); g.rotation.set(0, 0, sg * (e * 1.4 + e * e * 1.5)); g.visible = e < 0.95; });
    // separation sparks
    for (let i = 0; i < SPN; i++) { const e = ts; if (e < 0 || e > 0.55) { sparks.setMatrixAt(i, zero); continue; } const a = hash3(i, 5, 5) * 6.283, sp = 12 + hash3(i, 6, 5) * 22;
      dummy.position.set((i % 2 ? 1 : -1) * 7 + Math.cos(a) * sp * e, 40 + Math.sin(a) * sp * e * 0.9, 1 + hash3(i, 8, 1) * 3); dummy.rotation.set(e * 6, e * 5, 0); dummy.scale.setScalar(Math.max(0.0001, (1.4 + hash3(i, 9, 1)) * (1 - e / 0.55))); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix);
      sparks.setColorAt(i, tmpC.set(i % 3 ? '#fff2a0' : '#ffffff')); }
    sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
    glowL.intensity = 260 * ign * (t < TL.c1 + 0.2 ? 1 : 0.6); rocket.updateMatrixWorld(true);
    hv.set(0, -6 * RS, 8); stackG.localToWorld(hv); glowL.position.copy(hv).add(new THREE.Vector3(0, 0, 10));
    key.position.set(ax - 60, ay + 90, 120); key.target.position.set(ax, ay, 0);

    // ---- smoke trail: puffs emitted from the nozzles, left behind in env coordinates
    const m0 = Math.floor((t - LIFE) * RATE), m1 = Math.floor(t * RATE);
    for (let i = 0; i < NS; i++) smoke.setMatrixAt(i, zero);
    for (let m = m0 + 1; m <= m1; m++) {
      const te = m / RATE; const age = t - te; if (age < 0 || age > LIFE) continue; const idx = ((m % NS) + NS) % NS;
      const se = sOf(Math.max(0, te)); const [qx, qy] = P(se); const the = theta(se);
      const dx = Math.sin(the), dy = Math.cos(the); const back = 28 * RS + 3 * RS;   // nozzle distance behind the stack centre
      const lat = (hash3(m, 1, 3) - 0.5) * 2; const grd = clamp01(1 - qy / 24);   // near the pad the smoke rolls sideways
      const k = age / LIFE; const rise = (1 - grd) * 0;
      const bx = qx - dx * back + (-dy) * lat * 3.2, by = qy - dy * back + dx * lat * 3.2;
      const spread = (1 - Math.exp(-age * 2.4)) * (6 + hash3(m, 2, 3) * 8) * (hash3(m, 3, 3) > 0.5 ? 1 : -1) * (0.3 + 1.0 * grd);
      const wx = X0 + bx + spread * (0.4 + 0.6 * grd) * (grd > 0.01 ? 1 : 0.35) + hash3(m, 4, 3) * 0.0, wy = Y0 + by + (1 - Math.exp(-age * 3)) * (hash3(m, 5, 3) - 0.35) * 5 * (0.3 + grd);
      const sz = (0.9 + 2.5 * (1 - Math.exp(-age * 3.2))) * (1 - smooth(seg(k, 0.62, 1))) * (1.0 + 0.5 * hash3(m, 6, 3)) * (0.75 + 0.25 * (1 - grd * 0.0));
      dummy.position.set(wx, wy, (hash3(m, 7, 3) - 0.5) * 6); dummy.rotation.set(hash3(m, 8, 3) * 3, hash3(m, 9, 3) * 3 + age * 0.9, hash3(m, 10, 3) * 3); dummy.scale.setScalar(Math.max(0.0001, sz)); dummy.updateMatrix(); smoke.setMatrixAt(idx, dummy.matrix);
      const hot = 1 - seg(age, 0, 0.22); smoke.setColorAt(idx, hot > 0.01 ? tmpC.set('#fff1c8').lerp(tmpC.set(SMC[m & 3 & 3] || '#fff'), 1 - hot) : tmpC.set(SMC[((m % 5) + 5) % 5]));
    }
    smoke.instanceMatrix.needsUpdate = true; if (smoke.instanceColor) smoke.instanceColor.needsUpdate = true;

    // ---- patches, pinned to the right of the exhaust trail
    for (const m of patchInst) inst0(m);
    for (let i = 0; i < to; i++) {
      const a = t - popTime(i); if (a < 0) continue;
      const si = sPatch[i]; const [qx, qy] = P(si); const ti = theta(si); const off = 11 + PSIZE * 0.9 + 9 * (1 - smooth(clamp01(si / S))) + (i % 2 ? 1 : -1) * PSIZE * 0.38;
      const lagBack = 28 * RS + 6;
      const x = X0 + qx - Math.sin(ti) * lagBack + Math.cos(ti) * off, y = Y0 + qy - Math.cos(ti) * lagBack - Math.sin(ti) * off;
      const kk = clamp01(a / 0.3); const e = outBack(kk); const v = i % NV; const j = Math.floor(i / NV);
      dummy.position.set(x, y + (1 - smooth(kk)) * 4, 6 + (hash3(i, 2, 2) - 0.5) * 2); dummy.rotation.set(0, 0.35 * (hash3(i, 1, 1) - 0.5) - 0.2, (hash3(i, 3, 3) - 0.5) * 0.4 + (1 - kk) * 0.6);
      dummy.scale.setScalar(Math.max(0.0001, PSC * Math.max(0.01, e))); dummy.updateMatrix(); patchInst[v].setMatrixAt(j, dummy.matrix);
    }
    for (const m of patchInst) m.instanceMatrix.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); [flame, sparks, smoke, stars, ...patchInst].forEach((m) => m.dispose()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createShuttleScene = createScene;
