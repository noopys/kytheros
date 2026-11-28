// Nov 25 (Kytheros Day 16) answer animation: "The Trophy Wall".
// Walt Disney (slicked dark hair, pencil moustache, navy suit, red tie) holds a golden statuette aloft on a stage under spotlights
// while a velvet-and-gold display wall fills with Oscar statuettes, one per tick of the count, up to the player's guess; then a cheer + confetti.
// Statuettes only ever appear up to the player's number, so nothing hints at the real answer. Count runs UP from 0.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const outBack = (k) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'OSCARS';

// ---------- palette ----------
const K = {
  suit: '#2e3858', suitD: '#1d2440', suitL: '#44537f', shirt: '#ffffff', shirtD: '#dfe4f2', tie: '#d8322c', tieD: '#9c1e1a',
  skin: '#f0b98a', skinD: '#d89a70', cheek: '#ea8f7c', hair: '#2a1b13', hairL: '#3e2a1e', hairD: '#150c08', brow: '#1e130d',
  lip: '#b5483a', eye: '#1a1210', shoe: '#14101a', gold: '#f0b414', goldD: '#a8700a', goldL: '#ffe27a', goldM: '#d89a0c',
  curt: '#6e1020', curtD: '#4a0a16', curtL: '#8a1a2c', curtH: '#9e2436', wood: '#6a4426', woodD: '#44280f', woodL: '#7c5230', stageApron: '#6b0f1f',
};

/** Walt's head: face toward +z, chin at y=0. Slicked dark hair with a side part, pencil moustache, warm smile. */
function waltHead() {
  const v = new Vox();
  v.box(-5, 0, -4, 5, 11, 4, K.skin);
  for (const s of [-1, 1]) { v.set(5 * s, 0, 4, null); v.set(5 * s, 1, 4, null); v.set(5 * s, 0, 3, null); v.set(5 * s, 0, -4, null); } // soften jaw corners
  for (let y = 0; y <= 11; y++) for (const x of [-5, 5]) if (v.has(x, y, 4)) v.set(x, y, 4, K.skinD);
  for (const s of [-1, 1]) { v.set(4 * s, 3, 4, K.cheek); v.set(4 * s, 4, 4, K.cheek); v.set(3 * s, 3, 4, K.cheek); }
  // ears
  for (const s of [-1, 1]) { v.box(6 * s, 4, -1, 6 * s, 7, 1, K.skin); v.set(6 * s, 5, 0, K.skinD); }
  // nose
  v.box(0, 4, 5, 0, 6, 5, K.skin); v.set(0, 4, 6, K.cheek); v.set(1, 4, 5, K.skinD); v.set(-1, 4, 5, K.skinD); v.set(0, 3, 5, K.skinD);
  // eyes: small white with a dark pupil glancing toward the shelf, brows
  for (const s of [-1, 1]) {
    v.box(2 * s, 6, 4, 3 * s, 7, 4, '#ffffff'); const px = s > 0 ? 3 : -2; v.set(px, 6, 4, K.eye); v.set(px, 7, 4, K.eye);
    v.box(2 * s, 9, 5, 4 * s, 9, 5, K.brow); v.set(5 * s, 9, 4, K.brow); v.set(2 * s, 10, 5, K.brow);
  }
  // pencil moustache (the signature): one voxel thin, over a warm smile
  v.box(-3, 2, 5, 3, 2, 5, K.hairD); v.set(-4, 2, 4, K.hairD); v.set(4, 2, 4, K.hairD); v.set(0, 2, 5, K.hairL);
  v.box(-2, 0, 5, 2, 0, 5, '#c4604e'); v.set(-3, 1, 5, '#c4604e'); v.set(3, 1, 5, '#c4604e'); v.box(-1, 1, 5, 1, 1, 5, K.skin); v.set(-3, 1, 4, K.skinD); v.set(3, 1, 4, K.skinD);
  // slicked-back hair, tight cap, side part on the left of his face
  const H = (x, y, z) => { if (v.has(x, y, z)) return; const r = hash3(x + 9, y, z); v.set(x, y, z, r < 0.2 ? K.hairD : r < 0.3 ? K.hairL : K.hair); };
  for (let x = -7; x <= 7; x++) for (let y = 4; y <= 17; y++) for (let z = -7; z <= 6; z++) {
    const r = (x / 6.6) ** 2 + ((y - 9.6) / 6.4) ** 2 + ((z + 0.5) / 6.4) ** 2; if (r > 1) continue;
    if (z >= 4 && y < 11) continue;
    if (z === 3 && y < 10 && Math.abs(x) < 5) continue;
    if (y <= 8 && z >= 1 && Math.abs(x) <= 5) continue;
    if (y <= 5 && z > -3) continue;
    H(x, y, z);
  }
  for (let x = -5; x <= 5; x++) { H(x, 11, 4); H(x, 12, 5); if (Math.abs(x) <= 4) H(x, 13, 5); }       // front wave
  for (const s of [-1, 1]) for (let y = 4; y <= 9; y++) { v.set(5 * s, y, 3, K.hair); v.set(6 * s, y, 2, K.hair); v.set(6 * s, y, 3, K.hairD); }   // sideburns
  // the part: a thin lighter line + a small swoop
  for (let y = 12; y <= 16; y++) for (let z = 3; z >= 0; z--) if (v.has(-2, y, z)) v.set(-2, y, z, K.hairL);
  v.set(-2, 13, 5, '#8a6044'); v.set(-3, 12, 5, K.hairD); v.set(-3, 13, 5, K.hairL);
  return v;
}

