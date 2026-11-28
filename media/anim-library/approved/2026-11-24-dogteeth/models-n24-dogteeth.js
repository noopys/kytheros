// Nov 24 (Kytheros Day 15) dog-teeth voxel models: a howling golden-retriever head (upper head + separate lower jaw so the mouth can open),
// a tooth set (incisor / canine / premolar / molar) and the tooth SLOTS in count order, a moonlit backyard (fence, trees, house, grass, bone, ball).
// Imports only ./voxel.js. Shading of the fur comes from a smoothed-occupancy normal (so overlapping ellipsoids read as one soft form).
import { Vox, hash3 } from './voxel.js';

export const DG = {
  fur: ['#6e3a0c', '#94540f', '#bc7a1a', '#dc9628', '#f0b442', '#ffd070'],
  furL: ['#8c5a1c', '#ae7428', '#cc9038', '#e4ac4c', '#f6c468', '#ffdc92'],
  ear: ['#6a3a0e', '#8a5016', '#a8681e', '#c4822c', '#dc9c3e', '#ecb458'],
  nose: ['#0d0a12', '#17121c', '#241c2a', '#34283c', '#5a4a68', '#9a8aae'],
  gum: ['#a8284a', '#c43a5c', '#dc5070', '#ee6a88', '#f88aa2', '#ffb0c0'],
  tongue: ['#c43a62', '#dc4f78', '#f06a90', '#ff82a6', '#ff9cb8', '#ffc0d2'],
  lip: ['#3a1c18', '#4e2a22', '#683a2c', '#8a5238', '#a8684a', '#c88a64'],
  collar: ['#6a0e18', '#901622', '#b81f2c', '#d8323c', '#f05058', '#ff8084'],
  tag: ['#9a6410', '#c98a0e', '#e8a818', '#ffc21a', '#ffd84a', '#fff0a0'],
  tooth: '#efe6cc', toothS: '#dccfae', toothD: '#b8a67e',
  grass: ['#1d4a2a', '#2a6a36', '#3f9a2c', '#5cc23a', '#86dc4e', '#a8ec6a'],
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LDIR = (() => { const l = [-0.45, 0.8, 0.55]; const m = Math.hypot(...l); return l.map((v) => v / m); })();
const pickRamp = (ramp, l, h) => ramp[clamp(Math.floor((clamp(l * 0.5 + 0.5, 0, 1) + (h - 0.5) * 0.14) * ramp.length * 0.999), 0, ramp.length - 1)];

/** Turn a map of "x,y,z" -> {mat: ramp, fixed?: hex} into a lit Vox using a smoothed-occupancy normal. */
function shadeInto(cells, lightBias = 0.1) {
  const v = new Vox(); const occ = (x, y, z) => cells.has(`${x},${y},${z}`);
  for (const c of cells.values()) {
    if (c.fixed) { v.set(c.x, c.y, c.z, c.fixed); continue; }
    let nx = 0, ny = 0, nz = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) { if (!dx && !dy && !dz) continue; if (!occ(c.x + dx, c.y + dy, c.z + dz)) { const w = 1 / Math.hypot(dx, dy, dz); nx += dx * w; ny += dy * w; nz += dz * w; } }
    const m = Math.hypot(nx, ny, nz) || 1; const l = (nx * LDIR[0] + ny * LDIR[1] + nz * LDIR[2]) / m + lightBias;
    v.set(c.x, c.y, c.z, pickRamp(c.mat, l, hash3(c.x, c.y, c.z)));
  }
  return v;
}
const cellMap = () => { const m = new Map(); return { m, put: (x, y, z, mat, fixed) => { m.set(`${x},${y},${z}`, { x, y, z, mat, fixed }); }, has: (x, y, z) => m.has(`${x},${y},${z}`), get: (x, y, z) => m.get(`${x},${y},${z}`) }; };
const ell = (x, y, z, c, r, e = 2) => (Math.abs((x - c[0]) / r[0]) ** e + Math.abs((y - c[1]) / r[1]) ** e + Math.abs((z - c[2]) / r[2]) ** e) <= 1;

