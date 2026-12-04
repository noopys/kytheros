// Dec 1 (Kytheros Day 22) Q4: "How many Ford Model Ts were built, to the nearest million?" (unit million cars)
// Dusk at the Highland Park plant: the lit brick factory with its glowing FORD sign and smoking stack. Black Model Ts (brass radiator,
// brass lamps, tall canvas top, spoked wooden wheels, drivers in flat caps) roll in from the left one per count tick and brake into two
// neat lanes, nose-dipping, kicking dust, lamps flaring on. Count UP from 0 (million cars) to the guess; only the number of cars drawn is
// capped (MAXCARS, a build cap unrelated to the answer), the counter always runs to the real guess. The real answer is never used.
import { Vox, hash3 } from './voxel.js';
import { rig, seg, smooth, clamp01, lerp } from './n27-rig.js';

export const UNIT = 'MILLION CARS';
export const UNIT1 = 'MILLION CAR';

const D = 3.45, OUT0 = 3.12;
const CS = 0.72;                 // car voxel size
const FS = 0.78;                 // factory voxel size
const MAXCARS = 8, DUR = 1.2, X0 = -80, SPACING = 26.2;
const LANE_Z = [20, -16];
const TICK_LEAD = 0.45;

const BLK = '#2b303c', BLKH = '#4b5368', BLKD = '#171a22', BRASS = '#e0a840', BRASSL = '#ffd878', BRASSD = '#a8742a';
const TAN = '#cfa264', TIRE = '#1b1c22', SEAT = '#7a432a', GLASS = '#b9dcf0';

