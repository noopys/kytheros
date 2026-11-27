// Nov 22 Q2 answer animation: "All aboard the Mayflower" (Plymouth, 1620). Night at the Plymouth quay: Pilgrims in
// capotain hats and white collars (and women in coifs) stream left->right along the quay and up the gangplank onto the
// Mayflower; every one stepping over the rail ticks the passenger count up from 0. The queue rushes, then slows; the
// last Pilgrim steps aboard exactly on the player's number, the courses and spritsail drop open and the deck cheers.
// The deck always ends full, whatever the guess, so the scene never hints at the answer.
// Transparent canvas over the site's starry sky. lite (phones / low-end): no GTAO, no MSAA, smaller shadow map.
// createMayflowerScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Vox, toObject, mesh, hash3, rng } from './voxel.js';
import { cloud, lanternPost, gull } from './models.js';
import { MF, MASTS, SPRIT, mayflower, yard, squareSail, furledSail, flag, pilgrim, quay, bollard, chest, crate, sack, waterfront, moon } from './models-n22q2.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
// timeline (seconds). Whole thing is 3.6 s including fade in/out.
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
const PCOUNT = 2.6; const ease = (k) => 1 - (1 - k) ** PCOUNT;
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
const easeOutBack = (k) => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const smooth = (k) => k * k * (3 - 2 * k);

// boarding order: far spots first, the last Pilgrim takes the spot nearest the gangway. [x, feet y, z] in ship voxels.
const SPOTS = [[30.2, 14.5, -1.6], [8.2, 15.5, -1.4], [29.6, 14.5, 2.0], [6.6, 15.5, 2.2], [24.6, 11.5, -2.6], [12.4, 11.5, -2.6],
  [23.4, 11.5, 2.1], [12.8, 11.5, 2.1], [21.2, 11.5, -2.6], [14.8, 11.5, -2.6], [20.8, 11.5, 2.1], [15.6, 11.5, 2.1]];
const NMAX = SPOTS.length;
const ROSTER = [
  { kind: 'man', coat: MF.black, beard: true }, { kind: 'woman', coat: '#3a3550' }, { kind: 'man', coat: '#4a3324', legC: '#7a6a58' },
  { kind: 'man', coat: MF.black, legC: '#e8e4d8' }, { kind: 'woman', coat: '#6a2e2e', child: true }, { kind: 'man', coat: '#2f4a35', beard: true, hair: '#8a5a2e' },
  { kind: 'woman', coat: MF.black }, { kind: 'man', coat: MF.black, legC: '#8a8f9e', child: true }, { kind: 'man', coat: '#5a2a1e', hair: '#3a2416' },
  { kind: 'woman', coat: '#2c3a5a' }, { kind: 'man', coat: MF.black, beard: true, hair: '#c8c0b0' }, { kind: 'man', coat: '#3b2f4f', legC: '#e8e4d8' },
];

