// Nov 27 (Kytheros Day 18) Q1: "How many US states have an AI data center that cost $10 billion or more, per Epoch AI?"
// Night drive past a hyperscale AI campus, side view, world scrolling left to right. Every count tick powers up the next
// data hall: its glass ops wall reveals rows of server racks with blinking LEDs, the roof light bar and chiller fans spin up,
// the backup generator row coughs exhaust, a surge runs down the high-voltage line and the hall's state sign lights.
// Fence with barbed wire, gensets + fuel tanks, substation transformers, lattice pylons, light poles, parked cars, pines.
// Count UP from 0 to the guess (states). The answer is never used.
import { Vox, hash3 } from './voxel.js';
import { pine } from './models.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';
import { pixText, textWidth } from './n27-font.js';

export const UNIT = 'STATES';
export const UNIT1 = 'STATE';   // a guess of 1 reads '1 STATE'
const D = 3.4, OUT0 = 3.2, MAXN = 50, S = 0.5;                  // S = world size of one voxel (fine detail)
const ORDER = ['IN', 'TX', 'GA', 'OH', 'TN', 'WI', 'OK', 'MS', 'VA', 'AZ', 'IA', 'NV', 'OR', 'NC', 'LA', 'PA', 'IL', 'NE', 'UT', 'SC', 'WA', 'NM', 'AL', 'MN', 'KS', 'MO', 'KY', 'CA', 'NY', 'MI', 'CO', 'WY', 'ND', 'SD', 'ID', 'MT', 'AR', 'FL', 'NJ', 'MD', 'WV', 'DE', 'CT', 'MA', 'NH', 'VT', 'ME', 'RI', 'HI', 'AK'];   // the eight $10B+ states first (Epoch AI), then the rest
const HW = 76, HD = 36, HH = 30, SEG = 60;                        // hall size in voxels; SEG = world spacing per hall

const C = { clad: '#c3c9d2', rib: '#a6adb8', base: '#4e5562', roof: '#7d8591', par: '#9aa1ac', glassF: '#1c2433', mull: '#2a303b', stripe: '#2f6fd6',
  chill: '#dfe3e8', chillD: '#b9bfc8', grill: '#262a31', gen: '#e8b830', genD: '#b8891c', genV: '#3a3426', steel: '#8b929c', steelD: '#5c636d',
  pad: '#8d939c', asph: '#262b35', line: '#e8e2c8', grass: '#2f5f34', grassD: '#264f2b', fence: '#8a929e', tank: '#e9edf2', xf: '#6f7a62', xfD: '#4f5946' };

