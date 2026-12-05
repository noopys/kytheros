// Nov 30 (Kytheros Day 21) Q5: "At about what temperature, in °C, does a popcorn kernel's hull burst?"
// "Pop!": a night stove-top, cut away like a diorama. A big voxel popcorn kernel stands in hot oil in a cast-iron pan over a gas
// flame. As the temperature counter climbs the flames rise, the iron glows cherry red, oil bubbles race up the cutaway, steam
// hisses off the hull, the kernel rattles harder and hard; a handful of small kernels pop on the way (a fluffy piece hops out of
// each). The count lands on the guess and the hull cracks: POP, the kernel flips into a big fluffy popcorn piece that hops up,
// lands in the oil and bounces, with hull shards, steam and gold sparks. Heat visuals run on the animation's own progress (0..1),
// never on a fixed temperature, so nothing in the scene says what the real answer is. Count UP from 0.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = '°C';

const D = 3.45, OUT0 = 3.15, C0 = 0.3, C1 = 2.3;
const IRON0 = -48, FLOOR = -43, OILTOP = -35, STOVE = -66;           // pan underside, pan floor top, oil surface, stove top (world y)
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;

// ---------- a popcorn kernel (pointed tip down, round shoulders, flat-ish front) ----------
function kernelV(H) {
  const v = new Vox(), hh = H / 2, wxMax = H * 0.36, wzMax = wxMax * 0.6, P = 2.5;
  const prof = (u) => (u < 0.78 ? (u < 0.05 ? 0.2 : lerp(0.4, 1, ((u - 0.05) / 0.73) ** 0.8)) : (1 - Math.abs((u - 0.78) / 0.22) ** 2.3) ** (1 / 2.3)) * wxMax;
  const Y = ['#f6c43c', '#f2b830', '#f9d052'];
  const zs = (x, y) => { const u = (y + hh) / H, wx = prof(u); if (wx <= 0 || Math.abs(x) >= wx) return null; return wzMax * (wx / wxMax) ** 0.5 * (1 - (Math.abs(x) / wx) ** P) ** (1 / P); };
  for (let y = -Math.floor(hh); y <= Math.floor(hh); y++) {
    const u = (y + hh) / H, wx = prof(u); if (wx < 0.6) continue; const wz = wzMax * (wx / wxMax) ** 0.5;
    for (let x = -Math.ceil(wx); x <= Math.ceil(wx); x++) for (let z = -Math.ceil(wz); z <= Math.ceil(wz); z++) {
      if ((Math.abs(x) / wx) ** P + (Math.abs(z) / wz) ** P > 1) continue;
      const h = hash3(x, y, z); let c = Y[Math.floor(h * 3) % 3];
      if (u < 0.14) c = u < 0.06 ? '#e9cf9a' : h > 0.45 ? '#d9b574' : '#e3c386';           // the pale tip nub
      else if (u < 0.3 && h > 0.55) c = '#eaae34';
      if (z > 0 && u > 0.3 && ((x + 0.38 * wx) / (0.2 * wx)) ** 2 + ((u - 0.66) / 0.16) ** 2 < 1) c = h > 0.5 ? '#fbd864' : '#f9d052';   // soft highlight, upper front-left
      if (h > 0.97 && z > 0) c = '#d9992a';
      v.set(x, y, z, c);
    }
  }
  return { v, zs, hh, wxMax };
}
// ---------- a popped, fluffy popcorn piece (lobes of bumpy cubes) ----------
function poppedV(S) {
  const v = new Vox(), L = [[-13, -2, 0, 12], [2, -6, 3, 13], [15, -1, -2, 11], [-4, 9, -3, 12], [9, 11, 4, 10], [-18, 7, 4, 8], [20, 9, 0, 8], [0, 2, 9, 9], [-8, -6, -7, 8]];
  for (let x = -34; x <= 34; x++) for (let y = -26; y <= 28; y++) for (let z = -22; z <= 22; z++) {
    const sx = x / S, sy = y / S, sz = z / S; let best = 9, bi = -1;
    for (let i = 0; i < L.length; i++) { const d = Math.hypot(sx - L[i][0], sy - L[i][1], sz - L[i][2]) / (L[i][3] * (0.86 + 0.3 * hash3(Math.floor(x / (3 * S + 1)) + i, Math.floor(y / (3 * S + 1)), Math.floor(z / (3 * S + 1))))); if (d < best) { best = d; bi = i; } }
    if (best > 1) continue; const h = hash3(x, y, z), up = (sy + 6) / 40;
    let c = h > 0.88 ? '#f0b94a' : h > 0.6 ? '#f9dc92' : '#ffefc4';
    if (up < 0.15) c = h > 0.5 ? '#f6dc9a' : '#ffe9b0';
    if (bi === 3 && h > 0.985) c = '#a65a1a';
    v.set(x, y, z, c);
  }
  return v;
}

