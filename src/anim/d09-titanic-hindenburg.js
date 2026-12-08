// Dec 9 (Kytheros Day 30) Q3 answer animation: "How many years passed between the sinking of the Titanic and the Hindenburg airship disaster?"
// A calm two-era postcard, nothing is harmed: the Titanic (black hull, white superstructure, four buff funnels with black tops, two masts,
// lit portholes) steams right across a voxel night sea, a small iceberg far off on the horizon slides away behind her. As the years count up,
// the seasons roll by (horizon glow and sea shift night -> spring dawn -> summer gold -> autumn dusk -> winter snow -> night), the stars wheel
// into long-exposure trails, and the silver Hindenburg (long cigar hull, cruciform tail fins, control car, engine pods, lit promenade windows)
// glides in overhead from the right. At the guess both ships sit in one frame: windows flare, a whistle puff, a gold sparkle burst.
// Fixed geometry, nothing depends on the real answer; the count runs to any guess (FORMAT k/M/B/T/Q).
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
const frac = (x) => x - Math.floor(x);
export const UNIT = 'YEARS';
export const UNIT1 = 'YEAR';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Q']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.25, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15, PITCH = 0.5, SHIP_YAW = -0.24, ZEP_YAW = 0.2, Z_FAR = -26, Z_NEAR = 96, SEA_SPEED = 3.2;

// ---------------- models ----------------
// Titanic: x = length (bow at +x), y = up (waterline y = 0), z = beam.
const halfBeam = (x) => x > 19 ? Math.max(0, Math.round(4 * Math.sqrt(clamp01((32 - x) / 13)))) : x < -26 ? Math.max(1, Math.round(4 * Math.sqrt(clamp01((x + 34) / 8)))) : 4;
const deckTop = (x) => x >= 23 ? 9 : x >= 18 ? 7 : x >= -23 ? 7 : x >= -27 ? 7 : 8;
function titanicVox() { const v = new Vox(); const BK = '#1a1c24', BK2 = '#22252f', RED = '#8e2a22', WH = '#f3efe4', WHd = '#d9d3c4', WIN = '#2a3140', LIT = '#ffd98a', DECK = '#c9ae84', BUFF = '#e8b25a', BUFFd = '#cf9640', FK = '#15151a', MAST = '#a07c52';
  for (let x = -32; x <= 31; x++) { const b = halfBeam(x), top = deckTop(x);
    for (let y = -2; y <= top; y++) for (let z = -b; z <= b; z++) { const edge = Math.abs(z) === b;
      let c = y <= 0 ? RED : (y === top ? (edge ? BK2 : DECK) : BK);
      if (edge && y > 0 && y < top && (y === 3 || y === 5) && (x & 1) === 0 && x > -29 && x < 27 && hash3(x, y, z) > 0.35) { v.set(x, y, z, LIT, true); continue; }
      v.set(x, y, z, c); } }
  // bow stem rises a touch
  v.box(30, 9, 0, 31, 10, 0, BK); v.box(-33, 1, -1, -33, 7, 1, BK);
  // superstructure: white decks with window rows, boat deck on top
  for (let x = -22; x <= 18; x++) for (let y = 8; y <= 11; y++) for (let z = -3; z <= 3; z++) { const edge = Math.abs(z) === 3 || x === 18 || x === -22;
    let c = WH; if (edge && (y === 9 || y === 11) && (x & 1) === 0) c = hash3(x, y, z) > 0.45 ? 'L' : WIN; if (c === 'L') v.set(x, y, z, LIT, true); else v.set(x, y, z, y === 8 && edge ? WHd : c); }
  for (let x = -22; x <= 18; x++) for (let z = -3; z <= 3; z++) v.set(x, 12, z, Math.abs(z) === 3 ? WHd : DECK);
  // deckhouses along the centreline of the boat deck
  for (let x = -19; x <= 16; x++) for (let z = -1; z <= 1; z++) if (!(x % 9 === 0)) v.set(x, 13, z, WH);
  // bridge + wheelhouse with lit windows, bridge wings out to the sides
  v.box(15, 13, -2, 18, 14, 2, WH); for (let z = -2; z <= 2; z++) v.set(18, 14, z, z & 1 ? LIT : WIN, (z & 1) === 1); v.box(17, 12, -5, 18, 12, 5, WHd);
  // lifeboats along the boat deck edges, fore and aft groups
  for (const s of [-1, 1]) for (const x0 of [12, 8, -9, -13, -17]) { v.box(x0, 13, s * 3, x0 + 2, 13, s * 3, '#f7f6f0'); v.set(x0 + 1, 14, s * 3, '#e9e5d8'); v.set(x0 + 3, 13, s * 3, '#7a6a55'); }
  // four buff funnels with black tops, raked aft
  for (const fx of [12, 3, -6, -15]) for (let y = 13; y <= 26; y++) { const sh = y >= 20 ? -1 : 0; const top = y >= 24;
    for (let dx = -2; dx <= 2; dx++) for (let z = -1; z <= 1; z++) { if (Math.abs(dx) === 2 && Math.abs(z) === 1) continue;
      v.set(fx + dx + sh, y, z, top ? (y === 24 && hash3(dx, z, fx) > 0.5 ? '#1e1e24' : FK) : (dx === -2 || z === -1 ? BUFFd : y === 13 ? BUFFd : BUFF)); }
    if (y === 26) for (let dx = -1; dx <= 1; dx++) v.set(fx + dx + sh, 26, 0, '#050507'); }
  // masts (fore + main) with a crow's nest
  v.box(25, 10, 0, 25, 31, 0, MAST); v.box(24, 21, -1, 26, 21, 1, MAST); v.box(-27, 9, 0, -27, 29, 0, MAST); v.box(-27, 18, -1, -27, 18, 1, MAST);
  // cargo cranes on the well decks
  for (const cx of [20, -25]) v.box(cx, 8, 0, cx, 10, 0, '#6b5a44');
  return v; }