function hallVox() {
  const v = new Vox();
  // shell: front (z = HD), back (z = 0), sides; hollow inside
  for (let x = 0; x < HW; x++) for (let y = 0; y < HH; y++) {
    const rib = x % 4 === 0 ? C.rib : C.clad; const base = y < 2 ? C.base : null;
    v.set(x, y, 0, base || rib);
    const win = y >= 9 && y <= 20 && x >= 4 && x <= 47;                 // glass ops wall (the rack canvas sits behind it)
    if (!win) v.set(x, y, HD, base || (y >= 24 && y <= 25 ? C.stripe : rib));
    else if ((x - 4) % 8 === 0 || y === 9 || y === 20) v.set(x, y, HD, C.mull);
  }
  for (let z = 0; z <= HD; z++) for (let y = 0; y < HH; y++) { v.set(0, y, z, y < 2 ? C.base : (z % 4 === 0 ? C.rib : C.clad)); v.set(HW - 1, y, z, y < 2 ? C.base : (z % 4 === 0 ? C.rib : C.clad)); }
  // roof + parapet
  for (let x = 0; x < HW; x++) for (let z = 0; z <= HD; z++) v.set(x, HH, z, C.roof);
  for (let x = 0; x < HW; x++) { v.set(x, HH + 1, 0, C.par); v.set(x, HH + 1, HD, C.par); } for (let z = 0; z <= HD; z++) { v.set(0, HH + 1, z, C.par); v.set(HW - 1, HH + 1, z, C.par); }
  // rooftop chillers: 2 rows x 5 (fans are separate meshes)
  for (let i = 0; i < 5; i++) for (let r = 0; r < 2; r++) { const x0 = 6 + i * 13, z0 = 5 + r * 14;
    v.box(x0, HH + 1, z0, x0 + 10, HH + 4, z0 + 9, C.chill); for (let x = x0; x <= x0 + 10; x += 2) v.box(x, HH + 1, z0 + 9, x, HH + 3, z0 + 9, C.chillD);
    for (const fx of [x0 + 2.5, x0 + 7.5]) for (let a = 0; a < 24; a++) { const ang = a / 24 * Math.PI * 2; v.set(fx + Math.cos(ang) * 2.2, HH + 4, z0 + 4.5 + Math.sin(ang) * 2.2, C.grill); } }
  // cable tray + pipes running along the front under the roof
  for (let x = 1; x < HW - 1; x++) { v.set(x, 22, HD + 1, C.steelD); if (x % 6 === 0) v.set(x, 21, HD + 1, C.steelD); v.set(x, 27, HD + 1, '#c0c6cf'); }
  // louvers on the right part of the front
  for (let x = 52; x <= 70; x++) for (let y = 9; y <= 19; y++) if (y % 2 === 0) v.set(x, y, HD + 1, C.steelD);
  // roll-up loading door + bollards (left end side) and a man door
  v.box(52, 2, HD + 1, 60, 4, HD + 1, null); for (let y = 2; y <= 4; y++) for (let x = 64; x <= 70; x++) v.set(x, y, HD + 1, y % 2 ? '#d7dbe2' : '#b4bac4');
  v.box(56, 2, HD + 1, 58, 5, HD + 1, '#3d6ea8'); v.set(58, 3, HD + 2, '#e8e2c8');
  for (const x of [62, 72]) v.box(x, 0, HD + 4, x, 3, HD + 4, '#f2c230');
  return v;
}
function fanVox() { const v = new Vox(); for (let i = -2; i <= 2; i++) { v.set(i, 0, 0, '#9aa1ac'); v.set(0, 0, i, '#9aa1ac'); } v.set(0, 1, 0, '#3a3f48'); return v; }
function genVox() {   // diesel genset enclosure ~16 x 10 x 9 with exhaust stack and radiator grille
  const v = new Vox();
  v.box(0, 0, 0, 17, 1, 9, C.steelD);                                  // skid / fuel base tank
  v.box(0, 2, 0, 17, 10, 9, C.gen); v.box(0, 11, 0, 17, 11, 9, C.genD);
  for (let x = 1; x <= 16; x++) for (let y = 3; y <= 9; y++) if (y % 2 === 1 && x >= 2 && x <= 7) v.set(x, y, 10, C.genV);   // intake louvers
  v.box(10, 3, 10, 15, 9, 10, C.genD); v.box(11, 4, 11, 14, 8, 11, C.genV);                                                   // door w/ dark panel
  v.set(12, 6, 12, '#d0d0d0');
  for (let y = 3; y <= 9; y++) for (let z = 1; z <= 8; z++) if ((y + z) % 2 === 0) v.set(18, y, z, C.grill);                       // radiator grille end
  v.box(3, 12, 3, 4, 19, 4, C.steel); v.box(2, 20, 2, 5, 20, 5, '#2a2a2a');                                                       // exhaust stack + rain cap
  v.box(13, 12, 4, 15, 12, 6, C.steelD);                                                                                           // muffler
  for (const [x, z] of [[0, 0], [17, 0], [0, 9], [17, 9]]) v.set(x, 12, z, C.genD);
  return v;
}
function tankVox() { const v = new Vox(); for (let x = 0; x <= 13; x++) for (let a = 0; a < 28; a++) { const ang = a / 28 * Math.PI * 2; v.set(x, 5 + Math.sin(ang) * 4.5, 4 + Math.cos(ang) * 4.5, x % 6 === 0 ? '#c8cdd4' : C.tank); }
  for (let y = 1; y <= 9; y++) for (let z = 0; z <= 8; z++) if (Math.hypot(y - 5, z - 4) < 4.3) { v.set(0, y, z, C.tank); v.set(13, y, z, C.tank); }
  v.box(2, 0, 2, 2, 1, 6, C.steelD); v.box(11, 0, 2, 11, 1, 6, C.steelD); v.box(5, 10, 3, 7, 10, 5, '#d63a3a'); return v; }
function xformerVox() { const v = new Vox(); v.box(0, 0, 0, 11, 9, 8, C.xf); for (let x = 0; x <= 11; x += 2) v.box(x, 2, 9, x, 8, 10, C.xfD); for (let z = 0; z <= 8; z += 2) v.box(12, 2, z, 13, 8, z, C.xfD);
  for (const x of [2, 6, 10]) { v.box(x, 10, 4, x, 14, 4, '#c9b88a'); v.set(x, 15, 4, '#7a7a7a'); } v.box(-1, -1, -1, 14, -1, 11, C.pad); return v; }
