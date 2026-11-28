// Nov 24 Q1 (Nvidia rehires Jensen Huang) voxel models. Imports the shared kit read-only.
// Jensen Huang caricature (jet-black side-parted hair with grey temples, broad warm grin, black leather jacket with a green
// chip pin, dark jeans), a glowing RTX-style graphics card, a green stock-chart candle, a keynote stage with a big screen
// (green eye logo + NVIDIA wordmark), a band-aided heart, a green up arrow, floating $ glyphs. All sizes in voxels.
import { Vox, hash3 } from './voxel.js';

export const K = {
  ink: '#17122b', white: '#ffffff', navy: '#0b1030', navy2: '#141b4a',
  skin: '#f2a266', skinD: '#cf7a4a', skinL: '#fbc08a', blush: '#ee8060', lip: '#b9473f', lipD: '#7d2630', teeth: '#fbf8ef', tongue: '#e0727a',
  hair: '#15131b', hairL: '#2f2d3f', hairG: '#8d8fa3', hairGL: '#b9bccd', brow: '#0e0c13',
  jk: '#17171f', jkL: '#2b2c3b', jkS: '#585d80', jkD: '#0c0c12', tee: '#2d3042', zip: '#c9ccdf', zipD: '#8a8ea8',
  jeans: '#232a52', jeansL: '#33407a', jeansD: '#171c3c', shoe: '#14141b', sole: '#ecedf4',
  nv: '#76b900', nvL: '#a8e32a', nvD: '#4c7a00', nvG: '#b6ff3a', nvDD: '#2c4a00',
  red: '#e0343c', redD: '#9c1e2c', redL: '#ff6a70', band: '#f0c590', bandD: '#d19e66',
  steel: '#2a3166', steelL: '#3d4790', steelD: '#1a2048', grid: '#1d3a46', screen: '#070b1c', gold: '#ffc21a',
};

const face = (cells) => { const e = new Vox(); for (const [x, y, c, z = 4] of cells) e.set(x, y, z, c); return e; };

// ---------- 3x5 pixel font (tiny glowing text on the keynote screen) ----------
const FONT = {
  'N': ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'], 'V': ['X.X', 'X.X', 'X.X', 'X.X', '.X.'], 'I': ['XXX', '.X.', '.X.', '.X.', 'XXX'], 'D': ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'],
  'A': ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], 'W': ['X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'], 'E': ['XXX', 'X..', 'XX.', 'X..', 'XXX'], 'L': ['X..', 'X..', 'X..', 'X..', 'XXX'],
  'C': ['XXX', 'X..', 'X..', 'X..', 'XXX'], 'O': ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'], 'M': ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'], 'B': ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'],
  'K': ['X.X', 'X.X', 'XX.', 'X.X', 'X.X'], '!': ['X', 'X', 'X', '.', 'X'], '$': ['.X.', 'XXX', 'XX.', '.XX', 'XXX', '.X.'], '+': ['...', '.X.', 'XXX', '.X.', '...'],
};
/** Text in the x/y plane at z (reads left to right). Returns { vox, w }. */
export function pixelText(str, color, glow = true, z = 0, v = new Vox()) {
  let x = 0;
  for (const ch of str) {
    const g = FONT[ch]; if (!g) { x += 2; continue; }
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === 'X') v.set(x + c, 5 - r, z, typeof color === 'function' ? color(x + c, 5 - r) : color, glow);
    x += g[0].length + 1;
  }
  return { vox: v, w: x - 1 };
}

