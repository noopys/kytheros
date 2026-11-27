// Nov 23 Q3 (Alaska Purchase) voxel models. Imports the shared kit read-only.
// Alaska relief map (real outline, baked from Natural Earth via us-atlas as a 98x65 height grid), William Seward and Baron
// Stoeckl caricatures, gold coin, money bag, US + Russian flags, easel, checker floor. All sizes in voxels.
import { Vox, hash3 } from './voxel.js';
import { P } from './models.js';

export const C = {
  ink: '#17122b', white: '#ffffff', gold: '#ffc21a', goldD: '#c98a0e', goldL: '#ffe17a', goldLL: '#fff3b0',
  sea: '#2f78b0', seaD: '#265f94', seaL: '#4a93c8', wood: '#7a4726', woodD: '#4f2c14', woodL: '#a8703c',
  skinS: '#f1c19d', skinSD: '#d79f7c', skinSL: '#f8d6b8', skinR: '#f2ab88', skinRD: '#d9826a', blush: '#e8806a',
  hairW: '#f2f2f6', hairWD: '#c0c3d2', hairWDD: '#9a9db0',
  coat: '#26262f', coatD: '#1a1a22', coatL: '#3a3a48', shirt: '#f4f2ea', vest: '#8f93a2', trou: '#5d6272', shoe: '#14101e',
  green: '#1f6a42', greenD: '#164f31', greenL: '#2f8a5a', red: '#c8263a', redD: '#8e1a2a', redL: '#e04a56', blue: '#2a5fc8', blueL: '#4a82e8',
  fur: '#9a9aa6', furD: '#72727e', furL: '#bcbcc8', stache: '#8f7a5e', stacheD: '#6e5a42', stacheL: '#b09878',
  paper: '#efe3c2', paperD: '#d9c89e',
};
export { P };

