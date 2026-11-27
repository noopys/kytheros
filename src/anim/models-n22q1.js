// Nov 22 Q1 (Trump memecoin dinner) voxel models. Imports the shared kit read-only.
// Affectionate Trump caricature (big swept blond hair, orange tan with pale goggle eyes, pout, navy suit, long red tie),
// hopping crypto wallets with a gold memecoin sticking out, a white-columned golf clubhouse with a glowing door,
// red carpet, gold stanchions with velvet rope, putting green with flag. All sizes in voxels.
import { Vox, hash3 } from './voxel.js';
import { P } from './models.js';

export const M = {
  skin: '#f39a52', skinD: '#d97c38', skinL: '#f8b272', pale: '#fbd7a8', blush: '#f08a60',
  hair: '#f5cf6a', hairL: '#fff0b6', hairD: '#d9a43e', brow: '#d2a04a',
  lip: '#cf6a52', lipD: '#a24a3a', teeth: '#fbf7ee', ink: '#17122b', white: '#ffffff',
  suit: '#1f2a5c', suitD: '#161f48', suitL: '#2d3b78', pants: '#1a2350', shoe: '#14101e', shirt: '#f6f3ea',
  tie: '#e2302a', tieD: '#a51d18', tieL: '#f25a48',
  gold: '#ffc21a', goldD: '#c98a0e', goldL: '#ffe17a',
  red: '#c8263a', redD: '#8e1a2a', redL: '#e04a56',
  marble: '#f3ecdc', marbleD: '#ddd2ba', marbleS: '#c9bc9e',
  grass: '#4fb53a', grassD: '#3e9a2e', grassL: '#6ccc4a', green: '#7ad85a', greenD: '#5cbc44', earth: '#5a3a2a', earthD: '#432a1e',
  win: '#ffd98a', winL: '#fff1c8', door: '#ffcf5a',
  wal: [['#7a4527', '#5a3019', '#9c6038'], ['#2b2433', '#1b1622', '#433a50'], ['#a8683a', '#7e4a24', '#c88a54'], ['#5a2a3a', '#3e1a28', '#7a3e52']],
};

const face = (cells) => { const e = new Vox(); for (const [x, y, c, z = 5] of cells) e.set(x, y, z, c); return e; };

/** Trump head. Origin = neck pivot, face toward +z (face plane z = 5, nose z = 6). Hair is its own part so it can bounce.
 * Returns { head, hair, eyes: { open, squint, wide }, mouth: { pout, o, grin } }. */