// foam at the bow and along the waterline (separate so it can shimmer)
function foamVox() { const v = new Vox(); for (let x = -32; x <= 32; x++) { const b = halfBeam(Math.min(31, x)); const near = x > 22 ? 2 : 1;
    for (const s of [-1, 1]) for (let k = 1; k <= near; k++) if (hash3(x, k, s) > (x > 22 ? 0.15 : 0.55)) v.set(x, 0, s * (b + k), k === 1 ? '#f4fbff' : '#cfe6f6'); }
  for (let k = 0; k < 6; k++) for (let z = -2 - k; z <= 2 + k; z++) if (hash3(k, z, 7) > 0.35) v.set(-34 - k, 0, z, hash3(k, z, 8) > 0.5 ? '#eef7ff' : '#cfe3f3');
  return v; }
// Hindenburg: x = length (nose at -x), y = up, z = side.
const zepR = (x) => { const u = (x + 29) / 58; const R = 5.6; if (u < 0) return 0; if (u < 0.2) return R * Math.sqrt(1 - ((0.2 - u) / 0.2) ** 2); if (u < 0.6) return R; return R * (1 - Math.pow((u - 0.6) / 0.4, 1.7) * 0.9); };
function zeppelinVox() { const v = new Vox(); const S = '#c9ced6', Sl = '#dde1e7', Sd = '#a7adb7', Sr = '#b6bcc5', LIT = '#ffe2a0';
  for (let x = -29; x <= 29; x++) { const r = zepR(x); if (r <= 0.3) continue; const ri = Math.ceil(r);
    for (let y = -ri; y <= ri; y++) for (let z = -ri; z <= ri; z++) { const d = Math.hypot(y, z); if (d > r + 0.3) continue;
      const a = Math.atan2(z, y); const girder = Math.abs(frac(a / (Math.PI * 2) * 12 + 0.5) - 0.5) < 0.05; const ring = (x + 29) % 6 === 0;
      v.set(x, y, z, y > r * 0.55 ? (ring ? Sr : Sl) : girder ? Sd : ring ? Sr : S); } }
  // promenade windows along the belly, toward the front
  for (let x = -14; x <= -6; x++) if (x & 1) for (const s of [-1, 1]) { const r = zepR(x); const y = -Math.round(r * 0.72), z = s * Math.round(r * 0.72); v.set(x, y, z, LIT, true); }
  // control car under the nose
  v.box(-20, -7, -1, -16, -6, 1, '#d2d6dd'); v.set(-21, -6, 0, '#d2d6dd'); for (let z = -1; z <= 1; z++) v.set(-21, -7, z, '#ffd27a', true); v.box(-18, -5, 0, -16, -5, 0, '#aab0ba');
  // engine cars: two per side on struts
  for (const ex of [2, 11]) for (const s of [-1, 1]) { const z0 = s * 8; v.box(ex, -3, z0, ex + 3, -3, z0, '#b0b6c0'); v.set(ex + 4, -3, z0, '#6a707c'); v.box(ex + 1, -3, s * 6, ex + 1, -3, s * 7, '#8f96a2'); }
  // cruciform tail fins (top, bottom, both sides), darker rudders/elevators on the trailing edge
  for (let x = 16; x <= 28; x++) { const r = zepR(x); const h = Math.min(6, Math.round((x - 15) * 0.8)); const c = x >= 26 ? '#8e95a1' : (x === 16 ? '#aeb4be' : '#c6cbd3');
    for (let k = 1; k <= h; k++) { const o = Math.floor(r) + k; for (const w of [0, 1]) { v.set(x, o, w, c); v.set(x, -o, w, c); v.set(x, w, o, c); v.set(x, w, -o, c); } } }
  return v; }
