// Nov 23 Q5 (Hundred Years' War) voxel models: two open-faced medieval knights (England in red + gold lions, France in blue + gold fleurs-de-lis)
// with kite shields, swords, plumes and a grey-tinted beard/brows/moustache group (the scene tints + grows it as the years pass),
// the two royal banners (sliced into columns so the scene can make them flutter), poles, a night-blue castle, an oak (tintable canopy),
// grass slab, a cobbled battlefield bit. Imports only ./voxel.js. Units are voxels; the scene decides the scale.
import { Vox, hash3 } from './voxel.js';

export const KC = {
  steel: '#9aa6c2', steelD: '#6c7898', steelL: '#cfd8ee', leather: '#5a3a24', leatherD: '#3a2416', gold: '#efba2a', heraldGold: '#e2ac1e', goldD: '#c8921a', skin: '#f0c1a0', skinD: '#d9997c', blush: '#ec9a8c',
  eyeW: '#f6f6fa', pupil: '#1b1420', white: '#f4f1e8',
  red: '#cf3029', redD: '#982320', redL: '#e8574a', blue: '#2c58c4', blueD: '#1f3f96', blueL: '#4a7ee0',
  wood: '#6b4a2a', woodD: '#4a321c', stone: '#7b86a8', stoneD: '#5d6888', stoneL: '#98a3c4', roof: '#4a58a6', roofD: '#36428a', win: '#ffc86a',
  trunk: '#6d4c2f', trunkD: '#4d341f', dirt: '#6b4a32', dirtD: '#523824',
};
const TEAM = { england: { c: KC.red, cD: KC.redD, cL: KC.redL }, france: { c: KC.blue, cD: KC.blueD, cL: KC.blueL } };

// pixel art rows are listed top row first; 'X' = on
const stamp = (v, rows, x0, y0, z, hex, flipX = false) => { const h = rows.length; rows.forEach((r, i) => { const w = r.length; for (let k = 0; k < w; k++) if (r[k] === 'X') v.set(x0 + (flipX ? w - 1 - k : k), y0 + (h - 1 - i), z, hex); }); };
export const LION = [   // gold lion passant (facing right), 12 x 8
  '.......XX...',
  '..XX..XXXX..',
  '.X..XXXXXXXX',
  '.X.XXXXXXXXX',
  '..XXXXXXXXX.',
  '..XXXXXXX.XX',
  '..XX.XX.XX..',
  '..X..X..X...',
];
export const LION_BIG = [   // lion rampant for the shield, facing right, 7 x 8
  '...XXX.',
  '..XXXXX',
  'X.XXXX.',
  'XXXXXX.',
  '.XXXXXX',
  '.XX.XX.',
  '.X..XX.',
  'XX...X.',
];
export const FLEUR = [   // fleur-de-lis, 7 x 9
  '...X...',
  '..XXX..',
  '..XXX..',
  'X.XXX.X',
  'XXXXXXX',
  'XXXXXXX',
  '..XXX..',
  '.XXXXX.',
  '.X.X.X.',
];
export const FLEUR_S = [   // small fleur for the banner, 5 x 7
  '..X..',
  '.XXX.',
  'X.X.X',
  'XXXXX',
  '.XXX.',
  '.XXX.',
  '.X.X.',
];

/** Knight body (no head, no sword arm), face toward +z, feet bottom at y=-0.5, neck top y=20. */
export function knightBody(team) {
  const T = TEAM[team], v = new Vox();
  for (const s of [-1, 1]) {
    const lo = s > 0 ? 1 : -3, hi = s > 0 ? 3 : -1;
    v.box(lo, 0, -1, hi, 1, 4, KC.leather); v.box(lo, 0, 4, hi, 0, 4, KC.leatherD); v.set(s > 0 ? 2 : -2, 1, 4, KC.leather);
    v.box(lo, 2, -1, hi, 9, 2, KC.steel); v.box(lo - (s > 0 ? 0 : 0), 5, -1, hi, 6, 3, KC.steelL);
    v.box(s > 0 ? hi : lo, 2, -1, s > 0 ? hi : lo, 4, 2, KC.steelD);
  }
  v.box(-4, 6, -2, 4, 9, 3, T.c); v.box(-4, 6, 3, 4, 6, 3, T.cD); v.set(0, 7, 3, null); v.set(0, 8, 3, null);
  for (let x = -4; x <= 4; x++) if (hash3(x, 6, 1) < 0.5) v.set(x, 6, 3, T.cD);
  v.box(-4, 10, -2, 4, 10, 3, KC.leather); v.set(0, 10, 3, KC.gold); v.set(1, 10, 3, KC.goldD); v.set(-1, 10, 3, KC.goldD);
  v.box(-4, 11, -2, 4, 19, 3, T.c); v.box(-4, 11, -2, -4, 19, 2, KC.steelD); v.box(4, 11, -2, 4, 19, 2, KC.steelD);
  v.box(-3, 11, 3, 3, 19, 3, T.c);
  // chest emblem (the surcoat)
  if (team === 'england') stamp(v, LION, -5, 12, 3, KC.gold); else stamp(v, FLEUR, -3, 11, 3, KC.gold);
  // pauldrons + gorget
  for (const s of [-1, 1]) { const a = 4 * s, b = 7 * s; v.box(Math.min(a, b), 19, -2, Math.max(a, b), 20, 2, KC.steel); v.box(5 * s, 21, -1, 6 * s, 21, 1, KC.steelL); v.box(Math.min(a, b), 20, 2, Math.max(a, b), 20, 2, KC.steelL); }
  v.box(-3, 20, -1, 3, 20, 2, KC.steelD); v.box(-3, 19, -2, 3, 20, 2, KC.steel);
  return v;
}