// ---------------- muzzle / jaw profile (shared numbers so teeth line up with the gums) ----------------
export const G = {
  upX0: 6, upX1: 36.5, upBottom: -3,                 // upper muzzle: x range and the underside (gum) layer
  jawX1: 33, jawTop: -1,                              // lower jaw: local x range (hinge at 0) and top layer
  hinge: [1.5, -7.5, 0],                              // jaw pivot in head space
};
export const upW = (x) => 8.8 - Math.max(0, x - 8) * 0.088;       // upper half-width at x
export const loW = (x) => 7.4 - Math.max(0, x) * 0.088;           // lower half-width at (local) x

/** Upper head: cranium, cheeks, muzzle (with gum underside), nose, eyes, brows, floppy ears, neck + collar + tag. Faces +x. */
export function dogHead() {
  const C = cellMap(); const P = (x, y, z, mat, fixed) => C.put(x, y, z, mat, fixed);
  const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // cranium + cheeks + neck + ruff
  for (const x of R(-20, 20)) for (const y of R(-34, 22)) for (const z of R(-18, 18)) {
    const nz = 1 + 0.06 * (hash3(x, y, z) - 0.5);
    const cran = ell(x, y, z, [0, 3, 0], [15, 15.5, 13.5]);
    const cheek = y > -3.2 && ell(x, y, z, [8, 0.5, 0], [13, 8, 12]);
    const neck = ell(x, y, z, [-9, -17, 0], [14.5 * nz, 21, 12.5 * nz]);
    const ruff = ell(x, y, z, [-4, -13, 0], [11 * nz, 8, 14.5 * nz]) && y < -6;
    const brow = false;
    if (cran || cheek || neck || ruff) P(x, y, z, (y < -9 && x > -4 && Math.abs(z) < 11 && (cran === false)) ? DG.furL : DG.fur);
  }
  // ruff fluff: a few protruding tufts at the chest/neck front
  for (let i = 0; i < 70; i++) { const a = hash3(i, 1, 1) * 6.28, y = -12 - hash3(i, 2, 2) * 14; const x = -3 + Math.cos(a) * 11.5, z = Math.sin(a) * 12.5; if (x > -2) P(Math.round(x), Math.round(y), Math.round(z), DG.furL); }
  // muzzle
  for (const x of R(G.upX0, 38)) for (const y of R(-4, 12)) for (const z of R(-10, 10)) {
    let h = 6.4 - (x - 10) * 0.04, w = upW(x), yc = 3.7 - (x - 10) * 0.03;
    if (x > 29) { const k = Math.sqrt(Math.max(0, 1 - ((x - 29) / 8) ** 2)); w *= 0.35 + 0.65 * k; h *= 0.5 + 0.5 * k; }
    if (x > 38) continue;
    const q = (Math.abs(y - yc) / h) ** 2.8 + (Math.abs(z) / w) ** 2.4; if (q > 1) continue;
    const bottom = y <= G.upBottom + 1; const inner = Math.abs(z) < w - 1.9;
    if (y < G.upBottom) continue;
    if (y === G.upBottom) { P(x, y, z, inner ? DG.gum : DG.lip); continue; }               // gum / palate underside (+ a darker lip ridge outside)
    if (bottom && Math.abs(z) > w - 1.6) { P(x, y, z, DG.lip); continue; }                  // upper lip (flew) edge
    P(x, y, z, y < yc - 1 ? DG.furL : DG.fur);
  }
  // gum ridge the teeth sit on (a pink strip along the arch, one voxel proud of the palate)
  for (const x of R(G.upX0 + 2, 36)) for (const s of [-1, 1]) { const w = upW(x); for (const dz of [-3, -2, -1]) { const z = Math.round(s * (w + dz + 0.2)); if (Math.abs(z) < w - 0.4) P(x, G.upBottom - 1, z, DG.gum); } }
  for (let a = -60; a <= 60; a += 4) { const z = a / 10; P(36 - Math.round(z * z * 0.07), G.upBottom - 1, Math.round(z), DG.gum); }
  // nose
  for (const x of R(33, 42)) for (const y of R(0, 11)) for (const z of R(-6, 6)) if (ell(x, y, z, [37.3, 6.6, 0], [3.1, 2.9, 4.2], 2.3)) P(x, y, z, DG.nose);
  // nostril dents + glint are baked by leaving two voxels as a darker fixed colour
  for (const z of [-2, 2]) { const c = C.get(40, 6, z); if (c) P(40, 6, z, c.mat, '#050408'); }
  { const c = C.get(38, 9, -1); if (c) P(38, 9, -1, c.mat, '#b8a8d0'); const d = C.get(37, 9, 1); if (d) P(37, 9, 1, d.mat, '#9a8ab8'); }
  // brows + eyes
  for (const s of [-1, 1]) {
    const e = [12.2, 8.6, s * 7.2];
    for (const x of R(8, 18)) for (const y of R(10, 17)) for (const z of R(s > 0 ? 3 : -13, s > 0 ? 13 : -3)) if (!C.has(x, y, z) && ell(x, y, z, [12, 12.2, s * 8], [4.3, 2.0, 3.2])) P(x, y, z, DG.furL);
    // happy howling eyes: a closed arc ( ^ ) pressed into the surface, plus a soft lighter lid above
    const surf = (x, y) => { for (let z = s > 0 ? 18 : -18; Math.abs(z) > 3; z -= s) if (C.has(x, y, z)) return z; return null; };
    for (let i = -3; i <= 3; i++) for (const dy of [0, 1]) { const x = Math.round(e[0] + i * 1.0), y = Math.round(e[1] + (2.6 - Math.abs(i) * 0.85) * 0.9 + dy - 0.5); const z = surf(x, y); if (z !== null) { const c = C.get(x, y, z); P(x, y, z, c.mat, '#2a1408'); } }
    for (let i = -2; i <= 2; i++) { const x = Math.round(e[0] + i), y = Math.round(e[1] + 3.8 - Math.abs(i) * 0.7); const z = surf(x, y + 1); if (z !== null) { const c = C.get(x, y + 1, z); if (c && !c.fixed) P(x, y + 1, z, DG.furL); } }
  }
  // floppy ears: chains of flattened ellipsoids hanging from the top-back of the head along the cheek
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 1.0001; k += 0.025) {
      const cx = -1.5 - 3.5 * k, cy = 9 - 19 * k, cz = s * (12.6 + 2.4 * Math.sin(k * 2.2)) ;
      const rx = 5.0 - 1.4 * k + 0.4 * (hash3(Math.round(k * 40), 5, 5) - 0.5), ry = 2.6, rz = 2.3 - 0.5 * k;
      for (const x of R(Math.floor(cx - rx - 1), Math.ceil(cx + rx + 1))) for (const y of R(Math.floor(cy - ry - 1), Math.ceil(cy + ry + 1))) for (const z of R(Math.floor(cz - rz - 1), Math.ceil(cz + rz + 1)))
        if (ell(x, y, z, [cx, cy, cz], [rx, ry, rz], 2)) P(x, y, z, DG.ear);
    }
  }
  // collar (red band round the neck, a bit forward) + gold bone tag
  for (const key of [...C.m.keys()]) { const c = C.m.get(key); if (c.fixed) continue; if (c.y <= -17 && c.y >= -21 && c.mat !== DG.ear) { const d = Math.hypot((c.x + 7) / 15.5, c.z / 13.5); if (d > 0.9) c.mat = DG.collar; } }
  for (let i = 0; i < 1; i++) { const tx = 5, ty = -23, tz = 11.5; for (const dx of [-1, 0, 1]) for (const dy of [-2, -1, 0, 1]) P(tx + dx, ty + dy, tz + 3, DG.tag); for (const [dx, dy] of [[-2, 1], [2, 1], [-2, -2], [2, -2]]) P(tx + dx, ty + dy, tz + 3, DG.tag); }
  return shadeInto(C.m, 0.12);
}

