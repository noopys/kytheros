// Q6 (US Constitution amendments) voxel models: quill, wax seal, parchment roll, scroll rod, desk props, Capitol skyline.
// Builds on the shared kit (voxel.js / models.js, read-only). All sizes in voxels; x = travel (bow +x), y up, z toward camera.
import { Vox, rng, hash3 } from './voxel.js';
import { P } from './models.js';

export const Q6 = {
  ink: '#1c2350', inkL: '#2c3570', parch: '#f4e8c8', parchD: '#e6d4a8', parchE: '#d6bc86', parchL: '#fbf3dc',
  wax: '#d8322c', waxD: '#9c1e1a', waxL: '#ee5a48', leather: '#2f6e4a', leatherD: '#245a3c', walnut: '#6a3c22', walnutD: '#4e2a16', walnutL: '#87512e',
  brass: '#ffc21a', brassD: '#c98a0e', bronze: '#b8743a', bronzeD: '#8a5226', sky1: '#1f2658', sky2: '#1d2456', sky3: '#171d48', skyT: '#262e68', win: '#ffcf5a',
  feather: '#f6f6f2', featherD: '#d8dce8', featherB: '#5fd4f4', featherBD: '#3aa6d8',
};

/** Goose-feather quill, nib at the origin, shaft along +y. Vane is broad in x (reads in side view), 1-2 voxels thick in z. */
export function quill() {
  const v = new Vox();
  // nib: steel tip + ink-dark split point, brass ferrule
  v.set(0, 0, 0, Q6.ink); v.set(0, 1, 0, Q6.ink); v.box(0, 2, 0, 0, 3, 0, P.stoneD); v.box(-1, 3, 0, 1, 3, 0, P.stone);
  v.box(-1, 4, -1, 1, 5, 1, Q6.brass); v.box(-1, 5, -1, 1, 5, 1, Q6.brassD);
  // bare shaft (calamus)
  v.box(0, 6, 0, 0, 8, 0, '#efe6cf');
  // vane: asymmetric feather, wider on the trailing (-x) side, barbs alternate shade for a striped look
  const L = 22;
  for (let y = 8; y <= 8 + L; y++) {
    const k = (y - 8) / L; const prof = Math.sin(Math.PI * Math.min(1, k * 1.08)) ** 0.7;
    const wl = Math.round(4.6 * prof + (k > 0.9 ? -1 : 0)), wr = Math.round(2.6 * prof);
    v.set(0, y, 0, '#fffaf0');                                          // rachis
    for (let x = -wl; x <= wr; x++) { if (x === 0) continue;
      const barb = ((y + Math.abs(x) * (x < 0 ? 1 : -1)) % 3 === 0);         // diagonal barb lines
      const tipBlue = k > 0.62 && Math.abs(x) >= Math.max(1, (x < 0 ? wl : wr) - 1 - Math.round((k - 0.62) * 6));
      let c = barb ? Q6.featherD : Q6.feather; if (tipBlue) c = barb ? Q6.featherBD : Q6.featherB;
      if (hash3(x, y, 7) < 0.05 && Math.abs(x) > 1) continue;              // a few split barbs
      v.set(x, y, 0, c); if (Math.abs(x) <= 2) v.set(x, y, -1, Q6.featherD);   // a little thickness near the rachis
    }
  }
  v.set(0, 9 + L, 0, Q6.featherB);
  return v;
}

