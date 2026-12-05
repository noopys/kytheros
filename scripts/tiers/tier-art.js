// Pixel art for the tier emblems. Each emblem is drawn on a W×H grid (row 0 = top) with bevel shading and a relief map
// (h: raised details), then turned into voxels by emblem-vox.js and prerendered to PNGs (scripts/tiers/gen-emblems.mjs).
// Ladder reads like a ranked-game crest set: Bronze / Silver / Gold shields gain a chevron each (Gold adds a crest star),
// Platinum grows wings and a teal gem, Diamond is the cut gem itself. Bust (over) keeps the red X of the result badge.
export const W = 30, H = 26;
export const OUTLINE = '#17122b';

export const PAL = {
  diamond:  { w: '#ffffff', hi: '#d4f8ff', b: '#86e6fc', lo: '#38bdf0', d: '#1d8fd0', dd: '#1667a6' },
  platinum: { w: '#f6fffd', hi: '#cdf5ef', b: '#9adcd5', lo: '#5fb1ae', d: '#3e8487', gem: ['#ecfffc', '#6ff5e2', '#22cbb8', '#0f8d88'] },
  gold:     { w: '#fffbe0', hi: '#fff1a0', b: '#ffd23f', lo: '#f2a900', d: '#c47800', dd: '#8a5200' },
  silver:   { w: '#ffffff', hi: '#f0f4fa', b: '#c8d1df', lo: '#97a3ba', d: '#66718c', dd: '#48516a' },
  bronze:   { w: '#ffe0c0', hi: '#f7b682', b: '#d9864a', lo: '#ac5d2c', d: '#7c3f1c', dd: '#572a10' },
  bust:     { w: '#ffd4d0', hi: '#ff7d6e', b: '#e8403a', lo: '#a8231f', d: '#7a1512', dd: '#5a0a0a' },
};

// ---------- helpers (grid units; pixel centre = x+.5) ----------
function inPoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const segD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay; const k = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - ax - k * vx, py - ay - k * vy); };
const mirror = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]);
function star(cx, cy, R, r, n = 5, rot = -Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } return p; }

const grid = () => ({ px: new Array(W * H).fill(null), h: new Int8Array(W * H), glow: new Uint8Array(W * H) });
const cell = (fn) => (x, y) => x >= 0 && y >= 0 && x < W && y < H && fn(x + 0.5, y + 0.5);
/** Fill a shape with bevel shading, lit from the upper left. sunken: inverted bevel (a recessed field). */
function bevel(g, shape, c, { h = 0, sunken = false, sheen = false } = {}) {
  const on = cell(shape);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!on(x, y)) continue;
    const ul = !on(x - 1, y) || !on(x, y - 1), dr = !on(x + 1, y) || !on(x, y + 1);
    let col = c.b;
    if (ul && !dr) col = sunken ? c.lo : c.hi;
    else if (dr && !ul) col = sunken ? c.hi : c.lo;
    else if (ul && dr) col = (!on(x, y - 1) ? (sunken ? c.lo : c.hi) : (sunken ? c.hi : c.lo));
    else if (sheen) { const t = x - y * 0.8; if (t > 2.6 && t < 4.4) col = c.hi; }
    g.px[y * W + x] = col; g.h[y * W + x] = h;
  }
}
function paint(g, shape, col, h = 0, glow = 0) {
  const on = cell(shape);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { const i = y * W + x; g.px[i] = typeof col === 'function' ? col(x, y) : col; g.h[i] = h; g.glow[i] = glow; }
}
function outline(g) {
  const out = g.px.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g.px[y * W + x]) continue;
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && g.px[Y * W + X] && g.px[Y * W + X] !== OUTLINE) { near = true; break; } }
    if (near) out[y * W + x] = OUTLINE;
  }
  g.px = out;
}

