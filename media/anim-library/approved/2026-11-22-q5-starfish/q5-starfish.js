// Nov 22 Q5 answer animation: "Arm by arm". A cut-away block of sunlit sea floats in the night sky; on its sandy floor a
// voxel sea star starts as a bare round body and sprouts one arm per count (each arm buds, pops out with a little sand
// puff and curls its tip), filling evenly spaced slots clockwise so the shape only completes on the player's own number.
// Caustics ripple over the sand and the star, kelp sways, a few reef fish cruise left -> right and bubbles rise.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), degrade(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, hash3, rng } from './voxel.js';
import { C, starDisc, starArm, rock, branchCoral, seaFan, brainCoral, kelpSeg, urchin, scallop, fish, pebble } from './models-n22q5.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOutBack = (k, c = 2.2) => 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
// timeline (s): whole scene 3.6 s incl. fade. The count ends at c1 (earlier for 1-4 arms so tiny guesses don't idle at 0).
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.16, c1: 2.75, outStart: 3.32 };
const MAXARMS = 40;                                                    // above this, each visible arm stands for several

// Caustics: a small tileable Voronoi-edge texture baked once on the CPU, sampled twice (two drifting layers, nearest filter on a
// quarter-unit grid so the light web stays pixel-crisp and voxel-native) and added to up-facing surfaces. Two texture reads per pixel.
const CAUS = { uTime: { value: 0 }, uCaus: { value: 1 }, uCausTex: { value: null } };
function causTexture() {
  const N = 128, CELLS = 6, data = new Uint8Array(N * N * 4), R = rng(4242), pts = [];
  for (let i = 0; i < CELLS * CELLS; i++) pts.push([R(), R()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5) / N, v = (y + 0.5) / N; let m1 = 9, m2 = 9;
    for (const [px, py] of pts) { let dx = px - u, dy = py - v; dx -= Math.round(dx); dy -= Math.round(dy); const d = Math.sqrt(dx * dx + dy * dy); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; }
    const e = (m2 - m1) * CELLS; const c = Math.max(0, 1 - e / 0.26) ** 2.0; const k = (y * N + x) * 4; data[k] = data[k + 1] = data[k + 2] = Math.round(c * 255); data[k + 3] = 255; }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const CAUS_GLSL = `uniform float uTime; uniform float uCaus; uniform sampler2D uCausTex; varying vec3 vCW; varying float vCUp;
float causP(vec2 w, float t) { vec2 q = floor(w * 4.0 + 0.5) / 4.0;
  float a = texture2D(uCausTex, q * 0.052 + vec2(t * 0.021, t * 0.013) + 0.05 * sin(q.yx * 0.35 + t * 1.3)).r;
  float b = texture2D(uCausTex, mat2(0.87, -0.5, 0.5, 0.87) * q * 0.068 + vec2(0.37 - t * 0.017, 0.21 + t * 0.019) + 0.05 * cos(q * 0.3 + t * 1.1)).r;
  return a * 0.8 + b * 0.5 + a * b * 1.2; }\n`;
function causMat(params, amt = 1) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...params });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, CAUS); sh.uniforms.uAmt = { value: amt };
    sh.vertexShader = 'varying vec3 vCW; varying float vCUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 cwp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cwp = instanceMatrix * cwp;
      #endif
      cwp = modelMatrix * cwp; vCW = cwp.xyz; vCUp = normalize(mat3(modelMatrix) * objectNormal).y;`);
    sh.fragmentShader = CAUS_GLSL + 'uniform float uAmt;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float cz = causP(vCW.xz, uTime);
      outgoingLight = outgoingLight * (1.0 - 0.0) + (diffuseColor.rgb * 0.5 + vec3(0.25, 0.42, 0.48)) * cz * smoothstep(0.15, 0.85, vCUp) * uCaus * uAmt;
      #include <opaque_fragment>`); };
  return m;
}