export function trumpHead() {
  const v = new Vox(), S = M.skin, SD = M.skinD, SL = M.skinL;
  v.box(-2, -1, -2, 2, 0, 1, SD);                                                       // neck
  // skull: 11 wide (x -5..5), y 1..12, z -4..5; broad jaw, rounded corners
  for (let x = -5; x <= 5; x++) for (let y = 1; y <= 12; y++) for (let z = -4; z <= 5; z++) {
    const ax = Math.abs(x);
    if (ax === 5 && (z === 5 || z === -4)) continue;
    if (y === 1 && (ax >= 4 || z === 5 && ax >= 3)) continue;                            // jaw taper
    if (y === 12 && (ax === 5 || z === 5 || z === -4)) continue;
    v.set(x, y, z, (hash3(x, y, z) < 0.05) ? SL : S);
  }
  // jowls + chin shading, a hint of double chin
  v.box(-3, 1, 5, 3, 1, 5, SD); v.set(-4, 2, 5, SD); v.set(4, 2, 5, SD); v.box(-2, 0, 3, 2, 0, 4, SD);
  for (const s of [-1, 1]) { v.set(5 * s, 2, 4, SD); v.set(5 * s, 3, 4, S); }
  // ears
  for (const s of [-1, 1]) { v.box(6 * s, 5, -1, 6 * s, 8, 1, S); v.set(6 * s, 6, 0, SD); v.set(6 * s, 7, 0, SD); }
  // pale "goggle" skin round the eyes + forehead
  for (const s of [-1, 1]) for (let x = 1; x <= 4; x++) for (let y = 5; y <= 8; y++) v.set(x * s, y, 5, M.pale);
  v.box(-4, 9, 5, 4, 10, 5, SL);
  // cheeks
  for (const s of [-1, 1]) { v.set(4 * s, 4, 5, M.blush); }
  // brows: blond, low and angled (furrowed toward the middle)
  for (const s of [-1, 1]) { v.set(4 * s, 8, 6, M.brow); v.set(3 * s, 8, 6, M.brow); v.set(2 * s, 8, 6, M.hairD); v.set(1 * s, 7, 6, M.hairD); }
  // nose: broad, slightly bulbous
  v.box(0, 4, 6, 0, 6, 6, S); v.box(-1, 4, 6, 1, 4, 6, SD); v.set(0, 5, 7, SL); v.set(0, 4, 7, SD);
  // face holes (eyes + mouth) filled by the swappable parts
  for (const s of [-1, 1]) for (const x of [2, 3]) for (const y of [5, 6]) v.set(x * s, y, 5, null);
  for (let x = -2; x <= 2; x++) for (const y of [2, 3]) v.set(x, y, 5, null);
  const I = M.ink, W = M.white, PA = M.pale, L = M.lip, LD = M.lipD;
  const both = (f) => [...f(-1), ...f(1)];
  const eyes = {
    open: face(both((s) => [[2 * s, 6, I], [3 * s, 6, I], [2 * s, 5, PA], [3 * s, 5, PA]])),            // the narrow squint
    squint: face(both((s) => [[2 * s, 6, PA], [3 * s, 6, PA], [2 * s, 5, '#9a5a34'], [3 * s, 5, '#9a5a34']])),   // happy closed squint
    wide: face(both((s) => [[2 * s, 6, I], [3 * s, 6, W], [2 * s, 5, I], [3 * s, 5, W]])),
  };
  const mouth = {
    pout: face([[-2, 3, S], [-1, 3, L], [0, 3, L], [1, 3, L], [2, 3, S], [-2, 2, S], [-1, 2, LD], [0, 2, LD], [1, 2, LD], [2, 2, S], [0, 3, L, 6], [0, 2, LD, 6], [-1, 2, L, 6], [1, 2, L, 6]]),
    o: face([[-2, 3, S], [-1, 3, L], [0, 3, L], [1, 3, L], [2, 3, S], [-2, 2, S], [-1, 2, L], [0, 2, I], [1, 2, L], [2, 2, S], [0, 1, L, 5]]),
    grin: face([[-2, 3, L], [-1, 3, M.teeth], [0, 3, M.teeth], [1, 3, M.teeth], [2, 3, L], [-2, 2, LD], [-1, 2, L], [0, 2, L], [1, 2, L], [2, 2, LD]]),
  };

  // ---- the hair: a smooth blond helmet swept back on the sides, a tall wave over the brow that rises on his right
  // (viewer's left) and sweeps down across to his left temple. Shading by height (light on top, darker underneath),
  // and a few comb lines on top that show the sweep.
  const h = new Vox(), H = M.hair, HL = M.hairL, HD = M.hairD, HDD = '#b8862f';
  const sh = (x, y, z, top) => { if (top) return ((x - z + 40) % 4 === 0) ? H : HL; return y <= 9 ? HD : y >= 13 ? H : (hash3(x, y, z) < 0.1 ? HL : H); };
  for (let x = -6; x <= 6; x++) for (let y = 4; y <= 14; y++) for (let z = -5; z <= 4; z++) {
    const ax = Math.abs(x);
    const inSkull = ax <= 5 && y <= 12 && z >= -4 && z <= 5;
    if (inSkull) continue;
    if (y === 14 && (ax >= 6 || z <= -5 || (ax === 5 && (z === 4 || z === -4)))) continue;
    if (ax === 6 && (y < 8 || y > 13 || z > 2 || (y === 13 && (z <= -5 || z >= 2)))) continue;
    if (z === -5 && (y < 4 || (ax === 6 && y < 9))) continue;
    if (y < 8 && z > -5) continue;
    h.set(x, y, z, sh(x, y, z, y === 14));
  }
  for (const s2 of [-1, 1]) for (let y = 9; y <= 11; y++) for (let z = -4; z <= 0; z++) h.set(7 * s2, y, z, y === 9 ? HD : H);   // the side puff behind the ears
  for (let x = -5; x <= 5; x++) h.set(x, 3, -5, HDD);
  // the wave (front, z 5..7)
  for (let x = -6; x <= 6; x++) {
    const top = x <= -1 ? 16 : x <= 2 ? 15 : x <= 4 ? 14 : 13;
    const bot = x <= -3 ? 12 : x <= 1 ? 11 : x <= 4 ? 10 : 9;
    for (let y = bot; y <= top; y++) for (const z of [5, 6]) { if (Math.abs(x) === 6 && z === 6) continue; h.set(x, y, z, y === top ? HL : y === bot ? HD : H); }
    if (Math.abs(x) <= 5) { h.set(x, top - 1, 7, HL); h.set(x, top - 2, 7, x <= 0 ? H : HD); }      // the lip of the wave overhangs the brow
    for (let y = 14; y <= top; y++) for (let z = 1; z <= 4; z++) if (Math.abs(x) <= 5 && y > 14 - (4 - z) * 0) h.set(x, y, z, y === top ? HL : H);   // the wave's volume runs back over the top
  }
  for (let x = -5; x <= 0; x++) h.set(x, 17, 6, x === -5 || x === 0 ? null : HL);                  // crest
  for (let x = -6; x <= -1; x++) h.set(x, 16, 7, null);
  return { head: v, hair: h, eyes, mouth };
}

