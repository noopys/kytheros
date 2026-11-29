// Nov 30 (Kytheros Day 21) Q4: "In what year was Magna Carta first sealed?"  (a year: the count runs up from 0 to the guess)
// "Sealed at Runnymede": a lantern-lit meadow beside the Thames with a striped pavilion behind. A voxel King John (auburn
// pageboy, short beard, gold crown, red tabard with the three gold lions, ermine-trimmed purple mantle) stands at a sloping
// writing desk while a tonsured clerk scratches out the charter line by line with a quill, the count running as he writes;
// two chain-mailed rebel barons with banners glare over the desk. When the count lands on the guess the king brings the great
// seal down into the red wax and the charter is sealed: wax splat, gleam, barons nod. Nothing in the scene depends on the real
// answer: the writing and the seal are timed by the count timeline only (how many lines fill is the same for every guess).
import { Vox, hash3 } from './voxel.js';
import { rig, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';
import { pixText } from './n27-font.js';

export const UNIT = '';
export const FORMAT = (n) => String(n);          // a year: 1215, never 1,215
export const WIDEST = (n) => String(n);

const D = 3.45, OUT0 = 3.12, C0 = 0.3, C1 = 2.55, S = 0.42, K = 1.6;   // K: the desk and charter are scaled up as props
const SK = '#f1b98f', SKD = '#d9996f', SKL = '#f7cfab';
const C = {
  red: '#c4222f', redD: '#9c1823', redL: '#d9404a', gold: '#f2c230', goldD: '#c8921c', goldL: '#ffe27a',
  purple: '#4d2d8c', purpleD: '#3a2070', purpleL: '#6a47b0', fur: '#f6f3ec', furD: '#d9d4c8', spot: '#25232b',
  hose: '#3453a6', boot: '#4a2e1c', bootD: '#33200f', leather: '#6a4326', wood: '#8b5a30', woodL: '#a8733d', woodD: '#5e3a1e',
  mail: '#9aa3b4', mailL: '#bcc4d2', mailD: '#79849a', steel: '#c9d2e0', steelD: '#8f9bb0', brown: '#7a5230', brownD: '#5e3d22', rope: '#d7c08a',
  blue: '#2f5fb3', blueD: '#244a8c', green: '#2f8a4a', greenD: '#22683a', cream: '#f0e4c4', creamD: '#d9c9a0',
};
const mailC = (x, y, z) => { const h = hash3(x, y, z); return h > 0.72 ? '#a9b2c4' : h < 0.25 ? '#5f6a80' : '#7c879c'; };

// ---------------------------------------------------------------- figure parts (voxel units; hips at y 0 of the root)
const LION = ['.XX...XX', 'XXXXXXX.', '.XXXXXX.', '.X.XX.X.', '.X.XX.X.'];     // heraldic lion passant, 8 x 5
function torsoV(kind) {
  const v = new Vox();
  for (let y = 0; y <= 18; y++) { const w = y >= 15 ? 7 : y >= 5 && y <= 9 ? 5 : 6;
    for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 18) continue;
      const h = hash3(x, y, z);
      if (kind === 'king') v.set(x, y, z, y >= 16 && Math.abs(z) < 3 ? C.furD : (h > 0.8 ? C.redL : h < 0.15 ? C.redD : C.red));
      else if (kind === 'monk') v.set(x, y, z, h > 0.8 ? '#8a6038' : h < 0.2 ? C.brownD : C.brown);
      else v.set(x, y, z, kind.coat(x, y, z, h)); } }
  if (kind === 'king') {
    for (let y = -11; y <= -1; y++) for (let x = -6; x <= 6; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < 6 && Math.abs(z) < 3) continue; const h = hash3(x, y, z); v.set(x, y, z, y <= -10 ? C.gold : h > 0.8 ? C.redL : C.red); }   // tabard skirt with a gold hem
    for (let y = 0; y <= 17; y++) { if (y < 15 && Math.abs(0) > 99) continue; } // (cape below)
    for (let y = -12; y <= 17; y++) for (let x = -7; x <= 7; x++) for (const z of [-4, -5]) { const h = hash3(x, y, z); v.set(x, y, z, h > 0.8 ? C.purpleL : h < 0.2 ? C.purpleD : C.purple); }   // mantle behind
    for (let x = -7; x <= 7; x++) { v.set(x, -12, -4, C.fur); v.set(x, -12, -5, C.fur); if (x % 3 === 0) v.set(x, -12, -6, C.spot); }
    for (let y = 14; y <= 18; y++) for (let x = -8; x <= 8; x++) for (let z = -5; z <= 4; z++) { if (Math.abs(x) < 7 && Math.abs(z) < 4 && y < 18) continue; if (Math.abs(x) > 7 && y < 15) continue; v.set(x, y, z, (x * 3 + z * 5 + y) % 7 === 0 ? C.spot : C.fur); }   // ermine collar
    // the three gold lions on the red front (z = 3)
    for (let k = 0; k < 3; k++) { const y0 = 12 - k * 6; for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) if (LION[r][c] === 'X') v.set(c - 4, y0 + (4 - r) - 2, 4, (r + c) % 4 === 0 ? C.goldL : C.gold); }
    for (let x = -5; x <= 5; x++) { v.set(x, 9, 4, C.leather); } v.box(-1, 9, 4, 1, 10, 5, C.gold);   // belt + buckle (sits between the lion rows)
  } else if (kind === 'monk') {
    for (let y = -11; y <= -1; y++) for (let x = -6; x <= 6; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < 6 && Math.abs(z) < 3) continue; const h = hash3(x, y, z); v.set(x, y, z, h > 0.8 ? '#8a6038' : h < 0.2 ? C.brownD : C.brown); }
    for (let x = -6; x <= 6; x++) { v.set(x, 7, 4, C.rope); v.set(x, 6, 4, C.rope); } v.box(1, 3, 4, 2, 6, 4, C.rope);   // rope belt, knot and tail
  } else {
    // baron: coloured surcoat over mail, belt, skirt
    for (let y = -9; y <= -1; y++) for (let x = -6; x <= 6; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < 6 && Math.abs(z) < 3) continue; v.set(x, y, z, kind.coat(x, y, z, hash3(x, y, z))); }
    for (let x = -6; x <= 6; x++) { v.set(x, 8, 4, C.leather); } v.box(-1, 8, 4, 1, 9, 5, C.steel);
    kind.emblem?.(v);
  }
  return v; }