export function createStarfishScene({ canvas, W, H, from = 0, to = 6, lite = false }) {
  if (!CAUS.uCausTex.value) CAUS.uCausTex.value = causTexture();
  from = Math.max(0, Math.round(from)); to = Math.max(from, Math.round(to)); const span = to - from;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene();
  const disposables = [];

  // ---------- count -> time ----------
  const NA = Math.min(span, MAXARMS);
  const c1 = span <= 0 ? TL.c1 : Math.min(TL.c1, 0.62 + 0.5 * span);   // 1 arm: lands at 1.12 s, 5+ arms: at 2.75 s
  const PW = span <= 12 ? 1.35 : span <= 40 ? 2.0 : 3.0;
  const ease = (k) => 1 - (1 - k) ** PW; const easeInv = (e) => 1 - (1 - clamp01(e)) ** (1 / PW);
  const prog = (t) => ease(seg(t, TL.c0, c1));
  const tAt = (p) => TL.c0 + easeInv(p) * (c1 - TL.c0);
  const armT = []; for (let k = 1; k <= NA; k++) armT.push(tAt(Math.ceil(k * span / NA) / span));
  const lastT = armT.length ? armT[armT.length - 1] : c1;

  // ---------- seabed slab (0.5-unit voxels; sand top at y = 0) ----------
  const ES = 0.5; const SX = 52, SZ0 = -30, SZ1 = 22, DEPTH = 9;   // cells
  const S = new THREE.Vector3(0, 0, -2.6);                            // star centre (world)
  const slab = new Vox();
  for (let x = -SX; x <= SX; x++) for (let z = SZ0; z <= SZ1; z++) {
    const wx = x * ES, wz = z * ES; const dS = Math.hypot(wx - S.x, wz - S.z);
    const dune = dS > 10.5 ? Math.max(0, Math.sin(wx * 0.23 + 1.3) * Math.cos(wz * 0.31) * 1.6 + hash3(x >> 2, 1, z >> 2) * 0.6 - 0.4) : 0;
    const top = Math.round(dune);
    const band = ((x * 0.9 + z * 0.35 + Math.sin(z * 0.25) * 2) % 7 + 7) % 7;
    const shell = z >= SZ1 - 1 || z <= SZ0 + 1 || Math.abs(x) >= SX - 1;   // interior stays hollow (never seen): far fewer voxels to mesh
    for (let y = shell ? -DEPTH : top - 1; y <= top; y++) {
      let c;
      if (y >= top) c = band < 1.2 ? C.sandL : band > 5.6 ? C.sandD : (hash3(x, y, z) < 0.08 ? C.sandD : C.sand);
      else { const wob = Math.round(Math.sin(x * 0.21 + z * 0.13) * 1.2); const yy = y + wob;
        c = yy > -2 ? C.sandW : yy > -4 ? C.strat1 : yy > -6 ? C.strat2 : yy > -8 ? C.strat3 : C.strat4;
        if (yy <= -4 && hash3(x, y, z) < 0.06) c = C.pebbleD; }
      slab.set(x, y, z, c);
    }
  }
  const sandMat = causMat({}, 1); disposables.push(sandMat);
  const slabObj = toObject(slab, { scale: ES, jitter: 0.045 }, { solid: sandMat }); slabObj.position.y = -0.25; scene.add(slabObj);
  const sandH = (wx, wz) => { const x = Math.round(wx / ES), z = Math.round(wz / ES); let y = 0; while (slab.has(x, y + 1, z)) y++; return y * ES; };

  // ---------- reef props ----------
  const propMat = causMat({}, 0.8); disposables.push(propMat);
  const PS = 0.34; const place = (vox, wx, wz, s = PS, ry = 0, extra = {}) => { const o = toObject(vox, { scale: s, jitter: 0.05, ...extra }, { solid: propMat }); o.position.set(wx, sandH(wx, wz) - 0.02, wz); o.rotation.y = ry; scene.add(o); return o; };
  place(rock(8, 7, 6, 3), -15.5, -9.5, PS, 0.3); place(branchCoral(10, 4), -14.0, -8.6); place(seaFan(7, 13, 2), -17.2, -11.2, PS, 0.25);
  place(rock(6, 5, 5, 8), 14.5, -10.5, PS, -0.4); place(brainCoral(4), 12.6, -8.2); place(branchCoral(8, 9, C.coralV, C.coralVD), 16.2, -9.4);
  place(rock(5, 4, 4, 12), -13, 5.5, PS, 0.8); place(branchCoral(7, 13), -13.8, 4.6);
  place(urchin(2), 11.2, 4.2); place(scallop(), 8.6, 6.6, PS, 0.6); place(scallop(), -8.6, -8.4, PS, -0.9);
  place(brainCoral(3), 10.4, -2.4); place(seaFan(5, 9, 5), 5.5, -11.6, PS, -0.2);
  { const R = rng(91); for (let i = 0; i < 30; i++) { const wx = (R() - 0.5) * 40, wz = -13 + R() * 21; if (Math.hypot(wx - S.x, wz - S.z) < 9.2) continue; place(pebble(i), wx, wz, PS, R() * 3); } }
  // kelp strands: stacked segments in nested groups so each joint bends a little more -> soft sway
  const kelps = [];
  for (const [wx, wz, n, ph] of [[-19.5, -12.5, 4, 0], [-17.8, -13.8, 5, 1.3], [-10.5, -14.2, 3, 2.1], [18.8, -13.4, 5, 0.7], [20.6, -11.8, 4, 2.6], [8.5, -14.4, 3, 1.8]]) {
    const root = new THREE.Group(); root.position.set(wx, sandH(wx, wz), wz); scene.add(root); let parent = root; const joints = [];
    for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.y = i ? 6 * 0.42 : 0; const o = toObject(kelpSeg(6, i + n * 7 + Math.round(ph * 10)), { scale: 0.42, jitter: 0.05 }, { solid: propMat }); g.add(o); parent.add(g); joints.push(g); parent = g; }
    kelps.push({ joints, ph });
  }

  // ---------- reef fish (cruise left -> right behind the star) ----------
  const fishGeo = toObject(fish(), { scale: 0.27, jitter: 0.04, center: [2, 1, 0] }, { solid: propMat });
  const school = []; { const R = rng(5); for (let i = 0; i < 4; i++) { const g = fishGeo.clone(); scene.add(g); school.push({ g, x0: -21 - i * 2.4 - R() * 1.5, y: 2.6 + (i % 2) * 0.9 + R() * 0.5, z: -8.5 - R() * 3.5, sp: 8 + R() * 1.5, ph: R() * 6 }); } }

  // ---------- the sea star (hero) ----------
  const VS = 0.3;                                                      // finer voxels for the star
  const Rd = span <= 6 ? 7 : Math.min(11, Math.round(7 + (Math.min(span, MAXARMS) - 6) * 0.13));
  const La = span <= 8 ? 18 : Math.max(15, Math.round(18 - (Math.min(span, MAXARMS) - 8) * 0.1));
  const Hd = 4, Ha = 3.6;
  const hw = Math.max(0.8, Math.min(4.0, Rd * Math.sin(Math.PI / Math.max(2, NA)) * 1.1));
  const starMat = causMat({ roughness: 0.6, emissive: '#6a1c00', emissiveIntensity: 0.4 }, 0.32); disposables.push(starMat);
  const star = new THREE.Group(); star.position.copy(S); scene.add(star);
  const body = new THREE.Group(); star.add(body);
  const disc = toObject(starDisc(Rd, Hd, 3), { scale: VS, jitter: 0.04 }, { solid: starMat }); body.add(disc);
  const armGeo = toObject(starArm(hw, La, Ha, 1), { scale: VS, jitter: 0.04, center: [0, 0, 0] }, { solid: starMat });
  const r0 = Rd * VS * 0.5;                                            // arm roots sit inside the disc
  const arms = []; const RA = rng(17);
  for (let k = 0; k < NA; k++) {
    const a = 0.85 + k / NA * Math.PI * 2;                             // slot k, clockwise from upper right (first arm reads side-on)
    const pivot = new THREE.Group(); pivot.rotation.y = Math.PI / 2 - a; body.add(pivot);
    const lift = new THREE.Group(); lift.position.x = r0; pivot.add(lift);
    const o = armGeo.clone(); lift.add(o); const sv = 0.95 + RA() * 0.08; lift.visible = false;
    arms.push({ pivot, lift, o, t: armT[k], sv, ph: RA() * 6, a });
  }
  const armTip = (k) => { const a = arms[k].a, L = r0 + (La + 1) * VS; return new THREE.Vector3(S.x + Math.sin(a) * L, 0.35, S.z - Math.cos(a) * L); };

  // ---------- water: translucent cut-away block + rippling voxel surface ----------
  const WH = 4.6, WX0 = -SX * ES - 0.25, WX1 = SX * ES + 0.25, WZ0 = SZ0 * ES - 0.25, WZ1 = SZ1 * ES + 0.25;
  const waterMat = new THREE.MeshStandardMaterial({ color: '#3ab4ff', transparent: true, opacity: 0.16, roughness: 0.25, metalness: 0, emissive: '#0d4f9a', emissiveIntensity: 0.25, depthWrite: false });
  const wbGeo = new THREE.BoxGeometry(WX1 - WX0, WH, WZ1 - WZ0); wbGeo.translate((WX0 + WX1) / 2, WH / 2, (WZ0 + WZ1) / 2);
  // drop the top face (index group 2): the rippling tiles are the surface
  wbGeo.clearGroups(); wbGeo.addGroup(0, 12, 0); wbGeo.addGroup(18, 18, 0);
  const waterBox = new THREE.Mesh(wbGeo, [waterMat]); disposables.push(waterMat); waterBox.renderOrder = 2; waterBox.userData.noAO = 1; scene.add(waterBox);
  const CELL = 1.5; const tilesX = Math.round((WX1 - WX0) / CELL), tilesZ = Math.round((WZ1 - WZ0) / CELL);
  const tileGeo = new THREE.PlaneGeometry(CELL, CELL); tileGeo.rotateX(-Math.PI / 2);
  const tileMat = new THREE.MeshStandardMaterial({ color: '#9fe4ff', transparent: true, opacity: 0.1, roughness: 0.12, metalness: 0.1, emissive: '#1a6cc0', emissiveIntensity: 0.3, depthWrite: false });
  const tiles = new THREE.InstancedMesh(tileGeo, tileMat, tilesX * tilesZ); tiles.renderOrder = 3; tiles.userData.noAO = 1; tiles.frustumCulled = false; scene.add(tiles);
  const tilePos = []; { const col = new THREE.Color(); let i = 0; for (let a = 0; a < tilesX; a++) for (let b = 0; b < tilesZ; b++) { const x = WX0 + (a + 0.5) * CELL, z = WZ0 + (b + 0.5) * CELL; tilePos.push([x, z]);
    const h = hash3(a, b, 5); col.set(h > 0.93 ? '#e8fbff' : h < 0.3 ? '#5cc6ff' : '#8fdcff'); tiles.setColorAt(i++, col); } }
  const waveH = (x, z, t) => { const w = Math.sin(x * 0.42 + t * 1.7) * 0.55 + Math.sin(z * 0.5 - t * 1.25 + x * 0.17) * 0.35 + Math.sin((x + z) * 0.95 + t * 2.4) * 0.16; return Math.round(w * 2) * 0.11; };
  // bright water line along the front + right rims
  const rimMat = new THREE.MeshBasicMaterial({ color: '#c8f6ff', transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false });
  const rimF = new THREE.Mesh(new THREE.BoxGeometry(WX1 - WX0, 0.16, 0.16), rimMat); rimF.position.set((WX0 + WX1) / 2, WH, WZ1); rimF.userData.noAO = 1; rimF.renderOrder = 4; scene.add(rimF);

  // ---------- light shafts from the surface (additive wedges, gently drifting) ----------
  const shaftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uO; void main(){ float e = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x); float v = smoothstep(0.0, 0.9, vUv.y); gl_FragColor = vec4(vec3(0.55, 0.85, 1.0) * e * v * 0.16 * uO, e * v * 0.16 * uO); }' });
  const shafts = [];
  for (const [x, z, w, ph] of [[-9, -5, 2.4, 0], [-2.5, -8, 1.5, 1.7], [5.5, -4, 2.8, 3.1], [12, -7, 1.8, 4.4]]) {
    const g = new THREE.PlaneGeometry(w, WH * 1.25); g.translate(0, -WH * 0.62, 0);
    const m = new THREE.Mesh(g, shaftMat); m.position.set(x, WH, z); m.rotation.set(0, 0.35, 0.32); m.userData.noAO = 1; m.renderOrder = 1; scene.add(m); shafts.push({ m, x, ph });
  }

  // ---------- particles: sand puffs, sparkles (opaque instanced) + rising bubbles ----------
  const dummy = new THREE.Object3D();
  const MAXP = 700; const pMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pMat, MAXP); parts.frustumCulled = false; parts.castShadow = false; parts.userData.noAO = 1; scene.add(parts);
  const colSand = new THREE.Color(C.sandL), colGold = new THREE.Color('#ffd23f'), colWhite = new THREE.Color('#fff6d8'), colOr = new THREE.Color(C.orangeL);
  parts.setColorAt(0, colSand); let np = 0;
  const putP = (x, y, z, s, c) => { if (np >= MAXP || s <= 0.02) return; dummy.position.set(x, y, z); dummy.rotation.set(0.6, 0.5, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); parts.setMatrixAt(np, dummy.matrix); parts.setColorAt(np, c); np++; };
  const MAXB = lite ? 90 : 160;
  const bMat = new THREE.MeshStandardMaterial({ color: '#dff8ff', roughness: 0.08, metalness: 0.1, emissive: '#5fb8ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
  const bubbles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bMat, MAXB); bubbles.frustumCulled = false; bubbles.castShadow = false; bubbles.userData.noAO = 1; bubbles.renderOrder = 1; scene.add(bubbles);
  // ambient bubble streams (from the reef) + bursts from each sprouting arm
  const bub = []; { const R = rng(33);
    for (const [x, z, n] of [[-15, -8.6, 8], [14.2, -9.8, 6], [-13, 5.2, 4], [11.2, 4.2, 4]]) for (let i = 0; i < n; i++) bub.push({ x, z, t0: -R() * 4, s: 0.18 + R() * 0.2, vy: 2.2 + R() * 1.2, ph: R() * 6 });
    arms.forEach((A, k) => { const tip = armTip(k); const n = k === NA - 1 ? 9 : NA > 20 ? 1 : 3; for (let i = 0; i < n; i++) bub.push({ x: tip.x + (R() - 0.5) * 1.2, z: tip.z + (R() - 0.5) * 1.2, t0: A.t + 0.04 + R() * 0.2, s: 0.16 + R() * 0.2, vy: 2.6 + R() * 1.6, ph: R() * 6, y0: 0.4 }); }); }

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#eef6ff', '#4a3b6a', 1.1));
  const sun = new THREE.DirectionalLight('#fff2dc', 3.1); sun.position.set(-26, 64, 34); sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 26, bottom: -26, near: 1, far: 200 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#9fb6ff', 0.6); fill.position.set(50, 18, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffc8a0', 0.7); rim.position.set(18, 26, -60); scene.add(rim);
  scene.fog = new THREE.Fog('#24508f', 318, 356);

  const half = 12.6, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const target = new THREE.Vector3(0.4, 2.6, -3.2); const EL = 0.72;
  const placeCam = (yaw) => { cam.position.set(target.x + Math.sin(yaw) * Math.cos(EL) * 320, target.y + Math.sin(EL) * 320, target.z + Math.cos(yaw) * Math.cos(EL) * 320); cam.lookAt(target); };
  placeCam(0.26); cam.updateProjectionMatrix();

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 }); gt.blendIntensity = 0.6;
    // water, shafts and particles stay out of the AO normal/depth pass
    const cache = new Map();
    gt.overrideVisibility = function () { scene.traverse((o) => { cache.set(o, o.visible); if (o.userData.noAO || o.isPoints || o.isLine) o.visible = false; }); };
    gt.restoreVisibility = function () { scene.traverse((o) => { const v = cache.get(o); if (v !== undefined) o.visible = v; }); cache.clear(); };
    composer.addPass(gt); }
  composer.addPass(new OutputPass());

  function update(t) {
    CAUS.uTime.value = t;
    placeCam(0.3 - 0.13 * (1 - (1 - seg(t, 0, TL.D)) ** 2));          // slow orbit for depth

    // water surface ripples
    tilePos.forEach(([x, z], i) => { dummy.position.set(x, WH + waveH(x, z, t), z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); tiles.setMatrixAt(i, dummy.matrix); });
    tiles.instanceMatrix.needsUpdate = true;
    shafts.forEach(({ m, x, ph }) => { m.position.x = x + Math.sin(t * 0.7 + ph) * 0.8; });
    shaftMat.uniforms.uO.value = 0.75 + 0.25 * Math.sin(t * 2.1);

    // kelp sway (each joint bends more), fish cruise L -> R with a tail wiggle
    for (const { joints, ph } of kelps) joints.forEach((g, i) => { g.rotation.z = 0.07 * (i + 1) * 0.5 * Math.sin(t * 1.6 + ph - i * 0.5); g.rotation.x = 0.04 * Math.sin(t * 1.1 + ph + i); });
    for (const f of school) { const x = f.x0 + f.sp * t; f.g.position.set(x, f.y + Math.sin(t * 2.2 + f.ph) * 0.25, f.z); f.g.rotation.y = 0.18 * Math.sin(t * 13 + f.ph); }

    // the star: arms bud, pop out (overshoot), curl their tips, then idle; the last arm triggers a happy squash + tip wave
    const tl = t - lastT;
    arms.forEach((A, k) => { const a = t - A.t;
      let g = 0; if (a > -0.22) g = a < 0 ? 0.2 * ((a + 0.22) / 0.22) ** 2 : 0.2 + 0.8 * easeOutBack(clamp01(a / 0.3));
      A.lift.visible = g > 0.01;
      const wv = a > 0 ? 1 + 0.18 * Math.exp(-7 * a) * Math.sin(a * 22) : 1;          // jelly wobble across the arm
      A.lift.scale.set(Math.max(0.01, g) * A.sv, wv * (0.7 + 0.3 * clamp01(g)), (0.55 + 0.45 * clamp01(g)) * (2 - wv));
      const curl = a > 0 ? 0.32 * Math.exp(-5 * a) * Math.sin(a * 9 + 0.6) : 0;
      const wave = tl > 0 ? 0.2 * Math.exp(-3 * tl) * Math.max(0, Math.sin(tl * 10 - k / Math.max(1, NA) * Math.PI * 2)) : 0;
      A.lift.rotation.z = curl + wave + 0.025 * Math.sin(t * 2.3 + A.ph);
      A.pivot.rotation.x = 0.02 * Math.sin(t * 1.7 + A.ph); });
    const pop = tl > 0 ? Math.exp(-6 * tl) * Math.sin(tl * 16) : 0;
    const bud = arms.reduce((s, A) => { const a = t - A.t; return s + (a > 0 && a < 0.25 ? Math.sin(a / 0.25 * Math.PI) * 0.05 : 0); }, 0);
    body.scale.set(1 + 0.06 * pop + Math.min(0.06, bud), 1 - 0.14 * pop + 0.02 * Math.sin(t * 3), 1 + 0.06 * pop + Math.min(0.06, bud));
    if (!NA) body.scale.y = 1 + 0.04 * Math.sin(t * 4);

    // particles: sand puff + sparkles at each new arm tip; a gold ring for the last one
    np = 0;
    arms.forEach((A, k) => { const b = t - A.t; const last = k === NA - 1; const life = last ? 0.8 : 0.5; if (b < 0 || b > life) return;
      const tip = armTip(k); const R = rng(200 + k); const n = last ? 22 : NA > 20 ? 4 : 10;
      for (let j = 0; j < n; j++) { const th = R() * Math.PI * 2, sp = (last ? 4.5 : 3) * (0.5 + R() * 0.7), vy = (last ? 5 : 3.2) * (0.4 + R());
        const y = 0.25 + vy * b - 7 * b * b; if (y < 0.1) continue; const s = (0.26 + R() * 0.12) * (1 - b / life) + 0.04;
        putP(tip.x + Math.cos(th) * sp * b, y, tip.z + Math.sin(th) * sp * b, s, j % 4 === 0 ? colGold : j % 4 === 1 ? colWhite : colSand); }
      if (last) for (let j = 0; j < 26; j++) { const th = j / 26 * Math.PI * 2, rr = 2 + b * 13; const s = 0.42 * (1 - b / life); putP(S.x + Math.cos(th) * rr, 0.45 + 1.2 * b, S.z + Math.sin(th) * rr, s, j % 2 ? colGold : colOr); } });
    for (let i = np; i < MAXP; i++) { dummy.scale.setScalar(0); dummy.position.set(0, -99, 0); dummy.updateMatrix(); parts.setMatrixAt(i, dummy.matrix); }
    parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;

    let nb = 0;
    for (const B of bub) { if (nb >= MAXB) break; let a = t - B.t0; if (a < 0) continue; const y0 = B.y0 ?? 1.2;
      if (B.y0 === undefined) a = a % ((WH - 1.4) / B.vy);                                // ambient streams loop
      const y = y0 + B.vy * a + 0.5 * a * a; if (y > WH - 0.15) continue;
      dummy.position.set(B.x + Math.sin(a * 6 + B.ph) * 0.18, y, B.z + Math.cos(a * 5 + B.ph) * 0.12); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(B.s * (1 + 0.15 * y / WH)); dummy.updateMatrix(); bubbles.setMatrixAt(nb++, dummy.matrix); }
    for (let i = nb; i < MAXB; i++) { dummy.scale.setScalar(0); dummy.position.set(0, -99, 0); dummy.updateMatrix(); bubbles.setMatrixAt(i, dummy.matrix); }
    bubbles.instanceMatrix.needsUpdate = true;

    const count = span <= 0 ? to : t >= c1 ? to : Math.min(to, from + Math.floor(span * prog(t) + 1e-6));
    const ts = t - lastT;
    return { count, settle: span > 0 && ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh) { o.geometry?.dispose(); o.material?.dispose?.(); } }); disposables.forEach((m) => m.dispose()); renderer.dispose(); composer.dispose?.(); } };
}
export const createScene = createStarfishScene;