/** Lower jaw, local coords: hinge at the origin, extends +x, top gum layer y = G.jawTop. Cheek-side fur is lighter. */
export function dogJaw() {
  const C = cellMap(); const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const x of R(-3, 35)) for (const y of R(-8, 1)) for (const z of R(-9, 9)) {
    const w = loW(Math.max(x, 0)); let ww = w, h = 3.3, yc = -3.3 - Math.max(0, x) * 0.02;
    if (x > 28) { const k = Math.sqrt(Math.max(0, 1 - ((x - 28) / 6) ** 2)); ww *= 0.4 + 0.6 * k; h *= 0.6 + 0.4 * k; }
    if (x < 0) { ww = w * (1 - 0.0); h = 3.3 + 0.7 * (-x / 3); }
    const q = (Math.abs(y - yc) / h) ** 3 + (Math.abs(z) / ww) ** 2.6; if (q > 1) continue; if (y > G.jawTop) continue;
    const edge = Math.abs(z) > ww - 1.8;
    if (y === G.jawTop) { C.put(x, y, z, edge ? DG.lip : DG.gum); continue; }
    C.put(x, y, z, (y > -3 && Math.abs(z) > ww - 2.4) ? DG.lip : DG.furL);
  }
  for (const x of R(1, 31)) for (const s of [-1, 1]) { const w = loW(x); for (const dz of [-2.3, -1.3, -0.4]) { const z = Math.round(s * (w + dz)); if (Math.abs(z) <= w) C.put(x, G.jawTop + 1, z, DG.gum); } }
  for (let a = -40; a <= 40; a += 4) { const z = Math.round(a / 10); C.put(31 - Math.round(z * z * 0.12), G.jawTop + 1, z, DG.gum); }
  return shadeInto(C.m, 0.1);
}

