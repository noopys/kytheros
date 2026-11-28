// Voxel models for the 2026-11-22 Q6 General Sherman scene (q6-sherman.js). Imports only the shared kit.
// The giant sequoia is built once as a fixed 180-voxel-tall template; the scene scales it so its tip lands on the guess.
import { Vox, rng, hash3 } from './voxel.js';
import { person, P } from './models.js';

export const SQ = {
  bark: ['#a8492a', '#b9573a', '#9a4026', '#c4653d', '#ad5030'], barkL: '#d97f4c', groove: '#5c2516', barkD: '#7a3220',
  char: '#2a1c19', charL: '#3b2822', limb: '#6e3220', limbD: '#552418', snag: '#c2b9ab', snagD: '#8f877b',
  leafD: '#1d3d2b', leaf: '#2d5e3e', leafM: '#3d7747', leafL: '#579653', leafH: '#7dbd66',
  duff: '#5b3a26', duffL: '#70492e', duffD: '#46301f', soil: '#3a271b', soilD: '#2b1d15', rock: '#55505e',
  fern: '#4f9a3e', fernL: '#73bf52', path: '#cbb48a', pathD: '#b59c72', post: '#6b4426', rail: '#8a5a32',
  ranger: '#7b8a4e', rangerD: '#55603a', hat: '#a07a42', hatD: '#7a5a2c', badge: '#ffc21a',
};
export const TH = 180;                     // template height in voxels (tip voxel = TH - 1)

/** Trunk radius (voxels) at height y of the template. Flared root buttress, then a nearly columnar taper. */
export function trunkR(y) {
  if (y <= 160) return 1.22 * (8.6 - 3.6 * (y / 160) ** 1.35 + 3.4 * Math.exp(-y / 5.5) + 1.6 * Math.exp(-y / 24));
  return Math.max(0.6, 6.1 - (y - 160) * 0.38);
}

/**
 * General Sherman: massive cinnamon-red fibrous trunk with vertical furrows and a basal fire scar, bare lower 40%,
 * crooked heavy limbs ending in rounded blue-green foliage clumps, a domed crown with dead silver snags at the top.
 * Returns { vox, halfW } where halfW[y] = widest |x| (voxels) at each template height (for the level line).
 */
