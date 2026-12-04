// Dec 2 (Kytheros Day 23) Q1: "Melania's hologram Christmas tree went dark at its debut... How many Christmas trees did the White House put up?"
// "Tree Lighting Stroll": a snowy night on the White House lawn. A voxel Melania Trump (tall, long swept brunette hair, strong arched brows,
// sharp cheekbones, scarlet belted coat, cream scarf, black stilettos) strides down the lantern-lit path in front of the glowing, wreath-hung
// White House while she flicks her gloved hand: with every count a Christmas tree pops up ahead of her on the lawn, its lights blinking on.
// The dark hologram tree (a bare ring of metal poles with one dead LED) stands behind her at the start, and gets left behind.
// The count is the trees. At the guess the whole lawn of lit trees twinkles in a wave, a gold star flares and she waves.
// At most CAP trees are built (the lawn is laid out for the player's guess, so 3 and 300 both look right); the counter runs on to the real guess.
// Count UP from 0. Never uses the answer.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, seg, clamp01, smooth, lerp } from './n27-rig.js';

export const UNIT = 'TREES';
export const UNIT1 = 'TREE';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.45, outStart: 3.2 };

const easeOutQuad = (k) => 1 - (1 - k) ** 2;
const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const CAP = 40, H0 = 0, AHEAD = 42, PATHZ = 20;

const C = {
  skin: '#e2a784', skinD: '#c27f60', skinL: '#efbf9f', blush: '#e8978b', lips: '#c2474a', lipsD: '#9d3438', brow: '#34200f', eyeW: '#fbfaf6', iris: '#2c5675', lash: '#7d4a3a',
  hair: '#4b2b1b', hairL: '#7a4a2b', hairH: '#9a6a3c', hairD: '#2e1a12',
  coat: '#d4252d', coatD: '#a31820', coatL: '#ef4a47', cream: '#f8f1e2', creamD: '#dccfb4', belt: '#15151c', gold: '#ffd23a', glove: '#17171f', hose: '#24242e', shoe: '#0d0d12',
  snow: '#e9f1ff', snowB: '#c9d8f4', snowD: '#a9bde6', grass: '#6a8f86',
  g1: '#1f6b3a', g2: '#2a8546', g3: '#175a30', trunk: '#5b3a22',
  wh: '#cfd6ec', whD: '#aab4d2', whDD: '#8691b6', stone: '#9aa3bb', roof: '#4a5068', glass: '#ffd27a', glassD: '#c98a3a', brick: '#a8503a',
  steel: '#58617d', steelL: '#8993b2', steelD: '#363c52', lampB: '#1b1d29', hedge: '#17432f', hedgeL: '#235a40',
};
const LIGHTS = ['#ff4a3a', '#ffd23a', '#4ac8ff', '#fff1c0', '#7dff8a'];

