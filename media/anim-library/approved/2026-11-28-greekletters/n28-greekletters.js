// Nov 28 (Kytheros Day 19) Q5: how many letters are in the Greek alphabet?
// Night on the Acropolis: the floodlit Parthenon (eight Doric columns, triglyph frieze, pediment) glows gold on its rock
// under the starry sky. In front runs a marble stylobate with a Greek-key band. Every tick one gilded marble capital drops
// onto the ledge in alphabet order (Α, Β, Γ, Δ, Ε ...) with a thud, a dust puff and a gold flash, while the camera trucks
// right along the row and the temple drifts behind. On the guess a gold shimmer ripples down the whole row.
// Count UP from 0 to the guess. Never hints at the answer: at most CAP letters are built (the counter still runs to the
// real guess), so the row never reaches the end of the alphabet.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './models-n28-greekletters.js';

export const UNIT = 'LETTERS';
export const UNIT1 = 'LETTER';
const D = 3.45, OUT0 = 3.15, CAP = 20, LS = 1.3, GAP = 17;

// 5x7 capitals in alphabet order (row 0 = top). Only the first CAP are ever built.
const GLYPHS = [
  ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], // Alpha
  ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'], // Beta
  ['#####', '#....', '#....', '#....', '#....', '#....', '#....'], // Gamma
  ['..#..', '.#.#.', '.#.#.', '#...#', '#...#', '#...#', '#####'], // Delta
  ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], // Epsilon
  ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'], // Zeta
  ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], // Eta
  ['.###.', '#...#', '#...#', '#.#.#', '#...#', '#...#', '.###.'], // Theta
  ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'], // Iota
  ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], // Kappa
  ['..#..', '.#.#.', '.#.#.', '#...#', '#...#', '#...#', '#...#'], // Lambda
  ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], // Mu
  ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'], // Nu
  ['#####', '.....', '.....', '.###.', '.....', '.....', '#####'], // Xi
  ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], // Omicron
  ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'], // Pi
  ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'], // Rho
  ['#####', '#....', '.#...', '..#..', '.#...', '#....', '#####'], // Sigma
  ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], // Tau
  ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], // Upsilon
];

// ---------- models ----------
function letterV(i) { const v = new Vox(); const g = GLYPHS[i];
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) { if (g[gy][gx] !== '#') continue;
    for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let z = 0; z < 4; z++) { const x = gx * 2 + dx, y = (6 - gy) * 2 + dy;
      v.set(x, y, z, z === 3 ? (hash3(x, y, i) < 0.12 ? '#ffe08a' : '#f2c14e') : (hash3(x, y + z, i + 9) < 0.2 ? '#e6dfd0' : '#f1ebdf')); } }
  return v; }
function ledgeSeg(len) { const v = new Vox(); // marble steps; the top riser carries a gilded Greek-key (meander) band
  const mar = (x, y, z) => { const r = hash3(x >> 1, y, z >> 1); return r < 0.08 ? '#d6cfc0' : r < 0.5 ? '#ece6da' : '#e4ddcf'; };
  v.box(0, -10, 12, len - 1, -1, 16, mar); v.box(0, -2, -4, len - 1, -1, 11, mar);
  v.box(0, -14, 17, len - 1, -11, 21, mar); v.box(0, -11, 13, len - 1, -11, 16, mar);
  v.box(0, -18, 22, len - 1, -15, 26, mar); v.box(0, -15, 18, len - 1, -15, 21, mar);
  v.box(0, -22, 27, len - 1, -19, 31, mar); v.box(0, -19, 23, len - 1, -19, 26, mar);
  const K = ['######', '......', '#####.', '#...#.', '#.#.#.', '#.###.', '#.....', '######'];
  for (let x = 0; x < len; x++) for (let r = 0; r < 8; r++) v.set(x, -2 - r, 16, K[r][x % 6] === '#' ? '#c79a36' : '#efe9dd');
  return v; }
