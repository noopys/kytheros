// Nov 30 (Kytheros Day 21) Q2: what Leonardo da Vinci's Salvator Mundi sold for at auction in 2017 (million $).
// A wine-red Christie's-style salesroom. The Salvator Mundi (pixel-painted: Christ with the crystal orb, right hand raised) hangs in
// a gilt frame under a brass picture light. Leonardo (long silver hair and beard, red beret, painter's robe, brush and palette)
// stands beside it. In the front rows six bidders' paddles shoot up, one per count tick; Leonardo gestures more wildly with the
// count, the picture-light glow climbs with it. On the guess the auctioneer's gavel slams, a SOLD tag pops on the frame and
// Leonardo throws his arms up. Count UP from 0 to the guess (million $). Never the answer.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'MILLION $';
const D = 3.45, OUT0 = 3.12, S = 0.4, MAXBID = 24;
const SKIN = '#e3b08a', SKIND = '#c98f6b', ROBE = '#7c3426', ROBED = '#5a2418', ROBEL = '#98462f', HAIR = '#b7b2a8', HAIRD = '#8a857b', HAIRL = '#d9d5cc', BEARD = '#d3cec4', BEARDD = '#9e998f', CAP = '#a8302a', CAPD = '#7c221e', GOLD = '#e0b13a';

// ---------- Leonardo (articulated; long robe instead of legs) ----------
function torsoV() { const v = new Vox();
  for (let y = 0; y <= 18; y++) { const w = y >= 15 ? 7 : y >= 5 && y <= 10 ? 5 : 6; for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 18) continue;
    v.set(x, y, z, y === 4 ? GOLD : (z === 3 && (x + y) % 6 === 0) ? ROBED : y >= 16 && z === 3 ? '#caa46a' : ROBE); } }
  v.box(-2, 15, 3, 2, 17, 3, '#d7b980');   // open collar showing a cream shirt
  return v; }
function skirtV() { const v = new Vox();
  for (let y = 0; y >= -27; y--) { const w = 7 + Math.round((-y) * 0.2), d = 4 + Math.round((-y) * 0.1); for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) { if (Math.abs(x) < w && Math.abs(z) < d && y < -1) continue;
    v.set(x, y, z, y === -26 ? GOLD : (x + 40) % 5 === 0 ? ROBED : (x + 40) % 5 === 2 ? ROBEL : ROBE); } }
  v.box(-11, -27, -5, 11, -27, 5, GOLD); v.box(-11, -26, -5, 11, -25, 5, ROBED); for (const s of [-1, 1]) v.box(s * 4 - 1, -29, 1, s * 4 + 1, -27, 5, '#2a1a12');   // boot toes
  return v; }
