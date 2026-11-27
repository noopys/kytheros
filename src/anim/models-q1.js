// Q1 (Daily #12) voxel models: a generic summit hall. Sleepy delegate (head split from body so it can nod), a generic
// speaker at a podium, a long cloth-covered table, high-back chairs, a big hourglass (the game's own hourglass icon),
// floating Z letters, speech bubbles, an exclamation mark and a colonnade that lets the site's starry sky show through.
// No flags, no logos, no likeness of anyone real. All sizes in voxels.
import { Vox, hash3 } from './voxel.js';
import { P } from './models.js';

export const Q = {
  suit: '#2b3150', suitD: '#1f2440', suitL: '#3a4268', shirt: '#f6f3ea', tie: '#ffc21a', tieD: '#c98a0e',
  skin: '#f0b98a', skinD: '#d89a6c', skinL: '#f7cba0', hair: '#4a3426', hairD: '#33241a', blush: '#f29a86',
  suit2: '#5b6178', suit2D: '#454a5f', tie2: '#a99bff', hair2: '#2a2230',
  cloth: '#f1e8d2', clothD: '#ddd0b2', clothS: '#cbbd9c', trim: '#ffc21a', trimD: '#c98a0e',
  carpet: '#4d3d94', carpetD: '#3f3180', carpetL: '#5a49a6', slab: '#2a3160', slabD: '#222850',
  leather: '#8a2a3a', leatherD: '#6a1e2c', leatherL: '#a33a4a',
  stone: '#4a5090', stoneD: '#3a4378', stoneL: '#5f66aa', wood: '#7a4726', woodD: '#5a3218', woodL: '#a8703c',
  glass: '#bfe8ff', sand: '#ffcf6b', sandD: '#e8ad45', ink: '#17122b', white: '#ffffff', lamp: '#ffd98a', zz: '#eef0ff', zzD: '#a99bff', pink: '#ff5c8a',
};

/** Head of a delegate. Local origin = neck pivot; face toward +z. Eye/mouth holes are left open and filled by the
 * swappable face parts below, so the head can blink, sleep and snore. Returns { head, eyes:{open,half,shut,wide}, mouth:{line,snore,o} }. */
export function delegateHead({ skin = Q.skin, skinD = Q.skinD, hair = Q.hair, hairD = Q.hairD, part = 1 } = {}) {
  const v = new Vox();
  v.box(-1, 0, -1, 1, 0, 0, skinD);                                                    // neck
  v.box(-3, 1, -3, 3, 7, 2, skin);                                                     // skull 7w x 7h x 6d
  for (const x of [-3, 3]) for (const z of [-3, 2]) { v.set(x, 1, z, null); v.set(x, 7, z, null); }   // round the corners
  v.box(-2, 1, 2, 2, 1, 2, skinD);                                                     // jaw shade
  for (const s of [-1, 1]) { v.box(4 * s, 3, -1, 4 * s, 5, 0, skin); v.set(4 * s, 4, 0, skinD); }  // ears
  // hair: cap + back + sides, simple side part (generic, not anyone in particular)
  v.box(-3, 8, -3, 3, 8, 1, hair); v.box(-2, 9, -2, 2, 9, 0, hair); v.box(-3, 7, -3, 3, 7, 1, hair); v.set(-3, 7, 2, hair); v.set(3, 7, 2, hair);
  v.box(-3, 3, -3, 3, 7, -3, hair); v.box(-3, 5, -2, -3, 6, 0, hair); v.box(3, 5, -2, 3, 6, 0, hair);
  v.box(-3, 8, 2, 3, 8, 2, hair); v.set(part, 8, 2, hairD); v.set(part, 9, 1, hairD); v.set(-3, 8, 2, null); v.set(3, 8, 2, null);
  v.set(0, 4, 3, skinD); v.set(0, 3, 3, skinD);                                        // nose
  v.set(-3, 3, 2, Q.blush); v.set(3, 3, 2, Q.blush);                                   // cheeks
  for (const [x, y] of [[-2, 4], [-2, 5], [-2, 6], [-1, 4], [2, 4], [2, 5], [2, 6], [1, 4], [0, 2], [-1, 2], [1, 2], [0, 1]]) v.set(x, y, 2, null);   // face holes
  v.box(-2, 7, 2, -1, 7, 2, hairD); v.box(1, 7, 2, 2, 7, 2, hairD);   // brows
  const face = (cells) => { const e = new Vox(); for (const [x, y, c, z = 2] of cells) e.set(x, y, z, c); return e; };
  const I = Q.ink, S = skin, SD = skinD, LID = '#7a4a34', W = Q.white;
  const both = (f) => [...f(-1), ...f(1)];                       // s = -1 left eye (x -2,-1), +1 right eye (x 2,1)
  const open = face(both((s) => [[2 * s, 4, I], [2 * s, 5, I], [2 * s, 6, S], [s, 4, S]]));
  const half = face(both((s) => [[2 * s, 4, I], [2 * s, 5, SD], [2 * s, 6, S], [s, 4, S]]));
  const shut = face(both((s) => [[2 * s, 4, LID], [s, 4, LID], [2 * s, 5, S], [2 * s, 6, S]]));
  const wide = face(both((s) => [[2 * s, 4, I], [2 * s, 5, I], [2 * s, 6, W], [s, 4, S]]));
  const D = '#7a2e2a';
  const line = face([[-1, 2, S], [0, 2, D], [1, 2, D], [0, 1, SD]]);
  const snore = face([[-1, 2, S], [0, 2, S], [1, 2, S], [0, 1, D]]);
  const o = face([[-1, 2, S], [0, 2, I], [1, 2, S], [0, 1, D]]);
  return { head: v, eyes: { open, half, shut, wide }, mouth: { line, snore, o } };
}

