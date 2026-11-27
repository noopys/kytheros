// Custom stack pieces. Most pieces are made automatically by extruding the block's pixel art into voxels (voxstack.js).
// A piece here replaces that for one question (match by question text) or for every block of an icon.
// build(ctx) gets { q, icon, pix: { W, H, px }, crumble } (W x H = the block's pixel-art grid, 1 voxel per art pixel)
// and returns { vox, depth }: voxels with x 0..W-1, y 0..H-1 (0 = bottom), front face at z = 0 going back to z = -(depth-1).
import { Vox } from '../anim/voxel.js';
import { carrack } from '../anim/models.js';
import { extrude, SLAB } from './voxstack.js';

// ---------- helpers for piece authors ----------
/** Just the block's slab (bottom rows of the pixel art) as a full-depth voxel slab. */
export function slabOnly(pix, depth = 10) {
  const px = pix.px.map((c, i) => (Math.floor(i / pix.W) >= pix.H - 3 && SLAB.includes(c)) ? c : null);
  return extrude({ ...pix, px }, { slabDepth: depth }).vox;
}
/** Bounding box of a Vox. */
export function bounds(v) { const b = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 };
  for (const p of v.m.values()) { b.x0 = Math.min(b.x0, p.x); b.x1 = Math.max(b.x1, p.x); b.y0 = Math.min(b.y0, p.y); b.y1 = Math.max(b.y1, p.y); b.z0 = Math.min(b.z0, p.z); b.z1 = Math.max(b.z1, p.z); }
  return b; }
/** Scale a model by (sx, sy, sz) and place its bottom-centre at (cx, y0, cz). Maps both ways (nearest), so thin
 *  masts and ropes survive shrinking and enlarged models have no holes. */
export function fit(src, sx, sy, sz, cx, y0, cz, into = new Vox()) {
  const b = bounds(src); const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
  const T = (p) => [cx + Math.floor((p.x - mx) * sx + 0.5), y0 + Math.floor((p.y - b.y0) * sy), cz + Math.floor((p.z - mz) * sz + 0.5)];
  for (const p of src.m.values()) { const [x, y, z] = T(p); into.set(x, y, z, p.hex, p.glow); }
  if (sx > 1 || sy > 1 || sz > 1) {   // fill: every target cell inside the scaled box takes its nearest source voxel
    const [xa, ya, za] = T({ x: b.x0, y: b.y0, z: b.z0 }), [xb, yb, zb] = T({ x: b.x1 + 1, y: b.y1 + 1, z: b.z1 + 1 });
    for (let x = xa; x < xb; x++) for (let y = ya; y < yb; y++) for (let z = za; z < zb; z++) {
      const q = src.get(Math.floor((x - cx) / sx + mx + 0.5), Math.floor((y - y0) / sy + b.y0), Math.floor((z - cz) / sz + mz + 0.5));
      if (q && !into.has(x, y, z)) into.set(x, y, z, q.hex, q.glow);
    }
  }
  return into;
}

// ---------- pieces ----------
/** The Victoria from the Magellan answer animation, afloat on a strip of voxel sea on the block's slab. */
function victoria({ pix }) {
  const { W, H } = pix; const depth = 10, cz = -5;
  const v = slabOnly(pix, depth);
  let sx0 = W, sx1 = 0; for (const p of v.m.values()) { sx0 = Math.min(sx0, p.x); sx1 = Math.max(sx1, p.x); }
  // two-voxel sea on the slab
  for (let x = sx0; x <= sx1; x++) for (let z = 0; z < depth; z++) { v.set(x, 3, -z, (x + z) % 5 ? '#139ee6' : '#0c7fd2'); v.set(x, 4, -z, (x * 7 + z * 3) % 23 ? '#1fb2f0' : '#bfeaff'); }
  const ship = carrack({ seed: 5, furlCourse: true, shrouds: false }).vox;
  for (const [k, p] of [...ship.m]) if (p.y < 3) ship.m.delete(k);   // keel sits under the water
  const b = bounds(ship); const room = H - 5, len = b.x1 - b.x0 + 1, tall = b.y1 - b.y0 + 1;
  const sxz = Math.min((sx1 - sx0 - 6) / len, 2.2), sy = Math.min(room / tall, sxz);   // as long as the slab allows; masts squashed to fit
  fit(ship, sxz, sy, Math.min(sxz, 0.8), Math.round((sx0 + sx1) / 2), 5, cz, v);
  return { vox: v, depth };
}

// Matched in order: question-text pieces first, then icon pieces.
export const PIECES = [
  { id: 'victoria', text: /Magellan.*Victoria/i, build: victoria },   // Daily #12 Q3
  { id: 'ship', icon: 'ship', build: victoria },
];

export function customPiece(ctx) {
  const qt = ctx.q && typeof ctx.q.q === 'string' ? ctx.q.q : '';
  const p = PIECES.find((x) => x.text && qt && x.text.test(qt)) || PIECES.find((x) => !x.text && x.icon && x.icon === ctx.icon);
  return p ? p.build(ctx) : null;
}