/** Tongue (in jaw space): lies in the jaw trough, flops out over the tip and droops. Plus one drool strand. */
export function dogTongue() {
  const C = cellMap(); const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const pts = [[3, -0.6], [12, 0.2], [22, 0.5], [31, 0.2], [38.5, -2.2], [42, -6], [43, -10.5]];
  for (let s = 0; s < pts.length - 1; s++) for (let k = 0; k <= 1.0001; k += 0.08) {
    const a = pts[s], b = pts[s + 1]; const cx = a[0] + (b[0] - a[0]) * k, cy = a[1] + (b[1] - a[1]) * k; const u = (s + k) / (pts.length - 1);
    const rz = 3.0 - 0.5 * u * 0 + 0.7 * Math.sin(Math.min(1, u * 1.6) * 3.14) , ry = 1.7 + (u > 0.55 ? 0.4 : 0), rx = 2.5;
    for (const x of R(Math.floor(cx - rx - 1), Math.ceil(cx + rx + 1))) for (const y of R(Math.floor(cy - ry - 2), Math.ceil(cy + ry + 2))) for (const z of R(-5, 5)) if (ell(x, y, z, [cx, cy, 0], [rx, ry, rz], 2)) C.put(x, y, z, DG.tongue);
  }
  const v = shadeInto(C.m, 0.1);
  // centre groove + tip highlight
  for (const c of C.m.values()) { if (Math.abs(c.z) <= 0 && c.y >= -1 && c.x > 6 && c.x < 40) { const top = !C.has(c.x, c.y + 1, c.z); if (top) v.set(c.x, c.y, c.z, '#d83c68'); } }
  return v;
}

