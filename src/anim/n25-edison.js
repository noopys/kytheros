// 2026-11-25 answer animation: "In what year did Thomas Edison file the patent for his practical carbon-filament light bulb?"
// "Lights On at Menlo Park": a dim moonlit Menlo Park workshop. Through the window the sun and moon chase each other across the sky
// (days flying by) while a rack of test bulbs flickers orange and fizzles out one by one with a puff of smoke. A voxel Thomas Edison
// (swept white hair, dark suit, bow tie) slowly lifts his own bulb. The instant the count stops on the player's guess, the filament
// catches, the whole lab warms up and a string of bulbs lights from his hand outward. Nothing lights, and no year is shown, before the
// count lands, and the scene depends on the guess only through how many days fly by.
// createScene({ canvas, W, H, from, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, hash3, rng } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.25, c1: 2.65, outStart: 3.3 };
export const UNIT = '';
export const FORMAT = (n) => String(n);          // years: 1850, never 1,850
export const WIDEST = (n) => String(n);

const C = {
  ink: '#17122b', plank: '#86604a', plankL: '#997058', plankD: '#6a4a3c', wain: '#5e4234', wainL: '#745141', beam: '#3a261e',
  floor: '#8a5b34', floorL: '#a2703f', floorD: '#6e4526', slab: '#2a1f3a',
  wood: '#8a5a30', woodL: '#b0763c', woodD: '#5e3a1e', brass: '#d6a23a', brassL: '#f4cf70', brassD: '#8f6418', copper: '#c8693a',
  coat: '#454d6a', coatL: '#59628a', coatD: '#343b56', pants: '#323850', shirt: '#f6f6f2', shirtD: '#dcdce4', tie: '#1c1d38',
  skin: '#f0b98a', skinD: '#e0a070', blush: '#f09a8c', hair: '#f1f2f6', hairD: '#c3c7d4', hairDD: '#9ea4b6',
  glass: '#f2fbff', fil: '#ffd890', filDark: '#3a2a22', metal: '#58607f', metalL: '#7e88ab',
  glassJar: ['#7fd4a0', '#ff7a6a', '#7fb4ff', '#ffd25a', '#c58aff'],
};

// ---------- models (each built about its own origin, +y up, face/front toward +z) ----------
function bulbParts({ s = 1 } = {}) {
  // glass shell + brass screw base (solid), horseshoe carbon filament (glow). Built upright, base at y=0, about 13 tall.
  const glass = new Vox(), base = new Vox(), fil = new Vox();
  const cy = 8, r = 4.6;
  for (let x = -5; x <= 5; x++) for (let y = 3; y <= 13; y++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x, (y - cy) * (y < cy ? 0.92 : 1), z); const neck = y < 6 && y >= 3 ? Math.hypot(x, z) <= 2.9 - (6 - y) * 0 : false;
    const inSphere = d <= r && d >= r - 1.15; const inNeck = y >= 3 && y < 6 && Math.hypot(x, z) <= 2.8 && Math.hypot(x, z) >= 1.6;
    if (inSphere || inNeck) glass.set(x, y, z, C.glass);
  }
  for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.hypot(x, z) > 2.3) continue; base.set(x, y, z, y === 1 ? C.brassD : y === 2 ? C.brass : C.brassL); }
  base.set(0, -1, 0, C.brassD);
  base.set(-1, 3, 0, C.metal); base.set(1, 3, 0, C.metal); base.set(-1, 4, 0, C.metal); base.set(1, 4, 0, C.metal); base.set(-1, 5, 0, C.metal); base.set(1, 5, 0, C.metal);
  for (const [x, y] of [[-1, 6], [-1, 7], [-1, 8], [0, 9], [1, 8], [1, 7], [1, 6]]) fil.set(x, y, 0, C.fil, true);
  return { glass, base, fil };
}