// ---------------------------------------------------------------- Model T
function bodyV() {
  const v = new Vox();
  v.box(-15, 3, -3, 14, 4, 3, BLKD);                                   // frame rails
  v.box(8, 3, -5, 10, 4, 5, BLKD); v.box(-10, 3, -5, -8, 4, 5, BLKD);  // axles
  v.box(-8, 5, -7, 9, 5, 7, BLKD);                                     // running boards
  for (const cx of [9, -9]) for (const s of [-1, 1]) for (let dx = -7; dx <= 7; dx++) {   // fenders
    const yt = Math.round(4.5 + Math.sqrt(Math.max(3, 47 - dx * dx)));
    v.box(cx + dx, yt, s * 4, cx + dx, yt, s * 7, BLK);
    if (Math.abs(dx) >= 6) v.box(cx + dx, yt - 1, s * 4, cx + dx, yt - 1, s * 7, BLKH);
    v.box(cx + dx, yt + 1, s * 6, cx + dx, yt + 1, s * 7, BLKH);       // rolled edge
  }
  v.box(-10, 6, -5, 4, 10, 5, BLK);                                    // cowl + doors
  v.box(-10, 11, 5, 4, 11, 5, BLKH); v.box(-10, 11, -5, 4, 11, -5, BLKH);
  v.box(-16, 6, -5, -11, 10, 5, BLK);                                  // rear deck
  v.box(-16, 11, 5, -11, 11, 5, BLKH); v.box(-16, 11, -5, -11, 11, -5, BLKH);
  for (const s of [-1, 1]) {                                           // door seams + handles
    for (const x of [-6, -1, 3]) v.line([x, 7, s * 5], [x, 10, s * 5], BLKD);
    v.set(-4, 9, s * 5, BRASS); v.set(1, 9, s * 5, BRASS);
    v.line([-9, 8, s * 5], [2, 8, s * 5], BLKD);
  }
  v.box(-5, 11, -4, 1, 11, 4, SEAT); v.box(-6, 12, -4, -5, 15, 4, SEAT);          // front bench
  v.box(-14, 11, -4, -8, 11, 4, SEAT); v.box(-15, 12, -4, -14, 15, 4, SEAT);       // rear bench
  v.box(5, 7, -3, 15, 11, 3, BLK); v.box(5, 12, -2, 15, 12, 2, BLKH);              // hood
  for (const s of [-1, 1]) for (const x of [7, 9, 11, 13, 15]) v.line([x, 8, s * 3], [x, 10, s * 3], BLKD);
  v.box(16, 6, -3, 17, 11, 3, BRASS); v.box(16, 12, -3, 17, 12, 3, BRASSL);        // radiator shell
  v.box(16, 7, -3, 16, 10, -3, BRASSD); v.box(16, 7, 3, 16, 10, 3, BRASSD);
  v.box(18, 7, -2, 18, 11, 2, '#8a5d26'); for (let z = -2; z <= 2; z++) for (let y = 7; y <= 11; y++) if ((z + y) % 2 === 0) v.set(18, y, z, '#c98c36');
  v.set(16, 13, 0, BRASSL); v.set(16, 14, 0, BRASS);                               // radiator cap
  v.set(18, 5, 0, BRASS); v.set(19, 5, 0, BRASSD);                                 // hand crank
  for (const s of [-1, 1]) {                                                        // brass headlamps
    v.box(12, 12, s * 5, 14, 14, s * 6, BRASS); v.box(12, 15, s * 5, 14, 15, s * 6, BRASSL);
    v.box(15, 12, s * 5, 15, 14, s * 6, '#fff0b8', true); v.box(11, 11, s * 5, 11, 11, s * 6, BRASSD);
  }
  for (let y = 12; y <= 19; y++) {                                                  // raked windshield
    const x = Math.round(5 - (y - 12) * 0.33);
    for (const s of [-1, 1]) v.set(x, y, s * 4, BLKH);
    for (let z = -3; z <= 3; z++) if (y > 12 && y < 19) v.set(x, y, z, GLASS);
  }
  v.box(2, 19, -5, 6, 20, 5, BLK); v.box(-15, 20, -5, 1, 20, 5, BLK);              // canvas top
  v.box(-14, 21, -4, 1, 21, 4, BLKH); v.box(3, 21, -3, 5, 21, 3, BLKH);
  for (const s of [-1, 1]) for (const x of [-14, -6, 2]) v.line([x, 12, s * 5], [x, 19, s * 5], BLKD);
  v.box(-16, 13, -5, -16, 19, 5, BLKD); v.box(-16, 15, -3, -16, 18, 3, GLASS);     // rear curtain + window
  v.box(-17, 7, -2, -17, 8, 2, '#f0eadc');                                          // plate
  for (const s of [-1, 1]) v.set(-17, 9, s * 3, '#ff4a3a', true);                    // tail lamps
  v.set(3, 17, 5, BRASS); v.set(3, 17, -5, BRASS);                                   // side lamps
  return v;
}
function peopleV(k) {
  const COAT = ['#6a4a2e', '#3c5a46', '#5a3a4a', '#44506e', '#7a5a34'][k % 5], CAP = ['#d8cbb0', '#3a3a44', '#8a3a30', '#52623a', '#c9a24a'][k % 5];
  const HAT = ['#f0e4d0', '#2a2830', '#a85a7a', '#e0c070', '#6a8a9a'][(k + 2) % 5];
  const SKIN = ['#e8b88e', '#c98f66', '#f1c9a5', '#a06d48', '#dcaa80'][k % 5];
  const v = new Vox();
  // driver (flat cap), hands on the wheel
  v.box(-3, 11, -3, 0, 15, 1, COAT); v.box(-2, 16, -2, 0, 18, 0, SKIN); v.box(-3, 19, -3, 1, 19, 1, CAP); v.box(-3, 18, -3, 1, 18, -3, CAP); v.box(1, 19, -2, 2, 19, 0, CAP);
  v.set(0, 17, 1, '#2a1a12'); v.line([0, 14, 2], [3, 14, 2], COAT); v.set(3, 14, 2, SKIN);
  v.line([4, 11, 0], [2, 16, 0], BLKD); v.box(1, 16, -2, 3, 16, 2, BRASSD);       // column + wheel
  // rear passenger (big hat)
  v.box(-11, 11, -3, -8, 14, 1, ['#8a4a5a', '#4a6a8a', '#7a8a4a', '#8a6a3a', '#5a4a7a'][k % 5]); v.box(-10, 15, -2, -8, 17, 0, SKIN);
  v.box(-12, 18, -3, -7, 18, 1, HAT); v.box(-11, 19, -2, -8, 20, 0, HAT); v.set(-10, 19, 1, '#d9423a');
  return v;
}
function wheelV() {                                  // double resolution (voxel = CS/2) so the spinning wheel stays round
  const v = new Vox();
  for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) {
    const r = Math.hypot(x, y);
    if (r >= 7.3 && r <= 9.2) v.box(x, y, -2, x, y, 2, TIRE);
    else if (r >= 6.2 && r < 7.3) v.box(x, y, -1, x, y, 1, '#a09078');
  }
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; for (const dz of [-1, 0, 1]) v.line([0, 0, dz], [Math.cos(a) * 6.4, Math.sin(a) * 6.4, dz], TAN); }
  v.box(-2, -2, -2, 2, 2, 2, BRASS); v.box(-1, -1, 3, 1, 1, 3, BRASSL);
  return v;
}