// ---------------- teeth ----------------
const TOOTH_H = { incisor: 2.6, canine: 6.2, premolar: 3.8, molar: 2.8 };
/** One tooth, tip pointing -y, base at y = 0, centred on x/z, built in half-units (mesh scale 0.5). local x = along the arch, z = outward. */
export function toothVox(type) {
  const v = new Vox(); const c = (y, h) => (y === 0 ? DG.toothD : y <= 1 ? DG.toothS : DG.tooth);
  if (type === 'incisor') { const wx = [3, 3, 3, 3, 2, 2], wz = [3, 3, 3, 2, 2, 2]; wx.forEach((w, i) => { for (let x = -Math.floor(w / 2); x < Math.ceil(w / 2); x++) for (let z = -Math.floor(wz[i] / 2); z < Math.ceil(wz[i] / 2); z++) v.set(x, -i, z, c(i)); }); }
  else if (type === 'canine') { const H = 13; for (let i = 0; i < H; i++) { const r = 2.7 * (1 - i / H) ** 0.85 + 0.35; const bend = (i / H) ** 2 * 1.2; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z - bend * 0) <= r) v.set(x, -i, Math.round(z + bend), i < 2 ? DG.toothD : (x > 0 && i > 3 ? DG.toothS : DG.tooth)); } }
  else if (type === 'premolar') { const wx = [5, 5, 5, 4, 3, 2, 1, 1]; wx.forEach((w, i) => { for (let x = -Math.floor(w / 2); x < Math.ceil(w / 2); x++) for (let z = -1; z <= 1; z++) v.set(x, -i, z, c(i)); }); for (const y of [-3, -4, -5]) v.set(0, y, 2, DG.toothS); }
  else { for (let i = 0; i < 5; i++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (i >= 3 && (x === 0 || z === 0 || (i === 4 && (Math.abs(x) < 2 || Math.abs(z) < 2)))) continue; v.set(x, -i, z, c(i)); } }
  return v;
}

/** Slots in count order. 42 real teeth first (canines, incisors, premolars, molars), then a 2nd and 3rd inner row for bigger guesses.
 *  Each slot: { jaw: 0 upper (head space) | 1 lower (jaw space), type, p: [x, y, z], yaw } with the tooth tip pointing out of the gum. */
export function teethSlots(nMax = 126) {
  const rows = [];
  for (let row = 0; row < 3; row++) {
    const groups = { canine: [], incisor: [], premolar: [], molar: [] };
    for (const jaw of [0, 1]) for (const s of [1, -1]) {
      const W = jaw ? loW : upW; const yb = jaw ? G.jawTop + 0.5 : G.upBottom - 1 + 0.5 - 0.0;   // gum surface (top of the jaw / underside of the muzzle)
      const baseY = jaw ? yb + 1 : yb - 0.0; const inward = 2.0 * row;
      const arc = jaw ? (z) => 31.6 - 0.14 * z * z : (z) => 35.2 - 0.12 * z * z;
      const add = (type, x, z, yaw) => groups[type].push({ jaw, type, p: [x, baseY, s * z], yaw: s > 0 ? yaw : -yaw, order: x, s, row });
      // incisors (3 per side, across the front), canine behind, premolars and molars along the side
      const iz = jaw ? [1.0, 2.8, 4.5] : [1.0, 2.9, 4.7];
      iz.forEach((z, i) => add('incisor', arc(z) - row * 2.2 - (jaw ? 0.2 : 0), Math.max(0.5, z - row * 0.6), Math.PI / 2 - 0.0 * i));
      const cx = jaw ? 29.0 : 30.6; add('canine', cx - row * 2.4, Math.max(1.0, (jaw ? loW(cx) : upW(cx)) - 2.2 - inward * 0.6), Math.PI / 2 * 0.0);
      (jaw ? [24, 20.5, 17, 13.5] : [26.5, 22.5, 18.5, 14.8]).forEach((x) => add('premolar', x - row * 0.6, W(x) - 1.9 - inward, 0));
      (jaw ? [9.6, 6.2, 2.8] : [11.4, 7.8]).forEach((x) => add('molar', x - row * 0.4, W(x) - 2.2 - inward, 0));
    }
    // order inside a row: canines, incisors, premolars, molars; inside a group: front-to-back, round-robin over (jaw, side)
    for (const type of ['canine', 'incisor', 'premolar', 'molar']) { const g = groups[type]; g.sort((a, b) => b.order - a.order || a.jaw - b.jaw || b.s - a.s); rows.push(...g); }
  }
  return rows.slice(0, nMax);
}

