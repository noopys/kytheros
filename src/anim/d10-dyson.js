// Dec 10 (Kytheros Day 31) Q1 answer animation: "Dyson prototypes" (James Dyson kept rebuilding his bagless vacuum until it worked.
// How many prototypes did he make?).
// Dyson (older, swept silver-grey hair; safety goggles over his eyes while he works) at his workbench beside a conveyor belt: a stream of
// bagless-vacuum prototypes (crude cardboard mock-ups with duct tape, silver-grey and yellow DC01-style machines with a clear bin and a
// yellow cyclone) rides the belt left -> right past him. The prototypes that pass are the count: the gold counter runs to the player's guess.
// When the count lands on the guess, Dyson straightens up, swings his outer arm up beside his head and pushes his safety goggles up onto
// his forehead, the cardboard mock-up on his bench turns into the finished yellow machine, and a small gold sparkle burst fires.
// (The header's earlier "storage rack of pigeonholes at the end of the belt" was never built and does not fit the portrait stage next to
// Dyson without shrinking him, so the belt stream is the count visual.)
// // createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const lerp = (a, b, k) => a + (b - a) * k;
const PI = Math.PI;
export const UNIT = 'PROTOTYPES';
export const UNIT1 = 'PROTOTYPE';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e15, 'Qa'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const WIDEST = (n) => { const s = FORMAT(n); return n >= 1000 && n < 1e6 ? s : s; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.5, outStart: 3.22 };
const MAXN = 1e15;
const CAM_BOTTOM = -3;   // world y at the bottom edge of the stage

// ---------------- palette ----------------
const YEL = '#f7c51e', YEL_D = '#cf9c0c', YEL_L = '#ffe066';
const GRY = '#a3a8b1', GRY_D = '#747a86', GRY_L = '#c9cdd5', GRY_DD = '#4e5360';
const CARD = '#c69a62', CARD_D = '#a0774a', CARD_L = '#dcb684', TAPE = '#b9bcc2', TAPE_D = '#8e9199';
const GLASS = '#cfe6ee', GLASS_E = '#8fb3c9', DUST = '#9a7550', DUST_D = '#74553a', BLACK = '#23232a', WHEEL = '#2e2e36';
const SKIN = '#f2c6a2', SKIN_D = '#d8a07e', SKIN_L = '#f8d6b8', HAIR = '#c3c1bc', HAIR_D = '#97958f', HAIR_L = '#e4e2dd', HAIR_DD = '#7c7a75';
const WOOD = '#9a6a3c', WOOD_D = '#744c28', WOOD_L = '#b5834e';
const SHIRT = '#3a6cb0', SHIRT_D = '#2c548c', SHIRT_L = '#4d80c6', TROU = '#3a3b46', SHOE = '#2a2018';