// ---------------------------------------------------------------- Melania (faces +x). Parts: head (pivot = base of neck), body, 2 arms (pivot = shoulder), 2 legs (pivot = hip).
function headVox() {
  const v = new Vox();
  const HZ = [1, 1, 2, 3, 3, 4, 4, 3, 3, 3, 3];            // face half-width per row (chin -> brow): long face, high cheekbones
  for (let y = 0; y <= 10; y++) for (let z = -HZ[y]; z <= HZ[y]; z++) for (let x = -4; x <= 3; x++) {
    if (Math.abs(z) === HZ[y] && x <= -4) continue;
    if (y <= 1 && x < -1) continue;
    let c = C.skin; const h = hash3(x, y, z); if (h > 0.9) c = C.skinL; else if (h < 0.06) c = C.skinD;
    v.set(x, y, z, c);
  }
  v.box(-1, -5, -1, 1, -1, 1, C.skin); v.box(-1, -5, -1, 0, -2, 1, C.skinD);   // neck
  v.set(3, 0, 0, C.skin); v.set(3, 1, 0, C.skinL);
  for (const s of [-1, 1]) {
    v.set(3, 3, s * 3, C.skinD); v.set(3, 4, s * 3, C.blush); v.set(2, 4, s * 4, C.blush); v.set(3, 5, s * 4, C.skinL); v.set(3, 6, s * 4, C.skinL);   // hollow + cheekbone
    v.set(3, 6, s * 1, C.eyeW); v.set(3, 6, s * 2, C.iris); v.set(3, 6, s * 3, C.eyeW); v.set(3, 5, s * 2, C.skinD);
    v.set(3, 7, s * 1, C.lash); v.set(3, 7, s * 2, C.lash); v.set(3, 7, s * 3, C.lash);
    v.set(3, 8, s * 1, C.skinD); v.set(3, 8, s * 2, C.brow); v.set(3, 8, s * 3, C.brow); v.set(2, 9, s * 4, C.brow);
  }
  // long straight nose
  v.set(3, 4, 0, C.skinL); v.set(3, 5, 0, C.skinL); v.set(4, 3, 0, C.skinL); v.set(4, 4, 0, C.skin); v.set(4, 5, 0, C.skin); v.set(3, 6, 0, C.skin);
  v.set(3, 3, 1, C.skinD); v.set(3, 3, -1, C.skinD); v.set(3, 4, 1, C.skinD); v.set(3, 4, -1, C.skinD);
  // composed little smile
  v.set(3, 2, -1, C.lips); v.set(3, 2, 0, C.lips); v.set(3, 2, 1, C.lips); v.set(3, 1, 0, C.lipsD); v.set(3, 2, -2, C.skinD); v.set(3, 2, 2, C.skinD);
  v.set(4, 2, 0, C.lips);
  // ---- hair: voluminous brunette, side-swept over the brow on the far side, long soft waves behind and beside the face
  const hair = (x, y, z) => { const h = hash3(x, y, z + 7); return h > 0.86 ? C.hairH : h > 0.62 ? C.hairL : h < 0.14 ? C.hairD : C.hair; };
  for (let x = -7; x <= 4; x++) for (let y = 6; y <= 14; y++) for (let z = -6; z <= 6; z++) {
    const d = ((x + 1.5) / 6.4) ** 2 + ((y - 7.2) / 5.4) ** 2 + (z / 5.6) ** 2; if (d > 1) continue;
    if (x >= 2 && y <= 10) { const lim = z <= -1 ? 8 : z <= 1 ? 9 : 10; if (y < lim) continue; }   // forehead stays open on the near side
    if (x >= 1 && y <= 8 && Math.abs(z) < 5 && y < 9) continue;
    v.set(x, y, z, hair(x, y, z));
  }
  for (let z = -5; z <= 5; z++) for (let x = -7; x <= -4; x++) {                           // back curtain
    const bot = -9 + Math.round(1.6 * Math.sin(z * 1.1 + 0.4)) - (Math.abs(z) >= 4 ? 2 : 0);
    const topY = x <= -6 ? 10 : 8; for (let y = bot; y <= topY; y++) { if (x === -4 && y > 5) continue; if (Math.abs(z) === 5 && x >= -5 && y > 6) continue; v.set(x, y, z, hair(x, y, z)); }
  }
  for (const s of [-1, 1]) for (let x = -5; x <= (s > 0 ? -2 : 0); x++) for (let z = 4; z <= 5; z++) {          // side curtains framing the face
    const bot = -4 + Math.round(1.2 * Math.sin(x * 1.3 + (s > 0 ? 0 : 2))) + (x < -2 ? -1 : 0);
    for (let y = bot; y <= 8; y++) { if (z === 4 && y > 3 && x > -2) continue; v.set(x, y, s * z, hair(x, y, s * z)); }
  }
  // soft wave ends curling forward over the shoulder on the near side
  for (let k = 0; k < 4; k++) { v.set(-4 + k, -5 - (k & 1), 5, C.hairL); v.set(-4 + k, -6 - (k & 1), 5, C.hair); }
  // navy wide-brim hat (her inauguration-day signature), tipped low over the brow
  { const hy = 9, HAT = '#1f2a58', HATL = '#33427f', HATD = '#141c3d';
    for (let x = -11; x <= 9; x++) for (let z = -9; z <= 9; z++) { const d = (x + 1) ** 2 / 100 + z * z / 72; if (d > 1) continue; const yy = hy + 5 - Math.round(Math.max(0, x - 1) * 0.28) + (x < -4 ? Math.round((-4 - x) * 0.15) : 0);
      v.set(x, yy, z, d > 0.82 ? HATD : (hash3(x, 5, z) > 0.8 ? HATL : HAT)); if (d < 0.9) v.set(x, yy + 1, z, hash3(x, 6, z) > 0.8 ? HATL : HAT); }
    for (let x = -5; x <= 3; x++) for (let z = -4; z <= 4; z++) { const d = (x + 1) ** 2 / 25 + z * z / 18; if (d > 1) continue; for (let y = hy + 7; y <= hy + 9; y++) v.set(x, y, z, y === hy + 9 ? HATL : HAT); }
    for (let x = -5; x <= 3; x++) for (let z = -4; z <= 4; z++) { const d = (x + 1) ** 2 / 25 + z * z / 18; if (d <= 1 && d > 0.55) v.set(x, hy + 7, z, C.cream); }   // pale band
  }
  return v;
}
function bodyVox() {
  const v = new Vox();
  const row = (y, hz, xf, xb, col) => { for (let z = -hz; z <= hz; z++) for (let x = xb; x <= xf; x++) { if (Math.abs(z) === hz && (x === xb || x === xf) && hz > 2) continue; const h = hash3(x, y, z); v.set(x, y, z, typeof col === 'function' ? col(x, y, z) : (h > 0.88 ? C.coatL : h < 0.1 ? C.coatD : col)); } };
  for (let y = 13; y <= 24; y++) { const k = 24 - y; row(y, Math.round(5 + k * 0.19), Math.round(3 + k * 0.14), -Math.round(3 + k * 0.14), C.coat); }
  for (let y = 25; y <= 30; y++) { const k = (y - 24) / 6; row(y, Math.round(5 - k), 3 - (k > 0.5 ? 1 : 0), -3 + (k > 0.5 ? 1 : 0), C.coat); }
  row(31, 4, 2, -2, C.belt); for (const z of [-1, 0, 1]) v.set(3, 31, z, C.gold); v.set(3, 32, 0, C.gold); v.set(3, 30, 0, C.gold);
  for (let y = 32; y <= 37; y++) row(y, 4, y >= 33 && y <= 35 ? 4 : 3, -3, C.coat);
  for (let y = 38; y <= 40; y++) row(y, 4, 3, -3, C.coat);
  // hem stripe, pocket flaps, buttons, notched lapel
  for (let z = -7; z <= 7; z++) for (let x = -5; x <= 5; x++) if (v.has(x, 13, z)) v.set(x, 13, z, C.coatD);
  for (const s of [-1, 1]) { for (let x = -1; x <= 2; x++) v.set(x, 22, s * (v.has(x, 22, s * 6) ? 6 : 5), C.coatD); v.set(2, 25, s * 5, C.coatD); }
  for (const y of [34, 28, 22, 17]) { v.set(4, y, -1, C.gold); v.set(4, y, 1, C.gold); }
  for (let y = 34; y <= 40; y++) { v.set(4, y, -3 + (y - 34) * 0.0, C.coatD); }
  // cream scarf wrapped round the neck + a red stripe
  for (let y = 40; y <= 42; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 3 && Math.abs(z) === 3) continue; if (y === 42 && (Math.abs(x) > 2 || Math.abs(z) > 2)) continue; v.set(x, y, z, y === 41 ? C.coat : (hash3(x, y, z) > 0.8 ? C.creamD : C.cream)); }
  for (let z = -1; z <= 1; z++) { v.set(4, 38, z, C.cream); v.set(4, 37, z, C.cream); v.set(4, 36, z, C.creamD); }   // scarf tail
  return v;
}
function armVox() {
  const v = new Vox();
  for (let y = 1; y >= -17; y--) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { if (y === 1 && (Math.abs(x) + Math.abs(z)) > 1) continue; const h = hash3(x, y, z + 3); v.set(x, y, z, h > 0.9 ? C.coatL : h < 0.1 ? C.coatD : C.coat); }
  for (let y = -14; y >= -16; y--) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, y === -15 ? C.creamD : C.cream);
  v.box(-1, -17, -1, 1, -19, 1, C.glove); v.box(0, -20, 0, 1, -21, 1, C.glove); v.set(1, -19, 0, C.glove); v.set(2, -19, 0, C.glove);
  return v;
}
function legVox() {
  const v = new Vox();
  for (let y = 0; y >= -20; y--) { const w = y > -14 ? 1 : 1; for (let x = -w; x <= w; x++) for (let z = -1; z <= 1; z++) { if (y < -15 && x === -1) continue; v.set(x, y, z, hash3(x, y, z) > 0.85 ? '#34343f' : C.hose); } }
  v.box(-2, -22, -1, 1, -21, 1, C.shoe); v.box(0, -23, -1, 3, -22, 1, C.shoe); v.box(3, -24, 0, 5, -23, 0, C.shoe); v.set(4, -24, 1, C.shoe); v.set(4, -24, -1, C.shoe);
  v.box(-2, -24, 0, -2, -23, 0, C.shoe);                        // stiletto
  v.set(-1, -21, 0, C.shoe);
  return v;
}