/** Seated delegate body (behind a table). Origin = neck pivot. Torso y -14..-1, z -2..2; forearms reach forward (+z)
 * to clasped hands at z +5..+7, y -9..-8 (rests on a table top 10 below the neck). */
export function seatedBody({ suit = Q.suit, suitD = Q.suitD, suitL = Q.suitL, tie = Q.tie, tieD = Q.tieD, skin = Q.skin, skinL = Q.skinL, skinD = Q.skinD, tieLow = -9, pocket = true } = {}) {
  const v = new Vox();
  v.box(-4, -14, -2, 4, -2, 2, suit); v.box(-5, -3, -2, 5, -1, 2, suit);               // torso + shoulders
  v.box(-4, -1, -1, 4, -1, 1, suit);
  v.box(-5, -1, -2, -5, -1, 2, null); v.box(5, -1, -2, 5, -1, 2, null);
  // shirt V + tie + lapels
  v.box(-1, -4, 3, 1, -1, 3, Q.shirt); v.box(-2, -2, 3, 2, -1, 3, Q.shirt); v.set(0, -5, 3, Q.shirt);
  v.set(0, -1, 4, tieD); v.box(0, tieLow, 4, 0, -2, 4, tie); v.box(-1, tieLow, 4, 1, tieLow + 2, 4, tie); v.set(0, tieLow - 1, 4, tieD);
  for (const s of [-1, 1]) { v.box(2 * s, -7, 3, 2 * s, -3, 3, suitL); v.set(3 * s, -2, 3, suitL); v.set(1 * s, -6, 3, suitL); v.set(1 * s, -5, 3, suitL); }
  v.box(-4, -12, 3, 4, -12, 3, suitD); for (const y of [-8, -10]) v.set(1, y, 3, Q.trimD);    // jacket hem + buttons
  v.box(-3, -11, 3, 3, -4, 3, (x, y) => v.get(x, y, 3)?.hex ?? suit);
  for (let y = -11; y <= -4; y++) for (let x = -3; x <= 3; x++) if (!v.has(x, y, 3)) v.set(x, y, 3, suit);
  v.box(-1, -4, 3, 1, -1, 3, Q.shirt); v.box(0, tieLow, 4, 0, -2, 4, tie); v.box(-1, tieLow, 4, 1, tieLow + 2, 4, tie); for (let y = tieLow + 3; y <= -3; y += 3) v.set(0, y, 4, tieD); if (tieLow < -9) { v.box(-1, tieLow, 4, 1, -4, 4, tie); for (let y = tieLow; y <= -4; y++) v.set(1, y, 4, tieD); v.set(0, -3, 4, tie); v.set(0, -2, 4, tieD); }
  if (pocket) { v.set(3, -4, 4, '#ffffff'); v.set(3, -5, 4, Q.pink); }                                 // pocket square
  // arms: upper arm down the side, forearm forward onto the table, hands clasped in front
  for (const s of [-1, 1]) {
    v.box(5 * s, -9, -2, 6 * s, -2, 1, suit); v.box(5 * s, -9, 2, 6 * s, -8, 2, suit);
    v.box(4 * s, -9, 2, 5 * s, -8, 5, suit); v.box(3 * s, -9, 6, 4 * s, -8, 6, Q.shirt);
  }
  v.box(-2, -9, 6, 2, -7, 8, skin); v.box(-2, -7, 7, 2, -7, 8, skinL); v.set(0, -8, 8, skinD); v.set(-1, -8, 8, skinD);
  return v;
}

