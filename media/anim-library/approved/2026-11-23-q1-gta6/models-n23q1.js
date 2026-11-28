// Nov 23 Q1 (GTA VI day-one sales vs a $2.5B movie) voxel models. Imports the shared kit read-only.
// Neon Vice City: the big gradient "VI" sign, a yellow supercar with Lucia + Jason, palm silhouettes, deco skyline,
// a retrowave sun, a Spider-Man caricature (the $2.5B movie) and hand-stacked cash. All sizes in voxels.
import { Vox, hash3, rng } from './voxel.js';

export const N = {
  ink: '#17122b', white: '#ffffff', navy: '#1b1448', navyL: '#2a2064', purple: '#5a2a9a', purpleD: '#3a1a6a', violet: '#8a4cff',
  pink: '#ff4fa3', pinkL: '#ff8cc6', pinkD: '#c8307a', hot: '#ff2f8a', teal: '#27e0d0', tealD: '#13a89c', orange: '#ff9a3c', yellow: '#ffd23f', yellowD: '#e0a81a',
  gold: '#ffc21a', goldD: '#c98a0e', red: '#e0282e', redD: '#a81a22', blue: '#2447c8', blueD: '#1a3496', blueL: '#3a63e8',
  asphalt: '#2b2640', asphaltL: '#383158', walk: '#5a4a9a', walkD: '#4e3f8c', cashA: '#3fae5a', cashB: '#2f8f48', cashC: '#4cc26a', cashD: '#1f6a38', cashTop: '#86d890', band: '#d6dca0',
  skin: '#f0b98a', skinD: '#d0946a', skinT: '#c98a5a', hair: '#2a1710', hairL: '#4a2a1c', win: '#ffd98a',
};

// ---------- 3x5 pixel font (tiny neon text on signs) ----------
const FONT = {
  '$': ['XXX', 'XX.', 'XXX', '.XX', 'XXX'], '2': ['XXX', '..X', 'XXX', 'X..', 'XXX'], '.': ['.', '.', '.', '.', 'X'], '5': ['XXX', 'X..', 'XXX', '..X', 'XXX'],
  'B': ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'], 'V': ['X.X', 'X.X', 'X.X', 'X.X', '.X.'], 'I': ['XXX', '.X.', '.X.', '.X.', 'XXX'],
};
/** Text as voxels in the x/y plane at z (reads left to right, +x). Returns { vox, w }. */
export function pixelText(str, color, glow = true, z = 0, v = new Vox()) {
  let x = 0; for (const ch of str) { const g = FONT[ch]; if (!g) { x += 2; continue; } for (let r = 0; r < 5; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === 'X') v.set(x + c, 4 - r, z, color, glow); if (ch === '$') { v.set(x + 1, 5, z, color, glow); v.set(x + 1, -1, z, color, glow); } x += g[0].length + 1; }
  return { vox: v, w: x - 1 };
}

/** "$2.5B" sign: dark board with a pink rim and gold glowing digits. Face toward +z. */
export function priceSign(text = '$2.5B') {
  const v = new Vox(); const t = pixelText(text, N.yellow, true, 1); const w = t.w + 4, h = 9;
  v.box(0, 0, 0, w - 1, h - 1, 0, N.navy); v.box(0, 0, 0, w - 1, 0, 0, N.pinkD);
  for (let x = 0; x < w; x++) { v.set(x, 0, 0, N.hot, true); v.set(x, h - 1, 0, N.hot, true); } for (let y = 0; y < h; y++) { v.set(0, y, 0, N.hot, true); v.set(w - 1, y, 0, N.hot, true); }
  for (const e of t.vox.m.values()) v.set(e.x + 2, e.y + 2, 1, e.hex, true);
  return { vox: v, w, h };
}