// ---------------------------------------------------------------- Christmas tree (base at y=0, centred on x=z=0)
function treeVox(h, seed) {
  const v = new Vox(); const R = h * 0.235; const top = h - 3;
  v.box(0, 0, 0, 1, 3, 1, C.trunk);
  const rad = (y) => { const k = (y - 3) / (top - 3); const tier = ((y - 3) % 6) / 6; return Math.max(0.6, R * (1 - k) ** 0.92 * (0.74 + 0.26 * (1 - tier))); };
  for (let y = 3; y <= top; y++) { const r = rad(y); const ri = Math.ceil(r); for (let x = -ri; x <= ri + 1; x++) for (let z = -ri; z <= ri + 1; z++) { const d = Math.hypot(x - 0.5, z - 0.5); if (d > r) continue;
    const hh = hash3(x + seed, y, z); v.set(x, y, z, hh > 0.7 ? C.g2 : hh < 0.28 ? C.g3 : C.g1); } }
  const cells = [...v.m.values()].filter((c) => c.y > 3);
  for (const c of cells) if (!v.has(c.x, c.y + 1, c.z) && !v.has(c.x, c.y + 2, c.z) && hash3(c.x, c.y, c.z + seed) > 0.78) v.set(c.x, c.y, c.z, hash3(c.z, c.y, c.x) > 0.5 ? C.snow : C.snowB);
  // baubles (solid) and lights (glow) on the surface
  let n = 0;
  for (let y = 6; y < top - 1; y += 2) { const r = rad(y) + 0.6; for (let q = 0; q < 3; q++) { const a = y * 1.7 + q * 2.1 + seed; const x = Math.round(0.5 + Math.cos(a) * r), z = Math.round(0.5 + Math.sin(a) * r);
      const col = LIGHTS[(n++ + seed) % 5]; if (q === 0) v.set(x, y, z, n % 2 ? C.coat : C.gold); else v.set(x, y, z, col, true); } }
  v.set(0, top + 1, 0, C.gold, true); v.set(1, top + 1, 0, C.gold, true); v.set(0, top + 1, 1, C.gold, true); v.set(1, top + 1, 1, C.gold, true);
  v.set(0, top + 2, 0, '#fff6c0', true); v.set(1, top + 2, 1, '#fff6c0', true); v.set(0, top + 3, 1, C.gold, true);
  return v;
}
// ---------------------------------------------------------------- dark hologram tree: a bare ring of metal poles
function polesVox() {
  const v = new Vox(); const Hh = 44;
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z); if (d <= 6.6) { v.set(x, 0, z, d > 5.4 ? C.steelL : C.steel); if (d <= 5.4) v.set(x, 1, z, C.steelD); } }
  for (let p = 0; p < 7; p++) { const a = p / 7 * Math.PI * 2 + 0.3;
    for (let y = 2; y <= Hh; y++) { const r = 5.2 * (1 - (y - 2) / (Hh - 2) * 0.82); v.set(Math.round(Math.cos(a) * r), y, Math.round(Math.sin(a) * r), y % 9 === 0 ? C.steelL : C.steel); }
    const r = 5.2 * 0.18; v.set(Math.round(Math.cos(a) * r), Hh + 1, Math.round(Math.sin(a) * r), C.steelL); }
  for (let y of [10, 20]) { const r = 5.2 * (1 - (y - 2) / (Hh - 2) * 0.82); for (let a = 0; a < Math.PI * 2; a += 0.12) v.set(Math.round(Math.cos(a) * r), y, Math.round(Math.sin(a) * r), C.steelD); }
  v.box(-1, 2, -1, 1, 6, 1, C.steelD);                                   // projector housing
  return v;
}
function ledVox() { const v = new Vox(); v.set(0, 0, 0, '#7fe8ff', true); return v; }