// ---------- shapes ----------
const CX = 15;
const SHIELD = [[8.5, 4], [21.5, 4], [22.5, 5], [22.5, 13], [21.3, 16.4], [19, 19.4], [16.4, 21.6], [15, 22.6], [13.6, 21.6], [11, 19.4], [8.7, 16.4], [7.5, 13], [7.5, 5]];
const INNER = [[10, 6], [20, 6], [20, 13], [18.9, 15.8], [17, 18.2], [15, 19.9], [13, 18.2], [11.1, 15.8], [10, 13]];
const shield = (x, y) => inPoly(SHIELD, x, y);
const inner = (x, y) => inPoly(INNER, x, y);

/** Pixel chevron (45°): 2 rows thick, 8 columns wide, tip 3 rows down. Returns 0 (no), 1 (top row), 2 (lower row). */
function chevronAt(y0, x, y) {
  const dist = Math.abs(x + 0.5 - CX); if (dist > 3.5) return 0;
  const off = Math.round(3.5 - dist), r = y - (y0 + off);
  return r === 0 ? 1 : r === 1 ? 2 : 0;
}

function shieldEmblem(tier, pips) {
  const c = PAL[tier], g = grid();
  bevel(g, shield, c, { h: 1 });                                    // raised frame
  bevel(g, inner, { hi: c.d, b: c.lo, lo: c.b }, { h: 0, sunken: true });   // recessed field
  const rows = pips === 1 ? [9] : pips === 2 ? [7.5, 11.5].map(Math.round) : [6, 9, 12];
  for (const y0 of rows) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = chevronAt(y0, x, y); if (!k) continue; const i = y * W + x;
    g.px[i] = k === 1 ? (tier === 'gold' ? c.hi : c.w) : (tier === 'gold' ? c.b : c.hi); g.h[i] = 1;
    const j = (y + 1) * W + x; if (!chevronAt(y0, x, y + 1) && g.px[j] && g.h[j] === 0) g.px[j] = c.dd || c.d;   // cast shade under it
  }
  return g;
}