export function sequoia(seed = 7) {
  const v = new Vox(), r = rng(seed); const NR = 30;
  // ---- trunk shell ----
  for (let y = 0; y < 172; y++) {
    const R = trunkR(y), m = Math.ceil(R) + 1;
    for (let x = -m; x <= m; x++) for (let z = -m; z <= m; z++) {
      const d = Math.hypot(x, z); if (d > R + 0.5 || d < R - 2.6) continue;
      const a = Math.atan2(z, x); const rf = ((a / (2 * Math.PI) + 1) * NR) % NR; const ri = Math.floor(rf), fr = rf - ri;
      const wob = Math.floor((y + ri * 5) / 9);                      // ridges wander a little
      const groove = fr < 0.24 + 0.1 * hash3(ri, wob, 3);
      if (groove && d > R - 0.6) continue;                           // furrow: one voxel deeper
      // fire scar: blackened cavity low on the front-left
      const scar = y < 11 - 24 * Math.abs(a - 2.62) && a > 2.2 && a < 3.05;
      if (scar && d > R - 1.4) continue;
      let c;
      if (scar) c = hash3(x, y, z) < 0.3 ? SQ.charL : SQ.char;
      else if (groove) c = SQ.groove;
      else { const h = hash3(ri, Math.floor((y + ri * 3) / 4), 1); c = SQ.bark[Math.floor(h * SQ.bark.length)];
        if (fr > 0.62 && fr < 0.8 && hash3(ri, y >> 2, 9) < 0.5) c = SQ.barkL;          // lit fibre ridge
        if (y < 3 && hash3(x, y, z) < 0.5) c = SQ.barkD; }
      v.set(x, y, z, c);
    }
  }
  // ---- crown: crooked limbs with foliage clumps ----
  const clump = (cx, cy, cz, rx, ry, rz) => {
    for (let x = Math.floor(-rx - 1); x <= rx + 1; x++) for (let y = Math.floor(-ry - 1); y <= ry + 1; y++) for (let z = Math.floor(-rz - 1); z <= rz + 1; z++) {
      const q = (x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 + (hash3(cx + x, cy + y, cz + z) - 0.5) * 0.45; if (q > 1) continue;
      const k = y / ry; const h = hash3(cx + x, cy + y * 3, cz + z);
      const c = k > 0.45 ? (h < 0.12 ? SQ.leafH : h < 0.6 ? SQ.leafL : SQ.leafM) : k > -0.2 ? (h < 0.5 ? SQ.leafM : SQ.leaf) : (h < 0.5 ? SQ.leaf : SQ.leafD);
      v.set(cx + x, cy + y, cz + z, c);
    }
  };
  const NL = 16;
  for (let i = 0; i < NL; i++) {
    const y0 = 74 + i * (84 / NL) + r() * 3; const ang = i * 2.39996 + r() * 0.4;
    const R = trunkR(y0); const len = (7 + r() * 8) * (1 - 0.35 * (y0 - 74) / 84) + (i < 3 ? 6 : 0);   // the lowest limbs are the famous giants
    const ca = Math.cos(ang), sa = Math.sin(ang); let ex = 0, ey = 0, ez = 0;
    const N = Math.ceil(len * 1.6);
    for (let k = 0; k <= N; k++) { const u = k / N; const rr = R - 1 + u * len;
      const yy = y0 - 2 * Math.sin(u * Math.PI) * (i < 5 ? 1 : 0.3) + u * u * len * 0.8;   // droop then elbow up
      const th = (i < 3 ? 2.3 : 1.7) * (1 - u) + 0.5;
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) if (dx * dx + dy * dy + dz * dz <= th * th + 0.3)
        v.set(ca * rr + dx, yy + dy, sa * rr + dz, (dy > 0 && hash3(k, dx, dz) < 0.6) ? SQ.limb : SQ.limbD);
      ex = ca * rr; ey = yy; ez = sa * rr; }
    const s = 0.9 + r() * 0.45;
    clump(Math.round(ex), Math.round(ey + 2), Math.round(ez), 6 * s, 3.4 * s, 5.5 * s);
    if (r() < 0.6) { const mx = ca * (R + len * 0.5), mz = sa * (R + len * 0.5); clump(Math.round(mx), Math.round(y0 + len * 0.2 + 3), Math.round(mz), 4.5 * s, 2.8 * s, 4.5 * s); }
  }
  // dense irregular column of foliage masses hugging the upper trunk, rounding into a dome
  for (let y = 86, i = 0; y <= 166; y += 4, i++) for (let j = 0; j < 2; j++) {
    const a = i * 1.7 + j * 3.3 + r() * 1.2; const rr = trunkR(y) + 2 + r() * 4 * (1 - (y - 86) / 120);
    const big = 1 - 0.25 * (y - 86) / 80;
    clump(Math.round(Math.cos(a) * rr), y + Math.round(r() * 2), Math.round(Math.sin(a) * rr), (5.5 + r() * 2.5) * big, 3.6 + r() * 1.4, (5.5 + r() * 2.5) * big); }
  clump(0, 166, 0, 8.5, 5.5, 8); clump(1, 171, -1, 6, 4, 5.5);
  // dead silver snags poking out of the top (the tip voxel is exactly TH - 1)
  v.line([0, 160, 0], [0, TH - 1, 0], (i, n) => i > n - 4 ? SQ.snag : (i % 3 ? SQ.snag : SQ.snagD));
  v.line([0, 161, 1], [1, TH - 4, 1], SQ.snagD);
  v.line([1, 164, 0], [8, 176, 2], (i) => i % 2 ? SQ.snag : SQ.snagD);
  v.line([-1, 163, 0], [-7, 174, -1], (i) => i % 2 ? SQ.snag : SQ.snagD);
  for (const [k, vv] of [...v.m]) if (vv.y >= TH) v.m.delete(k);      // nothing above the tip
  const halfW = new Float32Array(TH + 1);
  for (const vv of v.m.values()) if (vv.y >= 0 && vv.y <= TH) halfW[vv.y] = Math.max(halfW[vv.y], Math.abs(vv.x) + 0.5);
  return { vox: v, halfW };
}

/** Sequoia cone (for a guess of 0 ft: nothing has grown yet). */
export function cone() {
  const v = new Vox();
  for (let y = 0; y < 5; y++) { const r = y === 0 || y === 4 ? 0 : 1; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) v.set(x, y, z, (x + y + z) & 1 ? '#8a5a32' : '#6b4426'); }
  v.set(0, 5, 0, '#4d8a50'); return v;
}

/** Park ranger: olive uniform, flat-brimmed campaign hat, gold badge. */
export function ranger() {
  const v = person({ shirt: SQ.ranger, pants: SQ.rangerD });
  v.box(-1, 7, -1, 3, 7, 2, SQ.hat); v.box(0, 8, 0, 2, 8, 1, SQ.hat); v.set(1, 9, 0, SQ.hatD); v.set(0, 3, 2, SQ.badge);
  return v;
}
export function tourist(shirt, hat = null) { return person({ shirt, pants: '#3a4a7a', hat }); }

/** Low rustic fence ring (radius in voxels) with posts and two rails, plus fern tufts. */
export function fenceRing(R) {
  const v = new Vox(); const n = Math.max(24, Math.round(2 * Math.PI * R));
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; const x = Math.cos(a) * R, z = Math.sin(a) * R;
    v.set(x, 3, z, SQ.rail); v.set(x, 6, z, SQ.rail); }
  const np = Math.max(8, Math.round(2 * Math.PI * R / 10));
  for (let i = 0; i < np; i++) { const a = i / np * 2 * Math.PI; const x = Math.cos(a) * R, z = Math.sin(a) * R;
    for (let y = 0; y <= 7; y++) v.set(x, y, z, y === 7 ? '#a06a3a' : SQ.post); }
  return v;
}
export { P };
