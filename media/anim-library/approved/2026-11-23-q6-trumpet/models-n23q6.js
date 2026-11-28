// Nov 23 Q6 (trumpet valves) voxel models: the brass trumpet (plain tube + per-valve units + pistons, built to the player's count),
// musical-note sprite, jazz-club stage floor, open trumpet case, night skyline. Imports only ./voxel.js and ./models.js.
import { Vox, hash3, rng } from './voxel.js';

export const TC = {
  b1: '#f4bc2c', b2: '#d48e1a', b3: '#a86a12', b4: '#7a480c', bh: '#ffe586', bw: '#fff3b8',
  silver: '#dfe4f2', silverD: '#aab2c8', silverH: '#ffffff', pearl: '#fbf8ee', pearlD: '#d9d4c2',
  dark: '#2a1a08', bore: '#1c0f06',
  case: '#1d1a34', caseL: '#2c2850', caseTrim: '#d89a1e', velvet: '#b8283c', velvetD: '#8a1a2e', velvetL: '#d8485a',
  plank: '#8a5a34', plankL: '#a8703e', plankD: '#6a4226', plankE: '#4a2c18', gold: '#ffc21a',
  bldg: '#232a6b', bldgL: '#2f3a86', bldgD: '#1b2150', win: '#ffd96a', winD: '#ff9a3a',
};

/** Brass shading from the offset (dy up, dz toward camera) from the tube axis, normalised by radius. */
function brassAt(dy, dz, dx = 0) {
  const k = (dy * 0.8 + dz * 0.5 - dx * 0.25);
  return k > 0.88 ? TC.bw : k > 0.58 ? TC.bh : k > 0.12 ? TC.b1 : k > -0.3 ? TC.b2 : k > -0.65 ? TC.b3 : TC.b4;
}

