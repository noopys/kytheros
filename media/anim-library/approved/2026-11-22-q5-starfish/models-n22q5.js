// Voxel models for the Nov 22 Q5 sea-star scene: the star (disc + one arm, built per arm count), seabed slab, rocks,
// corals, kelp, sea urchin, scallop shell and a reef fish. Imports only the shared voxel kit.
import { Vox, rng, hash3 } from './voxel.js';

export const C = {
  orange: '#ff6a1c', orangeD: '#d24614', orangeL: '#ff8a3a', tub: '#ffd9a8', spot: '#ffa552', eye: '#ff2b44', madre: '#ffd27a',
  sand: '#e3c27f', sandD: '#cfa965', sandL: '#efd597', sandW: '#c9a568', strat1: '#c29c5f', strat2: '#97744a', strat3: '#6b5240', strat4: '#4c3b38',
  rock: '#5f6290', rockD: '#45476f', rockL: '#7d80ad', moss: '#3f9a6a', mossL: '#5cc28a',
  kelp: '#3aa75a', kelpD: '#2a8448', kelpL: '#7ad67e',
  coralP: '#ff6fa8', coralPD: '#d9467f', coralV: '#a07dff', coralVD: '#7a58e0', coralY: '#ffcf4a', coralYD: '#e0a42a',
  urchin: '#3d2b6e', urchinL: '#7a5cc8', shell: '#fff0dc', shellD: '#f4b49c', pebble: '#a9a3b8', pebbleD: '#857f97',
  fish: '#4fc3ff', fishD: '#1f7fd6', fishY: '#ffd23f', ink: '#17122b', white: '#ffffff',
};

/** Star disc (central body): a low cushion dome, radius R voxels. Origin = centre of the base. */
export function starDisc(R, H, seed = 1) {
  const v = new Vox(); const r = rng(seed); const Rr = R + 0.5;
  for (let x = -R - 1; x <= R + 1; x++) for (let z = -R - 1; z <= R + 1; z++) {
    const d = Math.hypot(x, z) / Rr; if (d > 1) continue;
    const yt = Math.max(1, Math.round(H * (1 - 0.5 * d * d) * Math.sqrt(1 - Math.min(1, d) ** 6)));
    for (let y = 0; y <= yt; y++) {
      let c = y === 0 ? C.orangeD : C.orange;
      if (y === yt) c = hash3(x, 7, z + seed) < 0.2 ? C.orangeL : C.orange;
      v.set(x, y, z, c);
    }
  }
  // ring of tubercles + centre bump (raised cream beads)
  const ring = Math.max(2, Math.round(R * 0.55)); const nb = Math.max(6, Math.round(ring * 2.4));
  for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2; const x = Math.round(Math.cos(a) * ring), z = Math.round(Math.sin(a) * ring);
    const d = Math.hypot(x, z) / Rr; const yt = Math.max(1, Math.round(H * (1 - 0.5 * d * d) * Math.sqrt(1 - Math.min(1, d) ** 6))); v.set(x, yt + 1, z, C.tub); }
  const yc = Math.round(H); v.set(0, yc + 1, 0, C.tub); v.set(1, yc, 0, C.spot); v.set(-1, yc, 0, C.spot); v.set(0, yc, 1, C.spot); v.set(0, yc, -1, C.spot);
  // madreporite: the little off-centre sieve plate every real sea star has
  const mx = Math.round(R * 0.32), mz = -Math.round(R * 0.36); const dm = Math.hypot(mx, mz) / Rr;
  const ym = Math.max(1, Math.round(H * (1 - 0.5 * dm * dm))); v.set(mx, ym + 1, mz, C.madre); v.set(mx + 1, ym + 1, mz, C.madre);
  return v;
}