/** Trump body. Origin = neck pivot (head sits on top). Torso y -15..-1, legs to y -23 (shoe soles).
 * Returns { body, upper, fore } where upper/fore are one arm's parts (pivot = shoulder / elbow, hanging down -y, thumb +z). */
export function trumpBody() {
  const v = new Vox(), S = M.suit, SD = M.suitD, SL = M.suitL;
  for (let x = -7; x <= 7; x++) for (let y = -15; y <= -1; y++) for (let z = -3; z <= 3; z++) {
    const ax = Math.abs(x); if (y === -1 && (ax >= 6 || Math.abs(z) === 3)) continue; if (y === -2 && ax === 7 && Math.abs(z) === 3) continue;
    v.set(x, y, z, S);
  }
  for (let x = -5; x <= 5; x++) for (let y = -13; y <= -6; y++) v.set(x, y, 4, S);        // a bit of belly
  for (let x = -3; x <= 3; x++) for (let y = -12; y <= -7; y++) v.set(x, y, 5, S);
  // shirt V + collar
  for (let y = -6; y <= -1; y++) { const w = Math.floor((y + 7) / 2); for (let x = -w; x <= w; x++) v.set(x, y, y >= -5 ? 4 : 5, M.shirt); }
  v.set(-2, -1, 4, M.shirt); v.set(2, -1, 4, M.shirt);
  // lapels
  for (let y = -9; y <= -2; y++) { const w = Math.floor((y + 9) / 2) + 1; for (const s of [-1, 1]) { const x = s * (w + 1); if (Math.abs(x) <= 6) v.set(x, y, y >= -5 ? 4 : 5, SL); } }
  // the long red tie: knot at the collar, hangs past the jacket to the belt line and beyond
  const front = (y) => (y <= -6 && y >= -13 ? 6 : y <= -5 ? 5 : 5);
  v.box(-1, -2, 5, 1, -2, 5, M.tieD); v.set(0, -3, 5, M.tie);
  for (let y = -17; y <= -3; y++) { const z = y >= -5 ? 5 : y >= -13 ? (y >= -12 && y <= -7 ? 6 : 5) : 5; const zz = y < -13 ? 5 : z;
    const w = y <= -5 ? 1 : 0; for (let x = -w; x <= w; x++) v.set(x, y, zz + (y >= -12 && y <= -7 ? 0 : 0), x === 1 ? M.tieD : (y % 3 === 0 && x === -1 ? M.tieL : M.tie)); }
  v.set(0, -18, 5, M.tieD); v.box(-1, -17, 5, 1, -17, 5, M.tieD);
  // flag pin on his left lapel (+x)
  v.set(4, -4, 5, M.red); v.set(5, -4, 5, M.white); v.set(4, -3, 5, '#3a5bd8'); v.set(5, -3, 5, M.red);
  // buttons + hem
  for (const y of [-10, -13]) v.set(2, y, 6, SD);
  for (let x = -7; x <= 7; x++) v.set(x, -15, 4, SD);
  for (let x = -6; x <= 6; x++) for (let z = -3; z <= 4; z++) v.set(x, -15, z, (z === 4) ? SD : S);
  // legs + shoes
  for (const s of [-1, 1]) {
    v.box(s * 1, -22, -2, s * 5, -16, 2, M.pants); v.box(s * 1, -22, 2, s * 1, -16, 2, M.suitD);
    v.box(s * 1, -24, -2, s * 5, -23, 4, M.shoe); v.box(s * 2, -23, 4, s * 4, -23, 4, '#2a2238');
  }
  // arm parts
  const upper = new Vox(); upper.box(-1, -7, -2, 2, 0, 1, S); upper.box(-1, -7, 2, 2, -1, 2, SL); upper.set(-1, 0, -2, null); upper.set(2, 0, 1, null);
  const fore = new Vox(); fore.box(-1, -5, -2, 2, 0, 1, S); fore.box(-1, -6, -2, 2, -6, 1, M.shirt);
  fore.box(-1, -9, -1, 1, -7, 1, M.skin); fore.box(-1, -9, -1, -1, -7, 1, M.skinD); fore.box(0, -9, 2, 0, -8, 4, M.skin); fore.set(0, -8, 4, M.skinL); fore.set(0, -9, 4, M.skinD);   // fist + thumb (+z)
  return { body: v, upper, fore };
}