/** Head: face toward +z, chin at y=0, top of dome y=10, plume above. look = +1 pupils toward +x, -1 toward -x. */
export function knightHead(team, look = 1) {
  const T = TEAM[team], H = new Vox(), F = new Vox(), B = new Vox();
  const cx = 0, cy = 4, cz = -1;
  for (let x = -6; x <= 6; x++) for (let y = -1; y <= 11; y++) for (let z = -6; z <= 6; z++) {
    const r = ((x - cx) / 4.9) ** 2 + ((y - cy) / 6.3) ** 2 + ((z - cz) / 5.3) ** 2; if (r > 1) continue;
    if (y < 0) continue; if (Math.abs(x) <= 3 && y <= 6 && z >= 2) continue;               // face window
    if (z < 1 && y <= 4 && Math.abs(x) <= 3 && r < 0.55) { H.set(x, y, z, KC.steelD); continue; }
    H.set(x, y, z, y >= 9 ? KC.steelL : r > 0.8 ? KC.steel : KC.steel);
  }
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 6; y++) { H.set(x, y, 3, KC.skin); H.set(x, y, 2, KC.skin); }
  for (let x = -4; x <= 4; x++) { H.set(x, 7, 5, KC.steelL); H.set(x, 7, 4, KC.steelL); }   // brow band
  for (const s of [-1, 1]) { H.box(4 * s, 0, 1, 4 * s, 6, 4, KC.steelD); H.set(3 * s, 0, 3, KC.skinD); H.set(3 * s, 2, 3, KC.blush); }   // cheek plates
  // face: eyes, nose, nasal bar
  for (const s of [-1, 1]) { const inner = 2 * s, outer = 3 * s; const pX = look > 0 ? Math.max(inner, outer) : Math.min(inner, outer), wX = pX === inner ? outer : inner;
    H.set(wX, 4, 4, KC.eyeW); H.set(pX, 4, 4, KC.pupil); H.set(wX, 5, 4, KC.eyeW); H.set(pX, 5, 4, KC.pupil); H.set(wX, 3, 4, KC.skinD); H.set(pX, 3, 4, KC.skinD); }
  H.set(0, 2, 4, KC.skin); H.set(0, 3, 4, KC.skin); H.set(0, 4, 5, KC.skin); H.set(0, 3, 5, KC.skin); H.set(0, 2, 5, KC.skinD); H.set(0, 5, 5, KC.steelL); H.set(0, 6, 5, KC.steelL); H.set(0, 5, 4, KC.steelL); H.set(0, 6, 4, KC.steelL);
  for (let x = -2; x <= 2; x++) H.set(x, 1, 4, '#8a3a40');    // mouth line (hidden by the moustache)
  // plume: a team-coloured feather arching back from the crown
  for (let i = 0; i < 9; i++) { const y = 10 + Math.round(3.2 * Math.sin(i / 8 * 1.9)), z = 2 - i, w = i < 2 ? 0 : i > 6 ? 0 : 1; H.box(-w, y, z, w, y + 1, z, i % 3 === 2 ? T.cD : i % 3 === 0 ? T.cL : T.c); H.set(0, y - 1, z, T.cD); }
  H.box(-1, 10, 1, 1, 10, 3, KC.gold);
  // grey group 1 (does not grow): bushy brows + moustache; neutral light vertex colours, the scene tints them
  const N = '#f1f1f1', N2 = '#dcdcdc', N3 = '#c4c4c4';
  for (const s of [-1, 1]) { for (const x of [1, 2, 3]) F.set(x * s, 6, 5, N); F.set(3 * s, 6, 4, N2); F.set(1 * s, 7, 5, N3); F.set(2 * s, 7, 5, N3); }
  for (let x = -3; x <= 3; x++) { F.set(x, 2, 5, N); F.set(x, 2, 4, N2); if (Math.abs(x) >= 2) F.set(x, 1, 5, N); if (Math.abs(x) === 3) F.set(x, 0, 5, N2); }
  F.set(0, 3, 5, null); F.set(0, 3, 4, null);
  // grey group 2 (grows): beard hanging from the chin, top at y=0, down to y=-7 (z 3..5 at the face, 4..5 over the chest)
  for (let y = 0; y >= -7; y--) { const hw = y >= -1 ? 3 : y >= -3 ? 3 : y >= -5 ? 2 : y >= -6 ? 1 : 0; for (let x = -hw; x <= hw; x++) for (let z = y >= -1 ? 3 : 4; z <= 5; z++) {
    if (y === -7 && z === 4) continue; B.set(x, y, z, hash3(x, y, z) < 0.22 ? N2 : hash3(x, y, 9) < 0.12 ? N3 : N); } }
  return { head: H, face: F, beard: B };
}

