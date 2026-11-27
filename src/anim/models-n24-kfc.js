// Models for the Nov 24 KFC answer animation: Colonel Sanders caricature, spice jars, mixing bowl, striped bucket,
// shelf cabinet, picnic counter and the red kitchen wall. 1 voxel = 1 unit (scenes scale the groups).
import { Vox } from './voxel.js';
import { hash3 } from './voxel.js';

export const K = {
  suit: '#ece6d6', suitD: '#c9c2ae', suitL: '#f8f4e8', shirt: '#ffffff', tie: '#16141c', tieD: '#2e2a38', clasp: '#ffc21a',
  skin: '#f0b98a', skinD: '#d89a70', cheek: '#ea8f7c', hair: '#f8f8f4', hairD: '#d9dce6', hairS: '#bcc2d2',
  frame: '#1b1822', lens: '#e8f6ff', eye: '#241a2a', gold: '#ffc21a', goldD: '#c98a0e',
  red: '#d8322c', redD: '#9c1e1a', redL: '#ee5a4a', white: '#f6f4ee', wood: '#7a4726', woodD: '#5a3218', woodL: '#a8703c',
  steel: '#b9c1d0', steelD: '#8a93a8', steelL: '#e2e8f4', wall: '#6a1c2e', wallD: '#5e1829', wallL: '#74223a', shoe: '#2a1d16',
  drum: '#d28a2c', drumD: '#a8601a', drumL: '#eeb04a', bone: '#f4ecd6', ink: '#17122b',
};

// content colour (the spice) + lid colour for each jar variant
export const JARS = [
  { c: '#d8322c', lid: '#f6f4ee' }, // paprika
  { c: '#ffc21a', lid: '#2a2230' }, // turmeric
  { c: '#4fb048', lid: '#f6f4ee' }, // basil
  { c: '#3a2a22', lid: '#d8322c' }, // black pepper
  { c: '#f2d48a', lid: '#2a2230' }, // ginger
  { c: '#ff8a1f', lid: '#f6f4ee' }, // chili
  { c: '#8a9a3a', lid: '#2a2230' }, // sage
  { c: '#f4ecd6', lid: '#d8322c' }, // garlic
  { c: '#a8402a', lid: '#f6f4ee' }, // cinnamon
  { c: '#7a5a9a', lid: '#ffc21a' }, // thyme-ish
  { c: '#c9a24a', lid: '#2a2230' }, // mustard
  { c: '#2f8a3a', lid: '#ffc21a' }, // oregano
];
export const NJ = JARS.length;

/** One glass spice jar, 5 wide x 8 tall x 4 deep, base at y=0, centered on x=0,z=0. variant picks content + lid colours. */
export function jar(i) {
  const J = JARS[i % NJ]; const v = new Vox();
  const glass = '#cfe6f4', glassD = '#a6c4d8';
  for (let y = 0; y <= 6; y++) for (let x = -2; x <= 2; x++) for (let z = -1; z <= 2; z++) {
    const edge = (x === -2 || x === 2) && (z === -1 || z === 2);
    if (edge && (y === 0 || y >= 5)) continue;
    const inside = y >= 1 && y <= 5 && x > -2 && x < 2 && z > -1 && z < 2;
    let c = glass; if (inside) c = J.c; else if (x === -2 || z === -1) c = glassD;
    // white label band on the front with a tiny colour dot
    if (z === 2 && y === 3 && x >= -1 && x <= 1) c = '#fbf8ee'; else if (z === 2 && y >= 1 && y <= 5 && x > -2 && x < 2) c = J.c;
    v.set(x, y, z, c);
  }
  v.box(-2, 7, -1, 2, 7, 2, J.lid); v.box(-2, 8, -1, 2, 8, 2, J.lid); v.set(-2, 8, -1, null); v.set(2, 8, -1, null); v.set(-2, 8, 2, null); v.set(2, 8, 2, null); v.set(-2, 7, -1, null); v.set(2, 7, -1, null); v.set(-2, 7, 2, null); v.set(2, 7, 2, null);
  return v;
}