/** Sweep a round tube of radius r (voxels) along a polyline; shades by offset from the nearest axis point. */
export function sweep(v, pts, rOf, shade = brassAt) {
  const best = new Map();
  const nSeg = pts.length - 1;
  for (let s = 0; s < nSeg; s++) {
    const a = pts[s], b = pts[s + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const steps = Math.max(1, Math.ceil(len / 0.35));
    for (let i = 0; i <= steps; i++) {
      const k = i / steps; const c = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; const R = typeof rOf === 'function' ? rOf(s + k, c) : rOf;
      const R1 = Math.ceil(R + 0.5);
      for (let x = Math.round(c[0]) - R1; x <= Math.round(c[0]) + R1; x++) for (let y = Math.round(c[1]) - R1; y <= Math.round(c[1]) + R1; y++) for (let z = Math.round(c[2]) - R1; z <= Math.round(c[2]) + R1; z++) {
        const dx = x - c[0], dy = y - c[1], dz = z - c[2]; const d = Math.hypot(dx, dy, dz); if (d > R + 0.2) continue;
        const key = `${x},${y},${z}`; const o = best.get(key); if (!o || d / R < o.q) best.set(key, { x, y, z, q: d / R, dx: dx / R, dy: dy / R, dz: dz / R });
      }
    }
  }
  for (const o of best.values()) v.set(o.x, o.y, o.z, shade(o.dy, o.dz, o.dx));
  return v;
}

/** Valve-run geometry for a count n (n valves; run is at least 3 slots so a tiny guess doesn't change the silhouette). */
export function layout(n) {
  const P = n <= 6 ? 7 : n <= 12 ? 5.5 : n <= 25 ? 4.4 : 3.6;
  const slots = Math.max(3, n); const rv = Math.min(2.7, P * 0.38);
  const xv0 = 14, Lr = slots * P, xv1 = xv0 + Lr, xl = xv0 - 3, xr = xv1 + 3, xb0 = xv1 + 7, LB = 27;
  return { P, slots, rv, xv0, Lr, xv1, xl, xr, xb0, LB, xEnd: xb0 + LB, bowR: 6.5, yBot: -13, zBack: -4 };
}

/** The plain horn: mouthpiece, leadpipe, valve-run tube (no valves yet), coil, flared bell. Bell points +x, up is +y, z toward the camera. */
export function trumpetBody(n) {
  const L = layout(n); const v = new Vox();
  const top = (x) => [x, 0, 0];
  // mouthpiece: silver cup (open ring, deep bore) then the shank
  for (let x = -4; x <= 1; x++) { const r = x <= -3 ? 2.9 - (x + 4) * 0.2 : 2.2 - (x + 3) * 0.12; const rin = x <= -3 ? 1.9 - (x + 4) * 0.3 : 0;
    for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(y, z); if (d > r + 0.1 || d < rin) continue;
      const k = (y * 0.8 + z * 0.5) / Math.max(1, r); v.set(x, y, z, x === -4 ? TC.silverH : k > 0.55 ? TC.silverH : k > -0.1 ? TC.silver : TC.silverD); } }
  // lead pipe + valve run + feeder to the bell (one continuous tube along the top)
  sweep(v, [top(1), top(L.xb0 + 0.5)], (s, c) => (c[0] < 12 ? 1.25 + (c[0] - 1) * 0.045 : 1.9));
  // collars where the run starts/ends
  for (const x of [L.xv0 - 1, L.xv1 + 1]) sweep(v, [[x, 0, 0], [x + 0.6, 0, 0]], 2.35, (dy, dz) => brassAt(dy, dz) === TC.b4 ? TC.b3 : brassAt(dy, dz));
  // the coil: left bow, bottom run, right bow (bottom run sits a little behind the top run)
  const arcL = [], arcR = []; const N = 14;
  for (let i = 0; i <= N; i++) { const p = i / N, a = p * Math.PI;
    arcL.push([L.xl - L.bowR * Math.sin(a), -L.bowR * (1 - Math.cos(a)), L.zBack * p]);
    arcR.push([L.xr + L.bowR * Math.sin(a), L.yBot + L.bowR * (1 - Math.cos(a)) , L.zBack * (1 - p)]); }
  sweep(v, [...arcL, ...arcR], 1.65);
  // tuning-slide ring on the left bow + a water-key lever on the bottom run
  sweep(v, [[L.xl - L.bowR - 0.3, -L.bowR, L.zBack * 0.5 - 0.3], [L.xl - L.bowR + 0.7, -L.bowR, L.zBack * 0.5 - 0.3]], 2.1, (dy, dz) => TC.b3);
  v.box(L.xl + 6, L.yBot - 2, L.zBack + 1, L.xl + 7, L.yBot - 1, L.zBack + 2, TC.b2); v.set(L.xl + 8, L.yBot - 3, L.zBack + 2, TC.silver); v.set(L.xl + 6, L.yBot - 3, L.zBack + 2, TC.silver);
  // finger-hook ring on the leadpipe side
  sweep(v, [[L.xl + 1, -1, 1], [L.xl + 1, -5, 2.5], [L.xl + 1.2, -5, 5], [L.xl + 1.2, -2, 5.2]], 0.8, (dy, dz) => TC.b2);
  // bell: hollow flare, bright rolled rim, dark inside
  const bellR = (u) => 1.9 + 8.3 * Math.pow(u, 2.7);
  for (let i = 0; i <= L.LB * 2; i++) { const u = i / (L.LB * 2); const x = Math.round(L.xb0 + u * L.LB); if (i > 0 && x === Math.round(L.xb0 + (i - 1) / (L.LB * 2) * L.LB)) { /* same slab handled by overwrite */ }
    const R = bellR(u); const R1 = Math.ceil(R + 1);
    for (let y = -R1; y <= R1; y++) for (let z = -R1; z <= R1; z++) { const d = Math.hypot(y, z); const wall = u > 0.93 ? 2.1 : (u < 0.15 ? 9 : 1.25);
      if (d > R + 0.15 || d < R - wall) continue; const inner = d < R - 0.55 && u > 0.2;
      if (u > 0.955 && d > R - 1.6) { v.set(x, y, z, brassAt(y / R, z / R) === TC.b4 ? TC.b3 : (hash3(y, z, x) < 0.5 ? TC.bh : TC.bw)); continue; }   // rolled rim
      if (inner) { const kk = (y * 0.5 - z * 0.3) / R; v.set(x, y, z, u > 0.6 ? (kk > 0.2 ? TC.b4 : TC.dark) : TC.bore); continue; }
      v.set(x, y, z, brassAt(y / R, z / R, 0.2)); } }
  // bell braces: a strap from the bell neck down to the right bow
  sweep(v, [[L.xb0 + 4, -2.3, -0.3], [L.xr + 3.5, -8, -1.6]], 0.75, (dy, dz) => TC.b2);
  return { vox: v, L };
}