/** Sword arm (hangs down from the shoulder at the origin; the scene raises it). Hand at y = -11. */
export function swordArm() {
  const v = new Vox();
  v.box(-1, -5, -1, 1, 0, 1, KC.steelD); v.box(-1, -10, -1, 1, -6, 1, KC.steel); v.box(-1, -6, -1, 1, -6, 1, KC.steelL);
  v.box(-1, -12, -1, 1, -11, 1, KC.steelL); v.box(-1, -11, 1, 1, -11, 1, KC.leather);
  return v;
}
/** Sword along +y from the grip (origin), tip at y=21. Two voxels wide (x = -1..0), 1 thick. */
export function sword() {
  const v = new Vox();
  v.box(-1, -3, 0, 0, -1, 0, KC.leather); v.box(-1, -4, 0, 0, -4, 0, KC.gold);                 // grip + pommel
  v.box(-3, 0, -1, 2, 0, 0, KC.gold); v.set(-3, 1, 0, KC.goldD); v.set(2, 1, 0, KC.goldD);     // cross-guard
  for (let y = 1; y <= 19; y++) { v.set(-1, y, 0, '#eef3ff'); v.set(0, y, 0, y % 7 === 3 ? '#d8e2f7' : '#a9b6d4'); }
  v.set(-1, 20, 0, '#eef3ff'); v.set(0, 20, 0, '#a9b6d4'); v.set(-1, 21, 0, '#ffffff');
  return v;
}
/** Kite shield facing +z (front at z=2): ~9 wide, 12 tall, bottom point at y=0. */
export function shield(team) {
  const T = TEAM[team], v = new Vox();
  const hw = [0, 1, 2, 2, 3, 3, 4, 4, 4, 4, 4, 4];
  for (let y = 0; y < 12; y++) { const w = hw[y]; for (let x = -w; x <= w; x++) { const rim = x === -w || x === w || y === 11 || y === 0 || (y < 5 && Math.abs(x) === w - 0);
    v.set(x, y, 0, KC.leatherD); v.set(x, y, 1, rim ? KC.steel : T.c); if (y === 11 || (rim && y > 1)) v.set(x, y, 1, KC.steelL); } }
  for (let y = 1; y < 11; y++) for (let x = -hw[y] + 1; x <= hw[y] - 1; x++) v.set(x, y, 1, hash3(x, y, 3) < 0.15 ? T.cD : T.c);
  if (team === 'england') stamp(v, LION_BIG, -3, 2, 1, KC.heraldGold); else stamp(v, FLEUR, -3, 2, 1, KC.heraldGold);
  return v;
}

