// Dec 1 (Kytheros Day 22) Q1: Ro Khanna's photo watching Michigan-Ohio State with his dad. How many points did Michigan lose by?
// The photo itself, rebuilt in voxels: Ro Khanna (neat black side-parted hair, thick brows, big grin, navy blazer + flag pin) and his
// dad (lifelong Wolverines fan: navy Michigan cap + sweatshirt with the maize block M, glasses, grey moustache) on the living-room
// couch, the game on the wall TV behind them. The TV score bug reads OSU <count> - MICH 0 and climbs with the counter; every tick
// flashes the scarlet box. Dad starts hopeful, then sinks; his remote creeps up toward the TV (he was tempted to turn it off).
// On the guess Ro snaps the selfie (phone flash), Dad facepalms. A shelf photo is pixel-blurred (the AI edit). Count UP 0 -> guess.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';
import { pixText, textW, short } from './d01-pixfont.js';

export const UNIT = 'POINTS';
const D = 3.45, OUT0 = 3.12, S = 0.62, PS = 0.74;
const RO = { skin: '#a8714c', skinD: '#87563a', skinL: '#bf8762', hair: '#17120f', hairL: '#3a2c24', suit: '#1d2742', suitD: '#141b30', suitL: '#2b3760', pants: '#6a6e78', shoe: '#2a1a12' };
const DAD = { skin: '#a06b4a', skinD: '#7f5236', skinL: '#b8825e', hair: '#c9c5bd', hairD: '#9c978e', navy: '#0e2a52', navyD: '#0a1f3d', navyL: '#1b3a6a', maize: '#ffcb05', maizeD: '#d9a800', pants: '#3b4f74', shoe: '#3a2a1e', glass: '#1c1c22' };