/** One valve unit centred on the tube axis (x=0,y=0): casing, rings, and its tuning-slide U hanging below. */
export function valveUnit(L, i) {
  const v = new Vox(); const r = L.rv; const R = Math.round(r);
  const shade = (dx, dz, dy) => { const k = (-dx * 0.7 + dz * 0.4 + dy * 0.2) / Math.max(1, r); return k > 0.75 ? TC.bw : k > 0.4 ? TC.bh : k > -0.1 ? TC.b1 : k > -0.55 ? TC.b2 : TC.b3; };
  for (let y = -3; y <= 6; y++) for (let x = -R - 1; x <= R + 1; x++) for (let z = -R - 1; z <= R + 1; z++) {
    const d = Math.hypot(x, z); const ring = (y >= 5 && y <= 6) || y === -3 || y === -2; const rr = ring ? r + 0.55 : r; if (d > rr + 0.1) continue;
    let c = shade(x, z, y); if (ring) c = (y === 6 || y === -3) ? (hash3(x, y, z) < 0.5 ? TC.silverH : TC.silver) : TC.b3; v.set(x, y, z, c); }
  // guide cap on top: silver collar the piston slides through
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, z); if (d <= r * 0.55 + 0.1 && d >= 0) v.set(x, 7, z, d < 0.6 ? TC.dark : TC.silver); }
  // slide: a U tube hanging below, a little different depth per valve
  const dep = 5 + (i % 3) * 1.6, w = Math.max(1.0, r * 0.62);
  sweep(v, [[-w, -3.5, 0], [-w, -3.5 - dep, 0], [w, -3.5 - dep, 0], [w, -3.5, 0]], 0.82 + r * 0.06, (dy, dz) => (dy > 0.4 ? TC.bh : dy > -0.3 ? TC.b1 : TC.b2));
  return v;
}

/** Piston: silver stem + mother-of-pearl finger button with a gold collar. Origin at the casing's guide cap (y = 0). */
export function piston(L) {
  const v = new Vox(); const r = L.rv; const rb = Math.max(1.55, r * 0.78);
  for (let y = 0; y <= 4; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { if (Math.hypot(x, z) <= 0.95) v.set(x, y, z, x < 0 ? TC.silverH : TC.silver); }
  for (let y = 4; y <= 6; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, z); const rr = y === 4 ? rb : y === 5 ? rb : rb - 0.5; if (d > rr + 0.05) continue;
    v.set(x, y, z, y === 4 ? TC.b1 : y === 6 ? (x < 0 ? TC.silverH : TC.pearl) : (x < 0 ? TC.pearl : TC.pearlD)); }
  return v;
}

/** Eighth note sprite (white; tinted by instance colour), 2 deep. Origin at the note head centre. */
export function note(big = false) {
  const v = new Vox(); const s = big ? 1 : 1;
  for (let x = -3; x <= 2; x++) for (let y = -2; y <= 2; y++) { const u = (x + 0.5) / 2.9, w = (y - 0.35 * x * 0.0) / 1.9; const r = u * u + w * w; if (r <= 1.0) for (let z = 0; z <= 1; z++) v.set(x, y, z, '#ffffff'); }
  v.box(2, 0, 0, 2, 9, 1, '#ffffff');
  for (const [x, y] of [[3, 9], [4, 8], [5, 7], [5, 6], [5, 5], [4, 4]]) { v.set(x, y, 0, '#ffffff'); v.set(x, y, 1, '#ffffff'); v.set(x, y - 1, 0, '#ffffff'); }
  v.box(2, 9, 0, 3, 9, 1, '#ffffff');
  return v;
}

/** Jazz-club stage floor: wide planks running along x, lit edge trim, thick front face. Top surface at y = 0. */
export function stageFloor(x0, x1, z0, z1) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const row = Math.floor((z - z0) / 4), seam = (z - z0) % 4 === 0; const h = hash3(Math.floor((x + row * 17) / 9), row, 3);
    const joint = ((x + row * 11) % 18 === 0);
    let c = seam || joint ? TC.plankD : (h < 0.33 ? TC.plank : h < 0.66 ? TC.plankL : TC.plank); if (!seam && hash3(x, 1, z) < 0.07) c = TC.plankD;
    if (z === z1) c = TC.gold; else if (z === z1 - 1) c = TC.plankE;
    v.set(x, 0, z, c);
    for (let y = -1; y >= -4; y--) v.set(x, y, z, z === z1 ? (y === -1 ? TC.gold : TC.plankL) : TC.plankE); }
  return v;
}