// ---------- stove-top (voxel units; kernel at x = 0) ----------
function panV() {
  const v = new Vox(), IR = ['#2a2e39', '#262a35', '#2e3240'], RIM = '#505873';
  for (let x = -61; x <= 61; x++) for (let z = -40; z <= 24; z++) for (let y = IRON0; y <= FLOOR; y++) v.set(x, y, z, IR[Math.floor(hash3(x, y, z) * 3)]);
  for (const sx of [-1, 1]) for (let x = 54; x <= 61; x++) for (let z = -40; z <= 24; z++) for (let y = FLOOR + 1; y <= -16; y++) v.set(sx * x, y, z, y >= -17 ? RIM : IR[Math.floor(hash3(x, y, z) * 3)]);
  for (let x = -61; x <= 61; x++) for (let z = -40; z <= -35; z++) for (let y = FLOOR + 1; y <= -6; y++) v.set(x, y, z, y >= -17 ? RIM : IR[Math.floor(hash3(x, y, z) * 3)]);
  for (let x = -61; x <= 61; x++) v.set(x, FLOOR, 24, hash3(x, 5, 5) > 0.5 ? '#3a4054' : '#343a4c');            // bright lip along the cut face
  return v;
}
function oilV() {
  const v = new Vox(), O = ['#d99a2a', '#d2922a', '#dca238'];
  for (let x = -53; x <= 53; x++) for (let z = -34; z <= 24; z++) for (let y = FLOOR + 1; y <= OILTOP; y++) v.set(x, y, z, y === OILTOP ? (hash3(x, z, 2) > 0.6 ? '#f6cf66' : '#efc258') : O[Math.floor(hash3(x, y, z) * 3)]);
  return v;
}
function stoveV() {
  const v = new Vox();
  for (let x = -72; x <= 72; x++) for (let z = -44; z <= 30; z++) for (let y = -80; y <= STOVE; y++) v.set(x, y, z, y === STOVE ? (hash3(x, z, 9) > 0.5 ? '#4a5066' : '#434961') : y > STOVE - 3 ? '#363b4d' : hash3(x, y, z) > 0.5 ? '#2b2f3e' : '#272b39');
  for (let x = -34; x <= 34; x++) for (let z = -22; z <= 22; z++) if (x * x + z * z <= 34 * 34 && x * x + z * z >= 22 * 22) v.set(x, STOVE + 1, z, '#14161c');   // burner ring
  for (const sx of [-1, 1]) for (let x = 47; x <= 52; x++) for (let z = 6; z <= 12; z++) for (let y = STOVE + 1; y < IRON0; y++) v.set(sx * x, y, z, '#1b1d25');   // pan supports
  return v;
}
function flameV(h) {
  const v = new Vox(), hs = Math.round(h);
  for (let y = 0; y < hs; y++) { const k = y / hs, w = Math.max(0.5, 3.4 * (1 - k) ** 1.4 + 0.4), d = Math.max(0.5, 2.4 * (1 - k) ** 1.4 + 0.4);
    const c = k < 0.08 ? '#4a86ff' : k < 0.5 ? '#ff8a24' : k < 0.8 ? '#ffb83c' : '#ffe27a';
    for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) if ((x / w) ** 2 + (z / d) ** 2 <= 1) v.set(x, y, z, c, true); }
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
  scene.environment = envTex; scene.environmentIntensity = 0.3; disp.push(envTex);
  const mk = (o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o }); disp.push(m); return m; };
  const solid = mk({ roughness: 0.85 }), kernMat = mk({ roughness: 0.5, emissive: 0xff5a10, emissiveIntensity: 0 }), popMat = mk({ roughness: 0.75 });
  const panMat = mk({ roughness: 0.6, emissive: 0xff3205, emissiveIntensity: 0 }), oilMat = mk({ roughness: 0.35, emissive: 0xff7a10, emissiveIntensity: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disp.push(glowMat);
  const vobj = (vox, { cast = true, mat = solid, scale = 1, recv = true } = {}) => { const g = mesh(vox, { jitter: 0.05, scale }); const grp = new THREE.Group();
    if (g.solid) { disp.push(g.solid); const m = new THREE.Mesh(g.solid, mat); m.castShadow = cast; m.receiveShadow = recv; grp.add(m); }
    if (g.glow) { disp.push(g.glow); grp.add(new THREE.Mesh(g.glow, glowMat)); } return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; })();
  disp.push(gTex);

  // ---- camera: ortho side view, a touch above ----
  const VW = 124, aspect = W / H, hh = VW / aspect / 2, pxPerUnit = W / VW;
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.2, 1).normalize(), tgt = new THREE.Vector3();
  const look = (x, y, z, zoom) => { tgt.set(x, y, z); cam.position.copy(tgt).addScaledVector(dir, 800); cam.lookAt(tgt); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const camY = -73.5 + hh;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.4, distanceExponent: 1.5, thickness: 2, scale: 1.0, samples: 12 }); gt.blendIntensity = 0.7; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  // ---- lights: warm key upper-left, cool moon rim from behind right, orange flame light from below ----
  scene.add(new THREE.HemisphereLight(0x8fa6ff, 0x3a2418, 0.5));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(-150, 150, 120); key.castShadow = true;
  const sm = lite ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); Object.assign(key.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 700 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.35; key.shadow.radius = 3; scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0x6f86d8, 0.45); fill.position.set(150, 40, 150); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x8fe6ff, 1.3); rim.position.set(140, 70, -160); scene.add(rim);
  const heat = new THREE.PointLight(0xff7a2a, 0, 260, 1.2); heat.position.set(0, -40, 60); scene.add(heat);

  // ---- world ----
  const world = new THREE.Group(); scene.add(world);
  world.add(vobj(stoveV())); world.add(vobj(panV(), { mat: panMat })); world.add(vobj(oilV(), { mat: oilMat, cast: false }));
  const flames = []; for (let i = 0; i < 9; i++) { const f = vobj(flameV(24), { cast: false, recv: false }); const x = -40 + i * 10, z = ((i * 7) % 5 - 2) * 3.5;
    f.position.set(x, STOVE + 2, z); world.add(f); flames.push({ f, ph: i * 1.7, x }); }
  // small kernels in the pan, popping at their own progress times; the hero stands in the middle
  const SM = [[-45, 8, 0.34, 14], [-33, -16, 0.46, 12], [31, -14, 0.55, 13], [43, 10, 0.64, 14], [-22, 16, 0.74, 12], [22, 17, 0.84, 13]];
  const hero = kernelV(62), hv = vobj(hero.v, { mat: kernMat }); const heroG = new THREE.Group(); heroG.add(hv); world.add(heroG);
  const KY = OILTOP + 1 + hero.hh - 3;   // centre y so the tip sits 3 voxels into the oil
  heroG.position.set(0, KY, 0);
  // crack: a glowing zig-zag split down the hull's front (shown at the very end)
  const crack = new Vox(); { const pts = [[-9, 22], [-4, 17], [-8, 11], [-1, 6], [-5, 0], [2, -4], [-1, -9]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = 8; for (let k = 0; k <= n; k++) { const x = Math.round(lerp(a[0], b[0], k / n)), y = Math.round(lerp(a[1], b[1], k / n)), z = hero.zs(x, y); if (z != null) { crack.set(x, y, Math.ceil(z) + 1, '#fff3b8', true); crack.set(x + 1, y, Math.ceil(hero.zs(x + 1, y) ?? z) + 1, '#ffd34a', true); } } } }
  const crackG = vobj(crack, { cast: false, recv: false }); crackG.visible = false; heroG.add(crackG);
  const popHero = vobj(poppedV(1), { mat: popMat }); popHero.visible = false; world.add(popHero);
  const smalls = SM.map(([x, z, pp, h], i) => { const k = kernelV(h), kg = vobj(k.v, { mat: kernMat }), g = new THREE.Group(); g.add(kg); g.position.set(x, OILTOP + 1 + k.hh - 3, z); world.add(g);
    const pg = vobj(poppedV(h / 62 * 1.2), { mat: popMat }); pg.visible = false; world.add(pg); return { x, z, pp, h, g, pg, k, i }; });
  // contact shadow under the hero (soft blob on the oil)
  const csM = new THREE.MeshBasicMaterial({ map: gTex, color: 0x3a1c00, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(66, 40), csM); cs.rotation.x = -Math.PI / 2; cs.position.set(0, OILTOP + 0.6, 0); world.add(cs); disp.push(cs.geometry, csM);
  // oil bubbles climbing the cutaway front
  const NB = lite ? 14 : 24, bGeo = new THREE.BoxGeometry(1, 1, 1), bMat = new THREE.MeshStandardMaterial({ color: 0xffefb0, roughness: 0.3, emissive: 0xffc860, emissiveIntensity: 0.35 });
  const bub = new THREE.InstancedMesh(bGeo, bMat, NB); bub.frustumCulled = false; scene.add(bub); disp.push(bGeo, bMat);
  // steam
  const NST = lite ? 20 : 34, sGeo = new THREE.BoxGeometry(1, 1, 1), sMat = new THREE.MeshBasicMaterial({ color: 0xe9f0ff, transparent: true, opacity: 0.32, depthWrite: false });
  const steam = new THREE.InstancedMesh(sGeo, sMat, NST); steam.frustumCulled = false; scene.add(steam); disp.push(sGeo, sMat);
  // hull shards
  const NC = 16, cGeo = new THREE.BoxGeometry(1, 1, 1), cMat = new THREE.MeshStandardMaterial({ color: 0xd6902a, roughness: 0.6 });
  const chips = new THREE.InstancedMesh(cGeo, cMat, NC); chips.frustumCulled = false; chips.castShadow = false; scene.add(chips); disp.push(cGeo, cMat);
  // sparkles (overlay)
  const NS = 22, spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3 + 3), 3));
  const spM = new THREE.PointsMaterial({ size: 4.4 * pxPerUnit, sizeAttenuation: false, map: gTex, color: 0xffd65a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const spark = new THREE.Points(spG, spM); spark.frustumCulled = false; ov.add(spark); disp.push(spG, spM);
  const flG = new THREE.BufferGeometry(); flG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3), 3));
  const flM = new THREE.PointsMaterial({ size: 90 * pxPerUnit, sizeAttenuation: false, map: gTex, color: 0xffe08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flash = new THREE.Points(flG, flM); flash.frustumCulled = false; ov.add(flash); disp.push(flG, flM);

  const c1 = to <= 3 ? Math.min(C1, 1.6) : C1;
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, C0, c1));
  const dummy = new THREE.Object3D();
  const hide = (inst, i) => { dummy.position.set(0, -9999, 0); dummy.scale.setScalar(0.0001); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); };
  // ballistic hop of a popped piece: parabola with a little rebound. returns {x,y,s,r,landed}
  function hop(tau, x0, y0, yR, dx, Hh, T) {
    if (tau < 0) return null; const k = Math.min(1, tau / T); let y = lerp(y0, yR, k) + 4 * Hh * k * (1 - k), landed = tau >= T;
    if (landed) { const k2 = clamp01((tau - T) / 0.2); y = yR + 4 * Hh * 0.14 * k2 * (1 - k2); }
    return { x: x0 + dx * k, y, k, landed };
  }
  const POPT = c1;                                                          // the hero pops the instant the count lands
  const heroRest = OILTOP + 1 + 21 - 3;
  function update(t) {
    t = Math.max(0, Math.min(D, t));
    const p = smooth(seg(t, C0 - 0.1, c1)), pe = p * p, count = t >= c1 ? to : Math.round(cntAt(t)), tp = t - POPT, popped = tp >= 0;
    // heat: iron glow, oil glow, flame, orange light on the hull
    const gl = pe ** 1.5; panMat.emissiveIntensity = 0.1 * gl; oilMat.emissiveIntensity = 0.3 * gl; kernMat.emissiveIntensity = 0.5 * pe * (popped ? 0 : 1) + (tp > 0 && tp < 0.3 ? 0.5 * (1 - tp / 0.3) : 0);
    heat.intensity = (160 + 1500 * p) * (1 - 0.6 * seg(t, POPT + 0.4, D));
    flames.forEach(({ f, ph, x }) => { const fl = 0.7 + 0.3 * Math.sin(t * 17 + ph) * Math.sin(t * 9.3 + ph * 2.1), hgt = Math.min(1.05, (0.5 + 0.5 * p) * fl * (1 + 0.12 * Math.max(0, 1 - Math.abs(tp - 0.12) / 0.2) * (popped ? 1 : 0))); f.scale.set(1.2 + 0.7 * p, hgt, 1.3); f.rotation.y = 0; f.position.x = x + 0.7 * Math.sin(t * 11 + ph); });
    // hero: rattle, hop, then pop
    const amp = 0.012 + 0.09 * pe * pe, fr = 22 + 36 * p;
    if (!popped) { heroG.visible = true; heroG.rotation.z = amp * Math.sin(t * fr); heroG.rotation.x = amp * 0.5 * Math.sin(t * fr * 0.83 + 1);
      const j = Math.max(0, Math.sin(t * (13 + 14 * p))) ** 2; heroG.position.set(0.5 * amp * 20 * Math.sin(t * fr * 1.3), KY + 6 * pe * pe * pe * j, 0); heroG.scale.set(1, 1 - 0.02 * pe * pe * (1 - j), 1);
      crackG.visible = p > 0.93 || t > c1 - 0.22; } else heroG.visible = false;
    const hp = hop(tp, 0, KY + 3, heroRest, 6, 30, 0.5);
    popHero.visible = !!hp;
    if (hp) { const sc = tp < 0.14 ? 0.35 + 0.65 * (smooth(tp / 0.14) + 0.18 * Math.sin(tp / 0.14 * Math.PI)) : 1; popHero.scale.set(sc, sc * (hp.landed ? 1 - 0.07 * Math.max(0, 1 - (tp - 0.5) / 0.12) : 1), sc);
      popHero.position.set(hp.x, hp.y, 3); popHero.rotation.set(0.1 * (1 - hp.k), -0.5 * (1 - smooth(hp.k)), 0.7 * (1 - smooth(hp.k)) - 0.12 * (1 - hp.k)); }
    // small kernels: shake from progress 0.2, pop at their progress, fluffy piece hops out
    for (const s of smalls) { const tpop = lerp(C0, c1, s.pp) , ts = t - tpop, pop = ts >= 0;
      s.g.visible = !pop; if (!pop) { const a = 0.01 + 0.07 * clamp01((p - s.pp + 0.35) / 0.35) ** 2; s.g.rotation.z = a * Math.sin(t * (28 + s.i * 3) + s.i); s.g.position.y = OILTOP + 1 + s.k.hh - 3 + 1.2 * Math.max(0, Math.sin(t * (17 + s.i) + s.i)) * clamp01((p - s.pp + 0.3) / 0.3); }
      const h2 = hop(ts, s.x, OILTOP + 4, OILTOP + 1 + s.h * 0.5 - 1, (s.i % 2 ? 1 : -1) * 4, 17, 0.42); s.pg.visible = !!h2;
      if (h2) { const sc = ts < 0.1 ? 0.3 + 0.7 * smooth(ts / 0.1) : 1; s.pg.scale.setScalar(sc); s.pg.position.set(h2.x, h2.y, s.z); s.pg.rotation.set(0, 0.6 * (1 - h2.k), 0.9 * (1 - smooth(h2.k))); } }
    // bubbles
    const nb = Math.floor(NB * clamp01(pe * 1.4 + 0.08));
    for (let i = 0; i < NB; i++) { if (i >= nb) { hide(bub, i); continue; } const sp = 0.55 + 0.9 * hash3(i, 3, 1) + 0.6 * p, a = (t * sp + hash3(i, 1, 1) * 3) % 1, x = -50 + 100 * hash3(i, 2, 1), s = 1.6 + 1.6 * hash3(i, 4, 1) * (0.6 + 0.8 * p);
      dummy.position.set(x + Math.sin(a * 9 + i) * 1.2, lerp(FLOOR + 1.5, OILTOP - 0.8, a), 24.8); dummy.scale.setScalar(s * (a > 0.93 ? 1.6 : 1) * (a > 0.97 ? 0.3 : 1)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); bub.setMatrixAt(i, dummy.matrix); }
    bub.instanceMatrix.needsUpdate = true;
    // steam off the hull and the pan
    for (let i = 0; i < NST; i++) { const life = 0.9 + 0.5 * hash3(i, 5, 2), a = ((t + hash3(i, 1, 2) * life) / life) % 1, gate = (popped ? 1 : p * 0.95) * (popped && tp > 0.9 ? clamp01(1 - (tp - 0.9) / 0.4) : 1);
      if (hash3(i, 7, 2) > gate || t < C0 + 0.2) { hide(steam, i); continue; }
      const side = popped ? hash3(i, 2, 2) * 2 - 1 : (hash3(i, 2, 2) < 0.5 ? -1 : 1) * (14 + 10 * hash3(i, 3, 2)), x0 = popped ? side * 26 : side + Math.sin(t * 8 + i) * 0.8;
      const s = (2 + 3.2 * a) * (popped ? 1.35 : 1), y = (popped ? OILTOP + 12 : OILTOP + 20 + 6 * hash3(i, 6, 2)) + a * (popped ? 46 : 36);
      dummy.position.set(x0 + 5 * Math.sin(a * 5 + i * 2) * a, y, 2 + 4 * (hash3(i, 8, 2) - 0.5)); dummy.scale.setScalar(s * Math.sin(Math.PI * Math.min(1, a * 1.15))); dummy.rotation.set(0, a * 1.5, a * 2 + i); dummy.updateMatrix(); steam.setMatrixAt(i, dummy.matrix); }
    steam.instanceMatrix.needsUpdate = true;
    // hull shards: fly from the hull on the pop, fall back into the oil
    for (let i = 0; i < NC; i++) { if (!popped) { hide(chips, i); continue; } const a = hash3(i, 1, 3) * TAU, spd = 40 + 55 * hash3(i, 2, 3), vx = Math.cos(a) * spd * 0.9, vy = 28 + Math.abs(Math.sin(a)) * spd * 0.9;
      const y = KY + 8 + vy * tp - 150 * tp * tp, x = vx * tp; if (y < OILTOP + 0.5 || tp > 1.1) { hide(chips, i); continue; }
      dummy.position.set(x, y, 8 * (hash3(i, 3, 3) - 0.5)); dummy.scale.set(2.6, 1.4, 1.8); dummy.rotation.set(tp * (8 + i), tp * 6, tp * (5 + i % 4)); dummy.updateMatrix(); chips.setMatrixAt(i, dummy.matrix); }
    chips.instanceMatrix.needsUpdate = true;
    // overlay flash + sparkles at the pop (and tiny flashes where the small kernels pop)
    const sp = spG.attributes.position.array, cx = 0, cy = KY + 6;
    if (popped && tp < 0.75) { const k = tp / 0.75; for (let i = 0; i < NS; i++) { const a = hash3(i, 1, 4) * TAU, rr = (10 + 34 * hash3(i, 2, 4)) * Math.sqrt(k); sp[3 * i] = cx + Math.cos(a) * rr; sp[3 * i + 1] = cy + Math.sin(a) * rr * 0.9 + 8 * k; sp[3 * i + 2] = 40; } spM.opacity = 1 - k; }
    else { for (let i = 0; i < NS; i++) sp[3 * i + 1] = -9999; spM.opacity = 0; }
    spG.attributes.position.needsUpdate = true;
    const fa = flG.attributes.position.array; fa[0] = cx; fa[1] = cy; fa[2] = 40; flG.attributes.position.needsUpdate = true; flM.opacity = popped ? Math.max(0, 1 - tp / 0.28) : 0; flash.visible = popped && tp < 0.28;
    // camera: slow push-in as the heat builds, a kick and breath out on the pop
    const kick = popped ? Math.exp(-14 * tp) * Math.sin(tp * 60) * 0.7 : 0;
    look(0 + 2 * smooth(seg(t, 0, D)) + kick, camY + (popped ? kick * 0.6 : 0), 0, 1.0 + 0.035 * smooth(seg(t, 0, c1)) - 0.02 * smooth(seg(t, c1, D)));
    return { count, settle: popped ? Math.exp(-6 * tp) * Math.sin(tp * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return {
    D, update,
    render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; },
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints) o.geometry?.dispose?.(); }); disp.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