/** body (legs+torso) in a navy suit with a red tie, arms (upper+fore), pivots in body coords. Feet at y=0, facing +z. */
function waltBody() {
  const b = new Vox();
  for (const s of [-1, 1]) { b.box(3 * s - 2, 0, -2, 3 * s + 2, 1, 4, K.shoe); b.box(3 * s - 2, 2, -2, 3 * s + 2, 9, 2, (x, y) => (y % 5 === 0 ? K.suitD : K.suit)); }
  b.box(-7, 10, -4, 7, 25, 4, (x, y, z) => (Math.abs(x) === 7 || z === -4 ? K.suitD : (y === 10 || y === 25) ? K.suitD : K.suit));
  b.box(-8, 21, -3, 8, 25, 3, K.suit); b.box(-7, 25, -3, 7, 25, 3, K.suitL);
  for (let y = 17; y <= 25; y++) { const w = Math.min(3, Math.max(1, Math.floor((y - 15) / 3))); for (let x = -w; x <= w; x++) b.set(x, y, 5, K.shirt); }     // white shirt V
  b.box(-2, 25, 4, 2, 26, 5, K.shirt);                                                                                                         // collar
  for (let y = 16; y <= 23; y++) { b.set(0, y, 6, K.tie); if (y < 22 && y > 17) b.set(1, y, 6, K.tieD); }                                       // red tie blade
  b.set(0, 15, 6, K.tie); b.set(0, 14, 6, K.tieD); b.set(1, 16, 6, K.tieD);
  b.box(-1, 23, 6, 1, 24, 6, K.tie); b.set(0, 24, 7, K.tie);                                                                                    // knot
  for (let y = 12; y <= 24; y++) { b.set(-3 - Math.floor((y - 12) / 5), y, 5, K.suitD); b.set(3 + Math.floor((y - 12) / 5), y, 5, K.suitD); }   // lapels
  for (const y of [12, 15]) b.set(2, y, 5, '#c0c6d8');                                                                                          // buttons
  b.box(-6, 19, 5, -4, 19, 5, K.suitD); b.box(-6, 20, 5, -4, 21, 5, '#ffffff');                                                                // pocket square
  b.box(-2, 26, -2, 2, 28, 2, K.skin);
  const mkArm = () => {
    const up = new Vox(), fo = new Vox();
    up.box(-2, -8, -2, 2, 0, 2, (x, y) => (y === -8 ? K.suitD : K.suit));
    fo.box(-2, -8, -2, 2, 0, 2, (x, y) => (y === -8 ? K.suitD : K.suit)); fo.box(-2, -9, -2, 2, -9, 2, K.shirt);          // white cuff
    fo.box(-2, -12, -2, 2, -10, 2, K.skin); fo.box(-1, -13, -1, 1, -13, 1, K.skinD);
    return { up, fo };
  };
  return { body: b, armL: mkArm(), armR: mkArm(), pivotL: [8, 23, 0], pivotR: [-8, 23, 0], elbow: -8, headY: 28 };
}

