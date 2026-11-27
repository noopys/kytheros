// Nov 27 (Kytheros Day 18) Q3: average spend per shopper over Black Friday weekend 2025 (NRF), in dollars.
// A packed big-box store on Black Friday: BLACK FRIDAY / DOORBUSTER banners, fluorescent tubes, gondolas stacked with
// TVs, toys and kitchen boxes, other shoppers racing past. Our shopper (red beanie, puffy jacket, scarf) pushes a
// wire cart down the aisle; every tick a deal flies off the shelf into the cart with a gold "$" pop, while the register
// at the end of the aisle runs the total. On the guess the cart reaches the checkout: CHA-CHING, the drawer flies
// open and $ signs and coins burst out. Count UP from 0 to the guess. Never the answer.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp, easeOutCubic } from './n27-rig.js';
import { pixText, textWidth } from './n27-font.js';

export const UNIT = '';
export const FORMAT = (n) => '$' + Math.max(0, Math.round(Number(n) || 0)).toLocaleString('en-US');
export const WIDEST = (to) => FORMAT(to);
const D = 3.35, OUT0 = 3.12, MAXN = 5000, S = 0.4;
const X0 = -46, X1 = 31;   // shopper root x: start -> stops at the checkout

// ---------- people ----------
function torsoV(p) { const v = new Vox();
  for (let y = 0; y <= 19; y++) { const w = y >= 15 ? 8 : 7; for (let x = -w; x <= w; x++) for (let z = -4; z <= 4; z++) { if (Math.abs(x) < w && Math.abs(z) < 4 && y > 0 && y < 19) continue;
    let c = y % 5 === 0 ? p.coatD : p.coat; if (z === 4 && x === 0 && y > 2) c = '#c8ccd4'; if (y <= 1) c = p.coatD; v.set(x, y, z, c); } }
  // scarf
  for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) if (Math.abs(x) === 6 || Math.abs(z) === 5) { v.set(x, 18, z, p.scarf); v.set(x, 19, z, p.scarfD); }
  v.box(2, 9, 5, 4, 18, 5, p.scarf); v.box(2, 9, 6, 4, 9, 6, p.scarfD);
  return v; }
function headV(p) { const v = new Vox();
  v.box(-2, 0, -2, 2, 2, 2, p.skinD);
  for (let y = 3; y <= 14; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const jaw = y < 6 ? 6 - y : 0; if (Math.abs(x) > 5 - jaw * 0.8) continue; v.set(x, y, z, p.skin); }
  for (const s of [-1, 1]) { v.set(s * 2, 9, 6, '#ffffff'); v.set(s * 2, 9, 6, '#1a1410'); v.set(s * 3, 9, 6, '#ffffff'); v.set(s * 2, 10, 6, '#1a1410'); v.box(s * 2, 11, 6, s * 3, 11, 6, p.hairD); v.set(s * 5, 8, 0, p.skinD); }
  v.set(0, 8, 6, p.skinD); v.set(0, 7, 7, p.skinD);
  for (let x = -2; x <= 2; x++) v.set(x, 5, 6, Math.abs(x) === 2 ? p.skinD : '#7a2a2a'); v.set(-1, 4, 6, '#ffffff'); v.set(0, 4, 6, '#ffffff'); v.set(1, 4, 6, '#ffffff');   // open grin
  // hair at the sides/back
  for (let y = 6; y <= 12; y++) for (let z = -6; z <= 2; z++) { v.set(-6, y, z, p.hair); v.set(6, y, z, p.hair); } for (let y = 4; y <= 12; y++) for (let x = -5; x <= 5; x++) v.set(x, y, -6, p.hair);
  // beanie with a folded cuff and a pom
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) for (let y = 11; y <= 19; y++) { const r = Math.hypot(x / 6.4, (y - 12) / 7.5, z / 6.4); if (r > 1 || y < 11) continue; if (r < 0.8 && y > 12) continue; v.set(x, y, z, y <= 12 ? p.hatD : (x + z) % 3 === 0 ? p.hatD : p.hat); }
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = 19; y <= 22; y++) if (Math.hypot(x, y - 20.5, z) < 2.6) v.set(x, y, z, '#f4f0e8');
  return v; }