/** Crypto wallet that hops: a leather bifold (x -5..5, y 0..5, z -1..1) with a banknote and a gold memecoin sticking out. */
export function wallet(k = 0) {
  const [c, cd, cl] = M.wal[k % M.wal.length]; const v = new Vox();
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -1; z <= 1; z++) {
    if ((Math.abs(x) === 5) && (y === 0 || y === 5)) continue;
    v.set(x, y, z, hash3(x, y, z + k) < 0.12 ? cl : c);
  }
  for (let x = -4; x <= 4; x++) v.set(x, 5, 0, '#1a1018');                               // the opening (dark slot)
  for (let x = -4; x <= 4; x += 2) { v.set(x, 1, 2, cl); }                                // stitching
  for (let y = 1; y <= 4; y++) v.set(0, y, 2, cd);                                         // the fold
  v.set(-5, 2, 2, cd); v.set(5, 2, 2, cd);
  // flap tab with a gold snap
  for (let x = 2; x <= 5; x++) { v.set(x, 4, 2, cd); v.set(x, 3, 2, cd); } v.set(3, 3, 3, M.gold);
  // a green banknote sticking out on the left
  for (let x = -4; x <= -1; x++) for (let y = 5; y <= 7; y++) v.set(x, y, 0, (y === 7 || x === -4) ? '#3f9a4a' : '#6cc06a');
  v.set(-2, 6, 1, '#2f7a3a');
  // the memecoin: a gold disc (r 2.6) in the slot on the right, mostly sticking out
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const r2 = x * x + y * y; if (r2 > 7) continue;
    v.set(x + 2, y + 8, 0, r2 > 3 ? M.goldD : M.gold); }
  for (const [x, y] of [[1, 9], [2, 9], [3, 9], [2, 10], [1, 8]]) v.set(x, y, 1, M.goldL);   // tiny blond swoop on the coin
  return v;
}

