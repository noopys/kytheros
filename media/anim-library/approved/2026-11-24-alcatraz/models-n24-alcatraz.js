// Kytheros Day 15 (2026-11-24) "Officially, no one ever escaped Alcatraz. How many prisoners tried?" voxel models.
// The Rock at night (hill, long cellhouse with barred lit windows, lighthouse, water tower, dock guard tower with searchlight),
// the Golden Gate Bridge + dark headlands behind it, a striped convict who vaults off the rocks, and a crawling swimmer
// (body + two stroking arms). Imports only ./voxel.js. Units are voxels; the scene decides the scale.
import { Vox, hash3 } from './voxel.js';

export const AC = {
  rock: '#74738f', rockD: '#575672', rockL: '#9288a8', rockT: '#8c7a6a', grass: '#6d8854', grassD: '#4f6a42', grassL: '#93a35a', guano: '#cfd2e2', wet: '#454968',
  conc: '#d4d6e2', concD: '#b4b8cc', concS: '#9498b2', roof: '#6d7391', roofD: '#555b79', win: '#ffcf72', winOff: '#3b4160', bar: '#4a5070',
  white: '#f1f2fa', red: '#c9382d', redD: '#992820', glass: '#ffe08a', tank: '#c2ae88', tankD: '#85704f', rust: '#a4623c', steel: '#8890ac', steelD: '#646b88',
  orange: '#e8602a', orangeD: '#bd4620', orangeL: '#ff8446', hill: '#202a58', hillL: '#2c3870', fog: '#8fa4d8',
  skin: '#f0b98a', skinD: '#cf936a', black: '#25252f', stripe: '#f4f1e8', shoe: '#2a2020',
  wood: '#7a4a2a', woodD: '#553219',
};

/** Hill + shore. Voxel coords, water level y=0. A steep rock: flat plateau (cellhouse yard) at T, a lower dock ledge to the east, cliffs all round. */
export function island() {
  const v = new Vox(); const T = 24, LH = 8;
  const vn = (x, z, sc, sd) => { const fx = x / sc, fz = z / sc, ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz, sm = (k) => k * k * (3 - 2 * k); const g = (a, b) => hash3(ix + a, sd, iz + b); return (g(0, 0) * (1 - sm(ax)) + g(1, 0) * sm(ax)) * (1 - sm(az)) + (g(0, 1) * (1 - sm(ax)) + g(1, 1) * sm(ax)) * sm(az); };
  const rectD = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  const hs = new Map(), inner = new Map();
  for (let x = -50; x <= 44; x++) for (let z = -24; z <= 24; z++) {
    const n = hash3(x, 5, z);
    const dp = rectD(x, z, -32, 15, -7, 7), dl = rectD(x, z, 15, 26, -10, 6);
    let h = Math.max(T - 1.5 * dp * (1 + 0.18 * Math.sin(x * 0.3 + z * 0.2)) + (vn(x, z, 3, 3) - 0.5) * 4, LH - 1.25 * dl + (n - 0.5) * 1.4);
    h = Math.round(h); if (h < 1) continue;
    if (dp === 0) h = T; else if (dl === 0) h = LH;
    hs.set(x + ',' + z, h); inner.set(x + ',' + z, dp === 0 ? 1 : dl === 0 ? 2 : 0);
  }
  const H = (x, z) => hs.get(x + ',' + z) ?? -1;
  for (const [k, h] of hs) {
    const [x, z] = k.split(',').map(Number); const flat = inner.get(k); const hf = Math.max(H(x, z + 1), 0);
    for (let y = -3; y <= h; y++) {
      const m = hash3(x, y, z); let c;
      const exposedFront = y > hf, patch = vn(x, z, 8, 8), tone = vn(x + y * 2, z, 7, 9);
      if (y === h && flat) c = flat === 1 ? (m < 0.4 ? AC.rockT : AC.concD) : (m < 0.5 ? AC.concD : AC.rockT);
      else if (y === h && (!exposedFront || h - hf <= 2) && patch > 0.4) c = m < 0.6 ? AC.grass : m < 0.9 ? AC.grassD : AC.grassL;
      else if (y < 2) c = m < 0.5 ? AC.wet : AC.rockD;
      else { const strata = (y + Math.floor(x / 7) + Math.floor(z / 5)) % 6; c = strata === 0 ? AC.rockD : strata === 3 ? AC.rockT : tone > 0.55 ? AC.rockL : tone < 0.3 ? AC.rockD : AC.rock; if (m < 0.03) c = AC.guano; if (y >= h - 2 && h - hf > 2 && patch > 0.55 && m < 0.5) c = AC.grassD; }
      v.set(x, y, z, c);
    }
  }
  for (const [k, h] of hs) { if (h > 2) continue; const [x, z] = k.split(',').map(Number); if (hash3(x, 2, z) < 0.65) v.set(x, 1, z, hash3(x, 3, z) < 0.5 ? '#e4ecff' : '#b9c8f0'); }   // surf line
  return { vox: v, T, topAt: (x, z) => Math.max(H(x, z), 0) };
}