function upperArmV(p) { const v = new Vox(); v.box(-3, -10, -3, 3, 1, 3, p.coat); for (let x = -3; x <= 3; x++) v.set(x, -5, 3, p.coatD); return v; }
function foreArmV(p) { const v = new Vox(); v.box(-3, -8, -3, 3, 0, 3, p.coat); v.box(-3, -9, -3, 3, -9, 3, p.coatD); v.box(-2, -12, -2, 2, -10, 2, p.glove || p.skin); return v; }
function thighV(p) { const v = new Vox(); v.box(-3, -13, -3, 3, 0, 3, p.pants); for (let y = -12; y <= 0; y += 4) v.set(3, y, 0, p.pantsD); return v; }
function shinV(p) { const v = new Vox(); v.box(-3, -11, -3, 3, 0, 3, p.pants); v.box(-3, -14, -3, 3, -12, 6, p.shoe); v.box(-3, -14, -3, 3, -14, 6, '#d8d8d8'); v.set(-1, -12, 6, p.shoeD); v.set(1, -12, 6, p.shoeD); return v; }
function cartV() { // forward = +z; handle at z = 0
  const v = new Vox(); const M = '#c4c9d1', Md = '#8a909a', RED = '#d4202c';
  const bz0 = 3, bz1 = 30, by0 = 15, by1 = 33;
  for (let z = bz0; z <= bz1; z++) for (let y = by0; y <= by1; y++) for (const x of [-10, 10]) { const edge = y === by0 || y === by1 || z === bz0 || z === bz1; if (edge || z % 3 === 0 || y % 4 === 1) v.set(x, y, z, edge ? M : Md); }
  for (let x = -10; x <= 10; x++) for (let y = by0; y <= by1; y++) for (const z of [bz0, bz1]) { const edge = y === by0 || y === by1 || Math.abs(x) === 10; if (edge || x % 3 === 0 || y % 4 === 1) v.set(x, y, z, edge ? M : Md); }
  for (let x = -10; x <= 10; x++) for (let z = bz0; z <= bz1; z++) if (x % 3 === 0 || z % 3 === 0) v.set(x, by0, z, Md);
  for (let x = -9; x <= 9; x++) for (let z = bz0 + 1; z <= bz0 + 7; z++) if ((x + z) % 2 === 0) v.set(x, by0 + 10, z, Md);        // child seat flap
  for (let x = -11; x <= 11; x++) { v.set(x, 35, -1, RED); v.set(x, 36, -1, RED); v.set(x, 35, 0, RED); }                     // red handle
  for (const x of [-10, 10]) { v.line([x, 34, 0], [x, by1, bz0], M); for (let y = 2; y <= by0; y++) { v.set(x, y, Math.round(bz0 + (by0 - y) * 0.15), M); v.set(x, y, bz1 - 2, M); } }
  for (let x = -10; x <= 10; x++) for (let z = bz0 + 2; z <= bz1 - 2; z++) if (x % 3 === 0 || z % 4 === 0) v.set(x, 6, z, Md);   // bottom rack
  for (const x of [-9, 9]) for (const z of [bz0 + 3, bz1 - 2]) { v.box(x - 1, 0, z - 1, x + 1, 2, z + 1, '#1a1a1e'); v.set(x, 1, z, '#5a5a64'); }
  for (let x = -6; x <= 6; x++) v.set(x, 31, bz1 + 1, RED); const w = textWidth('DEALS'); pixText('DEALS', (x, y) => v.set(-Math.round(w / 2) + x, 30 - y, bz1 + 1, '#ffffff'));
  return v; }

// ---------- store ----------
const SECT = [
  { c: ['#1c1d24', '#23252e', '#2a2c36'], label: '#3a8ae0', h: [10, 13], w: [8, 12] },        // TVs
  { c: ['#e8302c', '#f0b020', '#2a8ae0', '#3ab04a', '#c040c0'], label: '#ffffff', h: [6, 12], w: [4, 7] },   // toys
  { c: ['#f4f4f0', '#d8d8d8', '#c02a2a', '#2a2a30'], label: '#e8a020', h: [7, 11], w: [5, 8] },    // kitchen
  { c: ['#1a50c0', '#202a3a', '#d02a3a', '#18a050'], label: '#f4f4f4', h: [5, 9], w: [3, 5] },     // games
];
function gondolaV(xa, xb) { const v = new Vox(); const UP = '#5a6070', SH = '#b8bcc6';
  for (let x = xa; x <= xb; x++) for (let z = 0; z <= 11; z++) v.set(x, 0, z, '#3a3e48');
  const levels = [4, 20, 36, 52];
  for (const y0 of levels) for (let x = xa; x <= xb; x++) { for (let z = 1; z <= 10; z++) v.set(x, y0 - 1, z, SH); v.set(x, y0 - 1, 11, '#e9e9ec'); v.set(x, y0 - 2, 11, '#e9e9ec'); }
  for (let x = xa; x <= xb; x += 40) v.box(x, 0, 1, x + 1, 66, 2, UP);
  // header sign boards
  for (let x = xa; x <= xb; x++) for (let y = 67; y <= 74; y++) v.set(x, y, 1, y === 67 || y === 74 ? '#1a1a1e' : ((Math.floor((x - xa) / 100)) % 2 ? '#e8202c' : '#f2c230'));
  // products
  for (const y0 of levels) { let x = xa + 1;
    while (x < xb - 3) { const sec = SECT[Math.max(0, Math.min(3, Math.floor((x - xa) / 100)))]; const r = hash3(x, y0, 7), r2 = hash3(x, y0, 9);
      const w = Math.round(lerp(sec.w[0], sec.w[1], r)), h = Math.round(lerp(sec.h[0], sec.h[1], r2)), c = sec.c[Math.floor(hash3(x, y0, 3) * sec.c.length)];
      const xe = Math.min(xb - 1, x + w - 1); const gap = hash3(x, y0, 11) < 0.06;
      if (!gap) { for (let xx = x; xx <= xe; xx++) for (let yy = y0; yy < y0 + Math.min(h, 14); yy++) { v.set(xx, yy, 9, c); if (yy === y0 + Math.min(h, 14) - 1) v.set(xx, yy, 8, c); }
        const ly = y0 + Math.floor(h * 0.55); for (let xx = x + 1; xx < xe; xx++) v.set(xx, ly, 10, sec.label);
        if (sec === SECT[0]) for (let xx = x + 1; xx < xe; xx++) for (let yy = y0 + 2; yy < y0 + h - 2; yy++) if (yy !== ly) v.set(xx, yy, 10, hash3(xx, yy, 1) > 0.5 ? '#3a7ad8' : '#5ab0f0');
        if (hash3(x, y0, 5) > 0.82) { for (let xx = x; xx <= Math.min(xe, x + 3); xx++) { v.set(xx, y0 - 2, 12, '#e8202c'); v.set(xx, y0 - 3, 12, '#e8202c'); } v.set(x + 1, y0 - 2, 13, '#ffe040'); }
        else v.set(x + 1, y0 - 2, 12, '#ffe060'); }
      x = xe + 2; } }
  return v; }