// ---------------- vacuum prototypes ----------------
// local voxel coords: y 0 = bottom, faces +z (toward viewer), centred on x 0. Upright bagless vacuum, DC01-like:
// wide boxy floor nozzle with a yellow bumper and side wheels, clear cylindrical bin with the yellow cyclone cone inside,
// coloured body/lid, tall wand rising behind to a grip.  kind: 'card' = crude cardboard mock-up with duct tape,
// 'grey' = silver/grey DC01, 'yellow' = bright yellow.
function disc(v, cx, cz, r, y0, y1, col, { hollow = 0, zmin = -99, zmax = 99 } = {}) {
  for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) for (let z = Math.floor(cz - r - 1); z <= Math.ceil(cz + r + 1); z++) {
    const d = Math.hypot(x - cx, z - cz); if (d > r + 0.35) continue; if (hollow && d < r - hollow) continue;
    if (z < zmin || z > zmax) continue;
    for (let y = y0; y <= y1; y++) v.set(x, y, z, typeof col === 'function' ? col(x, y, z, d) : col);
  }
}
function protoVox(kind) {
  const body = new Vox(), bin = new Vox(), inner = new Vox();
  const card = kind === 'card', yel = kind === 'yellow';
  const UP = yel ? YEL : card ? CARD : '#b7bcc4';          // upper housing
  const UPD = yel ? YEL_D : card ? CARD_D : GRY;
  const UPL = yel ? YEL_L : card ? CARD_L : '#e6e9ee';
  const HD = yel ? '#9aa0aa' : card ? CARD : '#9aa0aa';    // grey cleaner head (DC01)
  const HDL = yel ? '#c5cad2' : card ? CARD_L : '#c5cad2';
  const BUMP = yel ? YEL : card ? CARD_D : YEL;            // yellow front bumper
  const WAND = card ? CARD_D : '#6a707c';
  // cleaner head: wide low grey nozzle projecting forward, yellow bumper along the front lip, side wheels
  body.box(-8, 0, -3, 8, 4, 7, HD);
  body.box(-8, 5, -3, 8, 5, 5, HDL);
  body.box(-8, 1, 8, 8, 3, 8, BUMP);                   // thin yellow bumper strip along the front lip
  body.box(-8, 0, 8, 8, 0, 9, '#3a3328');
  for (const sx of [-10, 10]) {                           // low side wheels, no taller than the head
    body.box(sx, 0, -2, sx, 3, 3, WHEEL);
    body.set(sx, 1, 0, '#b7bcc4'); body.set(sx, 2, 0, '#b7bcc4');
  }
  // clear bin sitting on the head
  const binGlass = (x, y, z) => (Math.abs(x) >= 4.2 ? '#a9c9da' : '#d7eef6');
  disc(bin, 0, -1, 5.0, 5, 22, binGlass, { hollow: 1.0, zmax: 0 });
  for (const sx of [-5, 5]) for (let y = 6; y <= 21; y++) { bin.set(sx, y, 1, '#a9c9da'); bin.set(sx, y, 2, '#d7eef6'); }
  for (const y of [5, 22]) for (let x = -4; x <= 4; x++) {
    const zz = -1 + Math.round(Math.sqrt(Math.max(0, 24 - x * x)));
    bin.set(x, y, zz, '#a9c9da'); bin.set(x, y, -1 - Math.round(Math.sqrt(Math.max(0, 24 - x * x))), '#8fb3c9');
  }
  // big yellow cyclone: wide shroud, long cone to a point (DC01 signature)
  for (let y = 14; y <= 21; y++) disc(inner, 0, -1, 3.4, y, y, (x, yy) => ((yy) % 3 === 0 ? YEL_D : YEL));
  for (let y = 7; y <= 13; y++) { const r = 0.5 + (y - 7) * 0.48; disc(inner, 0, -1, r, y, y, (x, yy) => ((yy) % 3 === 0 ? YEL_D : YEL)); }
  // upper housing
  disc(body, 0, -1, 5.4, 23, 28, (x, y, z) => (y === 28 ? UPL : y === 23 ? UPD : UP));
  // wand: upright tube rising behind the housing (DC01), topped by a chunky grip with a yellow trigger
  body.box(-1, 29, -5, 0, 40, -4, WAND);
  body.box(-1, 41, -6, 0, 44, -3, card ? CARD_D : '#4a5060');
  body.box(-1, 44, -6, 0, 44, -3, card ? CARD_L : '#7a808c');
  body.set(0, 39, -3, YEL);
  // hose: grey tube clipped on the left of the bin, bending out and down toward the head
  const hose = card ? CARD_D : '#5d6470';
  body.box(-8, 14, -3, -6, 24, -1, hose);
  body.box(-9, 8, -2, -7, 14, 0, hose);
  body.box(-8, 6, 0, -6, 8, 2, hose);
  if (card) {
    for (const y of [10, 17]) for (const sx of [-5, 5]) bin.set(sx, y, 1, TAPE);
    body.box(-10, 4, 8, 10, 4, 9, TAPE);
  }
  return { body, bin, inner };
}