/** Standing speaker torso + head for behind the podium. Returns { body, arm } where arm (right forearm + hand) pivots at its elbow origin. */
export function speakerBody() {
  const v = new Vox(), S = Q.suit2, SD = Q.suit2D;
  v.box(-4, -12, -2, 4, -2, 2, S); v.box(-5, -3, -2, 5, -1, 2, S); v.box(-5, -1, -2, -5, -1, 2, null); v.box(5, -1, -2, 5, -1, 2, null);
  v.box(-1, -4, 3, 1, -1, 3, Q.shirt); v.box(-2, -2, 3, 2, -1, 3, Q.shirt); v.box(0, -9, 3, 0, -2, 3, Q.tie2); v.box(-1, -9, 3, 1, -7, 3, Q.tie2);
  for (const s of [-1, 1]) v.box(2 * s, -8, 3, 2 * s, -3, 3, SD);
  v.box(-6, -9, -2, -5, -2, 1, S); v.box(-6, -9, 2, -5, -8, 4, S); v.box(-5, -9, 5, -4, -8, 5, Q.skin);   // left arm resting on the lectern
  v.box(5, -7, -2, 6, -2, 1, S);                                                          // right upper arm
  const arm = new Vox(); arm.box(0, -1, 0, 1, 0, 4, S); arm.box(0, -1, 5, 1, 0, 5, Q.shirt); arm.box(0, -1, 6, 1, 1, 7, Q.skin); arm.set(0, 2, 7, Q.skin);
  return { body: v, arm };
}

/** Lectern. Origin at floor centre, top at y 14. Plain front panel with a gold rule; gooseneck mic. */
export function podium() {
  const v = new Vox();
  v.box(-4, 0, -3, 4, 1, 3, Q.woodD); v.box(-3, 2, -2, 3, 12, 3, Q.wood);
  v.box(-5, 13, -4, 5, 14, 4, Q.woodL); v.box(-5, 13, 4, 5, 13, 4, Q.wood);
  v.box(-2, 4, 4, 2, 10, 4, Q.woodL); v.box(-2, 9, 4, 2, 9, 4, Q.trim); v.box(-2, 5, 4, 2, 5, 4, Q.trim);
  for (let y = 2; y <= 12; y++) { v.set(-3, y, 4, Q.woodD); v.set(3, y, 4, Q.woodD); }
  v.line([2, 15, 2], [3, 18, 4], Q.ink); v.set(3, 19, 5, Q.ink); v.set(3, 19, 6, Q.pink, true);
  return v;
}

/** High-back leather chair seen from the front (behind the sitter). Origin at floor centre. */
export function chair() {
  const v = new Vox();
  v.box(-5, 0, -1, -5, 6, -1, Q.ink); v.box(5, 0, -1, 5, 6, -1, Q.ink);
  v.box(-5, 7, -4, 5, 9, 3, Q.leatherD); v.box(-5, 10, -5, 5, 26, -3, Q.leather);
  v.box(-6, 10, -5, -6, 25, -3, Q.leatherD); v.box(6, 10, -5, 6, 25, -3, Q.leatherD);
  v.box(-4, 27, -5, 4, 27, -3, Q.leather);
  for (let y = 12; y <= 25; y += 3) for (let x = -3; x <= 3; x += 3) v.set(x, y, -2, Q.trimD);   // tufting studs
  v.box(-5, 26, -2, 5, 26, -2, Q.trim);
  return v;
}