function headV() { const v = new Vox();
  v.box(-3, 0, -3, 3, 4, 3, SKIND);
  for (let y = 5; y <= 16; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const jaw = y < 8 ? (8 - y) : 0; if (Math.abs(x) > 5 - jaw * 0.9) continue; v.set(x, y, z, SKIN); }
  // face: heavy silver brows, deep-set eyes, big nose
  for (const s of [-1, 1]) { v.box(s * 2, 10, 6, s * 3, 10, 6, '#ffffff'); v.set(s * 2 + (s > 0 ? 1 : 0) * 0, 10, 6, '#2c1a10'); v.set(s * 3, 10, 6, '#ffffff'); v.box(s * 1, 12, 6, s * 4, 12, 6, HAIRD); v.box(s * 2, 13, 6, s * 3, 13, 6, HAIR); v.set(s * 4, 11, 6, SKIND); v.set(s * 2, 9, 6, SKIND); }
  v.set(0, 9, 6, SKIND); v.set(0, 9, 7, SKIN); v.set(0, 8, 7, SKIN); v.set(0, 8, 6, SKIND); v.set(1, 8, 7, SKIND);
  for (const x of [-4, 4]) { v.set(x, 7, 6, '#d98e7a'); }    // ruddy cheeks
  // moustache + long forked beard
  v.box(-3, 7, 6, 3, 7, 7, BEARD); v.box(-4, 6, 6, -4, 6, 6, BEARDD); v.box(4, 6, 6, 4, 6, 6, BEARDD); v.set(0, 6, 6, '#a65a50');
  for (let y = -13; y <= 6; y++) { const w = y >= 0 ? 5 : Math.max(2, Math.round(4.6 - (-y) * 0.22)); for (let x = -w; x <= w; x++) for (let z = 3; z <= 6; z++) { if (y > 4 && z >= 6 && Math.abs(x) < 3) continue; if (y >= 5 && Math.abs(x) <= 4 && z >= 6) continue; v.set(x, y, z, (x + y * 2 + 40) % 5 === 0 ? BEARDD : hash3(x, y, z) > 0.8 ? HAIRL : BEARD); } }
  v.set(0, -13, 6, BEARDD); v.set(-1, -14, 5, BEARD); v.set(1, -14, 5, BEARD);
  // long wavy hair past the shoulders
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 11; y <= 19; y++) { const r = Math.hypot(x / 6.8, (y - 14.5) / 5.4, z / 6.6); if (r > 1) continue; if (z >= 5 && y < 15) continue; v.set(x, y, z, hash3(x, y, z) > 0.75 ? HAIRL : hash3(x, y, z) < 0.2 ? HAIRD : HAIR); }
  for (let y = -12; y <= 12; y++) { const wv = Math.round(Math.sin(y * 0.7) * 1.2); for (const s of [-1, 1]) for (let z = -6; z <= 3; z++) v.set(s * (6 + (y < 4 ? wv : 0)), y, z, (y + z + 30) % 4 === 0 ? HAIRD : HAIR);
    for (let x = -6; x <= 6; x++) for (let z = -7; z <= -5; z++) v.set(x, y, z, (x + y + 30) % 4 === 0 ? HAIRD : HAIR); }
  v.set(6, 9, 1, SKIND);
  // flat red beret, tipped over one ear
  for (let x = -7; x <= 8; x++) for (let z = -6; z <= 6; z++) for (let y = 17; y <= 19; y++) { const r = Math.hypot((x - 0.5) / 7.8, (z) / 6.4); if (r > 1 - (y - 17) * 0.12) continue; if (y === 17 && r > 0.82) continue; v.set(x, y, z, y === 19 ? CAPD : hash3(x, y, z) > 0.85 ? CAPD : CAP); }
  for (let x = -6; x <= 7; x++) v.set(x, 16, 6, CAPD);
  return v; }
function upperArmV() { const v = new Vox(); v.box(-2, -10, -2, 2, 0, 2, ROBE); return v; }
function foreArmV() { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, ROBE); v.box(-3, -9, -3, 3, -8, 3, '#d7c09a'); v.box(-1, -12, -2, 1, -10, 2, SKIN); v.box(-2, -11, 0, -2, -10, 1, SKIN); return v; }
function brushV() { const v = new Vox(); v.box(0, -2, 0, 0, 16, 0, '#7a4a28'); v.box(-1, 17, -1, 1, 19, 1, '#c9c4ba'); v.box(0, 20, 0, 0, 23, 0, '#2a62d0'); return v; }
function paletteV() { const v = new Vox(); // a parchment sheet with the Vitruvian Man
  for (let x = -9; x <= 9; x++) for (let y = -12; y <= 12; y++) { const edge = Math.abs(x) >= 9 || Math.abs(y) >= 12; v.set(x, y, 0, edge ? '#c9ae78' : hash3(x, y, 2) > 0.8 ? '#e6d4a4' : '#efe0b6'); v.set(x, y, 1, '#d8c490'); }
  const ink = '#4a2e18';
  for (let a = 0; a < 64; a++) { const t = a / 64 * 6.283; v.set(Math.round(Math.cos(t) * 7.4), Math.round(Math.sin(t) * 7.4) - 1, 2, ink); }
  for (let k = -6; k <= 6; k++) { v.set(k, 5, 2, ink); v.set(k, -7, 2, ink); } for (let k = -7; k <= 5; k++) { v.set(-6, k, 2, ink); v.set(6, k, 2, ink); }
  for (let y = -6; y <= 5; y++) v.set(0, y, 2, ink); for (let x = -5; x <= 5; x++) v.set(x, 1, 2, ink);   // body + arms
  v.box(-1, 6, 2, 1, 8, 2, ink); v.line([0, -1, 2], [-4, -6, 2], ink); v.line([0, -1, 2], [4, -6, 2], ink); v.line([0, -1, 2], [-2, -6, 2], ink); v.line([0, -1, 2], [2, -6, 2], ink);
  return v; }
