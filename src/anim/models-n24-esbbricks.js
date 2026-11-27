// Models for the Nov 24 Q (Empire State Building bricks) answer animation: the ESB itself (set-back Art Deco tower, crown, mooring mast),
// a night-time Manhattan skyline, a street slab with taxis and lamp posts, a flying brick, a moon. Sizes in voxels (1 voxel ~ 14 ft tall).
import { Vox, hash3 } from './voxel.js';

export const EC = {
  brick: ['#c24a2f', '#b23d28', '#cf573a', '#a8352a'], brickCore: '#7d2a20',
  stone: ['#f1e8d2', '#e6dcc0', '#ece2c8'], stoneD: '#cdbf9c', roof: '#8f95a8', plinth: '#8b8574',
  winDark: '#1d2b57', cityLit: ['#d9a64e', '#c8923f', '#e6b862'], winLit: ['#ffd26a', '#ffc24a', '#ffe08a', '#ffb94a'], gold: '#ffc21a', silver: '#e8edf8', silverD: '#b7c0d6', red: '#ff3b30',
  ink: '#17122b', asphalt: '#232640', asphaltD: '#1d2038', walk: '#454873', walkL: '#50547f', line: '#ffd23f',
};
const pick = (a, h) => a[Math.floor(h * a.length) % a.length];

/** Section table (y0..y1 exclusive, half widths). Exported so the scene can size the build ring and the camera. */
export const SECTIONS = [
  { y0: 0, y1: 7, hw: 22, hd: 10, kind: 'podium' },
  { y0: 7, y1: 47, hw: 12, hd: 8, kind: 'shaft' },
  { y0: 47, y1: 63, hw: 10, hd: 7, kind: 'shaft' },
  { y0: 63, y1: 75, hw: 8, hd: 6, kind: 'shaft' },
  { y0: 75, y1: 81, hw: 6, hd: 5, kind: 'crown' },
  { y0: 81, y1: 86, hw: 5, hd: 4, kind: 'crown' },
  { y0: 86, y1: 90, hw: 4, hd: 3, kind: 'crown' },
  { y0: 90, y1: 93, hw: 2, hd: 2, kind: 'cap' },
];
export const H_TOWER = 93, H_TOTAL = 112;   // roof of the cap / tip of the mast

/**
 * The tower. Returns { main, flood, beacon } Vox: main = walls (brick + limestone piers + lit windows), flood = gold crown floodlights
 * (a separate bucket so the scene can flash them), beacon = the red/white lights on the mast. Centred on x = z = 0, base y = 0.
 */