function headV(kind) {
  const v = new Vox(); const s = (x, y, z, c) => v.set(x, y, z, c);
  // neck + collar
  v.box(-3, 0, -3, 3, 4, 3, kind.collar || SKD);
  for (let y = 5; y <= 16; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const jaw = y < 8 ? (8 - y) : 0; if (Math.abs(x) > 5 - jaw * 0.8 || Math.abs(z) > 5 - jaw * 0.3) continue; s(x, y, z, hash3(x, y, z) > 0.9 ? SKL : SK); }
  const eyeY = kind.eyeY ?? 10;
  for (const e of [-1, 1]) {
    s(e * 3, eyeY, 6, '#ffffff'); s(e * 2, eyeY, 6, '#ffffff'); s(e * 2 + (kind.look || 0), eyeY, 6, '#20150f'); s(e * 3 + (kind.look || 0) * 0, eyeY + (kind.lid ? 1 : 0), 6, kind.lid ? SKD : '#ffffff');
    if (kind.lid) { s(e * 2, eyeY + 1, 6, SKD); s(e * 3, eyeY + 1, 6, SKD); }
    s(e * 3, eyeY + 2 + (e === 1 && kind.sly ? 1 : 0), 6, kind.brow || '#4a2a14'); s(e * 2, eyeY + 2, 6, kind.brow || '#4a2a14'); s(e * 4, eyeY + 2 + (e === 1 && kind.sly ? 1 : 0), 6, kind.brow || '#4a2a14'); s(e * 1, eyeY + 2 + (kind.frown ? -1 : 0), 6, kind.brow || '#4a2a14');
    s(e * 4, eyeY - 2, 6, kind.blush || '#f09a8c'); s(e * 3, eyeY - 2, 6, kind.blush || '#f09a8c'); }
  s(0, eyeY - 1, 6, SKD); s(0, eyeY - 2, 6, SK); s(0, eyeY - 2, 7, SKD); s(0, eyeY - 1, 7, SKD);
  // mouth (+ facial hair)
  const my = eyeY - 4;
  if (kind.mouth === 'smile') { for (let x = -2; x <= 2; x++) s(x, my + (Math.abs(x) === 2 ? 1 : 0), 6, '#a8453f'); }
  else if (kind.mouth === 'grim') { for (let x = -2; x <= 2; x++) s(x, my, 6, '#7a2f30'); s(-3, my - 1, 6, '#7a2f30'); s(3, my - 1, 6, '#7a2f30'); }
  else { for (let x = -1; x <= 1; x++) s(x, my, 6, '#9a3f3c'); s(2, my + 1, 6, '#9a3f3c'); }   // thin sly smirk
  if (kind.beard) { const b = kind.beard;
    for (let y = 4; y <= 8; y++) for (let x = -4; x <= 4; x++) for (let z = 1; z <= 6; z++) { const jaw = y < 8 ? (8 - y) : 0; if (Math.abs(x) > 5 - jaw * 0.8 + (kind.full ? 1 : 0) || z > 5 - jaw * 0.3 + 1) continue; if (y >= 7 && Math.abs(x) < 4 && z >= 5) continue; if (!kind.full && y >= 6 && Math.abs(x) > 2 && z > 3) continue; if (z > 5 - jaw * 0.3 + 1) continue; s(x, y, z, hash3(x, y, z) > 0.7 ? b[1] : b[0]); }
    for (let x = -3; x <= 3; x++) { s(x, my + 1, 7, b[0]); if (Math.abs(x) >= 2) s(x, my + 1, 6, b[0]); }   // moustache
    if (kind.points) { s(0, 3, 6, b[0]); s(0, 2, 6, b[1]); s(0, 3, 7, b[0]); }
    for (const e of [-1, 1]) for (let y = 7; y <= 11; y++) { s(e * 5, y, 3, b[0]); s(e * 5, y, 4, b[0]); }   // sideburns
  }
  if (kind.ears !== false) for (const e of [-1, 1]) { s(e * 6, 9, 1, SKD); s(e * 6, 10, 1, SK); s(e * 6, 9, 2, SKD); }
  if (kind.hair) { const h = kind.hair;   // auburn pageboy: cap, straight sides to the jaw, heavy fringe
    for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 7; y <= 19; y++) { const r = Math.hypot(x / 7, (y - 13.5) / 6.4, z / 6.8); if (r > 1) continue;
      if (z >= 5 && y < 15) continue; if (y < 10 && z > -1 && Math.abs(x) < 6) continue; if (y < 8 && z > -3) continue; s(x, y, z, hash3(x, y, z) > 0.78 ? h[1] : hash3(x, y, z) < 0.2 ? h[2] : h[0]); }
    for (let x = -5; x <= 5; x++) { s(x, 15, 6, h[0]); s(x, 14, 6, hash3(x, 1, 6) > 0.5 ? h[0] : h[2]); if (Math.abs(x) < 4) s(x, 13, 6, h[2]); } }
  if (kind.crown) { const g = C.gold;
    for (let y = 16; y <= 17; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 7 && Math.abs(x) + Math.abs(z) < 13) s(x, y, z, y === 16 ? C.goldD : g);
    for (const [x, z] of [[-6, 6], [-3, 7], [0, 7], [3, 7], [6, 6], [-7, 3], [7, 3], [-7, -2], [7, -2], [-3, -7], [3, -7], [0, -7]]) { s(x, 18, z, g); s(x, 19, z, C.goldL); if (Math.abs(x) < 4 && z === 7) { s(x, 20, z, C.goldL); } }
    s(0, 17, 8, '#ff2a3c', true); s(-3, 17, 8, '#3ad0ff', true); s(3, 17, 8, '#4aff7a', true); s(-6, 17, 7, '#3ad0ff', true); s(6, 17, 7, '#ff2a3c', true); }
  if (kind.tonsure) { for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 11; y <= 17; y++) { const r = Math.hypot(x / 6.4, (y - 13) / 5.2, z / 6.4); if (r > 1) continue; if (y >= 15 && Math.hypot(x, z) < 4.6) { s(x, y, z, SK); continue; } if (z >= 5 && y < 15) continue; if (y < 12 && z > 0) continue; s(x, y, z, hash3(x, y, z) > 0.6 ? '#8a5a30' : '#6e4524'); } }
  if (kind.coif) { // chain-mail hood with a face opening + steel nasal helm
    for (let y = 3; y <= 17; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x / 6.8, (y - 11) / 8, z / 6.8); if (r > 1) continue; if (z >= 4 && y >= 6 && y <= 14 && Math.abs(x) <= 4) continue; if (y < 5 && z >= 3) continue; if (!v.has(x, y, z) || z < 0) s(x, y, z, mailC(x, y, z)); }
    for (let y = 14; y <= 21; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const r = Math.hypot(x / 6.9, (y - 14) / 7.4, z / 6.9); if (r > 1 || r < 0.78) continue; if (y < 14) continue; s(x, y, z, y === 14 || y === 15 ? '#e6ebf4' : hash3(x, y, z) > 0.75 ? '#a9b4cc' : kind.steelBase || '#7d8aa6'); }
    for (let y = 8; y <= 14; y++) s(0, y, 7, '#5d6a86');   // nasal bar
    s(0, 21, 0, C.steelD); s(0, 22, 0, C.steel); }
  if (kind.hood) { for (let y = 0; y <= 5; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 5; z++) { const r = Math.hypot(x / 6.2, z / 5.6); if (r > 1 || r < 0.55 + (y > 3 ? 0.1 : 0)) continue; if (z > 2 && y > 3) continue; s(x, y, z, hash3(x, y, z) > 0.6 ? '#8a6038' : C.brown); } }
  return v; }

const sleeveV = (c, o = {}) => { const v = new Vox(); for (let y = -10; y <= 0; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) v.set(x, y, z, c(x, y, z)); return v; };
const foreV = (c, cuff, hand = SK) => { const v = new Vox(); for (let y = -8; y <= 0; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) v.set(x, y, z, y <= -7 ? cuff : c(x, y, z));
  v.box(-1, -12, -2, 1, -9, 2, hand); v.box(-2, -11, 0, -2, -10, 1, hand); v.set(0, -12, 2, SKD); return v; };
const thighV = (c) => { const v = new Vox(); v.box(-3, -13, -3, 3, 0, 3, c); return v; };
const shinV = (c, b) => { const v = new Vox(); v.box(-3, -11, -3, 3, -4, 3, c); v.box(-3, -11, -3, 3, -7, 3, b); v.box(-3, -14, -3, 3, -12, 5, C.bootD); v.box(-3, -11, -3, 3, -10, 3, C.leather); return v; };