// ---------- the big gradient VI ----------
/** Giant Roman numeral VI, front toward +z. Yellow (top) -> pink -> purple (bottom) neon face, white inner border, dark body. */
export function viSign() {
  const v = new Vox(); const H = 22, W = 15, arm = 5;
  const solid = new Set(); const S = (x, y) => solid.add(x * 64 + y);
  for (let y = 0; y < H; y++) { const k = 1 - y / (H - 1); const lx = Math.round(((W - arm) / 2) * k); for (let x = lx; x < lx + arm; x++) { S(x, y); } }
  // right arm = mirror of the left arm
  for (let y = 0; y < H; y++) { const k = 1 - y / (H - 1); const lx = Math.round(((W - arm) / 2) * k); for (let x = lx; x < lx + arm; x++) S(W - 1 - x, y); }
  const IX = W + 3, IW = 5;                                                           // the I with serifs
  for (let y = 0; y < H; y++) { const serif = y < 3 || y >= H - 3; for (let x = IX - (serif ? 2 : 0); x < IX + IW + (serif ? 2 : 0); x++) S(x, y); }
  const has = (x, y) => solid.has(x * 64 + y);
  const grad = (y) => { const k = y / (H - 1); if (k > 0.78) return N.yellow; if (k > 0.62) return N.orange; if (k > 0.46) return N.pinkL; if (k > 0.3) return N.hot; if (k > 0.15) return '#c43cc8'; return N.violet; };
  for (const key of solid) { const x = Math.floor(key / 64), y = key % 64;
    const edge = !has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1);
    v.box(x, y, -2, x, y, 0, N.purpleD);
    v.set(x, y, 1, edge ? N.white : grad(y), true);
    if (edge) { v.set(x, y, -3, N.navy); } }
  return { vox: v, w: IX + IW + 2, h: H };
}

// ---------- scenery ----------
export function palmSil(h = 14, seed = 1, lean = 1, c1 = '#3a1a6a', c2 = '#2a1250', trunk = '#2a1a44') {
  const v = new Vox(), r = rng(seed); let x = 0;
  for (let y = 0; y <= h; y++) { x = Math.round(lean * (y / h) ** 2 * 4); v.set(x, y, 0, trunk); if (y < h - 1) v.set(x + 1, y, 0, y % 3 ? trunk : c2); }
  const tx = x, ty = h + 1;
  for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2 + r() * 0.5; const dx = Math.cos(ang), dz = Math.sin(ang) * 0.7;
    for (let i = 1; i <= 7; i++) { const yy = ty + Math.round(1.8 - 0.14 * (i - 2.5) ** 2); v.set(tx + Math.round(dx * i), yy, Math.round(dz * i), i > 5 ? c2 : c1); if (i > 2) v.set(tx + Math.round(dx * i), yy - 1, Math.round(dz * i), c2); } }
  v.set(tx, ty, 0, c1); v.box(tx - 1, ty - 1, -1, tx, ty - 1, 0, '#3a2a1a');
  return v;
}

/** Art-deco building, front toward +z. Pastel walls, glowing neon trim + lit windows. */
export function deco({ w = 18, h = 16, d = 8, seed = 1, wall = '#f4a8d4', trim = N.teal, win = N.win, dark = false } = {}) {
  const v = new Vox(), r = rng(seed); const wc = dark ? '#2a2060' : wall, wd = dark ? '#1f1850' : '#d889b8';
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) v.set(x, y, z, (x === 0 || x === w - 1) ? wd : wc);
  for (let y = 2; y < h - 2; y += 4) for (let x = 2; x < w - 2; x += 3) { const on = r() < (dark ? 0.35 : 0.75); v.box(x, y, d, x + 1, y + 1, d, on ? win : (dark ? '#3a2e80' : '#9a6a9a'), on); }
  for (let x = 0; x < w; x++) { v.set(x, h, d - 1, trim, true); v.set(x, h, d, trim, true); v.set(x, 1, d, trim, true); }      // roofline + base neon
  for (let x = 0; x < w; x++) v.box(x, h, 0, x, h, d - 2, dark ? '#3a2e80' : '#fff2f8');
  return v;
}
export function skylineTower(w = 8, h = 30, seed = 1) {
  const v = new Vox(), r = rng(seed);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < 6; z++) v.set(x, y, z, y % 7 === 6 ? '#3a2e80' : '#241a5c');
  for (let y = 3; y < h - 2; y += 3) for (let x = 1; x < w - 1; x += 2) if (r() < 0.38) v.set(x, y, 6, r() < 0.5 ? N.win : N.teal, true);
  v.box(Math.floor(w / 2), h, 2, Math.floor(w / 2), h + 4, 2, '#3a2e80'); v.set(Math.floor(w / 2), h + 5, 2, N.hot, true);
  return v;
}
/** Retrowave sunset disc (flat, faces +z): gradient with dark slits. */
export function sunDisc(R = 22) {
  const v = new Vox();
  for (let x = -R; x <= R; x++) for (let y = 0; y <= R; y++) { if (x * x + y * y > R * R) continue; const k = y / R;
    if (y < R * 0.5 && (y % 5 === 3 || y % 5 === 4) && y < R * 0.5 - 0) { if (y > 2 && y % 5 === 3) continue; }
    const c = k < 0.18 ? '#a02a8a' : k < 0.4 ? '#c83a9a' : k < 0.62 ? '#e85a9a' : k < 0.82 ? '#ff8a7a' : '#ffb06a'; v.set(x, y, 0, c, true); }
  return v;
}
/** Sidewalk + curb + asphalt road with dashed centre line (x from x0..x1, centred on z = 0 sidewalk). */
export function ground(x0, x1) {
  const v = new Vox(); const rz = rng(9);
  for (let x = x0; x <= x1; x++) {
    for (let z = -26; z <= 6; z++) v.set(x, 0, z, (((x >> 2) + (z >> 2)) & 1 ? N.walk : N.walkD));
    v.set(x, 0, 7, N.teal, true);                                                   // glowing curb
    for (let z = 8; z <= 44; z++) v.set(x, 0, z, hash3(x, 0, z) < 0.07 ? N.asphaltL : N.asphalt);
    if (((x + 40) % 10) < 5) v.set(x, 0, 16, N.yellow, true);                       // lane dashes
    
  }
  return v;
}