// ---------------------------------------------------------------- scenery
function whiteHouseVox() {                                            // local x: portico centred at 0; front face at z=0
  const v = new Vox(); const X0 = -112, X1 = 70;
  const wall = (x, y, z) => (y >= 31 ? C.whD : (y <= 8 ? (((x + 100) >> 3) + (y >> 1)) & 1 ? C.whDD : C.whD : (hash3(x, y, z) > 0.93 ? C.whD : C.wh)));
  for (let x = X0; x <= X1; x++) for (let y = 0; y <= 33; y++) for (let z = -4; z <= 0; z++) v.set(x, y, z, wall(x, y, z));
  for (let x = X0; x <= X1; x++) { for (let z = -5; z <= 1; z++) { v.set(x, 31, z, C.wh); v.set(x, 32, z, C.whD); } v.set(x, 30, 1, C.whD); }
  // balustrade + roof
  for (let x = X0; x <= X1; x++) { v.set(x, 33, 1, C.wh); v.set(x, 36, 1, C.wh); if ((x & 3) === 0) for (let y = 34; y <= 35; y++) v.set(x, y, 1, C.wh); }
  for (let x = X0; x <= X1; x++) for (let z = -4; z <= 0; z++) v.set(x, 34, z, C.roof);
  for (const cx of [-96, -52, 36, 58]) for (let y = 34; y <= 43; y++) { v.box(cx, y, -3, cx + 3, y, -1, hash3(cx, y, 2) > 0.5 ? C.brick : '#8c3f2e'); }
  // windows (lit): ground floor and state floor, with cross mullions; wreath + bow above every state-floor window
  for (let bx = X0 + 4; bx <= X1 - 6; bx += 9) { if (bx > -34 && bx < 30) continue;
    for (const [y0, hgt] of [[12, 8], [22, 8]]) {
      for (let x = bx; x < bx + 5; x++) for (let y = y0; y < y0 + hgt; y++) { const mull = x === bx + 2 || y === y0 + 3 || y === y0 + 4; v.set(x, y, 1, mull ? C.creamD : (y > y0 + 4 ? C.glass : '#ffbe5e'), !mull); }
      for (let x = bx - 1; x <= bx + 5; x++) { v.set(x, y0 + hgt, 1, C.whD); v.set(x, y0 - 1, 1, C.whD); }
      if (y0 === 22) { // wreath: ring of greens with a red bow and a few gold dots
        const wx = bx + 2, wy = y0 + 4; for (let a = 0; a < 6.28; a += 0.4) v.set(wx + Math.round(Math.cos(a) * 3.2), wy + Math.round(Math.sin(a) * 3.2), 2, hash3(wx, a * 5, 1) > 0.5 ? C.g2 : C.g1);
        v.set(wx, wy - 3, 2, C.coat); v.set(wx - 1, wy - 4, 2, C.coat); v.set(wx + 1, wy - 4, 2, C.coat); v.set(wx, wy - 4, 3, C.coatL);
        for (let a = 0.2; a < 6.28; a += 1.3) v.set(wx + Math.round(Math.cos(a) * 3.2), wy + Math.round(Math.sin(a) * 3.2), 3, C.gold, true);
      } } }
  // portico: 6 columns under a triangular pediment, steps and garlands
  for (let x = -26; x <= 26; x++) for (let y = 0; y <= 34; y++) for (let z = 1; z <= 2; z++) if (y <= 31) v.set(x, y, z, y <= 8 ? C.whDD : (hash3(x, y, z) > 0.9 ? C.whD : C.wh));
  for (let x = -26; x <= 26; x++) for (let y = 12; y <= 30; y++) { if (Math.abs(x) % 9 > 1 || y % 9 < 5) { /* door/window glow behind columns */ } }
  for (const cx of [-22, -13, -4, 4, 13, 22]) { for (let y = 3; y <= 36; y++) for (let x = cx - 1; x <= cx + 1; x++) for (let z = 8; z <= 10; z++) { if (Math.abs(x - cx) === 1 && Math.abs(z - 9) === 1 && (y < 5 || y > 34)) { } v.set(x, y, z, x === cx + 1 ? C.whD : C.wh); }
    for (let x = cx - 2; x <= cx + 2; x++) for (let z = 7; z <= 11; z++) { v.set(x, 3, z, C.whD); v.set(x, 37, z, C.wh); } }
  for (let x = -27; x <= 27; x++) for (let z = 5; z <= 12; z++) { v.set(x, 2, z, C.whD); v.set(x, 38, z, C.wh); v.set(x, 39, z, C.whD); }
  for (let x = -28; x <= 28; x++) for (let z = 12; z <= 14; z++) { v.set(x, 0, z, C.whDD); v.set(x, 1, z, C.whD); }
  for (let k = 0; k <= 12; k++) for (let x = -28 + k; x <= 28 - k; x++) for (let z = 5; z <= 12; z++) { if (z > 6 && z < 11 && k > 0) continue; v.set(x, 40 + k, z, k === 12 ? C.whD : C.wh); }
  for (let k = 0; k <= 9; k++) for (let x = -(21 - k * 2); x <= 21 - k * 2; x++) v.set(x, 42 + k, 12, x === -(21 - k * 2) || x === 21 - k * 2 ? C.whD : C.whDD);
  { const wx = 0, wy = 46; for (let a = 0; a < 6.28; a += 0.25) { v.set(wx + Math.round(Math.cos(a) * 5.4), wy + Math.round(Math.sin(a) * 5.4), 13, hash3(a * 9, 3, 3) > 0.5 ? C.g2 : C.g1); v.set(wx + Math.round(Math.cos(a) * 4.5), wy + Math.round(Math.sin(a) * 4.5), 13, C.g1); }
    for (let x = -2; x <= 2; x++) for (let y = -6; y <= -4; y++) v.set(wx + x, wy + y, 14, Math.abs(x) === 0 && y === -5 ? C.coatL : C.coat);
    for (let a = 0.2; a < 6.28; a += 0.9) v.set(wx + Math.round(Math.cos(a) * 5.4), wy + Math.round(Math.sin(a) * 5.4), 14, C.gold, true); }
  // garlands swagged between the columns, with lights
  for (let c = 0; c < 5; c++) { const xa = [-22, -13, -4, 4, 13][c] , xb = [-13, -4, 4, 13, 22][c]; for (let x = xa; x <= xb; x++) { const k = (x - xa) / (xb - xa); const y = 33 - Math.round(4 * Math.sin(k * Math.PI)); v.set(x, y, 11, C.g1); v.set(x, y - 1, 11, C.g2); if (((x - xa) & 1) === 0) v.set(x, y - 1, 12, LIGHTS[(x + 40) % 5], true); } }
  // lit doorway + windows behind the columns
  for (const wx of [-18, -9, 0, 9, 18]) for (let x = wx - 1; x <= wx + 1; x++) for (let y = 4; y <= 26; y++) if (y <= 14 || (y >= 18)) v.set(x, y, 3, y < 14 ? '#ff9f4a' : C.glass, true);
  return v;
}
function hedgeVox(n, seed) { const v = new Vox(); for (let x = 0; x < n * 4; x++) for (let y = 0; y < 9; y++) for (let z = 0; z < 5; z++) { const top = 6 + Math.round(2 * Math.sin(x * 0.7 + seed)); if (y > top) continue; if ((x % 4 === 0 || x % 4 === 3) && y > top - 2 && z < 1) continue; v.set(x, y, z, y >= top ? (hash3(x, y, z) > 0.4 ? C.snow : C.snowB) : hash3(x, y, z) > 0.6 ? C.hedgeL : C.hedge); }
  for (let x = 0; x < n * 4; x += 5) v.set(x, 5 + (x & 1), 5, LIGHTS[(x / 5 + seed) % 5 | 0], true); return v; }