const win = (v, x, y, z, on, w = 2, h = 3, flip = false) => {   // barred window on a z-facing wall
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) v.set(x + i, y + j, z, on ? AC.win : AC.winOff, on);
  if (h >= 3) for (let i = 0; i < w; i++) v.set(x + i, y + 1, z, AC.bar);
  if (w >= 2) for (let j = 0; j < h; j++) v.set(x + (flip ? 1 : 0), y + j, z, j === 1 ? AC.bar : on ? '#e8b25a' : AC.winOff, false);
};

/** The long concrete Main Cellhouse. x 0..30 (front face z=4), base y=T. */
export function cellhouse(T) {
  const v = new Vox(); const y0 = T + 1;
  v.box(0, y0, -4, 26, y0 + 12, 4, AC.conc);
  v.box(0, y0, -4, 26, y0, 4, AC.concD);                      // dark foot course
  v.box(0, y0 + 12, -4, 26, y0 + 12, 4, AC.concS);            // roof edge band
  v.box(1, y0 + 13, -3, 25, y0 + 13, 3, AC.roofD);            // roof deck
  v.box(3, y0 + 14, -2, 23, y0 + 15, 2, AC.roof);            // central clerestory block
  for (let x = 4; x <= 22; x += 2) { v.set(x, y0 + 15, 2, AC.win, true); v.set(x + 1, y0 + 15, 2, '#d9a54f', true); }   // skylight glow strip
  for (let x = 3; x <= 23; x += 6) v.box(x, y0 + 14, -3, x + 1, y0 + 17, -3, AC.concS);
  // front windows: two storeys of barred slits, a few dark ones
  for (let c = 0; c < 8; c++) { const x = 1 + c * 3 + (c > 4 ? 0 : 0); for (const [r, y] of [[0, y0 + 2], [1, y0 + 7]]) win(v, x, y, 4, hash3(c, r, 3) > 0.14, 2, 4 - 0); }
  // end gables: big window + pilasters
  for (const x of [0, 26]) for (let z = -3; z <= 3; z += 2) { v.box(x, y0 + 2, z, x, y0 + 5, z, AC.concS); }
  v.box(19, y0 + 16, -1, 21, y0 + 16, 0, AC.steelD); v.set(20, y0 + 17, 0, '#ff4a3a', true);                       // alarm beacon
  // water tank + stack on the roof (left end)
  v.box(2, y0 + 14, -3, 4, y0 + 18, -1, AC.tankD); v.box(2, y0 + 19, -3, 4, y0 + 19, -1, AC.tank);
  v.box(0, y0 + 13, 2, 1, y0 + 20, 3, AC.concS);
  // admin wing at the right end (lower, with a pitched red roof)
  v.box(27, y0, -4, 35, y0 + 8, 4, AC.conc); v.box(27, y0, -4, 35, y0, 4, AC.concD);
  for (let i = 0; i <= 4; i++) v.box(27, y0 + 9 + i, -4 + i, 35, y0 + 9 + i, 4 - i, i % 2 ? AC.red : AC.redD);
  for (const x of [28, 31, 33]) { win(v, x, y0 + 3, 4, hash3(x, 1, 1) > 0.3, 2, 3); }
  // rec-yard wall + catwalk toward the front
  v.box(0, y0 - 1, 5, 22, y0 + 1, 5, AC.concS); for (let x = 1; x < 22; x += 4) v.box(x, y0 + 2, 5, x, y0 + 4, 5, AC.steelD);
  return v;
}