// ---------- cash ----------
/** Hand-stacked bundles of $100s: courses of 3 voxels, per-course jut, paper bands, bright top. Base at y = 0, centred on x/z. */
export function cashStack(w = 12, d = 10, h = 20, seed = 1) {
  const v = new Vox(); const hx = Math.floor(w / 2), hz = Math.floor(d / 2);
  for (let y = 0; y < h; y++) {
    const c = Math.floor(y / 3), seam = y % 3 === 2;
    const jx0 = hash3(c, seed, 1) < 0.28 ? 1 : 0, jx1 = hash3(c, seed, 2) < 0.28 ? 1 : 0, jz0 = hash3(c, seed, 3) < 0.28 ? 1 : 0, jz1 = hash3(c, seed, 4) < 0.28 ? 1 : 0;
    const top = y === h - 1;
    for (let x = -hx + jx0; x <= hx - 1 - jx1; x++) for (let z = -hz + jz0; z <= hz - 1 - jz1; z++) {
      const sideX = x === -hx + jx0 || x === hx - 1 - jx1, sideZ = z === -hz + jz0 || z === hz - 1 - jz1;
      const bundle = Math.floor((x + hx + c * 2) / 4);
      let col = (bundle + c) % 2 ? N.cashA : N.cashB;
      if (hash3(x, y, z + seed) < 0.1) col = N.cashC;
      if (seam && (sideX || sideZ)) col = N.cashD;
      else if (!seam && sideZ && z === hz - 1 - jz1 && ((x + hx) % 4 === 1 || (x + hx) % 4 === 2)) col = N.band;       // paper band on the front
      if (top) col = hash3(x, y, z) < 0.5 ? N.cashTop : '#6cc47a';
      v.set(x, y, z, col);
    }
  }
  return v;
}
export function bundle() { const v = new Vox(); v.box(0, 0, 0, 5, 2, 3, N.cashA); v.box(2, 0, 0, 3, 2, 3, N.band); v.box(0, 2, 0, 5, 2, 3, N.cashC); v.set(0, 1, 0, N.cashD); return v; }
export function bill() { const v = new Vox(); v.box(0, 0, 0, 5, 0, 3, N.cashTop); v.box(1, 0, 1, 4, 0, 2, N.cashC); return v; }