// ---------------------------------------------------------------- Alaska relief map
// baked height grid: '.' sea, '~' river/lake, digit 1-9 = spruce forest height, A-I tundra, a-i glacier, J-R maritime grass
const AK_W = 98, AK_H = 65;
const AK = [
  ".............................................AB",
  "..........................................A.BBABB.B",
  ".........................................BBABBBAAAB",
  "......................................ABBBBBBBBBBBBBABABA.A...BA",
  "......................................BABBBBAAABBBBBBABBBBBBBBBBBB",
  ".....................................BBBAABBBAABAABBBAAABABBBBBBBB",
  ".....................................BABBBBABBBBBABBBBABBBBBBBBBBB",
  ".................................AABBBBBBBBCBBBBBBBBBBBBBBBBBBBBBBB",
  "................................ABABCDDDDDDEBBBBBBBBBBBBBBBBBBBBGFF",
  "................................AABBDEEEFFFFBBBBBBBBBBBEFFFFHGFFFED",
  ".................................ABBFFGGFGFGGFGFFGGGFGEGFFGGGGEEEDC",
  "..................................BCFFFGFEFFFFGGGGHGGFGFFGEFEEDCCBB",
  "...................................CEEFEEFEDEEFEFEFEFGFFFFEDCCBBBB12",
  "...................................DEDDCCDDCDCCDDDDDEDDDDCCC22222222",
  "...................................CCBBBB2222~~223232232322222212122",
  ".....................................AAB2112122~~2122222221222222221",
  "................................BCB..BBB12122222~~222122212222~21222",
  "..............................ABBAB...BB212222112~~22212222~~~~~~1221",
  "............................BBBBBBBACCBB2221112212~~2222~~~~22222~~22",
  "............................BBBBABBBEECBBBBBAB22222~~~~~~2222222211~~",
  "..............................ABBBBACDDBBABBBA21~~~~~1122222212212222",
  ".............................BBBBAABBCEBBBAAB~~~~21111212222222121222",
  "..............................BBBABBBBCBBBBB~B222122221122222121222222",
  "..............................ABBBBAAABAABA~BA222222222222221221122221",
  "....................B..............A.BBBBA~AAB122222222221122222221222",
  "....................BBB...............BBBA~BBA222212222222233333322121",
  "......................BAA.............BAB~ABBB121222223444445655553322",
  ".......................BB.............BB~BBBBB2122122456677768786665222",
  "................................A..BBABA~BBBAB212222367878iiiiiihhii422",
  "...............................ABBBABBB~AAABBB22221347hihhhiiiiiiiii522",
  "..............................BB~BBABB~BBBBBBD2222257ihii7i777767hii442",
  "..............................AB~~~~~~BBBBBBDD322~467h777666454666i7764",
  ".............................BBAABBBBBBBABCDEE4~~~6iih544333333334hih763",
  "............................1122212BBBBBBDDEDD~2257ih74322222222136iihh5",
  "............................1122222222223456442226ih7422222111222266hiih",
  "............................222122222223455442215hih532222322222223457hi",
  ".............................12222221224555321125ii64222~2554444433234ei",
  ".............................12222122~45543221137h75212.226665656764224fg..g",
  ".........................211.212222~~~55532112246i531.222255..6777762224fihh.....222",
  ".........................222..222122245432222125h75211143234..45654522224fghhh...5212",
  "..........................12..122222245421222227i742..25522222.....3....23.eghi..54322",
  "...............................2..2223422221124hi631.22353222...............4667i6643222",
  "..................................221221222222~~i62..2214......................5656754222",
  "..................................222122222532~~64...122........................4456654321",
  "..................................2112122227542~4....22...........................356765321",
  "..................................12.22222KMOONMLK.................................355574422",
  ".......................................1.JJKMNONLKK.................................245756442",
  ".......................................1..KKKKMON..K................................1233676543222",
  "..........................................KKKJKLN.MKK................................223566775422",
  "..........................................KKKKKJ..NK...................................22355776521",
  ".........................................JKKKK..MMLJJ....................................234667622",
  "........................................1KKKK..MNLKK.......................................2345522",
  "........................................1JKM....KJK.......................................21223322",
  "......................................122LN.....KK..........................................212",
  ".....................................KKM4M......K",
  "....................................KKMNM",
  "................................KJJKKKLK",
  "...............................KKKLMJ",
  "............................KKLNONLMK",
  "..........................LNNMMML.JJJJ",
  "........................M.MMLL.......K",
  "....................MNMMLK....J",
  "L................MMMLLK",
  "LLLLL........KK.MMLKKK",
  "...JJKJKJ.J.KJK.KJ"
];
const ALPH = { a: '123456789', b: 'ABCDEFGHI', c: 'abcdefghi', d: 'JKLMNOPQR' };
const decode = (ch) => { if (ch === '~') return { b: 'r', h: 1 }; for (const b of 'abcd') { const i = ALPH[b].indexOf(ch); if (i >= 0) return { b, h: i + 1 }; } return null; };
const LAND = {   // [low, mid, rock] top colours per biome (height decides)
  a: ['#3f9a4a', '#2f7d3f', '#276a35'], b: ['#b9b46a', '#a09e5a', '#8f8c58'], c: ['#cfe8fb', '#cfe8fb', '#cfe8fb'], d: ['#62bd6c', '#4aa05a', '#3d8a4e'],
};
/** Alaska plaque: sea slab with a gold-brown frame; land is extruded toward +z (the viewer) by elevation. Origin = plaque centre. */
export function alaskaMap() {
  const v = new Vox(); const W = AK_W, H = AK_H, B = 4;
  const x0 = -Math.floor(W / 2), y0 = -Math.floor(H / 2);
  // sea (z -1..0) with a faint wave pattern
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + i, y = y0 + (H - 1 - j);
    const w = (i + 2 * j) % 9 === 0 && hash3(i, j, 9) < 0.35;
    for (const z of [-1, 0]) v.set(x, y, z, z === 0 && w ? C.seaL : (hash3(i, j, z) < 0.08 ? C.seaD : C.sea)); }
  // land
  const hOf = (i, j) => { const ch = AK[j]?.[i]; if (!ch || ch === '.') return null; return decode(ch); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const d = hOf(i, j); if (!d) continue; const x = x0 + i, y = y0 + (H - 1 - j);
    if (d.b === 'r') { v.set(x, y, 0, '#58b4f2'); v.set(x, y, -1, '#2f7fc0'); continue; }
    const zt = Math.max(1, Math.round(d.h * 0.85) + (d.h > 1 ? 0 : 0)); const pal = LAND[d.b];
    const nm = hash3(i, j, 5);
    for (let z = -1; z <= zt; z++) { let col;
      if (z < zt) col = d.h >= 5 ? '#6e7488' : (d.b === 'b' ? '#7d7a4e' : '#1f5a30');
      else if (d.b === 'c') col = nm < 0.25 ? '#ffffff' : '#cfe8fb';
      else if (d.h >= 8) col = '#ffffff';
      else if (d.h >= 7) col = nm < 0.55 ? '#f4f8ff' : '#aab0c6';
      else if (d.h >= 6) col = nm < 0.3 ? '#f4f8ff' : '#8e94aa';
      else if (d.h >= 5) col = nm < 0.5 ? '#8e94aa' : pal[2];
      else col = d.h <= 2 ? (nm < 0.2 ? pal[2] : pal[0]) : (nm < 0.3 ? pal[0] : pal[1]);
      v.set(x, y, z, col); } }
  // frame: wood border with gold corner studs and an inner dark rim
  const fx0 = x0 - B, fx1 = x0 + W - 1 + B, fy0 = y0 - B, fy1 = y0 + H - 1 + B;
  for (let x = fx0; x <= fx1; x++) for (let y = fy0; y <= fy1; y++) { const inner = x >= x0 && x < x0 + W && y >= y0 && y < y0 + H; if (inner) continue;
    const ring = Math.min(x - fx0, fx1 - x, y - fy0, fy1 - y); const base = ring === 0 ? C.woodD : ring === B - 1 ? '#c98a0e' : ring === 1 ? C.woodL : (hash3(x, y, 2) < 0.2 ? C.woodL : C.wood);
    for (const z of [-2, -1, 0, 1, 2, 3]) v.set(x, y, z, z === 3 && ring < B - 1 ? (ring === 0 ? C.woodL : C.wood) : base); }
  for (const [x, y] of [[fx0 + 1, fy0 + 1], [fx1 - 1, fy0 + 1], [fx0 + 1, fy1 - 1], [fx1 - 1, fy1 - 1]]) { v.box(x - 1, y - 1, 3, x, y, 4, C.gold); v.set(x - 1, y, 4, C.goldL); }
  v.W = W + 2 * B; v.H = H + 2 * B; v.x0 = x0; v.y0 = y0; v.mapW = W; v.mapH = H;
  // grid cell -> plaque voxel coords (for pins): sitka ~ panhandle
  v.cell = (i, j) => [x0 + i, y0 + (H - 1 - j)];
  return v;
}