// ---------- people ----------
function headBase(v, p) {
  // rounded head: x -6..6, y 0..14, z -5..5
  for (let y = 0; y <= 14; y++) for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) {
    const jaw = y < 4 ? (4 - y) * 0.9 : 0, top = y > 12 ? (y - 12) * 1.2 : 0;
    if (Math.abs(x) > 6 - jaw - top * 0.8 || Math.abs(z) > 5 - top * 0.6 - (y < 2 ? 1 : 0)) continue;
    if (Math.abs(x) === 6 && Math.abs(z) === 5) continue;
    v.set(x, y, z, (z === 5 && Math.abs(x) >= 5) || y === 0 ? p.skinD : p.skin);
  }
  for (const s of [-1, 1]) { v.box(s * 7, 6, -1, s * 7, 9, 1, p.skin); v.set(s * 7, 7, 0, p.skinD); }   // ears
  v.box(-2, -3, -2, 2, -1, 2, p.skinD);   // neck
}
function roHead(grin) {
  const v = new Vox(), p = RO; headBase(v, p);
  // thick, slightly arched black brows
  for (const s of [-1, 1]) { v.box(s * 1, 10, 6, s * 4, 10, 6, p.hair); v.set(s * 2, 11, 6, p.hair); v.set(s * 3, 11, 6, p.hair); }
  // eyes (smiling: lower lid lifted)
  for (const s of [-1, 1]) { v.set(s * 2, 8, 6, '#2a1a12'); v.set(s * 3, 8, 6, '#f4ece4'); v.set(s * 1, 8, 6, p.skin); v.box(s * 2, 7, 6, s * 3, 7, 6, p.skinL); }
  // nose
  v.box(0, 5, 6, 0, 8, 6, p.skin); v.set(0, 5, 7, p.skinD); v.set(-1, 5, 6, p.skinD); v.set(1, 5, 6, p.skinD); v.set(0, 7, 7, p.skinL);
  // cheeks + the big grin
  for (const s of [-1, 1]) { v.set(s * 4, 5, 6, '#b8775a'); v.set(s * 4, 4, 6, p.skinD); }
  if (grin) { v.box(-3, 4, 6, 3, 4, 6, '#7d4a32'); v.box(-3, 3, 6, 3, 3, 6, '#f8f4ee'); v.box(-2, 2, 6, 2, 2, 6, '#ece6dc'); v.set(-1, 2, 6, '#ece6dc'); v.box(-2, 1, 6, 2, 1, 6, '#7d4a32'); v.set(-4, 4, 6, '#7d4a32'); v.set(4, 4, 6, '#7d4a32'); v.set(-4, 5, 6, p.skinD); v.set(4, 5, 6, p.skinD); }
  else { v.box(-2, 3, 6, 2, 3, 6, '#6a2c26'); }
  v.box(-2, 0, 6, 2, 0, 6, p.skinL);   // chin
  // hair: short neat back+sides, full top swept from a part on his right (viewer's left) over to the other side, front swoop
  for (let y = 9; y <= 16; y++) for (let x = -7; x <= 7; x++) for (let z = -6; z <= 6; z++) {
    const r = Math.hypot(x / 7.2, (y - 11.5) / 5.4, z / 6.3); if (r > 1) continue;
    const front = z >= 4; if (front && y < 13) continue; if (Math.abs(x) >= 7 && y < 10) continue;
    if (v.has(x, y, z) && r < 0.86) continue;
    v.set(x, y, z, (y === 15 && (x + 9) % 3 === 0) || (y === 13 && (x + 9) % 4 === 1) ? p.hairL : p.hair);
  }
  for (let x = -5; x <= 6; x++) { const h = 13 + (x > -3 ? 1 : 0) + (x > 1 && x < 6 ? 1 : 0); for (let y = 12; y <= h; y++) v.set(x, y, 6, y === h && x > -3 ? p.hairL : p.hair); }
  v.box(-6, 12, 6, -6, 13, 6, p.hair); for (let z = -4; z <= 6; z++) { v.set(-3, 15, z, null); v.set(-3, 16, z, null); v.set(-3, 14, z, '#4a3a30'); }   // the side part
  for (const s of [-1, 1]) { v.box(s * 6, 8, -4, s * 6, 11, 2, p.hair); v.box(s * 7, 9, -2, s * 7, 10, 1, '#6e6862'); v.set(s * 6, 8, 2, '#8a847c'); }   // short sides, a touch of grey at the temples
  return v;
}
function dadHead(mood) {   // mood 0 = hopeful, 1 = pained
  const v = new Vox(), p = DAD; headBase(v, p);
  // grey hair at the sides/back under the cap
  for (let y = 6; y <= 12; y++) for (const s of [-1, 1]) for (let z = -5; z <= 2; z++) if (hash3(s, y, z) > 0.15) v.set(s * 6, y, z, hash3(y, z, s) > 0.5 ? p.hair : p.hairD);
  for (let x = -5; x <= 5; x++) for (let y = 6; y <= 12; y++) v.set(x, y, -6, (x + y) % 3 ? p.hair : p.hairD);
  // glasses: dark frames, lenses
  for (const s of [-1, 1]) { v.box(s * 1, 7, 6, s * 4, 10, 6, '#3a3430'); v.box(s * 1, 8, 6, s * 3, 9, 6, '#dfe9ef'); v.set(s * 2, 8, 6, '#2a1a12'); v.set(s * 5, 9, 5, '#3a3430'); v.set(s * 6, 9, 4, '#3a3430'); }
  v.set(0, 9, 6, '#3a3430');
  // brows: pained = tilted up in the middle
  for (const s of [-1, 1]) { v.box(s * 1, 11, 6, s * 4, 11, 6, p.hairD); if (mood) { v.set(s * 4, 11, 6, null); v.set(s * 1, 12, 6, p.hairD); } }
  // nose, grey moustache, mouth
  v.box(0, 4, 6, 0, 7, 6, p.skin); v.set(0, 4, 7, p.skinD); v.set(-1, 4, 6, p.skinD); v.set(1, 4, 6, p.skinD);
  v.box(-3, 3, 6, 3, 3, 6, p.hair); v.set(-3, 2, 6, p.hairD); v.set(3, 2, 6, p.hairD);
  if (mood) { v.box(-1, 2, 6, 1, 2, 6, '#4a1e1a'); v.set(-2, 1, 6, '#4a1e1a'); v.set(2, 1, 6, '#4a1e1a'); }
  else { v.box(-2, 2, 6, 2, 2, 6, '#5a2420'); v.box(-1, 1, 6, 1, 1, 6, '#5a2420'); }
  // navy Michigan cap with the maize block M and a curved brim
  for (let y = 11; y <= 16; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) {
    const r = Math.hypot(x / 7.3, (y - 11) / 5.8, z / 6.8); if (r > 1 || (y > 12 && r < 0.8)) continue; v.set(x, y, z, y === 11 ? p.navyD : hash3(x, y, z) > 0.85 ? p.navyL : p.navy); }
  v.set(0, 17, 0, p.maize);
  for (let x = -6; x <= 6; x++) for (let z = 6; z <= 10; z++) { if (Math.abs(x) > 6 - (z - 6) * 0.6) continue; v.set(x, 11 + (z > 8 && Math.abs(x) < 3 ? 0 : 0), z, z === 10 || Math.abs(x) >= 5 ? p.navyD : p.navy); }
  // block M on the crown front
  const M = ['1000001', '1100011', '1010101', '1001001', '1000001']; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (M[r][c] === '1') v.set(c - 3, 16 - r, 7 - (r < 1 ? 1 : 0), p.maize);
  return v;
}
function torsoV(p, kind) {
  const v = new Vox(); const C = kind === 'ro' ? p.suit : p.navy, CD = kind === 'ro' ? p.suitD : p.navyD, CL = kind === 'ro' ? p.suitL : p.navyL;
  for (let y = 0; y <= 14; y++) for (let x = -8; x <= 8; x++) for (let z = -4; z <= 4; z++) {
    const w = y >= 12 ? 8 - (y - 12) : y < 3 ? 7 : 8; if (Math.abs(x) > w) continue; if (Math.abs(x) === w && Math.abs(z) === 4) continue;
    v.set(x, y, z, z === 4 && Math.abs(x) >= w - 1 ? CD : hash3(x, y, z) > 0.88 ? CL : C); }
  if (kind === 'ro') {
    // white open-collar shirt V and lapels, flag pin
    for (let y = 9; y <= 14; y++) { const w = Math.max(0, Math.round((y - 9) * 0.4)); for (let x = -w; x <= w; x++) v.set(x, y, 5, '#f2f0ea'); v.set(-w - 1, y, 5, p.suitL); v.set(w + 1, y, 5, p.suitL); }
    v.box(-4, 14, 4, -2, 14, 5, '#f2f0ea'); v.box(2, 14, 4, 4, 14, 5, '#f2f0ea');
    v.set(-5, 10, 5, '#c8102e'); v.set(-5, 11, 5, '#2a3a8a'); v.set(-4, 11, 5, '#f2f0ea'); v.set(-4, 10, 5, '#c8102e');
    for (let y = 1; y <= 5; y += 2) v.set(0, y, 5, '#11182a');
  } else {
    // sweatshirt: maize block M on the chest, ribbed hem, MICHIGAN arc dots
    const M = ['111101111', '011111110', '011010110', '011000110', '111000111']; for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) if (M[r][c] === '1') v.set(c - 4, 11 - r, 5, p.maize);
    v.box(-7, 0, 5, 7, 1, 5, p.navyD); v.box(-3, 14, 4, 3, 14, 5, p.navyD);
  }
  return v;
}
function legsV(p) {   // thighs forward (+z), shins down
  const v = new Vox();
  for (const s of [-1, 1]) { v.box(s * 1, -5, -2, s * 7, 0, 13, p.pants); v.box(s * 2, -12, 9, s * 6, -5, 13, p.pants); v.box(s * 2, -15, 9, s * 6, -13, 16, p.shoe); v.box(s * 1, -5, 13, s * 7, -4, 13, p.pants); }
  return v;
}
function upperArmV(c, cd) { const v = new Vox(); v.box(-2, -9, -2, 2, 0, 2, c); v.box(-2, -9, 2, 2, -9, 2, cd); return v; }
function foreArmV(c, skin) { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, c); v.box(-2, -12, -2, 2, -9, 1, skin); v.box(-1, -12, 2, 1, -10, 2, skin); return v; }
function person(R, kind) {
  const T = R.THREE, p = kind === 'ro' ? RO : DAD; const geo = (vx) => R.vobj(vx, { scale: PS, jitter: 0.03 });
  const root = new T.Group(); const hips = new T.Group(); root.add(hips);
  hips.add(geo(legsV(p))); const torso = geo(torsoV(p, kind)); hips.add(torso);
  const neck = new T.Group(); neck.position.y = 16 * PS; torso.add(neck);
  const heads = kind === 'ro' ? [geo(roHead(true))] : [geo(dadHead(0)), geo(dadHead(1))]; heads.forEach((h) => neck.add(h));
  const sleeve = kind === 'ro' ? p.suit : p.navy, sleeveD = kind === 'ro' ? p.suitD : p.navyD;
  const arm = (s) => { const sh = new T.Group(); sh.position.set(s * 10 * PS, 12.5 * PS, 0); torso.add(sh); sh.add(geo(upperArmV(sleeve, sleeveD)));
    const el = new T.Group(); el.position.y = -9.5 * PS; sh.add(el); el.add(geo(foreArmV(sleeve, p.skin))); const hand = new T.Group(); hand.position.y = -11 * PS; el.add(hand); return { sh, el, hand }; };
  return { root, hips, torso, neck, heads, L: arm(-1), R: arm(1) };
}

