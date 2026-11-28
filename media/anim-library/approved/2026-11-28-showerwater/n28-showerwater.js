// Nov 28 (Kytheros Day 19) Q4: "To the nearest gallon, how much water does an average shower use?"
// A tiled shower at night, cut away like a diorama under the starry sky: aqua subway tile, a frosted window, the mixing
// valve, a niche of shampoo bottles and a rubber duck waiting at the far end. A chrome rain head
// rides the curtain rod left to right over a row of milky one-gallon jugs, pouring into each one; a jug fills blue, its cap
// pops on and the count ticks, then the head slides to the next. The jugs ARE the number (one per gallon). At most CAP jugs
// are built; past that the last jug overflows and the floor floods (deeper for bigger guesses, log scale) while the counter
// runs on to the real guess. On the guess the water shuts off and the camera pulls back over the row. Count UP from 0.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './models-n28-showerwater.js';

export const UNIT = 'GALLONS';
export const UNIT1 = 'GALLON';
const D = 3.45, OUT0 = 3.15, CAP = 12;
const S = 16, J0 = 6, JZ = 13, FLOOR = -30.5;           // jug spacing, first jug x, jug row z, floor top
const TILE = ['#559fa6', '#4f979f', '#5aa7ad', '#4a9098'], GROUT = '#2f5e68';
const CHROME = '#d9e2ea';

// ---------- shower room (scale 1, voxel centres; wall face at z = -0.5) ----------
function wallV(x0, x1, nx) { const v = new Vox();
  const win = (x, y) => x >= -27 && x <= -15 && y >= 8 && y <= 22;                // frosted window opening: the real sky shows through
  const niche = (x, y) => x >= nx && x <= nx + 8 && y >= -19 && y <= -11;
  for (let x = x0; x <= x1; x++) for (let y = -31; y <= 29; y++) {
    if (win(x, y)) continue;
    const row = Math.floor((y + 31) / 3), off = (row & 1) * 3, gx = ((x + off) % 6 + 6) % 6 === 0, gy = (y + 31) % 3 === 0;
    let c = gx || gy ? GROUT : TILE[Math.floor(hash3(Math.floor((x + off) / 6), row, 3) * 4)];
    if (y >= -2 && y <= 0) c = y === 0 || y === -2 ? '#1f2c55' : (((x % 3) + 3) % 3 === 0 ? '#e0b44a' : '#2b3b6e');   // navy + gold accent band
    if (niche(x, y)) { v.set(x, y, -2, (x + y) % 2 ? '#5d8c92' : '#56858b'); continue; }
    v.set(x, y, -1, c);
  }
  for (let x = x0; x <= x1; x++) { v.set(x, 30, -1, '#d8eeec'); v.set(x, 30, 0, '#c6e2df'); }             // bullnose cap on the cut-away top
  for (let x = -28; x <= -14; x++) for (const y of [7, 23]) { v.set(x, y, 0, '#eef3f6'); v.set(x, y, -1, '#eef3f6'); }   // window frame + sill
  for (let y = 7; y <= 23; y++) for (const x of [-28, -14]) { v.set(x, y, 0, '#eef3f6'); v.set(x, y, -1, '#eef3f6'); }
  for (let y = 8; y <= 22; y++) v.set(-21, y, 0, '#e4ebef'); for (let x = -27; x <= -15; x++) v.set(x, 15, 0, '#e4ebef');
  for (let x = -29; x <= -13; x++) for (let z = 0; z <= 2; z++) v.set(x, 6, z, z === 2 ? '#d7e0e5' : '#eef3f6');
  for (let x = nx - 1; x <= nx + 9; x++) v.set(x, -20, 0, '#e9f5f3');                        // niche shelf lip
  return v; }
function floorV(x0, x1) { const v = new Vox(); const C = ['#3a4768', '#414e72', '#35415f', '#46547b'];
  for (let x = x0; x <= x1; x++) for (let z = -1; z <= 28; z++) { const g = ((x % 3) + 3) % 3 === 0 || ((z % 3) + 3) % 3 === 0;
    v.set(x, -31, z, g ? '#29324f' : C[Math.floor(hash3(x, z, 5) * 4)]);
    if (z === 28) for (let y = -35; y <= -32; y++) v.set(x, y, z, y === -32 ? '#e9f5f3' : '#cfe3e2'); }   // tiled front edge of the slab
  for (let x = x0; x <= x1; x++) for (let y = -35; y <= -32; y++) v.set(x, y, 27, '#b9d2d1');
  return v; }