/** Long cloth-covered table, top at y = 9. x0..x1, z -4..4. Skirt hangs to the floor at the front and ends. */
export function table(x0, x1) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = -4; z <= 4; z++) v.set(x, 9, z, hash3(x, 9, z) < 0.12 ? Q.clothD : Q.cloth);
  for (let x = x0; x <= x1; x++) for (let y = 1; y <= 8; y++) { const fold = ((x - x0) % 4 === 0); v.set(x, y, 5, y === 8 ? Q.trim : fold ? Q.clothS : Q.clothD); if (y === 7) v.set(x, y, 5, Q.trimD); }
  for (const xe of [x0 - 1, x1 + 1]) for (let z = -4; z <= 5; z++) for (let y = 1; y <= 9; y++) v.set(xe, y, z, y >= 8 ? (y === 9 ? Q.cloth : Q.trim) : ((z + 4) % 4 === 0 ? Q.clothS : Q.clothD));
  for (let x = x0 - 1; x <= x1 + 1; x++) v.set(x, 9, 5, Q.cloth);
  return v;
}

/** Blank tent nameplate (no text, no emblem). */
export function nameplate() { const v = new Vox(); v.box(-3, 0, 0, 3, 2, 0, Q.ink); v.box(-2, 1, 1, 2, 1, 1, Q.trim); v.box(-3, 0, -1, 3, 1, -1, Q.suitD); return v; }
export function deskMic() { const v = new Vox(); v.box(-1, 0, -1, 1, 0, 1, Q.ink); v.line([0, 1, 0], [0, 5, 1], Q.ink); v.line([0, 6, 2], [0, 7, 4], Q.ink); v.set(0, 7, 5, Q.pink, true); return v; }
export function waterGlass() { const v = new Vox(); v.box(0, 0, 0, 1, 3, 1, Q.glass); v.box(0, 0, 0, 1, 1, 1, '#7fd0ff'); return v; }
export function papers() { const v = new Vox(); v.box(0, 0, 0, 5, 0, 3, '#ffffff'); v.box(1, 1, 0, 6, 1, 3, '#eef0ff'); for (let x = 2; x <= 5; x++) v.set(x, 1, 1, '#9aa3d6'); return v; }

/** Big hourglass (the game's hourglass icon). Origin at base centre. Returns { frame, glass, top:[[x,y,z]...], bottom:[...], neckY }.
 * top cells are ordered in draining order (first = drains first); bottom cells in filling order. */
export function hourglass() {
  const frame = new Vox(), glass = new Vox(), H = 19, R = 5;
  frame.box(-R, 0, -R, R, 0, R, Q.trimD); frame.box(-R, H + 1, -R, R, H + 1, R, Q.trimD);
  frame.box(-R, 1, -R, R, 1, R, Q.trim); frame.box(-R, H, -R, R, H, R, Q.trim); frame.set(0, H + 2, 0, Q.trim);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = 2; y < H; y++) frame.set(sx * R, y, sz * R, y % 4 === 0 ? Q.trim : Q.woodD);
  const mid = (H + 1) / 2;                                                             // neck height
  const rad = (y) => { const d = Math.abs(y - mid); return d < 1 ? 0.7 : Math.min(3.6, 0.7 + (d - 0.6) * 1.05); };
  const top = [], bottom = [];
  for (let y = 2; y < H; y++) { const r = rad(y); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z);
    if (d <= r + 0.35 && d > r - 0.75) glass.set(x, y, z, Q.glass);
    else if (d <= r - 0.75 + 0.01 || (r < 1 && d < 0.5)) { if (y > mid + 0.5 && y <= H - 3) top.push([x, y, z, d]); else if (y < mid - 0.5) bottom.push([x, y, z, d]); } } }
  top.sort((a, b) => (b[1] - 0.9 * b[3]) - (a[1] - 0.9 * a[3]));                      // funnel: high + central drains first
  bottom.sort((a, b) => (a[1] + 0.8 * a[3]) - (b[1] + 0.8 * b[3]));                   // mound: low + central fills first
  return { frame, glass, top: top.map(c => c.slice(0, 3)), bottom: bottom.map(c => c.slice(0, 3)), neckY: mid, H };
}