// ---------- room ----------
function roomV() {
  const v = new Vox();
  // back wall (warm greige), baseboard, wall vents (the photo's infamous vents)
  for (let x = -90; x <= 90; x++) for (let y = 0; y <= 110; y++) v.set(x, y, -30, y < 4 ? '#bfb4a0' : hash3(x >> 1, y >> 1, 1) > 0.93 ? '#6a5c50' : '#76685b');
  for (let x = -90; x <= 90; x++) v.set(x, 4, -29, '#d8cfbe');
  for (let k = 0; k < 3; k++) { const y0 = 66 + k * 10; v.box(-82, y0, -29, -74, y0 + 4, -29, '#d9d2c4'); for (let y = y0 + 1; y <= y0 + 3; y += 1) if (y % 2) v.box(-81, y, -28, -75, y, -28, '#8a8070'); }
  // floor: oak planks
  for (let x = -90; x <= 90; x++) for (let z = -30; z <= 110; z++) v.set(x, -1, z, ((x + (z >> 4) * 7) % 13 === 0) ? '#6d4a2c' : hash3(x >> 2, 0, z >> 4) > 0.5 ? '#8f6640' : '#86603b');
  // rug in Michigan-ish blue
  for (let x = -46; x <= 46; x++) for (let z = 4; z <= 80; z++) { const e = Math.abs(x) > 43 || z < 7 || z > 77; v.set(x, 0, z, e ? '#c9b98a' : (x + z) % 9 === 0 ? '#36486a' : '#2f3f5e'); }
  return v;
}
function couchV() {
  const v = new Vox(); const C = '#6c6359', CD = '#544c43', CL = '#82786c', HW = 28;
  v.box(-HW - 6, 0, -14, HW + 6, 5, 14, CD);   // base
  for (let x = -HW; x <= HW; x++) for (let z = -10; z <= 14; z++) for (let y = 6; y <= 9; y++) { if (z === 14 && y === 9 && Math.abs(x) === HW) continue; v.set(x, y, z, x === 0 ? CD : (y === 9 && hash3(x, y, z) > 0.9) ? CL : C); }   // two seat cushions
  for (let x = -HW; x <= HW; x++) for (let y = 6; y <= 27; y++) for (let z = -18; z <= -10; z++) { const top = 27 - (Math.abs(x) % HW > HW - 2 ? 1 : 0); if (y > top) continue; v.set(x, y, z, x === 0 || Math.abs(x) === HW ? CD : y === top ? CL : C); }   // back cushions
  for (const s of [-1, 1]) for (let x = HW + 1; x <= HW + 7; x++) for (let y = 0; y <= 13; y++) for (let z = -18; z <= 15; z++) { const r = y > 10 ? Math.hypot(x - HW - 4, y - 10) : 0; if (r > 3.5) continue; v.set(s * x, y, z, (y >= 12 || z === 15) ? CL : C); }   // arms
  for (const s of [-1, 1]) for (const z of [-16, 12]) v.box(s * (HW + 4), -1, z, s * (HW + 4) + s, 0, z + 1, '#3a2a1e');
  // a maize throw pillow on Dad's side
  for (let x = HW - 9; x <= HW - 1; x++) for (let y = 10; y <= 19; y++) for (let z = -10; z <= -7; z++) v.set(x, y, z, Math.abs(x - HW + 5) <= 1 || y === 14 ? '#f0c020' : '#ffcb05');
  return v;
}
function tvV() {
  const v = new Vox();
  v.box(-31, -18, 0, 31, 18, 1, '#141418'); v.box(-31, -18, 2, 31, -18, 2, '#1e1e24'); v.box(-4, -3, -2, 4, 3, -1, '#2a2a30');
  v.set(26, -18, 3, '#ff3030', true);   // standby led
  return v;
}
function shelfV() {
  const v = new Vox();
  v.box(-14, 0, 0, 14, 1, 7, '#6d4a2c'); v.box(-14, 2, 0, 14, 2, 1, '#5a3c22');
  // three frames: two family photos (simple pixel faces), the middle one pixel-blurred (the AI edit)
  const frame = (x0, w, h, kind) => { v.box(x0, 2, 3, x0 + w, 2 + h, 4, '#2e2420');
    for (let x = x0 + 1; x < x0 + w; x++) for (let y = 3; y < 2 + h; y++) { let c;
      if (kind === 'blur') { const bx = (x - x0) >> 1, by = (y - 3) >> 1; c = ['#8a9fb0', '#a89078', '#b8a088', '#7a8c78', '#c0b090', '#9aa8b8'][Math.floor(hash3(bx, by, 9) * 6)]; }
      else { const cx = x - x0 - w / 2, cy = y - 3 - h * 0.45; c = Math.hypot(cx, cy) < 2.2 ? '#b07a56' : y > 2 + h * 0.75 ? '#9ab8d8' : '#cfe0ea'; if (Math.abs(cx) < 2.5 && cy > 1.2 && cy < 3) c = '#2a1e18'; }
      v.set(x, y, 5, c); } };
  frame(-13, 8, 10, 'face'); frame(-3, 7, 9, 'blur'); frame(6, 7, 11, 'face');
  return v;
}
function lampV() {
  const v = new Vox();
  v.box(-6, 0, -6, 6, 16, 6, '#5a3c22'); v.box(-7, 16, -7, 7, 17, 7, '#6d4a2c');   // side table
  v.box(-2, 18, -2, 2, 19, 2, '#c8b89a'); v.box(-1, 20, -1, 1, 30, 1, '#a08a62');
  for (let y = 30; y <= 40; y++) { const r = 4 + (40 - y) * 0.35; for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z); if (d > r || d < r - 1.2) continue; v.set(x, y, z, '#fff0c8', true); } }
  // remote-less snack: a bowl of chips on the table
  for (let x = -5; x <= -1; x++) for (let z = 1; z <= 5; z++) if (Math.hypot(x + 3, z - 3) <= 2.4) { v.set(x, 18, z, '#d8d0c0'); v.set(x, 19, z, '#e6b25a'); }
  return v;
}
function remoteV() { const v = new Vox(); v.box(-1, -1, -5, 1, 1, 4, '#202026'); v.set(0, 1, -4, '#ff4040', true); v.set(0, 2, 0, '#5a5a66'); v.set(0, 2, 2, '#5a5a66'); return v; }
function phoneV() { const v = new Vox(); v.box(-3, -5, 0, 3, 5, 1, '#232832'); v.box(-3, -5, 2, 3, 5, 2, '#3a4252'); v.box(-2, 2, 3, 0, 4, 3, '#101216'); v.set(1, 4, 3, '#fff6dd', true); return v; }