// ---------------------------------------------------------------- the world
function groundV() {
  const v = new Vox();
  for (let x = -110; x <= 110; x++) for (let z = -70; z <= 90; z++) {
    const n = hash3(x, 0, z);
    const lane = Math.abs(z - 20) < 9 || Math.abs(z + 16) < 9;
    const c = lane ? ['#b49a74', '#bda27a', '#a98f6a', '#c2a87f'][Math.floor(n * 4)] : ['#7c7058', '#867a60', '#726650'][Math.floor(n * 3)];
    const stone = (x + (z >> 1 & 1) * 2) % 4 === 0 || z % 3 === 0;                                          // cobble joints
    v.set(x, -1, z, stone && lane ? '#96805f' : c); if (z === 90 || x === -110 || x === 110) v.set(x, -2, z, '#5a4e3c');
  }
  for (const zc of [20, -16]) for (let x = -110; x <= 110; x++) if (hash3(x, 5, zc) > 0.82) v.set(x, -1, zc + (hash3(x, 6, zc) > 0.5 ? 2 : -3), '#8a7048');   // worn wheel ruts
  return v;
}
const FONT = { F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'] };
function factoryV() {
  const v = new Vox(), X0F = -66, X1F = 62, H = 31;
  for (let x = X0F; x <= X1F; x++) for (let y = 0; y <= H; y++) {
    const n = hash3(x, y, 3), bay = ((x - X0F) % 8 + 8) % 8, floorY = y % 10;
    let c = n > 0.66 ? '#8c4838' : n > 0.33 ? '#7d4034' : '#733a30', glow = false;
    if (bay === 0) c = n > 0.5 ? '#9a5a46' : '#8a4e3e';                                                       // pilasters
    else if (y >= 2 && y < 30 && floorY >= 3 && floorY <= 8 && bay >= 2 && bay <= 6) {                       // big paned windows
      if (bay === 4 || floorY === 6) c = '#2c1d1c';
      else { const lit = hash3(Math.floor((x - X0F) / 8), Math.floor(y / 10), 9) > 0.1; c = lit ? (hash3(x, y, 1) > 0.5 ? '#ffd27a' : '#ffbd58') : '#27304e'; glow = lit; }
    } else if (floorY === 9) c = '#5e3029';
    v.set(x, y, 0, c, glow);
    if (x === X0F || x === X1F || y === H) for (let z = -1; z >= -6; z--) v.set(x, y, z, '#5a2d26');
  }
  for (let x = X0F - 1; x <= X1F + 1; x++) { v.box(x, H + 1, -1, x, H + 2, 1, '#4e2822'); v.set(x, H + 3, 1, '#6a3a30'); }
  // lit FORD sign on the roof
  let ox = -34;
  for (const ch of 'FORD') { FONT[ch].forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) v.set(ox + c * 2 + dx, H + 20 - r * 2 + dy, 2, '#fff8e0', true); })); ox += 14; }
  v.box(-36, H + 6, 1, 20, H + 6, 1, '#3a2a28'); for (const x of [-34, -6, 18]) v.box(x, H + 3, 0, x, H + 6, 0, '#3a2a28');
  v.box(-37, H + 7, 1, 21, H + 22, 1, '#34252a');                                                            // sign backing
  // sawtooth skylights to the right
  for (let x = 26; x <= 56; x++) { const k = (x - 26) % 10; for (let y = H + 3; y <= H + 3 + k * 0.6; y++) v.set(x, Math.round(y), 0, y > H + 4 ? '#ffd890' : '#4a3a38', y > H + 4 && k > 1); }
  return v;
}
function stackV() {                                              // tall brick smokestack
  const v = new Vox();
  for (let y = 0; y <= 74; y++) { const w = Math.round(5 - y * 0.03); for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) if (Math.hypot(x, z) <= w + 0.3) v.set(x, y, z, hash3(x, y, z) > 0.5 ? '#80402f' : '#6e362a'); }
  v.box(-4, 70, -4, 4, 72, 4, '#d9c8b0'); v.box(-4, 73, -4, 4, 74, 4, '#4a2a22');
  return v;
}
function towerV() {                                              // water tower on stilts
  const v = new Vox();
  for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) v.line([x, 0, z], [x * 0.8, 24, z * 0.8], '#3a2c28');
  for (let y = 24; y <= 38; y++) for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const r = Math.hypot(x, z); if (r <= 8 && (r >= 6.4 || y === 24 || y === 38)) v.set(x, y, z, (x + y) % 5 === 0 ? '#4e3a30' : '#6a5242'); }
  for (let y = 39; y <= 46; y++) { const r = 8 - (y - 38); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.hypot(x, z) <= r && Math.hypot(x, z) >= r - 1) v.set(x, y, z, '#5a3a30'); }
  return v;
}
function lampV() {
  const v = new Vox();
  v.box(0, 0, 0, 0, 20, 0, '#1c1a1e'); v.box(-1, 0, -1, 1, 1, 1, '#2a2630'); v.box(-1, 21, -1, 1, 21, 1, '#2a2630'); v.box(-2, 22, -2, 2, 25, 2, '#ffe2a0', true); v.box(-3, 26, -3, 3, 26, 3, '#1c1a1e'); v.set(0, 27, 0, '#1c1a1e');
  return v;
}