function floorV() { const v = new Vox(); for (let x = -50; x <= 90; x++) for (let z = -12; z <= 22; z++) v.set(x, -1, z, (x + z) & 1 ? '#d8d5ce' : '#c6c3bc'); return v; }
function ceilV() { const v = new Vox(); for (let x = -200; x <= 240; x++) { for (let z = -30; z <= 10; z++) if (z % 10 === 0 || x % 40 === 0) v.set(x, 0, z, '#4a4e58'); }
  for (let x = -200; x <= 240; x++) if ((x + 200) % 60 < 44) for (const z of [-20, 0]) { v.set(x, -2, z, '#fdfcf4', true); v.set(x, -1, z, '#9aa0aa'); }
  return v; }
function checkoutV() { const v = new Vox(); // counter + conveyor, register, bag carousel; front face +z
  v.box(0, 0, 0, 70, 22, 18, '#2c2f38'); v.box(0, 23, 0, 70, 24, 18, '#a8adb6'); v.box(2, 25, 2, 46, 25, 16, '#1a1a1e');
  for (let x = 4; x <= 44; x += 4) for (let z = 3; z <= 15; z++) v.set(x, 25, z, '#2e2e34');
  for (let x = 0; x <= 70; x++) for (let y = 3; y <= 20; y++) if (y === 12 || y === 13) v.set(x, y, 19, '#e8202c');
  const w = textWidth('CHECKOUT'); pixText('CHECKOUT', (x, y) => v.set(35 - Math.round(w / 2) + x, 9 - y, 19, '#f4f4f4'));
  // candy rack
  v.box(-10, 0, 4, -2, 36, 14, '#3a3e48'); for (const y of [8, 16, 24, 32]) for (let x = -9; x <= -3; x++) for (let z = 5; z <= 13; z += 2) v.set(x, y, z + (x & 1), ['#e8202c', '#f0b020', '#2a8ae0', '#7a3ac0', '#3ab04a'][(x + y + z) % 5]);
  return v; }
function registerV() { const v = new Vox(); v.box(0, 0, 0, 20, 8, 14, '#3a3e48'); v.box(1, 9, 1, 19, 11, 12, '#24262e');
  for (let x = 3; x <= 17; x += 2) for (let z = 3; z <= 10; z += 2) v.set(x, 12, z, (x + z) % 6 === 0 ? '#e8202c' : '#d8dce4');
  v.box(9, 12, 12, 11, 22, 13, '#24262e'); v.box(24, 0, 2, 30, 6, 10, '#d8dce4'); v.box(25, 7, 4, 29, 7, 8, '#1a1a1e');   // pole + receipt printer
  return v; }
function drawerV() { const v = new Vox(); v.box(0, 0, 0, 20, 5, 12, '#2a2d36'); for (let k = 0; k < 4; k++) v.box(2 + k * 4, 3, 1, 4 + k * 4, 5, 10, '#1a1c22'); for (let k = 0; k < 4; k++) v.box(2 + k * 4, 5, 2, 4 + k * 4, 5, 9, k % 2 ? '#9fc096' : '#8fb08a'); v.box(8, 2, 13, 12, 3, 13, '#c4c9d1'); return v; }
function laneV() { const v = new Vox(); v.box(-1, 0, -1, 1, 88, 1, '#8a909a'); for (let x = -6; x <= 6; x++) for (let y = 89; y <= 100; y++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === 6 || y === 89 || y === 100) v.set(x, y, z, '#1a1a1e'); else v.set(x, y, z, '#ffd020', true); pixText('3', (px, py) => { v.set(-1 + px, 97 - py, 3, '#1a1a1e'); v.set(-1 + px, 97 - py, -3, '#1a1a1e'); });
  pixText('1', (x, y) => { v.set(-1 + x, 97 - y, 3, '#1a1a1e'); v.set(-1 + x, 96 - y, 3, '#1a1a1e'); }); return v; }
function dollarV() { const v = new Vox(); pixText('$', (x, y) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let z = 0; z <= 1; z++) v.set(x * 2 + a - 3, (4 - y) * 2 + b - 5, z, z ? '#ffe040' : '#e8a010', true); });
  pixText('$', (x, y) => { v.set(x * 2 - 3, (4 - y) * 2 - 5 + 2, 2, '#fff6b0', true); }); return v; }