function figure(R) {
  const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 }); const T = R.THREE;
  const root = new T.Group(), hips = new T.Group(); hips.position.y = 27 * S; root.add(hips);
  hips.add(geo(skirtV()));
  const torso = geo(torsoV()); hips.add(torso); const neck = new T.Group(); neck.position.y = 18 * S; torso.add(neck); neck.add(geo(headV()));
  const arm = (s) => { const sh = new T.Group(); sh.position.set(s * 9 * S, 16.5 * S, 0); torso.add(sh); sh.add(geo(upperArmV())); const el = new T.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(foreArmV())); const hand = new T.Group(); hand.position.y = -11 * S; el.add(hand); return { sh, el, hand }; };
  return { root, hips, torso, neck, L: arm(1), R: arm(-1) };
}

// ---------- the painting (pixel art, 44 x 58) ----------
function drawSalvator(g) {
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const ell = (cx, cy, rx, ry, c, f) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d <= 1) px(x, y, f ? f(x, y, d) : c); } };
  for (let y = 0; y < 58; y++) for (let x = 0; x < 44; x++) { const d = Math.hypot((x - 22) / 26, (y - 20) / 30); px(x, y, d < 0.42 ? '#4a3a22' : d < 0.7 ? '#33271a' : d < 0.95 ? '#241b12' : '#171009'); }
  // robe: deep blue shoulders and body
  for (let y = 33; y < 58; y++) { const half = 8 + (y - 33) * 0.95; for (let x = Math.floor(22 - half); x <= Math.ceil(22 + half); x++) { if (x < 0 || x > 43) continue; const sh = (x - 22) / half; px(x, y, sh < -0.4 ? '#1c3270' : sh > 0.45 ? '#1a2d68' : (x + y) % 5 === 0 ? '#2e50a8' : '#2640a0'); } }
  // gold sash with interlace, from the right shoulder (viewer's left) to the low left hip
  for (let y = 34; y < 58; y++) { const cx = 14 + (y - 34) * 1.0; for (let x = Math.round(cx - 3); x <= Math.round(cx + 3); x++) px(x, y, (x + y) % 4 === 0 ? '#f0cc58' : '#c98e22'); }
  for (let i = 0; i < 6; i++) { px(15 + i * 2, 36 + i * 2, '#fff0a0'); }
  // neck + neckline
  for (let y = 29; y < 36; y++) for (let x = 19; x <= 25; x++) px(x, y, y > 33 ? '#c98f68' : '#b07c58');
  for (let x = 17; x <= 27; x++) px(x, 34, '#f0cc58'); for (let x = 18; x <= 26; x++) px(x, 35, '#c98e22');
  // hair: long wavy brown locks behind and over the shoulders
  ell(22, 16, 10.5, 12, null, (x, y, d) => (x + y) % 4 === 0 ? '#4a2c18' : d > 0.8 ? '#563520' : '#6b4326');
  for (let y = 22; y < 40; y++) { const w = Math.sin(y * 0.8) * 1; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) px(Math.round(22 + s * (9 + k + w)), y, (y + k) % 3 === 0 ? '#4a2c18' : '#6b4326'); }
  // face
  ell(22, 18, 6.2, 8, null, (x, y, d) => (x < 20 ? (d > 0.7 ? '#a67654' : '#b98862') : (d > 0.8 ? '#b98862' : '#d6a57a')));
  for (let x = 17; x <= 27; x++) { px(x, 11, '#6b4326'); } for (let x = 18; x <= 26; x++) px(x, 10, '#6b4326');
  px(19, 16, '#fff3e0'); px(20, 16, '#241408'); px(25, 16, '#fff3e0'); px(24, 16, '#241408'); for (const x of [18, 19, 20, 24, 25, 26]) px(x, 14, '#4a2c18');
  px(22, 17, '#9a6a48'); px(22, 18, '#9a6a48'); px(22, 19, '#8a5c3e'); px(21, 20, '#9a6a48'); px(23, 20, '#9a6a48');
  px(21, 22, '#8a3a30'); px(22, 22, '#9a4538'); px(23, 22, '#8a3a30');
  for (let x = 18; x <= 26; x++) { if (Math.abs(x - 22) > 1) px(x, 24, '#6b4326'); } for (let y = 23; y <= 27; y++) for (const x of [19, 20, 21, 23, 24, 25]) if (y > 24 || x < 20 || x > 24) px(x, y, y === 27 ? '#563520' : '#6b4326');
  px(21, 28, '#563520'); px(23, 28, '#563520');
  // right hand (viewer's left) raised in blessing: two fingers up
  ell(10.5, 38, 3.5, 5, '#c98f68'); for (let y = 29; y <= 34; y++) { px(10, y, '#d6a57a'); px(11, y, '#c98f68'); px(13, y - 1, '#d6a57a'); px(12, y - 1, '#c98f68'); }
  px(14, 35, '#a67654'); px(15, 37, '#a67654'); px(7, 38, '#a67654'); for (let y = 41; y < 46; y++) for (let x = 7; x <= 13; x++) px(x, y, '#2a46a0');
  // left hand (viewer's right) holding the crystal orb
  ell(31.5, 51, 5.5, 3, '#c98f68'); for (let x = 27; x <= 36; x++) px(x, 53, '#a67654');
  // the crystal orb: glass, a flipped dim copy of the robe inside, bright highlight
  for (let y = 36; y <= 50; y++) for (let x = 24; x <= 38; x++) { const d = Math.hypot(x - 31, y - 43.2); if (d > 7.1) continue; const edge = d > 5.8; const inner = (x + y) % 3 === 0;
    px(x, y, edge ? '#c9ddf0' : y > 44 ? (inner ? '#3a5fb0' : '#2e4c98') : (inner ? '#9fb7d2' : '#8fa8c4')); }
  for (let i = 0; i < 4; i++) px(27 + i, 39 + (i > 1 ? 0 : 0), '#ffffff'); px(27, 40, '#ffffff'); px(26, 41, '#eef6ff'); px(34, 47, '#e8f2ff'); px(33, 47, '#e8f2ff'); px(30, 43, '#cfe0f2'); px(32, 41, '#dbe8f6');
  // craquelure
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash3(i, 5, 2) * 44), y = Math.floor(hash3(i, 6, 2) * 58); g.fillStyle = 'rgba(20,12,4,0.22)'; g.fillRect(x, y, 1 + (i % 3 === 0 ? 1 : 0), 1); }
}