// ---------------- backyard ----------------
export const BY = {
  sky: ['#0b0f3a', '#1b1f66', '#3b2f86', '#7b4a9c', '#d0607c', '#ff9a68'],
  fence: ['#2c2a5e', '#3a3878', '#4a4890', '#5f5cac', '#7a78c4', '#9c9ae0'], fenceLit: ['#a8703c', '#c48a50', '#dca464', '#f2c47c'],
  tree: ['#10163e', '#171d4f', '#1f2760', '#2a3478'], house: ['#2a2c6a', '#343a82', '#434a9a'], win: '#ffd96a', winD: '#ff9a3a', roof: ['#3a2450', '#4c2e64', '#603a7a'],
};

export function moonVox() {
  const v = new Vox(); const R = 16;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const d = Math.hypot(x, y); if (d > R + 0.3) continue; const k = (x * -0.5 + y * 0.6) / R; const crater = [[-5, 4, 3.4], [6, -3, 4.2], [3, 8, 2.4], [-8, -7, 2.8], [8, 7, 2.0]].some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r);
    v.set(x, y, 0, crater ? '#ece1b0' : (k > 0.25 ? '#fffbe0' : '#fff5c4'), true); }
  return v;
}

export function grassField(x0, x1, z0, z1) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const h = hash3(Math.floor(x / 3), 1, Math.floor(z / 3)); const top = h < 0.3 ? DG.grass[1] : h < 0.6 ? DG.grass[2] : h < 0.85 ? DG.grass[1] : DG.grass[0]; v.set(x, 0, z, top); for (let y = -1; y >= -40; y--) v.set(x, y, z, y === -1 ? DG.grass[0] : '#2a1c18'); }
  for (let i = 0; i < 520; i++) { const x = Math.round(x0 + hash3(i, 3, 3) * (x1 - x0)), z = Math.round(z0 + hash3(i, 4, 4) * (z1 - z0)); const h = 1 + Math.floor(hash3(i, 5, 5) * 3); for (let y = 1; y <= h; y++) v.set(x, y, z, y === h ? DG.grass[3] : DG.grass[2]); }
  for (let i = 0; i < 30; i++) { const x = Math.round(x0 + hash3(i, 8, 3) * (x1 - x0)), z = Math.round(z0 + hash3(i, 9, 4) * (z1 - z0)); const c = ['#ffe36a', '#ff9ad0', '#ffffff'][i % 3]; v.set(x, 2, z, '#3f9a2c'); v.set(x, 3, z, c); }
  return v;
}

export function picketFence(len = 160) {
  const v = new Vox();
  for (let x = 0; x < len; x++) { const post = x % 10 < 6; const hgt = 17;
    if (post) { for (let y = 1; y <= hgt; y++) { const edge = x % 10 === 0 || x % 10 === 5; v.set(x, y, 0, edge ? BY.fence[1] : (y > hgt - 3 ? BY.fence[3] : BY.fence[2])); v.set(x, y, 1, BY.fence[0]); }
      const mid = x % 10; if (mid === 2 || mid === 3) { v.set(x, hgt + 1, 0, BY.fence[3]); v.set(x, hgt + 2, 0, BY.fence[4]); } }
    for (const y of [4, 12]) for (const z of [-1, -2]) v.set(x, y, z, BY.fence[1]); }
  return v;
}