function personParts() {
  const body = new Vox(), head = new Vox(), arm = new Vox(), armL = new Vox();
  // legs + shoes
  for (const sx of [-1, 1]) { body.box(sx * 2 - 1, 1, 0, sx * 2 + 1 - (sx > 0 ? 0 : 0), 9, 2, C.pants); }
  body.box(-3, 0, -1, -1, 0, 3, C.ink); body.box(1, 0, -1, 3, 0, 3, C.ink); body.box(-3, 1, 3, -1, 1, 3, '#201a2e'); body.box(1, 1, 3, 3, 1, 3, '#201a2e');
  body.box(-3, 1, 0, -3, 9, 2, '#1f2333'); body.box(3, 1, 0, 3, 9, 2, '#1f2333');
  // coat torso
  for (let y = 10; y <= 19; y++) { const w = y >= 18 ? 5 : y >= 13 ? 5 : 4.4; for (let x = -5; x <= 5; x++) { if (Math.abs(x) > w) continue; for (let z = -1; z <= 3; z++) body.set(x, y, z, (x === -5 || x === 5 || z === -1) ? C.coatD : y === 19 ? C.coatL : C.coat); } }
  // white shirt V + lapels
  for (let y = 11; y <= 19; y++) { const hw = Math.round((y - 10) / 3.4); for (let x = -hw; x <= hw; x++) body.set(x, y, 3, Math.abs(x) === hw && hw > 0 ? C.shirtD : C.shirt); for (const sx of [-1, 1]) { const x = sx * (hw + 1); body.set(x, y, 3, C.coatL); } }
  for (let y = 11; y <= 14; y++) { body.set(-3, y, 3, C.coat); body.set(3, y, 3, C.coat); }
  body.set(-1, 12, 4, C.brass); body.set(1, 12, 4, C.brass); body.set(0, 14, 4, C.brassD);   // buttons / watch
  body.line([-4, 12, 4], [-1, 14, 4], C.brass);                                           // watch chain
  // neck + collar + bow tie
  body.box(-2, 20, 0, 2, 20, 2, C.skinD); body.box(-3, 20, 3, 3, 20, 3, C.shirt);
  body.box(-3, 18, 4, -1, 19, 4, C.tie); body.box(1, 18, 4, 3, 19, 4, C.tie); body.box(-1, 18, 4, 1, 19, 4, '#2c2f58'); body.set(-4, 19, 4, C.tie); body.set(4, 19, 4, C.tie);
  // head (pivot at neck 0,21,1 -> shift later by caller)
  head.box(-4, 21, -2, 4, 29, 4, C.skin);
  head.box(-3, 21, 4, 3, 22, 4, C.skin);
  head.box(-4, 21, -2, -4, 29, 4, C.skin); head.box(4, 21, -2, 4, 29, 4, C.skin);
  head.box(-5, 24, 0, -5, 26, 2, C.skinD); head.box(5, 24, 0, 5, 26, 2, C.skinD);          // ears
  head.set(-2, 26, 5, '#ffffff'); head.set(2, 26, 5, '#ffffff'); head.set(-2, 26, 4, C.ink); head.set(2, 26, 4, C.ink);
  head.set(-2, 26, 5, C.ink); head.set(2, 26, 5, C.ink);
  head.box(-3, 28, 4, -1, 28, 4, C.hairD); head.box(1, 28, 4, 3, 28, 4, C.hairD);           // brows (slightly heavy)
  head.set(0, 25, 5, C.skinD); head.set(0, 24, 5, C.skinD); head.set(0, 24, 4, C.skinD);   // nose
  head.set(-3, 24, 4, C.blush); head.set(3, 24, 4, C.blush);
  head.box(-1, 22, 4, 1, 22, 4, '#a85a48'); head.set(-2, 23, 4, '#a85a48'); head.set(2, 23, 4, '#a85a48'); // smile
  head.box(-3, 21, 3, 3, 21, 3, C.skinD);
  // hair: voluminous, swept up/back and to the +x side, white with grey shading
  const hairAt = (x, y, z, c) => head.set(x, y, z, c);
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 4; z++) hairAt(x, 30, z, (x + z) & 1 ? C.hair : C.hairD);
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 3; z++) hairAt(x, 29, z, z > 1 && Math.abs(x) < 4 ? null : C.hairD);
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 3; z++) if (z >= 2) hairAt(x, 29, z, null);
  head.box(-4, 29, 4, 4, 29, 4, C.hair); head.box(-2, 29, 5, 2, 29, 5, null);
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 3; z++) hairAt(x, 31, z, x >= 3 ? C.hair : (hash3(x, 31, z) > 0.3 ? C.hair : C.hairD));
  for (let x = -4; x <= 6; x++) for (let z = -3; z <= 3; z++) hairAt(x, 32, z, x >= 4 ? C.hair : (hash3(x, 32, z) > 0.4 ? C.hair : C.hairD));
  for (let x = -2; x <= 7; x++) for (let z = -2; z <= 2; z++) hairAt(x, 33, z, hash3(x, 33, z) > 0.2 ? C.hair : C.hairD);
  for (let x = 0; x <= 8; x++) for (let z = -1; z <= 2; z++) hairAt(x, 34, z, hash3(x, 34, z) > 0.15 ? C.hair : C.hairD);
  head.box(3, 35, -1, 7, 35, 1, C.hair); head.box(6, 36, 0, 8, 36, 1, C.hair); head.set(9, 35, 0, C.hair);   // the famous swoop
  head.box(-5, 25, -3, 5, 29, -3, C.hairD); head.box(-5, 23, -3, 5, 24, -3, C.hairDD);                       // back + nape
  head.box(-5, 27, -2, -5, 29, 2, C.hair); head.box(5, 27, -2, 5, 29, 2, C.hair);                            // sideburns / temples
  head.box(-5, 26, -2, -5, 26, -1, C.hairD); head.box(5, 26, -2, 5, 26, -1, C.hairD);
  // right arm (on +x side, raised), pivot at the shoulder; hangs along -y
  arm.box(-1, -8, -1, 1, -1, 1, C.coat); arm.box(-1, -8, 1, 1, -1, 1, C.coatL); arm.box(-1, -9, -1, 1, -9, 1, C.shirt); arm.box(-1, -12, -1, 1, -10, 1, C.skin);
  arm.box(-1, -12, 1, 1, -12, 1, C.skinD); arm.set(-2, -11, 0, C.skin);   // thumb
  // left arm (hanging, slight bend)
  armL.box(-1, -8, -1, 1, -1, 1, C.coatD); armL.box(-1, -9, -1, 1, -9, 1, C.shirt); armL.box(-1, -12, -1, 1, -10, 1, C.skin);
  return { body, head, arm, armL };
}