/** Lighthouse: keeper's house + white tapered tower + lantern room + red cap. Base y=0 at the ground. */
export function lighthouse() {
  const v = new Vox();
  v.box(-5, 0, -4, 5, 5, 4, AC.white); v.box(-5, 0, -4, 5, 0, 4, AC.concD);
  for (let i = 0; i <= 3; i++) v.box(-5, 6 + i, -4 + i, 5, 6 + i, 4 - i, i % 2 ? AC.red : AC.redD);
  win(v, -4, 2, 4, true, 2, 3); win(v, 2, 2, 4, true, 2, 3);
  for (let y = 6; y <= 25; y++) { const r = y < 14 ? 3 : y < 20 ? 2.6 : 2.2; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (x * x + z * z <= r * r + 0.5) v.set(x, y, z, (y === 15 || y === 22) ? AC.concS : (hash3(x, y, z) < 0.07 ? AC.concD : AC.white)); }
  v.set(0, 12, 3, AC.winOff); v.set(0, 18, 3, AC.winOff);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.abs(x) + Math.abs(z) < 7 && (Math.abs(x) === 4 || Math.abs(z) === 4 || x * x + z * z < 14)) v.set(x, 26, z, x * x + z * z < 11 ? AC.steelD : AC.steel);   // gallery
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if ((Math.abs(x) === 4 || Math.abs(z) === 4) && Math.abs(x) + Math.abs(z) < 7) v.set(x, 27, z, AC.steel);
  for (let y = 27; y <= 30; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 2 ? (Math.abs(x) + Math.abs(z) < 4) : false) v.set(x, y, z, y % 2 || Math.abs(x) + Math.abs(z) === 3 ? AC.glass : '#fff1b8', true);
  v.box(-1, 28, -1, 1, 30, 1, '#fff7d0', true);
  for (let i = 0; i <= 2; i++) v.box(-3 + i, 31 + i, -3 + i, 3 - i, 31 + i, 3 - i, i % 2 ? AC.red : AC.redD);
  v.set(0, 34, 0, AC.steel);
  return v;
}

/** Water tower: round tank on a trestle. y=0 at ground. */
export function waterTower() {
  const v = new Vox();
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) v.box(x, 0, z, x, 14, z, AC.concD);
  for (let y = 3; y <= 14; y += 5) for (let i = -3; i <= 3; i++) { v.set(i, y, -3, AC.concS); v.set(i, y, 3, AC.concS); v.set(-3, y, i, AC.concS); v.set(3, y, i, AC.concS); }
  for (let i = -3; i <= 3; i++) { v.set(i, 7, i, AC.steelD); v.set(i, 7, -i, AC.steelD); v.set(i, 12, i, AC.steelD); v.set(i, 12, -i, AC.steelD); }
  for (let y = 15; y <= 25; y++) { const r = y < 17 ? 3.4 : 4.6; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (x * x + z * z <= r * r) {
    const band = (y - 15) % 4 === 0; v.set(x, y, z, band ? AC.tankD : hash3(x, y, z) < 0.1 ? AC.rust : AC.tank); } }
  for (let i = 0; i <= 3; i++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (x * x + z * z <= (4.6 - i * 1.5) ** 2) v.set(x, 26 + i, z, i % 2 ? AC.tankD : AC.steel);
  v.set(0, 30, 0, AC.steelD);
  // chalk-letter-ish band facing the camera (ALCATRAZ-ish dashes would be unreadable): a red stripe
  for (let x = -3; x <= 3; x++) v.set(x, 21, 5 - Math.round(Math.sqrt(Math.max(0, 21 - x * x))) + 0, AC.red);
  return v;
}

/** Dock guard tower: slim concrete shaft, glass booth with a searchlight arm to +x. y=0 ground. */
export function guardTower() {
  const v = new Vox();
  v.box(-2, 0, -2, 2, 14, 2, AC.conc); v.box(-2, 0, -2, 2, 1, 2, AC.concD);
  for (let y = 3; y <= 12; y += 3) v.box(-1, y, 2, 0, y + 1, 2, AC.winOff);
  v.box(-3, 15, -3, 3, 15, 3, AC.concS);
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) v.box(x, 16, z, x, 20, z, AC.steelD);
  for (let y = 16; y <= 20; y++) for (let i = -2; i <= 2; i++) { if (y < 20) { v.set(i, y, 3, y === 18 ? AC.glass : '#c9a85a', true); v.set(i, y, -3, '#b09050', true); v.set(3, y, i, '#d5b862', true); v.set(-3, y, i, '#c9a85a', true); } }
  v.box(-3, 21, -3, 3, 21, 3, AC.roofD); v.box(-2, 22, -2, 2, 22, 2, AC.roof); v.box(-1, 23, -1, 1, 23, 1, AC.roof);
  v.box(-5, 15, -1, -3, 15, 1, AC.steelD);   // catwalk
  return v;
}