// ---------- Jensen ----------
/** Head: origin = neck pivot, face toward +z (face plane z = 4, nose z = 5). Returns { head, eyes: {open, happy, wide}, mouth: {smile, grin, open} }. */
export function jensenHead() {
  const v = new Vox(), S = K.skin, SD = K.skinD, SL = K.skinL;
  v.box(-2, -1, -2, 2, 0, 2, SD);                                                       // neck
  const inSkull = (x, y, z) => { const ax = Math.abs(x); if (y < 1 || y > 11 || ax > 5 || z < -4 || z > 4) return false; if (ax === 5 && Math.abs(z) === 4) return false; if (y === 1 && (ax >= 4 || (z === 4 && ax >= 3))) return false; if (y === 11 && (ax === 5 || Math.abs(z) === 4)) return false; return true; };
  // hair region (cells of the skull that are hair, not skin)
  const hairAt = (x, y, z) => { const ax = Math.abs(x);
    if (y >= 10) return true;                                                           // top
    if (z <= -2 && y >= 5) return true; if (z <= -1 && y >= 7) return true;            // back + nape
    if (ax >= 5 && y >= 8 && z <= 2) return true;                                       // grey temples
    if (z === 4 && y === 9 && x >= 0 && x <= 3) return true;                            // fringe dips toward his left (+x)
    return false; };
  for (let x = -5; x <= 5; x++) for (let y = 1; y <= 11; y++) for (let z = -4; z <= 4; z++) {
    if (!inSkull(x, y, z) || hairAt(x, y, z)) continue;
    v.set(x, y, z, (y <= 2 || (z === 4 && Math.abs(x) >= 4 && y <= 3)) ? SD : (hash3(x, y, z) < 0.06 ? SL : S));
  }
  v.box(-3, 1, 4, 3, 1, 4, SD);
  // ears
  for (const s of [-1, 1]) { v.box(6 * s, 5, -1, 6 * s, 7, 1, S); v.set(6 * s, 6, 0, SD); }
  // nose (small, friendly) + soft cheeks + smile creases
  v.box(0, 4, 5, 0, 5, 5, S); v.set(0, 3, 5, SD); v.set(0, 5, 5, SL); v.set(-1, 4, 5, SD); v.set(1, 4, 5, SD);
  for (const s of [-1, 1]) { v.set(4 * s, 4, 4, K.blush); v.set(4 * s, 3, 4, SD); v.set(5 * s, 4, 3, SD); }
  // the hair: black with a side part and swept quiff, grey at the temples
  const H = K.hair, HL = K.hairL, G = K.hairG, GL = K.hairGL;
  for (let x = -6; x <= 6; x++) for (let y = 5; y <= 15; y++) for (let z = -5; z <= 5; z++) {
    const ax = Math.abs(x), inS = inSkull(x, y, z); let on = false;
    if (inS && hairAt(x, y, z)) on = true;
    if (!inS) {
      if (y === 12 && ax <= 5 && z >= -4 && z <= 4 && !(ax === 5 && Math.abs(z) === 4)) on = true;
      if (y === 13 && ax <= 4 && z >= -3 && z <= 4) on = true;
      if (y === 14 && x >= -2 && x <= 4 && z >= -1 && z <= 4 && !(x === 4 && z >= 3)) on = true;     // quiff swept toward +x
      if (y === 15 && x >= 0 && x <= 3 && z >= 1 && z <= 3) on = true;
      if (z === 5 && y >= 10 && y <= 13 && ax <= 4 && !(y === 10 && x < 1) && !(y === 13 && ax > 3)) on = true;   // fringe overhang
      if (z === -5 && y >= 6 && y <= 11 && ax <= 4) on = true;
      if (ax === 6 && y >= 8 && y <= 10 && z >= -2 && z <= 0) on = true;
    }
    if (!on) continue;
    let c = H;
    if (y >= 13) c = ((x * 2 + z) % 4 === 0) ? HL : H;
    else if (y === 12) c = ((x + z * 2) % 5 === 0) ? HL : H;
    if (ax >= 5 && y >= 8 && y <= 11 && z >= -1 && y <= 10) c = hash3(x, y, z) < 0.6 ? G : GL;
    if (ax === 6) c = hash3(x, y, 7) < 0.5 ? G : GL;
    if (z === 5) c = y === 10 ? HL : H;
    if (y === 13 && x === -2 && z >= 0) c = GL;                                                      // the side part
    v.set(x, y, z, c);
  }
  for (const [x, y, z] of [[2, 14, 2], [3, 13, 3], [-3, 13, 0], [1, 15, 2]]) if (v.has(x, y, z)) v.set(x, y, z, G);
  const I = K.ink, W = K.white, B = K.brow;
  for (const s of [-1, 1]) { for (const x of [1, 2, 3]) v.set(x * s, 8, 5, B); v.set(4 * s, 8, 4, B); v.set(1 * s, 9, 5, B); }   // strong black brows
  for (const s of [-1, 1]) for (const x of [2, 3]) for (const y of [6, 7]) v.set(x * s, y, 4, null);
  for (let x = -3; x <= 3; x++) for (const y of [2, 3]) v.set(x, y, 4, null);
  const both = (f) => [...f(-1), ...f(1)];
  const eyes = {
    open: face(both((s) => [[2 * s, 7, I], [3 * s, 7, I], [3 * s, 6, W], [2 * s, 6, I]])),
    happy: face(both((s) => [[2 * s, 7, I], [3 * s, 6, I], [2 * s, 6, S], [3 * s, 7, S]])),
    wide: face(both((s) => [[2 * s, 7, W], [3 * s, 7, W], [3 * s, 6, W], [2 * s, 6, I], [2 * s, 8, I, 5]])),
  };
  const L = K.lip, LD = K.lipD, T = K.teeth, MR = '#4a1020';
  const mouth = {
    smile: face([[-3, 3, SD], [3, 3, SD], [-2, 3, L], [-1, 3, L], [0, 3, L], [1, 3, L], [2, 3, L], [-2, 2, S], [-1, 2, S], [0, 2, S], [1, 2, S], [2, 2, S], [-3, 2, S], [3, 2, S]]),
    grin: face([[-3, 3, LD], [3, 3, LD], [-2, 3, T], [-1, 3, T], [0, 3, T], [1, 3, T], [2, 3, T], [-2, 2, L], [-1, 2, L], [0, 2, L], [1, 2, L], [2, 2, L], [-3, 2, S], [3, 2, S]]),
    open: face([[-3, 3, LD], [3, 3, LD], [-2, 3, T], [-1, 3, T], [0, 3, T], [1, 3, T], [2, 3, T], [-3, 2, LD], [3, 2, LD], [-2, 2, MR], [-1, 2, MR], [0, 2, K.tongue], [1, 2, MR], [2, 2, MR], [0, 1, L, 4]]),
  };
  return { head: v, eyes, mouth };
}