function icebergVox() { const v = new Vox(); const peaks = [[0, 0, 9], [4, 1, 6], [-4, -1, 5], [7, 0, 3]];
  for (let x = -8; x <= 10; x++) for (let z = -4; z <= 4; z++) { let h = 0; for (const [px, pz, ph] of peaks) h = Math.max(h, ph - Math.abs(x - px) * 1.15 - Math.abs(z - pz) * 0.9); h = Math.round(h + (hash3(x, 3, z) - 0.5) * 1.2);
    for (let y = -1; y <= h; y++) v.set(x, y, z, x + z > 3 + y * 0.2 ? '#a9c8e4' : (hash3(x, y, z) > 0.5 ? '#eef6ff' : '#dbeaf8')); }
  return v; }
function moonVox() { const v = new Vox(); const R = 4.4; for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = Math.hypot(x, y); if (d > R) continue;
    const crater = (Math.hypot(x + 1.5, y - 1) < 1.3) || (Math.hypot(x - 2, y + 1.5) < 1.1) || (Math.hypot(x + 0.5, y + 2.6) < 0.8); v.set(x, y, 0, crater ? '#e3d9b6' : (hash3(x, y, 2) > 0.5 ? '#fff8de' : '#fbf1cf'), true); }
  return v; }
const gradTex = (stops, size = 128, radial = true) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = radial ? Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2) : y / (size - 1); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