// ---------- props ----------
function wallV() { const v = new Vox();
  for (let x = -150; x <= 150; x++) for (let y = 0; y <= 110; y++) { const panel = y < 26; let c;
    if (panel) c = (x % 24 === 0 || y === 25 || y === 0) ? '#2b1a12' : (hash3(x >> 2, y >> 2, 3) > 0.5 ? '#40271a' : '#3a2316');
    else { const d = ((x + 120) % 14 + 14) % 14, e = ((y + 70) % 14 + 14) % 14; const dia = Math.abs(d - 7) + Math.abs(e - 7) <= 3; c = dia ? '#7a2434' : (hash3(x >> 1, y >> 1, 4) > 0.9 ? '#611829' : '#661b2c'); }
    v.set(x, y, 0, c); }
  for (let x = -150; x <= 150; x++) { v.set(x, 26, 1, '#cfa24c'); v.set(x, 27, 1, '#e8c060'); v.set(x, 28, 1, '#a07a30'); v.set(x, 111, 1, '#cfa24c'); v.set(x, 112, 2, '#e8c060'); }
  return v; }
function floorV() { const v = new Vox(); for (let x = -150; x <= 150; x++) for (let z = -2; z <= 220; z++) v.set(x, -1, z, ((x >> 2) + (z >> 3)) & 1 ? '#3a2417' : (hash3(x >> 2, z >> 3, 7) > 0.5 ? '#2f1d12' : '#33200f')); return v; }
function frameV() { const W = 48, H = 62, B = 5; const v = new Vox();
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { if (x >= B && x < W - B && y >= B && y < H - B) continue; const edge = x < 2 || y < 2 || x >= W - 2 || y >= H - 2, inner = (x === B - 1 || x === W - B || y === B - 1 || y === H - B); const orn = (x + y) % 6 === 0;
    v.set(x, y, 0, edge ? '#f0cc58' : inner ? '#8a6420' : orn ? '#f4d870' : (x + y) % 3 === 0 ? '#d7a834' : '#c8982a'); v.set(x, y, 1, edge ? '#f0cc58' : '#b8861f'); if (edge || inner) v.set(x, y, 2, '#e8c050'); }
  for (const [cx, cy] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = cx + a * (cx ? -1 : 1), y = cy + b * (cy ? -1 : 1); if (x >= 0 && y >= 0 && x < W && y < H && Math.abs(a) + Math.abs(b) <= 4) v.set(x, y, 2, '#f8e088'); }
  return v; }