function valveV() { const v = new Vox();                                              // round escutcheon + single lever (scale 0.5)
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const r = Math.hypot(x, y); if (r > 7.3) continue; v.set(x, y, 0, r > 6.2 ? '#aeb8c2' : CHROME); if (r < 5.4) v.set(x, y, 1, r < 2.2 ? '#f4f8fb' : '#c9d3dc'); }
  for (let z = 2; z <= 4; z++) for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) v.set(x, y, z, CHROME);
  for (let x = 1; x <= 11; x++) for (let y = -1; y <= 0; y++) v.set(x, y + Math.round(x * 0.25), 4, x > 8 ? '#f4f8fb' : CHROME);
  v.set(-3, 3, 2, '#d0434a'); v.set(3, 3, 2, '#3e7fd6');                               // hot / cold dots
  return v; }
function bottleV(h, c, cd, cap) { const v = new Vox();                                // shampoo bottle (scale 0.5)
  for (let y = 0; y <= h; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) === 2 && Math.abs(z) === 2) continue; v.set(x, y, z, y > 2 && y < h - 2 && z === 2 && Math.abs(x) < 2 ? '#f6f1e6' : (x === -2 ? cd : c)); }
  for (let y = h + 1; y <= h + 3; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, cap);
  return v; }
function curtainV() { const v = new Vox(); const A = '#f3f5f8', B = '#8fd0d1', Cd = '#d6dde6';   // bunched curtain, vertical folds
  for (let y = -27; y <= 25; y++) for (let i = 0; i <= 11; i++) { const z = Math.round(5 + 4.2 * Math.sin(i * 1.05) + (y < -18 ? (y + 18) * -0.12 * Math.sin(i) : 0));
    for (let d = 0; d <= 1; d++) v.set(i, y, z + d * 0, i % 4 === 1 ? B : i % 4 === 3 ? Cd : A); v.set(i, y, z - 1, i % 4 === 1 ? '#6fb3b5' : '#c3cbd6'); }
  for (let i = 0; i <= 11; i += 3) { v.set(i, 26, 5, '#c9d3dc'); v.set(i, 27, 5, '#c9d3dc'); }   // rings
  return v; }
function duckV() { const v = new Vox(); const Y = '#ffd23a', Yd = '#e7ae1f', O = '#ff8a1f';   // rubber duck (scale 0.5)
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -4; z <= 4; z++) { const e = (x / 5.6) ** 2 + ((y - 2.2) / 3.6) ** 2 + (z / 4.4) ** 2; if (e <= 1) v.set(x, y, z, y < 1 ? Yd : Y); }
  for (let x = 4; x <= 7; x++) for (let y = 4; y <= 6; y++) v.set(x, y, 0, Y);           // tail
  v.set(7, 7, 0, Y);
  for (let x = -6; x <= -1; x++) for (let y = 5; y <= 10; y++) for (let z = -3; z <= 3; z++) { const e = ((x + 3.5) / 3.1) ** 2 + ((y - 7.6) / 3.1) ** 2 + (z / 3.1) ** 2; if (e <= 1) v.set(x, y, z, Y); }
  for (let x = -9; x <= -6; x++) for (let z = -1; z <= 1; z++) { v.set(x, 7, z, O); if (x > -8) v.set(x, 6, z, '#e8701a'); }
  for (const z of [-3, 3]) { v.set(-4, 9, z, '#1b1b22'); v.set(-5, 9, z, '#1b1b22'); }
  return v; }

// ---------- one-gallon jug (scale 1): milky HDPE body, shoulders, centred neck, handle loop on the right ----------
function headDiscV() { const v = new Vox();                                           // rain head (scale 0.5): chrome disc, nozzle face below
  for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) { const r = Math.hypot(x, z); if (r > 11.2) continue;
    v.set(x, 0, z, r > 10 ? '#aeb9c4' : '#e3eaf0'); if (r < 9.6) v.set(x, 1, z, r < 2.5 ? '#f5f9fc' : '#cfd9e2'); }
  return v; }