/** Ground slab: lawn with mowing stripes, red carpet along +x (z0..z1), earth sides. Top at y = 0. */
export function ground(x0, x1, z0, z1, carpet) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const onCarpet = carpet && z >= carpet.z0 && z <= carpet.z1 && x <= carpet.x1;
    const edge = carpet && (z === carpet.z0 - 1 || z === carpet.z1 + 1) && x <= carpet.x1 + 1;
    const stripe = Math.floor((x - z * 0.0) / 6) % 2 === 0;
    let c = stripe ? M.grass : M.grassD; if (hash3(x, 7, z) < 0.07) c = M.grassL;
    if (onCarpet) c = hash3(x, 1, z) < 0.12 ? M.redL : (z === carpet.z0 || z === carpet.z1) ? M.redD : M.red;
    if (edge) c = (x & 1) ? M.gold : M.goldD;
    v.set(x, 0, z, c);
    for (let y = -4; y <= -1; y++) if (x === x0 || x === x1 || z === z0 || z === z1) v.set(x, y, z, y === -1 ? (stripe ? M.grassD : '#358a28') : (hash3(x, y, z) < 0.25 ? M.earthD : M.earth));
  }
  return v;
}

/** Gold stanchions every `step` along x at z, with a sagging red velvet rope. */
export function ropeLine(x0, x1, step, z) {
  const v = new Vox(); const posts = [];
  for (let x = x0; x <= x1; x += step) posts.push(x);
  for (const x of posts) { v.box(x - 1, 1, z - 1, x + 1, 1, z + 1, M.goldD); v.box(x, 2, z, x, 6, z, M.gold); v.set(x, 7, z, M.goldL); v.set(x, 6, z, M.goldD); }
  for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1];
    for (let x = a + 1; x < b; x++) { const k = (x - a) / (b - a); const y = Math.round(5.5 - 2.4 * 4 * k * (1 - k)); v.set(x, y, z, (x & 1) ? M.red : M.redD); } }
  return v;
}

/** Golf clubhouse facade (white columns, gold trim, warm windows, glowing double door). Origin = ground centre of the facade
 * front (z = 0 is the column front). Width 2*hw. Door centred at x = 0, opening x -3..3, y 3..12. Steps run to z = +5.
 * Returns { vox, doorL, doorR } (door leaves hinge at x = -3 / +3). */