// deals that fly into the cart: [w, h, d, color, label color]
const ITEMS = [[16, 11, 3, '#1c1d24', '#3a8ae0'], [8, 8, 7, '#e8302c', '#ffffff'], [7, 9, 6, '#f4f4f0', '#c02a2a'], [6, 4, 8, '#1a50c0', '#ffffff'], [9, 6, 6, '#3ab04a', '#ffe040'],
  [7, 7, 7, '#c040c0', '#ffffff'], [10, 5, 6, '#2a2a30', '#e8a020'], [6, 8, 6, '#f0b020', '#e8202c'], [8, 6, 8, '#e8202c', '#f4f4f4'], [7, 5, 7, '#2a8ae0', '#ffffff'], [6, 9, 5, '#1c1d24', '#5ab0f0'], [8, 7, 6, '#f4f4f0', '#3a8ae0']];
function itemV([w, h, d, c, l]) { const v = new Vox(); v.box(0, 0, 0, w - 1, h - 1, d - 1, c); for (let x = 1; x < w - 1; x++) { v.set(x, Math.floor(h * 0.55), d, l); v.set(x, Math.floor(h * 0.55), -1, l); }
  if (w >= 14) for (let x = 2; x < w - 2; x++) for (let y = 2; y < h - 2; y++) if (y !== Math.floor(h * 0.55)) v.set(x, y, d, hash3(x, y, 2) > 0.5 ? '#3a7ad8' : '#5ab0f0');
  if (hash3(w, h, d) > 0.4) { v.box(-1, h - 2, -1, 1, h, d, '#e8202c'); } return v; }

function person(R, p, scale = 1) {
  const s = S * scale; const geo = (vx) => R.vobj(vx, { scale: s, jitter: 0.03 }); const T = R.THREE;
  const root = new T.Group(), hips = new T.Group(); hips.position.y = 27 * s; root.add(hips);
  const torso = geo(torsoV(p)); hips.add(torso); const neck = new T.Group(); neck.position.y = 19 * s; torso.add(neck); neck.add(geo(headV(p)));
  const arm = (k) => { const sh = new T.Group(); sh.position.set(k * 10 * s, 16.5 * s, 0); torso.add(sh); sh.add(geo(upperArmV(p))); const el = new T.Group(); el.position.y = -10 * s; sh.add(el); el.add(geo(foreArmV(p))); return { sh, el }; };
  const leg = (k) => { const hp = new T.Group(); hp.position.set(k * 3.5 * s, 0, 0); hips.add(hp); hp.add(geo(thighV(p))); const kn = new T.Group(); kn.position.y = -13 * s; hp.add(kn); kn.add(geo(shinV(p))); return { hp, kn }; };
  return { root, hips, torso, neck, L: arm(1), R: arm(-1), LL: leg(1), RL: leg(-1), s };
}
const HERO = { coat: '#2a4a8a', coatD: '#1e3668', scarf: '#e8b020', scarfD: '#c08a10', skin: '#efc3a0', skinD: '#d9a684', hair: '#5a3a22', hairD: '#3a2414', hat: '#d4202c', hatD: '#a8141e', pants: '#3a5a8a', pantsD: '#2a4670', shoe: '#f4f4f4', shoeD: '#c8202c', glove: '#1a1a1e' };
const EXTRAS = [
  { coat: '#3a7a3a', coatD: '#2a5a2a', scarf: '#f4f4f4', scarfD: '#c8c8c8', skin: '#8a5a3a', skinD: '#6a4228', hair: '#1a1410', hairD: '#0e0a08', hat: '#1a1a1e', hatD: '#0e0e10', pants: '#2a2a30', pantsD: '#1a1a20', shoe: '#e8202c', shoeD: '#ffffff' },
  { coat: '#8a2a6a', coatD: '#6a1a50', scarf: '#2a8ae0', scarfD: '#1a6ab0', skin: '#f6d2b8', skinD: '#e2b498', hair: '#e8c870', hairD: '#c9a865', hat: '#f4f4f0', hatD: '#c8c8c8', pants: '#1a1a24', pantsD: '#101018', shoe: '#2a2a30', shoeD: '#f4f4f4' },
];