function parthenon() { const v = new Vox(); const M = '#f3d08c', Md = '#d9ab62', Ml = '#ffe2a8', IN = '#3a271c';
  // three-step crepidoma
  v.box(-3, 0, -14, 74, 0, 12, Md); v.box(-2, 1, -13, 73, 1, 11, M); v.box(-1, 2, -12, 72, 2, 10, Ml);
  // dark cella wall behind the colonnade
  v.box(4, 3, -8, 67, 29, -8, (x, y) => (y % 4 === 0 ? '#4a3424' : IN));
  // eight fluted Doric columns (front) + a back row peeking through
  for (let k = 0; k < 8; k++) { const cx = 4 + k * 9;
    for (let y = 3; y <= 27; y++) { const taper = y > 22 ? 0 : 0; for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) === 2 && Math.abs(z) === 2) continue; if (Math.abs(x) - taper > 2) continue;
      v.set(cx + x, y, z, (x + 2) % 2 === 0 ? M : Md); } }
    v.box(cx - 3, 28, -3, cx + 3, 28, 3, Ml); v.box(cx - 2, 27, -2, cx + 2, 27, 2, M);
    for (let y = 3; y <= 27; y++) { v.set(cx, y, -11, Md); v.set(cx + 1, y, -11, M); } }
  // architrave, triglyph frieze, cornice
  v.box(-1, 29, -12, 72, 31, 3, M); for (let x = -1; x <= 72; x++) v.set(x, 31, 4, Md);
  for (let x = -1; x <= 72; x++) for (let y = 32; y <= 35; y++) { const p = ((x + 1) % 9 + 9) % 9; const tri = p < 3; v.set(x, y, 3, tri ? (p === 1 ? '#7a5a36' : '#9a7648') : (hash3(x, y, 2) < 0.5 ? '#e8c27e' : '#f0cc88')); v.box(x, y, -12, x, y, 2, M); }
  v.box(-2, 36, -13, 73, 37, 5, Ml);
  // pediment: raking cornice + recessed tympanum
  for (let j = 0; j <= 11; j++) { const x0 = Math.round(-2 + j * 3.2), x1 = Math.round(73 - j * 3.2); if (x0 > x1) break;
    for (let x = x0; x <= x1; x++) { const edge = x - x0 < 3 || x1 - x < 3 || j === 11; v.set(x, 38 + j, edge ? 5 : 3, edge ? Ml : '#c8995a'); v.box(x, 38 + j, -13, x, 38 + j, edge ? 4 : 2, M); } }
  return v; }
function rock() { const v = new Vox(); // the Acropolis: flat-topped limestone outcrop with a floodlit wall
  for (let x = -40; x <= 112; x++) { const e = Math.min(x + 40, 112 - x); const drop = e < 18 ? Math.round((18 - e) * 1.3 + hash3(x, 1, 1) * 3) : Math.round(hash3(x >> 2, 2, 1) * 2);
    const top = -1 - drop; for (let y = -34; y <= top; y++) for (const z of [8, 9, 10]) { const wall = y > top - 10 && e > 12;
      v.set(x, y, z, wall ? (y === top ? '#f0d8a4' : ((y - top) % 3 === 0 || (x + (((y - top) / 3) | 0) * 3) % 6 === 0) ? '#b88f58' : hash3(x, y, 7) < 0.3 ? '#dcb97e' : '#d2ad72') : (hash3(x >> 1, y >> 1, 3) < 0.35 ? '#6e5c48' : hash3(x, y, 4) < 0.5 ? '#5a4a3a' : '#4c3f33')); }
    v.box(x, -34, -14, x, top, 7, '#4c3f33'); }
  return v; }
function cypress(h, seed) { const v = new Vox(); v.box(0, 0, 0, 0, 2, 0, '#2a1e16');
  for (let y = 2; y <= h; y++) { const r = y < h * 0.3 ? 1.6 : lerp(1.8, 0.3, (y - h * 0.3) / (h * 0.7)); for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) <= r + 0.2) v.set(x, y, z, hash3(x + seed, y, z) < 0.3 ? '#1e3a28' : '#16301f'); }
  return v; }