function lampVox() { const v = new Vox();
  v.box(-2, 0, -2, 2, 1, 2, C.lampB); v.box(-1, 2, -1, 1, 4, 1, C.lampB); v.box(0, 5, 0, 0, 30, 0, C.lampB); v.box(-1, 5, -1, 1, 6, 1, C.lampB);
  v.box(-2, 31, -2, 2, 31, 2, C.lampB); v.box(-1, 32, -1, 1, 36, 1, '#ffe29a', true); v.box(-2, 32, -2, 2, 32, 2, '#ffe29a', true); v.box(-2, 37, -2, 2, 37, 2, C.lampB); v.box(-1, 38, -1, 1, 38, 1, C.lampB); v.set(0, 39, 0, C.lampB);
  for (let y = 33; y <= 36; y++) { v.set(-2, y, -2, C.lampB); v.set(2, y, -2, C.lampB); v.set(-2, y, 2, C.lampB); v.set(2, y, 2, C.lampB); }
  for (let a = 0; a < 6.28; a += 0.45) v.set(Math.round(Math.cos(a) * 4), 16 + Math.round(Math.sin(a) * 4), 2, hash3(a * 7, 1, 2) > 0.5 ? C.g2 : C.g1);
  v.set(0, 12, 3, C.coat); v.set(-1, 11, 3, C.coat); v.set(1, 11, 3, C.coat); v.set(0, 11, 4, C.coatL);
  for (let y = 38; y >= 38; y--) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) v.set(x, 39, z, hash3(x, 1, z) > 0.3 ? C.snow : C.snowB);
  return v; }