/** pin/flag on a pole standing out of the map (z axis), flag lies along +x. */
export function mapPin(top = '#e04a56') { const v = new Vox(); v.box(0, 0, 0, 0, 0, 7, '#d9d9e4'); v.box(1, 0, 6, 5, 0, 7, top); v.set(0, 0, 8, C.gold); return v; }

// ---------------------------------------------------------------- shared body bits
const ell = (v, cx, cy, cz, rx, ry, rz, fn, skip) => { for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
  const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2; if (d > 1) continue; if (skip && skip(x, y, z)) continue; v.set(x, y, z, fn(x, y, z)); } };
const surf = (v, x, y) => { for (let z = 9; z >= -9; z--) if (v.has(x, y, z)) return z; return 0; };

/** Legs + shoes for a standing figure (origin = floor centre, +z front). Returns Vox. */
function legs(trou, shoe, stripe = null) {
  const v = new Vox();
  for (const s of [-1, 1]) { const xa = s < 0 ? -4 : 1, xb = s < 0 ? -1 : 4;
    v.box(xa, 2, -2, xb, 10, 2, (x, y, z) => (hash3(x, y, z) < 0.08 ? '#6c7284' : trou));
    if (stripe) v.box(s < 0 ? xa : xb, 3, -2, s < 0 ? xa : xb, 10, 2, stripe);
    v.box(xa, 0, -2, xb, 1, 4, shoe); v.box(xa, 2, 3, xb, 2, 3, shoe); v.set(xa + 1, 1, 5, shoe); }
  return v;
}
/** Arm hanging from the shoulder (origin = shoulder joint, x outward is +x for s = 1). cuff colour + hand. */
function arm(sleeve, sleeveD, cuff, skin, extra) {
  const v = new Vox();
  v.box(-1, -8, -1, 1, 0, 1, (x, y, z) => (x === 1 || z === -1 ? sleeveD : sleeve));
  v.box(-1, -9, -1, 1, -8, 1, cuff);
  v.box(-1, -11, -1, 1, -10, 1, skin); v.box(-1, -11, 1, 1, -10, 1, skin);
  if (extra) extra(v);
  return v;
}