/** The two royal banners as vertical slices (n columns of width w each) hanging from a crossbar; slice i is built at x = 0..w-1 relative to its pivot. */
export function bannerSlices(team, n = 6, w = 2, h = 20) {
  const T = TEAM[team], W = n * w, slices = Array.from({ length: n }, () => new Vox());
  const put = (x, y, hex) => { const i = Math.min(n - 1, Math.floor(x / w)); slices[i].set(x - i * w, y, 0, hex); };
  const tail = (x) => { const c = (W - 1) / 2; return team === 'france' ? 0 : 0; };
  for (let x = 0; x < W; x++) { const notch = x >= W / 2 - 1.5 && x <= W / 2 + 0.5 ? 0 : 0; for (let y = 0; y < h; y++) {
    // swallow-tail cut at the bottom (y<4 near the centre)
    const cut = Math.abs(x - (W - 1) / 2) < (4 - y) * 0.9 && y < 4; if (cut) continue;
    const edge = x === 0 || x === W - 1 || y === h - 1 || (y === 0) ; put(x, y, edge ? KC.gold : hash3(x, y, 5) < 0.14 ? T.cD : T.c); } }
  const emb = (rows, ox, oy) => { const hh = rows.length; rows.forEach((r, i) => { for (let k = 0; k < r.length; k++) if (r[k] === 'X') put(ox + k, oy + hh - 1 - i, KC.gold); }); };
  if (team === 'england') { const ox = Math.round((W - 12) / 2); emb(LION, ox, 17); emb(LION, ox, 9); emb(LION, ox, 1); }
  else { const ox = Math.round((W - 5) / 2); emb(FLEUR_S, ox - 3, 17); emb(FLEUR_S, ox + 3, 17); emb(FLEUR_S, ox, 6); }
  return slices;
}
/** Pole with crossbar + finial: bar spans x = -W/2..W/2 at the top. */
export function pole(h = 46, W = 14) {
  const v = new Vox();
  v.box(0, 0, 0, 1, h, 1, KC.wood); v.box(1, 0, 0, 1, h, 1, KC.woodD);
  v.box(-Math.floor(W / 2), h - 2, 0, Math.floor(W / 2) + 1, h - 1, 1, KC.woodD); v.box(-Math.floor(W / 2), h - 1, 0, Math.floor(W / 2) + 1, h - 1, 0, KC.wood);
  v.box(-1, h + 1, -1, 2, h + 3, 2, KC.gold, false); v.set(0, h + 4, 0, KC.goldD); v.set(1, h + 4, 1, KC.goldD); v.set(-Math.floor(W / 2) - 1, h - 2, 0, KC.gold); v.set(Math.floor(W / 2) + 2, h - 2, 0, KC.gold);
  v.box(-1, 0, -1, 2, 1, 2, KC.stoneD);
  return v;
}

/** Castle (night-blue stone with warm windows), x = -28..28, y 0..~44, thin in z. */
export function castle() {
  const v = new Vox(); const S = (x, y, z) => hash3(x, y, z) < 0.16 ? KC.stoneD : hash3(x, y, z + 3) < 0.2 ? KC.stoneL : KC.stone;
  const merlons = (x0, x1, y, z0, z1) => { for (let x = x0; x <= x1; x += 2) { v.box(x, y, z0, x, y + 1, z0, S); v.box(x, y, z1, x, y + 1, z1, S); } for (let z = z0; z <= z1; z += 2) { v.box(x0, y, z, x0, y + 1, z, S); v.box(x1, y, z, x1, y + 1, z, S); } };
  const cone = (x0, x1, y0, z0, z1, hex) => { let k = 0; for (let y = y0; ; y++, k++) { const a = x0 - 1 + k, b = x1 + 1 - k, c = z0 - 1 + k, d = z1 + 1 - k; if (a > b || c > d) break; v.box(a, y, c, b, y, d, k % 2 ? KC.roofD : KC.roof); } return y0 + k; };
  const tower = (x0, x1, h, withRoof) => { v.box(x0, 0, -3, x1, h, 3, S); v.box(x0 - 1, h + 1, -4, x1 + 1, h + 1, 4, KC.stoneD);
    if (withRoof) { const top = cone(x0, x1, h + 2, -3, 3); v.box((x0 + x1) >> 1, top, 0, (x0 + x1) >> 1, top + 2, 0, KC.gold, true); } else merlons(x0 - 1, x1 + 1, h + 2, -4, 4); };
  v.box(-25, 0, -2, 25, 10, 2, S); merlons(-25, 25, 11, -2, 2);
  tower(-29, -21, 19, true); tower(21, 29, 19, true);
  v.box(-9, 0, -4, 9, 25, 4, S); v.box(-10, 26, -5, 10, 26, 5, KC.stoneD); merlons(-10, 10, 27, -5, 5);
  tower(-14, -10, 31, true); tower(10, 14, 31, true);
  // gate arch with warm glow + portcullis
  v.box(-3, 0, 3, 3, 8, 4, null); v.box(-3, 0, 2, 3, 7, 2, '#b8631f', true); v.box(-4, 0, 3, -4, 8, 4, KC.stoneD); v.box(4, 0, 3, 4, 8, 4, KC.stoneD); v.box(-4, 8, 3, 4, 9, 4, KC.stoneD); v.box(-3, 0, 3, 3, 0, 3, KC.leatherD);
  for (let y = 7; y >= 2; y -= 2) for (let x = -3; x <= 3; x += 2) v.set(x, y, 3, KC.leatherD);
  // arrow slits + windows (warm glow)
  for (const [x, y] of [[-25, 5], [-16, 6], [16, 6], [25, 5], [-25, 14], [25, 14], [-12, 22], [12, 22], [-12, 27], [12, 27], [-5, 14], [5, 14], [0, 19], [-5, 20], [5, 20], [0, 12]]) v.box(x, y, 4, x, y + 1, 4, '#ffd070', true);
  v.box(-1, 18, 4, 1, 21, 4, '#ffd070', true);   // keep window
  // keep flag pole + a pennant
  return v;
}