function pylonVox(h = 120) { // lattice transmission tower (side profile, tapered), cross arms with insulator strings
  const v = new Vox(); const st = '#9ea6b0';
  for (let y = 0; y <= h; y++) { const w = Math.round(lerp(10, 2, y / h)); for (const s of [-1, 1]) { v.set(s * w, y, -w, st); v.set(s * w, y, w, st); }
    if (y % 8 === 0) for (let k = -w; k <= w; k++) { v.set(k, y, -w, st); v.set(k, y, w, st); v.set(-w, y, k, st); v.set(w, y, k, st); }
    if (y % 8 < 8) { const k = (y % 8) / 8; const w2 = w; v.set(Math.round(-w2 + 2 * w2 * k), y, w, st); v.set(Math.round(w2 - 2 * w2 * k), y, -w, st); } }
  for (const [y, L] of [[h - 26, 22], [h - 10, 16]]) { for (let x = -L; x <= L; x++) { v.set(x, y, 0, st); v.set(x, y + 1, 0, st); if (Math.abs(x) > 4 && (x % 2 === 0)) v.set(x, y + 2 + (L - Math.abs(x)) / 6, 0, st); }
    for (const x of [-L, L]) for (let k = 1; k <= 5; k++) v.set(x, y - k, 0, k % 2 ? '#d8d2b8' : '#a89f80'); }
  v.box(-1, h, -1, 1, h + 3, 1, st);
  return v;
}
function fenceVox(len) { const v = new Vox();   // chain-link: diamond lattice, posts every 10, 3 strands of barbed wire on angled arms
  for (let x = 0; x <= len; x++) { for (let y = 0; y <= 12; y++) if ((x + y) % 3 === 0 || (x - y + 300) % 3 === 0) v.set(x, y, 0, C.fence);
    v.set(x, 0, 0, '#6d7580'); v.set(x, 12, 0, '#6d7580');
    if (x % 10 === 0) { v.box(x, 0, 0, x, 14, 0, '#5e6672'); v.set(x, 15, 1, '#5e6672'); v.set(x, 16, 2, '#5e6672'); }
    for (const [y, z] of [[13, 0], [14, 1], [16, 2]]) if (x % 2 === 0) v.set(x, y, z, '#b5bcc6'); }
  return v; }