/** Body: origin = neck pivot. Torso y -14..-1 in a black leather jacket (sheen, silver zip, green chip pin), jeans, sneakers to y -24.
 * Returns { body, legL, legR, upper, fore } - upper/fore are one arm's parts (pivot = shoulder/elbow, hanging down -y). */
export function jensenBody() {
  const v = new Vox(), J = K.jk, JL = K.jkL, JD = K.jkD, JS = K.jkS;
  for (let x = -7; x <= 7; x++) for (let y = -14; y <= -1; y++) for (let z = -3; z <= 3; z++) {
    const ax = Math.abs(x); if (y === -1 && (ax >= 6 || Math.abs(z) === 3)) continue; if (y === -2 && ax === 7 && Math.abs(z) === 3) continue;
    let c = J; if (y === -14) c = JD; else if (y === -13) c = JL; else if (z === 3 && ax >= 5) c = JL; else if (y >= -2) c = JL;
    v.set(x, y, z, c);
  }
  // tee in the V of the open collar, popped lapels folded out
  for (let y = -8; y <= -1; y++) { const w = Math.floor((y + 9) / 2); for (let x = -w; x <= w; x++) v.set(x, y, 3, K.tee); }
  for (const s of [-1, 1]) for (let y = -9; y <= -1; y++) { const w = Math.floor((y + 9) / 2) + 1; v.set(s * w, y, 4, JS); v.set(s * (w + 1), y, 4, JL); v.set(s * (w + 1), y, 3, JL); }
  for (const s of [-1, 1]) { v.set(s * 4, -1, 4, JS); v.set(s * 5, -1, 4, JL); v.set(s * 5, -2, 4, JL); }
  // silver zip down the front below the V, pull tab
  for (let y = -13; y <= -9; y++) v.set(0, y, 4, K.zip); v.set(0, -9, 5, K.zipD); v.set(1, -9, 4, K.zipD);
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) v.set(s * (3 + i), -11 - (s > 0 ? i : i) * 0, 4, K.zipD); v.set(s * 6, -10, 4, JS); }   // pocket zips
  // chest sheen (leather highlight) + a big pop of gloss on each pec
  for (const s of [-1, 1]) { v.set(s * 5, -4, 4, JS); v.set(s * 6, -4, 4, JS); v.set(s * 5, -5, 4, JL); v.set(s * 6, -5, 4, JL); }
  // green Nvidia chip pin
  v.box(3, -5, 4, 4, -4, 4, K.nv); v.set(3, -4, 5, K.nvL, true); v.set(4, -5, 5, K.nvD);
  // legs: dark jeans + white-soled sneakers
  const legs = {};
  for (const s of [-1, 1]) {
    const L = new Vox();
    L.box(-2, -7, -2, 2, 0, 2, K.jeans); L.box(-2, -7, 2, 2, 0, 2, K.jeansL); L.box(-1, -7, -2, -1, 0, -2, K.jeansD);
    L.box(-2, -10, -2, 2, -8, 4, K.shoe); L.box(-2, -10, -2, 2, -10, 4, K.sole); L.box(-1, -8, 4, 1, -8, 4, '#2c2c38'); L.box(-2, -9, 4, 2, -9, 4, '#22222c');
    legs[s < 0 ? 'legL' : 'legR'] = L;
  }
  // arm parts: sleeves with a sheen strip, cuff + hand (thumb +z)
  const upper = new Vox(); upper.box(-2, -7, -2, 2, 0, 2, J); upper.box(-2, 0, -2, 2, 0, 2, JS); upper.box(-2, -7, 2, 2, -1, 2, JL); upper.box(-2, -7, -2, -2, -1, 2, JD); upper.box(2, -7, -2, 2, -1, 2, JD);
  const fore = new Vox(); fore.box(-2, -5, -2, 2, 0, 2, J); fore.box(-2, -5, 2, 2, 0, 2, JL); fore.box(-2, -5, -2, -2, 0, 2, JD); fore.box(-2, -6, -2, 2, -6, 2, JD);
  fore.box(-1, -9, -1, 1, -7, 1, K.skin); fore.box(-1, -9, -1, -1, -7, 1, K.skinD); fore.box(0, -9, 2, 0, -8, 3, K.skin); fore.set(0, -8, 3, K.skinL); fore.set(0, -9, 3, K.skinD);
  return { body: v, legL: legs.legL, legR: legs.legR, upper, fore };
}