/** One arm along +x from its root (x = 0) to the tip (x = L). hw = half width at the root (voxels), H = height at the root. */
export function starArm(hw, L, H, seed = 1) {
  const v = new Vox();
  const prof = (x) => { const k = x / L; return { w: Math.max(0.5, hw * (1 - 0.74 * k ** 1.1)), h: Math.max(1, H * (1 - 0.6 * k)) }; };
  for (let x = 0; x <= L; x++) {
    const { w, h } = prof(x); const zi = Math.ceil(w);
    for (let z = -zi; z <= zi; z++) {
      const q = Math.abs(z) / (w + 0.5); if (q > 1) continue;
      const yt = Math.max(0, Math.round(h * Math.sqrt(1 - q * q)));
      for (let y = 0; y <= yt; y++) {
        let c = C.orange;
        if (y === 0) c = C.orangeD;
        else if (y === yt) {
          const side = Math.max(1, Math.round(w * 0.6));
          const hh = hash3(x, 3, z + seed * 11);
          if (Math.abs(z) === side && hh < 0.3 && x > 1 && x < L - 1) c = C.spot;
          else c = hh > 0.82 ? C.orangeL : C.orange;
        } else if (Math.abs(z) === zi) c = C.orangeD;
        v.set(x, y, z, c);
      }
    }
  }
  // dorsal row of raised cream tubercles down the middle of the arm
  for (let x = 2; x < L - 1; x += 3) { const { h } = prof(x); v.set(x, Math.round(h) + 1, 0, x % 2 ? C.spot : C.tub); }
  // tip: lighter, slightly upturned, with the red eyespot sea stars carry at each arm tip
  v.set(L + 1, 1, 0, C.orangeL); v.set(L + 1, 2, 0, C.eye);
  return v;
}

/** Rounded rock blob with moss on top. */
export function rock(sx, sy, sz, seed = 1) {
  const v = new Vox(), r = rng(seed);
  for (let x = -sx; x <= sx; x++) for (let y = 0; y <= sy; y++) for (let z = -sz; z <= sz; z++) {
    const n = (hash3(x + seed, y, z) - 0.5) * 0.35;
    const d = (x / sx) ** 2 + ((y + 0.6) / (sy + 0.6)) ** 2 + (z / sz) ** 2;
    if (d > 1 + n) continue;
    const top = (x / sx) ** 2 + ((y + 1.6) / (sy + 0.6)) ** 2 + (z / sz) ** 2 > 1 + n - 0.12;
    v.set(x, y, z, top && y > sy * 0.45 ? (hash3(x, y, z) < 0.5 ? C.moss : C.mossL) : y < 2 ? C.rockD : (hash3(x, y + 9, z) < 0.25 ? C.rockL : C.rock));
  }
  return v;
}

/** Branching coral (staghorn-ish). */
export function branchCoral(h = 10, seed = 1, col = C.coralP, colD = C.coralPD) {
  const v = new Vox(), r = rng(seed);
  const grow = (x, y, z, dx, dz, len, depth) => {
    for (let i = 0; i < len; i++) { y++; if (r() < 0.45) x += dx; if (r() < 0.45) z += dz; v.set(x, y, z, i < 1 && depth === 0 ? colD : col);
      if (depth < 2 && i > 1 && r() < 0.28) grow(x, y, z, r() < 0.5 ? -1 : 1, r() < 0.5 ? -1 : 1, Math.max(2, Math.round(len * 0.6)), depth + 1); }
    v.set(x, y + 1, z, '#ffd0e4');
  };
  v.box(-1, 0, -1, 1, 0, 1, colD);
  grow(0, 0, 0, 1, 0, h, 0); grow(0, 0, 0, -1, 1, Math.round(h * 0.8), 0); grow(0, 0, 0, 0, -1, Math.round(h * 0.7), 0);
  return v;
}

/** Sea fan: flat lacy fan in the x-y plane. */
export function seaFan(w = 7, h = 10, seed = 1) {
  const v = new Vox(), r = rng(seed);
  v.box(0, 0, 0, 0, 2, 0, C.coralVD);
  for (let y = 2; y <= h; y++) { const hw = Math.round(w * Math.sin(Math.PI * Math.min(1, (y - 1) / (h * 1.05))) ** 0.7);
    for (let x = -hw; x <= hw; x++) { const lace = (x + y) % 3 === 0 || (x - y) % 4 === 0 || Math.abs(x) === hw; if (lace && r() < 0.92) v.set(x, y, 0, (x * 7 + y) % 5 === 0 ? C.coralVD : C.coralV); } }
  return v;
}

