// Nov 29 (Kytheros Day 20) Q1: "The FCC just cleared SpaceX to put AI data centers in orbit. How many thousand satellites
// does the approval allow?" (unit: thousand satellites).
// Low Earth orbit, side view. A SpaceX Starship (stainless hull, black heat-tile belly, flaps, ogive nose) cruises left to
// right over the turning Earth with its "Pez" payload door open, dealing out Starmind data-center satellites (a server-rack
// bus with blinking LED rows and two big solar wings). Every satellite slides back into a train behind the ship, linked by
// laser beams, while the orbital shells around the planet fill with thousands of tiny satellite lights. The train position
// is tied to the count, so it stops when the count lands on the guess: the last satellite unfolds its wings, the laser links
// pulse and the shells flash gold. Count UP from 0 to the guess. Everything depends on the guess only, never the answer.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, mesh, hash3 } from './voxel.js';

export const UNIT = 'THOUSAND SATELLITES';
const D = 3.45, OUT0 = 3.1;
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const lerp = (a, b, k) => a + (b - a) * k;
const pulse = (dt, rate = 8) => (dt >= 0 && dt < 9 ? Math.exp(-rate * dt) : 0);

function counter({ from = 0, to, c0 = 0.12, c1 = 2.7 }) {
  if (to - from <= 3) c1 = Math.min(c1, 1.8);
  const cntAt = (t) => from + (to - from) * easeOutCubic(seg(t, c0, c1));
  const tAt = (c) => { if (to <= from) return c1; const k = clamp01((c - from) / (to - from)); return c0 + (c1 - c0) * (1 - Math.cbrt(1 - k)); };
  return { c0, c1, cntAt, tAt, frac: (t) => (to > from ? easeOutCubic(seg(t, c0, c1)) : smooth(seg(t, c0, c1))) };
}

// ---------- renderer rig (same recipe as the Day 19 scenes) ----------
function rig({ canvas, W, H, lite, VW = 96 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = 0.35; pmrem.dispose(); disposables.push(envTex);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });
  const steelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.55 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposables.push(solidMat, steelMat, glowMat);
  const geo = (vox, o = {}) => { const g = mesh(vox, { jitter: o.jitter ?? 0.05, scale: o.scale ?? 0.5, center: o.center ?? [0, 0, 0], sky: o.sky }); if (g.solid) disposables.push(g.solid); if (g.glow) disposables.push(g.glow); return g; };
  const obj = (g, o = {}) => { const grp = new THREE.Group();
    if (g.solid) { const m = new THREE.Mesh(g.solid, o.mat || solidMat); m.castShadow = o.shadow !== false; m.receiveShadow = o.receive !== false; grp.add(m); }
    if (g.glow) grp.add(new THREE.Mesh(g.glow, o.glowMat || glowMat)); return grp; };
  const gTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 2; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t; })();
  disposables.push(gTex);
  const glow = (color, size, opacity = 0.6, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: gTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); disposables.push(m.geometry, m.material); parent.add(m); return m; };
  const aspect = W / H, hh = VW / aspect / 2, pxPerUnit = H / (VW / aspect);
  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 2000);
  const dir = new THREE.Vector3(0, 0.1, 1).normalize(), target = new THREE.Vector3();
  const look = (x, y, z, zoom = 1) => { target.set(x, y, z); cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix(); };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.4; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  return {
    renderer, scene, cam, composer, solidMat, steelMat, glowMat, geo, obj, glow, look, disposables, aspect, VW, pxPerUnit, gTex,
    render: () => composer.render(),
    degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) o.geometry?.dispose?.(); }); disposables.forEach((d) => d.dispose?.()); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}

// ---------- Starship (voxel units: x = axis, tail 0 -> nose 55; y up; z toward camera). Steel and the rest are split so
// the hull can use a shinier metal material. Belly (y < 0) carries the black hex heat tiles, flaps sit on the boundary. ----------
const SR = 5.5, SL = 40, SN = 15;
const RHO = (SR * SR + SN * SN) / (2 * SR);
const hullR = (x) => (x <= SL ? SR : Math.sqrt(Math.max(0, RHO * RHO - (x - SL) ** 2)) + SR - RHO);   // tangent ogive nose
// SpaceX wordmark in 5-row pixel caps: crossbar-less A, and the X whose rising stroke sweeps past the cap height (row 0)
const FONT = { S: ['...', '###', '#..', '###', '..#', '###'], P: ['...', '###', '#.#', '###', '#..', '#..'], A: ['.....', '..#..', '.#.#.', '.#.#.', '#...#', '#...#'],
  C: ['...', '###', '#..', '#..', '#..', '###'], E: ['...', '###', '#..', '###', '#..', '###'], X: ['.....#', '#...#.', '.#.#..', '..#...', '.#.#..', '#...#.'] };