/** Letter Z, 5x5, one voxel deep with a darker back layer. Origin at centre. */
export function zed() {
  const v = new Vox(); const cells = [];
  for (let x = -3; x <= 3; x++) { cells.push([x, 3], [x, -3]); }
  for (let k = -2; k <= 2; k++) { cells.push([k, k], [k + 1, k]); }
  for (const [x, y] of cells) { if (x > 3) continue; v.set(x, y, 0, Q.zz, true); v.set(x, y, -1, Q.zzD); }
  return v;
}
/** Speech bubble with three dots. Origin at the tail tip. */
export function bubble() {
  const v = new Vox(); v.box(-1, 2, 0, 7, 6, 0, '#dcd6ff', true); v.box(0, 1, 0, 6, 7, 0, '#dcd6ff', true); v.set(-1, 0, 0, '#dcd6ff', true); v.set(0, 1, 0, '#dcd6ff', true);
  v.box(-1, 2, -1, 7, 6, -1, Q.zzD); v.box(0, 1, -1, 6, 7, -1, Q.zzD);
  for (const x of [1, 3, 5]) v.set(x, 4, 1, Q.suit);
  return v;
}
/** Gold exclamation mark. Origin at bottom centre. */
export function bang() { const v = new Vox(); v.box(0, 3, 0, 1, 9, 1, Q.trim, true); v.box(0, 0, 0, 1, 1, 1, Q.trim, true); v.box(2, 3, 0, 2, 9, 0, Q.trimD); v.box(2, 0, 0, 2, 1, 0, Q.trimD); return v; }

/** Colonnade back wall: columns every `step` with a beam on top; the gaps stay open so the night sky shows through. */
export function colonnade(xs, h = 30, beam = false) {
  const v = new Vox(); const x0 = Math.min(...xs), x1 = Math.max(...xs);
  for (const cx of xs) {
    v.box(cx - 3, 0, -2, cx + 3, 1, 2, Q.stoneD); v.box(cx - 2, 2, -1, cx + 2, 2, 1, Q.trimD);
    for (let y = 3; y < h - 2; y++) for (let x = cx - 2; x <= cx + 2; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, (x - cx + 2) % 2 ? Q.stone : Q.stoneL);
    v.box(cx - 3, h - 2, -2, cx + 3, h - 1, 2, Q.trimD);
    // drapes tied back on each side of the column
    for (const s of [-1, 1]) for (let y = 6; y < h - 2; y++) { const w = y > h - 8 ? 3 : y > 12 ? 1 : 2; for (let k = 1; k <= w; k++) v.set(cx + s * (2 + k), y, 1, (y + k) % 3 ? '#3b3f9e' : '#2e3180'); }
    for (const s of [-1, 1]) v.set(cx + s * 3, 12, 2, Q.trim);
  }
  if (!beam) { for (const cx of xs) { v.box(cx - 3, h, -2, cx + 3, h, 2, Q.stone); v.box(cx - 3, h + 1, -2, cx + 3, h + 1, 2, Q.trimD); v.box(cx - 2, h + 2, -1, cx + 2, h + 2, 1, Q.stoneL); } return v; }
  v.box(x0 - 6, h, -2, x1 + 6, h + 2, 2, Q.stone); v.box(x0 - 6, h, 3, x1 + 6, h, 3, Q.trim); v.box(x0 - 6, h + 3, -2, x1 + 6, h + 3, 2, Q.stoneD);
  for (let x = x0 - 6; x <= x1 + 6; x += 3) v.set(x, h - 1, 3, Q.trimD);
  return v;
}

/** Floor slab: carpet with a gold border runner, navy underside. */
export function floorSlab(x0, x1, z0, z1) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    v.set(x, -1, z, Q.slab); v.set(x, -2, z, Q.slabD);
    const edge = z === z1 - 1 || z === z0 + 1; v.set(x, 0, z, edge ? Q.trim : z === z1 ? Q.carpetD : ((x + z) % 7 === 0 ? Q.carpetL : Q.carpet));
  }
  return v;
}

/** Voxel sphere (snore bubble). Origin at centre. */
export function voxBall(r = 2.5) { const v = new Vox(); const n = Math.ceil(r); for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) { const d = Math.hypot(x, y, z); if (d <= r) v.set(x, y, z, x === -1 && y === 1 && d > r - 1.2 ? '#ffffff' : Q.glass); } return v; }

/** Affectionate voxel caricature of the sleepy delegate (Trump): swept blond hair with a big front swoop, orange-tan
 * skin with paler skin around the eyes, squint, pursed mouth. Same rig as delegateHead (origin = neck pivot, face +z,
 * swappable eyes / mouth). */
export const TR = { skin: '#f2a463', skinD: '#d9864a', skinL: '#f7bd84', pale: '#f8d2a6', hair: '#f4d27a', hairD: '#d8aa4c', hairL: '#fff0bc',
  lip: '#c9675a', lipD: '#9a4440', suit: '#1e2a5e', suitD: '#152048', suitL: '#2b3a78', tie: '#e0302a', tieD: '#a01c18' };