function groundVox(x0, x1) { const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = -70; z <= 90; z++) { const h = hash3(x, 5, z); const onPath = z >= PATHZ - 6 && z <= PATHZ + 6;
    let c = onPath ? (((x >> 2) + (z >> 2)) & 1 ? '#c4cfe6' : '#b3c0dc') : (h > 0.88 ? C.snow : h < 0.22 ? C.snowD : C.snowB);
    if (onPath && (x & 3) === 0) c = '#8e9bbc'; if (onPath && (z + 100) % 4 === 0 && ((x >> 2) & 1)) c = '#8e9bbc';
    if (!onPath && z > PATHZ + 6 && h > 0.74) c = C.snow;
    v.set(x, -1, z, c); if (!onPath && h > 0.5 && z > -62) v.set(x, 0, z, hash3(x, 9, z) > 0.55 ? C.snow : C.snowB); }
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 10, lite = false }) {
  const R = rig({ canvas, W, H, lite, VW: Math.min(110, Math.max(74, 82 * W / H)), exposure: 0.95, envI: 0.45, ao: 0.4, shadow: 2048 });
  const { THREE: T, scene, ov, cam, vobj, geoOf, objOf, glow, look, cubes, particles } = R;
  const { c0, c1, D } = TL; const cEnd = to <= 3 ? Math.min(c1, 1.7) : c1;
  const N = Math.max(1, Math.min(CAP, Math.round(to))); const S = Math.min(14, N >= CAP ? 2.4 : 2.4 + (CAP - N) * 0.33); const L = N * S;
  const frac = (t) => (to > from ? easeOutQuad(seg(t, c0, cEnd)) : 1);
  const spawnT = (i) => c0 + (cEnd - c0) * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, (i + 1) / N))));
  const camXat = (t) => H0 + L * frac(t) + 20;

  // ---- sky & light
  scene.fog = null;
  const key = R.keyLight('#b8cdff', 1.45, [-50, 80, 70], 78);
  const warm = new T.DirectionalLight('#ffb36a', 0.6); warm.position.set(70, 26, 60); scene.add(warm);
  const hemi = new T.HemisphereLight('#8aa4e8', '#3a4a78', 0.55); scene.add(hemi);

  // ---- static world
  const world = new T.Group(); scene.add(world);
  const gnd = objOf(geoOf(groundVox(H0 - 130, H0 + L + 130), { jitter: 0.04 }), false); world.add(gnd);
  // White House (parallax group)
  const bg = new T.Group(); scene.add(bg);
  const wh = vobj(whiteHouseVox(), { jitter: 0.03, shadow: false }); wh.position.set(0, 0, -50); bg.add(wh);
  // hedges and lamps
  const hedges = new T.Group(); world.add(hedges);
  const hGeom = [geoOf(hedgeVox(10, 1), { jitter: 0.05 }), geoOf(hedgeVox(8, 3), { jitter: 0.05 })];
  const hm = (g, x, z) => { const o = objOf(g, true); o.position.set(x, 0, z); hedges.add(o); return o; };
  for (let x = H0 - 120, k = 0; x < H0 + L + 80; x += 38, k++) hm(hGeom[k & 1], x, -36);
  const lampG = geoOf(lampVox(), { jitter: 0.03 }); const lamps = [];
  for (let x = H0 - 60; x <= H0 + L + 100; x += 66) { const o = objOf(lampG, true); o.position.set(x, 0, PATHZ - 10); world.add(o); lamps.push(o);
    const g = glow('#ffcf7a', 26, 0.5, world); g.position.set(x, 34, PATHZ - 7); }
  // the dark hologram tree + its one dying LED
  const poles = vobj(polesVox(), { jitter: 0.03, mat: 'metal' }); poles.position.set(H0 + 20, 0, PATHZ - 12); world.add(poles);
  const ledG = geoOf(ledVox(), { jitter: 0 }); const leds = []; for (let p = 0; p < 7; p++) { const a = p / 7 * Math.PI * 2 + 0.3; const o = objOf(ledG, false); o.scale.setScalar(1.3); o.position.set(H0 + 20 + Math.round(Math.cos(a) * 0.94), 46, PATHZ - 12 + Math.round(Math.sin(a) * 0.94)); world.add(o); leds.push(o); }
  const holoM = new T.MeshBasicMaterial({ color: '#6fe9ff', wireframe: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  const holoG = new T.ConeGeometry(15, 40, 9, 6, true); R.disposables.push(holoM, holoG);
  const holo = new T.Mesh(holoG, holoM); holo.position.set(H0 + 20, 25, PATHZ - 12); world.add(holo);
  const holoGlow = glow('#6fe9ff', 46, 0, world); holoGlow.position.set(H0 + 20, 24, PATHZ - 6);
  // back-row decorative magnolias with lights would clutter the count: keep the lawn clean for the trees.

  // ---- trees (pop up ahead of her, one per count)
  const variants = [30, 40, 34, 44].map((h, i) => { const g = geoOf(treeVox(h, i * 3 + 1), { jitter: 0.05 }); return { h, g }; });
  const trees = [];
  const ROWZ = [4, -6, -16];
  for (let i = 0; i < N; i++) {
    const vr = variants[(i * 7 + (i >> 2)) % 4]; const row = i % 3;
    const x = H0 + AHEAD + (i + 1) * S + (hash3(i, 4, 1) - 0.5) * 1.2; const z = ROWZ[row] + (hash3(i, 2, 8) - 0.5) * 2.5;
    const grp = new T.Group(); grp.position.set(x, 0, z); world.add(grp);
    const sol = new T.Mesh(vr.g.solid, R.solidMat); sol.castShadow = true; sol.receiveShadow = true; sol.position.set(-0.5, 0, -0.5); grp.add(sol);
    const gm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); R.disposables.push(gm);
    const gl = new T.Mesh(vr.g.glow, gm); gl.position.copy(sol.position); grp.add(gl);
    const halo = glow('#ffc766', vr.h * 1.05, 0.0, grp); halo.position.set(0, vr.h * 0.45, 5); halo.userData.base = 0.08;
    trees.push({ grp, gm, halo, x, z, h: vr.h, t0: spawnT(i) });
  }
  // pop sparkles
  const SP = 7; const spMat = new T.MeshBasicMaterial({ toneMapped: false }); R.disposables.push(spMat);
  const sparks = cubes(N * SP, 1, spMat, world); const SPC = ['#fff6c0', '#ffd23a', '#ff6a5a', '#9fe4ff']; for (let k = 0; k < N * SP; k++) sparks.setColorAt(k, new T.Color(SPC[k % 4]));
  const dm = new T.Object3D();
  // final star flare over the newest tree
  const flare = glow('#ffe39a', 34, 0, world); const flare2 = glow('#ffffff', 14, 0, world);

  // ---- Melania rig
  const hero = new T.Group(); world.add(hero);
  const body = vobj(bodyVox(), { jitter: 0.04 }); hero.add(body);
  const headG = new T.Group(); headG.position.set(1, 44, 0); headG.scale.setScalar(1.35); hero.add(headG); const head = vobj(headVox(), { jitter: 0.04 }); head.position.set(0, 0, 0); headG.add(head);
  const mkArm = (z) => { const g = new T.Group(); g.position.set(0, 39, z); hero.add(g); const m = vobj(armVox(), { jitter: 0.04 }); g.add(m); return g; };
  const armN = mkArm(6), armF = mkArm(-6);
  const mkLeg = (z) => { const g = new T.Group(); g.position.set(0, 24, z); hero.add(g); const m = vobj(legVox(), { jitter: 0.04 }); g.add(m); return g; };
  const legN = mkLeg(2), legF = mkLeg(-2);
  hero.scale.setScalar(0.88);
  // contact shadow blob (feet) so she never floats
  const blob = glow('#0b1022', 16, 0.0, world); blob.rotation.x = -Math.PI / 2; blob.material.blending = T.NormalBlending; blob.material.opacity = 0.45;

  // ---- snow (screen-space overlay)
  const NS = lite ? 60 : 110; const snow = particles(NS, '#f2f6ff', 0.9, 0.85);
  const STRIDE = 17;

  const heroXat = (t) => H0 + L * frac(t);
  function update(t) {
    const cnt = from + (to - from) * frac(t); const k = seg(t, c0, cEnd); const done = t >= cEnd - 1e-6; const ts = t - cEnd;
    const hx = heroXat(t); const dx = (heroXat(t + 0.02) - heroXat(t - 0.02)) / 0.04; const vel = Math.abs(dx);
    const walk = clamp01(vel / 28) ** 0.7; const ph = hx / STRIDE * Math.PI;
    hero.position.set(hx, -Math.abs(Math.cos(ph)) * 0.9 * walk * 0.88, PATHZ);
    const sw = Math.sin(ph) * 0.46 * walk;
    legN.rotation.z = sw; legF.rotation.z = -sw;
    // arms: the near hand flicks forward at each tree; once the count lands she waves
    const ex = done ? smooth(seg(ts, 0.0, 0.4)) : 0;
    const flickA = N <= 14 ? 0.3 : 0.1; const fph = (frac(t) * N) % 1;
    const point = smooth(seg(t, c0 - 0.1, c0 + 0.2)) * (1 - ex);
    armN.rotation.z = lerp(-sw * 0.8, 1.15 + flickA * Math.exp(-fph * 5) , point) * (1 - ex) + ex * (1.95 + 0.3 * Math.sin(ts * 13));
    armN.rotation.x = 0;
    armF.rotation.z = sw * 0.9 * (1 - ex) + ex * 0.15;
    headG.rotation.y = -0.8 - 0.15 * ex; headG.rotation.z = 0.04 + 0.04 * ex + 0.012 * Math.sin(ph * 2) * walk; headG.rotation.x = 0.03;
    hero.rotation.y = 0.18 - 0.1 * ex;
    blob.position.set(hx, 0.3, PATHZ + 1);
    // trees
    let newest = null;
    for (let i = 0; i < trees.length; i++) { const tr = trees[i]; const a = t - tr.t0;
      if (a < 0) { tr.grp.visible = false; continue; } tr.grp.visible = true; newest = tr;
      const e = easeOutBack(seg(a, 0, 0.34)); const sq = 1 + 0.12 * Math.sin(seg(a, 0, 0.34) * Math.PI) ;
      tr.grp.scale.set(Math.max(0.001, e / sq), Math.max(0.001, e * sq), Math.max(0.001, e / sq));
      const lit = smooth(seg(a, 0.16, 0.5)); const tw = done ? 0.72 + 0.28 * Math.sin(ts * 11 - tr.x * 0.33) : 1;
      const chase = done ? Math.exp(-Math.pow((ts * 120 - (tr.x - (H0 + AHEAD))), 2) / 1200) : 0;   // a wave of light sweeps along the row
      const b = 0.12 + lit * (0.9 * tw + 0.5 * chase); tr.gm.color.setScalar(b);
      tr.halo.material.opacity = tr.halo.userData.base * lit * (done ? (0.55 + 0.45 * tw + 0.5 * chase) : 1);
      tr.halo.scale.setScalar(1 + 0.3 * chase);
    }
    // sparkles
    for (let i = 0; i < trees.length; i++) { const tr = trees[i]; const a = t - tr.t0;
      for (let j = 0; j < SP; j++) { const id = i * SP + j; if (a < 0.1 || a > 0.75) { dm.scale.setScalar(0); } else { const kk = (a - 0.1) / 0.65; const ang = j * 0.9 + i * 2.1; const sp = 6 + 8 * hash3(i, j, 2);
          dm.position.set(tr.x + Math.cos(ang) * sp * kk * 0.7, tr.h * 0.62 + Math.sin(ang) * sp * kk * 0.8 - 14 * kk * kk + 5 * kk, tr.z + 5 + Math.cos(ang * 2) * 2); dm.scale.setScalar((j & 1 ? 1.0 : 0.7) * (1 - kk) ** 0.7 * 1.4); dm.rotation.set(kk * 6, kk * 5, 0); }
        dm.updateMatrix(); sparks.setMatrixAt(id, dm.matrix); } }
    sparks.instanceMatrix.needsUpdate = true;
    // camera first (the flare below clamps to the view)
    const cx = camXat(t) - 4; look(cx, 31, 0, 1);
    // final flare
    { const kk = seg(ts, 0, 0.9); const nx = newest ? newest.x : hx + AHEAD; const ny = newest ? newest.h + 4 : 30;
      flare.position.set(Math.min(nx, cx + R.VW * 0.3), ny, (newest ? newest.z : 0) + 6); flare2.position.copy(flare.position); const pulse = done ? Math.sin(kk * Math.PI) ** 0.8 : 0;
      flare.material.opacity = 0.75 * pulse; flare2.material.opacity = 0.9 * pulse; flare.scale.setScalar(0.6 + 1.1 * kk); flare2.scale.setScalar(0.5 + 0.9 * kk); }
    // hologram: on at the start, glitches, then goes dark for good (bare poles left)
    { const on = t < 0.12 ? 1 : t < 0.42 ? (Math.floor(t * 37) % 3 !== 0 ? 0.35 + 0.5 * (1 - seg(t, 0.12, 0.42)) : 0) : 0;
      holoM.opacity = 0.55 * on; holoGlow.material.opacity = 0.35 * on; holo.rotation.y = t * 1.4; holo.visible = on > 0; holo.position.x = H0 + 20 + (on > 0 && t > 0.12 ? (hash3(Math.floor(t * 37), 1, 1) - 0.5) * 1.2 : 0); }
    // dying hologram LED: one stuttering blink at the very start, then dark
    for (const o of leds) o.visible = (t > 0.44 && t < 0.5) || (t > 0.56 && t < 0.58);
    // camera, parallax, snow
    bg.position.x = cx - Math.min(0.45, 40 / L) * (cx - (H0 + L + 20)); bg.position.y = 0;
    key.position.set(cx - 50, 80, 70); key.target.position.set(cx, 20, 0); key.target.updateMatrixWorld();
    { const pos = snow.geometry.attributes.position; const w = R.VW + 12, h = R.hh * 2 + 16;
      for (let i = 0; i < NS; i++) { const sp = 9 + 8 * hash3(i, 1, 1); const x = ((hash3(i, 0, 0) * w + t * (4 + 3 * hash3(i, 2, 2)) + Math.sin(t * 1.3 + i) * 1.6) % w) - w / 2; const y = (((hash3(i, 3, 3) * h - t * sp) % h) + h) % h - h / 2;
        pos.setXYZ(i, cx + x, 31 + y, 40); } pos.needsUpdate = true; }
    const cc = done ? to : Math.round(Math.min(to, Math.max(from, cnt)));
    return { count: cc, settle: done ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
