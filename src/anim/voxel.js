// Voxel kit: a sparse voxel model + a mesher that bakes MagicaVoxel-style per-vertex ambient occlusion,
// so a whole diorama is a handful of draw calls (cheap on phones) and still gets soft corner shading.
import * as THREE from 'three';

const KEY = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);
const colorCache = new Map();
export function lin(hex) { let c = colorCache.get(hex); if (!c) { const k = new THREE.Color(hex); c = [k.r, k.g, k.b]; colorCache.set(hex, c); } return c; }

/** Deterministic PRNG so every player sees the same scene. */
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), s ^= s >>> 16, (s >>> 0) / 4294967296)); }
export function hash3(x, y, z) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

export class Vox {
  constructor() { this.m = new Map(); }
  set(x, y, z, hex, glow = false) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (hex == null) this.m.delete(KEY(x, y, z)); else this.m.set(KEY(x, y, z), { x, y, z, hex, glow }); return this; }
  has(x, y, z) { return this.m.has(KEY(x, y, z)); }
  get(x, y, z) { return this.m.get(KEY(x, y, z)); }
  box(x0, y0, z0, x1, y1, z1, hex, glow) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, typeof hex === 'function' ? hex(x, y, z) : hex, glow); return this; }
  line(a, b, hex, glow) { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), 1); for (let i = 0; i <= n; i++) { const k = i / n; this.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, typeof hex === 'function' ? hex(i, n) : hex, glow); } return this; }
  add(o, dx = 0, dy = 0, dz = 0) { for (const v of o.m.values()) this.set(v.x + dx, v.y + dy, v.z + dz, v.hex, v.glow); return this; }
  get size() { return this.m.size; }
}

// Face table: normal, and the two in-plane axes for the 4 corners.
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const AO = [0.42, 0.62, 0.82, 1];

/**
 * Mesh a Vox into { solid, glow } BufferGeometries (either may be null). Hidden faces are culled, every visible
 * corner is darkened by its neighbours (baked AO), and each voxel gets a tiny brightness jitter for that hand-made look.
 * opts.scale = world size of one voxel; opts.center = [cx, cy, cz] in voxel units subtracted before scaling.
 */
export function mesh(vox, { scale = 1, center = [0, 0, 0], jitter = 0.06, aoStrength = 1 } = {}) {
  const out = { solid: { p: [], n: [], c: [], i: [] }, glow: { p: [], n: [], c: [], i: [] } };
  const occ = (x, y, z) => { const v = vox.get(x, y, z); return v && !v.glow ? 1 : 0; };
  for (const v of vox.m.values()) {
    const B = v.glow ? out.glow : out.solid; const base = lin(v.hex); const j = 1 + (hash3(v.x, v.y, v.z) - 0.5) * 2 * jitter;
    for (const f of FACES) {
      const nx = v.x + f.n[0], ny = v.y + f.n[1], nz = v.z + f.n[2];
      const nb = vox.get(nx, ny, nz); if (nb && (!nb.glow || v.glow)) continue;
      const start = B.p.length / 3; const aos = [];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        // corner position: voxel center + half normal + half u*su + half v*sv
        const px = v.x + 0.5 * (f.n[0] + f.u[0] * su + f.v[0] * sv), py = v.y + 0.5 * (f.n[1] + f.u[1] * su + f.v[1] * sv), pz = v.z + 0.5 * (f.n[2] + f.u[2] * su + f.v[2] * sv);
        B.p.push((px - center[0]) * scale, (py - center[1]) * scale, (pz - center[2]) * scale); B.n.push(...f.n);
        let ao = 3;
        if (!v.glow) { const s1 = occ(nx + f.u[0] * su, ny + f.u[1] * su, nz + f.u[2] * su), s2 = occ(nx + f.v[0] * sv, ny + f.v[1] * sv, nz + f.v[2] * sv);
          const c = occ(nx + f.u[0] * su + f.v[0] * sv, ny + f.u[1] * su + f.v[1] * sv, nz + f.u[2] * su + f.v[2] * sv); ao = s1 && s2 ? 0 : 3 - (s1 + s2 + c); }
        aos.push(ao); const k = (1 - (1 - AO[ao]) * aoStrength) * (v.glow ? 1 : j);
        B.c.push(base[0] * k, base[1] * k, base[2] * k);
      }
      // flip the quad diagonal to avoid AO anisotropy
      if (aos[0] + aos[2] > aos[1] + aos[3]) B.i.push(start, start + 1, start + 2, start, start + 2, start + 3);
      else B.i.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
    }
  }
  const build = (B) => { if (!B.i.length) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
    // make sure winding matches the normal (front faces outward)
    g.computeBoundingSphere(); return g; };
  return { solid: build(out.solid), glow: build(out.glow) };
}

export const MAT = {
  solid: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.FrontSide }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};

/** Build a THREE.Group from a Vox (solid + glowing parts). */
export function toObject(vox, opts = {}, mats = {}) {
  const { solid, glow } = mesh(vox, opts); const g = new THREE.Group();
  if (solid) { const m = new THREE.Mesh(solid, mats.solid || MAT.solid()); m.castShadow = opts.castShadow !== false; m.receiveShadow = opts.receiveShadow !== false; g.add(m); }
  if (glow) { const m = new THREE.Mesh(glow, mats.glow || MAT.glow()); g.add(m); }
  return g;
}