/** Golden statuette: round base, column, knight with a sword. 5 wide, 11 tall, base at y=0, centred on x=0,z=0. */
function oscar() {
  const v = new Vox();
  v.box(-2, 0, -2, 2, 0, 2, K.goldD); v.box(-2, 1, -2, 2, 1, 2, K.goldM); v.box(-1, 2, -1, 1, 2, 1, K.goldD);                    // round reel base
  v.box(-1, 3, -1, 1, 4, 0, (x) => (x === -1 ? K.goldL : K.gold));                                                              // legs
  v.box(-1, 5, -1, 1, 8, 0, (x) => (x === -1 ? K.goldL : x === 1 ? K.goldM : K.gold));                                          // torso
  v.box(-1, 5, 1, 1, 8, 1, (x) => (x === 0 ? K.goldL : K.gold));                                                                // crossed arms over the sword
  v.set(0, 9, 1, K.goldD); v.set(0, 4, 1, K.goldL); v.set(0, 3, 1, K.gold);                                                    // sword tip + hilt
  v.set(-2, 7, 0, K.gold); v.set(2, 7, 0, K.goldM); v.set(-2, 8, 0, K.goldL); v.set(2, 8, 0, K.goldM);                         // shoulders
  v.box(-1, 9, -1, 1, 11, 0, (x, y) => (x === -1 ? K.goldL : y === 9 ? K.goldD : K.gold)); v.set(0, 10, 1, K.goldL);             // head
  return v;
}

/** gold-trimmed velvet display case: w voxels wide, `rows` shelves every `pitch` voxels, depth d. Origin front-left-bottom. */
function showcase(w, rows, pitch, d = 6) {
  const v = new Vox(); const h = rows * pitch + 3;
  v.box(0, 0, 0, w - 1, h, 0, (x, y) => ((x + y) % 9 === 0 ? '#4a0a16' : (x % 6 === 0 ? '#5a0e1c' : '#6a1424')));
  for (let r = 0; r <= rows; r++) { const y = r * pitch; v.box(0, y, 0, w - 1, y, d, (x, yy, z) => (z === d ? K.goldL : (x % 6 === 0 ? K.goldM : K.gold))); }
  v.box(-2, 0, 0, -1, h + 1, d + 1, (x, y, z) => (x === -2 ? K.goldD : K.gold)); v.box(w, 0, 0, w + 1, h + 1, d + 1, (x, y, z) => (x === w + 1 ? K.goldD : K.gold));
  v.box(-3, h + 1, 0, w + 2, h + 3, d + 2, (x, y, z) => (y === h + 3 ? K.goldM : K.goldD));
  for (let x = -2; x <= w + 1; x += 3) v.set(x, h + 2, d + 3, '#fff6c8', true);                            // marquee bulbs
  return v;
}

/** pleated velvet curtain wall in the back (z varies in waves) */
function curtain(w, h) {
  const v = new Vox();
  for (let x = 0; x < w; x++) {
    const ph = Math.sin(x * 0.52); const z = Math.round(ph * 1.6);
    const c = ph > 0.55 ? K.curtH : ph > 0.0 ? K.curtL : ph > -0.5 ? K.curt : K.curtD;
    for (let y = 0; y < h; y++) { v.set(x, y, z, hash3(x, y, 4) < 0.03 ? K.curtD : c); v.set(x, y, z - 1, K.curtD); }
  }
  return v;
}

/** stage: wooden floor (planks run along x), red velvet apron with gold trim, footlights. width x depth */
function stage(w, d) {
  const v = new Vox();
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
    const plank = Math.floor(z / 3) % 2; const seam = (x + (Math.floor(z / 3) % 3) * 17) % 26 === 0;
    v.set(x, 0, z, seam ? K.woodD : plank ? K.wood : K.woodL);
  }
  for (let x = 0; x < w; x++) for (let y = -9; y < 0; y++) v.set(x, y, d - 1, y === -1 ? K.gold : y === -9 ? K.goldD : (x % 7 === 3 && y > -5 ? K.curtL : K.stageApron));
  for (let x = 1; x < w; x += 4) v.set(x, 0, d - 1, '#fff2b0', true);                                                      // footlights
  return v;
}