/** Red wax seal: a lumpy wax puddle with a raised rim, pressed centre and a gold star emboss. Fine resolution (use scale ~0.42). */
export function seal(r = 4, seed = 1, ribbon = false) {
  const v = new Vox(), R = rng(seed);
  if (ribbon) for (const s of [-1, 1]) for (let i = 0; i < r + 5; i++) { const x = s * (1 + Math.round(i * 0.45)); v.set(x, 0, -i - 1, '#3a5bd8'); v.set(x + s, 0, -i - 1, '#2a44b0'); if (i === r + 4) { v.set(x, 0, -i - 2, '#3a5bd8'); } } const lump = Array.from({ length: 12 }, () => (R() - 0.5) * 1.1);
  for (let x = -r - 2; x <= r + 2; x++) for (let z = -r - 2; z <= r + 2; z++) {
    const d = Math.hypot(x, z), a = (Math.atan2(z, x) + Math.PI) / (2 * Math.PI) * 12; const i0 = Math.floor(a) % 12, f = a - Math.floor(a);
    const wob = r + 0.5 + lump[i0] * (1 - f) + lump[(i0 + 1) % 12] * f;
    if (d > wob) continue;
    v.set(x, 0, z, d > wob - 1 ? Q6.waxD : Q6.wax);                     // wax puddle
    if (d > r - 1.6 && d <= wob - 0.6) v.set(x, 1, z, (x + z) % 3 === 0 ? Q6.waxL : Q6.wax);  // raised rim
  }
  const star = ['..#..', '.###.', '#####', '.###.', '.#.#.'];               // pixel star, point toward -z (away = up on screen)
  star.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') v.set(i - 2, 1, j - 2, j === 0 || i === 2 ? '#ffe58a' : Q6.brass); }));
  return v;
}

/** Parchment roll (axis along z, centered), radius rr in voxels (use scale 0.5), length 2*hz+1, wooden rod + brass finials. */
export function roll(rr = 5, hz = 13) {
  const v = new Vox();
  for (let x = -rr; x <= rr; x++) for (let y = -rr; y <= rr; y++) { const d = Math.hypot(x, y); if (d > rr + 0.3) continue;
    for (let z = -hz; z <= hz; z++) {
      const end = Math.abs(z) === hz; const ang = Math.atan2(y, x);
      let c = (Math.floor(d) % 2) ? Q6.parch : Q6.parchD;               // concentric layers on the end faces
      if (!end) c = (Math.round((ang + Math.PI) / (Math.PI / 4)) % 2) ? Q6.parch : Q6.parchL;  // faint bands so the spin reads
      if (d < 1.6) c = Q6.walnut;
      if (!end && d > rr - 0.7 && Math.abs(ang - 0.4) < 0.25) c = Q6.parchE;   // one darker seam line (the paper's edge)
      v.set(x, y, z, c);
    } }
  for (const s of [-1, 1]) { for (let z = hz + 1; z <= hz + 3; z++) v.box(-1, -1, s * z, 1, 1, s * z, Q6.walnut);
    v.box(-2, -2, s * (hz + 4), 2, 2, s * (hz + 5), Q6.brass); v.box(-1, -1, s * (hz + 6), 1, 1, s * (hz + 6), Q6.brassD); }
  return v;
}

/** The scroll's start rod (sits across the parchment's left edge), along z. */
export function rod(hz = 7) {
  const v = new Vox(); v.box(0, 0, -hz, 1, 1, hz, Q6.walnut); v.box(0, 1, -hz, 1, 1, hz, Q6.walnutL);
  for (const s of [-1, 1]) { v.box(-1, -1, s * (hz + 1), 2, 2, s * (hz + 2), Q6.brass); v.box(0, 0, s * (hz + 3), 1, 1, s * (hz + 3), Q6.brassD); }
  return v;
}

/** Brass candlestick with a lit candle (flame is a glow voxel). */
export function candle(h = 7) {
  const v = new Vox(); v.box(-2, 0, -2, 2, 0, 2, Q6.brassD); v.box(-1, 1, -1, 1, 1, 1, Q6.brass); v.box(0, 2, 0, 0, 3, 0, Q6.brass); v.box(-1, 4, -1, 1, 4, 1, Q6.brass);
  v.box(0, 5, 0, 0, 5 + h, 0, '#fbf3dc'); v.set(1, 5 + h - 1, 0, '#fbf3dc'); v.set(0, 6 + h, 0, Q6.ink);
  v.set(0, 7 + h, 0, '#ffcf5a', true); v.set(0, 8 + h, 0, '#ff9a2a', true); v.set(0, 9 + h, 0, '#fff2b0', true);
  return v;
}

/** Glass inkwell with brass lid ring and a dark ink surface. */
export function inkwell() {
  const v = new Vox(); v.box(-2, 0, -2, 2, 2, 2, '#3a4a9a'); v.box(-2, 1, -2, 2, 1, 2, '#2c3a86'); v.box(-1, 3, -1, 1, 3, 1, Q6.brass); v.set(0, 3, 0, Q6.ink); v.box(-2, 2, -2, 2, 2, -2, '#4a5cb0');
  return v;
}