// ---------- stars (wanted level) + flag ----------
export function star(lit) {
  const v = new Vox(); const rows = ['..X..', '..X..', 'XXXXX', '.XXX.', 'XX.XX'];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (rows[r][c] === 'X') v.set(c, 4 - r, 0, lit ? (r < 2 ? N.yellow : N.gold) : '#3a2e80', lit);
  if (lit) v.box(1, 1, -1, 3, 3, -1, N.goldD);
  return v;
}
export function flagVI() {
  const v = new Vox(); v.box(0, 0, 0, 0, 16, 0, '#d8d8e8'); v.set(0, 17, 0, N.gold, true);
  v.box(1, 9, 0, 10, 16, 0, N.hot); v.box(1, 9, 0, 10, 9, 0, N.pinkD); v.box(1, 16, 0, 10, 16, 0, N.yellow, true);
  for (let x = 1; x <= 10; x++) { v.set(x, 15, 0, N.orange, true); }
  const t = pixelText('VI', N.white, true, 0, new Vox()); for (const e of t.vox.m.values()) v.set(e.x + 3, e.y + 10, 0, e.hex, true);
  return v;
}

// ---------- Spider-Man (the $2.5B movie), caricature; face toward +z ----------
const ring = (cells) => { const set = new Set(cells.map(([x, y]) => x * 64 + y)); const out = []; for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) { const k = (x + dx) * 64 + (y + dy); if (!set.has(k)) out.push([x + dx, y + dy]); } return out; };
/** Head: origin = neck pivot. { head, eyes: { open, wide, squint } } */
export function spiderHead() {
  const v = new Vox(); const R = N.red, K = N.ink;
  v.box(-2, -1, -2, 2, 0, 2, N.redD);
  for (let x = -4; x <= 4; x++) for (let y = 1; y <= 10; y++) for (let z = -4; z <= 4; z++) {
    const ax = Math.abs(x); if (ax === 4 && (z === 4 || z === -4)) continue; if (y === 1 && (ax >= 3 || Math.abs(z) === 4)) continue; if (y === 10 && (ax >= 3 || Math.abs(z) >= 3)) continue;
    v.set(x, y, z, hash3(x, y, z) < 0.05 ? '#f04048' : R);
  }
  // a few web lines on the face (z = 4) and sides, kept light so it reads as Spider-Man and not a black-and-red monster
  for (let x = -3; x <= 3; x++) for (let y = 2; y <= 9; y++) { const ax = Math.abs(x); if (!v.has(x, y, 4)) continue;
    if ((x === 0 && (y <= 3 || y >= 8)) || (ax === 3 && y === 3) || (ax === 2 && y === 2) || (ax === 2 && y === 9)) v.set(x, y, 4, K); }
  for (const sx of [-4, 4]) if (v.has(sx, 4, 0)) { v.set(sx, 4, 0, K); v.set(sx, 7, 0, K); }
  const lens = (rows) => { const cells = []; for (const [y, xs] of rows) for (const x of xs) cells.push([x, y]); return cells; };
  const mirror = (c) => c.concat(c.map(([x, y]) => [-x, y]));
  const make = (rows) => { const e = new Vox(); const cells = mirror(lens(rows)); const set = new Set(cells.map(([x, y]) => x * 64 + y));
    for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const k = (x + dx) * 64 + (y + dy); if (!set.has(k) && x + dx !== 0 && v.has(x + dx, y + dy, 4)) e.set(x + dx, y + dy, 4, K); }   // thin black rim (flush with the mask)
    for (const [x, y] of cells) { e.set(x, y, 5, N.white); e.set(x, y, 4, N.white); } return e; };
  const eyes = {
    open: make([[7, [-3, -2, -1]], [6, [-3, -2, -1]], [5, [-2, -1]]]),
    wide: make([[8, [-3, -2, -1]], [7, [-3, -2, -1]], [6, [-3, -2, -1]], [5, [-2, -1]]]),
    squint: make([[6, [-3, -2, -1]], [5, [-2]]]),
  };
  return { head: v, eyes };
}
export function spiderBody() {
  const v = new Vox(), R = N.red, B = N.blue, K = N.ink;
  // torso (hip pivot at origin): chest wide, waist narrow
  for (let y = 0; y <= 8; y++) { const hw = y > 4 ? 4 : 3; for (let x = -hw; x <= hw; x++) for (let z = -2; z <= 2; z++) { const side = Math.abs(x) >= hw - (y > 4 ? 1 : 0) && y < 7; v.set(x, y, z, y <= 1 ? N.blueD : (side && y < 6 ? B : R)); } }
  v.box(-3, -1, -2, 3, 0, 2, N.blueD);                                  // hips
  // black spider on the chest (z = 2 face)
  for (const [x, y] of [[0, 7], [0, 6], [0, 5], [0, 4], [-1, 7], [1, 7], [-2, 8], [2, 8], [-2, 6], [2, 6], [-2, 5], [2, 5], [-2, 3], [2, 3], [-1, 6], [1, 6]]) v.set(x, y, 2, K);
  for (const x of [-2, -1, 0, 1, 2]) v.set(x, 8, 2, hash3(x, 8, 2) < 0.5 ? R : N.redD);
  // web lines on the torso
  for (const y of [2, 4]) for (const x of [-3, 3]) v.set(x, y, 2, K);
  // legs sitting: thighs forward, shins hanging
  const legs = {}; for (const s of [-1, 1]) { const L = new Vox();
    L.box(0, -2, -1, 2, 0, 6, B); L.box(0, -2, 6, 2, -2, 6, N.blueD); L.box(0, -9, 5, 2, -3, 7, B); L.box(0, -9, 5, 2, -8, 7, R); L.box(0, -9, 8, 2, -9, 8, R); // boot with a toe
    for (let z = 0; z <= 6; z += 2) L.set(2, 0, z, K); for (let y = -8; y <= -3; y += 2) L.set(1, y, 7, K);
    legs[s] = L; }
  return { body: v, legL: legs[1], legR: legs[-1] };
}
export function spiderArm() {
  const up = new Vox(), fo = new Vox(); up.box(0, -5, 0, 1, 0, 1, N.red); up.box(0, -5, 0, 1, -4, 1, N.redD); for (let y = -4; y <= 0; y += 2) up.set(1, y, 1, N.ink);
  fo.box(0, -5, 0, 1, 0, 1, N.red); fo.box(0, -7, -1, 2, -5, 2, N.red); for (let y = -4; y <= 0; y += 2) fo.set(0, y, 1, N.ink); fo.set(1, -6, 2, N.ink);
  return { upper: up, fore: fo };
}