/** Fence section along the cliff edge (posts + wire). length n voxels along x. */
export function fence(n, h = 3) { const v = new Vox(); for (let x = 0; x <= n; x++) { if (x % 4 === 0) v.box(x, 0, 0, x, h, 0, AC.steelD); v.set(x, h, 0, AC.steel); v.set(x, 1, 0, x % 2 ? AC.steel : null); } return v; }

/** Golden Gate Bridge (broadside): two International-Orange towers, deck, main cables with suspenders. x from 0..span. */
export function bridge(span = 40, towerH = 30) {
  const v = new Vox(); const deckY = 6, x1 = Math.round(span), cx = x1 / 2;
  const tower = (tx) => {
    for (const z of [-1, 0]) for (const dx of [0, 1]) { v.box(tx + dx - 0, 0, z, tx + dx, towerH, z, (z + dx) % 2 ? AC.orange : AC.orangeL); }
    v.box(tx, 0, -1, tx + 1, towerH, -1, AC.orangeD);
    for (const [y0, y1b] of [[towerH - 2, towerH], [towerH - 9, towerH - 8], [towerH - 16, towerH - 15], [deckY - 1, deckY - 1]]) { v.box(tx - 1, y0, -1, tx + 2, y1b, 0, AC.orange); }
    v.box(tx - 1, towerH + 1, -1, tx + 2, towerH + 1, 0, AC.orangeD);
    for (const y of [towerH - 12, towerH - 5]) for (let k = 0; k <= 3; k++) { v.set(tx + (k % 2), y + 1 + Math.floor(k / 2), -1, AC.orangeD); }
  };
  const t0 = 4, t1 = x1 - 4; tower(t0); tower(t1);
  v.box(-10, deckY, -1, x1 + 12, deckY, 0, AC.orange); v.box(-10, deckY - 1, -1, x1 + 12, deckY - 1, 0, AC.orangeD);
  for (let x = -10; x <= x1 + 12; x += 2) v.set(x, deckY + 1, 0, AC.orangeD);                      // railing posts
  // main cable: parabola between tower tops (sags to just above the deck mid-span), side cables slope down to the deck ends
  const topY = towerH + 1, midY = deckY + 3;
  for (let x = t0; x <= t1; x++) { const k = (x - cx) / ((t1 - t0) / 2); const y = Math.round(midY + (topY - midY) * k * k); v.set(x, y, -1, AC.orangeL); v.set(x, y, 0, AC.orange); if ((x - t0) % 2 === 0 && y > deckY + 1) v.box(x, deckY + 1, 0, x, y - 1, 0, '#c3401f'); }
  for (const [ta, xe, sg] of [[t0, -10, -1], [t1, x1 + 12, 1]]) { const len = Math.abs(xe - ta); for (let i = 0; i <= len; i++) { const x = ta + sg * i; const y = Math.round(topY - (topY - deckY - 1) * Math.pow(i / len, 1.4)); v.set(x, y, -1, AC.orangeL); v.set(x, y, 0, AC.orange); if (i % 3 === 0 && y > deckY + 1) v.box(x, deckY + 1, 0, x, y - 1, 0, '#c3401f'); } }
  return v;
}

/** Far headland silhouette (dark blue hills with a few lit windows). w voxels wide. */
export function headland(w, hMax, seed = 1, lights = 6) {
  const v = new Vox();
  for (let x = 0; x < w; x++) { const k = x / (w - 1); const h = Math.max(1, Math.round(hMax * (0.35 + 0.65 * Math.sin(Math.PI * Math.pow(k, 0.9))) * (0.82 + 0.18 * Math.sin(x * 0.55 + seed)) + hash3(x, seed, 2) * 1.2));
    for (let z = -1; z <= 0; z++) for (let y = 0; y < h; y++) v.set(x, y, z, y > h - 3 ? AC.hillL : AC.hill); }
  for (let i = 0; i < lights; i++) { const x = Math.floor(hash3(i, seed, 5) * (w - 2)) + 1; const y = Math.floor(hash3(i, seed, 6) * 4) + 1; v.set(x, y, 0, hash3(i, 9, 9) < 0.7 ? '#ffd88a' : '#ffffff', true); }
  return v;
}