export function createScene({ canvas, W, H, from = 0, to = 10, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const PC = to <= 12 ? 1.5 : to <= 40 ? 1.8 : 2.1;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));
  const popTime = (i) => (to <= 0 ? 9 : TL.c0 + easeInv(Math.min(1, (i + 1 - 1e-4) / to)) * (TL.c1 - TL.c0));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const box = new THREE.BoxGeometry(1, 1, 1); disposables.push(box);

  // ---------- the theatre ----------
  const CAB = { x0: -5, w: 38, y0: 20, z: -12 };
  const STAGE_Y = 4;
  add(toObject(curtain(190, 120), { jitter: 0.03, castShadow: false }), -95, -10, -22);
  add(toObject(stage(150, 30), { jitter: 0.03 }), -75, STAGE_Y, -12);

  // statuette grid: biggest scale whose shelves can hold `to`
  let S = 0.3, cols = 1, rows = 1, ph = 5, pw = 2;
  for (const s of [1.1, 1, 0.9, 0.8, 0.72, 0.64, 0.56, 0.5, 0.44, 0.4, 0.36, 0.32, 0.28]) {
    const p_h = Math.max(4, Math.ceil(12.4 * s) + 1); const c = Math.floor(CAB.w / (6.6 * s)); const r = Math.floor(40 / p_h);
    S = s; cols = c; rows = r; ph = p_h; if (c * r >= to) break;
  }
  rows = Math.max(1, Math.min(rows, Math.ceil(to / cols))); pw = CAB.w / cols;
  add(toObject(showcase(CAB.w, rows, ph, 6), { jitter: 0.03 }), CAB.x0, CAB.y0, CAB.z - 1);
  const OS = 1.12 * S;
  const slot = (i) => { const c = i % cols, r = Math.floor(i / cols) % rows; return [CAB.x0 + (c + 0.5) * pw + 0.5, CAB.y0 + r * ph + 0.5 + 0.5 * OS, CAB.z + 2.4]; };

  const oscGeo = toObject(oscar(), { jitter: 0.02, center: [0, 0, 0] }).children[0].geometry;
  const oscMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.55, emissive: new THREE.Color('#7a4a00'), emissiveIntensity: 0.35 }); disposables.push(oscMat, oscGeo);
  const inst = new THREE.InstancedMesh(oscGeo, oscMat, Math.max(1, to)); inst.castShadow = true; inst.receiveShadow = true; inst.frustumCulled = false; scene.add(inst);
  const dummy = new THREE.Object3D(); const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let j = 0; j < inst.count; j++) inst.setMatrixAt(j, zero);

  // ---------- Walt ----------
  const WAL = { x: -19.5, z: -2, s: 1.15 };
  const cG = add(new THREE.Group(), WAL.x, STAGE_Y + 1, WAL.z); cG.scale.setScalar(WAL.s); cG.rotation.y = 0.75;
  const WB = waltBody(); cG.add(toObject(WB.body, { jitter: 0.03 }));
  const mkArm = (A, piv) => { const sh = new THREE.Group(), fo = new THREE.Group(); sh.position.set(...piv); fo.position.y = WB.elbow; sh.add(toObject(A.up, { jitter: 0.025 }), fo); fo.add(toObject(A.fo, { jitter: 0.025 })); cG.add(sh); return { sh, fo }; };
  const near = mkArm(WB.armR, WB.pivotR), far = mkArm(WB.armL, WB.pivotL);
  const headG = new THREE.Group(); headG.position.set(0, WB.headY, 0); cG.add(headG); headG.add(toObject(waltHead(), { jitter: 0.03 }));
  // the statuette in his raised fist (stays upright whatever the arm does)
  const hold = new THREE.Group(); near.fo.add(hold); hold.position.set(0, -12.6, 0.4); hold.scale.setScalar(1.45);
  const handO = toObject(oscar(), { jitter: 0.02 }, { solid: oscMat }); handO.position.set(0, -0.2, 0); hold.add(handO);
  const lerp = (a, b, k) => a + (b - a) * k;
  const setArmPose = (tt, cheer) => {
    const sw = Math.sin(tt * 9);
    near.sh.rotation.set(lerp(-2.45 + 0.12 * sw, -2.85, cheer), 0, lerp(-0.55, -0.1, cheer)); near.fo.rotation.set(lerp(-0.35 + 0.22 * sw, -0.12 + 0.08 * Math.sin(tt * 14), cheer), 0, 0);
    far.sh.rotation.set(lerp(-0.2 + 0.05 * Math.sin(tt * 6), -2.7, cheer), 0, lerp(0.3, 0.4, cheer)); far.fo.rotation.set(lerp(-0.35, -0.15 + 0.1 * Math.sin(tt * 14 + 1), cheer), 0, 0);
  };
  setArmPose(0, 0);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
  const uprightHold = (lean) => { cG.updateMatrixWorld(true); hold.parent.getWorldQuaternion(qa).invert(); qb.setFromEuler(eu.set(0, 0.2, lean)); hold.quaternion.copy(qa).multiply(qb); };

  // ---------- spotlights (soft additive beams) + particles ----------
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2c4', transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); disposables.push(beamMat);
  const coneG = new THREE.ConeGeometry(15, 95, 24, 1, true); coneG.translate(0, -47.5, 0); disposables.push(coneG);
  const beams = [[-34, 84, -26, 0.28], [32, 86, -26, -0.3]].map(([x, y, z, rz]) => { const m = new THREE.Mesh(coneG, beamMat); m.position.set(x, y, z); m.rotation.z = rz; scene.add(m); return m; });
  const NB = lite ? 70 : 140, NC = lite ? 36 : 70;
  const mkPool = (n) => { const m = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); scene.add(m); disposables.push(m.material); for (let i = 0; i < n; i++) m.setMatrixAt(i, zero); return m; };
  const burst = mkPool(NB), confetti = mkPool(NC); const tmpC = new THREE.Color();
  const CONF = ['#ffc21a', '#fff0a0', '#d8322c', '#ffffff', '#ffc21a', '#ff7a8a'];

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#ffe6d0', '#3a1030', 1.0));
  const key = new THREE.DirectionalLight('#fff0dc', 1.9); key.position.set(-40, 110, 100); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -30, near: 1, far: 400 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.08; key.shadow.radius = 3; scene.add(key);
  key.target.position.set(2, 30, 0); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#9fb0ff', 0.5); rim.position.set(90, 50, 60); scene.add(rim);
  const lampL = new THREE.PointLight('#ffc060', 220, 130, 1.3); lampL.position.set(12, 66, 10); scene.add(lampL);
  const waltL = new THREE.PointLight('#ffe4b0', 220, 70, 1.4); waltL.position.set(-18, 50, 14); scene.add(waltL);

  // ---------- camera ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
  const dir = new THREE.Vector3(0, 0.36, 1).normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  const target = new THREE.Vector3(); const FRAME = 90;
  const place = (t) => {
    const f = FRAME * (1.012 - 0.012 * smooth(seg(t, 0, TL.D)));
    target.set(0, (f / 2 - 3) / up.y, 0);
    const hh = f / 2; cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.copy(target).addScaledVector(dir, 600); cam.lookAt(target);
  };
  place(0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.4, distanceExponent: 1.5, thickness: 3, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    const p = prog(t); const count = Math.min(to, Math.max(from, Math.floor(to * p + 1e-6))); const ts = t - TL.c1;
    place(t);
    const cheer = ts > 0 ? smooth(seg(ts, 0, 0.3)) : 0;
    const act = t < TL.c1 ? 1 : Math.max(0, 1 - ts * 3);
    setArmPose(t, cheer); uprightHold(0.12 + 0.06 * Math.sin(t * 9) + cheer * 0.1);
    headG.rotation.set(0.04 * Math.sin(t * 9) * act - cheer * 0.1, -0.3 + 0.07 * Math.sin(t * 4.5), 0.05 * Math.sin(t * 6)); headG.position.y = WB.headY + 0.3 * Math.abs(Math.sin(t * 9)) * act + cheer * 0.9;
    cG.position.y = STAGE_Y + 1 + (0.35 * Math.abs(Math.sin(t * 9)) * act) + cheer * 0.9 * Math.abs(Math.sin(ts * 9)) * (ts > 0 ? Math.exp(-ts * 2) : 0);
    cG.rotation.y = 0.75 - cheer * 0.2;
    handO.scale.setScalar(1 + 0.04 * Math.sin(t * 20));
    beams[0].rotation.z = 0.28 + 0.1 * Math.sin(t * 1.7); beams[1].rotation.z = -0.3 - 0.1 * Math.sin(t * 1.7 + 1);
    beamMat.opacity = 0.04 + 0.04 * cheer;
    // statuettes pop onto the shelves one per count: drop from above with a spin, squash, then settle
    for (let i = 0; i < to; i++) {
      const a = t - popTime(i);
      if (a < 0) { inst.setMatrixAt(i, zero); continue; }
      const k = clamp01(a / 0.28); const e = outBack(k); const sc = OS * Math.max(0.01, e);
      const [x, y, z] = slot(i); dummy.position.set(x, y - 0.5 * OS + 0.5 * OS * Math.max(0.01, e) + (1 - smooth(k)) * 7 * S, z); dummy.rotation.set(0, (1 - smooth(k)) * Math.PI * 2 * (i % 2 ? 1 : -1), 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    // gold sparkle bursts at the newest slots
    const i0 = Math.max(0, Math.floor(to * ease(seg(t - 0.5, TL.c0, TL.c1)))), i1 = Math.min(to, count);
    for (let i = 0; i < NB; i++) burst.setMatrixAt(i, zero);
    for (let i = i0; i < i1; i++) {
      const a = t - popTime(i); if (a < 0 || a > 0.5) continue; const [x, y, z] = slot(i);
      for (let k = 0; k < 4; k++) {
        const idx = (i * 4 + k) % NB; const ang = (k / 4) * Math.PI * 2 + hash3(i, k, 2) * 1.5; const sp = (6 + hash3(i, k, 5) * 7) * (0.6 + 0.4 * S);
        const sz = (0.55 + hash3(i, k, 7) * 0.35) * (0.5 + 0.5 * S) * (1 - a / 0.5);
        dummy.position.set(x + Math.cos(ang) * sp * a, y + 4 * S + Math.sin(ang) * sp * a * 0.7 - 12 * a * a + 4 * a, z + 4); dummy.rotation.set(0, 0, a * 6); dummy.scale.setScalar(Math.max(0.001, sz)); dummy.updateMatrix();
        burst.setMatrixAt(idx, dummy.matrix); burst.setColorAt(idx, tmpC.set(k === 3 ? '#ffffff' : k === 2 ? '#fff0a0' : '#ffc21a'));
      }
    }
    burst.instanceMatrix.needsUpdate = true; if (burst.instanceColor) burst.instanceColor.needsUpdate = true;
    // confetti shower when the count lands
    for (let i = 0; i < NC; i++) {
      if (ts < 0.02 || ts > 0.95) { dummy.scale.setScalar(0); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix); continue; }
      const a = ts - hash3(i, 1, 1) * 0.15; if (a < 0) { dummy.scale.setScalar(0); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix); continue; }
      const x = -34 + hash3(i, 2, 1) * 68 + Math.sin(a * 6 + i) * 1.5, y = 86 - a * (40 + hash3(i, 3, 1) * 34) - 6 * a * a * 10;
      dummy.position.set(x, y, 12 + hash3(i, 4, 1) * 6); dummy.rotation.set(a * 5 + i, a * 7, a * 4); dummy.scale.set(1.5, 0.9, 0.4).multiplyScalar(0.8 + hash3(i, 5, 1) * 0.8); dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix); confetti.setColorAt(i, tmpC.set(CONF[i % CONF.length]));
    }
    confetti.instanceMatrix.needsUpdate = true; if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); inst.dispose(); burst.dispose(); confetti.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