// ---------- yellow supercar (+x forward), Lucia + Jason ----------
export function supercar() {
  const v = new Vox(), Y = N.yellow, YD = N.yellowD, K = N.ink;
  const top = (x) => x < -9 ? 6 : x < 2 ? 6 : x < 5 ? 7 : x < 10 ? 5 : 4;                // deck / windshield base / hood
  for (let x = -15; x <= 14; x++) for (let z = -5; z <= 4; z++) { const t = top(x), edge = z === -5 || z === 4;
    const rear = x < -12 ? 1 : 0; const zin = Math.abs(z + 0.5) <= 4.5 - (x > 11 ? 1 : 0) - rear * 0;
    if (!zin) continue; for (let y = 2; y <= t; y++) { let c = Y; if (y === 2) c = K; else if (edge && y === 4) c = N.hot; else if (y === t) c = YD; if (edge && y === 3 && x > -12) c = Y; v.set(x, y, z, c); } }
  // cockpit (open): hollow out seats region, dark interior
  for (let x = -7; x <= 1; x++) for (let z = -3; z <= 2; z++) { for (let y = 5; y <= 7; y++) v.set(x, y, z, null); v.set(x, 4, z, N.purpleD); }
  for (const z of [-3, 2]) for (let x = -7; x <= 0; x++) v.set(x, 5, z, '#4a2a70');       // seat backs/side
  v.box(-7, 5, -3, -6, 7, 2, '#4a2a70');                                                    // seat back
  // windshield (glass ramp) + spoiler + side vents
  for (let z = -4; z <= 3; z++) { v.set(2, 7, z, N.teal, true); v.set(3, 8, z, '#7aeee4'); v.set(2, 8, z, null); }
  v.box(-15, 8, -4, -14, 8, 3, N.hot); v.box(-15, 7, -4, -15, 7, -3, K); v.box(-15, 7, 2, -15, 7, 3, K);
  for (let x = -4; x <= 0; x++) { v.set(x, 4, 4, K); v.set(x, 3, 4, K); }
  // lights + underglow
  for (let z = -4; z <= 3; z += 1) { v.set(-15, 5, z, N.red, true); } v.box(14, 3, -4, 14, 3, -2, '#fff6c8', true); v.box(14, 3, 1, 14, 3, 3, '#fff6c8', true);
  for (let x = -13; x <= 12; x++) for (const z of [-4, 3]) v.set(x, 1, z, N.teal, true);
  v.box(-12, 1, -4, 12, 1, -4, N.teal, true);
  // gold hubcap stripe, racing stripe on the hood
  for (let x = 6; x <= 13; x++) for (const z of [-1, 0]) v.set(x, x < 10 ? 5 : 4, z, N.hot);
  return v;
}
export function wheel() { const v = new Vox(); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const d = x * x + y * y; if (d > 9) continue; v.box(x, y, 0, x, y, 1, d > 5 ? N.ink : (d > 1 ? '#8c93b8' : N.gold)); }  return v; }
/** Passenger head (origin = neck pivot, faces +x): { head } with shades. who: 'lucia' | 'jason' */
export function crewHead(who) {
  const v = new Vox(); const S = N.skin, SD = N.skinD;
  const lucia = who === 'lucia';
  v.box(-1, -1, -1, 0, 0, 0, SD);
  for (let x = -2; x <= 2; x++) for (let y = 1; y <= 5; y++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) === 2 && Math.abs(z) === 2) continue; if (y === 5 && (Math.abs(x) === 2)) continue; v.set(x, y, z, (lucia ? N.skin : N.skinT)); }
  v.box(2, 3, -1, 2, 3, 1, SD);                                                       // nose bump
  v.box(2, 4, -2, 3, 4, 2, N.ink); v.box(2, 4, -2, 2, 4, 2, '#3a3a5a');               // shades
  v.box(2, 2, -1, 2, 2, 1, lucia ? '#d94a6a' : SD);                                   // lips / mouth
  if (lucia) { v.box(-2, 5, -2, 2, 6, 2, N.hair); v.box(-3, 3, -1, -2, 6, 1, N.hair); v.box(-5, 2, 0, -4, 5, 0, N.hair); v.box(-6, 1, 0, -6, 3, 0, N.hairL); v.set(2, 5, 0, N.hair); }   // long dark hair streaming back
  else { v.box(-2, 5, -2, 2, 5, 2, N.hair); v.box(-2, 6, -2, 1, 6, 2, '#2a7a9a'); v.box(2, 6, -2, 3, 6, 2, '#1a5a7a'); v.box(-3, 5, -2, -2, 5, 2, '#2a7a9a'); }   // Jason in a cap
  return v;
}
export function chain() { const v = new Vox(); return v; }