// ---------------------------------------------------------------- scene
export function createScene({ canvas, W, H, from = 0, to = 15, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const R = rig({ canvas, W, H, lite, VW: 112, exposure: 1.05, envI: 0.4, ao: 0.35 }); const { THREE, scene } = R;
  const N = Math.max(1, Math.min(MAXCARS, to - from || 1));
  const rows = Math.ceil(N / 2);
  const ZB = [0, 1.7, 1.38, 1.14, 0.93][rows], LZ = N === 1 ? [4, -16] : LANE_Z;

  // count timeline: car i rolls in at launch[i]; the count passes its share (i + 0.5)/N once the car is well into the frame
  const launch = Array.from({ length: N }, (_, i) => 0.15 + i * (N > 1 ? Math.min(0.21, 1.45 / (N - 1)) : 0));
  const tick = launch.map((l) => l + TICK_LEAD), tEnd = Math.max(tick[N - 1] + 0.3, 1.5);
  const share = (t) => {                                   // 0..1, piecewise linear through the ticks, exactly 1 from tEnd
    if (t >= tEnd) return 1; if (t <= 0) return 0;
    if (t < tick[0]) return 0.5 / N * smooth(t / tick[0]);
    for (let i = 0; i < N - 1; i++) if (t < tick[i + 1]) return (i + 0.5 + (t - tick[i]) / (tick[i + 1] - tick[i])) / N;
    return (N - 0.5 + 0.5 * smooth((t - tick[N - 1]) / (tEnd - tick[N - 1]))) / N;
  };
  const slot = (i) => ({ lane: i % 2, x: SPACING * (rows - 1) / 2 - SPACING * Math.floor(i / 2) });
  const arrive = launch.map((l) => l + DUR);
  const LAST = Math.max(...arrive);

  // world
  const ground = R.objOf(R.geoOf(groundV(), { scale: CS, jitter: 0.04, center: [0, 0, 0] }), false); ground.position.y = -0.5 * CS + 0.0; scene.add(ground);
  const fac = R.vobj(factoryV(), { scale: FS, jitter: 0.045, center: [0, 0, 0], sky: 0.3 }); fac.position.set(0, -0.2, -52); scene.add(fac);
  const stack = R.vobj(stackV(), { scale: FS, jitter: 0.04 }); stack.position.set(-47, 0, -49); scene.add(stack);
  const wt = R.vobj(towerV(), { scale: FS, jitter: 0.04 }); wt.position.set(46, 0, -58); scene.add(wt);
  const lamps = [-36, 38].map((x) => { const l = R.vobj(lampV(), { scale: 0.6, jitter: 0.03 }); l.position.set(x, 0, -31); scene.add(l); const g = R.glow('#ffcf80', 22, 0.38, scene); g.position.set(x, 16, -30); return g; });
  const sign = R.glow('#fff0c8', 60, 0.22, scene); sign.position.set(-6, 36 + 9, -50);

  // cars
  const bodyG = R.geoOf(bodyV(), { scale: CS, jitter: 0.05, sky: 0.25 }), wheelG = R.geoOf(wheelV(), { scale: CS / 2, jitter: 0.03 });
  const peopleGs = Array.from({ length: 5 }, (_, k) => R.geoOf(peopleV(k), { scale: CS, jitter: 0.04 }));
  const cars = Array.from({ length: N }, (_, i) => {
    const root = new THREE.Group(), carriage = new THREE.Group(); root.add(carriage); scene.add(root);
    const body = R.objOf(bodyG, true, R.glossMat); body.position.y = 0; carriage.add(body);
    const people = R.objOf(peopleGs[i % 5], true); carriage.add(people);
    const hubs = [-9, 9].map((cx) => [-1, 1].map((s) => { const hub = new THREE.Group(); hub.position.set(cx * CS, 4.6 * CS, s * 5.7 * CS); const w = R.objOf(wheelG, true); if (s < 0) w.rotation.y = Math.PI; hub.add(w); root.add(hub); return hub; })).flat();
    const beams = [-1, 1].map((s) => { const g = R.glow('#ffe7a8', 7, 0, scene); return g; });
    return { root, carriage, hubs, beams, people };
  });

  // dust + smoke
  const dustMat = new THREE.MeshBasicMaterial({ color: '#d8c39c', transparent: true, opacity: 0.62, depthWrite: false }); R.disposables.push(dustMat);
  const KP = lite ? 3 : 5; const dust = R.cubes(N * KP, 1, dustMat); const dm = new THREE.Object3D();
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#9aa0b4', roughness: 1, transparent: true, opacity: 0.7 }); R.disposables.push(smokeMat);
  const NS = lite ? 8 : 14; const smoke = R.cubes(NS, 1, smokeMat);
  const stackTop = new THREE.Vector3(-47, 75 * FS, -49);

  // lights: dusk sky fill, warm low key from front-left, cool rim from behind, warm factory spill
  scene.add(new THREE.HemisphereLight('#b4c0ff', '#5a4a40', 0.95));
  const key = R.keyLight('#ffd9a0', 2.0, [-40, 60, 55], 70); key.target.position.set(0, 4, 0);
  const rim = new THREE.DirectionalLight('#8fa6ff', 0.9); rim.position.set(30, 30, -60); scene.add(rim);
  const spill = new THREE.PointLight('#ffb866', 700, 120, 1.6); spill.position.set(0, 14, -34); scene.add(spill);
  const dir = new THREE.Vector3(0.02, 0.5, 1).normalize();

  // car kinematics (deterministic in t, safe to seek)
  const state = (i, t) => {
    const s = slot(i), u = clamp01((t - launch[i]) / DUR), e = 1 - (1 - u) * (1 - u);
    return { x: X0 + (s.x - X0) * e, z: LZ[s.lane], u, ts: t - arrive[i], moving: u > 0 && u < 1, d: s.x - X0 };
  };
  const dustPos = new Float32Array(3);

  function update(t) {
    const fr = share(t), count = fr >= 1 ? to : Math.min(to, Math.round(from + (to - from) * fr));
    for (let i = 0; i < N; i++) {
      const c = cars[i], st = state(i, t), car = c.root;
      const vis = t >= launch[i]; car.visible = vis; c.beams.forEach((b) => { b.visible = vis; });
      if (!vis) continue;
      car.position.set(st.x, 0, st.z);
      const brake = st.u < 1 ? -0.05 * smooth(seg(st.u, 0.0, 0.25)) * (0.4 + 0.6 * st.u) : 0;
      const ts = Math.max(0, st.ts);
      const rebound = st.u >= 1 ? -0.05 * Math.exp(-6 * ts) * Math.cos(14 * ts) : 0;
      const bump = st.moving ? Math.sin(t * 38 + i * 2) * 0.09 + Math.sin(t * 61 + i) * 0.04 : 0;
      c.carriage.rotation.z = brake + rebound; c.carriage.position.y = bump + (st.u >= 1 ? 0.18 * Math.exp(-7 * ts) * Math.sin(16 * ts) : 0);
      c.people.rotation.z = (st.u < 1 ? 0.05 * smooth(seg(st.u, 0.2, 0.7)) : 0.05 * Math.exp(-5 * ts) * Math.cos(11 * ts)) ; // heads nod forward
      const spin = -(st.x - X0) / (4.6 * CS); c.hubs.forEach((h) => { h.rotation.z = spin; });
      const glowK = smooth(seg(st.ts, -0.2, 0.25)) * (0.7 + 0.3 * Math.exp(-3 * ts) * Math.cos(9 * ts) ** 2);
      c.beams.forEach((b, k) => { b.position.set(st.x + 15.5 * CS, 13.5 * CS, st.z + (k ? 5.5 : -5.5) * CS); b.material.opacity = 0.55 * glowK; b.scale.setScalar(1 + 0.3 * glowK); });
      // dust: puffs left behind the rear wheels while braking
      for (let j = 0; j < KP; j++) {
        const te = launch[i] + 0.12 + (DUR - 0.12) * (j / (KP - 1)) * 0.98, age = (t - te) / 0.8, idx = i * KP + j, x = state(i, te).x;
        if (age < 0 || age > 1) { dm.position.set(0, -50, 0); dm.scale.setScalar(0.0001); }
        else { dm.position.set(x - 11 * CS - age * 3 - 1, 1.0 + age * 3.4 + hash3(i, j, 1) * 0.8, st.z + (hash3(i, j, 2) - 0.5) * 7); dm.scale.setScalar((1.5 + hash3(i, j, 3) * 1.6) * Math.sin(Math.PI * Math.sqrt(age)) * (1 + age)); dm.rotation.set(age * 2, hash3(i, j, 4) * 6, age * 3); }
        dm.updateMatrix(); dust.setMatrixAt(idx, dm.matrix);
      }
    }
    dust.count = N * KP; dust.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < NS; k++) {                                       // smoke columns drifting right
      const age = ((t * 0.28 + k / NS) % 1), ph = hash3(k, 7, 7);
      dm.position.set(stackTop.x + age * 26 + (ph - 0.5) * 3, stackTop.y + age * 24, stackTop.z + (ph - 0.5) * 3); dm.scale.setScalar((2.2 + age * 5) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, age * 1.4 + 0.1)))); dm.rotation.set(k, age * 2, 0);
      dm.updateMatrix(); smoke.setMatrixAt(k, dm.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
    lamps.forEach((g, k) => { g.material.opacity = 0.34 + 0.04 * Math.sin(t * 9 + k * 2); });
    const fl = t > LAST ? Math.exp(-3 * (t - LAST)) : 0;
    sign.material.opacity = 0.2 + 0.05 * Math.sin(t * 5) + 0.26 * fl; sign.scale.setScalar(1 + 0.1 * fl);
    // camera: wide dusk shot with a slow push-in
    const ps = smooth(seg(t, 0, D));
    R.look(0, (rows < 3 ? 16 : 20) - 1.5 * ps, -10, lerp(ZB, ZB * 1.05, ps), dir);
    const ts = t - LAST;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