// ---------- the graphics card Jensen holds up ----------
/** RTX-style card seen from the front (+z): charcoal shroud, two fans with a pinwheel of blades, glowing green trim. w 21, h 11. Origin at bottom-centre. */
export function gpuCard() {
  const v = new Vox(); const W = 21, H = 11, x0 = -10;
  v.box(x0, 0, 0, x0 + W - 1, H - 1, 2, '#1a1c27');
  v.box(x0, 0, 2, x0 + W - 1, H - 1, 2, '#343850'); v.box(x0 + 1, H - 1, 2, x0 + W - 1, H - 1, 2, '#4d526e');
  for (let x = 1; x < W; x++) { v.set(x0 + x, 0, 3, K.nv, true); v.set(x0 + x, H - 1, 3, K.nvL, true); }
  for (let y = 0; y < H; y++) v.set(x0 + W - 1, y, 3, K.nv, true);
  v.box(x0, 0, 0, x0, H - 1, 3, '#b9bfd6'); v.box(x0 + 1, 0, 0, x0 + 1, H - 1, 2, '#6d7390');                // metal bracket
  for (let i = 2; i < H - 2; i += 3) v.set(x0, i, 3, '#2a2e44');
  for (const cx of [-3, 5]) for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) { const d = Math.hypot(dx, dy); const x = cx + dx, y = 5 + dy;
    if (d > 4.4 || y < 1 || y > H - 2) continue; const a = Math.atan2(dy, dx);
    let c; if (d > 3.7) c = '#8f95b0'; else if (d < 1.3) c = '#aab0c8'; else c = Math.sin(a * 3 + d * 1.1) > 0.15 ? '#5b6188' : '#0e0f16';
    v.set(x, y, 3, c); }
  v.set(-3, 5, 4, K.nvG, true); v.set(5, 5, 4, K.nvG, true);
  v.box(x0 + 3, 1, 3, x0 + 4, 1, 3, K.nvD);
  return v;
}