function benchVox() {
  const v = new Vox();
  v.box(-38, 13, 2, -2, 15, 12, (x, y, z) => y === 15 ? (z === 12 ? C.woodL : hash3(x, y, z) > 0.8 ? C.woodL : C.wood) : C.woodD);
  v.box(-37, 4, 3, -35, 12, 4, C.woodD); v.box(-37, 4, 10, -35, 12, 11, C.woodD); v.box(-5, 4, 3, -3, 12, 4, C.woodD); v.box(-5, 4, 10, -3, 12, 11, C.woodD);
  v.box(-37, 7, 4, -3, 8, 10, C.wood);
  // pump: brass block + gauge + tube + copper coil
  v.box(-35, 16, 5, -29, 21, 9, C.brass); v.box(-35, 22, 6, -29, 22, 8, C.brassD); v.box(-33, 23, 6, -31, 25, 8, C.brassL);
  v.box(-34, 17, 9, -30, 20, 9, C.metal); v.box(-33, 18, 10, -31, 19, 10, '#fff6c2'); v.set(-32, 19, 10, C.ink); v.set(-32, 18, 10, C.copper);
  v.box(-28, 19, 7, -20, 19, 7, C.copper); v.box(-20, 16, 7, -20, 19, 7, C.copper);
  for (let i = 0; i < 4; i++) v.box(-28 + i * 2, 20, 6, -28 + i * 2, 21, 8, i & 1 ? C.copper : C.brassD);
  // rack under the test bulbs
  v.box(-27, 16, 5, -5, 16, 9, C.woodD); v.box(-27, 17, 8, -5, 17, 9, C.woodD);
  // small items on the bench: jars, tongs
  v.box(-9, 16, 3, -7, 18, 4, '#7fb4ff'); v.box(-4, 16, 3, -3, 17, 4, '#ff7a6a');
  return v;
}