/** Open trumpet case, tilted lid not included. Local: x -17..17, y 0..5, z -8..8. Velvet inside with a horn-shaped hollow. */
export function trumpetCase() {
  const v = new Vox();
  for (let x = -17; x <= 17; x++) for (let z = -8; z <= 8; z++) for (let y = 0; y <= 5; y++) {
    const edge = Math.abs(x) >= 16 || Math.abs(z) >= 7; const rim = y === 5;
    if (y === 5 && !edge) continue;
    let c = y === 0 ? TC.case : edge ? (rim ? TC.caseTrim : (hash3(x, y, z) < 0.5 ? TC.caseL : TC.case)) : TC.case; if (y < 5 && !edge) continue; v.set(x, y, z, c); }
  for (let x = -16; x <= 16; x++) for (let z = -7; z <= 7; z++) {
    const hollow = Math.abs(z + 1 + Math.sin(x * 0.25) * 2.0) < 2.4 + Math.max(0, (x - 6) * 0.22) && x > -12 || (x > -14 && x < -4 && Math.abs(z - 3.5) < 2.2 && x < -2 && Math.abs(x + 9) > 0 && false);
    const y = hollow ? 2 : 4; const rid = hash3(x >> 1, 4, z) < 0.15; v.set(x, y, z, hollow ? TC.velvetD : (rid ? TC.velvetL : TC.velvet)); for (let yy = 1; yy < y; yy++) v.set(x, yy, z, TC.case); }
  for (const x of [-9, 0, 9]) for (const s of [-1, 1]) { v.set(x, 4, 7 * s, TC.silver); v.set(x, 5, 7 * s, TC.silverH); }   // latches
  return v;
}
export function caseLid() {
  const v = new Vox();
  for (let x = -17; x <= 17; x++) for (let y = 0; y <= 13; y++) for (let z = 0; z <= 1; z++) { const edge = Math.abs(x) >= 16 || y >= 12 || y <= 0;
    v.set(x, y, z, z === 0 ? (edge ? TC.caseTrim : (hash3(x, y, 1) < 0.5 ? TC.caseL : TC.case)) : (edge ? TC.caseL : (hash3(x, y, 5) < 0.2 ? TC.velvetL : TC.velvet))); }
  return v;
}

/** Night skyline strip (buildings with lit windows; window voxels glow). Faces +z, base y = 0. */
export function skyline(w, seed = 5) {
  const v = new Vox(), r = rng(seed); let x = -w / 2;
  while (x < w / 2) { const bw = 7 + Math.floor(r() * 9), bh = 16 + Math.floor(r() * 30); const col = r() < 0.5 ? TC.bldg : TC.bldgL;
    for (let i = 0; i < bw; i++) for (let y = 0; y < bh; y++) { const wx = i % 3 === 1, wy = y % 4 === 2 && y > 3 && y < bh - 2; const lit = wx && wy && r() < 0.5;
      v.set(Math.round(x) + i, y, 0, lit ? (r() < 0.7 ? TC.win : TC.winD) : (i === 0 || i === bw - 1 ? TC.bldgD : col), lit); }
    if (r() < 0.35) { const ax = Math.round(x) + 1 + Math.floor(r() * (bw - 2)); v.box(ax, bh, 0, ax, bh + 3 + Math.floor(r() * 4), 0, TC.bldgD); }
    x += bw + Math.floor(r() * 3); }
  return v;
}

/** Stage mic on a boom-less stand: round iron base, thin pole, silver grille head tilted toward the horn. Base at y = 0. */
export function micStand() {
  const v = new Vox();
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, z); if (d <= 4.6) v.set(x, 0, z, d > 3.6 ? '#3a3a58' : '#2a2a44'); if (d <= 3) v.set(x, 1, z, '#2a2a44'); }
  for (let y = 1; y <= 30; y++) { v.set(0, y, 0, y < 3 ? '#8f96b0' : (y % 7 === 0 ? TC.silverH : '#b9c0d6')); }
  v.box(-1, 30, -1, 1, 31, 1, '#6a7090');
  for (let x = -2; x <= 2; x++) for (let y = 31; y <= 38; y++) for (let z = -2; z <= 2; z++) { const d = Math.hypot(x, (y - 35) * 0.8, z); if (d > 2.6) continue; v.set(x, y, z, (x + y + z) & 1 ? '#c5cbe0' : '#9aa2bc'); }
  v.box(-1, 39, -1, 1, 39, 1, '#e8ecf8'); v.box(-1, 30, -2, 1, 30, -2, '#6a7090');
  return v;
}
/** Black stage monitor wedge with a speaker grille on the sloped face. Faces +z. */
export function wedge() {
  const v = new Vox();
  for (let x = -9; x <= 9; x++) for (let z = -5; z <= 5; z++) { const top = Math.round(2 + (5 - z) * 0.55); for (let y = 0; y <= top; y++) {
    const edge = Math.abs(x) === 9 || z === -5 || y === 0; const face = z >= -1 && y >= 1 && y === top - 0 && Math.abs(x) < 8;
    v.set(x, y, z, face ? ((x + z) & 1 ? '#1a1a2e' : '#34344e') : edge ? '#2c2c46' : '#222238'); } }
  for (const x of [-7, 7]) v.set(x, 1, 5, TC.silver);
  return v;
}
