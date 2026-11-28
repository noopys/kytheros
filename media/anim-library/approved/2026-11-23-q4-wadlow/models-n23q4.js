// Nov 23 Q4 (Robert Wadlow) voxel models: Wadlow caricature (head / body / waving arm), an ordinary 1930s dad in an overcoat and
// fedora (the scale reference), a night-time Alton shoe-shop street (brick storefront with a glowing shoe window, SHOES sign,
// awning, door), a gas streetlamp, sidewalk + curb + street, a far skyline with a church steeple, a crescent moon.
// Imports only ./voxel.js. Units are voxels; the scene decides how many inches a voxel is.
import { Vox, hash3 } from './voxel.js';

export const WC = {
  skin: '#f0c1a0', skinD: '#d6987a', skinL: '#f8d8c0', blush: '#ec9a8c', lip: '#9a3f45', lipD: '#6e2a31', teeth: '#fbf6ea',
  hair: '#3a2518', hairD: '#24150c', hairL: '#6c4830', frame: '#4a372e', glint: '#e6f4ff', eyeW: '#f6f6fa', pupil: '#1b1420', brow: '#2c1b10',
  suit: '#4a5173', suitD: '#3a4160', suitL: '#5d6590', lapel: '#68709a', stripe: '#565e84', shirt: '#f4f1e8', shirtD: '#dcd7c6',
  tie: '#d6392f', tieD: '#9a2220', shoe: '#3c2418', shoeL: '#5a362a', sole: '#150c09', lace: '#e0d2b2', btn: '#2a2f48',
};
export const DC = {
  coat: '#b08a58', coatD: '#8f6e42', coatL: '#c9a574', trou: '#3b3f5c', shoe: '#241812', hat: '#3e3f52', hatD: '#2c2d3c', band: '#c8322c',
  scarf: '#2f5fa8', skin: '#ecb890', skinD: '#cf9470', stache: '#3a2a20', btn: '#5a3f20',
};

const rot = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];