// ---------- the stock candle ----------
/** Candle body: w x d footprint, hh voxels tall (origin at the base centre). Green glass with brighter edges and horizontal bands. */
export function candleBody(hh, w = 11, d = 9) {
  const v = new Vox(); const hx = (w - 1) / 2, hz = (d - 1) / 2;
  for (let y = 0; y < hh; y++) for (let ix = 0; ix < w; ix++) for (let iz = 0; iz < d; iz++) { const x = ix - hx, z = iz - hz;
    const edge = ix === 0 || ix === w - 1 || iz === 0 || iz === d - 1;
    let c = K.nv; if (y % 6 === 5) c = K.nvL; if (edge) c = K.nvD; else if (ix === 1 && iz >= d - 3) c = K.nvL;
    if (!edge && iz === d - 1 - 0) c = K.nv;
    if (iz === d - 1 && ix > 1 && ix < w - 2) c = (y % 6 === 5) ? K.nvG : (ix === 2 ? K.nvL : K.nv);
    v.set(x, y, z, c, false); }
  return v;
}
export function candleWick(len = 5) { const v = new Vox(); for (let y = 0; y < len; y++) { v.box(-1, y, -1, 0, y, 0, y === len - 1 ? K.nvL : K.nvD); } return v; }
/** Up arrow, face +z. */
export function upArrow() { const v = new Vox(); const c = (x, y, hex) => { v.set(x, y, 0, hex, true); v.set(x, y, 1, hex, true); };
  for (let y = 0; y <= 6; y++) { const w = 6 - y; for (let x = -w; x <= w; x++) c(x, y + 5, x === -w || x === w || y === 6 ? K.nvG : K.nv); }
  for (let y = 0; y <= 5; y++) for (let x = -2; x <= 2; x++) c(x, y, Math.abs(x) === 2 ? K.nvG : K.nv);
  return v; }
/** The $ sign glyph as glow voxels (floating money). */
export function dollar(color = K.nvG) { const t = pixelText('$', color, true, 0); return t.vox; }

// ---------- band-aided heart ----------
export function heartBandaid() {
  const v = new Vox(); const R = K.red, RD = K.redD, RL = K.redL;
  const rows = ['.XX..XX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..', '...XX...'];
  rows.forEach((r, i) => { for (let x = 0; x < r.length; x++) if (r[x] === 'X') { const y = rows.length - 1 - i; for (let z = 0; z < 2; z++) v.set(x - 4, y, z, (x === 1 && y === 5) ? RL : (y === 0 || x === 0 || x === 7) ? RD : R); } });
  // band-aid across, with dots
  for (let i = -3; i <= 3; i++) { const x = i, y = 3 + Math.round(i * 0.5); for (let dy = 0; dy <= 1; dy++) { v.set(x, y + dy - 0, 2, (i === 0 ? K.bandD : K.band)); } }
  v.set(-1, 3, 2, K.bandD); v.set(1, 4, 2, K.bandD); v.set(0, 3, 2, K.bandD);
  return v;
}