function wallVox() {
  const v = new Vox(); const X0 = -39, X1 = 39, Y0 = 4, Y1 = 58;
  const win = (x, y) => x >= -32 && x <= -14 && y >= 28 && (y <= 53 - (Math.abs(x + 23) > 6 ? (Math.abs(x + 23) - 6) * 1.1 | 0 : 0) * 1);
  for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) {
    const wain = y < 20; const plank = ((x + 60) % 6 === 0);
    for (let z = -1; z <= 0; z++) {
      if (win(x, y)) continue;
      const j = hash3(x, y, z);
      let c = wain ? (plank ? C.wain : j > 0.7 ? C.wainL : '#684a39') : (plank ? C.plankD : j > 0.75 ? C.plankL : C.plank);
      if (y === 19 || y === 20) c = C.wainL; if (y === Y1 || y === Y1 - 1) c = C.beam;
      v.set(x, y, z, c);
    }
  }
  // window frame
  for (let x = -33; x <= -13; x++) for (let y = 27; y <= 54; y++) { if (!(win(x, y)) && (win(x + 1, y) || win(x - 1, y) || win(x, y + 1) || win(x, y - 1) || win(x + 1, y + 1) || win(x - 1, y + 1))) { v.set(x, y, 1, C.woodL); v.set(x, y, 2, C.wood); } }
  for (let y = 28; y <= 53; y++) { v.set(-23, y, 1, C.woodL); v.set(-22, y, 1, C.wood); }
  for (let x = -32; x <= -14; x++) { v.set(x, 40, 1, C.woodL); v.set(x, 41, 1, C.wood); }
  v.box(-34, 26, 1, -12, 27, 3, C.woodL);                                              // sill
  // shelves on the right wall with jars
  for (const sy of [40, 51]) { v.box(23, sy, 1, 38, sy, 4, C.woodL); v.box(23, sy - 1, 1, 38, sy - 1, 4, C.woodD); v.box(24, sy - 3, 1, 25, sy - 2, 1, C.woodD); v.box(36, sy - 3, 1, 37, sy - 2, 1, C.woodD); }
  const r = rng(7);
  for (let i = 0; i < 5; i++) { const x = 24 + i * 3; v.box(x, 41, 1, x + 1, 43 + (i % 3), 2, C.glassJar[i]); v.set(x, 44 + (i % 3), 1, C.brassD); v.set(x + 1, 44 + (i % 3), 1, C.brassD); v.box(x, 41, 3, x + 1, 42, 3, C.glassJar[(i + 2) % 5]); }
  for (let i = 0; i < 4; i++) { const x = 25 + i * 3.4 | 0; v.box(x, 52, 1, x + 1, 55 - (i % 2), 2, C.glassJar[(i + 3) % 5]); }
  v.box(36, 52, 1, 37, 53, 3, C.copper);
  return v;
}
function floorVox() {
  const v = new Vox();
  for (let x = -39; x <= 39; x++) for (let z = -1; z <= 24; z++) for (let y = -3; y <= 3; y++) {
    const plank = ((z + 40) % 4 === 0) && y === 3; const j = hash3(x, y, z);
    const c = y === 3 ? (plank ? C.floorD : j > 0.8 ? C.floorL : C.floor) : y < 0 ? C.slab : C.floorD; v.set(x, y, z, c);
  }
  return v;
}
function propsVox() {
  const v = new Vox();
  // crate + barrel + stool on the right
  v.box(28, 4, 3, 37, 12, 11, (x, y, z) => ((x === 28 || x === 37 || y === 4 || y === 12) && z >= 10) ? C.woodD : (z === 11 ? (hash3(x, y, z) > 0.5 ? C.woodL : C.wood) : C.wood));
  v.box(28, 8, 11, 37, 8, 11, C.woodD); v.box(32, 4, 11, 33, 12, 11, C.woodD);
  v.box(30, 13, 5, 35, 15, 9, '#e8d4a0'); v.box(31, 16, 6, 34, 16, 8, '#d9c088');            // sack
  v.box(-1, 4, 14, 3, 4, 16, C.woodD); v.box(-1, 5, 14, 3, 5, 16, C.woodL);
  return v;
}