export function colonelHead() {
  const v = new Vox();
  v.box(-5, 0, -4, 5, 11, 4, K.skin);
  for (let y = 0; y <= 11; y++) for (const x of [-5, 5]) v.set(x, y, 4, K.skinD);          // face edge shading
  // cheeks
  for (const s of [-1, 1]) { v.set(4 * s, 4, 4, K.cheek); v.set(5 * s, 4, 3, K.cheek); }
  // nose
  v.box(0, 4, 5, 0, 6, 5, K.skinD); v.set(0, 5, 6, K.cheek); v.set(1, 4, 5, K.skinD); v.set(-1, 4, 5, K.skinD);
  // glasses: thin dark frames (heavy on top), pale lenses, one dark eye each
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -5 : 1, x1 = s < 0 ? -1 : 5;
    for (let x = x0; x <= x1; x++) for (let y = 5; y <= 9; y++) {
      const side = x === x0 || x === x1; const ring = side || y === 9 || y === 5;
      v.set(x, y, 5, ring ? (y === 5 && !side ? '#4a4558' : K.frame) : K.lens);
    }
    const ex = s < 0 ? -3 : 3; v.set(ex + (s < 0 ? 1 : -1) * 0, 7, 5, K.eye); v.set(ex, 6, 5, K.eye);
  }
  v.box(-1, 8, 5, 1, 8, 5, K.frame);                                                      // bridge
  for (const s of [-1, 1]) v.box(5 * s, 8, 0, 5 * s, 8, 5, K.frame);                      // temple arms
  // eyebrows: bushy white
  for (const s of [-1, 1]) { for (let x = 1; x <= 5; x++) { v.set(x * s, 10, 5, K.hair); v.set(x * s, 10, 6, x % 2 ? K.hair : K.hairD); } v.set(5 * s, 11, 5, K.hairD); }
  // moustache: thick white, drooping at the ends
  for (let x = -5; x <= 5; x++) { v.set(x, 3, 5, x % 2 ? K.hair : K.hairD); v.set(x, 2, 5, K.hair); }
  for (const s of [-1, 1]) { v.set(5 * s, 1, 5, K.hairD); v.set(4 * s, 1, 5, K.hair); v.set(5 * s, 3, 4, K.hair); v.set(5 * s, 2, 4, K.hair); }
  v.box(-3, 4, 5, -2, 4, 5, K.hair); v.box(2, 4, 5, 3, 4, 5, K.hair); v.box(-1, 3, 6, 1, 3, 6, K.hair); v.box(-2, 2, 6, 2, 2, 6, K.hair);
  // goatee
  for (let y = -4; y <= 1; y++) { const w = y >= -1 ? 3 : y >= -3 ? 2 : 1; for (let x = -w; x <= w; x++) { v.set(x, y, 4, x % 2 ? K.hair : K.hairD); v.set(x, y, 5, y > -2 ? K.hair : K.hairD); } }
  v.box(-1, 0, 6, 1, 1, 6, K.hair); v.box(0, -2, 6, 0, -1, 6, K.hair);
  // hair: white, swept back, side puffs over the ears
  const H = (x, y, z) => { if (v.has(x, y, z)) return; const r = hash3(x + 5, y, z); v.set(x, y, z, r < 0.22 ? K.hairD : r < 0.3 ? K.hairS : K.hair); };
  for (let x = -7; x <= 7; x++) for (let y = 2; y <= 15; y++) for (let z = -7; z <= 5; z++) {
    const r = (x / 6.5) ** 2 + ((y - 8.6) / 6.6) ** 2 + ((z + 1.2) / 6.0) ** 2; if (r > 1) continue;
    if (z >= 4 && y < 11) continue;                       // keep the face clear
    if (z === 3 && y < 10 && Math.abs(x) < 5) continue;
    if (y <= 5 && z >= 1 && Math.abs(x) <= 5) continue;
    if (y <= 3 && Math.abs(x) <= 6 && z > -2) continue;
    H(x, y, z);
  }
  for (let x = -5; x <= 5; x++) { H(x, 12, 4); H(x, 12, 3); if (Math.abs(x) <= 3) H(x, 13, 4); }   // front swoop
  for (const s of [-1, 1]) for (let y = 5; y <= 9; y++) { H(6 * s, y, 1); H(6 * s, y, 2); H(6 * s, y, 0); }
  return v;
}