// seasons the years roll through (horizon glow, its strength, sea tint, key-light tint)
const SEASONS = [
  { glow: '#2a4aa0', ga: 0.38, sea: '#173a72', key: '#dfe8ff' },   // night
  { glow: '#ff9ab8', ga: 0.55, sea: '#2a6c8f', key: '#ffe3ec' },   // spring dawn
  { glow: '#ffd36e', ga: 0.6, sea: '#2a7db4', key: '#fff1cf' },    // summer
  { glow: '#ff7a38', ga: 0.6, sea: '#24507e', key: '#ffd7b0' },    // autumn dusk
  { glow: '#9fd6ff', ga: 0.5, sea: '#3a6290', key: '#e6f4ff' },    // winter
  { glow: '#3558b8', ga: 0.45, sea: '#173a72', key: '#e4ecff' },   // night again
].map((s) => ({ ...s, glow: new THREE.Color(s.glow), sea: new THREE.Color(s.sea), key: new THREE.Color(s.key) }));

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 1000, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(Math.round(Number(from) || 0), to));
  const { c0 } = TL; const c1 = to - from <= 3 ? 1.6 : TL.c1; const any = to > from;
  const lvAt = (t) => any ? (() => { const k = seg(t, c0, c1); return 0.55 * k + 0.45 * easeOutCubic(k); })() : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  // frame: at least 92 wide and 104 tall (portrait phone stage ~0.86, desktop wider)
  const VW = Math.max(92, 104 * aspect), VH = VW / aspect;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0 }); disposables.push(mat);
  const zMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.2, envMapIntensity: 0 }); disposables.push(zMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const moonMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true }); disposables.push(moonMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: 0.035, ...o }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (vox, m = mat, o = {}) => { const g = geo(vox, o); const grp = new THREE.Group(); if (g.solid) { const s = new THREE.Mesh(g.solid, m); s.castShadow = o.cast !== false; s.receiveShadow = o.receive !== false; grp.add(s); } if (g.glow) grp.add(new THREE.Mesh(g.glow, o.glowMat || glowMat)); return grp; };
  const sprTex = gradTex([[0, 1], [0.35, 0.5], [1, 0]], 64); disposables.push(sprTex);
  const haloTex = gradTex([[0, 0.9], [0.25, 0.35], [1, 0]], 128); disposables.push(haloTex);
  const vTex = gradTex([[0, 1], [0.45, 0.45], [1, 0]], 64, false); disposables.push(vTex);   // vertical: transparent top -> opaque bottom

  // ---- sea: instanced voxel columns with GPU swell, season tint, horizon haze and a moon-glitter path ----
  const cell = lite ? 2.5 : 2, X0 = -104, X1 = 104 + 14;
  const nx = Math.round((X1 - X0) / cell), nz = Math.round((Z_NEAR - Z_FAR) / cell);
  const seaGeo = new THREE.BoxGeometry(cell, 4 * cell, cell); seaGeo.translate(0, -2 * cell, 0); disposables.push(seaGeo);
  const seaMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, metalness: 0.05, emissive: new THREE.Color('#0b3d80'), emissiveIntensity: 0.35 }); disposables.push(seaMat);
  const U = { uTime: { value: 0 }, uHor: { value: new THREE.Color() }, uMoonX: { value: -30 }, uGlit: { value: 1 } };
  seaMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform float uTime; uniform float uMoonX; varying float vCrest; varying float vHaze; varying float vGl;\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float wv = sin(ip.x*0.21 + uTime*1.3)*0.6 + sin(ip.z*0.33 - uTime*1.0 + ip.x*0.11)*0.4 + sin((ip.x+ip.z)*0.7 + uTime*2.1)*0.18;
      transformed.y += floor(wv * 1.6 + 0.5) * 0.5;
      vec3 wpI = (modelMatrix * vec4(ip, 1.0)).xyz;
      vCrest = smoothstep(0.7, 1.05, wv) * step(0.8, fract(sin(dot(ip.xz, vec2(12.9898,78.233)))*43758.5453));
      vHaze = smoothstep(${(Z_FAR + 30).toFixed(1)}, ${(Z_FAR + 2).toFixed(1)}, wpI.z);
      float w = 1.2 + max(0.0, wpI.z - ${Z_FAR.toFixed(1)}) * 0.05;
      vGl = exp(-pow((wpI.x - uMoonX) / w, 2.0)) * step(0.5, fract(sin(dot(ip.xz + floor(uTime*7.0)*vec2(3.1, 1.7), vec2(39.3, 11.1)))*24634.6345)) * mix(1.0, 0.22, smoothstep(${(Z_FAR+15).toFixed(1)}, ${(Z_FAR+80).toFixed(1)}, wpI.z));`);
    sh.fragmentShader = `uniform vec3 uHor; uniform float uGlit; varying float vCrest; varying float vHaze; varying float vGl;\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85,0.95,1.0), vCrest*0.3);
      diffuseColor.rgb = mix(diffuseColor.rgb, uHor, vHaze*0.55);
      totalEmissiveRadiance += uHor * vHaze * 0.35 + vec3(1.0, 0.93, 0.7) * vGl * uGlit * 0.55 + vec3(0.3,0.5,0.7) * vCrest * 0.2;`); };
  const sea = new THREE.InstancedMesh(seaGeo, seaMat, nx * nz); { const m4 = new THREE.Matrix4(), col = new THREE.Color(); let i = 0;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { m4.makeTranslation(X0 + (a + 0.5) * cell, 0, Z_FAR + (b + 0.5) * cell); sea.setMatrixAt(i, m4); const k = 0.82 + hash3(a, b, 9) * 0.22; col.setRGB(k, k, k); sea.setColorAt(i, col); i++; } }
  sea.receiveShadow = true; scene.add(sea);

  // ---- ships ----
  const ship = new THREE.Group(); const shipBody = obj(titanicVox(), mat, { aoStrength: 0.75 }); ship.add(shipBody); ship.rotation.y = SHIP_YAW; ship.scale.setScalar(1.1); scene.add(ship);
  const foamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, toneMapped: false }); disposables.push(foamMat);
  const foam = obj(foamVox(), foamMat, { cast: false, receive: false }); foam.position.y = 0.55; ship.add(foam);
  // antenna wire between the masts (thin line)
  const wireG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(25.5, 31.5, 0.5), new THREE.Vector3(-26.5, 29.5, 0.5)]); const wireM = new THREE.LineBasicMaterial({ color: '#4a4f60' }); disposables.push(wireG, wireM); ship.add(new THREE.Line(wireG, wireM));
  const zep = new THREE.Group(); const ZS = 0.88; const zepBody = obj(zeppelinVox(), zMat, { aoStrength: 0.6 }); zepBody.scale.setScalar(ZS); zep.add(zepBody); zep.rotation.y = ZEP_YAW; scene.add(zep);
  const berg = obj(icebergVox(), mat, { aoStrength: 0.6 }); berg.scale.setScalar(0.62); berg.position.set(-28, 0.2, Z_FAR + 5); scene.add(berg);

  // smoke from the three working funnels (the 4th was a dummy) + a whistle puff at the guess: instanced voxel puffs
  const FUN = [[12, 27], [3, 27], [-6, 27]].map(([x, y]) => new THREE.Vector3(x - 1, y, 0)); const NP = lite ? 6 : 8;
  const puffGeo = new THREE.BoxGeometry(1, 1, 1); const puffMat = new THREE.MeshStandardMaterial({ color: '#d4d8e0', emissive: new THREE.Color('#7c8394'), emissiveIntensity: 0.7, roughness: 1, transparent: true, opacity: 0.78, depthWrite: false }); disposables.push(puffGeo, puffMat);
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, FUN.length * NP + 6); puffs.frustumCulled = false; scene.add(puffs);
  // wake: little foam blocks peeling off the stern and drifting astern
  const NW = lite ? 22 : 36; const wakeMat = new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.8, toneMapped: false }); disposables.push(wakeMat);
  const wake = new THREE.InstancedMesh(puffGeo, wakeMat, NW); wake.frustumCulled = false; scene.add(wake);

  // ---- lights: cool moonlight key from upper left-front, warm fill from the right, sky hemi ----
  const hemi = new THREE.HemisphereLight('#a9bcff', '#0a1230', 0.75); scene.add(hemi);
  const key = new THREE.DirectionalLight('#dfe8ff', 2.6); key.position.set(-50, 70, 60); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#ffc890', 0.7); fill.position.set(60, 20, 40); scene.add(fill);
  const rim = new THREE.DirectionalLight('#7fa8ff', 1.1); rim.position.set(30, 30, -60); scene.add(rim);

  // ---- camera (ortho, pitched down onto the sea, straight on so the horizon stays level) ----
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, VH / 2, -VH / 2, 1, 1600); scene.add(cam);
  const camDir = new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH));
  // place the target so the ship's waterline sits ~32% up from the bottom of the frame
  const target = new THREE.Vector3(0, 0, 0); const sv = (p) => p.y * Math.cos(PITCH) - p.z * Math.sin(PITCH);   // screen-up coordinate of a world point
  const shipV = -VH / 2 + VH * 0.3; target.y = 0; const tOff = shipV - sv(new THREE.Vector3(0, 0, 0));
  // shifting the target along the screen-up axis: move it by -tOff in camera-up
  const camUp = new THREE.Vector3(0, Math.cos(PITCH), -Math.sin(PITCH)); target.addScaledVector(camUp, -tOff);
  cam.position.copy(target).addScaledVector(camDir, 700); cam.lookAt(target); cam.updateMatrixWorld(true);
  const toScreen = (p) => { const q = p.clone().applyMatrix4(cam.matrixWorldInverse); return q; };
  const horV = toScreen(new THREE.Vector3(0, 0, Z_FAR)).y;

  // ---- sky layer (camera space, behind everything): horizon glow, moon, star trails ----
  // sky and FX live in their own scenes with a matching screen-space camera, so the AO pass never touches them
  const skyScene = new THREE.Scene(), ov = new THREE.Scene(); const sCam = new THREE.OrthographicCamera(-VW / 2, VW / 2, VH / 2, -VH / 2, 0.1, 200); sCam.position.set(0, 0, 100);
  const sky = new THREE.Group(); skyScene.add(sky);
  const glowQ = new THREE.Mesh(new THREE.PlaneGeometry(VW * 1.2, 46), new THREE.MeshBasicMaterial({ map: vTex, color: '#2a4aa0', transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }));
  glowQ.position.set(0, horV + 23 - 1.5, 0); sky.add(glowQ); disposables.push(glowQ.geometry, glowQ.material);
  const moonX = -VW * 0.33, moonY = horV + Math.min(40, (VH / 2 - horV) * 0.5); const moon = obj(moonVox(), mat, { glowMat: moonMat, cast: false, aoStrength: 0 }); moon.scale.setScalar(0.95); moon.position.set(moonX, moonY, 10); sky.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: '#fff2c8', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(26); halo.position.set(moonX, moonY, 5); sky.add(halo); disposables.push(halo.material);
  U.uMoonX.value = moonX;
  // star trails: arcs around a pole above the frame, each drawn up to the current sweep (shader), clipped above the horizon
  const NSTAR = lite ? 34 : 54, ARC = 28, SWEEP = 1.15, poleX = VW * 0.1, poleY = VH / 2 + 18;
  const trailPos = new Float32Array(NSTAR * ARC * 2 * 3), trailK = new Float32Array(NSTAR * ARC * 2), trailB = new Float32Array(NSTAR * ARC * 2);
  const stars = Array.from({ length: NSTAR }, (_, i) => ({ r: 14 + hash3(i, 1, 5) ** 0.8 * 120, a: -Math.PI / 2 + (hash3(i, 2, 5) - 0.5) * 2.6, b: 0.35 + hash3(i, 3, 5) * 0.65 }));
  { let o = 0; stars.forEach((s, i) => { for (let j = 0; j < ARC; j++) for (const jj of [j, j + 1]) { const k = jj / ARC; const a = s.a + k * SWEEP; trailPos[o * 3] = poleX + Math.cos(a) * s.r; trailPos[o * 3 + 1] = poleY + Math.sin(a) * s.r; trailPos[o * 3 + 2] = 0; trailK[o] = k; trailB[o] = s.b; o++; } }); }
  const trailG = new THREE.BufferGeometry(); trailG.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailG.setAttribute('aK', new THREE.BufferAttribute(trailK, 1)); trailG.setAttribute('aB', new THREE.BufferAttribute(trailB, 1));
  const trailM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uProg: { value: 0 }, uHor: { value: horV + 2 }, uAlpha: { value: 0.8 } },
    vertexShader: 'attribute float aK; attribute float aB; varying float vK; varying float vB; varying float vY; void main(){ vK = aK; vB = aB; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uProg; uniform float uHor; uniform float uAlpha; varying float vK; varying float vB; varying float vY; void main(){ if (vK > uProg || vY < uHor) discard; float tail = smoothstep(uProg - 0.85, uProg, vK); gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * vB, (0.15 + 0.85 * tail) * uAlpha * smoothstep(uHor, uHor + 6.0, vY)); }' });
  const trails = new THREE.LineSegments(trailG, trailM); trails.frustumCulled = false; sky.add(trails); disposables.push(trailG, trailM);
  const pxPerUnit = CH / VH;
  const mkPoints = (parent, n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); disposables.push(g, m); return p; };
  const heads = mkPoints(sky, NSTAR, 1.5, 0.95);

  // ---- front FX layer (camera space, in front of everything): winter snow, finale sparkle burst ----
  const fx = new THREE.Group(); ov.add(fx);
  const NSN = lite ? 30 : 60; const snow = mkPoints(fx, NSN, 0.9, 0.9); const snowD = Array.from({ length: NSN }, (_, i) => ({ x: (hash3(i, 1, 33) - 0.5) * VW, y: hash3(i, 2, 33), sp: 0.5 + hash3(i, 3, 33) * 0.5, w: hash3(i, 4, 33) * 6.28 }));
  const NS = lite ? 36 : 70; const burst = mkPoints(fx, NS, 2.2, 1, true); const COLS = ['#ffd23a', '#fff3b0', '#ffffff', '#ffb14a', '#9fd4ff', '#ffe08a'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 12 + hash3(i, 2, 21) * 22, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % COLS.length]) }));
  { const ca = burst.geometry.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(skyScene, sCam)); const mainPass = new RenderPass(scene, cam); mainPass.clear = false; composer.addPass(mainPass);
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), vP = new THREE.Vector3(), vS = new THREE.Vector3(), tmp = new THREE.Vector3(), cG = new THREE.Color(), cS = new THREE.Color(), cK = new THREE.Color();
  const heading = new THREE.Vector3(Math.cos(SHIP_YAW), 0, -Math.sin(SHIP_YAW));
  const shipX0 = -3, zepEnd = new THREE.Vector3(1, 0, -12); zepEnd.y = 0;
  // the zeppelin's final height: its belly sits clear above the funnel tops, its top clear below the count
  const zepScreenY = Math.min(VH / 2 - 22.5, toScreen(new THREE.Vector3(0, 30, 0)).y + 15);
  const zepWY = (zepScreenY - tOff + zepEnd.z * Math.sin(PITCH)) / Math.cos(PITCH);   // world height that puts it there (screen y = Y cos - z sin + tOff)

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1; const m = any ? lv : smooth(seg(t, c0, c1)); const sP = any ? lv : 0;
    U.uTime.value = t;
    // seasons
    const s5 = sP * (SEASONS.length - 1); const si = Math.min(SEASONS.length - 2, Math.floor(s5)); const sf = smooth(s5 - si); const A = SEASONS[si], B = SEASONS[si + 1];
    cG.copy(A.glow).lerp(B.glow, sf); cS.copy(A.sea).lerp(B.sea, sf); cK.copy(A.key).lerp(B.key, sf);
    const fin = any ? Math.exp(-3.5 * Math.max(0, ts)) * seg(t, c1 - 0.05, c1 + 0.05) : 0;
    glowQ.material.color.copy(cG); glowQ.material.opacity = lerp(A.ga, B.ga, sf) + 0.15 * fin; U.uHor.value.copy(cG);
    seaMat.color.copy(cS).multiplyScalar(1.15); seaMat.emissive.copy(cS).multiplyScalar(0.4); key.color.copy(cK);
    const dayness = Math.max(0, Math.sin(Math.PI * clamp01((s5 - 0.6) / 2.6)));   // spring..autumn: stars and moon dim a little
    // sea + things on it drift astern
    sea.position.x = -SEA_SPEED * t; berg.position.x = lerp(-28, -64, smooth(clamp01(m * 1.1)));   // the ship leaves the iceberg astern as the years pass
    // Titanic: gentle pitch/roll and a slow push right
    ship.position.set(shipX0 + 1.2 * smooth(seg(t, 0, TL.D)), Math.sin(t * 1.7) * 0.18, 0); ship.rotation.set(Math.sin(t * 1.3) * 0.012, SHIP_YAW, Math.sin(t * 1.1 + 1) * 0.01);
    foamMat.opacity = 0.7 + 0.2 * Math.sin(t * 9);
    // Hindenburg glides in from the right, slowing as the years settle; a little nod at the guess
    const zk = easeOutCubic(clamp01(m * 1.04)); const zx = lerp(VW / 2 + 40, zepEnd.x, zk);
    zep.position.set(zx, zepWY + Math.sin(t * 1.4) * 0.3, zepEnd.z);
    zep.rotation.set(-0.42, ZEP_YAW, (any ? Math.sin(Math.max(0, ts) * 6) * Math.exp(-3 * Math.max(0, ts)) * 0.06 : 0) - 0.015 * (1 - zk));
    // windows flare at the guess
    const wl = 1 + 0.9 * fin; glowMat.color.setRGB(wl, wl, wl);
    // sky: stars wheel (trail sweep follows the years), moon dims in the bright seasons
    const prog = 0.06 + 0.94 * m; trailM.uniforms.uProg.value = prog; trailM.uniforms.uAlpha.value = (0.75 - 0.4 * dayness) * (1 + 0.6 * fin);
    { const a = heads.geometry.attributes.position; stars.forEach((s, i) => { const ang = s.a + prog * SWEEP; const x = poleX + Math.cos(ang) * s.r, y = poleY + Math.sin(ang) * s.r; a.setXYZ(i, x, y > horV + 3 ? y : -9999, 1); }); a.needsUpdate = true; heads.material.opacity = 0.95 - 0.4 * dayness; }
    moonMat.opacity = 1 - 0.35 * dayness; halo.material.opacity = 0.5 - 0.25 * dayness + 0.2 * fin; U.uGlit.value = 1 - 0.6 * dayness;
    // smoke puffs: rise from the funnel tops and drift astern, growing then shrinking away
    ship.updateMatrixWorld(true); let pi = 0;
    FUN.forEach((f, fi) => { for (let j = 0; j < NP; j++) { const ph = frac(t * 0.5 + j / NP + fi * 0.37); vP.copy(f); ship.localToWorld(vP);
      vP.addScaledVector(heading, -ph * 13).add(tmp.set(0, ph * 7 + Math.sin(ph * 6 + j) * 0.4, -ph * 2)); const s = (0.9 + ph * 2.6) * Math.sin(Math.PI * Math.min(1, ph * 1.15)) * smooth(seg(t, 0, 0.3));
      m4.compose(vP, q4.identity(), vS.setScalar(Math.max(0.001, s))); puffs.setMatrixAt(pi++, m4); } });
    // whistle puff from the first funnel at the guess
    for (let j = 0; j < 6; j++) { const k = any ? seg(t, c1 - 0.02 + j * 0.03, c1 + 0.7 + j * 0.03) : 0; vP.copy(FUN[0]).add(tmp.set(1 + j * 0.3, 0, 0)); ship.localToWorld(vP); vP.add(tmp.set(-k * (2 + j), k * (5 + j * 1.2), (j - 2.5) * 0.6 * k));
      const s = k > 0 && k < 1 ? (1.4 + 2.2 * k) * Math.sin(Math.PI * k) : 0; m4.compose(vP, q4.identity(), vS.setScalar(Math.max(0.001, s))); puffs.setMatrixAt(pi++, m4); }
    puffs.instanceMatrix.needsUpdate = true;
    // wake blocks
    { const stern = tmp.set(-34, 0.4, 0); ship.localToWorld(stern); const sx = stern.x, sz = stern.z;
      for (let j = 0; j < NW; j++) { const ph = frac(t * 0.45 + j / NW); const side = (j & 1) ? 1 : -1; const spread = (1.2 + ph * 7) * side * (0.5 + hash3(j, 1, 3) * 0.6);
        vP.set(sx - ph * 30 - hash3(j, 2, 3) * 2, 0.5 + Math.sin(t * 3 + j) * 0.15, sz + spread + ph * 1.5); const s = 1.1 * (1 - ph) * smooth(seg(t, 0, 0.3));
        m4.compose(vP, q4.identity(), vS.set(Math.max(0.001, s * 1.4), Math.max(0.001, s * 0.5), Math.max(0.001, s))); wake.setMatrixAt(j, m4); }
      wake.instanceMatrix.needsUpdate = true; }
    // winter snow (only while the years pass through winter)
    { const winter = clamp01(1 - Math.abs(s5 - 4) / 0.9); const a = snow.geometry.attributes.position; snowD.forEach((p, i) => { const y = VH / 2 - frac(p.y + t * 0.18 * p.sp) * (VH * 0.95); a.setXYZ(i, winter > 0.02 ? p.x + Math.sin(t * 2 + p.w) * 1.5 : -9999, y, 0); }); a.needsUpdate = true; snow.material.opacity = 0.9 * winter; }
    // finale sparkle burst between the two ships
    { const a = burst.geometry.attributes.position; const k0 = any ? seg(t, c1 + 0.02, c1 + 0.8) : 0; zep.updateMatrixWorld(true); const zc = toScreen(tmp.copy(zep.position)); const sc = toScreen(vP.copy(FUN[1]).applyMatrix4(ship.matrixWorld));
      const cx = lerp(sc.x, zc.x, 0.5), cy = lerp(sc.y, zc.y, 0.45);
      sD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (5 + p.sp * tt) * (1 - 0.3 * tt); const vis = k0 > 0 && k0 < 1; a.setXYZ(i, vis ? cx + Math.cos(p.a) * r * 1.3 : -9999, vis ? cy + Math.sin(p.a) * r * 0.8 - tt * tt * 3 : -9999, 0); });
      a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    cam.zoom = sCam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix(); sCam.updateProjectionMatrix();
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0.5 ? Math.exp(-6 * (ts - 0.5)) * Math.sin((ts - 0.5) * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, sCam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { disposables.forEach((d) => d.dispose?.()); puffs.dispose(); wake.dispose(); composer.renderTarget1?.dispose(); composer.renderTarget2?.dispose(); gt?.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