function figure(R, P) {
  const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 }); const T = R.THREE;
  const root = new T.Group(), hips = new T.Group(); hips.position.y = 27 * S; root.add(hips);
  const torso = geo(P.torso); hips.add(torso); const neck = new T.Group(); neck.position.y = 18 * S; torso.add(neck); neck.add(geo(P.head));
  const arm = (sg) => { const sh = new T.Group(); sh.position.set(sg * 9 * S, 16.5 * S, 0); torso.add(sh); sh.add(geo(P.upper)); const el = new T.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(P.fore)); const hand = new T.Group(); hand.position.y = -11 * S; el.add(hand); return { sh, el, hand }; };
  const leg = (sg) => { const hp = new T.Group(); hp.position.set(sg * 3.5 * S, 0, 0); hips.add(hp); hp.add(geo(P.thigh)); const kn = new T.Group(); kn.position.y = -13 * S; hp.add(kn); kn.add(geo(P.shin)); return { hp, kn }; };
  return { root, hips, torso, neck, L: arm(1), R: arm(-1), LL: leg(1), RL: leg(-1) };
}
const DOWN = new (class { constructor() { this.x = 0; this.y = -1; this.z = 0; } })();

// ---------------------------------------------------------------- set pieces
const pos = (v, x, y, z, c, g) => v.set(x, y, z, c, g);
function groundV() { const v = new Vox(); const X = 96, Z0 = -78, Z1 = 22;
  const G = ['#2f7a3c', '#2b7238', '#33823f'], G2 = ['#3a8c46', '#36864a', '#3f9349'];
  const soil = (x, y, z) => { const d = -y, h = hash3(x, y, z); return d <= 2 ? (h > 0.5 ? '#3b2a1e' : '#35251a') : h > 0.93 ? '#8b8f98' : d >= 7 ? '#6e5a44' : (h > 0.5 ? '#5b4130' : '#54392a'); };
  for (let x = -X; x <= X; x++) for (let z = Z0; z <= Z1; z++) { const band = (Math.floor((x + 300) / 12) & 1) ? G2 : G; const h = hash3(x, 0, z); v.set(x, 0, z, band[Math.floor(h * 3)]);
    if (z === Z1) for (let y = -9; y < 0; y++) v.set(x, y, z, soil(x, y, z));
    if (x === -X || x === X) for (let y = -9; y < 0; y++) v.set(x, y, z, soil(x, y, z));
    if (h > 0.9) { v.set(x, 1, z, G2[Math.floor(h * 30) % 3]); if (h > 0.985) v.set(x, 2, z, '#4aa055'); }
    const f = hash3(x, 5, z); if (f > 0.985 && z > -40) v.set(x, 1, z, '#ffd23a'); else if (f > 0.978 && z > -40) v.set(x, 1, z, '#ffffff'); }
  return v; }
function riverV() { const v = new Vox(); for (let x = -105; x <= 105; x++) for (let z = -150; z <= -80; z++) { const h = hash3(x, 3, z); v.set(x, -3, z, h > 0.97 ? '#cfe6ff' : h > 0.5 ? '#3c78b8' : '#3570b0'); }
  for (let x = -105; x <= 105; x++) for (let z = -172; z <= -151; z++) { const hh = Math.round(3 + 2 * Math.sin(x * 0.07) + hash3(x, 9, z) * 2); for (let y = -3; y <= hh - 3; y++) v.set(x, y, z, y === hh - 3 ? (hash3(x, y, z) > 0.5 ? '#2c6a38' : '#27602f') : '#4a3a2a'); }
  return v; }
function castleV() { const v = new Vox(); const st = ['#7a8296', '#6e7689', '#868ea2'];   // Windsor's round tower on its mound, on the far bank
  for (let x = -22; x <= 22; x++) for (let z = -14; z <= 14; z++) { const r = Math.hypot(x, z) / 22; if (r > 1) continue; for (let y = 0; y <= Math.round(8 * (1 - r * r)); y++) v.set(x, y, z, hash3(x, y, z) > 0.5 ? '#2f7a3c' : '#2a6e36'); }
  for (let y = 8; y <= 26; y++) for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const r = Math.hypot(x, z); if (r > 9.3 || r < 7.5) continue; v.set(x, y, z, st[Math.floor(hash3(x, y, z) * 3)]); }
  for (let a = 0; a < 16; a++) { const x = Math.round(Math.cos(a / 16 * 6.283) * 8.5), z = Math.round(Math.sin(a / 16 * 6.283) * 8.5); if (a % 2 === 0) { v.box(x, 27, z, x, 29, z, st[1]); } }
  for (let y = 8; y <= 26; y++) if (y % 6 === 3) { v.set(0, y, 9, '#2a2d3e'); v.set(0, y + 1, 9, '#2a2d3e'); }
  v.box(-20, 8, -2, -12, 18, 2, st[0]); for (let x = -20; x <= -12; x += 2) v.box(x, 19, -2, x, 20, 2, st[1]); v.box(10, 8, -3, 18, 15, 3, st[2]); for (let x = 10; x <= 18; x += 2) v.box(x, 16, -3, x, 17, 3, st[1]);
  v.set(0, 31, 0, '#ffffff'); v.box(0, 29, 0, 0, 38, 0, '#6a4326'); return v; }
function pavilionV() { const v = new Vox(); const stripe = (x) => ((Math.floor((x + 400) / 4) & 1) ? '#a82a34' : '#e6d7b2');
  const HW = 34, WH = 14;
  for (let y = 0; y <= WH; y++) for (let x = -HW; x <= HW; x++) for (let z = -3; z <= 0; z++) { const door = Math.abs(x) <= 7 && y <= 11 && z <= 0; if (door) { v.set(x, y, z, z === -3 ? '#2a1c2e' : null); continue; } const dk = (y === 0 || y === WH) ? 0.82 : 1; const c = stripe(x); v.set(x, y, z, hash3(x, y, 9) > 0.9 ? (c === C.red ? C.redD : C.creamD) : c); }
  for (let x = -HW; x <= HW; x += 4) { v.set(x, WH, 1, C.gold); v.set(x + 1, WH - 1, 1, C.gold); }   // scalloped valance
  for (let i = 0; i <= 30; i++) { const r = HW + 3 - i * 1.2; if (r < 1) break; const y = WH + 1 + i; for (let x = -Math.round(r); x <= Math.round(r); x++) for (let z = -3; z <= 0; z++) v.set(x, y, z, stripe(Math.round(x * (HW + 3) / Math.max(r, 3)))); }
  v.box(0, WH + 31, -2, 0, WH + 38, -2, C.woodD); v.box(-1, WH + 30, -3, 1, WH + 30, -1, C.gold);
  for (const px of [-8, 8]) v.box(px, 0, 1, px, WH - 1, 1, C.woodD);
  return v; }
function poleV(h, c = C.woodD) { const v = new Vox(); v.box(0, 0, 0, 0, h, 0, c); v.box(-1, h + 1, -1, 1, h + 2, 1, C.gold); v.set(0, h + 3, 0, C.goldL); return v; }
function willowV(seed = 1) { const v = new Vox(); const trunk = [C.woodD, '#4a2e18'];
  for (let y = 0; y <= 20; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) <= 2.3 - y * 0.03) v.set(x + Math.round(Math.sin(y * 0.2 + seed) * 1), y, z, trunk[(x + y + z) & 1]);
  for (let i = 0; i < 70; i++) { const a = hash3(i, seed, 1) * 6.283, r = 3 + hash3(i, seed, 2) * 13, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r * 0.6), top = 24 + Math.round(hash3(i, seed, 3) * 6 - r * 0.25), len = 10 + Math.round(hash3(i, seed, 4) * 14);
    for (let y = top; y > top - len; y--) v.set(x, y, z, hash3(i, y, seed) > 0.55 ? '#5aa04a' : '#4a8c3e'); }
  for (let x = -12; x <= 12; x++) for (let z = -8; z <= 8; z++) for (let y = 22; y <= 28; y++) { if (Math.hypot(x / 12, (y - 25) / 3.6, z / 8) < 1) v.set(x, y, z, hash3(x, y, z) > 0.5 ? '#5aa04a' : '#4a8c3e'); }
  return v; }