export function createMayflowerScene({ canvas, W, H, from = 0, to = 60, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.round(from) || 0, to);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const obj = (v, o = {}) => toObject(v, { jitter: 0.05, ...o }, { solid: solidMat, glow: glowMat });
  const noShadow = (g) => { g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); return g; };

  // ---------- world frame: ship voxels -> world (water line at local y 3.8 -> world 0) ----------
  const SC = 0.72, OX = -10 * SC, OY = -1.8 * SC;
  const harbor = new THREE.Group(); harbor.scale.setScalar(SC); harbor.position.set(OX, OY, 0); harbor.rotation.y = -0.3; scene.add(harbor); harbor.updateMatrixWorld();
  const toW = (x, y, z) => harbor.localToWorld(new THREE.Vector3(x, y, z));
  const shipG = new THREE.Group(); harbor.add(shipG);

  // ---------- the Mayflower (keel below the waterline removed) ----------
  const hv = mayflower(); for (const [k, v] of [...hv.m]) if (v.y < 1) hv.m.delete(k);
  shipG.add(obj(hv));
  // sails: topsails set (moored), courses + spritsail furled until the count lands
  const rigs = [];
  const BRACE = -0.6;                                                      // yards braced round so the sails show their face
  const addSail = (x, yy, [y0, y1, zw], drop, seed) => {
    const rig = new THREE.Group(); rig.position.set(x, yy, 0); rig.rotation.y = BRACE; shipG.add(rig);
    rig.add(obj(yard(zw)));
    const g = obj(squareSail(y1 - y0 + 1, zw, seed)); g.position.set(1, 0, 0); rig.add(g);
    let f = null; if (drop === true) { f = obj(furledSail(zw)); rig.add(f); g.scale.set(0.5, 0.02, 1); g.visible = false; } else if (drop === 'fill') g.scale.set(0.3, 0.94, 1);
    rigs.push({ g, f, drop });
  };
  for (const k of ['fore', 'main']) { const m = MASTS[k]; addSail(m.x, m.topsail[1] + 1, m.topsail, 'fill', 2); const f = obj(furledSail(m.course[2])); const r = new THREE.Group(); r.position.set(m.x, m.course[1] + 1, 0); r.rotation.y = BRACE; r.add(obj(yard(m.course[2]))); r.add(f); shipG.add(r); }
  addSail(SPRIT.x, SPRIT.yard, SPRIT.sail, true, 4);
  // flags (vertices waved on the CPU each frame: tiny meshes)
  const flags = [];
  const addFlag = (kind, x, yTop) => { const v = flag(kind); const { solid } = mesh(v, { jitter: 0.02 }); const m = new THREE.Mesh(solid, solidMat); m.castShadow = true;
    let w = 0; for (const p of v.m.values()) w = Math.max(w, p.x + 1); m.position.set(x + 0.5, yTop - 4, 0); shipG.add(m); flags.push({ m, base: solid.attributes.position.array.slice(), w, ph: flags.length * 1.7 }); };
  addFlag('union', MASTS.main.x, MASTS.main.top); addFlag('george', MASTS.fore.x, MASTS.fore.top); addFlag('george', 1, 27);

  // ---------- quay, gangplank, luggage, lantern ----------
  shipG.updateMatrixWorld();
  const QZ = 11.5, PL0 = 9, PL1 = 17, PZ0 = 11.5, PZ1 = 7, PY0 = 6.5, PY1 = 12.6;              // plank surface from the quay edge up to the bulwark
  harbor.add(obj(quay({ x0: -80, x1: PL0, z0: 8, z1: 15, top: 6, bottom: -1 })));
  const plank = new Vox();
  for (let i = 0; i <= 12; i++) { const k = i / 12; const x = PL0 + (PL1 - PL0) * k, z = PZ0 + (PZ1 - PZ0) * k, y = PY0 - 0.5 + (PY1 - PY0) * k;
    for (const dz of [-0.5, 0.5]) plank.set(x, y, z + dz, i % 3 === 0 ? MF.hullD : (dz < 0 ? '#a8703c' : '#94602f'));
    if (i % 4 === 2) { plank.set(x, y + 1, z + 1.5, MF.mastD); plank.set(x, y + 2, z + 1.5, MF.mastD); } }
  plank.line([PL0 + 1, PY0 + 2, PZ0 + 1.5], [PL1, PY1 + 2, PZ1 + 1.5], MF.rope);
  harbor.add(obj(plank));
  const props = [[bollard(), 5, 7, 8.6], [chest(), -2, 7, 8.2], [chest('#7a4a2a'), -2, 9, 8.4], [crate(), -7, 7, 8.2], [sack(), 1.5, 7, 8.3], [chest('#6a3c22'), -9, 7, 13.4], [crate(), -13, 7, 13.6], [sack(), -5, 7, 14], [lanternPost(), -11, 7, 14.2]];
  for (const [v, x, y, z] of props) { const o = obj(v); o.position.set(x, y, z); harbor.add(o); }
  const rope = new Vox(); rope.line([5.5, 9, 8.6], [1, 14, 4], MF.rope); harbor.add(obj(rope));
  // warm point light from the quay lantern + the stern lantern (cheap, no shadows)
  const qLamp = new THREE.PointLight('#ffb84a', 18, 22, 1.6); qLamp.position.copy(toW(-11, 17, 15)); scene.add(qLamp);
  const sLamp = new THREE.PointLight('#ffb84a', 10, 16, 1.6); sLamp.position.copy(toW(-3, 22, 4)); scene.add(sLamp);

  // ---------- Pilgrims ----------
  const N = Math.min(to - from, NMAX);
  const SPACING = 3.1 * Math.max(1, 5 / Math.max(1, N));               // few Pilgrims -> they start further back (still a visible walk)
  // path in ship voxels: quay (z = QZ) -> gangplank -> hop over the bulwark onto the waist (boarding point = count tick)
  const PATH = [[-110, PY0, QZ], [PL0 - 1, PY0, QZ], [PL1, PY1, PZ1], [18.6, 11.5, 3.4]];
  const segL = []; let PLEN = 0; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i]; const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); segL.push(l); PLEN += l; }
  const along = (s) => { let r = s; for (let i = 0; i < segL.length; i++) { if (r <= segL[i] || i === segL.length - 1) { const k = clamp01(r / segL[i]); const a = PATH[i], b = PATH[i + 1];
    const hop = i === segL.length - 1 ? 1.6 * Math.sin(Math.PI * k) : 0; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k + hop, z: a[2] + (b[2] - a[2]) * k, yaw: i === 0 ? 0.95 : i === 1 ? 1.25 : 1.7 }; } r -= segL[i]; } };
  const PS = 0.72; const geo = new Map();
  const geoOf = (key, build) => { if (!geo.has(key)) geo.set(key, build()); return geo.get(key); };
  const people = [];
  for (let k = 0; k < N; k++) {
    const c = ROSTER[k % ROSTER.length]; const kind = c.kind; const s = PS * (c.child ? 0.74 : 1);
    const p = pilgrim(c); const key = JSON.stringify(c);
    const bodyG = geoOf(key + 'b', () => mesh(p.body, { scale: 1, center: [1, -0.5, 0.5], jitter: 0.04 }).solid);
    const legG = geoOf(key + 'l', () => mesh(p.legs[0], { scale: 1, center: [0, p.legH - 0.5, 0.5], jitter: 0.03 }).solid);
    const g = new THREE.Group(); g.scale.setScalar(s); const body = new THREE.Mesh(bodyG, solidMat); body.castShadow = true; g.add(body);
    let hat = null; if (p.hat) { hat = new THREE.Mesh(geoOf(key + 'h', () => mesh(p.hat, { scale: 1, center: [1, 10.5, 0.5], jitter: 0.03 }).solid), solidMat); hat.position.y = 11; hat.castShadow = true; body.add(hat); }
    const legs = [-1, 1].map((sx) => { const l = new THREE.Mesh(legG, solidMat); l.castShadow = true; l.position.set(sx, p.legH, 0); g.add(l); return l; });
    g.visible = false; harbor.add(g);
    const spot = SPOTS[k]; const R = rng(17 + k * 13);
    people.push({ g, legs, hat, spot, faceYaw: (R() - 0.5) * 0.9 + (spot[2] < 0 ? 0.15 : -0.1), hopAt: TL.c1 + 0.08 + R() * 0.16, ph: R() * 6 });
  }
  // deck walk: from the boarding point to the spot (raised to the castle decks with a step)
  const deckPos = (spot, a) => { const e = PATH[PATH.length - 1]; const k = smooth(a);
    const y = e[1] + (spot[1] - e[1]) * smooth(clamp01((a - 0.2) / 0.6)) + (spot[1] > e[1] + 1 ? 0.8 * Math.sin(Math.PI * clamp01((a - 0.2) / 0.6)) : 0);
    return { x: e[0] + (spot[0] - e[0]) * k, y, z: e[1] === spot[1] ? e[2] + (spot[2] - e[2]) * k : e[2] + (spot[2] - e[2]) * k }; };

  // ---------- water: instanced voxel columns with GPU swell ----------
  const WX0 = -64, WX1 = 64, WZ0 = -18, WZ1 = 13; const nx = WX1 - WX0, nz = WZ1 - WZ0;
  const wGeo = new THREE.BoxGeometry(1, 3, 1); wGeo.translate(0, -1.5, 0);
  const wMat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: false, transparent: true, opacity: 0.9, roughness: 0.2, metalness: 0.05, emissive: new THREE.Color('#0a4fa8'), emissiveIntensity: 0.55 });
  const uT = { value: 0 };
  wMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = uT;
    sh.vertexShader = 'uniform float uTime; varying float vCrest;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float wv = sin(ip.x*0.31 + uTime*1.5)*0.6 + sin(ip.z*0.47 - uTime*1.1 + ip.x*0.17)*0.4 + sin((ip.x+ip.z)*0.9 + uTime*2.2)*0.2;
      transformed.y += floor(wv * 1.6 + 0.5) * 0.25; vCrest = smoothstep(0.8, 1.1, wv) * step(0.84, fract(sin(dot(ip.xz, vec2(12.9898,78.233)))*43758.5453));`);
    sh.fragmentShader = 'varying float vCrest;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86,0.96,1.0), vCrest*0.55); totalEmissiveRadiance += vec3(0.3,0.5,0.7) * vCrest * 0.3;`); };
  const water = new THREE.InstancedMesh(wGeo, wMat, nx * nz); water.receiveShadow = true; water.renderOrder = 2;
  { const m4 = new THREE.Matrix4(), col = new THREE.Color(), c1 = new THREE.Color('#2a9ae6'), c2 = new THREE.Color('#1468c4'), c3 = new THREE.Color('#47b8f2'); let i = 0;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const x = WX0 + a + 0.5, z = WZ0 + b + 0.5; m4.makeTranslation(x, 0, z); water.setMatrixAt(i, m4);
      const h = hash3(a, b, 3); col.copy(c1).lerp(c2, h * 0.45 + (b < 6 ? 0.25 : 0)); if (h > 0.96) col.copy(c3); water.setColorAt(i, col); i++; } }
  scene.add(water);
  const bed = new Vox(); for (let x = WX0; x < WX1; x++) { bed.set(x, -4, WZ1 - 1, (x & 3) ? '#1f3a78' : '#1a3168'); bed.set(x, -5, WZ1 - 1, '#16285a'); }
  scene.add(noShadow(toObject(bed, { jitter: 0.03 })));
  // lantern light shimmering on the water (glow bars)
  const shimMat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false });
  const shim = []; for (const [lx, lz] of [[-11, 16], [33, 6.5]]) for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4 - j * 0.3, 0.12, 0.5), shimMat.clone()); m.renderOrder = 3; const w = toW(lx, 0, lz); m.position.set(w.x + (j % 2 ? 0.5 : -0.3), 0.32, w.z + j * 1.1); scene.add(m); shim.push({ m, ph: lx + j * 2.1 }); }

  // warm halos around the lanterns (additive sprites; colour only, so they read as light over the page sky)
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,214,120,0.9)'); gr.addColorStop(0.35, 'rgba(255,170,60,0.35)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const halos = [[-11, 16.5, 14.2, 7], [-1.5, 22, 0, 6], [3, 18, 4, 3.2], [3, 14, 4.8, 3]].map(([x, y, z, sz], i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    sp.position.copy(toW(x, y, z)); sp.scale.setScalar(sz * SC); sp.renderOrder = 4; scene.add(sp); return { sp, sz, ph: i * 1.9 }; });
  // ---------- backdrop: old Plymouth waterfront, moon, clouds, stars ----------
  const wf = waterfront(4, 10); const town = noShadow(obj(wf.vox, { jitter: 0.04 })); town.scale.setScalar(0.62); town.position.set(-46, -1.2, -36); scene.add(town);
  const wf2 = waterfront(9, 6); const town2 = noShadow(obj(wf2.vox, { jitter: 0.04 })); town2.scale.setScalar(0.5); town2.position.set(22, -1.0, -42); scene.add(town2);
  const mn = noShadow(obj(moon(4))); mn.scale.setScalar(0.55); mn.position.set(16.5, 14.5, -45); scene.add(mn);
  const clouds = [[-27, 12, -42, 4, 2], [26, 9, -44, 4, 3]].map(([x, y, z, s, sd]) => { const c = noShadow(toObject(cloud(sd, s, '#3d4690'), { jitter: 0.04 })); c.position.set(x, y, z); scene.add(c); return { c, x }; });
  const NS = 26; const stars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: '#dfe6ff' }), NS); stars.frustumCulled = false; scene.add(stars);
  { const d = new THREE.Object3D(); for (let i = 0; i < NS; i++) { d.position.set(hash3(i, 1, 4) * 110 - 55, 14 + hash3(i, 2, 4) * 26, -50); d.scale.setScalar(hash3(i, 3, 4) < 0.25 ? 1.6 : 1); d.updateMatrix(); stars.setMatrixAt(i, d.matrix); } }
  const gulls = [0, 1].map((i) => { const g = noShadow(obj(gull())); g.scale.setScalar(0.55); scene.add(g); return g; });

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.15));
  const sun = new THREE.DirectionalLight('#fff0d0', 2.8); sun.position.set(-20, 70, 80); sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 240 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; scene.add(sun);
  const fill = new THREE.DirectionalLight('#a99bff', 0.75); fill.position.set(60, 20, 40); scene.add(fill);
  const half = 23, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const target = new THREE.Vector3(4, 14.5, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0, 0.34, 1).normalize(), 300); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null;
  if (ao) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const sTail = (t) => 9 * Math.max(0, t - TL.c1 + 0.05);                // after the count lands the last Pilgrim strolls to his spot
  function update(t) {
    uT.value = t * 1.2;
    const pr = prog(t), pN = pr * N, ts = t - TL.c1;
    // ship: moored bob; a heel + surge when the sails drop
    const settle = ts > 0 ? Math.exp(-4 * ts) * Math.sin(ts * 9) : 0;
    shipG.position.set(ts > 0 ? 0.9 * (1 - Math.exp(-5 * ts)) : 0, 0.18 * Math.sin(t * 3.1), 0);
    shipG.rotation.z = 0.012 * Math.sin(t * 2.3) - 0.035 * settle;
    // sails
    rigs.forEach((r, i) => { const td = TL.c1 - 0.1 + i * 0.05; const k = seg(t, td, td + 0.34);
      if (r.drop === true) { r.g.visible = k > 0; r.f.visible = k < 0.3; r.g.scale.set(0.45 + 0.55 * easeOutBack(k), Math.max(0.02, easeOutBack(k)), 1); }
      else if (r.drop === 'fill') { const e = easeOutBack(k); r.g.scale.set(0.3 + 0.7 * e + 0.05 * Math.sin(t * 4 + i), 0.94 + 0.06 * e, 1); } });
    // flags
    for (const f of flags) { const a = f.m.geometry.attributes.position; const arr = a.array, b = f.base; const amp = 0.45 + (ts > 0 ? 0.5 * Math.exp(-2 * ts) : 0);
      for (let i = 0; i < arr.length; i += 3) { const x = b[i] + 0.5; arr[i + 2] = b[i + 2] + Math.sin(x * 0.95 - t * 9 + f.ph) * amp * (x / f.w); arr[i + 1] = b[i + 1] - 0.25 * (x / f.w) ** 2; } a.needsUpdate = true; }
    // Pilgrims
    const bobY = shipG.position.y, bobX = shipG.position.x; const qSpeed = (t > TL.c0 && t < TL.c1) ? (1 - seg(t, TL.c0, TL.c1)) ** (PCOUNT - 1) : 0;
    for (let k = 0; k < people.length; k++) { const P = people[k]; const d = (pN - (k + 1)) * SPACING;   // distance past the boarding point
      let pos, yaw, walk = 0;
      if (d < 0) { const s = PLEN + d; if (s < 40) { P.g.visible = false; continue; } pos = along(s); yaw = pos.yaw; walk = Math.min(1, qSpeed * N * SPACING / 6 + 0.25); }
      else { const sp = P.spot, e = PATH[PATH.length - 1]; const DL = Math.hypot(sp[0] - e[0], sp[2] - e[2]) + Math.abs(sp[1] - e[1]) + 0.5;
        const a = clamp01((d + (k === N - 1 ? sTail(t) : 0)) / DL); pos = deckPos(sp, a); pos.x += bobX; pos.y += bobY;
        const dirYaw = Math.atan2(sp[0] - e[0], sp[2] - e[2]); yaw = a < 0.8 ? dirYaw : dirYaw + (P.faceYaw - dirYaw) * smooth((a - 0.8) / 0.2); walk = a < 1 ? 1 : 0;
        if (a >= 1) { const hk = seg(t, P.hopAt, P.hopAt + 0.3); pos.y += 1.1 * Math.sin(Math.PI * hk);
          if (P.hat) { const hh = seg(t, P.hopAt + 0.02, P.hopAt + 0.5); P.hat.position.set(0.8 * Math.sin(Math.PI * hh), 11 + 8 * Math.sin(Math.PI * hh), 0); P.hat.rotation.z = -0.5 * Math.sin(Math.PI * hh); P.hat.rotation.y = 2 * Math.PI * smooth(hh); } } }
      P.g.visible = true; P.g.position.set(pos.x, pos.y, pos.z); P.g.rotation.y = yaw;
      const ph = (pos.x + pos.z) * 1.15 + P.ph; const sw = 0.75 * walk * Math.sin(ph);
      P.legs[0].rotation.x = sw; P.legs[1].rotation.x = -sw; P.g.children[0].position.y = 0.35 * walk * Math.abs(Math.cos(ph)); }
    // backdrop drift
    for (const { c, x } of clouds) c.position.x = x + t * 1.2;
    gulls.forEach((g, i) => { const a = t * 0.9 + i * 2.6; g.position.set(-6 + i * 14 + Math.cos(a) * 6, 24 + i * 3 + Math.sin(a * 2) * 0.8, -6); g.rotation.y = Math.sin(a) > 0 ? Math.PI : 0; g.rotation.z = 0.2 * Math.sin(t * 9 + i); });
    for (const h of halos) h.sp.scale.setScalar(h.sz * SC * (1 + 0.06 * Math.sin(t * 7 + h.ph)));
    for (const s of shim) s.m.material.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 5 + s.ph));
    const count = Math.round(from + (to - from) * pr);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { composer.dispose?.(); scene.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); if (o.material && o.material !== solidMat && o.material !== glowMat) o.material.dispose?.(); }); halo.dispose(); solidMat.dispose(); glowMat.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createMayflowerScene;   // generic scene contract used by inline.js