/** Little desk flag (13 stripes simplified to 7, blue canton with white dots) on a walnut base with a gold finial. */
export function deskFlag() {
  const v = new Vox();
  v.box(-2, 0, -2, 2, 0, 2, Q6.walnut); v.box(-1, 1, -1, 1, 1, 1, Q6.walnutL);
  v.box(0, 2, 0, 0, 17, 0, Q6.brassD); v.box(0, 18, 0, 0, 18, 0, Q6.brass); v.set(0, 19, 0, '#ffe58a');
  for (let y = 0; y < 7; y++) for (let x = 1; x <= 11; x++) {
    const wave = Math.round(Math.sin(x * 0.7) * 0.6); const yy = 10 + y + (x > 6 ? 0 : 0);
    let c = y % 2 ? '#f6f6f2' : Q6.wax; if (y >= 3 && x <= 5) c = ((x + y) % 2 === 0) ? '#f6f6f2' : '#2c3a86';
    v.set(x, yy, wave, c);
  }
  return v;
}

/** Stack of 2-3 closed books. */
export function books(seed = 1) {
  const v = new Vox(), R = rng(seed); const cols = [['#8a1e1a', '#5c1210'], ['#2c3a86', '#1f2a66'], ['#2f6e4a', '#1f4a32']]; let y = 0;
  for (let i = 0; i < 3; i++) { const [c, d] = cols[(i + seed) % 3]; const w = 4 + Math.floor(R() * 2), dz = 3, ox = Math.floor(R() * 2) - 1;
    v.box(-w + ox, y, -dz, w + ox, y + 1, dz, c); v.box(-w + ox + 1, y, -dz + 1, w + ox, y + 1, dz, '#f4ecd6'); v.box(-w + ox, y, -dz, -w + ox, y + 1, dz, d); v.box(-w + ox, y + 1, -dz, w + ox, y + 1, dz, c);
    v.set(-w + ox, y, 0, Q6.brass); y += 2; }
  return v;
}

/** US Capitol skyline silhouette (muted, for the far parallax layer), a few lit windows. Centered on x=0, base at y=0. */
export function capitol() {
  const v = new Vox(); const body = Q6.sky2, dark = Q6.sky3, lit = Q6.win;
  v.box(-30, 0, -3, 30, 7, 3, body);                                     // wings
  for (let x = -28; x <= 28; x += 3) if (Math.abs(x) > 8) v.set(x, 4, 4, hash3(x, 1, 1) < 0.45 ? lit : dark, hash3(x, 1, 1) < 0.45);
  v.box(-31, 8, -3, 31, 8, 3, Q6.skyT); v.box(-9, 0, -4, 9, 11, 4, body); v.box(-10, 12, -4, 10, 12, 4, Q6.skyT);  // central block + cornice
  for (let x = -8; x <= 8; x += 2) v.box(x, 1, 5, x, 10, 5, Q6.skyT);  // colonnade
  for (let x = -7; x <= 7; x++) { const h = 13 + Math.round(4 * (1 - Math.abs(x) / 8)); v.box(x, 13, -3, x, Math.min(h, 15), 3, body); }  // pediment
  v.box(-8, 16, -6, 8, 22, 6, body); for (let x = -7; x <= 7; x += 2) v.box(x, 17, 7, x, 21, 7, Q6.skyT);   // drum + columns
  for (let y = 23; y <= 33; y++) { const r = 9 * Math.sqrt(Math.max(0, 1 - ((y - 22) / 11.5) ** 2)); for (let x = -9; x <= 9; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) <= r) v.set(x, y, z, y === 23 ? Q6.skyT : body); }  // dome
  v.box(-1, 34, -1, 1, 37, 1, body); v.set(0, 35, 2, lit, true); v.set(0, 38, 0, Q6.skyT); v.set(0, 39, 0, Q6.skyT);  // lantern + statue
  for (const x of [-4, 0, 4]) v.set(x, 19, 7, lit, true);
  return v;
}