function deskV() { // desk-local voxels (x right, y up the slope, z = surface normal); parchment lies on the z = 2 top face
  const v = new Vox(); const XW = 13, YH = 18;
  for (let x = -XW; x <= XW; x++) for (let y = -YH; y <= YH; y++) for (let z = -1; z <= 2; z++) { const rim = Math.abs(x) === XW || Math.abs(y) === YH; const h = hash3(x, y, z);
    v.set(x, y, z, z === 2 ? (rim ? C.woodD : (y % 9 === 0 ? C.woodD : h > 0.7 ? C.woodL : C.wood)) : (h > 0.6 ? C.wood : C.woodD)); }
  for (let x = -XW - 1; x <= XW + 1; x++) { v.box(x, -YH - 2, -1, x, -YH - 1, 5, x % 2 === 0 ? C.woodL : C.wood); }   // lip at the foot where the inkwell stands
  for (let y = -YH - 2; y <= YH; y++) { v.box(-XW - 1, y, -1, -XW - 1, y, 3, C.woodD); v.box(XW + 1, y, -1, XW + 1, y, 3, C.woodD); }
  return v; }
function supportsV() { // world voxels under/behind the desk: lower cabinet + sloped side walls
  const v = new Vox(); const X = 14; const zc = -2, yc = 21, SIN = 0.643, COS = 0.766;
  const top = (z) => yc + ((zc - z) / SIN) * COS - 2;
  for (let z = -16; z <= 12; z++) { const t = Math.min(46, Math.round(top(z))); for (let y = 0; y <= t; y++) for (const x of [-X, X, -X + 1, X - 1]) v.set(x, y, z, hash3(x, y, z) > 0.55 ? C.woodD : C.wood); }
  for (let x = -X; x <= X; x++) for (let y = 0; y <= 6; y++) for (let z = -16; z <= 11; z++) { if (z < 10 && y > 1 && Math.abs(x) < X - 1) { if (z > -10) continue; }
    v.set(x, y, z, (z === 11 || z === 10) ? ((x % 7 === 0 || y === 0 || y === 6) ? C.woodD : (hash3(x, y, 1) > 0.8 ? C.woodL : C.wood)) : C.woodD); }
  for (let y = 2; y <= 4; y++) for (let x = -3; x <= 3; x++) { if (Math.abs(x) === 3 || y === 2 || y === 4) v.set(x, y, 12, C.goldD); } v.set(0, 3, 12, C.gold);
  for (let x = -X; x <= X; x++) for (let z = -16; z <= -9; z++) for (let y = 9; y <= 46; y++) { const t = top(z); if (y <= t - 1 && z >= -16) if (Math.abs(x) >= X - 1 || z <= -15) v.set(x, y, z, C.woodD); }
  return v; }
function quillV() { const v = new Vox(); for (let i = 0; i <= 15; i++) { const w = i < 4 ? 0 : Math.round(Math.sin((i - 3) / 12 * 3.14) * 2.2); for (let k = -w; k <= w; k++) v.set(k, i, 0, (i + k) % 3 === 0 ? '#ffffff' : '#ece7da'); v.set(0, i, 0, '#cfc7b4'); if (w === 0 && i < 4) v.set(0, i, 0, '#d8d0bc'); }
  v.set(0, -1, 0, '#1a1410'); v.set(0, 0, 0, '#3a2a20'); return v; }
function sealV() { const v = new Vox(); const R = 7;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const r = Math.hypot(x, y); if (r > R + 0.3) continue; for (let z = 0; z <= 2; z++) v.set(x, y, z, r > R - 1.2 ? (z === 2 ? C.goldL : C.gold) : (z === 0 ? '#a9b2c2' : (hash3(x, y, z) > 0.5 ? '#d9dfeb' : '#c4ccda'))); }
  for (let z = 3; z <= 8; z++) for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.hypot(x, y) <= 3.2 - (z - 3) * 0.2) v.set(x, y, z, z === 4 ? C.gold : C.woodD);
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = 9; z <= 10; z++) if (Math.hypot(x, y) <= 4.2) v.set(x, y, z, z === 10 ? C.woodL : C.woodD);
  return v; }
function waxV() { const v = new Vox(); const R = 5; for (let x = -R - 1; x <= R + 1; x++) for (let y = -R - 1; y <= R + 1; y++) { const r = Math.hypot(x, y) + (hash3(x, y, 4) - 0.5) * 1.2; if (r > R) continue; const hgt = r < R - 1.5 ? 2 : 1; for (let z = 0; z <= hgt; z++) v.set(x, y, z, z === hgt ? (hash3(x, y, 7) > 0.6 ? '#d83a48' : '#c42a38') : '#9c1823'); }
  for (let y = -R - 2; y >= -R - 9; y--) { v.set(-1, y, 0, '#e8d8a8'); v.set(0, y, 0, '#e8d8a8'); v.set(1, y, 0, '#d9c88c'); }   // the tag the seal hangs on
  return v; }
function candleV() { const v = new Vox(); v.box(-3, 0, -3, 3, 0, 3, C.goldD); v.box(-1, 1, -1, 1, 1, 1, C.gold); v.box(-2, 2, -2, 2, 2, 2, C.goldD); v.box(-2, 3, -2, 2, 12, 2, '#f4ecd0'); v.box(-1, 13, -1, 1, 13, 1, '#f4ecd0'); v.set(0, 14, 0, '#3a2a20'); for (let y = 9; y <= 12; y++) v.set(2, y, 1, '#e8dcb0'); return v; }
function inkV() { const v = new Vox(); v.box(-2, 0, -2, 2, 3, 2, '#2a2438'); v.box(-1, 4, -1, 1, 4, 1, '#1a1426'); v.set(0, 3, 0, '#0a0814'); v.box(2, 2, 2, 2, 3, 2, '#3a3450'); return v; }
function torchV() { const v = new Vox(); v.box(0, 0, 0, 0, 30, 0, C.woodD); v.box(-1, 1, -1, 1, 1, 1, C.woodD); v.box(-2, 24, -2, 2, 27, 2, '#4a3a2a'); v.box(-2, 28, -2, 2, 28, 2, C.goldD); return v; }

// ---------------------------------------------------------------- the characters
const KING = { torso: 'king', head: { crown: true, hair: ['#7b4a26', '#945c30', '#5a3418'], beard: ['#6e4222', '#8a5630'], points: true, sly: true, lid: true, mouth: 'smirk', eyeY: 10, brow: '#4a2a14', collar: C.furD, look: 1 } };
function makeKing(R) {
  const mailArm = (x, y, z) => mailC(x, y, z);
  return figure(R, { torso: torsoV('king'), head: headV(KING.head), upper: sleeveV(mailArm), fore: foreV(mailArm, C.gold), thigh: thighV(C.hose), shin: shinV(C.hose, C.boot) }); }