// payload ("Pez") door sits in the forward payload bay, just aft of the nose, like the real Starlink dispenser slot
const SLOT = { x0: 32, x1: 39, y0: 1, y1: 4 };
function starship() {
  const steel = new Vox(), dark = new Vox();
  const tile = (x, y, z) => { const row = Math.round(y * 1.3 + z * 0.4); const hx = (x + (row & 1) * 0.5) % 2; const r = hash3(x, y, z); return r < 0.08 ? '#33373f' : hx < 1 ? '#1b1d22' : '#22252b'; };
  const st = (x, y, z) => { const r = hash3(x, y, z); if (x % 6 === 0 && x > 0 && x < SL + 6) return '#9ea5ae'; return r < 0.3 ? '#bcc2ca' : r < 0.7 ? '#c8cdd4' : '#d6dadf'; };
  for (let x = 0; x <= SL + SN; x++) { const r = hullR(x); if (r <= 0.2) continue; const n = Math.ceil(r);
    for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) { const d = Math.hypot(y, z); if (d > r + 0.3 || d < r - 1.7) continue;
      const belly = y + (hash3(x, z, 7) - 0.5) * 0.8 < -0.35;
      if (belly) dark.set(x, y, z, tile(x, y, z)); else steel.set(x, y, z, st(x, y, z)); } }
  // tail: dark engine bay disc + three sea-level Raptor bells (stacked as seen from the side) and a vacuum bell peeking
  for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) if (Math.hypot(y, z) <= SR) dark.set(0, y, z, '#2c3037');
  for (const [cy, cz, rb] of [[2.6, 1.2, 1.7], [-2.6, 1.2, 1.7], [0, -2.4, 2.1]]) for (let x = -4; x <= -1; x++) { const rr = rb * (1 + (-1 - x) * 0.16); for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(y, z); if (d > rr + 0.25 || d < rr - 0.9) continue; dark.set(x, cy + y, cz + z, x === -4 ? '#6b7079' : '#4a4f57'); } }
  // flaps: trapezoids hinged on the tile line (y = 0, z = +/-r); near flap swung down toward the camera, far flap up and away
  const flap = (xa, xb, len, sweep, dirY, dirZ, sideZ) => { for (let s = 1; s <= len; s += 0.5) { const xs = xa + s * sweep, xe = xb - s * 0.35; for (let x = Math.round(xs); x <= Math.round(xe); x++) { const r0 = hullR(x) - 0.2; const y = dirY * s, z = sideZ * r0 + dirZ * s; const edge = s > len - 0.6 || x === Math.round(xs) || x === Math.round(xe);
      const c = edge ? '#2a2d33' : (hash3(x, Math.round(s * 2), sideZ) < 0.5 ? '#aab0b8' : '#b8bec6'); (edge ? dark : steel).set(x, y, z, c); } } };
  flap(1, 14, 10, 0.8, -0.86, 0.5, 1); flap(1, 14, 10, 0.8, 0.86, -0.5, -1);
  flap(40, 48, 6, 0.6, -0.86, 0.5, 1); flap(40, 48, 6, 0.6, 0.86, -0.5, -1);
  // payload ("Pez") slot on the steel upper side facing the camera: a dark recess with a frame
  const front = (vx, x, y) => { for (let z = 7; z >= 0; z--) if (vx.has(x, y, z)) return z; return -1; };
  for (let x = SLOT.x0 - 1; x <= SLOT.x1 + 1; x++) for (let y = SLOT.y0 - 1; y <= SLOT.y1 + 1; y++) { const z = front(steel, x, y); if (z < 0) continue;
    const inside = x >= SLOT.x0 && x <= SLOT.x1 && y >= SLOT.y0 && y <= SLOT.y1;
    if (inside) { steel.set(x, y, z, null); steel.set(x, y, z - 1, null); dark.set(x, y, z - 2, '#07080c'); } else steel.set(x, y, z, '#8c939c'); }
  // SPACEX lettering on the steel side, aft of the payload door
  let lx = 2; for (const ch of 'SPACEX') { const g = FONT[ch]; for (let r = 0; r < 6; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === '#') { const x = lx + c, y = 5 - r; const z = front(steel, x, y); if (z >= 0) { steel.set(x, y, z, null); dark.set(x, y, z, '#121418'); } } lx += g[0].length + 1; }
  return { steel, dark };
}
function slotDoor() { const v = new Vox(); for (let x = 0; x <= SLOT.x1 - SLOT.x0; x++) for (let y = SLOT.y0; y <= SLOT.y1; y++) v.set(x, y, 0, x === 0 ? '#9aa1aa' : (hash3(x, y, 3) < 0.5 ? '#c4c9d0' : '#cfd4da')); return v; }