// ---------- TV screen (pixel art, 160 x 90) ----------
function drawScreen(g, score, flash, t) {
  const W = 160, H = 90;
  // field
  for (let y = 0; y < H; y++) { g.fillStyle = y < 14 ? '#1b3a1e' : ((y >> 3) & 1 ? '#2f7a33' : '#2b7030'); g.fillRect(0, y, W, 1); }
  g.fillStyle = '#20301f'; g.fillRect(0, 0, W, 13); for (let i = 0; i < 40; i++) { g.fillStyle = ['#8a2028', '#c0c0c8', '#bb0000', '#6a6a72'][i % 4]; g.fillRect((i * 37) % W, 2 + (i * 7) % 9, 3, 2); }   // crowd
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (let x = 6; x < W; x += 22) g.fillRect(x - Math.round(t * 6) % 22, 14, 1, 46);
  // end zone in scarlet with a little BUCKEYES stripe
  g.fillStyle = '#bb0000'; g.fillRect(W - 22, 14, 22, 46); pixText(g, 'OSU', W - 19, 33, 1, '#ffffff');
  // players: scarlet jerseys charging the end zone, maize-helmet defenders trailing
  const run = (t * 22) % 40;
  for (let i = 0; i < 4; i++) { const x = 70 + run + i * 9, y = 24 + (i * 11) % 30; g.fillStyle = '#bb0000'; g.fillRect(x, y, 3, 4); g.fillStyle = '#c0c0c8'; g.fillRect(x, y - 2, 3, 2); g.fillStyle = '#ffffff'; g.fillRect(x, y + 4, 1, 2); g.fillRect(x + 2, y + 4, 1, 2); }
  for (let i = 0; i < 3; i++) { const x = 52 + run * 0.7 + i * 10, y = 28 + (i * 13) % 26; g.fillStyle = '#ffffff'; g.fillRect(x, y, 3, 4); g.fillStyle = '#ffcb05'; g.fillRect(x, y - 2, 3, 2); g.fillStyle = '#00274c'; g.fillRect(x, y + 4, 3, 2); }
  // channel bug
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(3, 16, 23, 9); pixText(g, 'FOX', 5, 17, 1, '#ffffff');
  // score bug
  const by = 60; g.fillStyle = '#0d0f16'; g.fillRect(0, by, W, H - by);
  const hot = Math.min(1, flash);
  g.fillStyle = hot > 0.02 ? `rgb(${Math.round(187 + 68 * hot)},${Math.round(40 * hot + 0)},${Math.round(40 * hot)})` : '#bb0000'; g.fillRect(2, by + 2, 96, H - by - 4);
  g.fillStyle = '#7a0000'; g.fillRect(2, H - 4, 96, 2);
  const s = short(score); const k = textW(s, 3) <= 56 ? 3 : 2; const wide = 94 - textW(s, k) < 44;
  if (wide) pixText(g, 'OSU', 6, by + 3, 1, '#ffffff'); else pixText(g, 'OSU', 6, by + 10, 2, '#ffffff');
  pixText(g, s, 94 - textW(s, k), by + 14 - (k - 2) * 3.5 + (wide ? 2 : 0), k, '#ffffff');
  g.fillStyle = '#00274c'; g.fillRect(100, by + 2, 58, H - by - 4); g.fillStyle = '#ffcb05'; g.fillRect(100, H - 4, 58, 2);
  pixText(g, 'MICH', 103, by + 6, 1, '#ffcb05'); pixText(g, '0', 140, by + 9, 3, '#ffffff');
  pixText(g, '4TH', 103, by + 17, 1, '#c8cbd8');
}

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.05, envI: 0.3, ao: 0.4, shadow: 2048 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.55 }); const HIT = cnt.c1;
  const room = R.vobj(roomV(), { scale: S }); scene.add(room);
  const CS = 0.85; const couch = R.vobj(couchV(), { scale: CS }); couch.position.set(0, 0.5 * CS, -6); scene.add(couch);
  const shelf = R.vobj(shelfV(), { scale: S }); shelf.position.set(-31, 37, -30 * S + 0.6); scene.add(shelf);
  const lamp = R.vobj(lampV(), { scale: S }); lamp.position.set(37, 0, -8); scene.add(lamp);
  const lampGlow = R.glow('#ffd590', 34, 0.5); lampGlow.position.set(37, 35 * S, -4);
  // TV + screen
  const TVY = 47, TVX = 0;
  const tv = R.vobj(tvV(), { scale: S }); tv.position.set(TVX, TVY, -30 * S + 0.6); scene.add(tv);
  const ST = R.canvasTex(160, 90); ST.t.magFilter = THREE.NearestFilter; ST.t.minFilter = THREE.LinearFilter; ST.t.generateMipmaps = false;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(60 * S, 33.75 * S), new THREE.MeshBasicMaterial({ map: ST.t, toneMapped: false }));
  R.disposables.push(screen.geometry, screen.material); screen.position.set(TVX, TVY, -30 * S + 0.6 + 2 * S + 0.05); scene.add(screen);
  const tvGlow = R.glow('#7fb0ff', 70, 0.16); tvGlow.position.set(TVX, TVY, -30 * S - 0.5);
  const tvLight = new THREE.PointLight('#9ec0ff', 120, 70, 1.6); tvLight.position.set(TVX, TVY - 6, -10); scene.add(tvLight);
  // people
  const SEATY = 10.5 * CS, SEATZ = -6 + 1 * CS;
  const ro = person(R, 'ro'), dad = person(R, 'dad');
  ro.root.position.set(-12.5, SEATY + 5 * PS, SEATZ); dad.root.position.set(12.5, SEATY + 5 * PS, SEATZ); scene.add(ro.root, dad.root);
  const phone = R.vobj(phoneV(), { scale: PS }); ro.L.hand.add(phone); phone.position.set(0, -2.6, 1.2); phone.scale.setScalar(1.35);
  const remote = R.vobj(remoteV(), { scale: PS }); dad.R.hand.add(remote); remote.position.set(0, -1, 1.2);
  const irDot = R.glow('#ff5050', 3, 0, dad.R.hand); irDot.position.set(0, -1, -2.6);
  // facepalm pose for Dad's free hand, solved once (tiny grid search) so the palm lands on his forehead whatever the rig proportions
  const PALM = (() => { const sv = [dad.torso.rotation.clone(), dad.neck.rotation.clone(), dad.hips.position.y];
    dad.torso.rotation.set(0.14, 0, -0.05); dad.neck.rotation.set(0.03, -0.1, -0.12); dad.hips.position.y = -0.6;
    const tgt = new THREE.Vector3(-1.5 * PS, 12 * PS, 7.8 * PS); dad.neck.updateWorldMatrix(true, false); tgt.applyMatrix4(dad.neck.matrixWorld);
    const hp = new THREE.Vector3(); let best = [1e9, -1.5, 0.3, -1.7];
    for (let a = -2.6; a <= -0.4; a += 0.08) for (let c = -0.2; c <= 0.9; c += 0.06) for (let e = -2.4; e <= -0.2; e += 0.08) {
      dad.L.sh.rotation.set(a, 0, c); dad.L.el.rotation.set(e, 0, -0.3); dad.L.hand.updateWorldMatrix(true, false); hp.setFromMatrixPosition(dad.L.hand.matrixWorld);
      const d = hp.distanceToSquared(tgt); if (d < best[0]) best = [d, a, c, e]; }
    dad.torso.rotation.copy(sv[0]); dad.neck.rotation.copy(sv[1]); dad.hips.position.y = sv[2]; return best; })();
  // lights: warm lamp key from the right, cool TV rim from behind, soft room fill
  scene.add(new THREE.HemisphereLight('#ffe2c4', '#2a1c18', 0.5));
  const key = R.keyLight('#ffd29a', 1.7, [50, 55, 70], 60); key.target.position.set(0, 18, 0);
  const fill = new THREE.DirectionalLight('#b8c8ff', 0.35); fill.position.set(-60, 30, 40); scene.add(fill);
  // phone flash
  const flashG = R.glow('#ffffff', 34, 0, ro.L.hand); flashG.position.set(0, -1.6, 3);
  const flashL = new THREE.PointLight('#ffffff', 0, 80, 1.2); ro.L.hand.add(flashL); flashL.position.set(0, -1.6, 4);
  // dust in the TV light
  const dir = new THREE.Vector3(0.0, 0.34, 1).normalize();
  let lastScore = -1, lastFlashQ = -1;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t);
    // tick flash on the score box: time since the count last changed (computed from the curve, so seeking is safe)
    const lastTick = count > from ? cnt.tAt(count) : -9; const tick = clamp01(1 - (t - lastTick) / 0.16) * (count > from ? 1 : 0);
    const fq = Math.round(tick * 8);
    if (count !== lastScore || fq !== lastFlashQ) { drawScreen(ST.g, count, tick, t); ST.t.needsUpdate = true; lastScore = count; lastFlashQ = fq; }
    tvGlow.material.opacity = 0.12 + 0.12 * tick + 0.05 * fr; tvLight.intensity = 90 + 70 * tick; tvLight.color.setRGB(0.62 + 0.35 * fr, 0.75 - 0.25 * fr, 1 - 0.45 * fr);
    // camera: open on the TV score, settle back to the whole photo
    const pk = smooth(seg(t, 0.05, 1.0)); const kick = ts > 0 ? 0.35 * Math.exp(-10 * ts) * Math.sin(ts * 55) : 0;
    R.look(kick, lerp(41, 33.5, pk), 0, lerp(1.55, 1.3, pk), dir);
    // Ro: phone up for the selfie the whole time, grin; leans in on the snap
    const snap = ts > 0 ? smooth(clamp01(ts / 0.12)) : 0; const breathe = Math.sin(t * 2.6) * 0.02;
    ro.L.sh.rotation.set(-1.75 - 0.12 * smooth(seg(t, 0.1, 0.8)), 0, -0.55); ro.L.el.rotation.set(-0.25, 0, 0.25);
    ro.R.sh.rotation.set(-0.35, 0, 0.75); ro.R.el.rotation.set(-0.9, 0, 0);   // arm round toward Dad
    ro.torso.rotation.set(-0.06 + breathe, 0, 0.07 + 0.05 * snap); ro.neck.rotation.set(0.03, 0.12, 0.1 + 0.04 * snap);
    phone.rotation.set(1.85, 0.0, -0.3);
    // Dad: hopeful fist at the start, sinks with every score; remote creeps up toward the TV; facepalm on the guess
    const sink = smooth(fr); const palm = ts > 0 ? smooth(clamp01(ts / 0.22)) : 0;
    const jit = pulse(t - lastTick, 12) * (count > from ? 1 : 0);
    dad.heads[0].visible = sink < 0.35; dad.heads[1].visible = !dad.heads[0].visible;
    dad.torso.rotation.set(-0.02 + 0.16 * sink - 0.04 * jit, 0, -0.05 * sink); dad.neck.rotation.set(0.03 * sink, -0.1 * sink, -0.12 * sink);
    dad.hips.position.y = -0.6 * sink;
    // remote arm (his left = viewer's right): up and back over the shoulder, pointed at the TV
    const tempt = smooth(seg(fr, 0.25, 1));
    dad.R.sh.rotation.set(lerp(-0.4, -2.5, tempt), 0, lerp(-0.25, -0.35, tempt)); dad.R.el.rotation.set(lerp(-1.2, -0.6, tempt), 0, 0);
    remote.rotation.set(lerp(0, 0.6, tempt), 0, 0);
    irDot.material.opacity = tempt > 0.85 ? 0.9 * (Math.sin(t * 40) > 0 ? 1 : 0.2) * (1 - palm) : 0;
    // other arm: hopeful fist pump -> slumps on his knee -> palm to the forehead
    const hope = 1 - smooth(seg(fr, 0, 0.3));
    dad.L.sh.rotation.set(lerp(lerp(-0.5, -0.15, 1 - hope), PALM[1], palm), 0, lerp(lerp(0.5, 0.2, 1 - hope), PALM[2], palm));
    dad.L.el.rotation.set(lerp(lerp(-1.9, -1.1, 1 - hope), PALM[3], palm), 0, lerp(0, -0.3, palm));
    // phone flash on the guess
    const fl = ts > 0.04 ? Math.exp(-7 * (ts - 0.04)) : 0; flashG.material.opacity = 0.9 * fl; flashG.scale.setScalar(0.6 + 1.2 * (1 - fl)); flashL.intensity = 260 * fl;
    // dust
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