/** Raised scissor door (yellow slab with a window + pink stripe), hinge at its front-top end. */
export function carDoor() { const v = new Vox(); v.box(0, 0, 0, 9, 3, 0, N.yellow); v.box(0, 0, 0, 9, 0, 0, N.yellowD); v.box(1, 2, 0, 6, 3, 0, '#7aeee4'); v.box(0, 1, 0, 9, 1, 0, N.hot); return v; }

/** Pink flamingo on one leg, facing +x. Returns { body, head } (head pivots at the neck base). */
export function flamingo() {
  const v = new Vox(), P = '#ff7ab8', PL = '#ffa6d0', PD = '#e0508e', K = N.ink;
  v.box(0, 0, 0, 0, 9, 0, '#ff9ec8'); v.box(0, 0, 0, 1, 0, 0, '#ff9ec8');                       // leg + foot
  for (let x = -4; x <= 4; x++) for (let y = 10; y <= 14; y++) for (let z = -2; z <= 2; z++) { const d = (x / 4.4) ** 2 + ((y - 12) / 2.8) ** 2 + (z / 2.6) ** 2; if (d <= 1) v.set(x, y, z, y > 12 ? PL : P); }
  for (let x = -7; x <= -4; x++) v.set(x, 12 + Math.round((x + 4) * -0.3), 0, PD);               // tail feathers
  v.box(-6, 11, -1, -5, 11, 1, PD);
  const h = new Vox();
  for (let i = 0; i < 9; i++) h.box(Math.round(Math.sin(i * 0.5) * 1.2), i, 0, Math.round(Math.sin(i * 0.5) * 1.2), i, 0, P);   // S-curved neck
  h.box(1, 9, -1, 3, 10, 1, P); h.box(3, 9, -1, 4, 9, 1, K); h.set(4, 8, 0, K); h.set(2, 10, 1, K);
  return { body: v, head: h };
}