export function esbModel() {
  const main = new Vox(), flood = new Vox(), beacon = new Vox();
  const lit = (h) => pick(EC.winLit, h);
  for (const s of SECTIONS) {
    const { y0, y1, hw, hd, kind } = s;
    for (let y = y0; y < y1; y++) {
      const top = y === y1 - 1;
      for (let x = -hw; x <= hw; x++) for (let z = -hd; z <= hd; z++) {
        const ring = Math.abs(x) === hw || Math.abs(z) === hd;
        const inner = Math.abs(x) >= hw - 1 || Math.abs(z) >= hd - 1;
        const h = hash3(x * 3 + 11, y, z * 5 + 7);
        if (kind === 'cap') { main.set(x, y, z, top ? EC.silver : pick([EC.silver, EC.silverD], h)); continue; }
        if (top) { main.set(x, y, z, ring ? pick(EC.stone, h) : EC.roof); continue; }             // cornice ring + tar roof
        if (!inner) continue;                                                                       // hollow core (the build cap hides it; roofs are solid)
        // face coordinate along the facade (u runs along the face; even u = limestone pier). Corner zones are solid 2x2 piers.
        const cz = Math.abs(x) >= hw - 1 && Math.abs(z) >= hd - 1;
        const u = Math.abs(z) >= hd - 1 ? x + hw : z + hd;
        const pier = cz || u % 3 === 0;
        if (ring) {
          if (pier) main.set(x, y, z, kind === 'crown' ? pick([EC.silver, EC.silverD, '#f4f6fc'], h) : pick(EC.stone, h));   // protruding limestone pier
          continue;
        }
        // recessed layer behind the piers (the ring layer is empty where u is odd): windows and brick spandrels
        const behindPier = pier;
        if (behindPier) { main.set(x, y, z, EC.brickCore); continue; }
        const row = y - y0;
        if (kind === 'podium') {
          if (y <= 1) { main.set(x, y, z, EC.plinth); if (y === 1 && h < 0.85 && u % 4 === 1) main.set(x, y, z, lit(h), true); continue; }
          if (y % 2 === 1) main.set(x, y, z, h < 0.88 ? lit(h) : EC.winDark, h < 0.88); else main.set(x, y, z, pick(EC.brick, h));
          continue;
        }
        if (kind === 'crown') {   // continuous gold floodlit bands (own bucket)
          flood.set(x, y, z, row % 2 === 0 ? EC.gold : '#ffd86a', true); continue;
        }
        if (y % 2 === 0) { const on = h < 0.82; main.set(x, y, z, on ? lit(h) : EC.winDark, on); }
        else main.set(x, y, z, pick(EC.brick, h * 0.999));
      }
    }
  }
  // set-back terraces: a lighter limestone strip where each section meets the one below is handled by the cornice rings above.
  // mooring mast: 3x3 silver base, then a 1-voxel needle, crossbar, antenna and beacon lights
  main.box(-1, 93, -1, 1, 99, 1, EC.silver); main.box(-1, 94, -1, 1, 94, 1, EC.silverD); main.box(-1, 98, -1, 1, 98, 1, EC.silverD);
  main.box(0, 99, 0, 0, 108, 0, EC.silver); main.box(-2, 101, 0, 2, 101, 0, EC.silverD); main.box(0, 103, -1, 0, 103, 1, EC.silverD);
  main.box(0, 109, 0, 0, 111, 0, EC.silverD);
  beacon.set(0, 112, 0, EC.red, true); beacon.set(0, 111, 0, '#ffffff', true); beacon.set(-2, 101, 0, EC.red, true); beacon.set(2, 101, 0, EC.red, true);
  beacon.set(0, 100, 0, '#ffffff', true);
  // lobby marquee + entrance glow on the podium front/back (adds warm light at street level)
  for (const zz of [-11, 11]) { for (let x = -18; x <= 18; x++) if (x % 4 !== 0) { main.set(x, 0, zz, EC.plinth); } }
  return { main, flood, beacon };
}

/** A Manhattan block of dim night buildings: one Vox of several towers. x0..x1 along x, back row at z=zc. */
export function cityBlock({ x0, x1, zc = 0, seed = 1, hmin = 18, hmax = 56, depth = 12, tanks = true }) {
  const v = new Vox(); let x = x0, i = 0;
  const walls = [['#2c2f62', '#23264f'], ['#3a3260', '#2d2749'], ['#28406a', '#203457'], ['#44385c', '#362c4a'], ['#2e3b5e', '#252f4c'], ['#3a2d44', '#2c2235']];
  while (x < x1) {
    const w = 9 + Math.floor(hash3(i, seed, 1) * 9), h = Math.round(hmin + hash3(i, seed, 2) * (hmax - hmin)), d = depth - 2 + Math.floor(hash3(i, seed, 3) * 5);
    const wall = walls[Math.floor(hash3(i, seed, 4) * walls.length)];
    for (let xx = 0; xx < w; xx++) for (let y = 0; y < h; y++) for (let zz = 0; zz < d; zz++) {
      const edge = xx === 0 || xx === w - 1 || zz === 0 || zz === d - 1; if (!edge && y < h - 1) continue;
      const top = y === h - 1; const front = zz === d - 1;
      const hh = hash3(x + xx, y + seed * 17, zz + i);
      if (top) { v.set(x + xx, y, zc + zz, wall[1]); continue; }
      if (front && xx > 0 && xx < w - 1 && y > 1 && y % 2 === 0 && xx % 2 === 1) { const on = hh < 0.36; v.set(x + xx, y, zc + zz, on ? EC.cityLit[Math.floor(hh * 8) % 3] : '#161d45', on); continue; }
      if (xx === 0 || xx === w - 1) { if (y > 1 && y % 2 === 0 && zz % 2 === 1 && zz > 0 && zz < d - 1) { const on = hh < 0.3; v.set(x + xx, y, zc + zz, on ? EC.cityLit[Math.floor(hh * 8) % 3] : '#161d45', on); continue; } }
      v.set(x + xx, y, zc + zz, wall[(xx + y) % 7 === 0 ? 1 : 0]);
    }
    // rooftop bits: water tank on stilts / antenna
    const r = hash3(i, seed, 9);
    if (tanks && r < 0.35 && w > 10) { const tx = x + 3, tz = zc + 3; v.box(tx, h, tz, tx + 3, h + 1, tz + 3, '#5a4a3a'); v.box(tx, h + 2, tz, tx + 3, h + 5, tz + 3, '#7a5a40'); v.box(tx - 1, h + 5, tz - 1, tx + 4, h + 5, tz + 4, '#4a3a2e'); }
    else if (r < 0.55) { v.box(x + 4, h, zc + 3, x + 4, h + 7, zc + 3, '#8d95b4'); v.set(x + 4, h + 8, zc + 3, EC.red, true); }
    x += w + (hash3(i, seed, 5) < 0.4 ? 1 : 0); i++;
  }
  return v;
}