// ---------------- James Dyson ----------------
// feet at y 0, faces +z. Tall and lean. Signature: thick silver-grey hair swept back and slightly tousled on top, high lined forehead,
// long face, blue eyes, warm smile; mid-blue shirt.
function dysonBody() {
  const v = new Vox();
  // legs + shoes
  for (const s of [-1, 1]) { const xa = s < 0 ? -4 : 1, xb = s < 0 ? -1 : 4;
    v.box(xa, 0, -2, xb, 1, 2, SHOE); v.box(xa, 0, 3, xb, 0, 3, SHOE); v.box(xa, 2, -2, xb, 18, 1, TROU); }
  v.box(-1, 15, -2, 0, 18, 1, TROU);
  v.box(-4, 18, -2, 4, 18, 1, '#2a2118');   // belt
  // torso: mid-blue shirt, collar, buttons
  v.box(-5, 19, -3, 4, 34, 2, SHIRT); v.box(-5, 19, -3, 4, 19, 2, SHIRT_D);
  v.box(-2, 33, 2, 1, 34, 3, SHIRT_L); v.set(-3, 34, 2, SHIRT_L); v.set(2, 34, 2, SHIRT_L);
  for (const y of [23, 27, 30]) v.set(-1, y, 3, SHIRT_D);
  v.box(-4, 24, 3, -3, 26, 3, SHIRT_L);   // breast pocket
  // neck + head (long face)
  v.box(-1, 35, -1, 1, 36, 1, SKIN_D);
  v.box(-4, 36, -3, 4, 47, 3, SKIN);
  for (let z = -3; z <= 3; z++) { v.set(-4, 36, z, null); v.set(4, 36, z, null); }
  v.box(-3, 36, 3, 3, 36, 3, SKIN_D);
  // face
  // eyes look straight ahead: blue irises, small white highlight on the outer top corner of each eye
  v.set(-3, 43, 3, '#3f74bd'); v.set(-2, 43, 3, '#3f74bd'); v.set(1, 43, 3, '#3f74bd'); v.set(2, 43, 3, '#3f74bd');
  for (const x of [-3, -2, 1, 2]) v.set(x, 44, 3, HAIR_D);                                    // grey brows
  v.set(-4, 45, 3, HAIR); v.set(3, 45, 3, HAIR);
  v.set(0, 42, 4, SKIN_D); v.set(0, 41, 4, SKIN_D); v.set(0, 40, 4, SKIN);            // long nose
  v.box(-2, 38, 3, 1, 38, 3, '#b8605a'); v.set(-3, 39, 3, '#b8605a'); v.set(2, 39, 3, '#b8605a');   // warm smile
  v.set(-3, 41, 3, '#eda88e'); v.set(3, 41, 3, '#eda88e');                                         // cheeks
  for (const s of [-1, 1]) v.box(s < 0 ? -5 : 5, 41, -1, s < 0 ? -5 : 5, 43, 0, SKIN_D);          // ears
  // hair: thick silver-grey, swept back from a high forehead, full and rounded on top, fuller at the sides over the ears and at the back.
  // Kept inside the skull silhouette (no spikes sticking out): a rounded cap that rises gently toward the back.
  const hc = (x, y, z) => { const k = (x + 3 * z); const m = ((k % 5) + 5) % 5; return m === 0 ? HAIR_L : m === 3 ? HAIR_D : HAIR; };   // streaks running front->back
  // crown: rounded, slightly higher over the back half
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) {
    const edge = Math.abs(x) === 4;
    let top = z <= 0 ? 50 : z <= 2 ? 49 : 48;
    if (edge && z >= 2) top -= 1;
    for (let y = 48; y <= top; y++) v.set(x, y, z, hc(x, y, z));
  }
  // front hairline: high across the forehead, the corners at the temples a touch lower
  for (let x = -2; x <= 2; x++) v.set(x, 48, 3, null);
  v.set(-4, 48, 3, null); v.set(4, 48, 3, null);
  v.box(-4, 47, 3, -3, 47, 3, hc); v.box(3, 47, 3, 4, 47, 3, hc);
  // front sweep: a soft wave of hair combed back off the forehead (one voxel proud, within the cap)
  v.set(-2, 48, 3, HAIR); v.set(-1, 48, 3, HAIR_L); v.set(0, 48, 3, HAIR); v.set(1, 48, 3, HAIR_L); v.set(2, 48, 3, HAIR);
  // sides: full, swept back over the ears
  for (const sx of [-5, 5]) { v.box(sx, 42, -4, sx, 48, 1, hc); v.box(sx, 45, 2, sx, 47, 2, hc); }
  // back: down toward the collar, rounded
  v.box(-4, 40, -4, 4, 48, -4, hc); v.box(-3, 41, -5, 3, 47, -5, hc);
  // side part (his right = viewer left): a subtle darker parting line on the crown only
  for (let z = -3; z <= 1; z++) v.set(-2, 50, z, HAIR_D);
  return v;
}
// arm built in the pivot's local frame: hangs straight down from the shoulder (local y 0 = shoulder). Rotating the pivot about z
// swings it out to the side / up. Mid-blue shirt sleeve to the wrist (reads against the beige workshop wall), bare hand.
// A small elbow bend: the forearm angles forward so a raised arm looks like an arm, not a straight stick.
function dysonArm(side) {
  const v = new Vox();
  // shoulder ball around the pivot (local 0) so the arm stays joined to the torso at every swing angle
  v.box(-1, -1, -1, 1, 1, 1, SHIRT);
  const inw = side < 0 ? 1 : -1;                                                     // toward the torso
  v.box(inw, -1, -1, inw * 2, 1, 1, SHIRT);
  v.box(-2, -7, -2, 1, -2, 1, SHIRT);                                                // upper arm, sleeve
  v.box(-2, -12, -1, 1, -8, 2, SHIRT);                                               // forearm, sleeve, angled slightly forward
  v.box(-2, -13, -1, 1, -13, 2, SHIRT_L);                                            // cuff
  v.box(-2, -16, -1, 1, -14, 2, SKIN_L);                                             // hand
  v.set(-2 - inw * 0, -15, 3, SKIN_L);                                               // thumb on the front
  return { v, p: [side < 0 ? -5 : 5, 33, 3.2] };                                     // shoulder joint tucked against the torso side, in front of the torso plane
}