function jugV() { const v = new Vox(); const M = '#eef4f7', Md = '#d9e4ea', Ml = '#f8fbfd';
  for (let y = 0; y <= 12; y++) for (let x = -6; x <= 5; x++) for (let z = -5; z <= 4; z++) {
    const cx = x === -6 || x === 5, cz = z === -5 || z === 4; if (cx && cz) continue;
    const ring = y === 3 || y === 9; const panel = z === 4 && x > -5 && x < 4 && y > 4 && y < 8;
    v.set(x, y, z, ring ? Md : panel ? Ml : M); }
  for (let x = -5; x <= 4; x++) for (let z = -4; z <= 3; z++) { if ((x === -5 || x === 4) && (z === -4 || z === 3)) continue; v.set(x, 13, z, M); }
  for (let x = -4; x <= 1; x++) for (let z = -3; z <= 2; z++) v.set(x, 14, z, Md);
  for (let y = 15; y <= 17; y++) for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) { if (y === 17 && Math.abs(x + 0.5) === 1.5 && Math.abs(z + 0.5) === 1.5) continue; v.set(x, y, z, y === 17 ? Md : M); }
  for (let y = 13; y <= 19; y++) for (let x = 4; x <= 5; x++) for (let z = -1; z <= 0; z++) v.set(x, y, z, M);   // handle grip
  for (let x = 2; x <= 5; x++) for (let y = 18; y <= 19; y++) for (let z = -1; z <= 0; z++) v.set(x, y, z, y === 19 ? Ml : M);
  v.box(2, 15, -1, 2, 17, 0, M);                                                         // handle meets the neck
  return v; }
function capV() { const v = new Vox(); for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) for (let y = 0; y <= 1; y++) v.set(x, y, z, y === 1 ? '#3f86f0' : ((x + z) & 1 ? '#2a63c4' : '#3373db')); return v; }