const ART = {
  bronze: () => shieldEmblem('bronze', 1),
  silver: () => shieldEmblem('silver', 2),
  gold: () => {
    // Gold drops the chevrons for one big raised star: the first rank with a symbol of its own
    const c = PAL.gold, g = grid();
    bevel(g, shield, c, { h: 1 });
    bevel(g, inner, { hi: c.dd, b: c.d, lo: c.lo }, { sunken: true });   // deeper field so the star pops
    for (let i = 0; i < W * H; i++) if (g.px[i] === c.d && g.h[i] === 0) g.px[i] = '#9c5c00';
    const st = star(CX, 12.8, 6.9, 3.3);
    const inStar = (x, y) => inPoly(st, x, y);
    bevel(g, inStar, { hi: '#fff6b8', b: '#ffdf3d', lo: '#f0ad00' }, { h: 2 });
    for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const i = y * W + x;   // star casts a one-pixel shade down-right onto the field
      if (g.h[i] === 0 && g.px[i] && cell(inStar)(x - 1, y - 1) && !cell(inStar)(x, y)) g.px[i] = c.dd; }
    return g;
  },
  platinum: () => {
    const c = PAL.platinum, g = grid();
    // wing: one solid silhouette with three scalloped feather tips, feather seams cut in a shade darker
    const WING = [[8.6, 5.2], [4.6, 3.2], [0.6, 2.6], [1.6, 4.6], [0.9, 6.4], [3.2, 7.4], [1.6, 9.2], [4.4, 10.4], [3.2, 12.6], [6.4, 13.4], [8.6, 14.6]];
    const wing = (sx) => (x, y) => inPoly(sx ? mirror(WING, CX) : WING, x, y);
    const wc = { hi: c.w, b: c.hi, lo: c.b };
    bevel(g, wing(0), wc); bevel(g, wing(1), wc);
    const seam = (x, y) => [[[8.4, 7.2], [2.6, 6.2]], [[8.4, 10.6], [3.6, 9.8]]].some(([[ax, ay], [bx, by]]) => segD(x, y, ax, ay, bx, by) <= 0.5);
    paint(g, (x, y) => (seam(x, y) || seam(2 * CX - x, y)) && (wing(0)(x, y) || wing(1)(x, y)), c.lo);
    bevel(g, shield, c, { h: 1 });
    bevel(g, inner, { hi: c.d, b: c.lo, lo: c.b }, { sunken: true });
    // teal gem: octagon cut, lit facets upper left, a bright table and one glint
    const OCT = [[13, 7.2], [17, 7.2], [19, 9.2], [19, 13.2], [17, 15.4], [13, 15.4], [11, 13.2], [11, 9.2]];
    const TBL = [[13.8, 9.2], [16.2, 9.2], [17.2, 10.2], [17.2, 12.4], [16.2, 13.4], [13.8, 13.4], [12.8, 12.4], [12.8, 10.2]];
    const [gw, gl, gb, gd] = c.gem;
    paint(g, (x, y) => inPoly(OCT, x, y), (x, y) => {
      const X = x + 0.5, Y = y + 0.5;
      if (inPoly(TBL, X, Y)) return gb;
      const u = (X - CX) + (Y - 11.3);   // diagonal: upper-left facets light, lower-right dark
      return u < -1.5 ? gl : u > 1.5 ? gd : gb;
    }, 2);
    paint(g, (x, y) => inPoly(TBL, x, y) && x - CX + (y - 11.3) < -0.8, gl, 2);
    paint(g, (x, y) => Math.abs(x - 14) < 0.9 && Math.abs(y - 10.4) < 0.9, gw, 2, 1);
    return g;
  },
  diamond: () => {
    const c = PAL.diamond, g = grid();
    const top = 4.5, gir = 10.5, bot = 24.2;
    const GEM = [[8.6, top], [21.4, top], [27.6, gir], [CX, bot], [2.4, gir]];
    const TABLE = [[11.4, top], [18.6, top], [20.6, gir], [9.4, gir]];
    const inGem = (x, y) => inPoly(GEM, x, y);
    paint(g, inGem, (x, y) => {
      const X = x + 0.5, Y = y + 0.5;
      if (Y < gir) {
        if (inPoly(TABLE, X, Y)) return X < 13 ? c.w : X < 17 ? c.hi : c.b;
        return X < CX ? (Y < 7.5 ? c.hi : c.b) : (Y < 7.5 ? c.b : c.lo);
      }
      const u = (X - CX) / ((bot - Y) / (bot - gir) * 12.6 + 0.001);
      return u < -0.55 ? c.hi : u < -0.05 ? c.b : u < 0.5 ? c.lo : c.d;
    }, 1);
    for (let i = 0; i < W * H; i++) if (g.px[i] === c.w || g.px[i] === c.hi) g.glow[i] = 1;   // light facets catch the light (unlit)
    paint(g, (x, y) => inGem(x, y) && Math.abs(y - gir) < 0.55, (x) => (x < 11 ? c.w : x < 20 ? c.hi : c.b), 1, 1);   // girdle
    // baked glints: a bright table corner and a 4-point sparkle top-right
    paint(g, (x, y) => (Math.abs(x - 12.5) < 1 && Math.abs(y - 6.5) < 1), c.w, 2, 1);
    paint(g, (x, y) => (Math.abs(x - 26.5) < 0.6 && Math.abs(y - 3.5) < 2.1) || (Math.abs(y - 3.5) < 0.6 && Math.abs(x - 26.5) < 2.1), '#ffffff', 2, 1);
    return g;
  },
  bust: () => {
    const c = PAL.bust, g = grid();
    const X = (x, y) => Math.min(segD(x, y, 8.5, 5.5, 21.5, 18.5), segD(x, y, 21.5, 5.5, 8.5, 18.5)) <= 2.7;
    bevel(g, X, c, { h: 1 });
    return g;
  },
};

/** { W, H, px, h, glow } with the dark outline, ready for emblem-vox.js. */
export function tierPixels(tier) {
  const g = ART[tier]();
  outline(g);
  return { W, H, px: g.px, h: g.h, glow: g.glow };
}
export const TIER_KEYS = ['diamond', 'platinum', 'gold', 'silver', 'bronze', 'bust'];