// ---------------- workshop set ----------------
const WALLC = ['#d9c6a4', '#d3bf9c', '#dfcdae'], PLANK = ['#b98a55', '#b1834f', '#c0905a'], PEG = '#c8a878', PEG_D = '#a98a5e';
function roomVox() {
  const v = new Vox();
  // floor: wooden boards running left-right
  for (let x = -110; x <= 110; x++) for (let z = -18; z <= 90; z++) for (let y = -40; y <= -1; y++) {
    let c = y < -1 ? WOOD_D : PLANK[Math.floor((z + 18) / 4) % 3];
    if (y === -1 && (z + 18) % 4 === 0) c = WOOD_D;
    v.set(x, y, z, c);
  }
  // back wall: painted boards + wainscot
  for (let x = -110; x <= 110; x++) for (let y = 0; y <= 140; y++) for (let z = -21; z <= -18; z++) {
    let c = y < 14 ? WOOD : WALLC[hash3(x, y, 2) > 0.85 ? 2 : hash3(x >> 2, y, 1) > 0.5 ? 0 : 1];
    if (y === 14) c = WOOD_L; if (y < 14 && x % 9 === 0 && z === -18) c = WOOD_D;
    if (y >= 14 && x % 11 === 0 && z === -18) c = '#c6b18e';
    v.set(x, y, z, c);
  }
  return v;
}
// pegboard with hanging tools (left wall)
function pegboardVox() {
  const v = new Vox();
  for (let x = -20; x <= 20; x++) for (let y = 0; y <= 24; y++) { let c = (x % 3 === 0 && y % 3 === 0) ? PEG_D : PEG; v.set(x, y, 0, c); }
  v.box(-21, -1, 0, 21, -1, 1, WOOD_D); v.box(-21, 25, 0, 21, 25, 1, WOOD_D); v.box(-21, -1, 0, -21, 25, 1, WOOD_D); v.box(21, -1, 0, 21, 25, 1, WOOD_D);
  const tool = (x, y0, y1, c) => v.box(x, y0, 1, x, y1, 1, c);
  // screwdrivers, spanner, saw, tape measure
  tool(-15, 8, 19, '#d23a2a'); v.box(-15, 19, 1, -15, 21, 1, GRY_L);
  tool(-11, 10, 19, '#e0b020'); v.box(-11, 19, 1, -11, 21, 1, GRY_L);
  v.box(-6, 6, 1, -5, 20, 1, GRY); v.box(-7, 18, 1, -4, 20, 1, GRY); v.set(-6, 19, 1, PEG); v.set(-5, 19, 1, PEG);
  // hand saw hanging straight down (was a diagonal blade that rose out of the top of Dyson's head and read as a hair spike)
  v.box(4, 9, 1, 6, 20, 1, GRY_L); for (let y = 10; y <= 20; y += 2) v.set(7, y, 1, GRY_L);   // blade + teeth
  v.box(3, 20, 1, 7, 22, 1, '#3a6ab0');                                                       // saw handle
  // hammer hanging straight down
  v.box(11, 8, 1, 11, 18, 1, WOOD_D); v.box(9, 18, 1, 13, 20, 1, GRY);
  v.box(15, 12, 1, 18, 16, 2, '#e0b020'); v.set(16, 14, 2, BLACK);   // tape measure
  return v;
}
// blueprint of a cyclone pinned on the wall
function blueprintVox() {
  const v = new Vox();
  v.box(-9, 0, 0, 9, 13, 0, '#2f5fa8'); v.box(-9, 0, 0, 9, 0, 0, '#274f90'); v.box(-9, 13, 0, 9, 13, 0, '#274f90');
  // cyclone outline: cylinder on top, cone below
  for (let y = 7; y <= 11; y++) { v.set(-3, y, 0, '#dfeaff'); v.set(3, y, 0, '#dfeaff'); }
  for (let x = -3; x <= 3; x++) v.set(x, 11, 0, '#dfeaff');
  for (let i = 0; i <= 5; i++) { v.set(-3 + Math.round(i * 0.5), 6 - i, 0, '#dfeaff'); v.set(3 - Math.round(i * 0.5), 6 - i, 0, '#dfeaff'); }
  for (let y = 3; y <= 10; y += 2) v.set(6, y, 0, '#bcd2f5');   // notes lines
  v.set(-8, 12, 0, '#f4e7b0'); v.set(8, 12, 0, '#f4e7b0');   // pins
  return v;
}
// window with daylight (right wall)
function windowVox() {
  const v = new Vox();
  v.box(-8, 0, 0, 8, 18, 0, '#f4efe2');
  for (let x = -6; x <= 6; x++) for (let y = 2; y <= 16; y++) v.set(x, y, 0, y > 11 ? '#9fd0f2' : y > 6 ? '#b8def6' : '#cdeafa', true);
  v.box(0, 2, 0, 0, 16, 0, '#f4efe2'); v.box(-6, 9, 0, 6, 9, 0, '#f4efe2');
  v.box(-9, -1, 0, 9, 0, 1, '#e6dcc6');
  return v;
}
// workbench (left) where Dyson works: top, legs, drawer, lower shelf
function benchVox() {
  const v = new Vox();
  v.box(-16, 17, -6, 16, 18, 6, WOOD_L); v.box(-16, 16, -6, 16, 16, 6, WOOD); v.box(-16, 16, 6, 16, 18, 6, WOOD);
  for (const x of [-15, 13]) { v.box(x, 0, -5, x + 2, 15, -3, WOOD_D); v.box(x, 0, 3, x + 2, 15, 5, WOOD_D); }
  v.box(-14, 5, -5, 14, 6, 5, WOOD);   // lower shelf
  v.box(-21, 9, -5, 4, 15, 5, null);
  return v;
}
// conveyor belt running along x: dark rubber belt with cross slats (the slat phase is animated), steel side frame, legs, end roller
function conveyorVox(x0, x1) {
  const frame = new Vox();
  for (let x = x0; x <= x1; x++) for (let y = 10; y <= 15; y++) { frame.set(x, y, -7, y === 15 ? GRY_L : GRY_D); if (y <= 13) frame.set(x, y, 7, GRY_D); }
  for (let x = x0 + 3; x <= x1; x += 18) { frame.box(x, 0, -6, x + 1, 9, -5, GRY_D); frame.box(x, 0, 5, x + 1, 9, 6, GRY_D); frame.box(x, 3, -5, x + 1, 4, 5, GRY); }
  for (const xr of [x0, x1]) for (let z = -6; z <= 6; z++) frame.box(xr, 14, z, xr, 15, z, '#3a3a42');
  const belt = new Vox();
  for (let x = 0; x <= 3; x++) for (let z = -6; z <= 6; z++) belt.set(x, 0, z, x === 0 ? '#b7a48a' : '#9c8a72');   // one slat period (4 units), repeated as instances
  return { frame, belt, x0, x1 };
}
// small clutter for the bench: cardboard offcuts, duct-tape roll, mug, pencil
function clutterVox() {
  const v = new Vox();
  v.box(0, 0, 0, 6, 0, 4, CARD); v.box(1, 1, 1, 5, 1, 3, CARD_L);
  v.box(9, 0, 0, 12, 2, 3, TAPE); v.box(10, 0, 1, 11, 2, 2, null); for (let x = 10; x <= 11; x++) for (let z = 1; z <= 2; z++) { v.set(x, 0, z, null); v.set(x, 2, z, null); }
  v.box(15, 0, 1, 17, 3, 3, '#f2efe6'); v.set(18, 1, 2, '#f2efe6'); v.set(18, 2, 2, '#f2efe6'); v.box(15, 3, 1, 17, 3, 3, '#5a3a22');
  v.box(-6, 0, 3, -1, 0, 3, '#e8c23a');
  return v;
}