/** Street: asphalt with a dashed yellow line, sidewalk with curb, ground y = 0 top surface at y -1 .. 0. x -x..x, z from -zb (behind tower) to zf (front). */
export function streetSlab({ hx = 100, zb = 24, zf = 34 } = {}) {
  const v = new Vox();
  for (let x = -hx; x <= hx; x++) for (let z = -zb; z <= zf; z++) {
    const h = hash3(x, 3, z);
    if (z < -24) v.set(x, -1, z, h < 0.2 ? '#1c2040' : '#22264a');
    else if (z < 13) v.set(x, -1, z, ((x + z) & 1) ? EC.walk : EC.walkL);                                       // sidewalk (checker)
    else if (z === 13) v.set(x, -1, z, '#a5a8c4');                                                           // curb
    else { v.set(x, -1, z, h < 0.12 ? EC.asphaltD : EC.asphalt); if (z === 24 && ((x >> 2) & 1) === 0) v.set(x, -1, z, EC.line); }
  }
  return v;
}

/** Yellow cab, facing +x. */
export function taxi() {
  const v = new Vox(), Y = '#ffc21a', YD = '#d99a0c', G = '#27315f';
  v.box(0, 1, 0, 9, 2, 3, Y); v.box(0, 0, 0, 9, 0, 3, YD); v.box(2, 3, 0, 6, 4, 3, Y); v.box(2, 4, 0, 6, 4, 3, YD);
  v.box(3, 3, 0, 5, 3, 0, G); v.box(3, 3, 3, 5, 3, 3, G); v.box(2, 3, 1, 2, 3, 2, G); v.box(6, 3, 1, 6, 3, 2, G);
  v.box(3, 5, 1, 5, 5, 2, '#fff7d0', true);                                  // roof light
  v.box(0, 1, 0, 0, 1, 0, EC.red, true); v.box(0, 1, 3, 0, 1, 3, EC.red, true); v.box(9, 1, 0, 9, 1, 0, '#fff4c0', true); v.box(9, 1, 3, 9, 1, 3, '#fff4c0', true);
  for (const x of [1, 7]) for (const z of [-1, 4]) v.box(x, 0, z, x + 1, 1, z, '#14122a');
  return v;
}

/** Lamp post, base at y 0. */
export function lamp() { const v = new Vox(); v.box(0, 0, 0, 0, 8, 0, EC.ink); v.box(0, 8, 1, 0, 8, 2, EC.ink); v.box(0, 7, 2, 0, 7, 2, '#ffe3a0', true); return v; }

/** The brick: 4 x 2 x 2 voxels (use scale ~0.75). */
export function brick() {
  const v = new Vox();
  v.box(0, 0, 0, 3, 1, 1, '#c8432b'); v.box(0, 1, 0, 3, 1, 1, '#d9583a');     // top row lighter
  v.box(0, 0, 0, 3, 0, 0, '#a8321f'); v.set(1, 1, 1, '#f0a07a'); v.set(2, 1, 0, '#e8754f');
  v.set(1, 0, 1, '#e0c9a6'); v.set(2, 0, 1, '#b83a25');                         // mortar-ish speck
  return v;
}

export function moon() {
  const v = new Vox(); const R = 6;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { if (x * x + y * y > R * R) continue; const cx = x - 3, cy = y + 1; if (cx * cx + cy * cy <= (R - 0.5) * (R - 0.5)) continue; v.set(x, y, 0, '#fff4c8', true); }
  return v;
}