export function clubhouse(hw = 18) {
  const v = new Vox(), Mb = M.marble, MD = M.marbleD, MS = M.marbleS;
  const wall = (x, y, z) => (hash3(x, y, z) < 0.12 ? MD : Mb);
  // back wall
  for (let x = -hw; x <= hw; x++) for (let y = 3; y <= 21; y++) for (let z = -9; z <= -7; z++) v.set(x, y, z, wall(x, y, z));
  // plinth + steps
  for (let x = -hw - 1; x <= hw + 1; x++) for (let z = -9; z <= 1; z++) for (let y = 1; y <= 2; y++) v.set(x, y, z, y === 2 ? MD : MS);
  for (const [y, z1, w] of [[1, 6, 7], [2, 4, 6]]) for (let x = -w; x <= w; x++) for (let z = 2; z <= z1; z++) v.set(x, y, z, (z === z1) ? MD : Mb);
  // windows between columns: tall, arched, warm glow
  const winX = [-15, -9, 9, 15];
  for (const wx of winX) for (let x = wx - 1; x <= wx + 1; x++) for (let y = 6; y <= 15; y++) { if (y === 15 && x !== wx) continue; v.set(x, y, -6, (y === 11) ? M.goldD : (x === wx && y > 6 && y < 15) ? M.gold : M.win, (y !== 11) && !(x === wx)); }
  for (const wx of winX) { for (let x = wx - 2; x <= wx + 2; x++) v.set(x, 5, -6, MS); }
  // door: glowing interior, gold frame
  for (let x = -3; x <= 3; x++) for (let y = 3; y <= 13; y++) v.set(x, y, -7, (y === 13 && Math.abs(x) === 3) ? M.goldD : M.door, true);
  for (let x = -2; x <= 2; x++) for (let y = 4; y <= 12; y++) v.set(x, y, -8, M.winL, true);
  for (let y = 3; y <= 14; y++) { v.set(-4, y, -6, M.gold); v.set(4, y, -6, M.gold); } for (let x = -4; x <= 4; x++) v.set(x, 14, -6, M.gold);
  v.set(0, 15, -6, M.goldL); v.set(-1, 15, -6, M.gold); v.set(1, 15, -6, M.gold);
  // columns: 2x2 shafts with a base and capital
  const colX = [-18, -12, -6, 6, 12, 18].filter((x) => Math.abs(x) <= hw);
  for (const cx of colX) { for (let y = 3; y <= 18; y++) for (let x = cx - 1; x <= cx; x++) for (let z = -1; z <= 0; z++) v.set(x, y, z, (x === cx - 1 && z === 0 && y % 2) ? Mb : (x === cx ? MD : Mb));
    v.box(cx - 2, 3, -2, cx + 1, 3, 1, MS); v.box(cx - 2, 18, -2, cx + 1, 18, 1, M.goldD); }
  // entablature with a gold band, cornice
  for (let x = -hw - 1; x <= hw + 1; x++) for (let z = -8; z <= 1; z++) { v.set(x, 19, z, Mb); v.set(x, 20, z, z === 1 ? M.gold : Mb); v.set(x, 21, z, z >= 0 ? MD : Mb); }
  for (let x = -hw - 2; x <= hw + 2; x++) v.set(x, 22, 2, MS), v.set(x, 22, 1, Mb);
  for (let x = -hw; x <= hw; x++) for (let z = -8; z <= 0; z++) v.set(x, 22, z, Mb);
  // pediment (triangle) with a gold memecoin medallion
  for (let y = 23; y <= 30; y++) { const w = Math.round((30 - y) * hw / 8); for (let x = -w; x <= w; x++) for (let z = -6; z <= 0; z++) v.set(x, y, z, (z === 0 && Math.abs(x) >= w - 1) ? MS : wall(x, y, z)); }
  for (let x = -4; x <= 4; x++) for (let y = 23; y <= 29; y++) { const dx = x, dy = y - 26; const r2 = dx * dx + dy * dy; if (r2 > 10) continue; v.set(x, y, 1, r2 > 5 ? M.goldD : M.gold, r2 <= 5); }
  for (const [x, y] of [[-1, 27], [0, 27], [1, 27], [0, 28], [-1, 26]]) v.set(x, y, 2, M.goldL, true);
  // rooftop lanterns
  for (const x of [-hw, hw]) { v.set(x, 23, 0, M.goldD); v.set(x, 24, 0, M.lampGlow || M.win, true); v.set(x, 25, 0, M.goldD); }
  const doorLeaf = (s) => { const d = new Vox(); for (let x = 0; x <= 2; x++) for (let y = 0; y <= 9; y++) d.set(s * x, y, 0, (y === 0 || y === 9 || x === 2) ? M.goldD : (y % 4 === 2 && x === 1) ? M.gold : '#f7f0e0'); d.set(s * 2, 5, 1, M.gold); return d; };
  return { vox: v, doorL: doorLeaf(1), doorR: doorLeaf(-1) };
}

/** Putting green patch (y 1) with a cup, white pin and a red flag (flag returned separately so it can wave). */
export function puttingGreen(r = 7) {
  const v = new Vox();
  for (let x = -r - 2; x <= r + 2; x++) for (let z = -r; z <= r; z++) { const d = (x / (r + 2)) ** 2 + (z / r) ** 2; if (d > 1) continue; v.set(x, 1, z, d > 0.75 ? M.greenD : (hash3(x, 3, z) < 0.1 ? '#8fe070' : M.green)); }
  v.set(2, 1, 0, '#10301a'); v.box(2, 2, 0, 2, 15, 0, M.white);
  const flag = new Vox(); for (let x = 1; x <= 6; x++) { const hgt = Math.round(3.5 - x * 0.45); for (let y = -hgt; y <= hgt; y++) flag.set(x, y, 0, (x + y) % 4 === 0 ? '#ff5a4a' : '#e83a30'); }
  return { vox: v, flag, pin: [2, 13.5, 0] };
}