function poleVox() { const v = new Vox(); v.box(0, 0, 0, 0, 34, 0, '#59606b'); v.box(0, 34, 0, 4, 34, 0, '#59606b'); v.box(3, 33, -1, 5, 33, 1, '#2b2f36'); v.set(4, 32, 0, '#fff4c8', true); return v; }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join(''); };
/** Parked vehicles, long axis x (front = +x). kind: 'sedan' | 'suv' | 'pickup' | 'van'. Windows, pillars, wheels with hubcaps, lights, mirrors. */
function carVox(col, kind = 'sedan') { const v = new Vox(); const dk = shade(col, 0.72), GL = '#22324a', GLh = '#4a6a8e', TIRE = '#121214', HUB = '#c9ced6', TRIM = '#2a2c30';
  const L = kind === 'van' ? 19 : kind === 'pickup' ? 18 : 16, W = 6, lift = kind === 'sedan' ? 0 : 1;
  const wheel = (x) => { for (const z of [-1, W + 1]) { v.box(x - 1, 0, z, x + 1, 2 + lift, z, TIRE); v.set(x, 1 + (lift ? 1 : 0), z, HUB); if (lift) v.set(x, 1, z, '#6a6e76'); } };
  v.box(0, 1 + lift, 0, L - 1, 3 + lift, W, col); for (let x = 0; x < L; x++) { v.set(x, 1 + lift, 0, dk); v.set(x, 1 + lift, W, dk); }   // rocker shadow
  v.box(-1, 1 + lift, 0, -1, 2 + lift, W, TRIM); v.box(L, 1 + lift, 0, L, 2 + lift, W, TRIM);                                        // bumpers
  const fx = L - 4, rx = kind === 'pickup' ? 6 : kind === 'van' ? 0 : 3, top = kind === 'van' ? 9 : kind === 'suv' ? 7 : 6;
  if (kind === 'pickup') { for (let x = 0; x <= 5; x++) { v.set(x, 4 + lift, 0, col); v.set(x, 4 + lift, W, col); } v.box(0, 4 + lift, 1, 0, 4 + lift, W - 1, col); v.box(1, 3 + lift, 1, 5, 3 + lift, W - 1, '#3a3530'); v.box(2, 4 + lift, 2, 4, 5 + lift, 4, '#8a6a40'); }   // bed + cargo crate
  for (let x = rx; x <= fx; x++) for (let y = 4 + lift; y <= top + lift; y++) for (let z = 0; z <= W; z++) { const side = z === 0 || z === W, roof = y === top + lift;
    if (!side && !roof && x !== rx && x !== fx) continue; let c = col;
    const winY = y >= top + lift - 2 && y < top + lift; if (winY && (side || x === fx || x === rx)) c = (x + y) % 5 === 0 ? GLh : GL;
    if (side && winY && (x === rx + 1 + Math.floor((fx - rx) / 2) || x === rx || x === fx)) c = TRIM;                                   // pillars
    if (kind === 'van' && side && winY && x < fx - 4) c = col;                                                                          // panel van: only cab windows
    v.set(x, y, z, c); }
  if (kind !== 'van') v.box(fx + 1, 4 + lift, 1, fx + 1, 4 + lift, W - 1, GL);                                                          // windshield rake
  for (const z of [-1, W + 1]) v.set(fx - 1, top - 1 + lift, z, dk);                                                                    // mirrors
  for (let y = 2 + lift; y <= 3 + lift; y++) { v.set(Math.floor(L / 2), y, 0, dk); v.set(Math.floor(L / 2), y, W, dk); }             // door seams
  v.set(L - 1, 3 + lift, 1, '#fff4c8', true); v.set(L - 1, 3 + lift, W - 1, '#fff4c8', true); v.box(L - 1, 2 + lift, 2, L - 1, 2 + lift, W - 2, TRIM);   // headlights + grille
  v.set(0, 3 + lift, 0, '#ff2a1a', true); v.set(0, 3 + lift, W, '#ff2a1a', true); v.set(-1, 3 + lift, 1, '#ff2a1a', true); v.set(-1, 3 + lift, W - 1, '#ff2a1a', true);   // tail lights
  wheel(3); wheel(L - 4);
  if (kind === 'van') { for (let x = 1; x < fx - 1; x++) { v.set(x, 5 + lift, 0, '#f08a1c'); v.set(x, 5 + lift, W, '#f08a1c'); v.set(x, 6 + lift, 0, '#f08a1c'); }
    pixText('NOC', (x, y) => { v.set(3 + x, 9 + lift - y, -1, '#1a3a7a'); });
    for (const z of [1, W - 1]) for (let x = 1; x <= fx - 1; x++) v.set(x, top + lift + 1, z, '#8a9099'); for (let x = 2; x <= fx - 1; x += 3) v.box(x, top + lift + 1, 2, x, top + lift + 1, W - 2, '#8a9099');   // ladder rack
    v.set(fx - 1, top + lift + 1, Math.floor(W / 2), '#ffb020', true); }
  return v; }
function groundVox(len) { const v = new Vox();   // built at 2x voxel size (4x fewer cells: create-time budget); thin lines test both fine rows a cell covers
  const col = (x, z) => { let c = C.grass; if (z >= -2 && z <= 40) c = '#3b4250';                  // hall slab
    else if (z > 40 && z <= 62) c = C.pad;                                     // genset yard
    else if (z > 62 && z <= 66) c = C.grassD;                                  // fence strip
    else if (z > 66 && z <= 88) c = (z === 70 && x % 10 < 2) ? C.line : C.asph;   // parking lot
    else if (z === 89 || z === 104) c = '#9aa0a8';   // curbs
    else if (z > 89 && z < 104) c = (z === 96 && x % 12 < 6) ? C.line : '#22262e';   // two-lane service road
    else if (hash3(x, 0, z) > 0.8) c = C.grassD; return c; };
  for (let x2 = 0; x2 < len / 2; x2++) for (let z2 = -20; z2 <= 60; z2++) { const x = x2 * 2, z = z2 * 2; let c = col(x, z); const c1 = col(x, z + 1); if (c1 === C.line || c1 === '#9aa0a8') c = c1;
    v.set(x2, -1, z2, c);
  }
  return v; }
function signTex(R, state) { const { c, g, t } = R.canvasTex(64, 32); g.fillStyle = '#0b1424'; g.fillRect(0, 0, 64, 32); g.strokeStyle = '#3fd6ff'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 30);
  const w = textWidth(state) * 4; g.fillStyle = '#e8fbff'; pixText(state, (x, y) => g.fillRect((64 - w) / 2 + x * 4, 6 + y * 4, 4, 4)); t.needsUpdate = true; return t; }