/** Brain coral dome. */
export function brainCoral(R = 4) {
  const v = new Vox();
  for (let x = -R; x <= R; x++) for (let y = 0; y <= R; y++) for (let z = -R; z <= R; z++) {
    if (x * x + (y * 1.3) ** 2 + z * z > (R + 0.5) ** 2) continue;
    v.set(x, y, z, (Math.round(Math.sin(x * 0.9) * 1.5 + z) & 1) ? C.coralY : C.coralYD);
  }
  return v;
}

/** One kelp segment (a short stem with two leaves). Stack several with a little rotation each for a swaying strand. */
export function kelpSeg(len = 6, seed = 1) {
  const v = new Vox(), r = rng(seed);
  for (let y = 0; y < len; y++) { v.set(0, y, 0, C.kelpD);
    if (y % 3 === 1) { const s = (y + seed) % 2 ? 1 : -1; v.set(s, y, 0, C.kelp); v.set(2 * s, y + 1, 0, C.kelp); v.set(3 * s, y + 1, 0, C.kelpL); v.set(2 * s, y, 0, C.kelp); v.set(s, y + 1, 0, C.kelp); } }
  return v;
}

/** Spiky sea urchin. */
export function urchin(R = 2) {
  const v = new Vox();
  for (let x = -R; x <= R; x++) for (let y = 0; y <= R + 1; y++) for (let z = -R; z <= R; z++) if (x * x + (y - R * 0.8) ** 2 + z * z <= (R + 0.4) ** 2) v.set(x, y, z, C.urchin);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1], [1, 1, 1], [-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 0, 1], [-1, 0, -1], [1, 0, -1], [-1, 0, 1]];
  for (const [dx, dy, dz] of dirs) for (let k = R + 1; k <= R + 3; k++) v.set(dx * k * 0.8, R * 0.8 + dy * k * 0.8, dz * k * 0.8, k === R + 3 ? C.urchinL : C.urchin);
  return v;
}

/** Scallop shell lying on the sand. */
export function scallop() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let z = 0; z <= 4; z++) { if (x * x + (z - 0.5) ** 2 > 12.5) continue; const ridge = (x & 1) === 0; v.set(x, 0, z, C.shellD); v.set(x, 1, z, ridge ? C.shell : C.shellD); }
  v.box(-1, 0, -1, 1, 0, -1, C.shellD);
  return v;
}

/** Small reef fish facing +x (blue tang colours). */
export function fish() {
  const v = new Vox();
  v.box(0, 0, 0, 4, 2, 0, C.fish); v.box(1, -1, 0, 3, -1, 0, C.fish); v.box(1, 3, 0, 3, 3, 0, C.fishD); v.set(5, 1, 0, C.fish);
  v.box(1, 1, 0, 3, 1, 0, C.fishD); v.set(4, 2, 0, C.ink); v.set(4, 2, 1, C.white);
  v.box(-1, 0, 0, -1, 2, 0, C.fishY); v.set(-2, -1, 0, C.fishY); v.set(-2, 3, 0, C.fishY); v.box(-2, 0, 0, -2, 2, 0, C.fishY);
  for (const v2 of [...v.m.values()]) if (v2.z === 0) v.set(v2.x, v2.y, -1, v2.hex === C.white ? C.ink : v2.hex);   // two voxels thick
  v.set(4, 2, -1, C.ink); v.set(4, 2, -2, C.white); v.set(4, 2, 1, C.white);
  return v;
}

/** Pebble cluster. */
export function pebble(seed = 1) { const v = new Vox(); const r = rng(seed); v.set(0, 0, 0, r() < 0.5 ? C.pebble : C.pebbleD); if (r() < 0.6) v.set(1, 0, 0, C.pebbleD); if (r() < 0.4) v.set(0, 0, 1, C.pebble); return v; }