export function createScene({ canvas, W: CW, H: CH, from = 0, to = 10, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(Number(to) || 0))); from = Math.max(0, Math.min(MAXN, Math.round(Number(from) || 0)));
  const delta = Math.abs(to - from);
  const { c0 } = TL; const c1 = delta <= 3 ? 1.6 : TL.c1;
  const lvAt = (t) => delta ? 1 - (1 - seg(t, c0, c1)) ** 1.7 : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene(); const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.4; pmrem.dispose(); disposables.push(envTex);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.02, envMapIntensity: 0.5 }); disposables.push(mat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const lensMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.4 }); disposables.push(lensMat);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false, envMapIntensity: 1.3 }); disposables.push(glassMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const add = (parent, g, { cast = true, recv = true, m = mat } = {}) => { const grp = new THREE.Group(); if (g.solid) { const o = new THREE.Mesh(g.solid, m); o.castShadow = cast; o.receiveShadow = recv; grp.add(o); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); parent.add(grp); return grp; };

  const aspect = CW / CH;
  const halfW = Math.max(44, 50 * aspect), halfH = halfW / aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 2000);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize();

  const world = new THREE.Group(); scene.add(world);
  add(world, geoOf(roomVox(), { sky: 0.25 }), { cast: false });
  const peg = add(world, geoOf(pegboardVox())); peg.position.set(-30, 56, -17.5);
  const bp = add(world, geoOf(blueprintVox())); bp.position.set(16, 58, -17.5);
  const win = add(world, geoOf(windowVox())); win.position.set(33, 56, -17.5);
  const bench = add(world, geoOf(benchVox())); bench.position.set(-30, 0, 0);
  const CV = conveyorVox(-14, 90);
  const convFrame = add(world, geoOf(CV.frame)); convFrame.position.z = -5; convFrame.position.y = 3;
  const slatGeo = geoOf(CV.belt, { jitter: 0.02 });
  const NSL = Math.ceil((CV.x1 - CV.x0) / 4) + 2;
  const slats = new THREE.InstancedMesh(slatGeo.solid, mat, NSL); slats.castShadow = false; slats.receiveShadow = true; slats.frustumCulled = false; world.add(slats);
  const SLAT_X0 = CV.x0 - 4, SLAT_SPAN = NSL * 4;
  const clut = add(world, geoOf(clutterVox())); clut.position.set(-46, 19, -2);

  // Dyson (left, behind his workbench)
  const dyson = new THREE.Group(); world.add(dyson); dyson.position.set(-31, 0, -11); dyson.scale.setScalar(1.28);
  add(dyson, geoOf(dysonBody(), { jitter: 0.02 }));
  const arms = [-1, 1].map((s) => { const a = dysonArm(s); const p = new THREE.Group(); p.position.set(a.p[0], a.p[1], a.p[2]); dyson.add(p); add(p, geoOf(a.v, { jitter: 0.02 })); return p; });   // arm voxels are in the pivot's local frame (shoulder = local 0)

  // prototypes
  const protoGeos = {};
  const protoGeo = (kind) => { if (!protoGeos[kind]) { const pv = protoVox(kind); protoGeos[kind] = { body: geoOf(pv.body, { jitter: 0.02 }), bin: geoOf(pv.bin, { jitter: 0.01, aoStrength: 0.4 }), inner: geoOf(pv.inner, { jitter: 0.02 }) }; } return protoGeos[kind]; };
  const mkProto = (kind) => { const g = protoGeo(kind); const r = new THREE.Group(); add(r, g.body); r.userData.inner = add(r, g.inner); const b = add(r, g.bin, { cast: false, m: glassMat }); b.traverse((o) => { if (o.isMesh) o.renderOrder = 2; }); return r; };
  const benchProto = mkProto('card'); world.add(benchProto); benchProto.position.set(-16, 19, 3); benchProto.rotation.y = -0.15; benchProto.scale.setScalar(1.15);
  const benchDone = mkProto('yellow'); world.add(benchDone); benchDone.position.set(-16, 19, 3); benchDone.visible = false; benchDone.rotation.y = -0.15; benchDone.scale.setScalar(1.15);

  // belt prototypes (bounded pool)
  const BELT_TOP = 19, BELT_Z = 0;
  const POOL = 8;
  const KINDS = ['card', 'grey', 'yellow', 'grey', 'card', 'yellow', 'grey', 'yellow', 'card'];
  const belt = Array.from({ length: POOL }, (_, i) => { const r = mkProto(KINDS[i]); r.scale.setScalar(1.05); world.add(r); return r; });

  // light: warm workshop key from upper left, cool fill, rim from the window side
  scene.add(new THREE.HemisphereLight('#e8f0ff', '#6a5038', 0.9));
  const key = new THREE.DirectionalLight('#fff1d8', 2.4); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 80, bottom: -60, near: 1, far: 400 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 3;
  key.position.set(-40, 80, 60); key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#bcd4ff', 0.9); rim.position.set(40, 50, -70); scene.add(rim);

  // gold sparkles at the reveal (bounded)
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.3; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const tx = new THREE.DataTexture(d, m, m); tx.needsUpdate = true; return tx; })(); disposables.push(sprTex);
  const pxPerUnit = CH / (2 * halfH);
  const NSP = lite ? 22 : 44; const spg = new THREE.BufferGeometry(); spg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NSP * 3), 3));
  const spm = new THREE.PointsMaterial({ size: 3.4 * pxPerUnit, sizeAttenuation: false, map: sprTex, color: new THREE.Color('#ffd75a'), transparent: true, depthWrite: false, depthTest: true, toneMapped: false });
  const sparks = new THREE.Points(spg, spm); sparks.frustumCulled = false; world.add(sparks); disposables.push(spg, spm);
  const SPK = [-17, 80];   // burst centre: just above the wand of the finished bench machine, clear of Dyson's face and hair
  const spD = Array.from({ length: NSP }, (_, i) => ({ a: PI * 2 * hash3(i, 1, 9), sp: 9 + hash3(i, 2, 9) * 13, ph: hash3(i, 3, 9) }));

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.1, distanceExponent: 1.5, thickness: 1.4, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.35; composer.addPass(gt); }
  composer.addPass(new OutputPass());

  const target = new THREE.Vector3();
  const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
  const mod = (a, n) => ((a % n) + n) % n;
  // framing: portrait stage -> width VW (>= 88) ; the visible bottom sits just under the floor line
  const VW = Math.max(88, 100 * aspect), ZM = (2 * halfW) / VW;
  // belt: a queue of prototypes waits offscreen-left behind Dyson's bench (ENTRY) and rides right. No wrap for normal play:
  // the queue is long enough (POOL * SP) to cover the whole travel, so the belt never goes empty mid-count and never shows a
  // stacked wrap. Bigger guesses travel a little further (more prototypes pass) but every guess lands on a filled belt.
  const ENTRY = -32, SP = 28;
  const EXIT = VW / 2 + 14;
  const LOOP = POOL * SP;
  const big = to > 3;
  // end phase: small guesses park exactly `to` prototypes centred on the belt; big guesses land with a filled belt
  const END_CENTER = 12;
  const TRAVEL = to <= 0 ? 0
    : big ? (END_CENTER + 2 * SP) - ENTRY + SP * Math.min(2, Math.floor(Math.log10(1 + delta) / 3))
    : (END_CENTER + (to - 1) * SP / 2) - ENTRY;
  function update(t) {
    const lv = lvAt(t);
    const cnt = t >= c1 ? to : Math.min(to > from ? to - 1 : to, Math.floor(cntAt(t)));
    const zoom = ZM * lerp(1.0, 1.025, smooth(seg(t, c1, TL.D)));
    target.set(-5, CAM_BOTTOM + halfH / zoom, 0);
    cam.position.copy(target).addScaledVector(dir, 800); cam.lookAt(target); cam.zoom = zoom; cam.updateProjectionMatrix();
    const scroll = lv * TRAVEL;
    for (let i = 0; i < NSL; i++) { const x = SLAT_X0 + mod(i * 4 + scroll, SLAT_SPAN); _m.compose(_v.set(x, BELT_TOP - 1, -5), _q, _one); slats.setMatrixAt(i, _m); }
    slats.instanceMatrix.needsUpdate = true;
    belt.forEach((r, i) => {
      let x = ENTRY - i * SP + scroll;
      if (big) { while (x > EXIT) x -= LOOP; }
      r.position.set(x, BELT_TOP, BELT_Z); r.rotation.y = -0.35;
      r.visible = to > 0 && x > -12 && x < VW / 2 + 5 && (big || i < to);
    });
    // finale: the prototype on the bench becomes the finished yellow one; cyclones spin; Dyson lifts his arms; sparkles
    const fin = t - c1;
    const fk = fin > 0 ? smooth(seg(fin, 0.02, 0.35)) : 0;
    const gk = fin > 0 ? smooth(seg(fin, 0.0, 0.42)) : 0;   // goggles pushed up onto the forehead as the count lands
    benchProto.visible = fk < 0.5; benchDone.visible = fk >= 0.5;
    const pop = fin > 0 ? Math.sin(PI * clamp01(seg(fin, 0.0, 0.45))) * 0.18 : 0;
    benchDone.scale.setScalar(1.15 * (1 + pop)); benchProto.scale.setScalar(1.15 * (1 + pop * 0.5));
    const spin = t * 2.2 + (fin > 0 ? fin * 9 : 0);
    for (const r of belt) if (r.userData.inner) r.userData.inner.rotation.y = spin;
    if (benchProto.userData.inner) benchProto.userData.inner.rotation.y = spin;
    if (benchDone.userData.inner) benchDone.userData.inner.rotation.y = spin * 1.6;
    // Dyson: works (small lean/bob) during the count, then straightens and raises his right arm at the guess
    const work = t > c0 && fin <= 0 ? Math.sin(t * 9) * 0.12 : 0;
    arms[1].rotation.x = -0.55 + work + 0.3 * fk;          // working: forearm forward onto the bench; reveal: drops to his side
    arms[0].rotation.z = -2.8 * gk;        // reveal: his outer (left) arm swings up into a victory cheer, nearly vertical, left of his head and inside the stage
    dyson.position.y = fin > 0 ? Math.abs(Math.sin(PI * clamp01(seg(fin, 0, 0.5)))) * 1.6 : Math.sin(t * 9) * 0.15 * (t > c0 ? 1 : 0);
    { const a = spg.attributes.position; const k0 = fin > 0 ? clamp01(fin / 1.0) : 0; const on = k0 > 0 && k0 < 1;
      spD.forEach((q, i) => { const tt = k0 * (0.45 + q.ph * 0.55); const r = q.sp * tt * (1 - 0.3 * tt);
        a.setXYZ(i, on ? SPK[0] + Math.cos(q.a) * r * 1.0 : -9999, on ? SPK[1] + Math.sin(q.a) * r * 0.9 - tt * tt * 6 : -9999, 16); });
      a.needsUpdate = true; spm.opacity = 0.95 * (1 - k0 * k0); }
    const ts = t - c1;
    return { count: Math.max(0, cnt), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  // Thousands-separator spacing: Press Start 2P is monospace (every glyph advances 1 em) and its comma ink only spans
  // x 0.125-0.5 em of its cell, so "1,148" shows a wide hole after the comma. Wrap each comma of the shared gold counter in a
  // span whose advance is 0.625 em (comma ink + one pixel gap), so the separator spacing matches the spacing between digits.
  
  update(0);
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) o.geometry?.dispose(); }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