/** Moon crescent, radius 7, faces +z. */
export function crescent() {
  const v = new Vox();
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) if (x * x + y * y <= 49 && (x - 3.5) ** 2 + (y - 2) ** 2 > 42) v.set(x, y, 0, hash3(x, y, 1) < 0.2 ? '#ffe9a8' : '#fff4c8', true);
  return v;
}

/** Convict leaping off the rocks. Faces +z, feet y=0. Arms up. ~13 voxels tall. */
export function convict({ arms = 'up' } = {}) {
  const v = new Vox(); const S = (y) => (y % 2 ? AC.black : AC.stripe);
  for (const sx of [-1, 1]) { const x0 = sx > 0 ? 1 : -2; v.box(x0, 0, 0, x0 + 0, 0, 2, AC.shoe); v.box(x0 + (sx > 0 ? 0 : 1), 0, 0, x0 + (sx > 0 ? 0 : 1), 0, 2, AC.shoe); for (let y = 1; y <= 4; y++) { v.box(sx > 0 ? 1 : -2, y, 0, sx > 0 ? 2 : -1, y, 1, S(y)); } }
  for (let y = 5; y <= 9; y++) v.box(-2, y, -1, 2, y, 1, S(y));                             // torso striped
  v.set(0, 5, 2, AC.black); v.set(-1, 5, 1, AC.black);                                      // belt-ish
  for (const sx of [-1, 1]) { const x = 3 * sx; if (arms === 'up') { v.box(x, 7, 0, x, 9, 0, S(8)); v.box(x + sx, 10, 0, x + sx, 12, 0, S(11)); v.set(x + sx, 13, 0, AC.skin); v.set(x + sx, 12, 0, S(12)); }
    else { v.box(x, 4, 0, x, 9, 0, S(5)); v.set(x, 3, 0, AC.skin); } }
  // head 4x4x4 with a pillbox striped cap
  v.box(-2, 10, -1, 1, 13, 2, AC.skin); for (let x = -2; x <= 1; x++) for (let z = -1; z <= 2; z++) v.set(x, 10, z, AC.skinD);
  v.box(-2, 14, -1, 1, 14, 2, AC.black); v.box(-2, 15, -1, 1, 15, 2, AC.stripe); v.box(-1, 16, 0, 0, 16, 1, AC.black);
  v.set(-2, 14, 3, AC.black); v.box(-2, 14, 2, 1, 14, 2, AC.black);
  v.set(-1, 12, 2, AC.black); v.set(0, 12, 2, AC.black); v.set(-2, 11, 2, AC.skinD); v.set(1, 11, 2, AC.skinD); v.set(-1, 10, 2, '#7d2e2e'); v.set(0, 10, 2, '#7d2e2e');
  v.set(-2, 12, 0, AC.skinD); v.set(1, 12, 0, AC.skinD);
  return v;
}

/** Crawling swimmer body (faces +x), centre at the waterline y=0. Body hump + head + striped cap. Arms are separate. */
export function swimmerBody() {
  const v = new Vox();
  for (let x = -5; x <= -1; x++) for (let z = -2; z <= 2; z++) for (let y = -1; y <= 1; y++) { if (y === 1 && (Math.abs(z) > 1 || x < -4)) continue; v.set(x, y, z, x % 2 ? AC.black : AC.stripe); }
  v.box(0, 0, -1, 2, 2, 1, AC.skin); v.box(0, 0, -1, 0, 0, 1, AC.skinD);
  v.box(0, 3, -1, 2, 3, 1, AC.black); v.box(0, 3, 0, 1, 3, 0, AC.stripe); v.box(-1, 3, -1, -1, 3, 1, AC.stripe);
  v.set(3, 2, -1, AC.skin); v.set(2, 1, 1, AC.black); v.set(2, 1, -1, AC.black);          // eyes on the front (+x) face... (x=2 face)
  v.set(2, 1, 1, AC.black); v.set(2, 1, -1, AC.black); v.set(3, 2, -1, null); v.set(2, 0, 0, '#7d2e2e');
  return v;
}
/** One stroking arm: pivot at origin, hangs along +x (to be rotated about z). striped sleeve + skin hand. */
export function swimmerArm() {
  const v = new Vox(); for (let x = 0; x <= 3; x++) v.set(x, 0, 0, x % 2 ? AC.black : AC.stripe); v.set(4, 0, 0, AC.skin); v.set(5, 0, 0, AC.skin); return v;
}