// ---------- Starmind data-center satellite: flat server-rack bus (LED rows), radiator, laser terminal, two solar wings ----------
function satBus() {
  const v = new Vox();
  v.box(-4, -2, -1, 4, 2, 0, (x, y, z) => (hash3(x, y, z) < 0.5 ? '#343943' : '#2c3039'));
  v.box(-4, -2, 1, 4, 2, 1, (x, y) => (Math.abs(x) === 4 || Math.abs(y) === 2 ? '#4a505b' : '#15181e'));   // rack face frame + dark bays
  v.box(-3, 3, 0, 3, 3, 0, '#e6eaef'); v.box(-3, 3, -1, 3, 3, -1, '#cfd5dc');                               // radiator fin
  v.set(5, 0, 0, '#d9b44a'); v.set(5, 1, 0, '#e8c860'); v.set(6, 0, 0, '#d9b44a');                          // laser terminal
  v.box(-1, -3, 0, 1, -3, 0, '#5a606b');                                                                      // boom root (lower)
  return v;
}
const LED = ['#5ff2ff', '#5ff2ff', '#7dff9a', '#ffc24a'];
function satLeds(seed) { const v = new Vox(); for (const y of [-1, 0, 1]) for (let x = -3; x <= 3; x++) { const r = hash3(x, y, seed); if (r < 0.62) v.set(x, y, 2, LED[Math.floor(hash3(x, y, seed + 9) * 4)], true); } return v; }
function satWing() {
  const v = new Vox();
  v.box(0, 0, 0, 0, 1, 0, '#6a707b');   // boom
  for (let y = 2; y <= 11; y++) for (let x = -2; x <= 2; x++) {
    const frame = Math.abs(x) === 2 || y === 2 || y === 11; const grid = (y - 2) % 3 === 0;
    v.set(x, y, 0, frame ? '#b8902e' : grid ? '#6f86c4' : (hash3(x, y, 5) < 0.5 ? '#1d3672' : '#24428a'));
  }
  return v;
}

// ---------- Earth: a voxel disc cap facing the camera (oceans, continents, ice-free day side) + a separate cloud deck ----------
const EV = 1.1, ER = 100;   // world size of an Earth voxel, radius in Earth voxels
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
  const a = hash3(xi, yi, s), b = hash3(xi + 1, yi, s), c = hash3(xi, yi + 1, s), d = hash3(xi + 1, yi + 1, s); return lerp(lerp(a, b, u), lerp(c, d, u), w); }