/** Wadlow's head, face toward +z (face plane z = 3), neck base at y = 0, top of hair y = 13. */
export function wadlowHead() {
  const v = new Vox(), S = WC.skin, SD = WC.skinD;
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 8; y++) for (let z = -4; z <= 3; z++) {
    const ax = Math.abs(x);
    if (y === 0 && (ax > 3 || z < -2)) continue; if (y === 1 && ax > 4) continue;       // long squared chin, tapering up
    if (ax === 5 && (z === 3 || z === -4)) continue; if (y === 8 && z === -4) continue;
    v.set(x, y, z, hash3(x, y, z) < 0.09 ? SD : S);
  }
  v.box(-3, 1, 3, 3, 1, 3, S);
  for (let x = -3; x <= 3; x++) for (let y = 1; y <= 2; y++) v.set(x, y, 3, null);      // mouth hole (filled by a mouth variant)
  for (const s of [-1, 1]) { v.box(6 * s, 3, -1, 6 * s, 5, 1, S); v.set(6 * s, 4, 0, SD); v.set(4 * s, 2, 3, WC.blush); }   // ears + cheeks
  // nose
  v.set(0, 4, 4, S); v.set(0, 3, 4, S); v.set(0, 2, 4, SD);
  // eyes behind the lenses (white + pupil), brows
  for (const s of [-1, 1]) { v.set(2.5 * s - 0.5 * s, 4, 3, WC.eyeW); v.set(s * 3 - (s > 0 ? 0 : 0), 4, 3, WC.eyeW); }
  v.set(-3, 4, 3, WC.eyeW); v.set(-2, 4, 3, WC.pupil); v.set(3, 4, 3, WC.eyeW); v.set(2, 4, 3, WC.pupil);
  for (const s of [-1, 1]) for (const x of [2, 3, 4]) v.set(x * s, 8, 3, WC.brow);
  // round wire-rim glasses: 4x4 rings with clipped corners, glint, bridge, temple arms
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -4 : 1, x1 = s < 0 ? -1 : 4;
    for (let x = x0; x <= x1; x++) for (let y = 3; y <= 6; y++) {
      if ((x === x0 || x === x1) && (y === 3 || y === 6)) continue;
      if (x === x0 || x === x1 || y === 3 || y === 6) v.set(x, y, 4, WC.frame);
    }
    v.set(s < 0 ? -3 : 2, 5, 4, WC.glint, true);                                          // lens glint
    v.set(5 * s, 5, 3, WC.frame);
  }
  v.set(0, 5, 4, WC.frame);
  // hair: dark, slicked, side-parted, a little pomp at the front, long sideburns over the ears
  const H = (x, y, z) => { if (v.has(x, y, z)) return; const r = hash3(x + 9, y, z); v.set(x, y, z, r < 0.2 ? WC.hairD : r < 0.3 ? WC.hairL : WC.hair); };
  for (let x = -6; x <= 6; x++) for (let y = 4; y <= 13; y++) for (let z = -6; z <= 4; z++) {
    const r = (x / 6.4) ** 2 + ((y - 8) / 5.6) ** 2 + ((z + 1) / 5.8) ** 2; if (r > 1) continue;
    if (z >= 3 && y < 10) continue; if (z === 2 && y < 9) continue;
    if (y <= 6 && z >= -1) continue;                                                      // ears / face stay clear
    H(x, y, z);
  }
  for (let x = -3; x <= 3; x++) { H(x, 11, 3); H(x, 11, 4); if (Math.abs(x) <= 2) H(x, 12, 3); }   // front quiff
  for (const s of [-1, 1]) for (let y = 5; y <= 8; y++) H(5 * s, y, 1 + (y > 6 ? 1 : 0));        // sideburns
  for (let z = -3; z <= 4; z++) { const a = v.get(-2, 12 + (z > 2 ? 0 : 0), z); v.set(-2, z >= 3 ? 11 : 13, z, WC.hairD); }   // the part
  for (let z = -4; z <= 2; z++) v.set(-2, 13, z, WC.hairD);
  const face = (rows) => { const e = new Vox(); rows.forEach((row, k) => row.forEach((c, i) => { if (c) e.set(i - 3, 2 - k, 3, c); })); return e; };
  const L = WC.lip, LD = WC.lipD, T = WC.teeth, _ = null;
  const mouth = {
    smile: face([[_, _, _, _, _, _, _].map((c, i) => (i === 0 || i === 6) ? SD : null), [S, S, L, L, L, S, S]]),
    grin: face([[SD, S, S, S, S, S, SD], [LD, L, T, T, T, L, LD]]),
  };
  mouth.smile = face([[SD, S, S, S, S, S, SD], [S, L, L, LD, L, L, S]]);
  return { head: v, mouth };
}