export function treeSil(h = 38, seed = 1) {
  const v = new Vox(); for (let y = 0; y < 12; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, BY.tree[0]);
  const blobs = [[0, h - 14, 0, 12], [-9, h - 22, 2, 8], [9, h - 24, -2, 9], [0, h - 28, 0, 10], [4, h - 7, 0, 7], [-5, h - 9, 1, 7]];
  for (const [bx, by, bz, r] of blobs) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, y * 1.05, z); if (d <= r * (1 + 0.14 * (hash3(x + seed, y, z) - 0.5))) v.set(bx + x, by + y + 6, bz + z, d > r * 0.7 ? BY.tree[1] : BY.tree[0] ); }
  return v;
}

export function house() {
  const v = new Vox(); const W = 34, H = 20;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) for (let z = 0; z < 8; z++) v.set(x, y, z, hash3(x, y, 1) < 0.5 ? BY.house[0] : BY.house[1]);
  for (let y = 0; y < 14; y++) for (let x = -2 + Math.floor(y * 0.0); x < W + 2; x++) { const w = (W + 4) / 2 - Math.abs(x - W / 2) ; if (w > y * 1.35 - 4 && y >= 0) for (let z = -1; z < 9; z++) v.set(x, H + y - 2, z, y % 4 < 1 ? BY.roof[0] : BY.roof[1]); }
  for (const [wx, wy] of [[4, 5], [14, 5], [24, 5], [9, 14]]) { for (let x = 0; x < 5; x++) for (let y = 0; y < 6; y++) v.set(wx + x, wy + y, 8, x === 2 || y === 3 ? '#8a5a2c' : (hash3(x, y, wx) < 0.35 ? BY.winD : BY.win), true); }
  return v;
}

export function bone() {
  const v = new Vox(); const c = (x, y) => (y > 0 ? '#fffaf0' : '#e9dcc0');
  for (let x = -6; x <= 6; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) v.set(x, y, z, c(x, y + (z > 0 ? 1 : -1)));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = -1; z <= 1; z++) if (Math.hypot(x - 1, y - 1) <= 1.6) v.set(sx * (6 + x), sy * (1 + y) - (sy < 0 ? 2 : -1) + (sy < 0 ? 0 : 0), z, sy > 0 ? '#fffaf0' : '#e0d2b4');
  return v;
}

export function ball() {
  const v = new Vox(); const R = 4;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, y, z); if (d > R + 0.2) continue; const seam = Math.abs(Math.abs(x * 0.8 + z * 0.6) - 2.6) < 0.7 && y > -3; v.set(x, y, z, seam ? '#f4f4ec' : (x * -0.4 + y * 0.6 + z * 0.5 > 1.5 ? '#e6f06a' : x * -0.4 + y * 0.6 + z * 0.5 > -1 ? '#c8dc3a' : '#9ab82a')); }
  return v;
}

export function bowl() {
  const v = new Vox();
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z); for (let y = 0; y <= 4; y++) { const r = 5.5 + y * 0.45; if (d > r + 0.2) continue; const inside = d < r - 1.2 && y === 4; const wall = y === 0 ? '#b8283c' : y < 4 ? (x < 0 ? '#e8403a' : '#d8322c') : (inside ? '#6b3a22' : '#fff2c0'); if (y === 4 && d < r - 1.2) { v.set(x, y, z, '#7a4528'); continue; } v.set(x, y, z, wall); } }
  return v;
}

/** Chest/body below the neck (sits on the grass, mostly out of frame). Faces +x. */
export function dogBody() {
  const C = cellMap(); const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const x of R(-36, 22)) for (const y of R(-70, -22)) for (const z of R(-22, 22)) {
    const nz = 1 + 0.07 * (hash3(x, y, z) - 0.5);
    const body = ell(x, y, z, [-12, -52, 0], [27 * nz, 28, 19 * nz]); const chest = ell(x, y, z, [2, -44, 0], [14 * nz, 17, 16 * nz]);
    if ((body || chest) && y > -43) C.put(x, y, z, (x > -2 && y < -30) ? DG.furL : DG.fur);
  }
  return shadeInto(C.m, 0.1);
}