const fbm = (x, y, s) => 0.6 * vnoise(x / 15, y / 15, s) + 0.3 * vnoise(x / 6.5, y / 6.5, s + 1) + 0.1 * vnoise(x / 3, y / 3, s + 2);
const shadeCache = new Map();
function shadeHex(hex, k) { const key = hex + k; let o = shadeCache.get(key); if (!o) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0');
  o = '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); shadeCache.set(key, o); } return o; }
function earth(a0, a1, depth) {
  const v = new Vox(), cl = new Vox();
  for (let x = -ER; x <= ER; x++) for (let y = -ER; y <= ER; y++) { const r = Math.hypot(x, y); if (r > ER + 0.3 || r < ER - depth) continue; const a = Math.atan2(y, x); if (a < a0 || a > a1) continue;
    const n = fbm(x + 300, y, 11), bi = fbm(x, y + 500, 23), rim = ER - r;
    let c; const h = hash3(x, y, 1) < 0.5;
    if (n > 0.6) { c = bi > 0.62 ? (h ? '#a8895a' : '#b39563') : bi > 0.46 ? (h ? '#5a7a3c' : '#648443') : (h ? '#2f6438' : '#386f3e'); if (n < 0.615) c = '#8f9a72'; }
    else { c = n < 0.4 ? (h ? '#0f2f6c' : '#123574') : n < 0.52 ? (h ? '#16407f' : '#19478a') : (h ? '#1d5296' : '#215a9f'); if (n > 0.575) c = '#2e72b4'; }
    const shade = 0.72 + 0.28 * clamp01(1 - (r < ER - 6 ? (ER - 6 - r) / 24 : 0)) - 0.12 * clamp01((x + 30) / 120);
    if (rim < 1.5) c = '#79b2e6'; else if (rim < 3) c = n > 0.6 ? '#6f9a8e' : '#3f86cc'; else c = shadeHex(c, Math.round(shade ** (1 / 2.2) * 50) / 50);   // shade is linear-light, hex is sRGB
    v.set(x, y, 0, c); v.set(x, y, -1, c);
    const cn = fbm(x * 0.9, y * 3.2 + 90, 37) * 0.75 + 0.25 * vnoise(x / 2.2, y / 1.3, 41); if (cn > 0.7 && rim > 0.5) cl.set(x, y, 1, cn > 0.74 ? '#e4ecf5' : '#b9c9dd');
  }
  return { v, cl };
}

export function createScene({ canvas, W, H, from = 0, to, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.max(0, Math.min(to, Math.round(Number(from) || 0)));
  const R = rig({ canvas, W, H, lite }); const { scene } = R;
  const cnt = counter({ from, to });

  // ---- lights: low sun from the upper left front, blue Earth-shine from below ----
  const key = new THREE.DirectionalLight(0xfff1dc, 2.7); key.castShadow = true; key.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 260 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.04;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0x3a4a8a, 0x3f7fd6, 0.75));
  const rim = new THREE.DirectionalLight(0x9fd4ff, 0.9); rim.position.set(60, -40, -30); scene.add(rim);

  // ---- Earth (rotates under the ship so the world scrolls right to left) ----
  const EW = EV * ER, ECY = -17 - EW;   // limb top at y = -17
  const earthG = new THREE.Group(); earthG.position.set(0, ECY, -30); scene.add(earthG);
  const eSpin = new THREE.Group(), cSpin = new THREE.Group(); earthG.add(eSpin, cSpin);
  const E = earth(Math.PI / 2 - 0.68, Math.PI / 2 + 0.56, lite ? 32 : 36);
  eSpin.add(R.obj(R.geo(E.v, { scale: EV, jitter: 0.03 }), { shadow: false, receive: false }));
  cSpin.add(R.obj(R.geo(E.cl, { scale: EV, jitter: 0.03 }), { shadow: false, receive: false }));
  // atmosphere: additive ring hugging the limb, gold sunrise on the left, cyan elsewhere
  const atmoMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uR: { value: EW + 0.2 }, uT: { value: 5.5 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uR, uT; varying vec2 vP; void main(){ float r = length(vP); float k = clamp((r-uR)/uT,0.0,1.0); float a = (1.0-k)*(1.0-k)*smoothstep(uR-0.8,uR+0.2,r); float ang = atan(vP.y, vP.x); float sun = smoothstep(1.62,1.9,ang); vec3 c = mix(vec3(0.35,0.75,1.0), vec3(1.0,0.72,0.35), sun*0.85); gl_FragColor = vec4(c*a*0.95, a*0.8); }' });
  R.disposables.push(atmoMat);
  const atmo = new THREE.Mesh(new THREE.RingGeometry(EW - 0.8, EW + 6, 160, 1, Math.PI / 2 - 0.6, 1.2), atmoMat); atmo.position.z = 3; earthG.add(atmo);

  // ---- orbital shells: thousands of tiny satellite lights; how many depends on the guess only ----
  const DCAP = lite ? 650 : 1500;
  const ND = to <= 0 ? 0 : Math.min(DCAP, Math.round(DCAP * Math.min(1, Math.log10(1 + to) / 6) ** 1.15));
  const dotMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uFrac: { value: 0 }, uPx: { value: 4 }, uFlash: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `attribute float aU; attribute float aS; attribute vec3 aC; uniform float uFrac, uPx, uFlash, uTime; varying float vA; varying vec3 vC;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); float on = step(aU, uFrac); float pop = on*exp(-max(0.0,uFrac-aU)*28.0);
        vA = on*(0.72+0.28*sin(uTime*7.0+aU*91.0)); vC = mix(aC, vec3(1.0,0.8,0.3), uFlash) * (1.0 + 1.6*pop + 0.6*uFlash);
        gl_PointSize = on > 0.5 ? uPx*aS*(1.0+1.2*pop) : 0.0; }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){ vec2 q = abs(gl_PointCoord-0.5)*2.0; float core = step(max(q.x,q.y),0.42); float h = max(0.0,1.0-length(gl_PointCoord-0.5)*2.0); float a = (core + h*h*0.55)*vA; if (a < 0.02) discard; gl_FragColor = vec4(vC, a); }` });
  R.disposables.push(dotMat);
  const shells = [];
  const arcMat = new THREE.LineBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); R.disposables.push(arcMat);
  { const SH = [[EW + 3.6, 0.42, 0.062], [EW + 7.8, 0.33, 0.05], [EW + 12.5, 0.25, 0.04]];
    let id = 0;
    for (const [rs, wt, spd] of SH) { const n = Math.round(ND * wt); if (!n) continue;
      const pos = new Float32Array(n * 3), aU = new Float32Array(n), aS = new Float32Array(n), aC = new Float32Array(n * 3);
      const sMax = Math.sqrt(1 - ((EW - 16) / rs) ** 2);
      for (let i = 0; i < n; i++, id++) { const a = Math.PI / 2 - 0.82 + hash3(id, 1, 3) * 1.5, sb = (hash3(id, 2, 3) * 2 - 1) * sMax, cb = Math.sqrt(1 - sb * sb);
        pos[i * 3] = rs * cb * Math.cos(a); pos[i * 3 + 1] = rs * cb * Math.sin(a); pos[i * 3 + 2] = rs * sb + 30;   // +30: earthG sits at z -30
        aU[i] = 0.02 + 0.98 * hash3(id, 4, 3); aS[i] = 0.75 + 0.6 * hash3(id, 5, 3);
        const r = hash3(id, 6, 3); const c = r < 0.62 ? [1.0, 0.95, 0.82] : r < 0.86 ? [0.55, 0.92, 1.0] : [1.0, 0.78, 0.4]; aC.set(c, i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.BufferAttribute(aU, 1)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 1)); g.setAttribute('aC', new THREE.BufferAttribute(aC, 3));
      { const ap = []; for (let i = 0; i <= 120; i++) { const a = Math.PI / 2 - 0.75 + i / 120 * 1.5; ap.push(rs * Math.cos(a), rs * Math.sin(a), 30); }
        const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); const al = new THREE.Line(ag, arcMat); al.frustumCulled = false; earthG.add(al); }
      const pts = new THREE.Points(g, dotMat); pts.frustumCulled = false; pts.renderOrder = 2; earthG.add(pts); shells.push({ pts, spd }); } }

  // ---- Starship ----
  const SS = 0.6, ship = new THREE.Group(); scene.add(ship);
  const SHIPY = 10;
  { const m = starship(); const c = [27, 0, 0];
    ship.add(R.obj(R.geo(m.steel, { scale: SS, center: c, jitter: 0.03 }), { mat: R.steelMat }));
    ship.add(R.obj(R.geo(m.dark, { scale: SS, center: c, jitter: 0.04 }))); }
  const door = R.obj(R.geo(slotDoor(), { sky: 0.55, scale: SS, center: [0, 0, 0] }), { mat: R.steelMat });
  const doorZ = (Math.sqrt(SR * SR - ((SLOT.y0 + SLOT.y1) / 2) ** 2) + 0.55) * SS;
  door.position.set((SLOT.x0 - 27) * SS, 0, doorZ); ship.add(door);
  const slotLocal = new THREE.Vector3(((SLOT.x0 + SLOT.x1) / 2 - 27) * SS, ((SLOT.y0 + SLOT.y1) / 2) * SS, doorZ);
  const slotGlow = R.glow(0x9ff3ff, 7, 0, ship); slotGlow.position.copy(slotLocal).add(new THREE.Vector3(0, 0, 0.6));

  // ---- satellites: one per step of the guess up to 3, then a log-scaled train (cap) while the count runs to the guess ----
  const NCAP = lite ? 16 : 22;
  const NS = to <= 0 ? 0 : to <= 3 ? to : Math.min(NCAP, Math.round(3 + 4.2 * Math.log10(to / 3)));
  const SCL = 0.4;
  const busG = R.geo(satBus(), { scale: SCL }), wingG = R.geo(satWing(), { scale: SCL });
  const ledG = [0, 1, 2].map((k) => R.geo(satLeds(40 + k * 17), { scale: SCL, jitter: 0 }));
  const ledMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true })); R.disposables.push(...ledMats);
  const sats = [];
  for (let k = 1; k <= NS; k++) { const g = new THREE.Group(); const body = R.obj(busG); g.add(body);
    const leds = new THREE.Mesh(ledG[k % 3].glow, ledMats[k % 3]); g.add(leds);
    const wings = []; for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, s * 2.5 * SCL, 0); piv.scale.y = s; const w = R.obj(wingG); w.position.y = 0.5 * SCL; piv.add(w); g.add(piv); wings.push(piv); }
    const fl = R.glow(0xbff6ff, 9, 0, g); fl.position.z = 1.2;
    g.visible = false; scene.add(g);
    sats.push({ g, wings, fl, k, te: cnt.tAt(from + (to - from) * k / NS), z: 7.4 + (k % 2) * 0.7 }); }
  const DROP = 6.6;
  const SPACE = NS ? Math.max(4.4, Math.min(11, 30 / NS)) : 4;
  // laser links between neighbours in the train + a travelling data pulse at the end
  const linkPos = new Float32Array(Math.max(1, NS) * 6);
  const linkG = new THREE.BufferGeometry(); linkG.setAttribute('position', new THREE.BufferAttribute(linkPos, 3));
  const linkM = new THREE.LineBasicMaterial({ color: 0x6ff6ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  R.disposables.push(linkM); const links = new THREE.LineSegments(linkG, linkM); links.frustumCulled = false; scene.add(links);
  const packets = [0, 1, 2].map(() => { const p = R.glow(0x9ff8ff, 2.6, 0); p.renderOrder = 3; return p; });

  // orbit helper: the train follows the ship's own orbit (concentric with the planet), so it curves down behind the ship
  const ORB = SHIPY - ECY;
  const orbitY = (x) => ECY + Math.sqrt(Math.max(0, ORB * ORB - x * x));
  const wp = new THREE.Vector3(), tmp = new THREE.Vector3();
  const halfW = (zm) => R.VW / 2 / zm;
  const camZoom = (up) => Math.min(96 / lerp(54, 63, up), 96 / (R.aspect * lerp(58, 66, up)));

  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - cnt.c1;
    const frac = cnt.frac(t), up = smooth(seg(t, 2.35, 3.05));
    // ship glides along its orbit (camera follows), tiny attitude bob
    const sx = lerp(3.5, 6.5, t / D); ship.position.set(sx, orbitY(sx) + Math.sin(t * 1.7) * 0.12, 0); ship.rotation.z = -sx / ORB + Math.sin(t * 1.3) * 0.004;
    // Earth turns under it (surface moves right to left), clouds a touch faster, shells at their own orbital rates
    eSpin.rotation.z = 0.045 * t; cSpin.rotation.z = 0.056 * t;
    for (const s of shells) s.pts.rotation.z = s.spd * t;
    dotMat.uniforms.uFrac.value = to > 0 ? frac : 0; dotMat.uniforms.uPx.value = Math.max(2.5, R.pxPerUnit * camZoom(up) * 0.55); dotMat.uniforms.uTime.value = t;
    const fin = ts > 0 && to > 0 ? pulse(ts, 3.0) : 0; dotMat.uniforms.uFlash.value = 0.9 * fin; arcMat.opacity = to > 0 ? 0.1 * smooth(seg(t, 0.2, 0.9)) + 0.25 * fin : 0;
    // payload door slides aft before the first satellite
    const open = to > 0 ? smooth(seg(t, 0.02, 0.3)) * (1 - smooth(seg(t, cnt.c1 + 0.15, cnt.c1 + 0.5))) : 0;
    door.position.set((SLOT.x0 - 27) * SS, -open * (SLOT.y1 - SLOT.y0 + 1.5) * SS, doorZ - smooth(clamp01(open * 3)) * 1.6 * SS);   // door steps in, then slides down inside the hull
    ship.updateMatrixWorld(true); wp.copy(slotLocal).applyMatrix4(ship.matrixWorld);
    // satellites: train coordinate tied to the count, so the train stops when the count lands
    let lastPop = 0, vis = [];
    for (const s of sats) { const age = t - s.te; if (age < 0) { s.g.visible = false; continue; } s.g.visible = true;
      const d = Math.max(0, (frac - s.k / NS)) * NS * SPACE + 3.2 * easeOutCubic(seg(age, 0, 0.75));   // spacing SPACE between neighbours at the end, plus a short push-off from the slot
      const pop = smooth(seg(age, 0, 0.16)); const x = wp.x - 0.8 - d;
      // dealt out of the forward door, then dropped below the belly so the train never hides the lettering
      const y = wp.y - DROP * easeOutCubic(seg(age, 0, 0.55)) - 0.26 * d - 0.004 * d * d;
      s.g.position.set(x, y, lerp(wp.z + 0.3, s.z, pop));
      s.g.scale.setScalar(lerp(0.35, 1, easeOutBack(pop)));
      s.g.rotation.z = -0.25 * smooth(clamp01(d / 6)) + Math.sin(t * 1.1 + s.k) * 0.03;
      const u = easeOutBack(seg(age, 0.22, 0.58)); for (const w of s.wings) w.scale.y = Math.sign(w.scale.y) * Math.max(0.06, u);
      s.fl.material.opacity = 0.9 * pulse(age, 9) + (s.k === NS ? 0.5 * fin : 0); lastPop = Math.max(lastPop, pulse(age, 7));
      if (x > -halfW(camZoom(up)) * 1.3 + (sx - 3)) vis.push(s); }
    slotGlow.material.opacity = to > 0 ? 0.25 * open + 0.6 * lastPop : 0;
    // LEDs blink (three shared phases)
    ledMats.forEach((m, i) => { m.opacity = 0.55 + 0.45 * Math.max(0, Math.sin(t * (9 + i * 3) + i * 2)); });
    // laser links
    let nL = 0; vis.sort((a, b) => b.g.position.x - a.g.position.x);
    for (let i = 0; i + 1 < vis.length; i++) { const a = vis[i].g.position, b = vis[i + 1].g.position; if (a.x - b.x < 0.6) continue; linkPos.set([a.x - 1.8, a.y + 0.4, a.z - 0.3, b.x + 2.3, b.y + 0.4, b.z - 0.3], nL * 6); nL++; }
    linkG.setDrawRange(0, nL * 2); linkG.attributes.position.needsUpdate = true;
    linkM.opacity = Math.min(1, 0.35 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7) + 0.9 * fin) * (to > 0 ? smooth(seg(t, 0.4, 0.8)) : 0);
    // data pulses race down the train once the count lands
    packets.forEach((p, i) => { const k = ts - i * 0.12; if (k < 0 || vis.length < 2 || to <= 0) { p.material.opacity = 0; return; }
      const f = Math.min(vis.length - 1.001, k * 9); const j = Math.floor(f), r = f - j; tmp.copy(vis[j].g.position).lerp(vis[j + 1].g.position, r); p.position.set(tmp.x, tmp.y + 0.1, tmp.z + 0.5);
      p.material.opacity = 0.9 * (1 - smooth(seg(k, 0.5, 0.9))); });
    // camera follows the ship, then eases back to show the train and the shells
    const z = camZoom(up), cx = sx - lerp(3, 5.5, up), cy = lerp(2, -0.5, up);
    R.look(cx, cy, 0, z);
    key.position.set(cx - 60, cy + 70, 90); key.target.position.set(cx + 4, SHIPY, 0);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