/** Wadlow's suited body (feet on y = 0, face +z). Returns { body, arm(s), pivots }. Hair top will sit at y ~ 72. */
export function wadlowBody() {
  const b = new Vox(), C = WC.suit, CD = WC.suitD;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -5 : 1, x1 = s < 0 ? -1 : 5;
    // big shoes: soles, brown uppers, toe caps, laces
    b.box(x0, 0, -3, x1, 0, 8, WC.sole); b.box(x0, 1, -3, x1, 2, 7, WC.shoe); b.box(x0, 1, 6, x1, 2, 7, WC.shoeL); b.box(x0 + 1, 3, -3, x1 - 1, 3, 0, WC.shoe);
    b.box(x0 + 1, 3, 1, x1 - 1, 3, 3, WC.shoeL); for (let z = 1; z <= 4; z++) b.set((x0 + x1) / 2 | 0, 3 - (z > 3 ? 1 : 0), z, WC.lace);
    // long pin-striped trousers, cuffs
    const l0 = s < 0 ? -4 : 1, l1 = s < 0 ? -1 : 4;
    for (let x = l0; x <= l1; x++) for (let y = 3; y <= 35; y++) for (let z = -2; z <= 1; z++) b.set(x, y, z, y <= 5 ? '#3d4260' : (x & 1) ? WC.stripe : C);
  }
  b.box(-1, 3, -2, 1, 3, 1, null);
  // jacket body y 31..56, drop shoulders, lapels, buttons, pocket square
  for (let x = -5; x <= 5; x++) for (let y = 31; y <= 56; y++) for (let z = -2; z <= 2; z++) {
    if (y === 55 && Math.abs(x) === 5) continue; if (y === 56 && Math.abs(x) >= 4) continue; if (y === 31 && Math.abs(x) === 5) continue;
    b.set(x, y, z, hash3(x, y, z) < 0.12 ? CD : C);
  }
  for (let y = 40; y <= 55; y++) for (let x = -1; x <= 1; x++) b.set(x, y, 2, WC.shirt);                                      // shirt V
  for (const s of [-1, 1]) for (let y = 40; y <= 55; y++) { const w = y >= 52 ? 3 : 2; for (let x = 2; x <= w; x++) b.set(s * x, y, 3, WC.lapel); b.set(s * 2, y, 2, WC.lapel); }
  for (let y = 38; y <= 53; y++) b.set(0, y, 3, y > 50 ? WC.tieD : (y % 4 === 0 ? WC.tieD : WC.tie));                    // tie
  b.set(0, 52, 3, WC.tieD); b.set(-1, 52, 3, WC.tie); b.set(1, 52, 3, WC.tie);
  for (let y = 36; y <= 39; y++) b.set(0, y, 3, WC.tie);
  for (const [x, y] of [[-4, 36], [4, 36], [-4, 41], [4, 41]]) b.set(x, y, 3, WC.btn);                                    // double-breasted buttons
  for (const s of [-1, 1]) for (let y = 31; y <= 39; y++) b.set(s * 3, y, 3, WC.suitD);                                    // front edge fold
  b.box(-5, 48, 3, -4, 48, 3, WC.shirt); b.set(-4, 49, 3, WC.shirt); b.box(-5, 47, 3, -4, 47, 3, WC.suitD);               // pocket square
  b.box(-1, 57, -1, 1, 58, 1, WC.skinD);                                                                                  // neck
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) <= 1 && Math.abs(z) <= 1) continue; b.set(x, 57, z, WC.shirt); }   // collar
  b.set(-1, 57, 3, WC.shirtD); b.set(1, 57, 3, WC.shirtD);
  // arms (pivot at the shoulder; the forearm hangs from an elbow at y = -9 so it can wave): sleeve, white cuff, big hand
  const arm = (s) => { const u = new Vox(), f = new Vox(), x0 = s < 0 ? -1 : 0;
    for (let x = 0; x <= 1; x++) for (let y = -8; y <= 0; y++) for (let z = -1; z <= 1; z++) u.set(x + x0, y, z, (y & 1) ? C : CD);
    for (let x = 0; x <= 1; x++) for (let y = -16; y <= -9; y++) for (let z = -1; z <= 1; z++) f.set(x + x0, y + 9, z, (y & 1) ? C : CD);
    f.box(x0, -17 + 9, -1, x0 + 1, -17 + 9, 1, WC.shirt);
    f.box(x0, -23 + 9, -1, x0 + 1, -18 + 9, 1, WC.skin); f.box(x0, -24 + 9, 0, x0 + 1, -22 + 9, 1, WC.skinD);
    f.set(s < 0 ? x0 + 1 : x0, -19 + 9, 2, WC.skin); f.set(s < 0 ? x0 + 1 : x0, -20 + 9, 2, WC.skinD);                       // thumb
    return { up: u, fore: f }; };
  return { body: b, armL: arm(-1), armR: arm(1), pivotL: [-6, 55, 0], pivotR: [6, 55, 0], elbow: -9, neckTop: [0, 59, 0] };
}