/** body (legs+torso), arms (upper+fore), pivots in body coords. Feet at y=0, facing +z. */
export function colonelBody() {
  const b = new Vox();
  // shoes + trousers
  for (const s of [-1, 1]) { b.box(3 * s - 2, 0, -2, 3 * s + 2, 1, 4, K.shoe); b.box(3 * s - 2, 2, -2, 3 * s + 2, 9, 2, (x, y) => (y % 5 === 0 ? K.suitD : K.suit)); }
  // jacket
  b.box(-7, 10, -4, 7, 25, 4, (x, y, z) => (Math.abs(x) === 7 || z === -4 ? K.suitD : (y === 10 || y === 25) ? K.suitD : K.suit));
  b.box(-8, 21, -3, 8, 25, 3, K.suit);                                    // shoulders
  b.box(-7, 25, -3, 7, 25, 3, K.suitL);
  // shirt V + black string tie
  for (let y = 18; y <= 25; y++) { const w = Math.max(0, Math.floor((y - 17) / 3)); for (let x = -w; x <= w; x++) b.set(x, y, 5, K.shirt); }
  b.box(-1, 24, 5, 1, 25, 5, K.shirt);
  for (let y = 18; y <= 24; y++) b.set(0, y, 6, K.tie);
  b.set(0, 17, 6, K.tie); b.set(0, 16, 6, K.tieD); b.set(0, 15, 6, K.tieD);
  b.box(-1, 23, 6, 1, 24, 6, K.tie); b.set(-2, 24, 6, K.tie); b.set(2, 24, 6, K.tie); b.set(-3, 25, 6, K.tie); b.set(3, 25, 6, K.tie);   // bow
  b.set(0, 22, 6, K.clasp); b.set(0, 21, 6, K.clasp);                    // gold clasp
  // lapels (shade) + buttons + pocket + hanky
  for (let y = 12; y <= 24; y++) { b.set(-3 - Math.floor((y - 12) / 6), y, 5, K.suitD); b.set(3 + Math.floor((y - 12) / 6), y, 5, K.suitD); }
  for (const y of [12, 15]) b.set(0, y, 5, K.clasp);
  b.box(3, 17, 5, 5, 17, 5, K.suitD); b.box(4, 21, 5, 5, 22, 5, K.tie);
  // back shading + neck
  b.box(-2, 26, -2, 2, 28, 2, K.skin);
  const mkArm = (s) => {
    const up = new Vox(), fo = new Vox();
    up.box(-2, -8, -2, 2, 0, 2, (x, y) => (y === -8 ? K.suitD : K.suit));
    fo.box(-2, -8, -2, 2, 0, 2, (x, y) => (y === -8 ? K.suitD : K.suit)); fo.box(-2, -9, -2, 2, -9, 2, K.suitL);   // cuff
    fo.box(-2, -12, -2, 2, -10, 2, K.skin); fo.box(-1, -13, -1, 1, -13, 1, K.skinD);                               // hand
    return { up, fo };
  };
  return { body: b, armL: mkArm(1), armR: mkArm(-1), pivotL: [8, 23, 0], pivotR: [-8, 23, 0], elbow: -8, headY: 28 };
}

/** Wide steel mixing bowl (radius 8), rim at y=6. */
export function bowl() {
  const v = new Vox();
  for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
    const r = Math.hypot(x, z);
    for (let y = 0; y <= 6; y++) {
      const R = 5 + y * 0.62 + (y === 0 ? -0.5 : 0); const R0 = R - 1.4;
      if (r <= R && (r >= R0 || y === 0)) v.set(x, y, z, y === 6 ? K.steelL : (x + z) % 5 === 0 ? K.steelL : y < 2 ? K.steelD : K.steel);
    }
  }
  return v;
}
/** Flat disc of flour/spice mix that fills the bowl (radius 7). */
export function mix() { const v = new Vox(); for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (Math.hypot(x, z) <= 6.6) v.set(x, 0, z, hash3(x, 1, z) < 0.25 ? '#fff4d8' : '#ffffff'); return v; }