export function createScene({ canvas, W, H, from = 0, to = 338, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 82, exposure: 1.08, envI: 0.5, ao: 0.45 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.25, c1: 2.25 });
  const NI = to === 0 ? 0 : Math.max(1, Math.min(ITEMS.length, Math.ceil(to / 28))); const bt = cnt.beats(NI);
  // set
  const floor = R.objOf(R.geoOf(floorV(), { scale: 1.6, jitter: 0.02 }), false, R.glossMat); scene.add(floor);
  const gon = R.vobj(gondolaV(-150, 200), { scale: S, shadow: false }); gon.position.set(0, 0, -16); scene.add(gon);
  const PB = R.canvasTex(64, 64); { const g = PB.g; g.fillStyle = '#d6d1c6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#aaa498'; for (let y = 4; y < 64; y += 10) for (let x = 4; x < 64; x += 10) g.fillRect(x, y, 3, 3); PB.t.wrapS = PB.t.wrapT = THREE.RepeatWrapping; PB.t.repeat.set(35, 7); PB.t.needsUpdate = true; }
  const peg = new THREE.Mesh(new THREE.PlaneGeometry(140, 26.8), new THREE.MeshStandardMaterial({ map: PB.t, roughness: 0.85 })); R.disposables.push(peg.geometry, peg.material); peg.position.set(10, 13.4, -16 + 0.3); scene.add(peg);
  const ceil = R.vobj(ceilV(), { scale: S, shadow: false }); ceil.position.set(0, 46, 0); scene.add(ceil);
  const wallM = new THREE.MeshStandardMaterial({ color: '#cfc9bd', roughness: 0.9 }); const wall = new THREE.Mesh(new THREE.PlaneGeometry(320, 60), wallM); R.disposables.push(wall.geometry, wallM); wall.position.set(20, 28, -17.5); scene.add(wall);
  const strM = new THREE.MeshStandardMaterial({ color: '#c8202c', roughness: 0.7 }); const stripe = new THREE.Mesh(new THREE.PlaneGeometry(320, 2.2), strM); R.disposables.push(stripe.geometry, strM); stripe.position.set(20, 32.5, -17.4); scene.add(stripe);
  // banners (canvas text, crisp)
  const BAN = [['BLACK FRIDAY', '#0c0c10', '#ffd020'], ['DOORBUSTERS', '#e8202c', '#ffffff'], ['UP TO 70% OFF', '#0c0c10', '#ff3a3a'], ['BLACK FRIDAY', '#0c0c10', '#ffd020'], ['HOT DEALS', '#ffd020', '#0c0c10']];
  BAN.forEach(([txt, bg, fg], i) => { const C = R.canvasTex(512, 128); const g = C.g; g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = fg; g.font = `900 ${txt.length > 13 ? 54 : 66}px Impact, Arial Black, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 68);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 6.5), new THREE.MeshStandardMaterial({ map: C.t, roughness: 0.8, emissive: '#ffffff', emissiveMap: C.t, emissiveIntensity: 0.35, side: THREE.DoubleSide })); R.disposables.push(m.geometry, m.material);
    m.position.set(-40 + i * 27, 36 + (i % 2) * 1.6, -5 + (i % 2) * 3); m.rotation.y = (i % 2 ? -0.08 : 0.06); scene.add(m); m.userData.i = i; BAN[i].m = m;
    for (const sx of [-11, 11]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.15, 18, 0.15), new THREE.MeshBasicMaterial({ color: '#30333a' })); R.disposables.push(st.geometry, st.material); st.position.set(sx, 12.2, 0); m.add(st); } });
  // checkout at the end of the aisle
  const co = R.vobj(checkoutV(), { scale: S }); co.position.set(40, 0, -2); scene.add(co);
  const TOPC = 25 * S;
  const reg = R.vobj(registerV(), { scale: S }); reg.position.set(40 + 50 * S, TOPC, -2 + 2 * S); scene.add(reg);
  const drw = R.vobj(drawerV(), { scale: S }); reg.add(drw); drw.position.set(0, 1 * S, 2 * S);
  const RC = R.canvasTex(160, 90); const rscr = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.6), new THREE.MeshBasicMaterial({ map: RC.t, toneMapped: false })); R.disposables.push(rscr.geometry, rscr.material);
  rscr.position.set(10 * S, 22 * S + 2.6, 13.5 * S); reg.add(rscr);
  const lane = R.vobj(laneV(), { scale: S }); lane.position.set(40 + 72 * S, 0, -4); scene.add(lane);
  const bell = R.glow('#ffe070', 34, 0); bell.position.set(40 + 60 * S, TOPC + 8, 4);
  // receipt
  const rcp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 0.08), new THREE.MeshStandardMaterial({ color: '#fbfaf4', roughness: 0.9 })); R.disposables.push(rcp.geometry, rcp.material); scene.add(rcp);
  // hero + cart
  const hero = person(R, HERO); scene.add(hero.root);
  const cart = R.vobj(cartV(), { scale: S, mat: 'metal' }); hero.root.add(cart); cart.position.set(0, 0, 7.4);
  // background shoppers racing the other way
  const extras = lite ? [] : EXTRAS.map((p, i) => { const e = person(R, p, 0.92); scene.add(e.root); const c = R.vobj(cartV(), { scale: S * 0.92, mat: 'metal' }); scene.add(c); return { e, c, x: [-14, 20][i], z: -9.4, ph: i * 1.7 }; });   // shoppers browsing the shelves (backs to us), carts parked beside them
  // deals
  const items = []; for (let i = 0; i < NI; i++) { const spec = ITEMS[i]; const o = R.vobj(itemV(spec), { scale: S }); const pivot = new THREE.Group(); pivot.add(o); o.position.set(-spec[0] * S / 2, 0, -spec[2] * S / 2); scene.add(pivot); pivot.visible = false;
    const layer = i === 0 ? 0 : Math.floor((i - 1) / 4), k = i === 0 ? 0 : (i - 1) % 4;
    const slot = i === 0 ? new THREE.Vector3(0, 16 * S, 26 * S) : new THREE.Vector3((k % 2 ? 4.5 : -4.5) * S + (hash3(i, 1, 1) - 0.5), (16 + layer * 6.5) * S + (layer ? 0.2 : 0), (k < 2 ? 9 : 17) * S);
    if (i === 0) pivot.rotation.set(0, 0, 0);
    items.push({ pivot, slot, t0: bt[i] - 0.34, t1: bt[i], ry: (hash3(i, 3, 3) - 0.5) * 0.5, src: new THREE.Vector3(), srcSet: false, h: spec[1] * S }); }
  const DC = R.canvasTex(128, 128); { const g = DC.g; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 118px Impact, Arial Black, Arial'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#3a2200'; g.strokeText('$', 64, 68);
    const gr = g.createLinearGradient(0, 10, 0, 118); gr.addColorStop(0, '#fff6a0'); gr.addColorStop(0.5, '#ffd020'); gr.addColorStop(1, '#e08a00'); g.fillStyle = gr; g.fillText('$', 64, 68); DC.t.needsUpdate = true; }
  const dolMat = new THREE.SpriteMaterial({ map: DC.t, toneMapped: false, transparent: true, depthWrite: false }); R.disposables.push(dolMat);
  const mkDol = () => { const sp = new THREE.Sprite(dolMat); const g = new THREE.Group(); sp.scale.set(5, 5, 1); g.add(sp); return g; };
  const CC = R.canvasTex(512, 200); { const g = CC.g; g.translate(256, 100); g.fillStyle = '#ffd020'; g.strokeStyle = '#1a1000'; g.lineWidth = 10; g.beginPath(); for (let j = 0; j < 28; j++) { const a = j * Math.PI / 14, rr = j % 2 ? 150 : 250; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.38); } g.closePath(); g.fill(); g.stroke();
    g.font = '900 86px Impact, Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#1a1000'; g.strokeText('CHA-CHING!', 0, 4); g.fillStyle = '#e8202c'; g.fillText('CHA-CHING!', 0, 4); CC.t.needsUpdate = true; }
  const ccMat = new THREE.SpriteMaterial({ map: CC.t, toneMapped: false, transparent: true, depthTest: false }); R.disposables.push(ccMat); const cc = new THREE.Sprite(ccMat); cc.renderOrder = 5; scene.add(cc);
  const pops = []; for (let i = 0; i < Math.max(NI, 1); i++) { const d = mkDol(); d.visible = false; scene.add(d); pops.push(d); }
  const burst = []; const NB = lite ? 8 : 14; for (let i = 0; i < NB; i++) { const d = mkDol(); d.visible = false; scene.add(d); burst.push({ d, vx: (hash3(i, 1, 9) - 0.5) * 34, vy: 30 + hash3(i, 2, 9) * 22, vz: 6 + hash3(i, 3, 9) * 8, sp: (hash3(i, 4, 9) - 0.5) * 12, s: 1.0 + hash3(i, 5, 9) * 0.7 }); }
  const coin = R.cubes(lite ? 24 : 48, 0.9, new THREE.MeshStandardMaterial({ color: '#ffc830', metalness: 0.9, roughness: 0.25, emissive: '#5a3a00' })); R.disposables.push(coin.material);
  // lights: bright fluorescent store
  scene.add(new THREE.HemisphereLight('#fffdf4', '#8a8478', 1.0));
  const key = R.keyLight('#ffffff', 1.5, [-10, 80, 60], 60); key.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024);
  const gold = new THREE.PointLight('#ffc040', 0, 60, 1.4); gold.position.set(40 + 60 * S, TOPC + 10, 10); scene.add(gold);
  const mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3(), wq = new THREE.Quaternion();
  let lastR = '';
  // a huge guess ('$999,999,999,999,999') must still fit the 160 px register screen: shrink the font until the text fits
  const fitText = (g, txt, x, y, px, wt, fam, maxW) => { g.font = `${wt} ${px}px ${fam}`; const w = g.measureText(txt).width; if (w > maxW) g.font = `${wt} ${Math.max(6, Math.floor(px * maxW / w))}px ${fam}`; g.fillText(txt, x, y); };
  const drawReg = (mode, n, fl) => { const g = RC.g; g.fillStyle = mode === 'win' ? (fl ? '#2a1800' : '#0a1a0a') : '#08140c'; g.fillRect(0, 0, 160, 90); g.textAlign = 'center';
    if (mode === 'win') { g.fillStyle = fl ? '#ffe040' : '#7fff8a'; g.font = '900 30px Impact, Arial Black, Arial'; g.fillText('CHA-CHING!', 80, 40); g.fillStyle = '#7fff8a'; fitText(g, 'TOTAL ' + FORMAT(n), 80, 74, 22, 'bold', 'Arial', 148); }
    else { g.fillStyle = '#5aff7a'; g.font = 'bold 16px monospace'; g.fillText('TOTAL', 80, 30); fitText(g, FORMAT(n), 80, 68, 32, 'bold', 'monospace', 148); }
    RC.t.needsUpdate = true; };
  const dir = new THREE.Vector3(0, 0.2, 1).normalize();
  const walkX = (t) => lerp(X0, X1, smooth(seg(t, 0.05, cnt.c1 + 0.02)) * 0.85 + 0.15 * seg(t, 0.05, cnt.c1 + 0.02));
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const win = ts > 0 ? Math.exp(-2.2 * ts) : 0;
    const hx = walkX(t), vel = (walkX(t + 0.02) - walkX(t)) / 0.02;
    hero.root.position.set(hx, 0, 5); hero.root.rotation.y = Math.PI / 2 - 0.3;
    // planted feet: one stride (2 L sin amp) per half cycle of the phase, phase driven by the distance actually covered
    const AMX = 0.62, amp = clamp01(vel / 10) * AMX, ph = (hx - X0) * Math.cos(0.3) * Math.PI / (2 * 27 * S * Math.sin(AMX));
    hero.LL.hp.rotation.x = Math.sin(ph) * amp; hero.RL.hp.rotation.x = -Math.sin(ph) * amp; hero.LL.kn.rotation.x = Math.max(0, -Math.sin(ph)) * amp * 1.3; hero.RL.kn.rotation.x = Math.max(0, Math.sin(ph)) * amp * 1.3;
    hero.hips.position.y = 27 * S + Math.abs(Math.cos(ph)) * amp * 1.1; hero.LL.kn.rotation.x *= 1.3; hero.RL.kn.rotation.x *= 1.3; hero.torso.rotation.x = 0.22 * clamp01(vel / 12);
    const cheer = ts > 0 ? smooth(clamp01(ts / 0.18)) : 0;
    hero.R.sh.rotation.set(-1.25 + 0.15 * clamp01(vel / 12), 0, 0); hero.R.el.rotation.x = -0.35;
    hero.L.sh.rotation.set(lerp(-1.25 + 0.15 * clamp01(vel / 12), -3.0, cheer), 0, 0.1 * cheer); hero.L.el.rotation.x = lerp(-0.35, -0.6 + 0.35 * Math.sin(ts * 22) * cheer, cheer);
    hero.neck.rotation.set(-0.1 * cheer, -0.35 * smooth(seg(t, 0.4, 0.8)) * (1 - smooth(seg(t, 2.2, 2.6))) + 0.45 * cheer, 0);
    // extras
    extras.forEach((X, xi) => { const e = X.e; if (xi === 0) { // strolls the other way along the back aisle, pushing her cart
        const wx = X.x + 8 - 9 * t, wph = (8 - 9 * t) * Math.PI / (2 * 27 * S * 0.92 * Math.sin(0.45)); e.root.position.set(wx, 0.12 * Math.abs(Math.cos(wph)), X.z + 2); e.root.rotation.y = -Math.PI / 2;
        e.LL.hp.rotation.x = Math.sin(wph) * 0.45; e.RL.hp.rotation.x = -Math.sin(wph) * 0.45; e.LL.kn.rotation.x = Math.max(0, -Math.sin(wph)) * 0.7; e.RL.kn.rotation.x = Math.max(0, Math.sin(wph)) * 0.7;
        e.R.sh.rotation.set(-1.2, 0, 0); e.R.el.rotation.x = -0.35; e.L.sh.rotation.set(-1.2, 0, 0); e.L.el.rotation.x = -0.35; e.neck.rotation.set(0, 0.5 * Math.sin(t * 1.7), 0); e.torso.rotation.x = 0.12;
        X.c.position.set(wx - 7.4 * 0.92, 0, X.z + 2); X.c.rotation.y = -Math.PI / 2; return; }
      e.root.position.set(X.x, 0, X.z); e.root.rotation.y = Math.PI + 0.35 * Math.sin(t * 1.9 + X.ph); X.c.position.set(X.x + 7, 0, X.z + 1.5); X.c.rotation.y = Math.PI / 2;
      const reach = 0.5 + 0.5 * Math.sin(t * 4.2 + X.ph); e.R.sh.rotation.set(-1.5 - 1.2 * reach, 0, 0.2 * reach); e.R.el.rotation.x = -0.9 * (1 - reach); e.L.sh.rotation.set(-0.5 - 0.4 * (1 - reach), 0, 0.15); e.L.el.rotation.x = -1.1;
      e.neck.rotation.set(-0.25 - 0.1 * reach, 0.3 * Math.sin(t * 2.3), 0); e.torso.rotation.x = -0.05 - 0.12 * reach; e.root.position.y = 0.15 * reach; e.LL.hp.rotation.x = 0.1 * reach; e.RL.hp.rotation.x = 0; e.LL.kn.rotation.x = 0.25 * reach; e.RL.kn.rotation.x = 0; });
    // camera follows the cart, settles on the checkout
    const camX = lerp(hx + 10, 50, smooth(seg(t, 1.75, 2.4))); R.look(camX, 21, 0, 1.55 + 0.05 * smooth(seg(t, 2.4, 3.3)) + 0.025 * pulse(ts - 0.02, 10), dir);
    // deals fly off the shelf into the cart
    hero.root.updateMatrixWorld(true); hero.root.getWorldQuaternion(wq);
    items.forEach((it, i) => { if (!it.srcSet) { it.src.set(walkX(it.t0) + 12 + hash3(i, 5, 5) * 6, [6.4, 13.2, 20][Math.floor(hash3(i, 6, 6) * 3)], -10); it.srcSet = true; }
      if (t < it.t0) { const pre = t - (it.t0 - 0.6); if (pre < 0 || to === 0) { it.pivot.visible = false; return; } it.pivot.visible = true; it.pivot.position.copy(it.src); const wob = smooth(clamp01(pre / 0.6)); it.pivot.quaternion.identity(); it.pivot.rotation.set(0, 0, 0.12 * Math.sin(pre * 40) * wob); it.pivot.position.z += 0.6 * wob; it.pivot.scale.setScalar(1); return; }
      it.pivot.visible = true;
      v3.copy(it.slot); cart.localToWorld(v3); const k = clamp01((t - it.t0) / (it.t1 - it.t0)), ke = easeOutCubic(k);
      it.pivot.position.copy(it.src).lerp(v3, ke); it.pivot.position.y += Math.sin(k * Math.PI) * 9;
      e3.set((1 - k) * 4 * (i % 2 ? 1 : -1), (1 - k) * 3 + it.ry, (1 - k) * 2); q4.setFromEuler(e3); it.pivot.quaternion.copy(wq).multiply(q4);
      const sq = pulse(t - it.t1, 14); it.pivot.scale.set(1 + 0.25 * sq, 1 - 0.25 * sq, 1 + 0.25 * sq); });
    // gold $ pops on each catch
    pops.forEach((d, i) => { const it = items[i]; if (!it) { d.visible = false; return; } const s = t - it.t1; if (s < 0 || s > 0.5) { d.visible = false; return; } d.visible = true;
      v3.set(0, 34 * S, 16 * S); cart.localToWorld(v3); d.position.set(v3.x, v3.y + 2 + s * 16, v3.z + 2); const sc = Math.sin(clamp01(s / 0.5) * Math.PI) * 1.2; d.scale.setScalar(Math.max(0.001, sc)); d.rotation.y = s * 6; });
    // register: running total, CHA-CHING on the guess
    const mode = ts > 0 ? 'win' : 'run', fl = Math.floor(t * 10) % 2 === 0; const rk = mode + '|' + count + '|' + (mode === 'win' ? fl : ''); if (rk !== lastR) { lastR = rk; drawReg(mode, count, fl); }
    drw.position.z = (2 + 11 * easeOutCubic(clamp01(ts / 0.12)) * (ts > 0 ? 1 : 0) - 0.6 * pulse(ts - 0.12, 18)) * S;
    reg.position.y = TOPC + 0.35 * pulse(ts, 20) * Math.sin(ts * 60);
    bell.material.opacity = ts > 0 ? 0.85 * Math.exp(-3 * ts) : 0; bell.scale.setScalar(1 + 1.8 * clamp01(ts * 2.5)); gold.intensity = ts > 0 ? 700 * Math.exp(-2.5 * ts) : 0;
    const rl = ts > 0 ? Math.min(1, ts / 0.6) : 0; rcp.visible = rl > 0; rcp.scale.y = Math.max(0.01, rl * 9); v3.set(27 * S, 7.5 * S, 6 * S); reg.localToWorld(v3); rcp.position.set(v3.x, v3.y + rl * 4.5, v3.z);
    { const k = ts > 0 ? easeOutCubic(clamp01(ts / 0.16)) : 0; cc.visible = ts > 0; v3.set(10 * S, 26 * S, 14 * S); reg.localToWorld(v3); cc.position.set(v3.x - 13, v3.y + 10 + 2 * k, v3.z + 8); const sc = (0.3 + 0.7 * k) * (1 + 0.12 * pulse(ts - 0.16, 10)); cc.scale.set(21 * sc, 8.2 * sc, 1);  cc.material.rotation = -0.08 + 0.04 * Math.sin(ts * 20) * Math.exp(-4 * ts); }
    // the burst
    burst.forEach((b, i) => { const s = ts - 0.04 - i * 0.012; if (s <= 0 || to === 0) { b.d.visible = false; return; } b.d.visible = true; v3.set(10 * S, 6 * S, 14 * S); reg.localToWorld(v3);
      b.d.position.set(v3.x + b.vx * s, v3.y + b.vy * s - 26 * s * s, v3.z + b.vz * s); b.d.rotation.set(0, b.sp * s, 0.4 * Math.sin(s * 9)); b.d.scale.setScalar(Math.max(0.001, b.s * Math.min(1, s * 6) * (1 - seg(s, 0.7, 1.0)))); });
    for (let i = 0; i < coin.count; i++) { const s = ts - 0.02 - (i % 8) * 0.01; if (s <= 0 || to === 0) { mtx.makeScale(0, 0, 0); coin.setMatrixAt(i, mtx); continue; } v3.set(10 * S, 6 * S, 14 * S); reg.localToWorld(v3);
      const vx = (hash3(i, 7, 1) - 0.5) * 40, vy = 14 + hash3(i, 8, 1) * 26, vz = hash3(i, 9, 1) * 14; const y = Math.max(0.4, v3.y + vy * s - 40 * s * s);
      e3.set(s * 14 + i, s * 9, 0); q4.setFromEuler(e3); sc3.set(1.1, 0.25, 1.1); mtx.compose(v3.set(v3.x + vx * s, y, v3.z + vz * s), q4, sc3); coin.setMatrixAt(i, mtx); }
    coin.instanceMatrix.needsUpdate = true;
    // banners sway a touch
    BAN.forEach((b, i) => { b.m.rotation.z = 0.03 * Math.sin(t * 2.2 + i); });
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  // warm every shader program now (sprites, coins, receipt) so nothing compiles mid-animation
  [...pops, ...burst.map((b) => b.d), ...items.map((i) => i.pivot)].forEach((o) => { o.visible = true; }); rcp.visible = true;
  try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}