/** Dad: an ordinary 1930s man in a camel overcoat and fedora. Face +z. Floor y=0, head origin y=35, hat on top (~51 voxels). */
export function dadHead() {
  const v = new Vox(), S = DC.skin, SD = DC.skinD;
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 7; y++) for (let z = -3; z <= 3; z++) {
    const ax = Math.abs(x); if (ax === 3 && (z === 3 || z === -3)) continue; if (y === 0 && ax === 3) continue;
    v.set(x, y, z, hash3(x, y, z) < 0.1 ? SD : S);
  }
  for (const s of [-1, 1]) { v.box(4 * s, 3, -1, 4 * s, 4, 1, S); v.set(3 * s, 2, 3, '#e8998a'); }
  v.set(0, 3, 4, S); v.set(0, 2, 4, SD);
  for (const s of [-1, 1]) { v.set(2 * s, 4, 3, '#fbfbff'); v.set(1 * s, 4, 3, '#1b1420'); v.set(2 * s, 5, 3, '#fbfbff'); v.set(1 * s, 5, 3, '#1b1420'); for (const x of [1, 2, 3]) v.set(x * s, 6, 3, DC.stache); }
  v.box(-2, 2, 4, 2, 2, 4, DC.stache); v.set(-3, 2, 3, DC.stache); v.set(3, 2, 3, DC.stache);                                // moustache
  for (let x = -2; x <= 2; x++) for (let y = 0; y <= 1; y++) v.set(x, y, 3, null);
  for (let y = 4; y <= 7; y++) for (const s of [-1, 1]) for (let z = -3; z <= -2; z++) v.set(3 * s, y, z, '#4a362a');
  for (let x = -3; x <= 3; x++) for (let y = 3; y <= 7; y++) v.set(x, y, -4, '#4a362a');
  const face = (rows) => { const e = new Vox(); rows.forEach((row, k) => row.forEach((c, i) => { if (c) e.set(i - 2, 1 - k, 3, c); })); return e; };
  const mouth = {
    smile: face([[S, '#8a3a3a', '#8a3a3a', '#8a3a3a', S], [S, S, S, S, S]]),
    oh: face([[S, '#6e2a31', '#6e2a31', '#6e2a31', S], [S, '#6e2a31', '#3a1018', '#6e2a31', S]]),
  };
  return { head: v, mouth };
}
export function dadHat() {
  const h = new Vox(); const B = DC.hat, BD = DC.hatD;
  for (let x = -7; x <= 7; x++) for (let z = -6; z <= 6; z++) { const r = (x / 7) ** 2 + (z / 6.2) ** 2; if (r <= 1) h.set(x, 0, z, hash3(x, 1, z) < 0.2 ? BD : B); }
  for (let x = -4; x <= 4; x++) for (let y = 1; y <= 4; y++) for (let z = -4; z <= 4; z++) { const r = (x / 4.4) ** 2 + (z / 4.4) ** 2; if (r > 1) continue; if (y === 4 && Math.abs(x) <= 1 && r < 0.8) continue; h.set(x, y, z, y === 1 ? DC.band : (hash3(x, y, z) < 0.2 ? BD : B)); }
  for (let z = -4; z <= 4; z++) h.set(0, 4, z, BD);
  return h;
}
export function dadBody() {
  const b = new Vox(), C = DC.coat, CD = DC.coatD;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -3 : 1, x1 = s < 0 ? -1 : 3;
    b.box(x0, 0, -2, x1, 0, 5, '#120a07'); b.box(x0, 1, -2, x1, 1, 5, DC.shoe);
    b.box(x0, 2, -1, x1, 16, 1, DC.trou);
  }
  for (let x = -3; x <= 3; x++) for (let y = 15; y <= 33; y++) for (let z = -2; z <= 2; z++) {
    if (y >= 32 && Math.abs(x) === 3) continue; if (y === 15 && Math.abs(x) === 3 && z === -2) continue;
    b.set(x, y, z, hash3(x, y, z) < 0.1 ? CD : C);
  }
  for (const y of [18, 22, 26]) { b.set(-1, y, 3, DC.btn); b.set(1, y, 3, DC.btn); }
  for (let y = 15; y <= 33; y++) b.set(0, y, 3, CD);
  for (const s of [-1, 1]) for (let y = 27; y <= 33; y++) b.set(s * (1 + (y >= 31 ? 1 : 0)), y, 3, DC.coatL);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (!(Math.abs(x) <= 1 && Math.abs(z) <= 1)) b.set(x, 34, z, DC.scarf);
  b.box(-1, 34, -1, 1, 34, 1, DC.skinD); b.set(-1, 33, 3, DC.scarf); b.set(-1, 32, 3, DC.scarf); b.set(-1, 31, 3, DC.scarf);
  const arm = (s) => { const a = new Vox(), x0 = s < 0 ? -1 : 0;
    for (let x = 0; x <= 1; x++) for (let y = -13; y <= 0; y++) for (let z = -1; z <= 1; z++) a.set(x + x0, y, z, hash3(x, y, z) < 0.1 ? CD : C);
    a.box(x0, -17, -1, x0 + 1, -14, 1, DC.skin); return a; };
  return { body: b, armL: arm(-1), armR: arm(1), pivotL: [-4, 32, 0], pivotR: [4, 32, 0] };
}