function lampV() { const v = new Vox(); v.box(-14, 0, 0, 14, 2, 4, '#c9962a'); v.box(-14, 3, 1, 14, 3, 3, '#f0cc58'); v.box(-1, -3, 1, 1, -1, 2, '#9a7220'); v.box(-13, -2, 0, 13, -1, 3, '#fff1c0', true); return v; }
function rostrumV() { const v = new Vox(); v.box(0, 0, 0, 34, 34, 18, '#4a2a18'); v.box(-2, 35, -2, 36, 37, 20, '#6a3c20'); v.box(3, 4, 19, 31, 30, 19, '#3a2012'); v.box(14, 22, 20, 20, 28, 20, '#e0b13a'); v.box(8, 8, 20, 26, 12, 20, '#5a3320'); return v; }
function blockV() { const v = new Vox(); for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.hypot(x, z) <= 9.3) for (let y = 0; y <= 3; y++) v.set(x, y, z, y === 3 && Math.hypot(x, z) > 8 ? '#a8663a' : '#7a4524'); return v; }
function gavelV() { const v = new Vox(); const Wd = '#7a4524', Wl = '#9a5a30', Wdd = '#5a3018';
  for (let x = -5; x <= 5; x++) for (let y = -8; y <= 8; y++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) <= 5.2) v.set(x - 26, y, z, Math.abs(y) === 5 || Math.abs(y) === 6 ? GOLD : Math.abs(y) >= 7 ? Wdd : (hash3(x, y, z) > 0.6 ? Wl : Wd));
  for (let x = -25; x <= 0; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) v.set(x, y, z, x > -3 ? Wdd : x % 9 === 0 ? GOLD : Wd);
  return v; }