/** Red/white striped bucket (radius 6 at base -> 8 at top) with fried-chicken drumsticks on top. */
export function bucket() {
  const v = new Vox(); const H = 15;
  for (let y = 0; y <= H; y++) for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
    const R = 6 + y * 0.14; const r = Math.hypot(x, z); const R0 = R - 1.5;
    if (r > R || (r < R0 && y > 0)) continue;
    const a = Math.atan2(z, x); const st = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 14) % 2;
    let c = st ? K.white : K.red; if (y <= 1 || y >= H - 1) c = K.red; if (y === H) c = K.redL;
    v.set(x, y, z, c);
  }
  // little gold colonel-ish medallion on the front
  for (let x = -2; x <= 2; x++) for (let y = 6; y <= 10; y++) if (Math.hypot(x, (y - 8) * 1) <= 2.6 && v.has(x, y, 7)) v.set(x, y, 7, K.gold);
  for (let x = -2; x <= 2; x++) for (let y = 6; y <= 10; y++) if (Math.hypot(x, y - 8) <= 2.6) for (let z = 6; z <= 9; z++) if (v.has(x, y, z)) { v.set(x, y, z, K.gold); break; }
  return v;
}
export function drumstick() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 8; y++) for (let z = -3; z <= 3; z++) {
    const r = Math.hypot(x, (y - 5) * 0.8, z); if (r > 3.3) continue; v.set(x, y + 3, z, hash3(x, y, z) < 0.3 ? K.drumD : hash3(x, y, z) < 0.6 ? K.drum : K.drumL);
  }
  v.box(0, 0, 0, 0, 5, 0, K.bone); v.box(-1, 0, -1, 1, 0, 1, K.bone); v.set(-1, -1, 0, K.bone); v.set(1, -1, 0, K.bone);
  return v;
}

/** The wooden spice cabinet: back panel, side posts, planks. Origin front-left-bottom at (0,0,0) in voxel units. */
export function cabinet(w, rows, pitchY, d = 6) {
  const v = new Vox(); const h = rows * pitchY + 3;
  v.box(0, 0, 0, w - 1, h, 0, (x, y) => ((x + y) % 7 === 0 ? '#3a1a14' : '#4a2218'));       // dark back panel
  for (let r = 0; r <= rows; r++) { const y = r * pitchY; v.box(0, y, 0, w - 1, y, d, (x, yy, z) => (z === d ? K.woodL : (x % 6 === 0 ? K.wood : K.woodL))); }
  v.box(-2, 0, 0, -1, h + 1, d + 1, K.wood); v.box(w, 0, 0, w + 1, h + 1, d + 1, K.wood); v.box(-3, h + 1, 0, w + 2, h + 3, d + 2, K.woodD);
  return v;
}

/** Back wall: red wallpaper with a soft diamond pattern + dark wainscot. width/height in voxels. */
export function wall(w, h, y0) {
  const v = new Vox();
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const wy = y + y0; let c;
    if (wy < 22) c = (x % 8 === 0 ? K.woodD : (y % 9 === 0 ? K.woodD : (hash3(x, y, 3) < 0.15 ? K.wood : '#6a3a20')));
    else if (wy === 22 || wy === 23) c = K.woodL;
    else { const dm = (x + wy) % 8 === 0 || (x - wy + 800) % 8 === 0; c = dm ? K.wallL : (hash3(x, wy, 9) < 0.12 ? K.wallD : K.wall); }
    v.set(x, y, 0, c);
  }
  return v;
}

/** Counter: red & white gingham top with a wooden front. w x depth in voxels. */
export function counter(w, d) {
  const v = new Vox();
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) { const a = Math.floor(x / 3) % 2, b = Math.floor(z / 3) % 2; v.set(x, 0, z, a && b ? K.redD : a || b ? K.redL : K.white); }
  for (let x = 0; x < w; x++) for (let y = -40; y < 0; y++) v.set(x, y, d - 1, y === -1 ? K.woodL : (x % 9 === 0 ? K.woodD : K.wood));
  return v;
}