export function createScene({ canvas, W, H, from = 0, to = 1850, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.max(0, Math.round(Number(from) || 0));
  const start = to > from ? from : Math.max(0, to - 120);          // a guess at/below the anchor counts up from just below itself
  const span = Math.max(1, to - start);
  const PC = span <= 12 ? 1.5 : span <= 60 ? 1.8 : 2.1;
  const ease = (k) => 1 - (1 - k) ** PC;
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));
  const CYC = 2.5;                                                   // days fly by: same for every guess
  const LIT = TL.c0 + (1 - (0.5 / span) ** (1 / PC)) * (TL.c1 - TL.c0);   // the instant the last tick lands (bulbs catch exactly then)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const disposables = [];
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.0, transparent: true, opacity: 0.2, depthWrite: false });
  const glowStatic = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, glassMat, glowStatic);
  const put = (parent, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };
  const obj = (v, o = {}, mats = {}) => toObject(v, { jitter: 0.04, ...o }, { solid: mats.solid || solidMat, glow: mats.glow || glowStatic });

  // ---------- lights + camera ----------
  const hemi = new THREE.HemisphereLight('#a8b8ff', '#2a2450', 1.35); scene.add(hemi);
  const key = new THREE.DirectionalLight('#cfdcff', 2.4); key.position.set(-30, 70, 80); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -30, near: 1, far: 300 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const fill = new THREE.DirectionalLight('#8fa0ff', 0.45); fill.position.set(60, 25, 50); scene.add(fill);
  const BULB = { x: 0, y: 0, z: 0 };
  const warm = new THREE.PointLight('#ffc060', 0, 120, 1.2); scene.add(warm);
  const aspect = W / H; const half = Math.max(44, 41 / aspect);
  const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 900);
  const dir = new THREE.Vector3(0, 0.34, 1).normalize(); const target = new THREE.Vector3(0, 33 + (half - 44) * 0.6, 4);
  const place = (t) => { target.x = -1.2 + 2.4 * smooth(seg(t, 0, TL.D)); cam.position.copy(target).addScaledVector(dir, 400); cam.lookAt(target); };
  place(0); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 2, scale: 1.1, samples: 12 }); gt.blendIntensity = 0.6; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const gTex = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); const a = Math.max(0, 1 - r) ** 2.2; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const tx = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); tx.needsUpdate = true; return tx; })(); disposables.push(gTex);
  const halo = (color, size) => { const m = new THREE.SpriteMaterial({ map: gTex, color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }); const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.renderOrder = 10; scene.add(s); disposables.push(m); return { s, m }; };

  // ---------- room ----------
  const room = new THREE.Group(); scene.add(room);
  put(room, obj(wallVox()));
  put(room, obj(floorVox()));
  put(room, obj(benchVox()));
  put(room, obj(propsVox()));
  // sky behind the window + sun/moon + hills + stars
  const skyMat = new THREE.MeshBasicMaterial({ color: '#6cb4ff', toneMapped: false }); disposables.push(skyMat);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(22, 30), skyMat); sky.position.set(-23, 41, -3); room.add(sky); disposables.push(sky.geometry);
  const hills = new Vox(); for (let x = -34; x <= -12; x++) { const h = 28 + Math.round(2.2 + 1.6 * Math.sin(x * 0.45) + 1.2 * Math.sin(x * 0.9 + 1)); for (let y = 24; y <= h; y++) hills.set(x, y, -2, y === h ? '#2a2f66' : '#1c2050'); }
  for (const [x, y] of [[-27, 29], [-24, 30], [-19, 29]]) hills.set(x, y, -2, '#ffd25a', true);   // far-off village lights
  put(room, toObject(hills, { jitter: 0.03, castShadow: false, receiveShadow: false }, { solid: solidMat, glow: glowStatic }));
  const orb = (r, c1, c2) => { const v = new Vox(); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (Math.hypot(x, y) <= r + 0.3) v.set(x, y, 0, hash3(x, y, 3) > 0.8 ? c2 : c1, true); return v; };
  const sun = toObject(orb(3, '#ffd23f', '#fff2a0'), { jitter: 0, castShadow: false, receiveShadow: false }, { glow: glowStatic }); sun.position.z = -2.6; room.add(sun);
  const moonV = orb(3, '#e8ecff', '#c0c8ea'); moonV.set(-1, 1, 0, '#b0b8de', true); moonV.set(1, -1, 0, '#b0b8de', true);
  const moon = toObject(moonV, { jitter: 0, castShadow: false, receiveShadow: false }, { glow: glowStatic }); moon.position.z = -2.6; room.add(moon);
  const starMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0, depthWrite: false }); disposables.push(starMat);
  const stars = new Vox(); const rs = rng(11); for (let i = 0; i < 16; i++) stars.set(-31 + Math.floor(rs() * 17) + (rs() > 0.5 ? 0 : 1), 38 + Math.floor(rs() * 15), -2, '#ffffff', true);
  const starObj = toObject(stars, { jitter: 0, castShadow: false, receiveShadow: false }, { glow: starMat }); starObj.position.z = -0.5; room.add(starObj);
  // string of bulbs along the top wire (lit by the ripple)
  const wire = new Vox(); const SX = [-31, -20.5, -10, 0.5, 11, 21.5, 32]; const sagAt = (x) => 56.6 - 2.6 * (1 - (x / 38) ** 2);
  for (let x = -38; x <= 38; x++) wire.set(x, Math.round(sagAt(x)), 3, C.ink);
  put(room, obj(wire, { castShadow: false }));

  // ---------- bulbs ----------
  const bulbMats = [];
  function makeBulb(scale, parent, x, y, z, rotZ = 0) {
    const p = bulbParts(); const g = new THREE.Group();
    const filMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#3a2a22', toneMapped: false }); disposables.push(filMat);
    const glass = obj(p.glass, { castShadow: false, receiveShadow: false, jitter: 0.02 }, { solid: glassMat });
    glass.traverse((o) => { if (o.isMesh) o.renderOrder = 5; });
    g.add(glass); g.add(obj(p.base, { jitter: 0.02 }, { solid: solidMat })); g.add(toObject(p.fil, { jitter: 0, castShadow: false, receiveShadow: false }, { glow: filMat }));
    g.scale.setScalar(scale); g.position.set(x, y, z); g.rotation.z = rotZ; parent.add(g);
    return { g, filMat };
  }
  const setFil = (b, k, warmK = 1) => { const c = b.filMat.color; c.setRGB(lerp(0.2, 1.0, k), lerp(0.14, 0.62 + 0.38 * warmK * k, k), lerp(0.12, 0.2 + 0.5 * k * k, k)); c.multiplyScalar(1 + 0.25 * k * k); };
  const rack = [-25, -20.5, -16, -11.5, -7].map((x) => { const b = makeBulb(0.62, room, x, 17, 7); setFil(b, 0); const h = halo('#ffa040', 8); h.s.position.set(x, 17 + 5, 8.5); return { ...b, h, x }; });
  const strand = SX.map((x) => { const b = makeBulb(0.5, room, x, sagAt(x) - 0.4 - 1.4, 3.6, Math.PI); b.g.position.y = sagAt(x) - 1.2; setFil(b, 0); const h = halo('#ffc860', 15); h.s.position.set(x, sagAt(x) - 5.2, 5); return { ...b, h, x }; });
  const stick = new Vox(); // wire drops
  for (const x of SX) { const y = Math.round(sagAt(x)); stick.set(Math.round(x), y - 1, 3, C.ink); }
  put(room, obj(stick, { castShadow: false }));

  // smoke puffs from fizzling bulbs
  const NP = 5 * 7; const puffGeo = new THREE.BoxGeometry(1, 1, 1); const puffMat = new THREE.MeshBasicMaterial({ color: '#c9ccd8', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }); disposables.push(puffGeo, puffMat);
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, NP); puffs.frustumCulled = false; scene.add(puffs);
  const FAIL = [0.5, 0.92, 1.36, 1.8, 2.22];

  // ---------- Edison ----------
  const PS = 0.98; const pp = personParts();
  const ed = new THREE.Group(); ed.position.set(8, 4, 10); ed.scale.setScalar(PS); room.add(ed);
  put(ed, obj(pp.body, { jitter: 0.05 }));
  const headG = new THREE.Group(); headG.position.set(0, 21, 1); ed.add(headG); put(headG, obj(pp.head, { jitter: 0.04 }), 0, -21, -1);
  const armPivot = new THREE.Group(); armPivot.position.set(7, 18.5, 1); ed.add(armPivot); put(armPivot, obj(pp.arm, { jitter: 0.04 }));
  const armLG = new THREE.Group(); armLG.position.set(-7, 18.5, 1); ed.add(armLG); put(armLG, obj(pp.armL, { jitter: 0.04 }));
  const hero = makeBulb(1.05, armPivot, 0, -12.6, 0, Math.PI); setFil(hero, 0);
  const heroHalo = halo('#ffb84a', 60); const heroCore = halo('#fff2c0', 26);
  // sparks / confetti on landing
  const NC = 36; const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NC); conf.frustumCulled = false; scene.add(conf); disposables.push(conf.geometry, conf.material);
  const cCols = ['#ffd25a', '#fff2c0', '#ffffff', '#ffb040', '#ffd25a', '#ffe9a0'].map((c) => new THREE.Color(c)); for (let i = 0; i < NC; i++) conf.setColorAt(i, cCols[i % cCols.length]);
  const cDir = Array.from({ length: NC }, (_, i) => { const a = (i / NC) * Math.PI * 2 + hash3(i, 5, 5); const sp = 14 + hash3(i, 6, 5) * 22; return [Math.cos(a) * sp, Math.sin(a) * sp * 0.9, hash3(i, 7, 5) * 10, hash3(i, 8, 5) * 4]; });
  const shGeo = new THREE.RingGeometry(0.86, 1, 64); const shMat = new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); disposables.push(shGeo, shMat);
  const shock = new THREE.Mesh(shGeo, shMat); shock.visible = false; scene.add(shock);
  const dummy = new THREE.Object3D(); const v3 = new THREE.Vector3();
  const HIDE = (m, i) => { dummy.scale.setScalar(0); dummy.position.set(0, -80, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const skyDay = new THREE.Color('#6cb4ff'), skyNight = new THREE.Color('#0e1544'), skyDusk = new THREE.Color('#ff9a5a'), tmpC = new THREE.Color();
  const keyDay = new THREE.Color('#cfdcff'), keyWarm = new THREE.Color('#ffe2b0');
  const hemiA = new THREE.Color('#a8b8ff'), hemiB = new THREE.Color('#ffd9a0');

  function update(t) {
    place(t);
    const pr = prog(t); const ts = t - LIT; const lit = smooth(seg(t, LIT, LIT + 0.28)); const burst = ts > 0 ? Math.exp(-5.5 * ts) : 0;
    // days flying by: sun and moon chase across the window, sky colour follows the sun's height
    const a = CYC * pr * Math.PI * 2 + 0.55; const sy = Math.sin(a), mx = -23, my = 31;
    sun.position.set(mx - 9 * Math.cos(a), my + 14 * sy, -2.6); moon.position.set(mx + 9 * Math.cos(a), my - 14 * sy, -2.6);
    const day = smooth(clamp01(0.5 + 1.5 * sy)); tmpC.copy(skyNight).lerp(skyDay, day); const dusk = Math.max(0, 1 - Math.abs(sy) * 3.2); tmpC.lerp(skyDusk, dusk * 0.55); skyMat.color.copy(tmpC);
    starMat.opacity = clamp01(1 - day * 1.6) * 0.95;
    // Edison: arm slowly lifts the bulb, head bobs, a little shake at each fizzle
    let wob = 0; for (const f of FAIL) { const q = t - f; if (q > 0.28 && q < 1.2) wob += Math.exp(-5 * (q - 0.28)) * Math.sin((q - 0.28) * 22) * 0.07; }
    armPivot.rotation.z = lerp(1.95, 2.62, smooth(seg(t, 0.1, LIT))) + 0.05 * Math.sin(t * 7) * (1 - lit) + wob * 0.6;
    headG.rotation.z = wob * 0.9 + 0.04 * Math.sin(t * 3.1) * (1 - lit); headG.rotation.x = -0.2 * smooth(seg(t, 1.9, LIT)) * (1 - 0.5 * lit);
    armLG.rotation.z = -0.1 - 0.04 * Math.sin(t * 2 + 1);
    const hop = ts > 0 ? Math.exp(-7 * ts) * Math.sin(ts * 15) * 0.9 : 0; ed.position.y = 4 + Math.max(0, hop); ed.scale.set(PS * (1 - 0.02 * Math.min(0, hop)), PS * (1 + 0.04 * Math.max(0, hop)), PS);
    ed.rotation.y = 0.2 + 0.03 * Math.sin(t * 1.7);
    // test bulbs: flicker orange, fizzle, smoke
    let pi = 0;
    rack.forEach((b, j) => {
      const q = t - FAIL[j]; let k = 0;
      if (q > 0 && q < 0.3) k = (0.35 + 0.65 * Math.sin(q * 38) ** 2) * smooth(q / 0.12) * 0.75; else if (q >= 0.3 && q < 0.4) k = 0.9 * (1 - (q - 0.3) / 0.1);
      setFil(b, k, 0.5); b.h.m.opacity = k * 0.5; b.h.s.scale.setScalar(7 + 3 * k);
      for (let i = 0; i < 7; i++) {
        const pq = q - 0.3 - i * 0.05;
        if (pq < 0 || pq > 0.9) { HIDE(puffs, pi++); continue; }
        const r = hash3(j, i, 3); dummy.position.set(b.x + (r - 0.5) * 3 + Math.sin(pq * 5 + i) * 0.9, 24 + pq * 6, 8 + (hash3(j, i, 9) - 0.5) * 2);
        dummy.rotation.set(pq * 3 + i, pq * 2, 0); dummy.scale.setScalar((0.8 + r * 0.8) * (0.5 + pq * 1.4) * (1 - smooth(seg(pq, 0.55, 0.9)))); dummy.updateMatrix(); puffs.setMatrixAt(pi++, dummy.matrix);
      }
    });
    puffs.instanceMatrix.needsUpdate = true;
    // landing: Edison's bulb catches, the lab warms up, the string lights ripple outward
    setFil(hero, lit, 1); hero.g.updateWorldMatrix(true, false); BULB.x = 0; v3.set(0, 6.4, 0); hero.g.localToWorld(v3);
    const flick = 1 + 0.04 * Math.sin(t * 40) * lit;
    heroHalo.s.position.copy(v3); heroHalo.s.position.z += 2; heroHalo.m.opacity = (0.5 * lit + 0.5 * burst) * flick; heroHalo.s.scale.setScalar(44 + 40 * burst + 6 * lit);
    heroCore.s.position.copy(v3); heroCore.s.position.z += 3; heroCore.m.opacity = (0.8 * lit + 0.6 * burst) * flick; heroCore.s.scale.setScalar(16 + 14 * burst);
    warm.position.set(v3.x, v3.y, v3.z + 14); warm.intensity = (55 * lit + 130 * burst) * flick;
    strand.forEach((b) => { const d = seg(t, LIT + Math.abs(b.x - v3.x) / 85 * 0.5, LIT + 0.22 + Math.abs(b.x - v3.x) / 85 * 0.5); const k = smooth(d); setFil(b, k, 1); b.h.m.opacity = 0.75 * k * flick; b.h.s.scale.setScalar(13 + 3 * k); });
    hemi.intensity = 1.35 - 0.15 * lit + 0.15 * burst; hemi.color.copy(hemiA).lerp(hemiB, lit * 0.7); key.color.copy(keyDay).lerp(keyWarm, lit); key.intensity = 2.4 - 0.3 * lit;
    renderer.toneMappingExposure = 1.05 + 0.12 * lit;
    shock.visible = ts > 0 && ts < 0.55; if (shock.visible) { const q = ts / 0.55; shock.position.set(v3.x, v3.y, 8); shock.scale.setScalar(4 + 24 * (1 - (1 - q) ** 2.2)); shMat.opacity = 0.8 * (1 - q) ** 1.5; }
    for (let i = 0; i < NC; i++) {
      const [vx, vy, vz, dl] = cDir[i]; const q = ts - dl * 0.01;
      if (q < 0 || q > 0.9) { HIDE(conf, i); continue; }
      dummy.position.set(v3.x + vx * q, v3.y + vy * q - 30 * q * q, 8 + vz * q); dummy.rotation.set(q * 9 + i, q * 7, i); dummy.scale.setScalar((1.5 + hash3(i, 9, 5) * 1.2) * (1 - smooth(seg(q, 0.55, 0.9)))); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix);
    }
    conf.instanceMatrix.needsUpdate = true;
    const count = t >= LIT ? to : Math.min(to, Math.max(start, Math.round(start + span * pr)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); if (o.material && !disposables.includes(o.material)) o.material.dispose?.(); }); for (const d of disposables) d.dispose?.(); puffs.dispose?.(); conf.dispose?.(); gt?.dispose?.(); renderer.dispose(); } };
}