// ---------------------------------------------------------------- William Seward (hawk nose, wild white hair, black frock coat)
export function sewardHead() {
  const v = new Vox(), S = C.skinS, SD = C.skinSD, SL = C.skinSL;
  v.box(-2, -1, -2, 2, 0, 2, SD);                                                      // neck
  ell(v, 0, 7.5, 0, 4.7, 6.6, 4.8, (x, y, z) => (y <= 3 ? SD : hash3(x, y, z) < 0.07 ? SL : S));   // long narrow skull
  // taper the jaw into a pointy chin
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 3; y++) for (let z = -6; z <= 6; z++) if (v.has(x, y, z) && Math.abs(x) > 2 + (y - 0) * 0.4 && y <= 3) v.set(x, y, z, null);
  for (const s of [-1, 1]) { v.box(5 * s, 6, -1, 5 * s, 9, 1, S); v.set(5 * s, 7, 0, SD); v.set(5 * s, 8, 0, SD); v.set(5 * s, 9, 0, SD); }   // ears
  const sf = (x, y) => surf(v, x, y);
  for (const s of [-1, 1]) {
    for (const [x, y] of [[3, 5], [3, 6], [4, 6]]) v.set(x * s, y, sf(x * s, y), SD);           // hollow cheeks
    // deep-set eyes under heavy white brows
    const ez = sf(2 * s, 9); v.set(2 * s, 9, ez, '#23233a'); v.set(3 * s, 9, sf(3 * s, 9), C.white); v.set(1 * s, 9, sf(1 * s, 9), SD);
    for (const x of [1, 2, 3, 4]) { const bz = sf(x * s, 10) + 1; v.set(x * s, 10, bz, C.hairW); if (x <= 3) v.set(x * s, 11, Math.max(bz - 1, sf(x * s, 11)), C.hairWD); }
    v.set(4 * s, 9, sf(4 * s, 9) + 1, C.hairWD); v.set(1 * s, 10, sf(1 * s, 10) + 2, C.hairWD);    // eyebrow flicks
  }
  // the big hooked nose
  const nz = sf(0, 7);
  v.set(0, 9, sf(0, 9) + 1, S); v.set(0, 8, nz + 1, S); v.set(0, 7, nz + 2, S); v.set(0, 6, nz + 3, SL); v.set(0, 5, nz + 3, S); v.set(0, 4, nz + 2, '#e39a86'); v.set(0, 3, nz + 1, SD);
  for (const s of [-1, 1]) { v.set(s, 6, nz + 2, SD); v.set(s, 5, nz + 2, SD); v.set(s, 4, nz + 1, '#b97a64'); }
  // thin mouth with a wry upturn + pointy chin
  for (let x = -2; x <= 2; x++) v.set(x, 2, sf(x, 2), '#8a3f3f');
  for (const s of [-1, 1]) { v.set(3 * s, 3, sf(3 * s, 3), '#8a3f3f'); v.set(3 * s, 2, sf(3 * s, 2), SD); }
  v.set(0, 0, sf(0, 0) + 1, S); v.set(0, 1, sf(0, 1) + 1, S);
  // hair: wild silver swoop, tufts flying up and out
  const h = new Vox(); const hc = (x, y, z) => { const r = hash3(x + 9, y, z - 4); return y >= 15 ? (r < 0.4 ? C.hairWD : C.hairW) : r < 0.25 ? C.hairWDD : r < 0.55 ? C.hairWD : C.hairW; };
  ell(h, 0, 11.5, -0.8, 5.9, 5.8, 5.6, hc, (x, y, z) => { if (y < 6) return true; if (z > 1 && y < 12 + (Math.abs(x) > 3 ? -1 : 0)) return true; if (Math.abs(x) <= 5 && z > -2 && y < 9) return true; if (y < 9 && z > -3) return true; return false; });
  for (let i = 0; i < 30; i++) { const a = hash3(i, 3, 1) * Math.PI * 2, r = 1 + hash3(i, 4, 1) * 4.6; let x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r * 0.9 - 0.8); const y0 = 16, L = 1 + Math.round(hash3(i, 5, 1) * 3.2);
    const sx = x > 0 ? 1 : -1; for (let k = 0; k < L; k++) h.set(x + Math.round(sx * k * 0.45 * hash3(i, 6, 1)), y0 + k, z, k === L - 1 ? C.white : hc(x, y0 + k, z)); }
  for (const [x, y, z] of [[-6, 12, 0], [-7, 13, 1], [-7, 11, -1], [6, 13, 0], [7, 14, 1], [7, 12, -2], [-6, 14, 2], [6, 15, 2], [-5, 15, 3], [4, 16, 3]]) h.set(x, y, z, C.hairW);
  return { head: v, hair: h };
}
export function sewardBody() {
  const v = new Vox(); const K = C.coat, KD = C.coatD, KL = C.coatL;
  v.box(-5, 10, -3, 5, 21, 3, (x, y, z) => (z === -3 || Math.abs(x) === 5 ? KD : hash3(x, y, z) < 0.06 ? KL : K));
  v.box(-5, 8, -3, 5, 9, -2, KD); v.box(-4, 6, -3, 4, 7, -3, KD);                          // coat tails
  v.box(-1, 11, 3, 1, 20, 3, C.shirt); v.box(-2, 10, 3, 2, 14, 3, C.vest);                 // shirt front + grey waistcoat
  for (const y of [11, 13]) v.set(0, y, 4, C.gold);                                         // buttons
  v.line([-2, 13, 4], [2, 12, 4], C.gold);                                                  // watch chain
  for (let y = 14; y <= 20; y++) { v.set(-2, y, 3, KL); v.set(2, y, 3, KL); v.set(-3, y, 3, K); v.set(3, y, 3, K); }   // lapels
  v.box(-1, 19, 4, 1, 20, 4, '#101018'); v.set(-2, 20, 4, '#101018'); v.set(2, 20, 4, '#101018');   // black cravat
  v.set(0, 18, 4, '#101018');
  v.box(-5, 22, -3, 5, 22, 3, KD);
  return v;
}
export function sewardArm(scroll = true) {
  return arm(C.coat, C.coatD, C.shirt, C.skinS, scroll ? (v) => { v.box(-2, -12, -1, 2, -11, 4, C.paper); v.box(-2, -12, 4, 2, -11, 4, C.paperD); v.box(-1, -12, 2, 1, -11, 2, C.red); } : null);
}
export const sewardLegs = () => legs(C.trou, C.shoe);