const GY = 0;
export function createScene({ canvas, W, H, from = 0, to = 8, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 104, exposure: 1.15, envI: 0.28, ao: 0.5 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.35, c1: 2.4 });
  // Logan 2026-11-26: every guess shows the single-campus view (one data center held on screen) while the counter runs to the guess
  const N = 1; const beats = [to > 0 ? cnt.c0 + 0.05 : 99];   // the campus powers up as the count starts
  const tb = to > 0 ? cnt.beats(Math.max(1, Math.min(to, 30))) : [];   // per-tick pulses on the one campus
  const world = new THREE.Group(); scene.add(world); const FL = 0; world.position.y = FL;
  // shared geometry
  const hallG = R.geoOf(hallVox(), { scale: S, jitter: 0.03 }), genG = R.geoOf(genVox(), { scale: S, jitter: 0.04 }), tankG = R.geoOf(tankVox(), { scale: S }), xfG = R.geoOf(xformerVox(), { scale: S });
  const fanG = R.geoOf(fanVox(), { scale: S }), pylG = R.geoOf(pylonVox(56), { scale: S, jitter: 0.02 }), fenceG = R.geoOf(fenceVox(SEG * 2), { scale: S, jitter: 0.02 }), poleG = R.geoOf(poleVox(), { scale: S });
  const pineGs = [0, 1, 2].map((i) => R.geoOf(pine(11 + i * 2, 7 + i), { scale: 0.9 }));
  const carGs = [['#c8382c', 'sedan'], ['#e6e8ec', 'suv'], ['#2f5fb0', 'sedan'], ['#1e1f24', 'suv'], ['#8a9099', 'sedan'], ['#b8b2a2', 'pickup'], ['#7a1a22', 'pickup'], ['#f2f3f5', 'van'], ['#3a5a3a', 'sedan']].map(([c, k]) => R.geoOf(carVox(c, k), { scale: S }));
  const lenG = Math.ceil((N + 2) * SEG / S) + 40; const ground = R.objOf(R.geoOf(groundVox(lenG), { scale: S * 2, jitter: 0.06 }), false); ground.position.set(-SEG, GY, 0); world.add(ground);
  // racks texture shared by every hall (rows of racks with blinking LEDs, cyan aisle light)
  const RK = R.canvasTex(256, 96);
  const drawRacks = (t) => { const g = RK.g; g.fillStyle = '#071019'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#0d2a3a'; g.fillRect(0, 70, 256, 26);
    for (let i = 0; i < 11; i++) { const x = 6 + i * 23; g.fillStyle = '#151b24'; g.fillRect(x, 8, 18, 70); g.fillStyle = '#222b37'; g.fillRect(x + 1, 9, 16, 68);
      for (let r = 0; r < 14; r++) { g.fillStyle = '#0c1118'; g.fillRect(x + 2, 11 + r * 4.7, 14, 3); const on = hash3(i, r, Math.floor(t * 9 + i)) > 0.45; g.fillStyle = on ? (hash3(i, r, 3) > 0.8 ? '#7dff8a' : '#38d6ff') : '#12303a'; g.fillRect(x + 3 + (r % 3) * 4, 12 + r * 4.7, 2, 1.5); } }
    g.fillStyle = 'rgba(80,220,255,0.10)'; g.fillRect(0, 0, 256, 96); RK.t.needsUpdate = true; };
  drawRacks(0);
  const rackMat = new THREE.MeshBasicMaterial({ map: RK.t, toneMapped: false }); R.disposables.push(rackMat);
  const rackGeo = new THREE.PlaneGeometry(44 * S, 12 * S); R.disposables.push(rackGeo);
  const halls = []; const NP = lite ? 20 : 54;
  const puffGeo = new THREE.BoxGeometry(1, 1, 1); const puffMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.42, depthWrite: false }); R.disposables.push(puffGeo, puffMat);
  const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), pe = new THREE.Euler(), pv = new THREE.Vector3(), ps = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const x0 = i * SEG; const grp = new THREE.Group(); grp.position.x = x0; world.add(grp);
    const hall = R.objOf(hallG); const hy = 0.86 + 0.3 * hash3(i, 5, 41); hall.scale.y = hy; grp.add(hall); const OPC = ['#46e0ff', '#7dff8a', '#ffb040', '#c08aff', '#ff6a8a', '#46e0ff', '#ffe060', '#7dd0ff'][i % 8];
    const racks = new THREE.Mesh(rackGeo, rackMat); racks.position.set((4 + 22) * S, 14.5 * S, (HD - 1.5) * S); grp.add(racks);
    const darkMat = new THREE.MeshBasicMaterial({ color: '#05070c', transparent: true, opacity: 1, depthWrite: false }); R.disposables.push(darkMat);
    const dark = new THREE.Mesh(rackGeo, darkMat); dark.position.set((4 + 22) * S, 14.5 * S, (HD - 0.9) * S); grp.add(dark);
    const stripMat = new THREE.MeshBasicMaterial({ color: OPC, transparent: true, opacity: 0.08, toneMapped: false }); R.disposables.push(stripMat);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(HW * S - 1, 0.45, 0.3), stripMat); strip.position.set(HW * S / 2, (HH - 2.5) * S * hy, (HD + 0.7) * S); grp.add(strip); R.disposables.push(strip.geometry);
    const sMat = new THREE.MeshBasicMaterial({ map: signTex(R, ORDER[i % ORDER.length]), transparent: true, opacity: 0.8, toneMapped: false }); R.disposables.push(sMat);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), sMat); sign.position.set(62 * S, (HH - 4) * S * hy, (HD + 2.3) * S); grp.add(sign); R.disposables.push(sign.geometry);
    const wglow = R.glow('#3fd6ff', 34, 0, grp); wglow.position.set(13, 6, HD * S + 3);
    const fans = []; for (let f = 0; f < 5; f++) for (let r = 0; r < 2; r++) for (const fx of [2.5, 7.5]) { const fan = R.objOf(fanG, false); fan.position.set((6 + f * 13 + fx) * S, HH * S * hy + 4.6 * S, (5 + r * 14 + 4.5) * S); grp.add(fan); fans.push(fan); }
    const gens = []; for (let gI = 0; gI < 3; gI++) { const gen = R.objOf(genG); gen.rotation.y = -Math.PI / 2; gen.position.set(HW * S + 3 + gI * 6, 0, 2); grp.add(gen); gens.push(gen); }
    const tank = R.objOf(tankG); tank.position.set(54 * S, 0, (HD + 4) * S); grp.add(tank);
    const fence = R.objOf(fenceG, true); fence.position.set(-SEG / 2 * 0, 0, 64 * S); fence.scale.x = 0.5; grp.add(fence);
    const pole = R.objOf(poleG); pole.position.set(40 * S, 0, 62 * S); grp.add(pole); const lamp = R.glow('#ffe9a8', 10, 0.55, grp); lamp.position.set(42 * S, 32 * S, 64 * S);
    // parked cars and trees, varied per hall
    for (let k = 0; k < 4; k++) if (hash3(i, k, 7) > 0.3) { const ci = k === 3 && i % 2 === 0 ? 7 : Math.floor(hash3(i, k, 9) * 9) % 9; const car = R.objOf(carGs[ci === 7 && k !== 3 ? 5 : ci]); car.position.set((6 + k * 17) * S, 0, (72 + (hash3(i, k, 4) - 0.5) * 3) * S); car.rotation.y = Math.PI / 2 * (hash3(i, k, 5) > 0.5 ? 1 : -1) + (hash3(i, k, 6) - 0.5) * 0.1; car.scale.setScalar(1.2); grp.add(car); }
    for (let k = 0; k < 3; k++) { const tr = R.objOf(pineGs[(i + k) % 3]); tr.position.set((8 + k * 30 + hash3(i, k, 1) * 6) * S, 0, -14 + hash3(i, k, 2) * 4); grp.add(tr); }
    // substation + pylon behind every other hall
    const pyl = R.objOf(pylG); pyl.position.set(-6, 0, -18); grp.add(pyl);
    const avi = R.glow('#ff3a2a', 5, 0.8, grp); avi.position.set(-6, 30, -17);
    const xf = R.objOf(xfG); xf.position.set(-10, 0, -8); grp.add(xf); const xf2 = R.objOf(xfG); xf2.position.set(-2, 0, -8); grp.add(xf2);
    const puffs = new THREE.InstancedMesh(puffGeo, puffMat, NP); puffs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); puffs.frustumCulled = false; for (let k = 0; k < NP; k++) { const g = 0.2 + 0.3 * hash3(i, k, 21) * hash3(i, k, 22) + 0.1 * hash3(i, k, 23); puffs.setColorAt(k, new THREE.Color(g, g, g * 1.04)); } grp.add(puffs);   // exhaust: soft grey voxel puffs
    halls.push({ avi, grp, darkMat, stripMat, sMat, wglow, fans, gens, puffs, on: beats[i] ?? 99, x0 });
  }
  // wires between pylons (two conductors), with a travelling surge sprite
  const wires = []; const wireMat = new THREE.LineBasicMaterial({ color: '#2b3038' }); R.disposables.push(wireMat);
  for (let i = 0; i < N; i++) for (const [yy, dx] of [[12.5, 11], [20.5, 8]]) { const a = new THREE.Vector3(i * SEG - 6 - dx, yy, -18), b = new THREE.Vector3((i + 1) * SEG - 6 - dx, yy, -18); const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(new THREE.Vector3(lerp(a.x, b.x, u), lerp(a.y, b.y, u) - Math.sin(u * Math.PI) * 3, -18)); }
    const geo = new THREE.BufferGeometry().setFromPoints(pts); R.disposables.push(geo); world.add(new THREE.Line(geo, wireMat)); wires.push(pts); }
  const surge = R.glow('#bff6ff', 4.5, 0, world); const surge2 = R.glow('#ffffff', 2, 0, world);
  const NSP = lite ? 24 : 60; const sparks = R.particles(NSP, '#d8fbff', 0.95, 1, world); const spP = sparks.geometry.attributes.position;
  // traffic: cars driving both ways on the service road (world space, never culled)
  const NCAR = lite ? 6 : 8; const traffic = []; const roadL = (N + 2) * SEG;
  for (let k = 0; k < NCAR; k++) { const dirn = k % 2 ? -1 : 1; const g = carGs[[0, 2, 1, 4, 3, 8, 5, 6][k % 8]]; const o = R.objOf(g); o.scale.setScalar(1.2); o.rotation.y = dirn > 0 ? 0 : Math.PI; world.add(o);
    traffic.push({ o, dirn, base: -SEG + (Math.floor(k / 2) / (NCAR / 2)) * roadL + (k % 2) * 17 + hash3(k, 1, 77) * 6, v: k % 2 ? 24 : 30,   // one speed per lane: nobody drives through anybody
    z: dirn > 0 ? 45.5 : 52 }); }
  // lights: cool moonlight key, warm sodium fill from the lot, blue hemi
  scene.add(new THREE.HemisphereLight('#8ea6d8', '#2a3040', 1.0));
  const key = R.keyLight('#cfdcff', 1.9, [-30, 90, 110], 80); key.target.position.set(0, FL, 0);
  const fill = new THREE.DirectionalLight('#ffcf8a', 0.45); fill.position.set(30, 20, 90); scene.add(fill);
  const cyan = new THREE.PointLight('#3fd6ff', 0, 60, 1.6); world.add(cyan);
  // camera: 3/4 from the road, elevated to see the roofs; tracks the newest hall
  const dir = new THREE.Vector3(0.32, 0.42, 1).normalize();
  const camX = (t) => { const k = cnt.frac(t); const idx = Math.max(0, Math.min(N - 1, cnt.cntAt(t) - 1 - 0.45 * (1 - smooth(k)))); return idx * SEG + 22; };
  let lastRack = -1;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const win = ts > 0 ? Math.exp(-2.6 * ts) : 0;
    const cx = 21 + 6 * smooth(seg(t, 0, D));   // one campus: slow drift right so the genset smoke plumes stay in frame
    const po = ts > 0 ? smooth(clamp01(ts / 0.6)) : 0; R.look(cx - 16 * po * Math.min(1, (N - 1) / 2), 15 + 3 * po * Math.min(1, (N - 1) / 2), 18, lerp(1.55 + 0.06 * smooth(seg(t, 0, D)), 1.32, po * Math.min(1, (N - 1) / 2)), dir);
    key.position.set(cx - 30, 90, 110); key.target.position.set(cx, FL, 0);
    const fr = Math.floor(t * 12); if (fr !== lastRack) { lastRack = fr; drawRacks(t); }
    let near = null;
    halls.forEach((h, i) => {
      const vis = Math.abs(h.x0 + 18 - cx) < 86; h.grp.visible = vis; if (!vis) return;
      const p = clamp01((t - h.on) / 0.14); const s = t - h.on; let lb = -9; for (const b of tb) if (b <= t) lb = b; const kick = Math.max(pulse(s, 5), 0.7 * pulse(t - lb, 9));
      h.darkMat.opacity = 0.82 - 0.78 * smooth(p); h.stripMat.opacity = 0.08 + 0.92 * smooth(p) * (0.85 + 0.15 * Math.sin(t * 20 + i));
      h.sMat.opacity = 0.8 + 0.2 * smooth(p); h.sMat.color.setScalar(0.55 + 0.45 * smooth(p) + 0.5 * kick); h.wglow.material.opacity = 0.18 * smooth(p) + 0.5 * kick + (i === N - 1 ? 0.4 * win : 0);
      const spin = p > 0 ? (s * s * 14 + s * 4) : 0; h.fans.forEach((f, j) => { f.rotation.y = spin * (1 + (j % 3) * 0.1) + j; });
      h.avi.material.opacity = (Math.sin(t * 7 + i) > 0 ? 0.9 : 0.15);
      h.gens.forEach((g, j) => { g.position.y = kick * 0.18 * Math.sin(s * 60 + j); });
      // exhaust: each stack emits puffs that rise, swell, drift downwind (+x, toward the camera) and thin out; a thick dark cough on start-up
      for (let k = 0; k < NP; k++) { const gI = k % 3, r1 = hash3(i, k, 31), r2 = hash3(i, k, 32), r3 = hash3(i, k, 33); const per = 0.9 + 0.5 * r1; const age = s - (k / NP) * per * 1.0 + 0.02;
        if (s <= 0 || age < 0) { pm.makeScale(0, 0, 0); h.puffs.setMatrixAt(k, pm); continue; } const life = (age % per) / per; const first = age < per ? 1 : 0;
        const sz = (0.3 + 1.6 * Math.sqrt(life) + 0.9 * r2 * r2) * (1 - smooth(seg(life, 0.62, 1))) * (first ? 1.15 : 0.85);
        pv.set(HW * S + 3 + gI * 6 + 3.5 * S + life * 9 + life * life * 7 + Math.sin(k * 1.7 + t * 2.4) * 0.45 * life, 20.5 * S + (1 - (1 - life) ** 2) * 6.5 * (0.8 + 0.4 * r3), 2 + 3.5 * S + (r2 - 0.5) * 2.2 * life);
        pe.set(r1 * 6 + life * 1.5, r2 * 6 + life, r3 * 6); pq.setFromEuler(pe); ps.set(sz, sz * (0.75 + 0.3 * r3), sz); pm.compose(pv, pq, ps); h.puffs.setMatrixAt(k, pm); }
      h.puffs.instanceMatrix.needsUpdate = true; h.puffs.material.opacity = 0.42;
      if (s > -0.05 && s < 0.6) near = h;
    });
    traffic.forEach((c) => { let x = c.base + c.dirn * c.v * t; x = ((x + SEG) % roadL + roadL) % roadL - SEG; c.o.position.set(x + (c.dirn < 0 ? 16 * S * 1.2 : 0), 0.05 * Math.sin(t * 20 + c.base), c.z); c.o.visible = Math.abs(x - cx) < 90; });
    halls.forEach((h, i) => { if (ts > 0 && i < count) h.stripMat.opacity = Math.min(1, h.stripMat.opacity + 0.6 * Math.exp(-3 * ts)); });
    // surge along the wire into the hall being powered
    if (near && to > 0) { const s = t - near.on; const idx = halls.indexOf(near); const pts = wires[Math.max(0, (idx - 1) * 2)] || wires[0]; const u = clamp01((s + 0.25) / 0.3); const pi = Math.min(pts.length - 1, Math.floor(u * (pts.length - 1)));
      surge.position.copy(pts[pi]).add(new THREE.Vector3(idx === 0 ? SEG * 0 : 0, 0, 1)); surge2.position.copy(surge.position); surge.material.opacity = u < 1 ? 0.9 : 0.9 * Math.exp(-8 * (s - 0.05)); surge2.material.opacity = surge.material.opacity;
      for (let k = 0; k < NSP; k++) { const a = hash3(k, 1, 51), b = hash3(k, 2, 51), c2 = hash3(k, 3, 51); const life = ((s * 3 + a) % 1 + 1) % 1; if (s < -0.25 || s > 0.55) { spP.setXYZ(k, 0, -999, 0); continue; }
        const src = k < NSP / 2 ? surge.position : new THREE.Vector3(near.x0 + 13, 7 + 6 * c2, HD * S + 2); const vx = (a - 0.5) * 14, vy = 4 + b * 8, vz = (c2 - 0.5) * 8;
        spP.setXYZ(k, src.x + vx * life * 0.6, src.y + vy * life * 0.6 - 9 * life * life * 0.6, src.z + vz * life * 0.6); }
      spP.needsUpdate = true; sparks.material.opacity = 0.9; }
    else { surge.material.opacity = 0; surge2.material.opacity = 0; sparks.material.opacity = 0; }
    const lastOn = halls[Math.min(N - 1, Math.max(0, count - 1))]; cyan.position.set(lastOn.x0 + 14, 8, 30); cyan.intensity = count > 0 ? 80 + 500 * win : 0;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
