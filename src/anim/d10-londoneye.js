// Dec 10 (Kytheros Day 31) Q5 answer animation: "London Eye, full" (The London Eye has 32 passenger capsules. When every capsule is
// full, how many people are riding at once?)
// A bright London afternoon seen from the north bank of the Thames: the London Eye (white bicycle-wheel rim, cable spokes, central
// hub, the one-sided inclined A-frame with backstay cables behind it) turns slowly, its 32 egg-shaped glass capsules riding on the
// outside of the rim and staying level. Across the river on the left, the Palace of Westminster and the Elizabeth Tower (Big Ben).
// The count is people: as the gold number climbs from 0, little colourful voxel riders pop into the capsules, spread evenly around
// the wheel (each new rider boards the capsule with the fewest people). Riders drawn = the guess, capped at 3 per capsule
// (96 people on screen); the gold number still runs to the real guess (k/M/B/T/Q). At the guess a sun glint runs around the capsule
// ring, the riders cheer with arms up, and gold/white sparkles burst. Nothing depends on the answer.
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
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeOutBack = (k) => { const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const UNIT = 'PEOPLE';
export const UNIT1 = 'PERSON';
export const FORMAT = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const U = [[1e6, 'M'], [1e9, 'B'], [1e12, 'T'], [1e15, 'Qa']]; let i = U.findLastIndex(([v]) => n >= v); let k = n / U[i][0]; let r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10; if (r >= 1000 && i < U.length - 1) { i++; r = Math.round(n / U[i][0] * 10) / 10; } return r + U[i][1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, PI = Math.PI, TAU = PI * 2;
const NCAP = 32, PER = 3, PMAX = NCAP * PER;
// wheel geometry (world units)
const CY = -1.5, R_RIM = 30.4, CAPR = 36.4, GY = -50, WX = 5;   // capsules ride well outside the rim (8.4 gap) so each of the 32 pods reads as a separate egg
const SPIN = 0.11;   // rad/s wheel rotation (slow, like the real Eye, sped up a little so the motion reads)

// ---------------- palette ----------------
const WHITE = '#f4f6fa', WHITE_S = '#d3d9e4', STEEL = '#e6eaf1', STEEL_D = '#aab4c6', HUB = '#eef1f6', HUB_D = '#9aa6ba';
const FRAME = '#e9edf3', FLOOR = '#7b8596', FLOOR_D = '#5d6675';

// ---------------- people (riders): small voxel tourists ~5 wide x 8 tall, faces +z ----------------
const SKINS = ['#f7cfa8', '#e8b48a', '#c68a5c', '#9c6844', '#f2c29c', '#b07a50'];   // no very dark skin: at this size it read as a brown post
const SHIRTS = ['#e8413a', '#2f7fe0', '#f4c53c', '#3fbf6a', '#f07ab0', '#ffffff', '#ff8a2a', '#8a5cf0', '#3fd0d8', '#26336e'];
const PANTS = ['#2d3a5a', '#3a3a44', '#6b5a48', '#4a5a7a', '#2a2a30'];
const HAIRS = ['#4a3020', '#2e2828', '#d9ad52', '#8a5630', '#e2dccd', '#6a4028'];
function riderVox(k, cheer = false) {
  // chunky little tourist ~5 wide x 6 tall x 2 deep, faces +z: two legs, a bright shirt, a big skin head with two dark eyes, hair on top.
  // Built short so that even with both arms up (cheer) the whole figure stays inside the glass pod.
  const v = new Vox(); const shirt = SHIRTS[k % SHIRTS.length], pants = PANTS[(k * 3) % PANTS.length], skin = SKINS[(k * 5) % SKINS.length], hair = HAIRS[(k * 7) % HAIRS.length];
  for (const z of [0, 1]) { v.set(-1, 0, z, '#2b2228'); v.set(1, 0, z, '#2b2228'); v.set(-1, 1, z, pants); v.set(1, 1, z, pants); }   // shoes + legs
  v.box(-1, 2, 0, 1, 3, 1, shirt);                                                                                                  // torso
  v.box(-1, 4, 0, 1, 5, 1, skin);                                                                                                   // big head
  v.set(-1, 5, 2, '#241a1a'); v.set(1, 5, 2, '#241a1a');                                                                            // eyes
  v.box(-1, 6, 0, 1, 6, 1, hair); v.box(-1, 5, -1, 1, 5, -1, hair);                                                                 // hair on top + back
  if (k % 5 === 2) { v.box(-1, 6, 0, 1, 6, 1, SHIRTS[(k + 3) % SHIRTS.length]); }                                                    // cap
  if (!cheer) { for (const sx of [-2, 2]) { v.set(sx, 3, 1, shirt); v.set(sx, 2, 1, skin); } }                                     // arms down
  else { for (const sx of [-2, 2]) { v.set(sx, 4, 1, shirt); v.set(sx, 5, 1, skin); v.set(sx, 6, 1, skin); } }                      // arms up beside the head (not above it)
  return v;
}

// ---------------- the wheel (rim truss + hub), voxels in the wheel plane, rotates about z ----------------
const VS = 0.5;   // wheel voxel size
function wheelVox() {
  const v = new Vox(); const R = R_RIM / VS;
  for (let a = 0; a < 1440; a++) { const th = a / 1440 * TAU, c = Math.cos(th), s = Math.sin(th);
    for (const [rr, zz, col] of [[R - 1.2, 2.6, WHITE], [R - 1.2, -2.6, WHITE_S], [R + 1.2, 0, WHITE]]) {
      for (let w = -0.6; w <= 0.6; w += 0.6) v.set((rr + w) * c, (rr + w) * s, zz, col);
    } }
  for (let k = 0; k < 64; k++) { const t0 = k / 64 * TAU, t1 = (k + 1) / 64 * TAU, tm = (k + 0.5) / 64 * TAU;
    const P = (rr, th, zz) => [rr * Math.cos(th), rr * Math.sin(th), zz];
    v.line(P(R - 1.2, t0, 2.6), P(R + 1.2, tm, 0), STEEL); v.line(P(R + 1.2, tm, 0), P(R - 1.2, t1, 2.6), STEEL);
    v.line(P(R - 1.2, t0, -2.6), P(R + 1.2, tm, 0), STEEL_D); v.line(P(R + 1.2, tm, 0), P(R - 1.2, t1, -2.6), STEEL_D); }
  for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const r = Math.hypot(x, y); if (r > 5.2) continue;
    for (let z = -7; z <= 7; z++) v.set(x, y, z, r > 4.2 ? HUB_D : (Math.abs(z) > 5 ? HUB_D : HUB)); }
  return v;
}

// ---------------- capsule shell: egg-shaped pod built at half-voxel resolution (CS) so the oval silhouette is smooth, not a boxy
// rounded rectangle. Opaque voxel shell ONLY on the back half (z < 0) so riders inside stay visible; the front is a faint transparent
// glass shell. Silver-white roof cap and belly, a slim silver belt at the equator, a darker glass band of windows between them. ----------------
const CL = 6.8, CH = 5.4, CD = 5.0;   // ellipsoid diameters (long axis x, kept horizontal); CL < ring chord (7.14) so neighbouring pods never merge
const CS = 0.5;
const GLASS = '#7fbde2', GLASS_D = '#5a9fcd', GLASS_BAND = '#4a8fbf', ROOF = '#f4f7fb', ROOF_D = '#d5dce8', BELT = '#e3e8f0', BELT_D = '#b3bdd0', RIM_D = '#4d7fa6';   // deeper glass blue so empty pods read against the pale sky
function capsuleFrameVox() {
  const v = new Vox(); const a = CL / 2 / CS, b = CH / 2 / CS, c = CD / 2 / CS;
  const N = Math.ceil(Math.max(a, b, c)) + 1;
  for (let x = -N; x <= N; x++) for (let y = -N; y <= N; y++) for (let z = -N; z <= 0; z++) {
    const q = (x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2; if (q > 1.0) continue;
    const qi = (x / (a - 0.75 / CS)) ** 2 + (y / (b - 0.75 / CS)) ** 2 + (z / (c - 0.75 / CS)) ** 2; if (qi < 1 && z > -c + 0.75 / CS) continue;
    const fy = y / b;   // -1 bottom .. 1 top
    let col = z < -c + 1.3 / CS ? GLASS_D : GLASS;
    if (q > 0.86 && fy > -0.5 && fy < 0.66) col = RIM_D;                   // darker steel-blue rim around the oval silhouette
    if (fy >= 0.72) col = fy >= 0.88 ? ROOF : ROOF_D;                     // small silver-white roof cap
    else if (fy <= -0.8) col = ROOF_D;                                     // slim silver-white belly keel
    else if (fy <= -0.56) col = FLOOR;                                     // grey floor deck the riders stand on
    else if (Math.abs(fy - 0.02) < 0.07) col = z < -1.5 / CS ? BELT_D : BELT;   // slim silver belt at the equator
    v.set(x, y, z, col);
  }
  // silver end rings: the London Eye pods have a round silver ring at each oval end, wrapped around the short axis
  for (const sx of [-1, 1]) for (let y = -N; y <= N; y++) for (let z = -N; z <= 0; z++) {
    const e = (y / (b * 0.5)) ** 2 + (z / (c * 0.5)) ** 2; if (e > 1.0 || e < 0.45) continue;
    const x = sx * a * Math.sqrt(Math.max(0, 1 - (y / b) ** 2 - (z / c) ** 2));
    v.set(x, y, z, z < -c * 0.3 ? BELT_D : BELT);
  }
  return v;
}
function capsuleGlassGeo() { const g = new THREE.SphereGeometry(1, 24, 16); g.scale(CL / 2, CH / 2, CD / 2); return g; }

export function createScene({ canvas, W: CW, H: CH_, from = 0, to = 600, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(MAXN, Math.round(Number(from) || 0)));
  const { c0 } = TL; const delta = Math.abs(to - from); const c1 = delta <= 3 ? 1.6 : TL.c1; const tJ = c1;
  const eAt = (t) => easeOutCubic(seg(t, c0, c1));
  const cntAt = (t) => (t >= c1 ? to : from + (to - from) * eAt(t));
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const NV = Math.min(to, PMAX);   // riders drawn

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH_, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH_; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.5; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.08, envMapIntensity: 0.6 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, { cast = true, recv = true, m = mat } = {}) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };

  const halfW = Math.max(46.5, 53 * aspect), halfH = halfW / aspect;   // slightly wider framing: gap under the gold count + unit, river + boat kept
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const dir = new THREE.Vector3(0.16, 0.12, 1).normalize(); const target = new THREE.Vector3(0, -3.4, 0);   // framing: leaves a clear gap under the gold count + unit
  cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.updateMatrixWorld(true);

  // ---------------- backdrop: blue London sky fading into the site's starry night at the top ----------------
  const pins = new THREE.Group(); scene.add(pins); pins.quaternion.copy(cam.quaternion); pins.position.copy(target).addScaledVector(dir, -170);
  { const n = 128, d = new Uint8Array(n * 4); const top = new THREE.Color('#4f93dc'), bot = new THREE.Color('#cfe9fb');
    for (let i = 0; i < n; i++) { const y = lerp(-60, 60, i / (n - 1)); const k = clamp01((y + 14) / 52); const c = top.clone().lerp(bot, 1 - k);
      d[i * 4] = Math.round(c.r * 255); d[i * 4 + 1] = Math.round(c.g * 255); d[i * 4 + 2] = Math.round(c.b * 255); d[i * 4 + 3] = Math.round(255 * (1 - smooth(seg(y, 8, 40))) * 0.96); }
    const tx = new THREE.DataTexture(d, 1, n); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; tx.magFilter = THREE.LinearFilter; disposables.push(tx);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 120), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); sky.position.set(0, 0, -60); pins.add(sky); disposables.push(sky.geometry, sky.material); }

  const world = new THREE.Group(); scene.add(world);

  // ---------------- the wheel ----------------
  const wheel = new THREE.Group(); world.add(wheel); wheel.position.set(WX, CY, 0);
  add(wheel, geoOf(wheelVox(), { jitter: 0.02, scale: VS }));
  // cable spokes: 32 thin white cables from hub to rim (front and back planes converge on the hub)
  { const pts = []; for (let k = 0; k < 32; k++) { const th = k / 32 * TAU; for (const z of [1.3, -1.3]) pts.push(0, 0, z * 1.6, Math.cos(th) * (R_RIM - 0.6), Math.sin(th) * (R_RIM - 0.6), z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const m = new THREE.LineBasicMaterial({ color: '#f2f5fa', transparent: true, opacity: 0.85 });
    wheel.add(new THREE.LineSegments(g, m)); disposables.push(g, m); }

  // ---------------- capsules ----------------
  const caps = [];
  const frameG = geoOf(capsuleFrameVox(), { jitter: 0.015, scale: CS });
  const glassG = capsuleGlassGeo(); disposables.push(glassG);
  const glassM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: { uTint: { value: new THREE.Color('#8fc9ea') }, uEdge: { value: new THREE.Color('#f4fbff') }, uBase: { value: 0.16 }, uPow: { value: 2.2 }, uEdgeK: { value: 0.8 }, uFlash: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uTint; uniform vec3 uEdge; uniform float uBase; uniform float uPow; uniform float uEdgeK; uniform float uFlash; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); vec3 c = mix(uTint, uEdge, f);
        float spec = pow(max(dot(normalize(vN), normalize(vec3(-0.45, 0.7, 0.55))), 0.0), 40.0);
        gl_FragColor = vec4(c + spec * 0.8 + uFlash, uBase + uEdgeK * f + spec + uFlash * 0.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); disposables.push(glassM);
  const BRH = Math.round((CAPR - CH / 2 - R_RIM + 0.6) / CS / 2);   // half-length (CS voxels) so the arm spans rim -> pod
  const brV = new Vox();   // slim mounting arm from the rim out to the pod's spindle (built at CS)
  brV.box(0, -BRH, -1, 0, BRH, -1, STEEL); brV.box(0, -BRH, -2, 0, BRH, -2, STEEL_D);
  brV.box(-1, BRH - 1, -1, 1, BRH, -1, BELT);   // small spindle collar at the pod end
  const brG = geoOf(brV, { jitter: 0.02, scale: CS });
  for (let i = 0; i < NCAP; i++) {
    const g = new THREE.Group(); world.add(g);
    add(g, frameG);
    const gl = new THREE.Mesh(glassG, glassM); gl.renderOrder = 5; g.add(gl);
    const br = add(world, brG);   // bracket between rim and pod, placed radially in update
    caps.push({ g, br, i, base: PI / 2 + i / NCAP * TAU });   // i = 0 at the top
  }

  // ---------------- one-sided support: inclined A-frame behind the wheel + backstay cables ----------------
  const LEG = '#e4e9f2', LEG_D = '#9fabc0', LEG_DD = '#7f8ba2';   // slightly greyer so the A-frame reads against the pale sky
  function tube(v, A, B, r, col, colD) {   // voxel tube between two points (voxel coords)
    const n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) * 1.5);
    for (let i = 0; i <= n; i++) { const k = i / n; const cx = lerp(A[0], B[0], k), cy = lerp(A[1], B[1], k), cz = lerp(A[2], B[2], k);
      for (let x = -r - 1; x <= r + 1; x++) for (let y = -r - 1; y <= r + 1; y++) for (let z = -r - 1; z <= r + 1; z++) if (x * x + y * y + z * z <= r * r + 0.5)
        v.set(cx + x, cy + y, cz + z, (x + z) > r * 0.6 ? colD : col); }
  }
  { const v = new Vox(); const S = 0.5;   // support built at VS 0.5
    const hub = [WX / S, CY / S, -7 / S];
    tube(v, hub, [(WX - 26) / S, (GY + 3) / S, -32 / S], 3.4, LEG, LEG_D);
    tube(v, hub, [(WX - 4) / S, (GY + 3) / S, -40 / S], 3.4, LEG, LEG_D);
    // cross-tie between the legs partway down (reads as the 'A')
    { const A = [(WX - 26) / S, (GY + 3) / S, -32 / S], B = [(WX - 4) / S, (GY + 3) / S, -40 / S], k = 0.55;
      const P1 = hub.map((h, i) => lerp(h, A[i], k)), P2 = hub.map((h, i) => lerp(h, B[i], k)); tube(v, P1, P2, 1.5, LEG, LEG_D); }
    // spindle: from hub backwards to the A-frame apex
    tube(v, [WX / S, CY / S, -2 / S], hub, 3.2, LEG, LEG_D);
    const g = add(world, geoOf(v, { jitter: 0.02, scale: S })); g.renderOrder = 0;
    // backstay cables: apex -> anchors behind in the gardens
    const pts = []; for (const ax of [-30, -20]) pts.push(WX, CY, -7, WX + ax, GY + 3, -50);
    for (const ax of [-26, -16]) pts.push(WX, CY + 1.5, -7, WX + ax, GY + 3, -54);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const bm = new THREE.LineBasicMaterial({ color: '#e8edf5', transparent: true, opacity: 0.9 });
    world.add(new THREE.LineSegments(bg, bm)); disposables.push(bg, bm); }

  // ---------------- the Thames (front) + South Bank embankment + far bank with the Palace of Westminster / Elizabeth Tower (left) ----------------
  const RIVER = ['#3f86c4', '#3a7fbd', '#468ecb', '#3577b4'], RIVER_L = '#6fb0e0';
  const QUAY = '#cfc6b4', QUAY_D = '#a89e8c', QUAY_T = '#e2dccc', WALK = '#d8d2c4';
  const BANK_Z = 7;   // river starts in front of this z
  { const v = new Vox(); const S = 1;
    // south-bank embankment: stone wall facing the river, paved walkway on top
    for (let x = -90; x <= 90; x++) for (let z = -30; z <= BANK_Z; z++) {
      const top = GY + 3; v.set(x, top, z, ((x % 6) === 0) ? '#cfc9bb' : WALK);
      if (z === BANK_Z) for (let y = GY - 3; y < top; y++) v.set(x, y, z, (y === top - 1) ? QUAY_T : ((Math.floor((x + (top - y) * 3) / 5) % 2) ? QUAY : QUAY_D));
    }
    add(world, geoOf(v, { jitter: 0.025, scale: S }), { cast: false });
    // river: voxel water in front, slightly lower than the walkway
    const w = new Vox();
    for (let x = -90; x <= 90; x++) for (let z = BANK_Z + 1; z <= 60; z++) { const h = hash3(x, z, 3); let c = RIVER[Math.floor(h * 4)];
      if (h > 0.93 && (x + z) % 3 === 0) c = RIVER_L; w.set(x, GY - 1, z, c); }
    add(world, geoOf(w, { jitter: 0.02 }), { cast: false });
  }
  // ---------------- riders: little voxel tourists inside the capsules ----------------
  // Rider j (0-based) rides in capsule j % 32, slot floor(j / 32) (0..2). Capsule order: start at the boarding platform (bottom),
  // then alternate right/left around the wheel so the crowd fills evenly. Slot x-offsets keep 1 / 2 / 3 riders centred.
  const PS = 0.50;   // rider voxel size (7-voxel-tall riders incl. hair; sized so riders read as people at phone size while staying inside the pods)
  // Bit-reversal order starting at the bottom capsule (16): early riders land all around the ring
  // (bottom, top, quarters) instead of climbing only from the boarding platform, so a mid-count frame
  // already shows people in capsules around the whole London Eye.
  const brev5 = (i) => { let r = 0; for (let b = 0; b < 5; b++) if (i & (1 << b)) r |= 1 << (4 - b); return r; };
  const capOrder = Array.from({ length: NCAP }, (_, j) => (brev5(j) + 16) % NCAP);
  const rankOf = []; capOrder.forEach((c, r) => { rankOf[c] = r; });
  const NVAR = 10;
  const riderGeo = [], cheerGeo = [];
  for (let k = 0; k < NVAR; k++) { riderGeo.push(geoOf(riderVox(k, false), { jitter: 0.02, scale: PS, center: [0, 0, 0] })); cheerGeo.push(geoOf(riderVox(k, true), { jitter: 0.02, scale: PS, center: [0, 0, 0] })); }
  const riders = [];
  for (let j = 0; j < NV; j++) {
    const slot = Math.floor(j / NCAP), cap = capOrder[j % NCAP], variant = (j * 7 + slot * 3) % NVAR;
    // appear when the shown count reaches j + 1 (or spread over the count if the guess exceeds the drawn cap)
    const cj = Math.max(j + 1, to * (j + 1) / Math.max(1, NV));
    const e = delta ? clamp01((cj - 0.5 - from) / (to - from)) : 1;
    const tA = delta ? c0 + (1 - (1 - e) ** (1 / 3)) * (c1 - c0) : c0;
    riders.push({ j, slot, cap, variant, tA });
  }
  const slotX = (slot, n) => (n <= 1 ? 0 : n === 2 ? (slot === 0 ? -1.0 : 1.0) : (slot - 1) * 1.35);
  const riderMeshes = riderGeo.map((g) => { const m = new THREE.InstancedMesh(g.solid, mat, Math.max(1, NV)); m.castShadow = true; m.count = 0; m.frustumCulled = false; world.add(m); return m; });
  const cheerMeshes = cheerGeo.map((g) => { const m = new THREE.InstancedMesh(g.solid, mat, Math.max(1, NV)); m.castShadow = true; m.count = 0; m.frustumCulled = false; world.add(m); return m; });
  const dummy = new THREE.Object3D();
  const perCap = new Array(NCAP).fill(0); riders.forEach((r) => { perCap[r.cap]++; });
  // ---------------- Palace of Westminster + Elizabeth Tower (Big Ben), far bank, upper left behind the wheel ----------------
  const STONE = '#d9c08a', STONE_D = '#b89c68', STONE_L = '#e8d4a4', ROOFG = '#4f6b62', ROOFG_D = '#3c544c', CLOCK = '#f6f1de', CLOCKR = '#2b2b33', WIN = '#5a4a3a';
  const bgFar = new THREE.Group(); pins.add(bgFar);
  {
    const v = new Vox();
    // Palace: long gothic block with rows of windows and pinnacles
    v.box(-70, -30, 0, -36, -16, 4, STONE);
    for (let x = -69; x <= -37; x++) for (let y = -29; y <= -17; y++) if ((x + 70) % 3 === 1 && (y + 30) % 4 !== 0) v.set(x, y, 5, WIN);
    v.box(-71, -15, -1, -35, -14, 5, STONE_L);   // parapet
    for (let x = -70; x <= -36; x += 4) { v.box(x, -13, 2, x, -11, 2, STONE_L); v.set(x, -10, 2, STONE_D); }
    v.box(-70, -30, 5, -36, -30, 5, STONE_D);
    // Elizabeth Tower: square shaft, clock stage, belfry, spire
    const tx = -33;
    v.box(tx - 4, -30, 0, tx + 4, 2, 7, STONE);
    for (let y = -27; y <= -2; y += 5) for (const dx of [-2, 1]) v.box(tx + dx, y, 8, tx + dx, y + 2, 8, WIN);
    for (const dx of [-4, 4]) v.box(tx + dx, -30, 0, tx + dx, 2, 7, STONE_D);
    v.box(tx - 5, 3, -1, tx + 5, 12, 8, STONE_L);   // clock stage
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const r = Math.hypot(x, y); if (r <= 4.2) v.set(tx + x, 7 + y, 9, r > 3.3 ? '#2d3a4a' : CLOCK); }
    v.box(tx, 7, 10, tx, 10, 10, CLOCKR); v.box(tx, 7, 10, tx + 2, 7, 10, CLOCKR);   // hands (~12:00 and 3)
    v.box(tx - 4, 13, 0, tx + 4, 17, 7, STONE);   // belfry
    for (const dx of [-2, 1]) v.box(tx + dx, 14, 8, tx + dx, 16, 8, WIN);
    for (let y = 18; y <= 28; y++) { const w = Math.max(0, Math.round(4 - (y - 18) * 0.38)); v.box(tx - w, y, 3 - w, tx + w, y, 3 + w, y > 24 ? ROOFG_D : ROOFG); }
    v.set(tx, 29, 3, '#e8c55a'); v.set(tx, 30, 3, '#e8c55a');
    const g = add(bgFar, geoOf(v, { jitter: 0.025, scale: 0.62 }), { cast: false, recv: false });
    g.position.set(-12, 24, -40);   // shifted left so the left-hand capsules don't cover the Elizabeth Tower clock
  }
  // ---------------- details on the South Bank: Jubilee Gardens lawn behind the embankment, plane trees, lamp posts, the boarding platform ----------------
  { const v = new Vox();
    // lawn strip behind the paved walkway
    for (let x = -90; x <= 90; x++) for (let z = -30; z <= -14; z++) { const h = hash3(x, z, 8); v.set(x, GY + 3, z, h > 0.8 ? '#6fbf4e' : h < 0.25 ? '#5aa842' : '#64b348'); }
    // plane trees (London planes: mottled trunk, rounded crown)
    const tree = (tx, tz, hgt) => { for (let y = 0; y < hgt * 0.45; y++) v.set(tx, GY + 4 + y, tz, y % 3 === 0 ? '#9a8a6a' : '#7d7058');
      const cy = GY + 4 + hgt * 0.45 + 3, R = hgt * 0.42;
      for (let x = -6; x <= 6; x++) for (let y = -5; y <= 6; y++) for (let z = -5; z <= 5; z++) { const q = (x / R) ** 2 + (y / (R * 0.85)) ** 2 + (z / R) ** 2; if (q > 1 + hash3(x + tx, y, z) * 0.2) continue;
        v.set(tx + x, cy + y, tz + z, (y > 1 && x < 1) ? '#5fb347' : (y < -2 ? '#3f8a36' : '#4f9e3d')); } };
    tree(-40, -22, 15); tree(36, -23, 16);   // one plane tree on the right, fully inside the phone stage (the old ones at 47/64 were cut to slivers at the right edge)
    // lamp posts along the embankment
    for (const lx of [-58, -30, 30, 60]) { for (let y = 0; y < 11; y++) v.set(lx, GY + 4 + y, 3, '#2e3442'); v.box(lx - 1, GY + 15, 2, lx + 1, GY + 16, 4, '#ffe7a8', true); }
    add(world, geoOf(v, { jitter: 0.025 }), { cast: true });
  }
  // ---------------- details: Thames clipper boat, clouds, gulls ----------------
  const clouds = [];
  function cloudVox(seed) { const v = new Vox(); for (const [cx, cy, r] of [[0, 0, 4], [-5, -1, 3], [5, -1, 3.2], [2, 2, 3]]) for (let x = -9; x <= 9; x++) for (let y = -4; y <= 6; y++) if (Math.hypot(x - cx, (y - cy) * 1.2) < r + hash3(x, y, seed) * 0.6 && y >= -3) v.set(x, y, 0, y < -1 ? '#dfe8f6' : '#ffffff'); return v; }
  for (const [x, y, sc, sp] of [[30, 24, 0.75, 0.9], [-40, 4, 0.55, 0.6], [58, -8, 0.5, 0.7]]) { const c = add(pins, geoOf(cloudVox(Math.round(x)), { jitter: 0.02 }), { cast: false, recv: false }); c.position.set(x, y, -30); c.scale.setScalar(sc); clouds.push({ c, x, sp }); }
  const boat = new THREE.Group(); world.add(boat);
  { const v = new Vox();
    // hull: red lower, white upper, pointed bow (+x)
    for (let x = -11; x <= 11; x++) { const w = x > 6 ? Math.max(1, 4 - (x - 6)) : 4; for (let z = -w; z <= w; z++) { v.set(x, 0, z, '#b8262c'); v.set(x, 1, z, '#e9edf3'); } }
    for (let x = -9; x <= 6; x++) { const w = 3; for (let z = -w; z <= w; z++) v.set(x, 2, z, '#f4f6fa'); for (let z = -w; z <= w; z += 2 * w) for (let xx = x; xx <= x; xx++) if ((x + 9) % 2 === 0) v.set(x, 2, z, '#3a6ea8'); }
    v.box(-8, 3, -2, 3, 4, 2, '#f4f6fa'); for (let x = -7; x <= 2; x += 2) { v.set(x, 3, 3, '#2c4f7a'); v.set(x, 3, -3, '#2c4f7a'); }
    v.box(-2, 5, -1, 1, 5, 1, '#e9edf3'); v.set(0, 6, 0, '#d8dde6');
    add(boat, geoOf(v, { jitter: 0.02, scale: 0.8 }));
  }
  function gullVox() { const v = new Vox(); v.box(-1, 0, 0, 1, 0, 0, '#ffffff'); v.set(-2, 1, 0, '#e8ecf4'); v.set(2, 1, 0, '#e8ecf4'); v.set(1, 0, 1, '#ffffff'); return v; }
  const gullG = geoOf(gullVox(), { jitter: 0, scale: 0.6 });
  const gulls = [[-30, 14, 0], [34, 9, 1.3], [22, 20, 2.1]].map(([x, y, ph]) => { const g = add(pins, gullG, { cast: false, recv: false }); return { g, x, y, ph }; });

  // lights: warm sun from upper left, cool sky fill, rim from behind
  scene.add(new THREE.HemisphereLight('#dceeff', '#6a7a8a', 0.9));
  const key = new THREE.DirectionalLight('#fff1d8', 2.4); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 500 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3;
  key.position.set(-60, 80, 70); key.target.position.set(0, -10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#a8c8ff', 0.9); rim.position.set(50, 40, -70); scene.add(rim);

  // ---------------- payoff: sun glint running around the capsule ring + gold/white sparkle burst ----------------
  const pxPerUnit = CH_ / (2 * halfH);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const dx = Math.abs(x - m / 2 + 0.5) / (m / 2), dy = Math.abs(y - m / 2 + 0.5) / (m / 2);
      const star = Math.max(0, 1 - (dx ** 0.6 + dy ** 0.6)) ** 0.6 + Math.max(0, 1 - Math.hypot(dx, dy) * 2.2) * 0.6; const st = Math.min(1, star); const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * st); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const glints = [];   // one additive glint sprite per capsule, swept around the ring at the guess
  const glintM = new THREE.SpriteMaterial({ map: sprTex, color: '#ffc21a', transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }); disposables.push(glintM);
  for (let i = 0; i < NCAP; i++) { const sp = new THREE.Sprite(glintM.clone()); sp.scale.setScalar(5.5); sp.renderOrder = 20; ov.add(sp); disposables.push(sp.material); glints.push(sp); }
  // soft gold halo behind each glint so the sweeping sun glint reads on the pale daytime sky (additive white washes out on light blue)
  const haloTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.6; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(haloTex);
  const haloM = new THREE.SpriteMaterial({ map: haloTex, color: '#ffb300', transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }); disposables.push(haloM);
  const halos = [];
  for (let i = 0; i < NCAP; i++) { const sp = new THREE.Sprite(haloM.clone()); sp.renderOrder = 19; ov.add(sp); disposables.push(sp.material); halos.push(sp); }
  const NS = lite ? 10 : 16; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3));
  const sm = new THREE.PointsMaterial({ size: 3.2 * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const sparks = new THREE.Points(sg, sm); sparks.frustumCulled = false; sparks.renderOrder = 21; ov.add(sparks); disposables.push(sg, sm);
  const SCOL = ['#ffe27a', '#fff1b8', '#ffd23a', '#ffe9a0', '#fff6d0'];
  const sD = Array.from({ length: NS }, (_, i) => ({ a: TAU * hash3(i, 1, 17), sp: 24 + hash3(i, 2, 17) * 22, ph: hash3(i, 3, 17), c: new THREE.Color(SCOL[i % 5]) }));
  { const ca = sg.attributes.color; sD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH_, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH_); gt.updateGtaoMaterial({ radius: 1.1, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const wheelA = (t) => -SPIN * t;   // clockwise from the front
  function update(t) {
    const cnt = t >= c1 ? to : Math.floor(cntAt(t) + 1e-9);
    const ts = t - c1;
    const th = wheelA(t); wheel.rotation.z = th;
    const capPos = [];
    for (const c of caps) { const a = c.base + th; const cx = Math.cos(a), sx = Math.sin(a);
      c.g.position.set(WX + cx * CAPR, CY + sx * CAPR, 0); capPos[c.i] = [WX + cx * CAPR, CY + sx * CAPR];
      c.br.position.set(WX + cx * ((R_RIM + CAPR - CH / 2) / 2), CY + sx * ((R_RIM + CAPR - CH / 2) / 2), 0); c.br.rotation.z = a - PI / 2; }
    // ambient motion: boat crosses the Thames left->right, clouds drift, gulls flap
    boat.position.set(-52 + 25 * t, GY - 0.4 + Math.sin(t * 2.2) * 0.2, BANK_Z + 3.5); boat.rotation.z = Math.sin(t * 2.2) * 0.02;
    clouds.forEach(({ c, x, sp }) => { c.position.x = x + t * sp; });
    gulls.forEach(({ g, x, y, ph }) => { g.position.set(x + t * 2.2, y + Math.sin(t * 1.7 + ph) * 1.2, -20); const f = Math.sin(t * 9 + ph); g.scale.y = 1 - 0.35 * Math.abs(f); });
    // riders
    const cheer = t >= tJ + 0.04;
    const counts = new Array(NVAR).fill(0), ccounts = new Array(NVAR).fill(0);
    for (const r of riders) {
      const k = (t - r.tA) / 0.28; if (k <= 0) continue;
      const pop = easeOutBack(clamp01(k));
      const [px, py] = capPos[r.cap];
      const n = perCap[r.cap];
      const hop = t >= tJ ? Math.max(0, Math.sin((t - tJ) * 9 - r.j * 0.35)) * 0.55 * Math.exp(-(t - tJ) * 1.1) : 0;   // joyful hop at the guess
      const idle = Math.sin(t * 3 + r.j * 1.7) * 0.06;
      dummy.position.set(px + slotX(r.slot, n) + (n === 3 && r.slot === 1 ? 0 : 0), py - CH / 2 + 0.55 + hop + idle + (1 - clamp01(k)) * 1.2, 0.6);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(0.001, pop)); dummy.updateMatrix();
      const arr = cheer ? cheerMeshes : riderMeshes, cc = cheer ? ccounts : counts;
      arr[r.variant].setMatrixAt(cc[r.variant]++, dummy.matrix);
    }
    riderMeshes.forEach((m, i) => { m.count = counts[i]; m.instanceMatrix.needsUpdate = true; });
    cheerMeshes.forEach((m, i) => { m.count = ccounts[i]; m.instanceMatrix.needsUpdate = true; });
    // payoff glint: a sun glint sweeps clockwise around the capsule ring starting at the top, just as the count lands
    { const gs = t - tJ; const sweep = gs / 0.75;   // 0..1 around the ring
      glints.forEach((sp, i) => { const c = caps[i]; const a = c.base + th; const cx = Math.cos(a), sx = Math.sin(a);
        sp.position.set(WX + cx * CAPR - CL * 0.26, CY + sx * CAPR + CH * 0.26, CD + 1);
        // clockwise distance from top: capsule i index order... compute angular distance clockwise from top
        const ang = ((PI / 2 - a) % TAU + TAU) % TAU; const frac = ang / TAU;
        const dd = Math.abs(sweep - frac); const d = Math.min(dd, 1 - dd); const k = gs > 0 && gs < 0.78 ? Math.max(0, 1 - d / 0.045) ** 0.85 * (1 - smooth(seg(gs, 0.48, 0.78))) : 0;
        sp.material.opacity = 0.95 * k; sp.scale.setScalar(2.6 + 4.6 * k); sp.visible = k > 0.02;
        const hl = halos[i]; hl.position.copy(sp.position); hl.material.opacity = 0.55 * k; hl.scale.setScalar(6 + 9 * k); hl.visible = k > 0.02; }); }
    { const sa = sg.attributes.position; const f = clamp01((t - tJ) / 0.95); const on = t > tJ && f < 1;
      // twinkles: gold sparkles on the outer glass of every other capsule, each popping just as the clockwise glint sweep passes it
      sD.forEach((p, i) => { const c = caps[(i * 2) % NCAP]; const a = c.base + th;
        const ang = ((PI / 2 - a) % TAU + TAU) % TAU; const dly = ang / TAU * 0.55;
        const lt = (t - tJ - dly) / 0.42; const k = lt > 0 && lt < 1 ? Math.sin(PI * lt) : 0;
        const rr = CAPR + 1.6; sa.setXYZ(i, on && k > 0 ? WX + Math.cos(a) * rr - 1.4 : -9999, on && k > 0 ? CY + Math.sin(a) * rr + 1.2 : -9999, 40); p.k = k; });
      { const ca = sg.attributes.color; sD.forEach((p, i) => { const k = p.k || 0; ca.setXYZ(i, p.c.r * k, p.c.g * k, p.c.b * k); }); ca.needsUpdate = true; }
      sa.needsUpdate = true; sm.opacity = on ? 1 : 0; }
    return { count: Math.min(hi, Math.max(lo, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.autoClear = false; renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