// ---------------- the street ----------------
const GLYPH = { S: ['111', '100', '111', '001', '111'], H: ['101', '101', '111', '101', '101'], O: ['111', '101', '101', '101', '111'], E: ['111', '100', '111', '100', '111'] };
function letters(v, text, x0, y0, z, hex, glow) {
  let x = x0; for (const ch of text) { const g = GLYPH[ch]; g.forEach((row, ry) => [...row].forEach((c, cx) => { if (c === '1') v.set(x + cx, y0 + 4 - ry, z, hex, glow); })); x += 4; }
}

/** Brick storefront (floor y = 0, wall front z = 0, x -72..72, top y = 42). Shoe-shop window (glowing, shoes on shelves), door, awning, SHOES sign. */
export function storefront() {
  const v = new Vox();
  for (let x = -72; x <= 72; x++) for (let y = 0; y <= 42; y++) for (let z = -2; z <= 0; z++) {
    const row = y >> 1; const mortar = (y & 1) === 0 || ((x + ((row & 1) ? 2 : 0)) & 3) === 0;
    const h = hash3(x, y, z); v.set(x, y, z, mortar ? '#3a2228' : h < 0.2 ? '#6b3b40' : h < 0.35 ? '#4e2a30' : '#5c3338');
  }
  for (let x = -73; x <= 73; x++) { v.box(x, 39, 1, x, 40, 1, '#8c82a0'); v.box(x, 41, 1, x, 42, 2, '#a59cb8'); v.set(x, 38, 1, '#6c6482'); }   // cornice
  // shop window (x -23..-2, y 4..24)
  const wx0 = -23, wx1 = -2, wy0 = 4, wy1 = 24;
  v.box(wx0 - 1, wy0 - 1, 0, wx1 + 1, wy1 + 1, 1, '#1d3b33'); v.box(wx0 - 2, wy0 - 2, 0, wx1 + 2, wy0 - 2, 2, '#8c82a0');
  for (let x = wx0; x <= wx1; x++) for (let y = wy0; y <= wy1; y++) { const t = (y - wy0) / (wy1 - wy0); v.set(x, y, 0, t < 0.2 ? '#e6a540' : t < 0.6 ? '#f4c566' : '#ffd983', true); }
  v.box(-13, wy0, 0, -12, wy1, 0, '#1d3b33');
  for (const y of [11, 18]) v.box(wx0, y, 0, wx1, y, 1, '#5a3a22');
  const SHOE = ['#c8322c', '#2b4a8a', '#3c2418', '#e8e0d0', '#7a4a2a', '#2f7a4a'];
  [[5, 0], [12, 1], [19, 2]].forEach(([y, r], k) => { for (let i = 0; i < 6; i++) { const xx = Math.round(wx0 + 1 + i * 3.6 + (r & 1)); const c = SHOE[(i + k * 2) % 6]; v.box(xx, y, 1, xx + 2, y, 1, c); v.box(xx, y + 1, 1, xx + 1, y + 1, 1, c); v.set(xx, y + 2, 1, c); } });
  // awning (red / cream stripes, sloping out)
  for (let x = wx0 - 3; x <= wx1 + 3; x++) { for (let k = 0; k < 5; k++) v.set(x, 31 - k, 2 + k, ((x >> 1) & 1) ? '#d8322c' : '#f2e8cc'); v.set(x, 26, 6, ((x >> 1) & 1) ? '#9c1e1a' : '#d8cdb0'); }
  // door (x 20..29, y 0..30)
  v.box(19, 0, 0, 30, 31, 1, '#1d3b33'); v.box(21, 0, 1, 28, 12, 1, '#27493f'); v.box(21, 16, 1, 28, 29, 1, '#27493f');
  for (let x = 21; x <= 28; x++) for (let y = 16; y <= 29; y++) v.set(x, y, 1, y < 19 ? '#e6a540' : '#f4c566', true);
  v.box(24, 16, 1, 25, 29, 1, '#1d3b33'); v.set(27, 13, 2, '#ffc21a'); v.box(19, -1, 1, 30, 0, 2, '#8c82a0');
  // SHOES sign board
  v.box(-26, 32, 0, 12, 38, 1, '#173028'); v.box(-27, 31, 0, 13, 31, 1, '#ffc21a'); v.box(-27, 39, 0, 13, 39, 1, '#ffc21a');
  for (const x of [-27, 13]) v.box(x, 32, 0, x, 38, 1, '#ffc21a');
  letters(v, 'SHOES', -17, 33, 2, '#ffd23f', true);
  // wall gas lantern between the window and the door
  v.box(8, 21, 1, 8, 24, 1, '#1c2138'); v.box(8, 24, 2, 11, 24, 2, '#1c2138'); v.box(10, 25, 1, 12, 25, 3, '#1c2138'); v.box(10, 26, 2, 12, 29, 2, '#fff1b0', true); v.box(11, 26, 1, 11, 29, 3, '#fff1b0', true); v.box(10, 30, 1, 12, 30, 3, '#1c2138'); v.set(11, 31, 2, '#1c2138');
  return v;
}