export function createScene({ canvas, W, H, from = 0, to = 17, lite = false }) {
  const R = rig({ canvas, W, H, lite, VW: 72, exposure: 1.08, envI: 0.32, ao: 0.42, shadow: 2048 });
  const { scene } = R; to = Math.max(0, Math.round(Number(to) || 0)); from = Math.min(Math.max(0, Math.round(Number(from) || 0)), to);
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 });
  const N = Math.max(1, Math.min(to, CAP)), over = to > CAP, wet = to > 0;
  const FILLK = over ? 0.72 : 1;                                     // past the cap: jugs fill over the first 72% of the count, then overflow
  const lastX = J0 + S * (N - 1), x1 = lastX + 64;
  const add = (vox, o, pos, parent = scene) => { const g = R.vobj(vox, o); g.position.set(...pos); parent.add(g); return g; };

  // room
  const NX = lastX + 11; add(wallV(-64, x1, NX), { jitter: 0.035 }, [0, 0, 0]);
  add(floorV(-64, x1), { jitter: 0.05 }, [0, 0, 0]);
  add(valveV(), { scale: 0.5, center: [0, 0, 0], jitter: 0.02, mat: 'gloss' }, [-21, -7, 0.2]);
  [[bottleV(13, '#e8668f', '#c94e76', '#f4f1ea'), NX + 2], [bottleV(10, '#3cb3a6', '#2a948a', '#e0b44a'), NX + 5.4]].forEach(([b, x]) => add(b, { scale: 0.5, center: [0, -0.5, 0], jitter: 0.03, mat: 'gloss' }, [x, -19.5, -1]));
  const duck = add(duckV(), { scale: 0.5, center: [0, -0.5, 0], jitter: 0.02, mat: 'gloss' }, [lastX + 13, FLOOR, 22]); duck.rotation.y = 0.5;
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(13, 15), new THREE.MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.07, depthWrite: false })); frost.position.set(-21, 22, -0.6); scene.add(frost); R.disposables.push(frost.geometry, frost.material);
  // curtain rod (chrome) + wall brackets
  const metal = new THREE.MeshStandardMaterial({ color: CHROME, roughness: 0.22, metalness: 0.9 }); R.disposables.push(metal);
  const cyl = (r, l, pos, rot) => { const g = new THREE.CylinderGeometry(r, r, l, 14); R.disposables.push(g); const m = new THREE.Mesh(g, metal); m.position.set(...pos); if (rot) m.rotation.set(...rot); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const RY = 26; cyl(0.75, x1 + 50, [(x1 - 50) / 2, RY, JZ], [0, 0, Math.PI / 2]);
  for (let bx = -40; bx <= x1; bx += 48) cyl(0.5, JZ + 1, [bx, RY, JZ / 2 - 0.5], [Math.PI / 2, 0, 0]);
  // rain head on its carriage (moves along x)
  const head = new THREE.Group(); scene.add(head);
  const hcyl = (r0, r1, l, y, mat = metal) => { const g = new THREE.CylinderGeometry(r0, r1, l, 28); R.disposables.push(g); const m = new THREE.Mesh(g, mat); m.position.y = y; m.castShadow = true; head.add(m); return m; };
  { const g = new THREE.BoxGeometry(3.4, 2.6, 2.6); R.disposables.push(g); const m = new THREE.Mesh(g, metal); m.position.y = RY; m.castShadow = true; head.add(m); }
  hcyl(0.55, 0.55, 6.5, RY - 3.6); hcyl(1.2, 0.9, 1.2, RY - 7.0);
  const tilt = new THREE.Group(); tilt.position.y = RY - 8.0; tilt.rotation.x = -0.55; head.add(tilt);
  { const hm = new THREE.MeshStandardMaterial({ color: '#c9d3dc', roughness: 0.25, metalness: 0.75 }); R.disposables.push(hm);
    const g1 = new THREE.CylinderGeometry(5.0, 5.5, 1.2, 32), g2 = new THREE.CylinderGeometry(1.3, 1.6, 0.8, 16); R.disposables.push(g1, g2);
    const d1 = new THREE.Mesh(g1, hm); d1.castShadow = true; tilt.add(d1); const d2 = new THREE.Mesh(g2, hm); d2.position.y = 0.9; tilt.add(d2); }
  const nz = R.canvasTex(64, 64); { const g = nz.g; g.fillStyle = '#46505e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffffff';
    for (let r = 6; r < 30; r += 6) { const n = Math.round(r * 1.05); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; g.fillRect(Math.round(32 + Math.cos(a) * r) - 1, Math.round(32 + Math.sin(a) * r) - 1, 3, 3); } } nz.t.needsUpdate = true; }
  const faceMat = new THREE.MeshStandardMaterial({ map: nz.t, roughness: 0.4, metalness: 0.3, emissive: '#4fb4ff', emissiveIntensity: 0, emissiveMap: nz.t }); R.disposables.push(faceMat);
  const face = new THREE.Mesh(new THREE.CircleGeometry(4.6, 28), faceMat); face.rotation.x = Math.PI / 2; face.position.y = -0.62; tilt.add(face); R.disposables.push(face.geometry);
  const HY = RY - 9.4;
  const col = R.glow('#5cc0ff', 16, 0); col.scale.set(0.75, 2.6, 1); col.position.z = JZ + 3;                                               // where the water leaves the head

  // jugs
  const jv = jugV(), jb = new Vox(), jt = new Vox(); for (const q of jv.m.values()) (q.y <= 12 ? jb : jt).set(q.x, q.y, q.z, q.hex);
  const jg = R.geoOf(jb, { jitter: 0.025, center: [-0.5, -0.5, -0.5] }), jtg = R.geoOf(jt, { jitter: 0.03, center: [-0.5, -0.5, -0.5] });
  const topShell = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.82 }); R.disposables.push(topShell);
  const shellF = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false });
  const shellB = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.BackSide });
  const waterG = new THREE.BoxGeometry(9.8, 1, 7.8).translate(0, 0.5, 0), topG = new THREE.BoxGeometry(9.9, 0.3, 7.9);
  const waterM = new THREE.MeshStandardMaterial({ color: '#0f6ad4', roughness: 0.18, metalness: 0, emissive: '#0a56d0', emissiveIntensity: 0.6 });
  const topM = new THREE.MeshStandardMaterial({ color: '#8fdcff', roughness: 0.1, metalness: 0, emissive: '#3aa8ff', emissiveIntensity: 0.7 });
  const lastWM = waterM.clone(), lastTM = topM.clone();
  R.disposables.push(shellF, shellB, waterG, topG, waterM, topM, lastWM, lastTM);
  // paper label: "1 GAL" (says what one jug is; never the total)
  const lt = R.canvasTex(128, 64); { const g = lt.g; g.fillStyle = '#f7f1df'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#2a63c4'; g.fillRect(0, 0, 128, 12); g.fillRect(0, 52, 128, 12);
    g.fillStyle = '#1b2a55'; g.font = 'bold 21px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1 GAL', 64, 33); lt.t.needsUpdate = true; }
  const labelG = new THREE.PlaneGeometry(7.6, 3.8), labelM = new THREE.MeshStandardMaterial({ map: lt.t, roughness: 0.6 }); R.disposables.push(labelG, labelM);
  const cg = R.geoOf(capV(), { jitter: 0.02, center: [-0.5, -0.5, -0.5] });
  const jugs = [];
  for (let i = 0; i < N; i++) { const g = new THREE.Group(); g.position.set(J0 + S * i, FLOOR, JZ); scene.add(g);
    const last = i === N - 1;
    const w = new THREE.Mesh(waterG, last ? lastWM : waterM); w.position.y = 0.35; w.castShadow = true; w.receiveShadow = true; g.add(w);
    const tp = new THREE.Mesh(topG, last ? lastTM : topM); g.add(tp);
    const b = new THREE.Mesh(jg.solid, shellB); b.renderOrder = 1; g.add(b);
    const f = new THREE.Mesh(jg.solid, shellF); f.renderOrder = 2; f.receiveShadow = true; g.add(f);
    const tq = new THREE.Mesh(jtg.solid, topShell); tq.renderOrder = 2; tq.castShadow = true; tq.receiveShadow = true; g.add(tq);
    const lb = new THREE.Mesh(labelG, labelM); lb.position.set(-0.4, 6.2, 5.06); g.add(lb);
    const cap = R.objOf(cg, true, R.glossMat); cap.position.set(0, 18, 0); g.add(cap);
    g.rotation.y = (hash3(i, 4, 1) - 0.5) * 0.12;
    jugs.push({ g, w, tp, cap }); }
  // flood (only past the cap): rises with the count, deeper for bigger guesses, never higher than half a jug
  const floodMax = over ? Math.min(7, 2.1 * Math.log10(to / CAP) + 0.35) : 0;
  const floodM = new THREE.MeshStandardMaterial({ color: '#2b7fd4', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, emissive: '#0d4590', emissiveIntensity: 0.35, depthWrite: false });
  const floodG = new THREE.BoxGeometry(x1 + 64, 1, 29).translate(0, 0.5, 0); R.disposables.push(floodM, floodG);
  const flood = new THREE.Mesh(floodG, floodM); flood.position.set((x1 - 64) / 2, FLOOR, 13.5); flood.renderOrder = 3; flood.visible = false; scene.add(flood);

  // water: falling streak drops + splash bits (one InstancedMesh each, deterministic in t)
  const dropM = new THREE.MeshStandardMaterial({ color: '#a8defa', roughness: 0.12, metalness: 0, emissive: '#3c9cf5', emissiveIntensity: 0.6, transparent: true, opacity: 0.95 });
  R.disposables.push(dropM);
  const ND = lite ? 80 : 130, TP = 0.62, G = 95, V0 = 18;
  const drops = R.cubes(ND, 1, dropM), spl = R.cubes(ND * 2, 0.42, dropM);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  const hide = (im, k) => { M4.makeScale(0, 0, 0); im.setMatrixAt(k, M4); };
  // steam (overlay sprites) + landing sparkle
  const NST = lite ? 10 : 18, steam = R.particles(NST, '#e8f3ff', 13, 0.07), stP = steam.geometry.attributes.position;
  const NSK = lite ? 14 : 28, spark = R.particles(NSK, '#ffe08a', 0.9, 1), skP = spark.geometry.attributes.position;

  // lights: warm bathroom key from the upper left, cool fill, a blue glow under the head
  scene.add(new THREE.HemisphereLight('#a9c2f5', '#25243a', 0.6));
  const key = R.keyLight('#ffe0b8', 1.8, [-45, 80, 95], 75);
  const headL = new THREE.PointLight('#8fd2ff', 0, 60, 1.3); scene.add(headL);
  const dir = new THREE.Vector3(0.3, 0.3, 1).normalize();

  // count -> jugs. p in [0, N]: jug i fills while p goes i -> i+0.8 (last jug: -> N), then the head slides to the next.
  const pAt = (t) => wet ? Math.min(N, N * cnt.frac(t) / FILLK) : 0;
  const fillOf = (i, p) => i < N - 1 ? clamp01((p - i) / 0.8) : clamp01(p - i);
  const headXAt = (p) => { const i = Math.min(N - 1, Math.floor(p)), f = p - i; return J0 + S * i + (i < N - 1 ? S * smooth(clamp01((f - 0.8) / 0.2)) : 0); };
  const tFull = Array.from({ length: N }, (_, i) => { const pf = i < N - 1 ? i + 0.8 : N; return wet ? cnt.tAt(from + (to - from) * Math.min(1, pf / N * FILLK)) : 99; });
  const tOff = cnt.c1;                                                // water shuts off on the guess
  const t0 = 0.14;

  function update(t) {
    const cf = cnt.cntAt(t), count = t >= cnt.c1 ? to : Math.min(to, Math.max(from, Math.floor(cf + 1e-6)));
    const ts = t - cnt.c1, land = ts > 0 ? Math.exp(-2.6 * ts) : 0;
    const p = pAt(t), hx = headXAt(p);
    head.position.x = hx; head.position.z = JZ;
    // camera: trucks right with the pour, then pulls back over the row on the guess
    const camF = Math.max(0, Math.min(lastX - 6, J0 + S * Math.max(0, p - 0.45) - 6));
    const pb = smooth(seg(t, cnt.c1 + 0.02, cnt.c1 + 0.55)), zf = N >= 4 ? (lite ? 0.74 : 0.7) : N >= 2 ? 0.9 : 0.97;
    const camE = Math.max(0, lastX + 14 - R.VW / zf / 2 + 6);
    const cx = lerp(camF, camE, pb), zoom = lerp(1, zf, pb);
    R.look(cx + 2, 3 - 3 * pb, 10, zoom, dir);
    key.position.set(cx - 45, 80, 95); key.target.position.set(cx, -5, 10); key.target.updateMatrixWorld();
    // water on / off
    const on = wet ? clamp01((t - t0) / 0.12) * (t < tOff ? 1 : 0) : 0;
    faceMat.emissiveIntensity = 0.9 * on; col.position.set(hx, (HY + FLOOR + 17) / 2, JZ + 3); col.material.opacity = 0.22 * on; headL.position.set(hx, 2, JZ + 10); headL.intensity = 260 * (wet ? clamp01((t - t0) / 0.12) * Math.exp(-3 * Math.max(0, t - tOff)) : 0);
    // jugs fill, caps pop on when full (last one pops on the guess)
    const fl = over ? floodMax * smooth(seg(t, tFull[N - 1] - 0.05, cnt.c1)) : 0;
    for (let i = 0; i < N; i++) { const J = jugs[i]; const lv = fillOf(i, p); const pouring = on > 0 && Math.abs(hx - (J0 + S * i)) < 3 && lv < 1.02;
      const h = Math.max(0.02, 12.3 * lv); J.w.scale.y = h; J.w.visible = lv > 0.004; J.tp.visible = lv > 0.004;
      J.tp.position.y = 0.35 + h + (pouring ? 0.12 * Math.sin(t * 47 + i) : 0);
      const tc = i === N - 1 ? Math.max(tFull[i], cnt.c1) : tFull[i]; const ct = t - tc;
      if (!wet || ct < 0) { J.cap.visible = false; } else { J.cap.visible = true; const k = clamp01(ct / 0.16); J.cap.position.y = 17.6 + 5 * (1 - k) * (1 - k) + (ct > 0.16 ? 0.5 * Math.exp(-14 * (ct - 0.16)) * Math.abs(Math.sin((ct - 0.16) * 30)) : 0); J.cap.rotation.y = (1 - k) * 2.2; }
      const kick = wet && ct >= 0 ? pulse(ct, 7) : 0; J.g.scale.set(1 + 0.05 * kick, 1 - 0.05 * kick, 1 + 0.05 * kick); }
    const lw = land * (wet ? 1 : 0); lastWM.emissiveIntensity = 0.45 + 1.1 * lw; lastTM.emissiveIntensity = 0.55 + 1.4 * lw;
    flood.visible = fl > 0.03; flood.scale.y = Math.max(0.03, fl);
    duck.position.y = FLOOR + Math.max(0, fl - 1.2) + (fl > 1.2 ? 0.25 * Math.sin(t * 5) : 0); duck.rotation.z = fl > 1.2 ? 0.06 * Math.sin(t * 4) : 0;
    // falling water: each slot k re-spawns every TP seconds; its stream position is frozen at spawn time
    let si = 0;
    for (let k = 0; k < ND; k++) { const ph = (k / ND) * TP + hash3(k, 9, 2) * 0.02; const cyc = Math.floor((t - ph) / TP), born = cyc * TP + ph, age = t - born;
      const bornOn = wet && born >= t0 && born < tOff && cyc >= 0;
      const a = hash3(k, cyc, 11), b = hash3(k, cyc, 12), c = hash3(k, cyc, 13);
      const bx = lerp(headXAt(pAt(born)), hx, 0.97) + (a - 0.5) * 7.2, bz = JZ + 2.2 + (b - 0.5) * 5.6;
      // where it lands: inside the jug under it (its water surface / mouth), else the floor or the flood
      const ji = Math.round((bx - J0) / S); let tgt = FLOOR + fl, inJug = false;
      if (ji >= 0 && ji < N && Math.abs(bx - (J0 + S * ji)) < 6) { tgt = FLOOR + 17.5; inJug = true; }
      const fall = HY - tgt, tl = (-V0 + Math.sqrt(V0 * V0 + 2 * G * fall)) / G;
      if (bornOn && age < tl) { const y = HY - V0 * age - 0.5 * G * age * age; const conv = inJug ? 1 - 0.55 * clamp01(age / tl) : 1;
        const jx = inJug ? J0 + S * ji : bx; const x = jx + (bx - jx) * conv, z = JZ + (bz - JZ) * conv; const v = V0 + G * age;
        P3.set(x, y, z); S3.set(0.55, Math.min(2.8, 0.7 + v * 0.035), 0.55); M4.compose(P3, Q, S3); drops.setMatrixAt(k, M4); }
      else hide(drops, k);
      // two splash bits per drop after it lands
      const sa = age - tl;
      for (let s = 0; s < 2; s++, si++) { const life = 0.26 + 0.1 * hash3(k, cyc, 20 + s);
        if (!bornOn || sa < 0 || sa > life) { hide(spl, si); continue; }
        const ang = (hash3(k, cyc, 30 + s) + s * 0.5) * Math.PI * 2, sp = 6 + 8 * hash3(k, cyc, 40 + s); const jx = inJug ? J0 + S * ji : bx;
        P3.set(jx + Math.cos(ang) * sp * sa * 0.7 + (inJug ? 0 : (c - 0.5) * 2), tgt + (12 + 8 * c) * sa - 0.5 * G * 0.7 * sa * sa + 0.2, (inJug ? JZ : bz) + Math.sin(ang) * sp * sa * 0.7);
        const sc = 1 - sa / life; S3.set(sc, sc, sc); M4.compose(P3, Q, S3); spl.setMatrixAt(si, M4); } }
    drops.instanceMatrix.needsUpdate = true; spl.instanceMatrix.needsUpdate = true;
    // steam builds while the water runs, drifts up and right
    const steamK = wet ? smooth(seg(t, 0.3, 1.6)) * (1 - 0.5 * smooth(seg(t, tOff, D))) : 0;
    for (let k = 0; k < NST; k++) { const a = hash3(k, 1, 8), b = hash3(k, 2, 8), c = hash3(k, 3, 8); const u = ((t * (0.18 + 0.08 * c) + a) % 1);
      stP.setXYZ(k, cx - 40 + 84 * b + 6 * u, -14 + 50 * u, 16 + 6 * c); }
    stP.needsUpdate = true; steam.material.opacity = 0.075 * steamK;
    // gold sparkle off the last cap when the count lands
    for (let k = 0; k < NSK; k++) { const a = hash3(k, 1, 6), b = hash3(k, 2, 6), c = hash3(k, 3, 6); const life = ts / (0.45 + 0.3 * c);
      if (!wet || ts < 0 || life > 1) { skP.setXYZ(k, 0, -999, 0); continue; } const ang = a * Math.PI * 2, r = (5 + 9 * b) * Math.sqrt(life);
      skP.setXYZ(k, lastX + Math.cos(ang) * r, FLOOR + 19 + Math.sin(ang) * r * 0.8 + 3 * life, JZ + 6); }
    skP.needsUpdate = true; spark.material.opacity = 1;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