/** A little golf ball on a tee. */
export function golfBall() { const v = new Vox(); v.set(0, 1, 0, '#e8c070'); v.box(0, 2, 0, 1, 3, 1, '#f8f8f4'); v.set(1, 3, 1, '#d8dce8'); return v; }

/** Big flat medallion coin (radius r) in the xy plane, thickness 2, for the spinning sign. */
export function bigCoin(r = 5) {
  const v = new Vox();
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d2 = x * x + y * y; if (d2 > r * r + r * 0.6) continue; const rim = d2 > (r - 1.4) ** 2;
    for (const z of [0, 1]) v.set(x, y, z, rim ? M.goldD : (hash3(x, y, z) < 0.2 ? M.goldL : M.gold)); }
  // embossed swoop of blond hair + a tiny face profile on both faces
  for (const z of [-1, 2]) { for (const [x, y] of [[-2, 2], [-1, 2], [0, 2], [1, 2], [1, 3], [-1, 3], [0, 3], [2, 1], [-2, 1]]) v.set(x, y, z, M.goldL);
    for (const [x, y] of [[-1, 0], [0, 0], [1, 0], [-1, -1], [0, -1], [1, -1], [0, -2]]) v.set(x, y, z, M.goldD); }
  return v;
}

/** Golf cart (front toward -x): white body, tan seat, canopy on four posts, black wheels. Bottom y 0. */
export function golfCart() {
  const v = new Vox(), Wt = '#f4f2ea', WD = '#d8d4c6', T = '#c8a070', K = '#1c1826', G = '#9aa0b4';
  for (const [x, z] of [[-4, -3], [-4, 3], [4, -3], [4, 3]]) { v.box(x - 1, 0, z, x + 1, 2, z, K); v.set(x, 1, z + Math.sign(z), G); }
  v.box(-6, 2, -3, 6, 3, 3, Wt); v.box(-6, 2, -3, -6, 5, 3, Wt); v.box(-7, 2, -2, -7, 3, 2, WD); v.set(-7, 3, -2, '#ffe9a0', true); v.set(-7, 3, 2, '#ffe9a0', true);
  v.box(-1, 4, -3, 4, 4, 3, T); v.box(3, 5, -3, 4, 7, 3, T);                                // seat + backrest
  v.box(5, 4, -3, 6, 6, 3, WD); v.box(5, 7, -2, 6, 7, 2, '#3a3448');                          // rear + bag rack
  v.set(-3, 5, 0, K); v.set(-3, 6, 0, K); v.box(-3, 7, -1, -3, 7, 1, K);                      // steering wheel
  for (const [x, z] of [[-5, -3], [-5, 3], [5, -3], [5, 3]]) v.box(x, 4, z, x, 11, z, G);
  v.box(-6, 12, -4, 6, 12, 4, Wt); v.box(-5, 13, -3, 5, 13, 3, WD);                           // canopy
  return v;
}

/** Small gold lantern on a post (glowing). */
export function lantern() { const v = new Vox(); v.box(0, 1, 0, 0, 5, 0, M.goldD); v.box(-1, 6, -1, 1, 6, 1, M.goldD); v.set(0, 7, 0, M.win, true); v.box(-1, 8, -1, 1, 8, 1, M.gold); v.set(0, 9, 0, M.goldL); return v; }

/** Stackable memecoin lying flat (xz plane): radius r, one voxel thick (y 0), rim in a darker gold with a little
 * per-coin shade variation so a stack reads as separate coins, embossed blond swoop on top. Variant k changes the shade. */
export function stackCoin(r = 3, k = 0) {
  const v = new Vox(); const rims = [M.goldD, '#d99a12', '#b97c0a'];
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d2 = x * x + z * z; if (d2 > r * r + r * 0.5) continue;
    const rim = d2 > (r - 1.2) ** 2; v.set(x, 0, z, rim ? rims[(k + (hash3(x, k, z) < 0.25 ? 1 : 0)) % rims.length] : (hash3(x, z, k) < 0.18 ? M.goldL : M.gold)); }
  for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [1, 0]]) v.set(x, 0, z, M.goldL);   // swoop of blond hair on the face (flush, so coins stack flat)
  return v;
}