/** Oak: trunk + branches (solid) and a canopy with neutral colours (tinted by the season). */
export function oak(seed = 1, s = 1) {
  const trunk = new Vox(), canopy = new Vox();
  const th = Math.round(11 * s), tw = s > 0.9 ? 2 : 1;
  trunk.box(-tw, 0, -tw, tw, th, tw, KC.trunk); trunk.box(-tw - 1, 0, -tw, -tw - 1, 2, tw, KC.trunkD); trunk.box(tw + 1, 0, -tw, tw + 1, 1, tw, KC.trunkD);
  for (const sd of [-1, 1]) for (let i = 1; i <= 5; i++) trunk.set(sd * (tw + i), th - 3 + Math.round(i * 0.9), 0, KC.trunk);
  const cy = th + 6 * s;
  for (let x = -12; x <= 12; x++) for (let y = -8; y <= 9; y++) for (let z = -7; z <= 7; z++) {
    const r = (x / (11 * s)) ** 2 + (y / (7.5 * s)) ** 2 + (z / (7 * s)) ** 2; const n = hash3(x + seed * 7, y, z) * 0.35; if (r + n * 0.5 > 1) continue;
    const up = y > 3 * s ? 1 : 0; const sh = y < -2 * s ? 0.78 : 1; const c = Math.round(255 * sh * (up ? 1 : 0.94) * (0.9 + 0.1 * hash3(x, y, z + seed)));
    const h = c.toString(16).padStart(2, '0'); canopy.set(x, cy + y, z, `#${h}${h}${h}`);
  }
  return { trunk, canopy, top: cy + 9 * s };
}

/** Grass slab (neutral turf, tinted by the season) + dirt + stones. x -70..70, z -16..14. */
export function turf() {
  const t = new Vox(), d = new Vox(), st = new Vox();
  for (let x = -70; x <= 70; x++) for (let z = -16; z <= 14; z++) {
    const j = hash3(x, 0, z); const g = 0.86 + 0.14 * j; const h = Math.round(255 * g).toString(16).padStart(2, '0'); t.set(x, 0, z, `#${h}${h}${h}`);
    for (let y = -1; y >= -3; y--) { if (z === 14 || x === -70 || x === 70 || y < -1 || z === -16) d.set(x, y, z, hash3(x, y, z) < 0.3 ? KC.dirtD : KC.dirt); }
    if (z === 14) d.set(x, 0, z, hash3(x, 0, z) < 0.5 ? KC.dirt : KC.dirtD);
  }
  for (let i = 0; i < 90; i++) { const x = Math.round(-68 + hash3(i, 1, 1) * 136), z = Math.round(-14 + hash3(i, 2, 1) * 26); if (Math.abs(x) < 20 && z > -4) continue;
    const c = hash3(i, 3, 1) < 0.5 ? '#c9cfe0' : '#a7aec6'; st.set(x, 1, z, c); if (hash3(i, 4, 1) < 0.3) st.set(x + 1, 1, z, c); }
  const tufts = new Vox(); for (let i = 0; i < 160; i++) { const x = Math.round(-68 + hash3(i, 5, 2) * 136), z = Math.round(-14 + hash3(i, 6, 2) * 27); if (Math.abs(x) < 15 && z > -3 && z < 6) continue; tufts.set(x, 1, z, '#d8d8d8'); if (hash3(i, 7, 2) < 0.6) tufts.set(x, 2, z, '#ececec'); }
  return { turf: t, dirt: d, stones: st, tufts };
}

/** Glowing crescent moon (disc minus an offset disc), radius 7. */
export function crescent() {
  const v = new Vox();
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { if (x * x + y * y <= 49 && (x - 3.5) ** 2 + (y - 2) ** 2 > 42) v.set(x, y, 0, hash3(x, y, 1) < 0.2 ? '#ffe9a8' : '#fff4c8', true); }
  return v;
}