function makeMonk(R) { return figure(R, { torso: torsoV('monk'), head: headV({ tonsure: true, hood: true, mouth: 'smile', eyeY: 10, brow: '#6e4524', blush: '#f08a80', look: 0, collar: C.brown }), upper: sleeveV((x, y, z) => hash3(x, y, z) > 0.8 ? '#8a6038' : C.brown), fore: foreV((x, y, z) => hash3(x, y, z) > 0.8 ? '#8a6038' : C.brown, C.brownD), thigh: thighV(C.brown), shin: shinV(C.brown, C.bootD) }); }
function makeBaron(R, o) {
  const coat = (x, y, z, h) => { if (y >= 15 && Math.abs(z) < 3) return mailC(x, y, z); if (o.chevron && z >= 2 && y >= 4 && y <= 14 && Math.abs(Math.abs(x) - (14 - y) * 0.6) < 1.2) return C.cream; return h > 0.8 ? o.c1 : h < 0.15 ? o.c2 : o.c0; };
  const k = { coat, emblem: (v) => { if (o.cross) { for (let y = 4; y <= 14; y++) v.set(0, y, 4, C.cream); for (let x = -3; x <= 3; x++) v.set(x, 10, 4, C.cream); } } };
  return figure(R, { torso: torsoV(k), head: headV({ coif: true, steelC: o.steel, steelBase: o.helm, mouth: o.mouth || 'grim', eyeY: 10, frown: true, beard: o.beard, full: true, brow: o.beard?.[0] || '#5a3a20', blush: '#e08a7c', look: o.look ?? 0, ears: false, collar: C.mail }), upper: sleeveV(mailC), fore: foreV(mailC, C.leather, SK), thigh: thighV('#4a3a2c'), shin: shinV('#4a3a2c', C.bootD) }); }