// ---------------------------------------------------------------- Baron Stoeckl (huge moustache + mutton chops, fur hat, green uniform)
export function stoecklHead() {
  const v = new Vox(), S = C.skinR, SD = C.skinRD, SL = '#f8c4a4';
  v.box(-2, -1, -2, 2, 0, 2, SD);
  ell(v, 0, 6.2, 0, 5.6, 5.6, 5.0, (x, y, z) => (y <= 2 ? SD : hash3(x, y, z) < 0.07 ? SL : S));
  for (const s of [-1, 1]) { v.box(6 * s, 4, -1, 6 * s, 7, 1, S); v.set(6 * s, 5, 0, SD); v.set(6 * s, 6, 0, SD); }
  const sf = (x, y) => surf(v, x, y);
  for (const s of [-1, 1]) {
    v.set(4 * s, 4, sf(4 * s, 4), C.blush); v.set(4 * s, 5, sf(4 * s, 5), C.blush); v.set(3 * s, 4, sf(3 * s, 4), C.blush);
    v.set(2 * s, 7, sf(2 * s, 7), C.white); v.set(3 * s, 7, sf(3 * s, 7), '#23233a'); v.set(2 * s, 6, sf(2 * s, 6), SD);
    for (const x of [2, 3, 4]) v.set(x * s, 8, sf(x * s, 8) + 1, C.stacheD);                  // thick brows
    // mutton chops flowing into the moustache
    for (let y = 2; y <= 8; y++) for (let z = -3; z <= 3; z++) { const x = 5 * s; if (v.has(x, y, z)) v.set(x, y, z, (y + z) % 3 ? C.stache : C.stacheL); v.set(6 * s, y, z, y <= 7 && y >= 3 ? ((y * 3 + z) % 4 ? C.stache : C.stacheD) : null); }
    for (let y = 2; y <= 6; y++) { const x = 5 * s, z = sf(x, y); v.set(x, y, z + 1, C.stache); }
  }
  // nose: round and ruddy
  const nz = sf(0, 5); v.set(0, 6, nz + 1, S); v.set(0, 5, nz + 2, '#e98a74'); v.set(0, 4, nz + 2, '#e98a74'); v.set(-1, 4, nz + 1, '#d9826a'); v.set(1, 4, nz + 1, '#d9826a'); v.set(0, 5, nz + 1, S);
  // the moustache: big, drooping, curled
  for (let x = -5; x <= 5; x++) { const ax = Math.abs(x); const y = ax >= 4 ? 3 : 4; const z = sf(x, y) + 1 + (ax <= 1 ? 1 : 0); v.set(x, y, z, hash3(x, y, 7) < 0.3 ? C.stacheL : C.stache);
    if (ax >= 1 && ax <= 4) { v.set(x, y - 1, sf(x, y - 1) + 1, C.stache); } if (ax >= 3) { v.set(x * 1, y - 2, sf(x, y - 2) + 1, C.stacheD); } if (ax === 5) v.set(x, 1, sf(x, 1) + 1, C.stacheD); }
  v.set(0, 3, sf(0, 3) + 1, C.stacheD);
  v.box(-1, 1, sf(0, 1) + 1, 1, 2, sf(0, 1) + 1, C.stache);                                  // chin tuft
  // fur ushanka (ear flaps down) with a gold badge
  const h = new Vox(); const fc = (x, y, z) => { const r = hash3(x, y + 3, z); return r < 0.25 ? C.furD : r > 0.8 ? C.furL : C.fur; };
  ell(h, 0, 10.2, -0.3, 7.0, 4.9, 6.4, fc, (x, y, z) => (y < 8 && (z > 0 || Math.abs(x) < 6)) || (z > 0 && y < 10) );
  for (const s of [-1, 1]) for (let y = 1; y <= 8; y++) for (let x = 6; x <= 7; x++) for (let z = -3; z <= 3; z++) h.set(x * s, y, z, fc(x * s, y, z));
  for (let y = 4; y <= 9; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= -5; z++) h.set(x, y, z, fc(x, y, z));
  h.box(-1, 11, sf(0, 11) + 2, 1, 12, sf(0, 11) + 2, C.gold); h.set(0, 13, sf(0, 11) + 2, C.goldL);
  return { head: v, hair: h };
}
export function stoecklBody() {
  const v = new Vox(), G = C.green, GD = C.greenD, GL = C.greenL;
  v.box(-5, 10, -3, 5, 21, 3, (x, y, z) => (z === -3 || Math.abs(x) === 5 ? GD : hash3(x, y, z) < 0.06 ? GL : G));
  v.box(-5, 8, -3, 5, 9, 3, GD);                                                         // skirt of the coat
  v.box(-3, 20, 3, 3, 21, 4, C.red); for (const x of [-3, 3]) v.set(x, 20, 4, C.gold); v.box(-3, 19, 3, 3, 19, 3, C.gold);   // red collar + gold braid
  for (const x of [-2, 2]) for (const y of [11, 13, 15, 17]) v.set(x, y, 4, C.goldL);       // double row of buttons
  for (let i = 0; i <= 11; i++) { const x = 5 - Math.round(i * 0.9), y = 19 - i; for (const w of [0, 1]) v.set(x - w, y, 4, C.blue); }   // blue sash across the chest
  v.box(2, 14, 4, 4, 16, 4, C.gold); v.set(3, 15, 5, C.blueL); v.set(2, 15, 5, C.goldL); v.set(4, 15, 5, C.goldL); v.set(3, 16, 5, C.goldL); v.set(3, 14, 5, C.goldL);   // a star
  for (const s of [-1, 1]) { v.box(5 * s, 22, -3, 7 * s, 22, 3, C.gold); v.box(5 * s, 23, -2, 7 * s, 23, 2, C.goldL); for (let z = -3; z <= 3; z += 2) v.set(7 * s, 21, z, C.gold); }   // epaulettes
  v.box(-5, 22, -3, 4, 22, 3, GD);
  return v;
}
export function stoecklArm() { return arm(C.green, C.greenD, C.red, C.skinR, (v) => { v.box(-1, -9, -1, 1, -9, 1, C.gold); }); }
export const stoecklLegs = () => legs('#3a3f56', C.shoe, C.red);