export function trumpHead() {
  const v = new Vox(), S = TR.skin, SD = TR.skinD, H = TR.hair, HD = TR.hairD, HL = TR.hairL;
  v.box(-1, 0, -1, 1, 0, 0, SD);                                                       // neck
  v.box(-3, 1, -3, 3, 7, 2, S);
  for (const x of [-3, 3]) { v.set(x, 7, -3, null); v.set(x, 1, -3, null); }
  v.set(-3, 1, 2, SD); v.set(3, 1, 2, SD); v.box(-2, 1, 2, 2, 1, 2, SD);               // jowls / jaw shade
  for (const s of [-1, 1]) { v.box(4 * s, 3, -1, 4 * s, 5, 0, S); v.set(4 * s, 4, 0, SD); }   // ears
  for (const s of [-1, 1]) { v.set(3 * s, 4, 2, TR.pale); v.set(3 * s, 5, 2, TR.pale); v.set(2 * s, 3, 2, TR.pale); v.set(s, 5, 2, TR.pale); }   // paler skin round the eyes
  v.box(-2, 6, 2, -1, 6, 2, HD); v.box(1, 6, 2, 2, 6, 2, HD);                         // blond brows
  v.set(0, 4, 3, SD); v.set(0, 3, 3, S); v.set(0, 3, 4, SD);                           // nose
  // hair: full back and sides, tall top, and the signature swoop swept forward over the brow and off to the right
  v.box(-3, 3, -4, 3, 8, -4, H); v.box(-4, 5, -3, -4, 8, 0, H); v.box(4, 5, -3, 4, 9, 1, H);
  v.box(-3, 8, -3, 3, 8, 2, H); v.box(-3, 9, -3, 3, 9, 2, H); v.box(-2, 10, -2, 3, 10, 2, H);
  v.box(-3, 8, 3, 4, 9, 3, H); v.box(-1, 10, 3, 4, 10, 3, H); v.box(0, 7, 3, 4, 7, 3, H); v.box(-2, 8, 4, 4, 9, 4, H); v.box(1, 7, 4, 4, 7, 4, HD); v.box(0, 10, 4, 4, 10, 4, HL); v.set(5, 8, 3, H); v.set(5, 9, 2, H); v.set(5, 8, 1, H);
  v.set(-3, 7, 2, H); v.set(-3, 6, 2, H); v.set(3, 7, 2, H);
  for (let x = -3; x <= 4; x++) { v.set(x, 10, (x & 1) ? 2 : 3, (x & 1) ? HL : H); if (x % 3 === 0) v.set(x, 9, 3, HL); }   // swept highlights
  for (const [x, y, z] of [[-3, 8, -3], [-4, 7, -2], [3, 8, -4], [4, 6, -3]]) v.set(x, y, z, HD);
  for (const [x, y] of [[-2, 4], [-2, 5], [-1, 4], [2, 4], [2, 5], [1, 4], [-1, 2], [0, 2], [1, 2], [0, 1]]) v.set(x, y, 2, null);   // face holes
  const face = (cells) => { const e = new Vox(); for (const [x, y, c, z = 2] of cells) e.set(x, y, z, c); return e; };
  const both = (f) => [...f(-1), ...f(1)], I = Q.ink, W = Q.white, P = TR.pale, LID = '#8a4a2c';
  const eyes = {
    open: face(both((s) => [[2 * s, 4, I], [s, 4, P], [2 * s, 5, TR.skinL]])),           // the narrow, squinty look
    half: face(both((s) => [[2 * s, 4, I], [s, 4, P], [2 * s, 5, SD]])),
    shut: face(both((s) => [[2 * s, 4, LID], [s, 4, LID], [2 * s, 5, SD]])),             // asleep: tight squint lines
    wide: face(both((s) => [[2 * s, 4, I], [2 * s, 5, I], [s, 4, W]])),
  };
  const L = TR.lip, LD = TR.lipD;
  const mouth = {
    line: face([[-1, 2, L], [0, 2, LD], [1, 2, L], [0, 1, SD], [0, 2, L, 3]]),            // pursed
    snore: face([[-1, 2, SD], [0, 2, LD], [1, 2, SD], [0, 1, S], [0, 2, L, 3], [0, 2, LD, 4]]),   // sleepy pucker
    o: face([[-1, 2, L], [0, 2, I], [1, 2, L], [0, 1, L], [0, 2, LD, 3]]),
  };
  return { head: v, eyes, mouth };
}