function olive(seed) { const v = new Vox(); v.line([0, 0, 0], [1, 4, 0], '#3a2c20'); v.line([1, 4, 0], [-1, 6, 0], '#3a2c20');
  for (let x = -5; x <= 5; x++) for (let y = 4; y <= 10; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x / 5, (y - 7) / 3.2, z / 3); if (d < 1 && hash3(x + seed, y, z) < 0.8) v.set(x, y, z, hash3(x, y + seed, z) < 0.4 ? '#4a5e3a' : '#3a4c2e'); }
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 18, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 96, exposure: 1.08, envI: 0.22, ao: 0.4 }); const { scene } = R;
  const cnt = counter({ from, to, c0: 0.12, c1: to <= 3 ? 0.5 + 0.35 * to : 2.45 });
  const NC = Math.min(to, CAP); const bt = cnt.beats(NC); const xOf = (i) => i * GAP;
  // --- backdrop: Acropolis + Parthenon + trees, locked to the camera with a slow drift (kept the same size on screen
  //     when the camera pulls back at the end) ---
  const far = new THREE.Group(); scene.add(far);
  const PS = 0.7; const par = R.vobj(parthenon(), { scale: PS, shadow: false }); par.position.set(-35.5 * PS, 0, 0); far.add(par);
  const rk = R.vobj(rock(), { scale: PS, shadow: false }); rk.position.set(-35.5 * PS, 0, 0); far.add(rk);
  const halo = R.glow('#ffb45a', 120, 0.22, far); halo.position.set(0, 14, -20);
  const halo2 = R.glow('#ffd28a', 60, 0.18, far); halo2.position.set(0, 16, -10);
  const ups = []; for (let k = 0; k < 8; k++) { const g = R.glow('#ffc070', 9, 0.5, far); g.position.set((-31.5 + k * 9) * PS, 2, 10); ups.push(g); }
  for (let k = 0; k < (lite ? 8 : 14); k++) { const side = k % 2 ? 1 : -1; const x = side * (34 + (k >> 1) * 7 + hash3(k, 1, 5) * 4); const isC = hash3(k, 2, 5) < 0.55;
    const o = R.vobj(isC ? cypress(12 + Math.round(hash3(k, 3, 5) * 8), k) : olive(k), { scale: 0.75, shadow: false }); o.position.set(x, -14 - (k >> 1) * 1.6 + hash3(k, 4, 5) * 2, 16 + hash3(k, 5, 5) * 6); far.add(o); }
  // --- near: marble stylobate with the letter row ---
  const x0 = -70, x1 = Math.max(1, NC) * GAP + 90; const SEGL = 64; const segG = R.geoOf(ledgeSeg(SEGL), {});
  for (let x = x0; x < x1; x += SEGL) { const o = R.objOf(segG, true); o.position.set(x, 0, -8); scene.add(o); }
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(2000, 120), new THREE.MeshStandardMaterial({ color: '#232736', roughness: 0.95 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, -22, 80); scene.add(plaza); R.disposables.push(plaza.geometry, plaza.material);
  const letMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, emissive: '#ffb428', emissiveIntensity: 0 }); R.disposables.push(letMat);
  const letters = []; for (let i = 0; i < NC; i++) { const o = R.objOf(R.geoOf(letterV(i), { scale: LS, center: [5, 0, 2] }), true, letMat); const g = new THREE.Group(); g.add(o); g.position.set(xOf(i), 0, 0); g.visible = false; scene.add(g);
    const fl = R.glow('#ffcc55', 34, 0); fl.position.set(xOf(i), 6, -3); const sh = R.glow('#ffe7a0', 26, 0); sh.position.set(xOf(i), 10, 4); letters.push({ g, fl, sh, b: bt[i] }); }
  // dust: tiny marble cubes kicked up on each landing
  const PER = lite ? 6 : 10, ND = NC * PER; const dust = ND ? R.cubes(ND, 0.7, new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.8 })) : null; if (dust) R.disposables.push(dust.material);
  const AX = new THREE.Vector3(0.3, 1, 0.2).normalize(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3();
  // lights: cool moon + warm landing light that follows the newest letter
  scene.add(new THREE.HemisphereLight('#7a8cc8', '#2a2418', 0.75));
  const key = R.keyLight('#c8d4ff', 1.35, [-60, 90, 90], 170);
  const fillW = new THREE.DirectionalLight('#ffd9a0', 0.45); fillW.position.set(40, 20, 80); scene.add(fillW);
  const land = new THREE.PointLight('#ffc860', 0, 50, 1.4); scene.add(land);
  const dir = new THREE.Vector3(-0.16, 0.2, 1).normalize(); const RT = new THREE.Vector3(), UP = new THREE.Vector3();
  const DROP = 0.17;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, to <= CAP ? Math.floor(cf + 1e-6) : Math.round(cf))); const ts = t - cnt.c1; // count <= CAP: the count ticks exactly as each letter lands
    const lf = NC * cnt.frac(t); const newest = Math.max(0, lf - 1);
    // camera trucks right with the newest letter; on the guess it pulls back to show the whole inscription
    const endK = smooth(seg(t, cnt.c1 - 0.15, cnt.c1 + 0.5)); const rowW = Math.max(0, NC - 1) * GAP + 13;
    const zEnd = Math.min(1, 84 / (rowW + 14)); const zoom = Math.exp(lerp(0, Math.log(zEnd), endK));
    const cxRun = Math.max(24, xOf(newest) - 18), cxEnd = NC ? (rowW - 13) / 2 : 24;
    const cx = lerp(cxRun, cxEnd, endK); const zq = (1 - zoom) / 0.7; const Yb = lerp(-18, -36, clamp01(zq)); const ty = -Yb / zoom;
    key.target.position.set(cx, 0, 0); key.position.set(cx - 60, 90, 90);
    R.look(cx, ty, 0, zoom, dir);
    RT.set(1, 0, 0).applyQuaternion(R.cam.quaternion); UP.set(0, 1, 0).applyQuaternion(R.cam.quaternion);
    const Ox = lerp(10 - 0.05 * (cxRun - 24), 0, endK), Oy = lerp(6, Yb + 18 * zoom + 17, endK * clamp01(zq * 4));
    letMat.emissiveIntensity = 0.42 * endK * clamp01(zq * 1.6); const fs = (1 + 0.12 * endK * clamp01(zq)) / zoom;
    far.scale.setScalar(fs); far.position.set(cx, ty, 0).addScaledVector(RT, Ox * fs).addScaledVector(UP, Oy * fs).addScaledVector(dir, -300);
    halo.material.opacity = 0.2 + 0.08 * (ts > 0 ? pulse(ts, 3) : 0);
    ups.forEach((g, k) => { g.material.opacity = 0.42 + 0.06 * Math.sin(t * 2 + k); });
    let li = 0;
    letters.forEach((L, i) => { const s = t - (L.b - DROP); if (s < 0) { L.g.visible = false; L.fl.material.opacity = 0; L.sh.material.opacity = 0; return; }
      L.g.visible = true; const d = clamp01(s / DROP); const after = s - DROP;
      const hop = ts > 0 ? Math.max(0, Math.sin(clamp01((ts - i * 0.03) / 0.28) * Math.PI)) : 0;
      L.g.position.y = 34 * (1 - d * d) + 1.8 * hop; const sq = after > 0 ? pulse(after, 10) : 0;
      L.g.scale.set(1 + 0.16 * sq, 1 - 0.2 * sq, 1 + 0.16 * sq);
      L.fl.material.opacity = after > 0 ? 0.55 * pulse(after, 6) : 0;
      const shim = ts > 0 ? pulse(Math.max(0, ts - i * 0.03 - 0.02), 5) * (ts - i * 0.03 > 0 ? 1 : 0) : 0; L.sh.material.opacity = 0.45 * shim; L.sh.position.y = 10 + L.g.position.y;
      if (after > 0) li = i;
      if (dust) for (let k = 0; k < PER; k++) { const id = i * PER + k; const a = after; if (a <= 0 || a > 0.7) { M4.makeScale(0, 0, 0); dust.setMatrixAt(id, M4); continue; }
        const ang = (k / PER) * Math.PI * 2 + hash3(i, k, 1); const sp = 14 + hash3(i, k, 2) * 12; V.set(xOf(i) + Math.cos(ang) * sp * a * 0.7, 0.5 + (9 + hash3(i, k, 3) * 8) * a - 30 * a * a, 4 + Math.sin(ang) * sp * a * 0.5);
        const z = Math.max(0, 1 - a / 0.7) * (0.6 + hash3(i, k, 4)); Q.setFromAxisAngle(AX, a * 8 + k); SC.set(z, z, z); M4.compose(V, Q, SC); dust.setMatrixAt(id, M4); } });
    if (dust) dust.instanceMatrix.needsUpdate = true;
    const lastAfter = NC ? t - letters[li].b : -1; land.position.set(NC ? xOf(li) : 0, 12, 16); land.intensity = NC && lastAfter > 0 ? 160 * pulse(lastAfter, 4) + 40 + (ts > 0 ? 120 * pulse(ts, 3) : 0) : 0;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  letters.forEach((L) => { L.g.visible = true; }); try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
export default createScene;
