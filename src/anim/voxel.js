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

const MAX_CELLS = 6e6;   // bigger bounding boxes fall back to get() lookups

// Precompute a handful of short, upward-biased rays for each axis-aligned face.
const SKY_DISTANCES = [1, 2, 4, 7];
const SKY_RAYS = FACES.map(({ n, u, v }) => {
  const rays = Array.from({ length: 5 }, (_, i) => {
    const angle = (i - 1) * Math.PI / 2;
    const spread = i === 0 ? 0 : 0.76;
    const a = Math.cos(angle) * spread, b = Math.sin(angle) * spread;
    const c = Math.sqrt(1 - spread * spread);
    const x = n[0] * c + u[0] * a + v[0] * b;
    const y = n[1] * c + u[1] * a + v[1] * b + 0.6;
    const z = n[2] * c + u[2] * a + v[2] * b;
    const length = Math.hypot(x, y, z);
    return {
      weight: 0.5 + 0.5 * Math.max(0, y / length),
      offsets: SKY_DISTANCES.map((d) => [Math.round(x * d / length), Math.round(y * d / length), Math.round(z * d / length)]),
    };
  });
  const total = rays.reduce((sum, ray) => sum + ray.weight, 0);
  return rays.map(({ weight, offsets }) => ({ weight: weight / total, offsets }));
});

/**
 * Mesh a Vox into { solid, glow } BufferGeometries (either may be null). Hidden faces are culled, every visible
 * corner is darkened by its neighbours (baked AO), and each voxel gets a tiny brightness jitter for that hand-made look.
 * opts.scale = world size of one voxel; opts.center = [cx, cy, cz] in voxel units subtracted before scaling.
 * opts.sky (0..1, default 0): baked sky light. Each visible face casts a few short rays (biased upward) through the model;
 * the share that escapes darkens its colours, giving soft contact shadows under and between parts. Computed once here,
 * free per frame. Lookups use a dense typed-array grid over the model's bounds (much faster than the Map on phones);
 * { m, inside } objects (stored skin + implicit solid core) also get the fast path; anything else uses get().
 */
export function mesh(vox, { scale = 1, center = [0, 0, 0], jitter = 0.06, aoStrength = 1, sky = 0 } = {}) {
  const out = { solid: { p: [], n: [], c: [], i: [] }, glow: { p: [], n: [], c: [], i: [] } };
  // ---- lookups: 0 empty, 1 solid, 2 glow ----
  let occAt = null;
  // fast path: a Vox, or { m, inside(x, y, z) } where inside() marks extra solid cells (an implicit core that is never stored)
  if ((vox instanceof Vox || (vox.m && typeof vox.inside === 'function')) && vox.m.size) {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const v of vox.m.values()) { if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z; }
    const pad = 1 + (sky ? SKY_DISTANCES.at(-1) : 0); x0 -= pad; y0 -= pad; z0 -= pad; x1 += pad; y1 += pad; z1 += pad;
    const NX = x1 - x0 + 1, NY = y1 - y0 + 1, NZ = z1 - z0 + 1;
    if (NX * NY * NZ <= MAX_CELLS) {
      const G = new Uint8Array(NX * NY * NZ);
      for (const v of vox.m.values()) G[((v.x - x0) * NY + (v.y - y0)) * NZ + (v.z - z0)] = v.glow ? 2 : 1;
      if (vox.inside) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const i = ((x - x0) * NY + (y - y0)) * NZ + (z - z0); if (!G[i] && vox.inside(x, y, z)) G[i] = 1; }
      occAt = (x, y, z) => (x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) ? 0 : G[((x - x0) * NY + (y - y0)) * NZ + (z - z0)];
    }
  }
  if (!occAt) occAt = (x, y, z) => { const v = vox.get(x, y, z); return v ? (v.glow ? 2 : 1) : 0; };
  const occ = (x, y, z) => (occAt(x, y, z) === 1 ? 1 : 0);
  // ---- sky visibility for a face (0..1) ----
  const skyVis = (x, y, z, face) => {
    let open = 0;
    for (const { weight, offsets } of SKY_RAYS[face]) {
      let blocked = false;
      for (const [dx, dy, dz] of offsets) {
        if (occAt(x + dx, y + dy, z + dz) === 1) { blocked = true; break; }
      }
      if (!blocked) open += weight;
    }
    return open;
  };
  for (const v of vox.m.values()) {
    const B = v.glow ? out.glow : out.solid; const base = lin(v.hex); const j = 1 + (hash3(v.x, v.y, v.z) - 0.5) * 2 * jitter;
    for (let face = 0; face < FACES.length; face++) {
      const f = FACES[face];
      const nx = v.x + f.n[0], ny = v.y + f.n[1], nz = v.z + f.n[2];
      const nb = occAt(nx, ny, nz); if (nb === 1 || (nb === 2 && v.glow)) continue;
      const start = B.p.length / 3; const aos = [];
      const sk = sky && !v.glow ? 1 - 0.65 * sky * (1 - skyVis(nx, ny, nz, face)) : 1;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = v.x + 0.5 * (f.n[0] + f.u[0] * su + f.v[0] * sv), py = v.y + 0.5 * (f.n[1] + f.u[1] * su + f.v[1] * sv), pz = v.z + 0.5 * (f.n[2] + f.u[2] * su + f.v[2] * sv);
        B.p.push((px - center[0]) * scale, (py - center[1]) * scale, (pz - center[2]) * scale); B.n.push(f.n[0], f.n[1], f.n[2]);
        let ao = 3;
        if (!v.glow) { const s1 = occ(nx + f.u[0] * su, ny + f.u[1] * su, nz + f.u[2] * su), s2 = occ(nx + f.v[0] * sv, ny + f.v[1] * sv, nz + f.v[2] * sv);
          const c = occ(nx + f.u[0] * su + f.v[0] * sv, ny + f.u[1] * su + f.v[1] * sv, nz + f.u[2] * su + f.v[2] * sv); ao = s1 && s2 ? 0 : 3 - (s1 + s2 + c); }
        aos.push(ao); const k = (1 - (1 - AO[ao]) * aoStrength) * (v.glow ? 1 : j) * sk;
        B.c.push(base[0] * k, base[1] * k, base[2] * k);
      }
      if (aos[0] + aos[2] > aos[1] + aos[3]) B.i.push(start, start + 1, start + 2, start, start + 2, start + 3);
      else B.i.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
    }
  }
  const build = (B) => { if (!B.i.length) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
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