// ---------- stage ----------
/** Stage slab: dark steel deck with panel lines and a green LED strip along the front edge. x -hw..hw, z -hd..hd, top at y 0. */
export function stage(hw = 44, hd = 17) {
  const v = new Vox();
  for (let x = -hw; x <= hw; x++) for (let z = -hd; z <= hd; z++) {
    const panel = ((x + 200) % 12 === 0) || ((z + 200) % 9 === 0);
    v.set(x, 0, z, panel ? K.steelD : ((x + z) % 2 ? K.steel : '#2e3678'));
    for (let y = -1; y >= -3; y--) v.set(x, y, z, y === -1 ? K.steelD : '#10163a');
  }
  for (let x = -hw; x <= hw; x++) { v.set(x, 0, hd, K.nv, true); v.set(x, -1, hd + 1, '#10163a'); v.set(x, 0, hd + 1, K.nvD, true); }
  for (let z = -hd; z <= hd; z++) { v.set(-hw, 0, z, K.nvD, true); v.set(hw, 0, z, K.nvD, true); }
  return v;
}
/** Keynote screen: black panel with a glowing green rim, faint grid, a row of small chart candles, the eye logo and wordmark. Face +z. */
export function screen(w = 58, h = 26) {
  const v = new Vox();
  v.box(0, 0, 0, w - 1, h - 1, 0, K.screen);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (x % 7 === 3 || y % 6 === 2) v.set(x, y, 1, K.grid);
  for (let x = 0; x < w; x++) { v.set(x, 0, 1, K.nv, true); v.set(x, h - 1, 1, K.nv, true); v.set(x, 0, 0, K.nv, true); v.set(x, h - 1, 0, K.nv, true); }
  for (let y = 0; y < h; y++) { v.set(0, y, 1, K.nv, true); v.set(w - 1, y, 1, K.nv, true); }
  // frame beam behind
  v.box(-2, -2, -1, w + 1, -1, -1, K.steelD); v.box(-2, h, -1, w + 1, h + 1, -1, K.steelD);
  return v;
}
/** Nvidia-style eye logo (green eye with a dark pupil and a notch), face +z, ~15 x 10. Origin bottom-left. */
export function eyeLogo() {
  const v = new Vox(); const cx = 7, cy = 4.5;
  for (let x = 0; x <= 14; x++) for (let y = 0; y <= 9; y++) {
    const dx = (x - cx) / 7.4, dy = (y - cy) / 5.0; const d = dx * dx + dy * dy;
    if (d > 1) continue; const inner = dx * dx / 0.62 + dy * dy / 0.5 < 1;
    if (!inner) v.set(x, y, 0, d > 0.84 ? K.nv : K.nvL, true);
    else { v.set(x, y, 0, '#06090f'); }
  }
  // iris spiral: a green disc with a dark centre, plus the slanted notch cut at upper right
  for (let x = 4; x <= 10; x++) for (let y = 2; y <= 7; y++) { const d = Math.hypot((x - 7) / 3.2, (y - 4.5) / 2.6); if (d < 1 && d > 0.38) v.set(x, y, 0, K.nv, true); }
  for (let x = 8; x <= 13; x++) for (let y = 5; y <= 9; y++) if ((x - 8) + (9 - y) * 1.2 < 4.2 && x - y >= 1 && y >= 6) v.set(x, y, 0, null);
  return v;
}
/** Spotlight rig bar with 3 lamps (hangs from y 0 down; lamp faces +z). */
export function lamp() { const v = new Vox(); v.box(-2, 0, -2, 2, 3, 2, '#1a2048'); v.box(-1, -1, 0, 1, -1, 2, '#e8ffd0', true); v.box(-2, 0, 2, 2, 3, 2, '#2a3166'); return v; }