// ---------------------------------------------------------------- createScene
export function createScene({ canvas, W, H, from = 0, to = 100, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 64, exposure: 1.1, envI: 0.5, ao: 0.5 }); const { THREE, scene } = R;
  const V3 = THREE.Vector3;
  // ---- timeline: count 0 -> guess over C0..C1 (ease-out); the seal lands on the instant the last tick lands
  const PC = to <= 12 ? 1.5 : to <= 60 ? 1.8 : 2.1, span = Math.max(1, to);
  const ease = (k) => 1 - (1 - k) ** PC, prog = (t) => ease(seg(t, C0, C1));
  const LIT = C0 + (1 - (0.5 / span) ** (1 / PC)) * (C1 - C0);
  const WEND = Math.max(C0 + 0.35, LIT - 0.62);                     // the clerk's last stroke
  const PRESS0 = Math.max(C0 + 0.5, LIT - 0.16);                    // the seal starts down

  // ---- the world
  const ground = R.objOf(R.geoOf(groundV(), { scale: S, jitter: 0.04 }), false); ground.position.set(0, 0, 0); scene.add(ground);
  const river = R.objOf(R.geoOf(riverV(), { scale: S, jitter: 0.03 }), false, R.glossMat); scene.add(river);
  const castle = R.vobj(castleV(), { scale: S * 1.1, shadow: false }); castle.position.set(-17, 0.1, -85 * S * 1.1 - 6); scene.add(castle);
  const PS = S * 1.32; const pav = R.vobj(pavilionV(), { scale: PS }); pav.position.set(0, 0, -26); scene.add(pav);
  for (const [x, z, sd, sc] of [[-27, -20, 1, 0.8], [29, -24, 2, 0.9]]) { const w = R.vobj(willowV(sd), { scale: S * sc, shadow: false }); w.position.set(x, 0, z); scene.add(w); }
  const flags = [];   // cloth: a subdivided plane whose vertices ripple
  const cloth = (w, h, color, trim, wave = 1) => { const g = new THREE.PlaneGeometry(w, h, 10, 4); const base = g.attributes.position.array.slice(); const cv = R.canvasTex(32, 16);
    cv.g.fillStyle = color; cv.g.fillRect(0, 0, 32, 16); cv.g.fillStyle = trim; cv.g.fillRect(0, 0, 32, 2); cv.g.fillRect(0, 14, 32, 2); cv.g.fillStyle = C.goldL; cv.g.fillRect(8, 5, 6, 6); cv.g.fillRect(16, 5, 5, 4); cv.g.fillRect(14, 7, 2, 1); cv.t.magFilter = THREE.NearestFilter; cv.t.needsUpdate = true;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: cv.t, side: THREE.DoubleSide, roughness: 0.8 })); m.castShadow = true; R.disposables.push(g, m.material); flags.push({ m, g, base, w, wave }); return m; };
  const flag0 = cloth(5.2, 2.6, C.red, C.gold); flag0.position.set(5 + 0.1 * 0 + 2.6, 0, 0); scene.add(flag0);
  const pole0 = R.vobj(new Vox(), { scale: S }); scene.add(pole0);
  // torches either side of the pavilion door
  const torches = [];
  for (const x of [-14, 22]) { const t = R.vobj(torchV(), { scale: S }); t.position.set(x, 0, -17); scene.add(t); const gl = R.glow('#ffb04a', 7, 0.55); gl.position.set(x, 30 * S + 0.8, -16); const pl = new THREE.PointLight('#ffa040', 0, 60, 1.5); pl.position.set(x, 30 * S + 1, -14); scene.add(pl); torches.push({ gl, pl, x }); }

  // ---- desk (a sloped writing desk, normal tilted 40 deg off vertical), supports, inkwell, candle
  const PHI = 0.7, YC = 21, DY = YC * S, DZ = -2 * S;
  const sup = R.vobj(supportsV(), { scale: S }); sup.position.set(0, 0, 0); sup.scale.setScalar(K); scene.add(sup);
  const deskG = new THREE.Group(); deskG.position.set(0, DY * K, DZ * K); deskG.rotation.x = -PHI; deskG.scale.setScalar(K); scene.add(deskG);
  const desk = R.vobj(deskV(), { scale: S }); deskG.add(desk);
  const PW = 24, PH = 34, TPX = 4;                                  // parchment in voxels; texture px per voxel
  const PT = R.canvasTex(PW * TPX, PH * TPX); PT.t.magFilter = THREE.NearestFilter; PT.t.minFilter = THREE.LinearFilter; PT.t.anisotropy = 8;
  const base = document.createElement('canvas'); base.width = PW * TPX; base.height = PH * TPX; const bg = base.getContext('2d');
  { const w = base.width, h = base.height; bg.fillStyle = '#ecd9a8'; bg.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { bg.fillStyle = hash3(i, 1, 1) > 0.5 ? 'rgba(200,160,90,0.18)' : 'rgba(255,245,215,0.25)'; bg.fillRect(Math.floor(hash3(i, 2, 1) * w), Math.floor(hash3(i, 3, 1) * h), 2 + Math.floor(hash3(i, 4, 1) * 5), 2); }
    const grd = bg.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, h * 0.75); grd.addColorStop(0, 'rgba(120,70,20,0)'); grd.addColorStop(1, 'rgba(120,70,20,0.45)'); bg.fillStyle = grd; bg.fillRect(0, 0, w, h);
    bg.fillStyle = '#8a1c26'; bg.fillRect(5, 4, w - 10, 1); bg.fillRect(5, h - 6, w - 10, 1);   // red rules top and bottom
    const hdr = 'MAGNA CARTA'; bg.fillStyle = '#8a1c26'; pixText(hdr, (x, y) => bg.fillRect(5 + x * 2, 8 + y * 2, 2, 2), 1);
    bg.fillStyle = C.goldD; for (let x = 12; x < w - 12; x += 4) bg.fillRect(x, 20, 2, 1);
    }
  const LINES = 12, LINESR = 9, LY0 = 28, LDY = 5, LX0 = 8, LX1 = 41; function w_() { return PW * TPX; }
  const words = []; for (let l = 0; l < LINES; l++) { const ws = []; let x = LX0; while (x < LX1 - 5) { const len = Math.min(LX1 - x, 5 + Math.floor(hash3(l, ws.length, 3) * 11)); ws.push([x, x + len]); x += len + 3; } words.push(ws); }
  const lineLen = words.map((ws) => ws.reduce((a, [x0, x1]) => a + (x1 - x0), 0)); const RET = 12; const TOTAL = lineLen.reduce((a, b) => a + b, 0) + RET * (LINES - 1);
  // the right-hand column is already inked (the clerk has been at it a while)
  const rcol = []; for (let l = 0; l < LINESR; l++) { const ws = []; let x = 52; while (x < 87) { const len = Math.min(88 - x - 1, 4 + Math.floor(hash3(l, ws.length, 13) * 10)); if (len < 3) break; ws.push([x, x + len]); x += len + 3; } rcol.push(ws); }
  { for (let l = 0; l < LINESR; l++) { const y = LY0 + l * LDY; for (const [x0, x1] of rcol[l]) { bg.fillStyle = hash3(l, x0, 18) > 0.85 ? '#6a3a1c' : '#4a2e1e'; bg.fillRect(x0, y, x1 - x0, 2); } } bg.fillStyle = 'rgba(138,28,38,0.55)'; bg.fillRect(47, 26, 1, 59); }
  let drawnKey = -1;
  const paint = (px) => { const g = PT.g; g.drawImage(base, 0, 0); let left = px;
    for (let l = 0; l < LINES && left > 0; l++) { const y = LY0 + l * LDY; for (const [x0, x1] of words[l]) { if (left <= 0) break; const n = Math.min(x1 - x0, left); g.fillStyle = hash3(l, x0, 8) > 0.82 ? '#6a3a1c' : '#3a2416'; g.fillRect(x0, y, n, 2); if (hash3(l, x0, 9) > 0.7) g.fillRect(x0 + 1, y - 1, 1, 1); left -= n; } left -= RET; }
    PT.t.needsUpdate = true; };
  const parch = new THREE.Mesh(new THREE.PlaneGeometry(PW * S, PH * S), new THREE.MeshStandardMaterial({ map: PT.t, roughness: 0.9 })); parch.position.z = 2.6 * S; parch.receiveShadow = true; deskG.add(parch); R.disposables.push(parch.geometry, parch.material);
  const edge = R.vobj((() => { const v = new Vox(); for (let x = -PW / 2; x <= PW / 2; x++) { v.set(x, -PH / 2, 2, '#c8a96a'); v.set(x, PH / 2 - 1, 2, '#c8a96a'); } for (let y = -PH / 2; y < PH / 2; y++) { v.set(-PW / 2, y, 2, '#c8a96a'); v.set(PW / 2 - 1, y, 2, '#c8a96a'); } return v; })(), { scale: S, shadow: false }); deskG.add(edge); edge.position.set(0, 0, 0.55 * S);
  // writing position (desk-local voxels) for a given amount of written pixels
  const penAt = (px) => { let left = px; for (let l = 0; l < LINES; l++) { const y = LY0 + l * LDY; const tot = lineLen[l];
      if (left <= tot) { let a = left; for (const [x0, x1] of words[l]) { const n = x1 - x0; if (a <= n) return [x0 + a, y, true]; a -= n; } return [LX1, y, true]; }
      left -= tot; if (left <= RET) { const k = left / RET; const nx = LX0, ny = LY0 + (l + 1) * LDY; return [lerp(LX1, nx, smooth(k)), lerp(y, ny, smooth(k)), false]; } left -= RET; }
    return [LX1, LY0 + (LINES - 1) * LDY, false]; };
  const toDesk = (cx, cy) => new V3((cx / TPX - PW / 2), (PH / 2 - cy / TPX), 0);
  // wax + imprint + seal (desk-local)
  const SEAL_U = 6, SEAL_V = -8.5;
  const wax = R.vobj(waxV(), { scale: S, mat: 'gloss' }); deskG.add(wax); wax.position.set(SEAL_U * S, SEAL_V * S, 2.9 * S);
  const imp = R.canvasTex(64, 64); { const g = imp.g; g.clearRect(0, 0, 64, 64); g.imageSmoothingEnabled = false;
    g.fillStyle = '#8a1220'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.strokeStyle = '#e0505c'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.stroke(); g.strokeStyle = '#b52432'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 21, 0, 7); g.stroke();
    g.fillStyle = '#e0505c';   // the king on horseback, sword raised (pixel silhouette)
    const px = (x, y, w = 1, h = 1) => g.fillRect(16 + x * 2, 16 + y * 2, w * 2, h * 2);
    px(2, 8, 11, 4); px(10, 5, 3, 4); px(12, 4, 3, 2); px(0, 7, 3, 3); px(1, 12, 2, 4); px(4, 12, 2, 4); px(9, 12, 2, 4); px(12, 12, 2, 4); px(5, 3, 3, 5); px(5, 1, 3, 2); px(6, 0, 1, 1); px(8, 2, 1, 5); px(9, 0, 1, 3); px(13, 5, 1, 2);
    imp.t.magFilter = THREE.NearestFilter; imp.t.needsUpdate = true; }
  const impM = new THREE.Mesh(new THREE.PlaneGeometry(10.4 * S, 10.4 * S), new THREE.MeshStandardMaterial({ map: imp.t, transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); R.disposables.push(impM.geometry, impM.material);
  impM.position.set(SEAL_U * S, SEAL_V * S, 2.9 * S + 2.1 * S); deskG.add(impM); impM.visible = false;
  const seal = R.vobj(sealV(), { scale: S * 0.82, mat: 'metal' }); deskG.add(seal);
  const quill = R.vobj(quillV(), { scale: S * 1.35 }); scene.add(quill);
  const ink = R.vobj(inkV(), { scale: S }); deskG.add(ink); ink.position.set(-9 * S, -PH / 2 * S - 0.2, 4 * S);
  const candle = R.vobj(candleV(), { scale: S * 0.9 }); deskG.add(candle); candle.position.set(9.2 * S, (-PH / 2 - 1) * S, 4.4 * S);
  const flame = R.glow('#ffc060', 3.6, 0.9); const flameCore = R.glow('#fff2c0', 1.4, 1.0); const cl = new THREE.PointLight('#ffb050', 5, 14, 1.6); scene.add(cl);
  // splat particles + gleam
  const NP = 12, parts = R.cubes(NP, S * 0.9, new THREE.MeshStandardMaterial({ color: '#c42a38', roughness: 0.4 })); R.disposables.push(parts.material);
  const NS = 10, spark = R.cubes(NS, S * 0.7, new THREE.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false })); R.disposables.push(spark.material);
  const gleam = R.glow('#fff1c0', 12, 0); const ring = R.glow('#ffe9a0', 8, 0);

  // ---- characters
  const clerk = makeMonk(R); clerk.root.position.set(-11.2, 0, 2.2); clerk.root.rotation.y = 1.15; scene.add(clerk.root);
  const king = makeKing(R); king.root.position.set(13.6, 0, 1.2); king.root.rotation.y = -0.55; scene.add(king.root);
  const barL = makeBaron(R, { c0: C.blue, c1: '#3a6dc4', c2: C.blueD, chevron: true, beard: ['#5a3a20', '#7a5030'], helm: '#6f86b4', mouth: 'grim', look: 1 }); barL.root.position.set(-18.6, 0, -9); barL.root.rotation.y = 0.5; scene.add(barL.root);
  const barR = makeBaron(R, { c0: C.green, c1: '#3a9c58', c2: C.greenD, cross: true, beard: ['#8a8a8a', '#b0b0b0'], helm: '#6f9a86', mouth: 'grim', look: -1 }); barR.root.position.set(18.6, 0, -9); barR.root.rotation.y = -0.5; scene.add(barR.root);
  const banL = R.vobj(poleV(58), { scale: S }); scene.add(banL); const banR = R.vobj(poleV(54, C.woodD), { scale: S }); scene.add(banR);
  const clothL = cloth(5.6, 3.2, C.blue, C.cream); scene.add(clothL); const clothR = cloth(5.6, 3.2, C.green, C.cream); scene.add(clothR);
  const bands = [];

  // ---- lights: warm low key from the left, cool moonlit rim from behind, torch + candle glows
  scene.add(new THREE.HemisphereLight('#aab8ff', '#4a3a2a', 0.85));
  const key = R.keyLight('#ffd7a0', 2.1, [-26, 46, 46], 34); key.target.position.set(0, 10, 0);
  const rim = new THREE.DirectionalLight('#8fb2ff', 1.1); rim.position.set(30, 30, -40); scene.add(rim);
  const fillL = new THREE.DirectionalLight('#9cb0ff', 0.45); fillL.position.set(40, 10, 50); scene.add(fillL);

  // ---- IK for the two near arms (two-bone, in torso space)
  const tmp = new V3(), tl = new V3(), el3 = new V3(), dirv = new V3(), pp = new V3(), qn = new THREE.Quaternion(), qi = new THREE.Quaternion(), down = new V3(0, -1, 0), up3 = new V3();
  const L1 = 10 * S, L2 = 11.2 * S;
  const ik = (fig, arm, target, pole) => { fig.root.updateMatrixWorld(true); fig.torso.worldToLocal(tl.copy(target)); const s = arm.sh.position; dirv.copy(tl).sub(s); let dist = dirv.length(); const mx = L1 + L2 - 0.02, mn = Math.abs(L1 - L2) + 0.05; dist = Math.max(mn, Math.min(mx, dist)); dirv.normalize();
    const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); pp.copy(pole); pp.addScaledVector(dirv, -pole.dot(dirv)).normalize();
    el3.copy(s).addScaledVector(dirv, a).addScaledVector(pp, h); tmp.copy(el3).sub(s).normalize(); arm.sh.quaternion.setFromUnitVectors(down, tmp);
    up3.copy(s).addScaledVector(dirv, dist).sub(el3).normalize(); qi.copy(arm.sh.quaternion).invert(); up3.applyQuaternion(qi); arm.el.quaternion.setFromUnitVectors(down, up3); };
  const w3 = new V3(), w4 = new V3(), w5 = new V3(); const dl = (x, y, z) => deskG.localToWorld(w3.set(x * S, y * S, z * S).clone());
  const QDIR = new V3(0.5, 0.78, 0.38).normalize();
  const sealPos = (t) => { // desk-local voxel coords of the seal matrix origin
    const rise = smooth(seg(t, 0.12, Math.max(0.5, PRESS0 - 0.1)));
    let u = lerp(17, SEAL_U + 1, rise), v = lerp(-9, SEAL_V + 1, rise), z = lerp(14, 20, rise) + 1.0 * Math.sin(t * 6) * rise * (1 - seg(t, PRESS0 - 0.2, PRESS0));
    if (t > PRESS0 - 0.2) { const k = seg(t, PRESS0, LIT); const dd = k * k; const fall = seg(t, PRESS0 - 0.2, PRESS0) * 0; u = lerp(SEAL_U + 1, SEAL_U, dd); v = lerp(SEAL_V + 1, SEAL_V, dd); z = lerp(20, 3.2 + 0.1, dd); }
    if (t > LIT) { const k = smooth(seg(t, LIT + 0.13, LIT + 0.5)); const hold = LIT + 0.13; u = lerp(SEAL_U, SEAL_U + 6.5, k); v = lerp(SEAL_V, SEAL_V - 8, k); z = lerp(3.2, 13, k) - 0.35 * pulse(t - LIT, 26); if (t < hold) { u = SEAL_U; v = SEAL_V; z = 3.2 - 0.5 * pulse(t - LIT, 22) * 0; } }
    return [u, v, z]; };
  const ptmp = new V3(); const ZM = 1.2;
  function update(t) {
    const count = to === 0 ? 0 : t >= LIT ? to : Math.min(to, Math.max(0, Math.round(to * prog(t))));
    const ts = t - LIT, hit = ts > 0 ? 1 : 0;
    // camera: gentle push-in; kick on the seal
    const kick = ts > 0 ? 0.5 * Math.exp(-9 * ts) * Math.sin(ts * 55) : 0; const push = smooth(seg(t, 0, D));
    R.look(0.2 + 0.6 * push, R.hh / ZM - 4.4 + kick * 0.6, 0, ZM + 0.05 * push, new V3(0.02, 0.33, 1).normalize());
    // clerk writing
    const wk = smooth(seg(t, C0 - 0.1, WEND)); const wp = (1 - (1 - seg(t, C0 - 0.1, WEND)) ** 1.25) * TOTAL; const px = Math.min(TOTAL, wp);
    const key2 = Math.floor(px); if (key2 !== drawnKey) { drawnKey = key2; paint(px); }
    const pen = penAt(px); const writing = t < WEND ? 1 : 0; const lift = writing && pen[2] ? 0 : 0.7; const away = smooth(seg(t, WEND, WEND + 0.28));
    const tip = dl(...(() => { const d = toDesk(pen[0], 0); return [d.x, pen[1] ? (PH / 2 - pen[1] / TPX) : 0, 2.6 + lift + 5 * away]; })());
    { const tp = penAt(px); const d = toDesk(tp[0], tp[1]); const wy = d.y; tip.copy(dl(d.x, wy, 2.8 + (tp[2] ? 0.2 : 1.6) + 3 * away)); tip.x -= 3.4 * away; tip.y -= 1.0 * away; }
    quill.position.copy(tip); quill.visible = away < 0.96; quill.quaternion.setFromUnitVectors(new V3(0, 1, 0), QDIR);
    const grip = tip.clone().addScaledVector(QDIR, 3.6);
    clerk.root.position.set(-11.2 + 0.4 * away + 0.5 * smooth(seg(t, 0, 1)) * (1 - away), 0, 2.2); clerk.root.rotation.y = 1.15 - 0.55 * away;
    clerk.torso.rotation.set(0.24 * (1 - away) + 0.05 * away, 0, 0.03 * Math.sin(t * 3)); clerk.neck.rotation.set(0.22 * (1 - away) - 0.1 * away + 0.05 * Math.sin(t * 7) * writing, -0.1 * (1 - away) + 0.2 * away, 0);
    ik(clerk, clerk.R, grip, new V3(-0.5, -0.7, 0.4));
    clerk.L.sh.rotation.set(0.05, 0, 0.12); clerk.L.el.rotation.set(-0.35 - 0.2 * away, 0, 0);
    clerk.LL.hp.rotation.set(0.1, 0, 0.03); clerk.RL.hp.rotation.set(-0.05, 0, -0.03);
    // king: seal in the near (left) hand
    const sp = sealPos(t); seal.position.set(sp[0] * S, sp[1] * S, sp[2] * S);
    const pressed = t >= LIT; wax.visible = true; const sq = pressed ? smooth(seg(t, LIT, LIT + 0.1)) : 0;
    wax.scale.set(lerp(0.78, 1.22, sq), lerp(0.78, 1.22, sq), lerp(1.15, 0.55, sq)); impM.visible = pressed && t > LIT + 0.1;
    impM.material.opacity = 1; impM.scale.setScalar(lerp(0.95, 1, smooth(seg(t, LIT + 0.1, LIT + 0.3))));
    const hand = dl(sp[0] + 0, sp[1] + 0, sp[2] + 9); hand.copy(dl(sp[0], sp[1], sp[2] + 8.5));
    const breathe = Math.sin(t * 2.4) * 0.02;
    king.root.position.set(13.6 - 0.5 * smooth(seg(t, 0.1, PRESS0)) - 0.4 * smooth(seg(t, PRESS0 - 0.2, LIT)), 0 - 0.5 * smooth(seg(t, PRESS0 - 0.2, LIT)) * 0, 1.2); king.root.rotation.y = -0.55 + 0.1 * smooth(seg(t, 0.1, PRESS0));
    king.torso.rotation.set(0.12 + 0.28 * smooth(seg(t, PRESS0 - 0.2, LIT)) - 0.22 * smooth(seg(t, LIT + 0.13, LIT + 0.5)) + breathe, 0.05, 0); king.neck.rotation.set(0.1 - 0.16 * smooth(seg(t, LIT + 0.13, LIT + 0.5)), -0.2 + 0.2 * smooth(seg(t, LIT + 0.13, LIT + 0.5)), 0);
    ik(king, king.L, hand, new V3(0.8, -0.6, -0.3));
    king.R.sh.rotation.set(0.1, 0, -0.15); king.R.el.rotation.set(-0.5, 0, 0);
    king.LL.hp.rotation.set(0.04, 0, 0.05); king.RL.hp.rotation.set(-0.03, 0, -0.06);
    // barons: guard the charter, nod at the seal
    const nod = ts > 0.02 ? 0.28 * Math.exp(-4 * ts) * Math.sin(ts * 9) + 0.12 * smooth(seg(ts, 0, 0.3)) : 0;
    for (const [b, s2, ph] of [[barL, 1, 0], [barR, -1, 1.3]]) { b.torso.rotation.set(0.05 + 0.02 * Math.sin(t * 2 + ph), 0, 0); b.neck.rotation.set(0.04 + nod, 0.2 * s2 * (1 - smooth(seg(t, 0, 1.2))), 0);
      b.root.position.y = 0.1 * Math.abs(Math.sin(ts * 12)) * Math.exp(-3 * Math.max(0, ts)) * hit; b.LL.hp.rotation.set(0.02, 0, 0.06); b.RL.hp.rotation.set(-0.02, 0, -0.06); }
    // barons hold banners (poles upright in the hand), the far arm folded
    barL.R.sh.rotation.set(-0.5, 0, -0.35); barL.R.el.rotation.set(-1.3, 0, 0); barL.L.sh.rotation.set(0.1, 0, 0.25); barL.L.el.rotation.set(-0.9, 0, 0);
    barR.L.sh.rotation.set(-0.5, 0, 0.35); barR.L.el.rotation.set(-1.3, 0, 0); barR.R.sh.rotation.set(0.1, 0, -0.25); barR.R.el.rotation.set(-0.9, 0, 0);
    scene.updateMatrixWorld(true); barL.R.hand.getWorldPosition(ptmp); banL.position.set(ptmp.x, 0, ptmp.z); barR.L.hand.getWorldPosition(ptmp); banR.position.set(ptmp.x, 0, ptmp.z);
    clothL.position.set(banL.position.x + 2.9, 58 * S - 0.4, banL.position.z); clothR.position.set(banR.position.x + 2.9, 54 * S - 0.4, banR.position.z);
    flag0.position.set(2.7, (14 + 38) * 0.42 * 1.32 + 0.9, -26.1);
    const surge = 1 + 0.9 * (ts > 0 ? Math.exp(-3 * ts) : 0);
    for (const f of flags) { const a = f.g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = f.base[i] + f.w / 2, k = x / f.w; a[i + 2] = Math.sin(k * 7 - t * 7 * surge) * 0.5 * k * f.wave * surge; a[i + 1] = f.base[i + 1] + Math.sin(k * 5 - t * 6) * 0.12 * k; } f.g.attributes.position.needsUpdate = true; f.g.computeVertexNormals(); }
    // torches + candle: flicker
    for (const T of torches) { const f = 0.8 + 0.2 * Math.sin(t * 17 + T.x) + 0.1 * Math.sin(t * 29); T.gl.material.opacity = 0.5 * f; T.gl.scale.setScalar(0.9 + 0.15 * f); T.pl.intensity = 14 * f; }
    deskG.updateWorldMatrix(true, false); candle.updateWorldMatrix(true, false); const fl = 0.85 + 0.15 * Math.sin(t * 23) + 0.08 * Math.sin(t * 41) + 0.3 * pulse(ts, 7) * hit;
    ptmp.set(0, 15.6 * 0.9 * S, 0); candle.localToWorld(ptmp); flame.position.copy(ptmp).add(new V3(0, 0.3, 1.2)); flame.scale.setScalar(0.8 * fl); flame.material.opacity = 0.55 * fl; flameCore.position.copy(ptmp).add(new V3(0, 0.1, 1.4)); flameCore.scale.setScalar(0.8 * fl); cl.position.copy(ptmp).add(new V3(0, 1.2, 3)); cl.intensity = 7 * fl;
    // impact reactions
    const wp0 = new V3(SEAL_U * S, SEAL_V * S, 3.6 * S); deskG.localToWorld(wp0);
    const gl = ts > 0 ? Math.exp(-6 * ts) : 0; gleam.position.copy(wp0).add(new V3(0, 0.8, 5)); gleam.material.opacity = 1 * gl; gleam.scale.setScalar(1.2 + 2.4 * clamp01(ts * 5));
    ring.position.copy(wp0).add(new V3(0, 0.4, 4.6)); ring.material.opacity = ts > 0 ? 0.7 * Math.exp(-5 * ts) : 0; ring.scale.setScalar(0.5 + 3.2 * (1 - Math.exp(-7 * Math.max(0, ts))));
    const mt = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vv = new V3(), sc = new V3();
    for (let i = 0; i < NP; i++) { const a = hash3(i, 1, 2) * 6.283 + 0.3, sp2 = 2.5 + hash3(i, 2, 2) * 4.5, q = ts - 0.005; if (q < 0 || q > 0.6) { mt.makeScale(0, 0, 0); parts.setMatrixAt(i, mt); continue; }
      vv.set(Math.cos(a) * sp2 * q, Math.sin(a) * sp2 * q * 0.8 + 2.2 * q - 9 * q * q, 0.8 + 2 * q + (hash3(i, 3, 2) - 0.5) * 2 * q).multiplyScalar(1); vv.applyEuler(deskG.rotation).add(wp0); ee.set(q * 8 + i, q * 6, i); qq.setFromEuler(ee); sc.setScalar(1 - smooth(seg(q, 0.3, 0.6)) + 0.001); mt.compose(vv, qq, sc); parts.setMatrixAt(i, mt); }
    parts.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NS; i++) { const a = hash3(i, 5, 2) * 6.283, sp2 = 3 + hash3(i, 6, 2) * 6, q = ts; if (q < 0 || q > 0.5) { mt.makeScale(0, 0, 0); spark.setMatrixAt(i, mt); continue; }
      vv.set(Math.cos(a) * sp2 * q, Math.sin(a) * sp2 * q + 3 * q - 8 * q * q, 1.5 + hash3(i, 7, 2) * 2 * q).applyEuler(deskG.rotation).add(wp0); ee.set(q * 11, q * 9, i); qq.setFromEuler(ee); sc.setScalar(1 - smooth(seg(q, 0.25, 0.5)) + 0.001); mt.compose(vv, qq, sc); spark.setMatrixAt(i, mt); }
    spark.instanceMatrix.needsUpdate = true;
    deskG.position.z = DZ * K + 0.12 * pulse(ts - 0.0, 28) * hit;
    key.intensity = 2.1 + 0.5 * (ts > 0 ? Math.exp(-5 * ts) : 0);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