// ---------------------------------------------------------------- coins, bags, flags, easel, floor
/** Gold coin lying flat (xz plane), diameter 4, one voxel thick. k varies the rim shade. */
export function coin(k = 0) {
  const v = new Vox(); const rims = [C.goldD, '#d99a12', '#b97c0a'];
  for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) { if ((x === -2 || x === 1) && (z === -2 || z === 1)) continue;
    const rim = x === -2 || x === 1 || z === -2 || z === 1; v.set(x, 0, z, rim ? rims[k % 3] : (hash3(x, z, k) < 0.5 ? C.goldLL : C.goldL)); }
  return v;
}
export function moneyBag(s = 1) {
  const v = new Vox(), B = '#b88a4c', BD = '#8e6532', BL = '#d6a862';
  const r = (y) => [3, 4, 4, 4, 3, 3, 2, 1, 2, 2][y];
  for (let y = 0; y < 10; y++) { const q = r(y); v.box(-q, y, -q, q, y, q, (x, yy, z) => (Math.abs(x) === q || Math.abs(z) === q ? BD : hash3(x, y, z) < 0.15 ? BL : B)); }
  v.box(-2, 7, -2, 2, 7, 2, C.goldD);                                                      // tied neck
  v.box(-2, 10, -2, 2, 11, 2, B); v.box(-1, 11, -1, 1, 11, 1, BL);
  for (const [x, y] of [[-1, 3], [0, 3], [1, 3], [-1, 4], [-1, 5], [0, 5], [1, 5], [1, 6], [-1, 7], [0, 7], [1, 7]].map(([a, b]) => [a, b - 1])) if (y >= 2) v.set(x, y, 5, C.gold);   // "S"-ish dollar mark
  v.set(0, 2, 5, C.goldL); v.set(0, 7, 5, C.goldL);
  return v;
}
/** 1867 US flag (stripes + 37-star canton), pole base at y 0, flag toward +x. */
export function usFlag() {
  const v = new Vox(); v.box(0, 0, 0, 0, 38, 0, '#d9d9e4'); v.set(0, 39, 0, C.gold); v.box(-1, 0, -1, 1, 1, 1, C.woodD);
  for (let y = 0; y < 9; y++) for (let x = 1; x <= 15; x++) { const stripe = Math.floor(y / 1) % 2 === 0; const inCanton = x <= 7 && y >= 4;
    v.set(x, 37 - y, 0, inCanton ? (hash3(x, y, 1) < 0.4 ? '#ffffff' : '#2a4fb0') : (stripe ? '#d8322c' : '#ffffff')); }
  return v;
}
export function ruFlag() {
  const v = new Vox(); v.box(0, 0, 0, 0, 38, 0, '#d9d9e4'); v.set(0, 39, 0, C.gold); v.box(-1, 0, -1, 1, 1, 1, C.woodD);
  for (let y = 0; y < 9; y++) for (let x = 1; x <= 15; x++) v.set(x, 37 - y, 0, y < 3 ? '#f6f6f2' : y < 6 ? '#2a5fc8' : '#d8322c');
  return v;
}
/** Checker floor slab: x -W..W, z -D0..D1 (y -3..-1). */
export function floor(W, D0, D1) {
  const v = new Vox(); const a = ['#e9dcc0', '#cdbd9a'], b = ['#3b3f7c', '#2e3266'];
  for (let x = -W; x <= W; x++) for (let z = -D0; z <= D1; z++) { const c = ((Math.floor((x + 400) / 6) + Math.floor((z + 400) / 6)) & 1); const col = c ? '#d9cba6' : '#4a4f94';
    for (let y = -3; y <= -1; y++) v.set(x, y, z, y === -1 ? (hash3(x, z, 1) < 0.12 ? (c ? '#ece0c2' : '#5a60a8') : col) : (c ? '#b8a982' : '#34386f')); }
  return v;
}
export function easelLeg(h = 40) { const v = new Vox(); v.box(0, 0, 0, 2, h, 2, (x, y, z) => (hash3(x, y, z) < 0.15 ? C.woodL : C.wood)); return v; }