/** Sidewalk + curb + street slab (top at y = 0). x -72..72, z -12..44. */
export function streetSlab() {
  const v = new Vox();
  for (let x = -74; x <= 74; x++) for (let z = -12; z <= 44; z++) {
    let c;
    if (z <= 5) { const seam = (x & 7) === 0 || (z & 3) === 0; c = seam ? '#4a5078' : hash3(x >> 3, z >> 2, 3) < 0.4 ? '#6a7098' : '#5f6590'; }
    else if (z === 6) c = '#a0a6c4'; else if (z === 7) c = '#7b82a4';
    else { c = hash3(x, z, 9) < 0.12 ? '#232850' : '#1b2044'; if (z === 26 && (x & 7) < 5) c = '#d6a830'; }
    v.set(x, 0, z, c);
  }
  return v;
}

/** Gas street lamp (floor y = 0); light globe glows at y ~ 58. */
export function streetLamp() {
  const v = new Vox(), D = '#1c2138', DL = '#2c3354';
  v.box(-2, 0, -2, 2, 3, 2, D); v.box(-1, 4, -1, 1, 6, 1, DL); v.box(0, 7, 0, 0, 38, 0, D); v.box(-1, 7, -1, 1, 8, 1, D);
  v.box(0, 38, 0, 6, 39, 0, D); v.box(0, 38, -1, 0, 40, 1, DL);
  v.box(4, 36, -2, 8, 36, 2, D); v.box(5, 37, -1, 7, 41, 1, '#fff1b0', true); v.box(4, 42, -2, 8, 42, 2, D); v.box(5, 43, -1, 7, 43, 2 - 2, D); v.set(6, 44, 0, D);
  return v;
}

/** Far skyline silhouette with a church steeple (x -70..70, floor y = 0). */
export function skyline() {
  const v = new Vox(); const C = '#1c2250', C2 = '#252c60', W = '#ffd870';
  let x = -72; let i = 0;
  while (x < 72) { const w = 8 + Math.floor(hash3(i, 3, 1) * 10), h = 22 + Math.floor(hash3(i, 5, 2) * 20); const c = i & 1 ? C : C2;
    v.box(x, 0, 0, x + w, h, 2, c);
    for (let wy = 6; wy < h - 4; wy += 6) for (let wx = x + 2; wx < x + w - 1; wx += 4) if (hash3(wx, wy, i) < 0.22) v.box(wx, wy, 2, wx + 1, wy + 2, 2, W, true);
    x += w + 1; i++; }
  // church: nave + steeple
  v.box(26, 0, 0, 38, 30, 2, C2); for (let k = 0; k < 14; k++) { const hw = Math.max(0, 4 - (k >> 2)); v.box(32 - hw, 30 + k, 0, 32 + hw, 30 + k, 2, C2); }
  v.box(30, 18, 2, 34, 24, 2, '#ffe9a0', true); v.box(31, 19, 2, 33, 23, 2, '#ffe9a0', true); v.box(32, 44, 0, 32, 47, 0, C2); v.box(31, 46, 0, 33, 46, 0, C2);
  return v;
}

export function crescent(r = 6) {
  const v = new Vox();
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { if (Math.hypot(x, y) <= r && Math.hypot(x - r * 0.55, y - r * 0.25) > r * 0.85) v.set(x, y, 0, '#fff3c4', true); }
  return v;
}