function bidderV(i) { const v = new Vox(); const suits = ['#34384e', '#4a3a52', '#2c4652', '#4c4934', '#503444', '#364a60'], hairs = ['#171210', '#8c8c92', '#d6b46a', '#4a2c1a', '#101018', '#a8a8ae'], skin = ['#e0b08a', '#c68a62', '#8a5a3c', '#f0c8a8', '#d49a74', '#b07850'];
  const suit = suits[i], hair = hairs[i], sk = skin[i];
  for (let x = -8; x <= 8; x++) for (let y = 0; y <= 15; y++) for (let z = -3; z <= 3; z++) { const sh = y > 11 ? (Math.abs(x) > 8 - (y - 11) * 1.2) : false; if (sh) continue; v.set(x, y, z, hash3(x, y, z) > 0.88 ? '#2a2c38' : suit); }
  v.box(-2, 16, -2, 2, 18, 2, sk);
  for (let x = -4; x <= 4; x++) for (let y = 19; y <= 28; y++) for (let z = -4; z <= 4; z++) { if (Math.hypot(x / 4.4, (y - 23.5) / 5.2, z / 4.4) > 1) continue; v.set(x, y, z, z > 1 && y < 26 ? sk : (i === 1 || i === 5) ? (y > 26 || z < 0 ? hair : hair) : hair); }
  if (i === 3) { v.box(-5, 27, -5, 5, 28, 5, '#2a4a3a'); }       // a flat cap
  if (i === 2) { for (let y = 20; y <= 23; y++) v.box(-5, y, -3, -5, y, 1, hair); v.box(5, 20, -3, 5, 23, 1, hair); }   // long blonde hair
  if (i === 4) { v.box(-4, 28, -4, 4, 29, 4, '#d8d0b8'); }       // a wide hat
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 452, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 74, exposure: 1.05, envI: 0.35, ao: 0.5 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.55, c1: 2.45 });
  const NB = Math.min(MAXBID, to); const bt = cnt.beats(NB); const HIT = cnt.c1 + 0.1;
  // room
  const floor = R.objOf(R.geoOf(floorV(), { scale: S, jitter: 0.02 }), false, R.glossMat); scene.add(floor);
  const wall = R.vobj(wallV(), { scale: S, shadow: false }); wall.position.set(-12, 0, -18); scene.add(wall);
  // painting + frame
  const K = 0.9, FW = 48 * S * K, FH = 62 * S * K, PX = 5, PY = 9.2, PZ = -17.9;
  const frame = R.vobj(frameV(), { scale: S * K }); frame.position.set(PX - FW / 2, PY, PZ); scene.add(frame);
  const PC = R.canvasTex(44, 58); drawSalvator(PC.g); PC.t.magFilter = THREE.NearestFilter; PC.t.minFilter = THREE.LinearFilter; PC.t.generateMipmaps = false; PC.t.needsUpdate = true;
  const pmat = new THREE.MeshBasicMaterial({ map: PC.t, toneMapped: false, color: '#c8c8c8' }); const pic = new THREE.Mesh(new THREE.PlaneGeometry(38 * S * K, 52 * S * K), pmat); R.disposables.push(pic.geometry, pmat);
  pic.position.set(PX, PY + FH / 2, PZ + 0.5 * S); scene.add(pic);
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(38 * S * K, 52 * S * K), new THREE.MeshBasicMaterial({ map: R.gTex, color: '#fff2cc', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); R.disposables.push(sheen.geometry, sheen.material);
  sheen.position.set(PX, PY + FH / 2, PZ + 0.8 * S); scene.add(sheen);
  const orbG = R.glow('#bfe0ff', 6, 0, scene); orbG.position.set(PX + (31.2 - 22) * S * K, PY + FH / 2 + (29 - 43.2) * S * K, PZ + 1.2);
  const lamp = R.vobj(lampV(), { scale: S * K, mat: 'metal' }); lamp.position.set(PX - 14 * S * K, PY + FH + 1.4, PZ + 0.5); scene.add(lamp);
  const lampGlow = R.glow('#ffd890', 30, 0.2, scene); lampGlow.position.set(PX, PY + FH - 6, PZ + 1.4);
  // SOLD tag
  const SD = R.canvasTex(160, 80); { const g = SD.g; g.fillStyle = '#c8121e'; g.fillRect(0, 0, 160, 80); g.strokeStyle = '#fff3d0'; g.lineWidth = 5; g.strokeRect(6, 6, 148, 68); g.fillStyle = '#fff3d0'; g.font = 'bold 50px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SOLD', 80, 42); SD.t.needsUpdate = true; }
  const sold = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: SD.t, toneMapped: false })); R.disposables.push(sold.geometry, sold.material);
  sold.position.set(PX + FW / 2 - 2.8, PY + 1.0, PZ + 1.6); sold.rotation.z = -0.14; sold.visible = false; scene.add(sold);
  // Leonardo
  const leo = figure(R); scene.add(leo.root); leo.root.position.set(-14.8, 0, -8); leo.root.scale.setScalar(1.1);
  const brush = R.vobj(brushV(), { scale: S * 0.9 }); leo.R.hand.add(brush); brush.position.set(0, -1.5 * S, 1 * S); brush.rotation.x = -0.35;
  const VC = R.canvasTex(160, 200); { const g = VC.g; g.fillStyle = '#ecdcae'; g.fillRect(0, 0, 160, 200); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(150,110,50,${0.04 + hash3(i, 1, 1) * 0.06})`; g.fillRect(hash3(i, 2, 1) * 160, hash3(i, 3, 1) * 200, 10 + hash3(i, 4, 1) * 30, 6 + hash3(i, 5, 1) * 20); }
    g.strokeStyle = '#a89060'; g.lineWidth = 6; g.strokeRect(3, 3, 154, 194); g.strokeStyle = '#3e2410'; g.fillStyle = '#3e2410'; g.lineWidth = 4.5; g.lineCap = 'round';
    g.beginPath(); g.arc(80, 106, 62, 0, 6.283); g.stroke(); g.strokeRect(38, 50, 84, 84);
    g.beginPath(); g.moveTo(80, 64); g.lineTo(80, 112); g.moveTo(80, 112); g.lineTo(62, 158); g.moveTo(80, 112); g.lineTo(98, 158); g.moveTo(80, 112); g.lineTo(52, 170); g.moveTo(80, 112); g.lineTo(108, 170);
    g.moveTo(80, 82); g.lineTo(22, 82); g.moveTo(80, 82); g.lineTo(138, 82); g.moveTo(80, 82); g.lineTo(26, 62); g.moveTo(80, 82); g.lineTo(134, 62); g.stroke(); g.beginPath(); g.arc(80, 52, 10, 0, 6.283); g.fill();
    g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(14, 182 - i * 5); g.lineTo(60 + i * 8, 182 - i * 5); g.stroke(); } VC.t.needsUpdate = true; }
  const pal = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 13), new THREE.MeshBasicMaterial({ map: VC.t, toneMapped: false, side: THREE.DoubleSide })); R.disposables.push(pal.geometry, pal.material); leo.L.hand.add(pal); pal.position.set(0.5, -0.4, 5 * S);
  // rostrum + gavel + block
  const ros = R.vobj(rostrumV(), { scale: S * 0.8 }); ros.position.set(15.5, 0, -6); scene.add(ros);
  const GS = S * 0.85, GL = 26 * GS; const TOP = 37 * S * 0.8, BXX = 21; 
  const blk = R.vobj(blockV(), { scale: S }); blk.position.set(BXX, TOP + 0.4, -6 + 4); scene.add(blk);
  const gav = R.vobj(gavelV(), { scale: GS }); const gp = new THREE.Group(); gp.add(gav); scene.add(gp); gp.position.set(BXX + GL, TOP + 0.4 + 4 * S + 8 * GS, -6 + 4);
  const sleeve = (() => { const v = new Vox(); v.box(0, -5, -5, 30, 5, 5, '#16161c'); v.box(-1, -6, -6, 1, 6, 6, '#e9e5da'); v.box(-6, -3, -3, -2, 3, 3, '#e3b391'); return R.vobj(v, { scale: S }); })(); gp.add(sleeve); sleeve.position.set(1 * S, 0, 0);
  const shock = R.glow('#fff1c0', 18, 0); shock.position.set(BXX, TOP + 1.2, -6 + 6);
  // audience
  const bx = [-20, -10, 0, 10, 20, 30]; const bidders = bx.map((x, i) => { const g = new THREE.Group(); g.position.set(x, -5.4, 22 + (i % 2) * 4); const b = R.vobj(bidderV(i), { scale: S * 1.25, jitter: 0.03 }); g.add(b); scene.add(g);
    const armG = new THREE.Group(); armG.position.set(3.6, 6, 0); g.add(armG);
    const av = new Vox(); av.box(-2, 0, -2, 2, 16, 2, ['#34384e', '#4a3a52', '#2c4652', '#4c4934', '#503444', '#364a60'][i]); av.box(-1, 17, -1, 1, 19, 1, ['#e0b08a', '#c68a62', '#8a5a3c', '#f0c8a8', '#d49a74', '#b07850'][i]);
    const arm = R.vobj(av, { scale: S * 1.0 }); armG.add(arm);
    const PT = R.canvasTex(64, 64); { const q = PT.g; q.fillStyle = '#f6f2e6'; q.fillRect(0, 0, 64, 64); q.strokeStyle = '#1a1a22'; q.lineWidth = 4; q.strokeRect(3, 3, 58, 58); q.fillStyle = '#1a1a22'; q.font = 'bold 30px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(['118', '36', '904', '27', '551', '73'][i], 32, 34); PT.t.needsUpdate = true; }
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.MeshBasicMaterial({ map: PT.t, toneMapped: false })); R.disposables.push(pad.geometry, pad.material); armG.add(pad); pad.position.set(0, 21 * S + 3.8, 0.9); 
    return { g, armG, pad, x }; });
  // lights: warm gallery key, cool rim from the left, dim wine fill
  scene.add(new THREE.HemisphereLight('#ffe6cf', '#3a1a22', 0.75));
  const key = R.keyLight('#ffe0b0', 1.6, [-20, 70, 60], 55); key.target.position.set(0, 12, 0);
  const rim = new THREE.DirectionalLight('#8aa8ff', 0.45); rim.position.set(50, 30, -20); scene.add(rim);
  const dust = R.particles(lite ? 24 : 46, '#ffe3a8', 2.6, 0.45); const dpos = dust.geometry.attributes.position;
  const burst = R.particles(40, '#ffe27a', 8, 1); const bpos = burst.geometry.attributes.position;
  const dir = new THREE.Vector3(0.1, 0.22, 1).normalize();
  const pS = (i) => hash3(i, 3, 5);
  const order = Array.from({ length: Math.max(1, NB) }, (_, i) => (i * 5 + Math.floor(hash3(i, 1, 9) * 3)) % 6);
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t); const win = ts > 0 ? Math.exp(-2.2 * ts) : 0;
    // camera: open tight on the painting, pull back to the whole salesroom
    const pk = smooth(seg(t, 0.12, 0.8)); const kick = ts > 0 ? 0.45 * Math.exp(-9 * ts) * Math.sin(ts * 60) : 0;
    R.look(lerp(PX, 5.2, pk) + kick, lerp(PY + 12, 19.2, pk) - kick * 0.7, 0, lerp(2.1, 1.3, pk) + 0.05 * smooth(seg(t, 1, 3.5)), dir);
    // painting light grows with the count
    lampGlow.material.opacity = 0.14 + 0.2 * fr; sheen.material.opacity = 0.0 + 0.18 * Math.sin(seg(t, 0.2, 3.0) * Math.PI) * 0.8; sheen.position.x = PX + lerp(-6, 6, seg(t, 0.2, 2.6)) * 0.0;
    orbG.material.opacity = 0.0 + 0.5 * Math.max(0, Math.sin(seg(t, 0.2, 0.9) * Math.PI)) + (ts > 0 ? 0.9 * Math.exp(-3 * ts) : 0); orbG.scale.setScalar(1 + (ts > 0 ? 0.6 * Math.exp(-3 * ts) : 0));
    // bidders: paddles shoot up one per tick
    for (let i = 0; i < 6; i++) { bidders[i].armG.visible = false; bidders[i].armG.scale.y = 0.001; }
    for (let k = 0; k < NB; k++) { const b = bidders[order[k]]; const u = t - bt[k]; if (u < -0.14 || u > 0.4) continue; const up = u < 0 ? smooth(clamp01((u + 0.14) / 0.14)) : 1 - smooth(clamp01((u - 0.22) / 0.18));
      if (up > (b.armG.visible ? b.armG.scale.y : 0)) { b.armG.visible = true; b.armG.scale.set(1, Math.max(0.001, up), 1); b.pad.scale.set(1, 1 / Math.max(0.2, up), 1);  b.armG.rotation.z = -0.06 * Math.sin(u * 20); } }
    // Leonardo: ramps up through the bidding, then throws his arms up on the gavel
    const act = smooth(seg(t, 0.3, 1.2)); const wob = Math.sin(t * 7) * 0.5 + Math.sin(t * 11.3) * 0.3; const up = ts > 0 ? smooth(clamp01(ts / 0.25)) : 0;
    leo.root.rotation.y = 0.5 - 0.2 * up; leo.root.position.y = ts > 0 ? 1.2 * Math.abs(Math.sin(clamp01(ts / 0.5) * Math.PI)) * Math.exp(-2 * ts) : 0;
    leo.torso.rotation.set(-0.04 + 0.03 * Math.sin(t * 2.2) - 0.08 * up, 0, 0); leo.neck.rotation.set(-0.05 * up, 0.2 * (1 - up) * Math.sin(t * 3), 0);
    leo.R.sh.rotation.set(-lerp(0.4, 1.35, act) - 0.18 * wob * act - 1.7 * up, 0, -0.25 - 0.4 * up); leo.R.el.rotation.x = -lerp(0.5, 0.8, act) - 0.15 * wob * act;
    leo.L.sh.rotation.set(-lerp(0.3, 0.7, act) - 1.6 * up, 0, 0.3 + 0.5 * up); leo.L.el.rotation.x = -lerp(0.6, 1.0, act) - 0.1 * wob * act - 0.4 * up;
    pal.rotation.set(-(leo.L.sh.rotation.x + leo.L.el.rotation.x + leo.torso.rotation.x), -0.35, 0.05);
    leo.hips.rotation.z = 0.02 * Math.sin(t * 2.4);
    // gavel lifts as the count runs, slams on the guess
    const lift = smooth(seg(t, 1.4, 2.3)); const slam = ts > 0 ? clamp01(ts / 0.08) ** 2 : 0;
    gp.rotation.z = -lerp(0.1, 0.85, lift) * (1 - slam) + 0.04 * pulse(ts - 0.08, 14);
    shock.material.opacity = ts > 0.08 ? 0.9 * Math.exp(-5 * (ts - 0.08)) : 0; shock.scale.setScalar(1 + 2.4 * clamp01((ts - 0.08) * 3));
    // SOLD tag pops
    sold.visible = ts > 0.14; if (sold.visible) { const k = clamp01((ts - 0.14) / 0.14); sold.scale.setScalar((1.25 - 0.25 * k) * smooth(Math.min(1, k * 2))); }
    // gold burst + dust motes
    for (let i = 0; i < 40; i++) { const u = ts > 0.14 ? ts - 0.14 : -1; if (u < 0) { bpos.setXYZ(i, 0, -999, 0); continue; } const a = pS(i) * 6.283, sp = 6 + pS(i + 50) * 14; bpos.setXYZ(i, PX + FW / 2 - 2.8 + Math.cos(a) * sp * u, PY + 1.6 + Math.sin(a) * sp * u - 12 * u * u, PZ + 3); }
    bpos.needsUpdate = true; burst.material.opacity = ts > 0.14 ? Math.max(0, 1 - (ts - 0.14) * 1.8) : 0;
    for (let i = 0; i < dpos.count; i++) dpos.setXYZ(i, (pS(i) - 0.5) * 60 + Math.sin(t * 0.7 + i) * 1.5, 6 + ((pS(i + 90) * 40 + t * (1.2 + pS(i + 20))) % 34), -6 + pS(i + 30) * 10);
    dpos.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
