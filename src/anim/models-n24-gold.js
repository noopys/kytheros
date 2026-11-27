// Voxel models for the 2026-11-24 "atomic number of gold" scene (n24-gold.js). Imports only the shared kit.
// Everything is built about its own origin (x length, y up, z depth) so the scene can place and animate it.
import { Vox } from './voxel.js';

export const GC = {
  gold: '#ffc21a', goldL: '#ffe27a', goldH: '#fff6c2', goldD: '#c98a0e', goldDD: '#8f5d08',
  plate: '#171b4a', plateB: '#1d2257', plateC: '#12163c', steel: '#58607f', steelL: '#7e88ab', steelD: '#383e5c', belt: '#2b2f4e', beltB: '#353a5e', ink: '#17122b',
  cyan: '#58d0ff', cyanL: '#b9ecff',
};

/** A gold bar, trapezoid, about 14 x 4 x 7, with a stamped panel on top. Origin at the centre of its base. */
export function ingot({ stamp = true } = {}) {
  const v = new Vox(); const L = 14, Wd = 7;
  for (let y = 0; y < 5; y++) {
    const inset = y < 2 ? 0 : y < 4 ? 1 : 2;               // stepped, sloping sides
    for (let x = inset; x < L - inset; x++) for (let z = inset * 0.5 | 0; z < Wd - (inset * 0.5 | 0); z++) {
      const xx = x - L / 2, zz = z - Wd / 2; let c = y === 4 ? GC.goldL : y === 3 ? GC.gold : y === 2 ? GC.gold : GC.goldD;
      if (y < 2 && (z === 0)) c = GC.goldDD;
      if (y === 4 && (x === inset || z === (inset * 0.5 | 0))) c = GC.goldH;
      v.set(xx, y, zz, c);
    }
  }
  if (stamp) for (let x = 4; x < 10; x++) for (let z = 2; z < 5; z++) v.set(x - L / 2, 4, z - Wd / 2, (x === 4 || x === 9 || z === 2 || z === 4) ? GC.goldD : GC.gold);
  return v;
}

/** A few gold nuggets heaped (irregular voxel blobs), about 9 wide. */
export function nuggets() {
  const v = new Vox(); const blobs = [[0, 0, 0, 3.2], [-4, 0, 1, 2.4], [4, 0, -1, 2.6], [-1, 0, -3, 2], [1, 2, 0.5, 2.3], [-2.5, 2, 0, 1.6]];
  for (const [cx, cy, cz, r] of blobs) for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot((x - cx) * 1, (y - cy) * 1.25, (z - cz)); if (d > r) continue;
    const top = y - cy; v.set(x, y, z, top > r * 0.55 ? GC.goldH : top > 0.5 ? GC.goldL : (x + y + z) & 1 ? GC.gold : GC.goldD);
  }
  return v;
}

// 5x7 pixel glyphs for the element symbol "Au"
const A = ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'];
const U = ['.....', '.....', '#...#', '#...#', '#...#', '#...#', '.###.'];

/** The element tile: dark panel, riveted gold frame, big "Au". Faces +z, centred at the origin. size = voxels per side. */
export function elementTile(size = 50, px = 3) {
  const v = new Vox(); const h = size / 2;
  for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) {
    const e = Math.min(x, y, size - 1 - x, size - 1 - y); const xx = x - h + 0.5, yy = y - h + 0.5;
    if (e < 3) { const lit = (x + y < size) ? 0 : 1; const c = e === 0 ? (lit ? GC.goldDD : GC.goldL) : e === 1 ? GC.goldD : (lit ? GC.goldDD : GC.goldD); v.set(xx, yy, 0, c); v.set(xx, yy, -1, GC.goldDD); }
    else { const n = ((x * 7 + y * 13) % 11 === 0) ? GC.plateB : ((x + y) % 2 ? GC.plate : GC.plateC); v.set(xx, yy, -1, n); }
  }
  for (const [cx, cy] of [[5, 5], [size - 6, 5], [5, size - 6], [size - 6, size - 6]]) v.set(cx - h + 0.5, cy - h + 0.5, 1, GC.goldH);
  const put = (g, ox, oy, col) => g.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch !== '#') return; for (let a = 0; a < px; a++) for (let b = 0; b < px; b++) for (let d = 0; d < 2; d++) v.set(Math.round(ox + rx * px + a), Math.round(oy + (6 - ry) * px + b), d, d ? col[0] : col[1]); }));
  const gw = 5 * px, total = gw * 2 + px; const ox = -total / 2, oy = -(7 * px) / 2 + 1;
  put(A, ox, oy, ['#e0a416', '#b8860f']); put(U, ox + gw + px, oy, ['#e0a416', '#b8860f']);
  return v;
}

/** Conveyor belt top: slatted dark belt, 6-voxel period along x (so shifting by multiples of 6 loops seamlessly). x from -len/2..len/2. */
export function beltTop(len = 156, depth = 17) {
  const v = new Vox();
  for (let x = 0; x < len; x++) for (let z = 0; z < depth; z++) for (let y = 0; y < 2; y++) {
    const slat = (x % 6) < 5; const c = !slat ? GC.ink : (x % 6 === 0 ? GC.beltB : GC.belt);
    v.set(x - len / 2, y, z - depth / 2, y === 1 ? c : GC.ink);
  }
  return v;
}
/** Static frame under the belt: steel side rails, end rollers, legs. */
export function beltFrame(len = 156, depth = 17) {
  const v = new Vox(); const z0 = -depth / 2 - 1, z1 = depth / 2 + 1;
  for (let x = 0; x < len; x++) for (const z of [z0, z1]) for (let y = -1; y < 3; y++) v.set(x - len / 2, y, z, y === 2 ? GC.steelL : y < 0 ? GC.steelD : GC.steel);
  for (let x = 0; x < len; x++) for (let z = z0 + 1; z < z1; z++) v.set(x - len / 2, -1, z, GC.steelD);
  for (let x = 0; x < len; x += 14) for (const z of [z0, z1]) for (let y = -9; y < -1; y++) v.set(x - len / 2, y, z, y > -3 ? GC.steel : GC.steelD);
  return v;
}
