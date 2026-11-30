// Dec 1 (Kytheros Day 22) Q6: "At what temperature does water boil at sea level, in °F?"
// "Rolling boil": a night beach diorama (sand cutaway, moonlit sea on the horizon = sea level) with a glass beaker of water over a
// camp-stove burner. A big glass thermometer stands in the water; its mercury climbs in step with the count. The blue flames grow,
// tiny bubbles start at the bottom, then streams, then a rolling boil, steam pours off, and as the count lands on the guess the
// water surges: a boil-over splash, a steam plume and a glint at the top of the thermometer. All heat visuals run on the
// animation's own progress (0..1), never on a fixed temperature, and the scale has unlabeled ticks, so nothing says the answer.
// Count UP from 0.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = '°F';

const D = 3.45, OUT0 = 3.15, C0 = 0.3, C1 = 2.3;
const SAND = -60, GAUZE = -30, BFLOOR = -28, WTOP = 16, RIM = 22, R = 24;     // sand top, gauze, beaker floor, water surface, rim, outer radius
const TB = -18, TT = 38;                                                       // thermometer: bulb top, tube top
const TX = -8, TZ = 9;                                                                 // thermometer x
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;

// ---------- the beach: a sand cutaway with a few shells ----------
function sandV() {
  const v = new Vox(), S = ['#e2bb78', '#dbb36e', '#e8c584'], DK = ['#9a7442', '#8c693c', '#a37c48'];
  for (let x = -74; x <= 74; x++) for (let z = -44; z <= 30; z++) for (let y = -82; y <= SAND; y++) {
    const h = hash3(x, y, z);
    if (y === SAND) v.set(x, y, z, h > 0.8 ? '#efd292' : h > 0.4 ? S[0] : S[1]);
    else if (y > SAND - 3) v.set(x, y, z, S[Math.floor(h * 3)]);
    else v.set(x, y, z, y > SAND - 10 && h > 0.3 ? '#b8905a' : DK[Math.floor(h * 3)]);
  }
  // a starfish, a spiral shell, a pebble or two
  const star = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1], [3, 0], [-3, 0], [0, 3], [0, -3]];
  for (const [a, b] of star) v.set(-48 + a, SAND + 1, 18 + b, hash3(a, b, 3) > 0.7 ? '#ff9a6a' : '#f2603a');
  v.set(-48, SAND + 2, 18, '#ffc29a');
  for (const [a, b, c] of [[44, 20, '#cfd6e6'], [45, 20, '#aeb6c8'], [44, 19, '#8d96ac'], [52, 8, '#8d96ac'], [-56, -8, '#aeb6c8'], [-55, -8, '#8d96ac']]) v.set(a, SAND + 1, b, c);
  for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) if (a * a / 9 + b * b / 4 <= 1) v.set(54 + a, SAND + 1, 14 + b, (a + b) % 2 ? '#fbe9d0' : '#f3c9c0');
  v.set(54, SAND + 2, 14, '#fbe9d0');
  return v;
}
// ---------- the sea far behind (sea level!) with a moon glitter road ----------
function seaV() {
  const v = new Vox(), TOPY = -4;
  for (let x = -96; x <= 96; x++) for (let y = SAND - 2; y <= TOPY; y++) {
    const k = (y - SAND) / (TOPY - SAND), h = hash3(x, y, 8);
    let c = k > 0.9 ? '#24427f' : k > 0.6 ? (h > 0.5 ? '#193370' : '#1b3777') : (h > 0.5 ? '#13275a' : '#152b60');
    if (y === TOPY) c = '#4a70c0';
    for (let z = -72; z <= -66; z++) v.set(x, y, z, c);
  }
  return v;
}
function moonV() {
  const v = new Vox();
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) if (x * x + y * y <= 64) { const h = hash3(x, y, 4); v.set(x, y, 0, ((x + 3) ** 2 + (y - 2) ** 2 < 5 || (x - 3) ** 2 + (y + 3) ** 2 < 4 || (x + 2) ** 2 + (y + 4) ** 2 < 2) ? '#e3d8ae' : h > 0.9 ? '#efe3b8' : '#fff4cc', true); }
  return v;
}
// ---------- camp stove + tripod + gauze ----------
function stoveV() {
  const v = new Vox(), IR = ['#2a2e39', '#262a35', '#2e3240'];
  for (let x = -22; x <= 22; x++) for (let z = -13; z <= 13; z++) for (let y = SAND + 1; y <= SAND + 6; y++) {
    if (y === SAND + 6 && Math.abs(x) <= 19 && Math.abs(z) <= 10 && (x + 22) % 9 >= 5 && (x + 22) % 9 <= 7) { v.set(x, y, z, '#0a0b10'); continue; }   // burner ports
    v.set(x, y, z, y === SAND + 6 ? '#5a6180' : IR[Math.floor(hash3(x, y, z) * 3)]);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = SAND + 1; y < GAUZE; y++) { const k = (y - SAND) / (GAUZE - SAND), cx = sx * (31 - 4 * k); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) v.set(cx + a, y, sz * 15 + b, '#3b4158'); }
  // wire gauze plate
  for (let x = -33; x <= 33; x++) for (let z = -17; z <= 17; z++) if ((x / 33) ** 2 + (z / 17) ** 2 <= 1) v.set(x, GAUZE, z, (x + z) % 3 === 0 ? '#9099b5' : '#4a516c');
  for (let x = -33; x <= 33; x++) for (let z = -17; z <= 17; z++) { const e = (x / 33) ** 2 + (z / 17) ** 2; if (e <= 1 && e > 0.88) v.set(x, GAUZE + 1, z, '#7d86a3'); }
  return v;
}
function flameV(h) {
  const v = new Vox(), hs = Math.round(h);
  for (let y = 0; y < hs; y++) { const k = y / hs, w = Math.max(0.5, 2.6 * (1 - k) ** 1.2 + 0.4), d = Math.max(0.5, 1.8 * (1 - k) ** 1.2 + 0.4);
    const c = k < 0.45 ? '#3f86ff' : k < 0.75 ? '#6fb4ff' : '#d8ecff';
    for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) if ((x / w) ** 2 + (z / d) ** 2 <= 1) v.set(x, y, z, c, true); }
  return v;
}
// ---------- glass beaker (ring wall + floor) and the water ----------
function glassV() {
  const v = new Vox(), G = ['#cdeaff', '#c2e2fa', '#d6efff'];
  for (let y = BFLOOR; y <= RIM; y++) for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    const r = Math.hypot(x, z);
    if (r > R + 0.2) continue;
    const wall = r > R - 2.1, floor = y <= BFLOOR + 1;
    if (!wall && !floor) continue;
    const h = hash3(x, y, z);
    let c = G[Math.floor(h * 3)];
    if (y >= RIM - 1) c = '#ffffff';                                       // bright lip
    else if (wall && x < -R * 0.55 && z > 0) c = '#f4fbff';               // soft highlight column, front-left
    else if (wall && x > R * 0.7) c = '#9fd0f0';
    v.set(x, y, z, c);
  }
  // pouring spout on the right
  for (let y = RIM - 2; y <= RIM; y++) for (let a = 0; a < 3; a++) v.set(R + 1 + a, y - a, 0, '#ffffff');
  // graduation marks on the front face (unlabeled), right half
  for (const yy of [-14, -2, 10, 22]) for (let x = 8; x <= (yy === 10 ? 17 : 14); x++) { const z = Math.round(Math.sqrt(Math.max(0, R * R - x * x))); v.set(x, yy, z + 1, '#f8fdff'); }
  return v;
}
function waterV() {
  const v = new Vox(), W = ['#2f93e4', '#2a8add', '#3a9eee'];
  for (let y = BFLOOR + 2; y <= WTOP; y++) for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (Math.hypot(x, z) <= R - 2) v.set(x, y, z, y === WTOP ? (hash3(x, z, 2) > 0.6 ? '#a8e6ff' : '#7fd3ff') : W[Math.floor(hash3(x, y, z) * 3)]);
  return v;
}
// ---------- the thermometer: frosted back plate with an unlabeled scale, a clear channel, a bulb ----------
function thermoV() {
  const v = new Vox();
  for (let y = TB; y <= TT; y++) for (let x = -5; x <= 5; x++) for (let z = -2; z <= 2; z++) {
    let c = '#f2f8ff';
    if (Math.abs(z) === 2 || Math.abs(x) === 5) c = '#cfe2f8';
    if (z >= 1 && x >= -1 && x <= 1) c = '#1c2745';                         // the empty channel the mercury fills
    if (z >= 1 && x === -4 && (y - TB) % 4 === 0) c = '#2a3a63';            // scale ticks: long every 4th
    if (z >= 1 && x === -3 && (y - TB) % 16 === 0) c = '#2a3a63';
    if (z >= 1 && x === 3 && (y - TB) % 4 === 0) c = '#2a3a63';
    if (z >= 1 && x === 4 && (y - TB) % 8 === 0) c = '#2a3a63';
    v.set(x, y, z, c);
  }
  for (let x = -5; x <= 5; x++) for (let z = -2; z <= 2; z++) v.set(x, TT + 1, z, '#cfe2f8');
  return v;
}
function bulbV() {
  const v = new Vox(), r = 5.2;
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) if (x * x + y * y + z * z <= r * r) v.set(x, y, z, hash3(x, y, z) > 0.8 ? '#ff6a5a' : '#ee2f2f');
  v.set(-2, 3, 4, '#ffb0a0', true); v.set(-3, 2, 3, '#ff9585', true);
  return v;
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(), ov = new THREE.Scene(), disp = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  scene.environment = envTex; scene.environmentIntensity = 0.35; disp.push(envTex);
  const mk = (o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o }); disp.push(m); return m; };
  const solid = mk({ roughness: 0.85 }), sandMat = mk({ roughness: 0.95 });
  const glassMat = mk({ roughness: 0.08, transparent: true, opacity: 0.2, depthWrite: false });
  const waterMat = mk({ roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x1a6cff, emissiveIntensity: 0.06 });
  const bulbMat = mk({ roughness: 0.3, emissive: 0xff2010, emissiveIntensity: 0.1, transparent: true, opacity: 1 }), thMat = mk({ roughness: 0.4, transparent: true, opacity: 1 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disp.push(glowMat);
  const vobj = (vox, { cast = true, mat = solid, scale = 1, recv = true, order = 0 } = {}) => { const g = mesh(vox, { jitter: 0.05, scale }); const grp = new THREE.Group();
    if (g.solid) { disp.push(g.solid); const m = new THREE.Mesh(g.solid, mat); m.castShadow = cast; m.receiveShadow = recv; m.renderOrder = order; grp.add(m); }
    if (g.glow) { disp.push(g.glow); const m = new THREE.Mesh(g.glow, glowMat); m.renderOrder = order; grp.add(m); } return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disp.push(gTex);

  // ---- camera: ortho side view, a touch above ----
  const aspect = W / H;
  const VW = Math.max(124, 122 * aspect), hh = VW / aspect / 2, pxPerUnit = W / VW;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize(), tgt = new THREE.Vector3();
  const look = (x, y, z, zoom) => { tgt.set(x, y, z); cam.position.copy(tgt).addScaledVector(dir, 800); cam.lookAt(tgt); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const camY = -78 + hh;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new OutputPass());

  // ---- lights: warm key upper-left, cool moon rim from behind right, warm stove glow from below ----
  scene.add(new THREE.HemisphereLight(0x8fa6ff, 0x3a2e24, 0.55));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.0); key.position.set(-150, 150, 120); key.castShadow = true;
  const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); Object.assign(key.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 700 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.35; key.shadow.radius = 3; scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0x6f86d8, 0.5); fill.position.set(150, 40, 150); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xbfe6ff, 1.4); rim.position.set(140, 70, -160); scene.add(rim);
  const heat = new THREE.PointLight(0x6aa8ff, 0, 240, 1.2); heat.position.set(0, -42, 50); scene.add(heat);

  // ---- world ----
  const world = new THREE.Group(); scene.add(world);
  world.add(vobj(sandV(), { mat: sandMat }));
  world.add(vobj(seaV(), { cast: false, recv: false }));
  const moon = vobj(moonV(), { cast: false, recv: false }); moon.position.set(48, 12, -68); world.add(moon);
  world.add(vobj(stoveV()));
  const flames = []; for (let i = 0; i < 5; i++) { const f = vobj(flameV(20), { cast: false, recv: false }); const x = -17 + i * 8.5 + 0.5; f.position.set(x, SAND + 7, 0); world.add(f); flames.push({ f, ph: i * 1.7, x }); }
  const th = vobj(thermoV(), { mat: thMat, order: 3 }); th.position.set(TX, 0, TZ); world.add(th);
  const bulb = vobj(bulbV(), { mat: bulbMat, order: 3 }); bulb.position.set(TX, BFLOOR + 2 + 5, TZ); world.add(bulb);
  // mercury: a red column that grows with the count (a plain box, scaled)
  const mGeo = new THREE.BoxGeometry(3, 1, 1.8); mGeo.translate(0, 0.5, 0);
  const mMat = new THREE.MeshStandardMaterial({ color: 0xff2a22, roughness: 0.25, emissive: 0xff1a10, emissiveIntensity: 0.9, transparent: true, opacity: 1 }); disp.push(mGeo, mMat);
  const merc = new THREE.Mesh(mGeo, mMat); merc.position.set(TX, TB, TZ + 1.9); merc.castShadow = false; merc.renderOrder = 3; world.add(merc);
  const beaker = new THREE.Group(); world.add(beaker);
  const waterG = vobj(waterV(), { mat: waterMat, cast: false, order: 1 }); beaker.add(waterG);
  beaker.add(vobj(glassV(), { mat: glassMat, cast: false, recv: false, order: 2 }));
  // contact shadow under the stove
  const csM = new THREE.MeshBasicMaterial({ map: gTex, color: 0x2a1a08, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), csM); cs.rotation.x = -Math.PI / 2; cs.position.set(0, SAND + 0.6, 0); world.add(cs); disp.push(cs.geometry, csM);
  // blue stove glow on the sand
  const sgM = new THREE.MeshBasicMaterial({ map: gTex, color: 0x4a9bff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(120, 56), sgM); sg.rotation.x = -Math.PI / 2; sg.position.set(0, SAND + 0.9, 6); world.add(sg); disp.push(sg.geometry, sgM);
  // moon glitter on the far sea: short bars that shimmer
  const NG = 12, gGeo = new THREE.BoxGeometry(1, 1, 1), gMat = new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.7, depthWrite: false });
  const glit = new THREE.InstancedMesh(gGeo, gMat, NG); glit.frustumCulled = false; scene.add(glit); disp.push(gGeo, gMat);
  // wave crests drifting on the far sea
  const NW = 16, wGeo = new THREE.BoxGeometry(1, 1, 1), wMat = new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.55, depthWrite: false });
  const waves = new THREE.InstancedMesh(wGeo, wMat, NW); waves.frustumCulled = false; scene.add(waves); disp.push(wGeo, wMat);
  // bubbles climbing through the water
  const NB = lite ? 34 : 60, bGeo = new THREE.BoxGeometry(1, 1, 1), bMat = new THREE.MeshStandardMaterial({ color: 0xe8fbff, roughness: 0.15, transparent: true, opacity: 0.78, emissive: 0x9fe0ff, emissiveIntensity: 0.4, depthWrite: false });
  const bub = new THREE.InstancedMesh(bGeo, bMat, NB); bub.frustumCulled = false; bub.renderOrder = 3; scene.add(bub); disp.push(bGeo, bMat);
  // surface foam
  const NF = lite ? 14 : 24, foam = new THREE.InstancedMesh(bGeo, bMat, NF); foam.frustumCulled = false; foam.renderOrder = 3; scene.add(foam);
  // steam
  const NST = lite ? 22 : 38, sGeo = new THREE.BoxGeometry(1, 1, 1), sMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
  const steam = new THREE.InstancedMesh(sGeo, sMat, NST); steam.frustumCulled = false; steam.renderOrder = 4; scene.add(steam); disp.push(sGeo, sMat);
  // droplets thrown out by the boil-over
  const NC = 26, cMat = new THREE.MeshStandardMaterial({ color: 0x6fcfff, roughness: 0.2, emissive: 0x2a9cff, emissiveIntensity: 0.8 }); disp.push(cMat);
  const drops = new THREE.InstancedMesh(bGeo, cMat, NC); drops.frustumCulled = false; scene.add(drops);
  // sparkles + glint (overlay)
  const NS = 18, spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3 + 3), 3));
  const spM = new THREE.PointsMaterial({ size: 4.0 * pxPerUnit, sizeAttenuation: false, map: gTex, color: 0xdff3ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const spark = new THREE.Points(spG, spM); spark.frustumCulled = false; ov.add(spark); disp.push(spG, spM);
  const flG = new THREE.BufferGeometry(); flG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3), 3));
  const flM = new THREE.PointsMaterial({ size: 36 * pxPerUnit, sizeAttenuation: false, map: gTex, color: 0xcfeaff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flG, flM); flash.frustumCulled = false; ov.add(flash); disp.push(flG, flM);

  const c1 = to <= 3 ? Math.min(C1, 1.6) : C1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, C0, c1));
  const dummy = new THREE.Object3D();
  const hide = (inst, i) => { dummy.position.set(0, -9999, 0); dummy.scale.setScalar(0.0001); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); };
  const BT = c1;                                                              // boil-over lands with the count
  function update(t) {
    t = Math.max(0, Math.min(D, t));
    const cp = easeOutCubic(seg(t, C0, c1));                                  // count progress 0..1 (mercury follows it)
    const p = smooth(seg(t, C0 - 0.1, c1)), pe = p * p, count = t >= c1 ? to : Math.round(cntAt(t)), tp = t - BT, surged = tp >= 0;
    const surge = surged ? Math.exp(-3.2 * tp) : 0, pulse = surged ? Math.exp(-9 * tp) * Math.sin(tp * 26) : 0;
    // thermometer: the mercury follows the count; bulb glows warmer as it climbs
    merc.scale.y = 3 + (TT - 2 - TB - 3) * cp; bulbMat.emissiveIntensity = 0.1 + 0.5 * pe; mMat.emissiveIntensity = 0.3 + 0.5 * pe;
    // heat: blue stove glow, water takes a faint warm shimmer
    heat.intensity = (60 + 900 * p) * (1 - 0.5 * seg(t, BT + 0.4, D));
    waterMat.emissiveIntensity = 0.06 + 0.16 * pe;
    flames.forEach(({ f, ph, x }) => { const fl = 0.78 + 0.22 * Math.sin(t * 19 + ph) * Math.sin(t * 8.3 + ph * 2.1), hgt = Math.min(1.0, (0.35 + 0.65 * p) * fl * (1 + 0.15 * surge)); f.scale.set(1.0 + 0.5 * p, hgt, 1.2); f.position.x = x + 0.5 * Math.sin(t * 13 + ph); });
    // water level: a slow swell, and the surge on the boil-over
    const lvl = seg(p, 0.3, 0.95);
    const wh = WTOP - BFLOOR - 2; waterG.scale.y = 1 + 0.03 * lvl + 0.1 * surge + 0.04 * pulse; waterG.position.y = (BFLOOR + 2) * (1 - waterG.scale.y);
    const surfY = BFLOOR + 2 + wh * waterG.scale.y + 0.5;
    // bubbles: sparse tiny ones from the gauze, then streams, then a rolling boil
    const boil = clamp01(lvl * 1.1 + 0.55 * surge);
    for (let i = 0; i < NB; i++) {
      const gate = 0.04 + 0.96 * (i / NB);
      if (boil <= gate * 0.97 || t < C0) { hide(bub, i); continue; }
      const sp = 0.35 + 1.0 * boil + 0.4 * hash3(i, 1, 6), ph = hash3(i, 2, 6), u = (t * sp * 0.9 + ph) % 1;
      const ang = hash3(i, 3, 6) * TAU, rr = (R - 6) * Math.sqrt(hash3(i, 4, 6)), x = Math.cos(ang) * rr, z = Math.sin(ang) * rr * 0.9;
      const y = lerp(BFLOOR + 3, surfY - 1, u), s = (1.3 + 3.2 * boil * hash3(i, 5, 6)) * (0.6 + 0.6 * u) * Math.min(1, u * 9) * Math.min(1, (1 - u) * 9);
      dummy.position.set(x + 1.2 * Math.sin(t * 9 + i), y, z); dummy.scale.setScalar(Math.max(0.0001, s)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); bub.setMatrixAt(i, dummy.matrix); }
    bub.instanceMatrix.needsUpdate = true;
    // surface foam bobbing at the top once it really boils
    for (let i = 0; i < NF; i++) {
      const g = seg(boil, 0.35, 1);
      if (g <= i / NF * 0.9 || t < C0) { hide(foam, i); continue; }
      const ang = hash3(i, 7, 6) * TAU, rr = (R - 5 + 4 * surge) * Math.sqrt(hash3(i, 8, 6)), up = 1 + 3.2 * boil * Math.max(0, Math.sin(t * (9 + 6 * hash3(i, 9, 6)) + i * 2.3)) + 2 * surge;
      dummy.position.set(Math.cos(ang) * rr, surfY + up * 0.5, Math.sin(ang) * rr * 0.9); dummy.scale.set(2.6 + 2 * hash3(i, 3, 5), up, 2.4 + 2 * hash3(i, 4, 5)); dummy.rotation.set(0, i, 0); dummy.updateMatrix(); foam.setMatrixAt(i, dummy.matrix); }
    foam.instanceMatrix.needsUpdate = true;
    // steam: wisps once it warms up, a big plume on the surge
    const gate = seg(p, 0.2, 0.9) * 0.9 + 0.1 * surge, boost = 1 + 0.9 * surge;
    for (let i = 0; i < NST; i++) {
      const u = (t * (0.5 + 0.3 * hash3(i, 1, 2)) * boost + hash3(i, 5, 2)) % 1;
      if (hash3(i, 7, 2) > gate || p < 0.18) { hide(steam, i); continue; }
      const side = (hash3(i, 2, 2) * 2 - 1) * (10 + 12 * surge), s = (3.5 + 4.5 * u) * (1 + 0.3 * surge), y = RIM + 3 + u * (22 + 10 * surge);
      dummy.position.set(side + 6 * Math.sin(u * 5 + i * 2) * u, y, 2 + 4 * (hash3(i, 8, 2) - 0.5)); dummy.scale.setScalar(s * Math.sin(Math.PI * Math.min(1, u * 1.1))); dummy.rotation.set(0, u * 1.5, u * 2 + i); dummy.updateMatrix(); steam.setMatrixAt(i, dummy.matrix); }
    steam.instanceMatrix.needsUpdate = true;
    // boil-over droplets: arc out over the rim and fall back
    for (let i = 0; i < NC; i++) {
      if (!surged || tp > 1.0) { hide(drops, i); continue; }
      const a = (hash3(i, 1, 3) * 2 - 1) * 0.9, spd = 40 + 50 * hash3(i, 2, 3), vx = Math.sin(a) * spd * 0.8, vy = 46 + 40 * hash3(i, 3, 3);
      const y = surfY + vy * tp - 150 * tp * tp, x = (hash3(i, 4, 3) * 2 - 1) * 14 + vx * tp; if (y < surfY - 2 || y > 60) { hide(drops, i); continue; }
      dummy.position.set(x, y, (hash3(i, 5, 3) - 0.5) * 14); dummy.scale.set(2.6, 3.4 - 1.0 * tp, 2.6); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix); }
    drops.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NG; i++) { const row = Math.floor(i / 2), w = (1 + 5 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2.1))) * (1 - row * 0.1); dummy.position.set(48 + 3 * Math.sin(t * 1.3 + i), SAND + 5 + row * 7, -65); dummy.scale.set(Math.max(0.2, w), 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); glit.setMatrixAt(i, dummy.matrix); }
    glit.instanceMatrix.needsUpdate = true;
    sgM.opacity = 0.1 + 0.28 * p + 0.2 * surge;
    beaker.position.set(0.5 * boil * Math.sin(t * 47) * (surged ? 1.4 : 1), 1.3 * Math.max(0, pulse) + 0.35 * boil * Math.max(0, Math.sin(t * 31)), 0);
    // sea: crests slide slowly
    for (let i = 0; i < NW; i++) { const row = i % 4, x = ((hash3(i, 1, 1) * 200 + t * (3 + row)) % 200) - 100, y = SAND + 7 + row * 9 + (hash3(i, 2, 1) * 4); dummy.position.set(x, y, -63); dummy.scale.set(6 + 5 * hash3(i, 3, 1), 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); waves.setMatrixAt(i, dummy.matrix); }
    waves.instanceMatrix.needsUpdate = true;
    // overlay: a glint at the top of the thermometer + sparkles at the surge
    const sp = spG.attributes.position.array, gx = TX, gy = TT - 2;
    if (surged && tp < 0.7) { const k = tp / 0.7; for (let i = 0; i < NS; i++) { const a = hash3(i, 1, 4) * TAU, rr = (6 + 26 * hash3(i, 2, 4)) * Math.sqrt(k); sp[3 * i] = gx + Math.cos(a) * rr; sp[3 * i + 1] = gy + Math.sin(a) * rr * 0.9 + 4 * k; sp[3 * i + 2] = 40; } spM.opacity = 1 - k; }
    else { for (let i = 0; i < NS; i++) sp[3 * i + 1] = -9999; spM.opacity = 0; }
    spG.attributes.position.needsUpdate = true;
    const fa = flG.attributes.position.array; fa[0] = gx; fa[1] = gy; fa[2] = 40; flG.attributes.position.needsUpdate = true; flM.opacity = surged ? Math.max(0, 1 - tp / 0.3) : 0; flash.visible = surged && tp < 0.3;
    // camera: slow push-in as the heat builds, a kick and breath out on the surge
    const kick = surged ? Math.exp(-14 * tp) * Math.sin(tp * 60) * 0.6 : 0;
    look(0 + 2 * smooth(seg(t, 0, D)) + kick, camY + (surged ? kick * 0.6 : 0), 0, 1.0 + 0.035 * smooth(seg(t, 0, c1)) - 0.02 * smooth(seg(t, c1, D)));
    return { count, settle: surged ? Math.exp(-6 * tp) * Math.sin(tp * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return {
    D, update,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints) o.geometry?.dispose?.(); }); disp.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
