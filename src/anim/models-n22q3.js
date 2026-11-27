// Nov 22 Q3 (Jeanne Calment) voxel models: Jeanne caricature (head / body / toast arm), Van Gogh's yellow chair,
// a Provençal café table, the three-tier lavender birthday cake + its candle slots, the Café Terrace facade,
// the Arles arena silhouette, a vase of sunflowers, a blue cobbled terrace. Imports only ./voxel.js and ./models.js.
import { Vox, hash3 } from './voxel.js';
import { P } from './models.js';

export const JC = {
  skin: '#f2cdb6', skinD: '#ddae96', skinW: '#c99482', skinL: '#f8dccb', blush: '#eeaaa2', lip: '#a84a5a', lipD: '#7a3040',
  hair: '#f6f4f0', hairD: '#d9d6e2', hairS: '#bfbccc', frame: '#1a1724', lens: '#4c5578', lensD: '#353c5c', glint: '#dfeeff',
  coat: '#2a2e58', coatD: '#1f2246', coatL: '#3a3f72', collar: '#f6f1e6', collarD: '#ddd5c4', brooch: '#ffc21a', pearl: '#fff8ec',
  skirt: '#24263f', stock: '#cfa894', shoe: '#17122b', port: '#8a1434', portL: '#c0284e', glass: '#e8f2ff',
};

/** Jeanne's head, face toward +z (face plane z = 3), neck base at y = 0. Big dark glasses, white curls, a sweet smile. */
export function calmentHead() {
  const v = new Vox(), S = JC.skin, SD = JC.skinD, W = JC.skinW;
  // skull / face: x -3..3, y 1..9, z -3..3, rounded corners, narrow chin
  for (let x = -3; x <= 3; x++) for (let y = 1; y <= 9; y++) for (let z = -3; z <= 3; z++) {
    const ax = Math.abs(x), az = Math.abs(z);
    if (ax === 3 && az === 3) continue; if (y === 1 && (ax >= 2 || z <= -2)) continue; if (y === 2 && ax === 3 && z >= 2) continue;
    if (y === 9 && (ax === 3 || az === 3)) continue;
    v.set(x, y, z, hash3(x, y, z) < 0.1 ? SD : S);
  }
  v.box(-1, 0, -1, 1, 0, 0, SD);                                                            // thin neck
  v.set(-2, 1, 1, SD); v.set(2, 1, 1, SD); v.box(-1, 1, 3, 1, 1, 3, S);                     // little pointed chin
  for (let x = -2; x <= 2; x++) for (let y = 2; y <= 3; y++) v.set(x, y, 3, null);           // mouth hole (filled by a mouth variant)
  // ears + pearl earrings
  for (const s of [-1, 1]) { v.box(4 * s, 5, 0, 4 * s, 6, 0, S); v.set(4 * s, 5, -1, SD); v.set(4 * s, 4, 0, JC.pearl); }
  // wrinkles: forehead lines, crow's feet, rosy cheeks
  for (let x = -2; x <= 2; x++) v.set(x, 8, 3, (x & 1) ? SD : S);
  for (const s of [-1, 1]) { v.set(3 * s, 4, 2, JC.blush); v.set(3 * s, 2, 2, SD); v.set(3 * s, 7, 2, W); }
  // nose: long, gently hooked
  v.set(0, 5, 4, S); v.set(0, 4, 4, S); v.set(0, 3, 4, SD); v.set(0, 3, 5, SD);
  // white hair: soft curly cap swept back, fuller at the back and sides, forehead showing
  const curl = (x, y, z) => v.set(x, y, z, hash3(x, y, z) < 0.22 ? JC.hairD : (hash3(z, x, y) < 0.08 ? JC.hairS : JC.hair));
  for (let x = -5; x <= 5; x++) for (let y = 5; y <= 12; y++) for (let z = -6; z <= 3; z++) {
    const ax = Math.abs(x);
    const r = (x / 4.9) ** 2 + ((y - 8) / 4.2) ** 2 + ((z + 1) / 4.8) ** 2; if (r > 1) continue;
    if (z >= 2 && y <= 9) continue;                                    // forehead + face clear
    if (ax >= 3 && z >= 0 && y <= 7) continue;                         // ears + glasses arms visible
    if (ax <= 2 && y <= 9 && z >= -2) continue;                        // inside the skull
    curl(x, y, z);
  }
  for (let x = -3; x <= 3; x++) { curl(x, 10, 2); curl(x, 10, 3); if (hash3(x, 1, 7) < 0.65) curl(x, 11, 2); }   // swept-back front wave
  for (const [x, y, z] of [[-4, 4, -2], [4, 4, -2], [-4, 5, -3], [4, 5, -3], [-3, 4, -4], [3, 4, -4], [0, 4, -5], [-2, 5, -5], [2, 5, -5], [0, 13, -1], [-2, 12, -2], [2, 12, -2], [-5, 8, -2], [5, 8, -2]]) curl(x, y, z);
  // eyebrows (pale, thin) just above the frames
  v.box(-3, 8, 4, -2, 8, 4, JC.hairS); v.box(2, 8, 4, 3, 8, 4, JC.hairS);
  // THE GLASSES: big dark square frames (x -4..-1 / 1..4, y 4..7) sitting proud of the face, tinted lenses + glint
  const F = JC.frame;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -4 : 1, x1 = s < 0 ? -1 : 4;
    for (let x = x0; x <= x1; x++) for (let y = 4; y <= 7; y++) {
      const edge = x === x0 || x === x1 || y === 4 || y === 7;
      if (edge) v.set(x, y, 4, F);
      else { const gl = x === x0 + 1 && y === 6; v.set(x, y, 4, gl ? JC.glint : ((x + y) & 1 ? JC.lens : JC.lensD), gl); }
    }
    v.set(5 * s, 6, 3, F); v.set(4 * s, 6, 2, F); v.set(4 * s, 6, 1, F);                       // arms to the ears
    v.set(5 * s, 6, 4, F);                                                                    // frames a touch wider than the face
    v.set(5 * s, 5, 4, F);
  }
  v.set(0, 6, 4, F);                                                                          // bridge
  // mouths (swapped per beat): fill the hole x -2..2, y 2..3 on the face plane z = 3
  const L = JC.lip, LD = JC.lipD;
  const face = (rows) => { const e = new Vox(); rows.forEach((row, k) => row.forEach((c, i) => e.set(i - 2, 3 - k, 3, c))); return e; };
  const mouth = {
    smile: face([[L, S, S, S, L], [W, L, L, L, W]]),
    grin: face([[L, LD, LD, LD, L], [W, L, LD, L, W]]),
  };
  return { head: v, mouth };
}

/** Body seated on a chair, facing +z. Origin = floor under the seat centre. Returns { body, arm, armPivot, neck }. */
export function calmentBody() {
  const b = new Vox(), arm = new Vox();
  const C = JC.coat, CD = JC.coatD, CL = JC.coatL;
  // lap + skirt (thighs forward), y 8..10, then shins and little black shoes
  for (let x = -3; x <= 3; x++) for (let y = 8; y <= 10; y++) for (let z = -2; z <= 5; z++) { if (y === 10 && z >= 4) continue; b.set(x, y, z, (x + z) % 4 ? JC.skirt : '#2e3150'); }
  for (const s of [-1, 1]) { b.box(2 * s - (s > 0 ? 1 : 0), 2, 5, 2 * s - (s > 0 ? 1 : 0) + 1, 7, 6, JC.skirt); b.box(2 * s - (s > 0 ? 1 : 0), 1, 5, 2 * s - (s > 0 ? 1 : 0) + 1, 3, 6, JC.stock); b.box(2 * s - (s > 0 ? 1 : 0), 0, 5, 2 * s - (s > 0 ? 1 : 0) + 1, 0, 8, JC.shoe); }
  b.box(-3, 4, 5, 3, 7, 6, JC.skirt);                                                         // skirt hem over the knees
  // torso: small, a little hunched, navy coat over a white lace collar, gold brooch
  for (let x = -4; x <= 4; x++) for (let y = 10; y <= 19; y++) for (let z = -3; z <= 2; z++) {
    const sh = y >= 18 ? 0.8 : 1; const r = (x / (4.6 * sh)) ** 2 + ((z + 0.5) / 3.2) ** 2; if (r > 1) continue;
    let c = (x + y) % 5 ? C : CD; if (Math.abs(x) === 0 && z === 2 && y <= 17) c = CL;        // button placket
    b.set(x, y, z, c);
  }
  b.box(-2, 18, -2, 2, 20, 1, C);                                                             // shoulders rounding up to the neck
  for (const x of [-2, -1, 1, 2]) b.set(x, 20, 2, Math.abs(x) === 2 ? JC.collarD : JC.collar);   // lace collar points
  b.set(-1, 19, 3, JC.collar); b.set(1, 19, 3, JC.collar); b.set(0, 20, 2, JC.skinD); b.set(0, 19, 2, JC.skinD);
  b.set(0, 17, 3, JC.brooch, true); b.set(0, 16, 3, '#c98a0e');                                // brooch
  for (const [y, z] of [[15, 3], [13, 3]]) b.set(0, y, z, CL);                                 // buttons
  b.box(-1, 21, -1, 1, 21, 0, JC.skinD);                                                      // neck
  // far arm (local -x) resting on the lap, hand knobby on the knee
  b.box(-5, 12, -1, -5, 17, 1, C); b.box(-5, 11, 1, -4, 11, 4, C); b.box(-4, 11, 4, -2, 11, 5, JC.skin); b.set(-3, 12, 5, JC.skinD);
  // near arm (local +x): separate so it can raise the toast. Pivot at the shoulder (5, 18, 0). Upper arm down, forearm forward,
  // little glass of port in the hand.
  arm.box(0, -6, -1, 0, 0, 1, C); arm.box(-1, -1, -1, 0, 0, 1, C);
  arm.box(-1, -7, 0, 0, -6, 4, C); arm.box(-1, -7, 4, 0, -7, 4, CD);
  arm.box(-1, -7, 5, 0, -6, 6, JC.skin); arm.set(-1, -5, 6, JC.skinD);                       // hand
  // small stemmed port glass held up out of the fist
  arm.set(-1, -5, 6, JC.glass); arm.box(-1, -4, 6, 0, -3, 7, JC.port); arm.set(-1, -3, 6, JC.portL, true); arm.box(-1, -2, 6, 0, -2, 7, JC.glass);
  return { body: b, arm, armPivot: [5, 18, 0], neckTop: [0, 21.5, -0.5] };
}

/** Van Gogh's Chair (Arles, 1888): plain yellow-ochre wood, woven rush seat. Origin floor centre; seat top y = 7. */
export function vanGoghChair() {
  const v = new Vox(), Wd = '#d89a3a', WdD = '#b07428', Rush = '#e8bc4a', RushD = '#c4962e';
  for (const x of [-4, 4]) for (const z of [-4, 4]) v.box(x, 0, z, x, 6, z, Wd);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) v.set(x, 7, z, (Math.abs(x) === 4 || Math.abs(z) === 4) ? WdD : ((x + z) & 1 ? Rush : RushD));
  for (const z of [-4, 4]) v.line([-3, 2, z], [3, 2, z], WdD); for (const x of [-4, 4]) v.line([x, 3, -3], [x, 3, 3], WdD);
  for (const x of [-4, 4]) v.box(x, 8, -4, x, 19, -4, Wd); for (const y of [12, 15, 18]) v.line([-3, y, -4], [3, y, -4], y === 18 ? Wd : WdD);
  return v;
}

/** Round café table with a Provençal yellow cloth (blue sprigs), top at y = 0, floor at y = -h. */
export function cafeTable(r = 12, h = 9) {
  const v = new Vox(), Y = '#f2c230', YD = '#d8a420', B = '#2a4ca0', Wh = '#fbf3dc';
  for (let x = -r - 1; x <= r + 1; x++) for (let z = -r - 1; z <= r + 1; z++) {
    const d = Math.hypot(x, z); if (d > r + 0.5) continue;
    const motif = (((x + 40) % 4 === 0) && ((z + 40) % 4 === 0)) || (((x + 42) % 4 === 0) && ((z + 42) % 4 === 0));
    v.set(x, 0, z, d > r - 1 ? Wh : motif ? B : Y);
    if (d > r - 1.5) for (let y = -3; y <= -1; y++) v.set(x, y, z, y === -3 ? Wh : ((Math.round(Math.atan2(z, x) * 6) & 1) ? Y : YD));   // drape
  }
  v.box(-1, -h, -1, 1, -4, 1, '#3a3f5c'); v.box(-4, -h, -4, 4, -h, 4, '#2a2e48');            // cast-iron pedestal + foot
  return v;
}

/** Three-tier birthday cake (white icing, pink + lavender piping, drips). Base y = 0. Returns { vox, tiers: [{ r, top }] }. */
export function cake() {
  const v = new Vox(), I = '#fbf3e6', ID = '#ecdcc6', PK = '#f59ab4', LV = '#a98ae0', LVD = '#8a6cc4', G = '#ffc21a', GD = '#c98a0e';
  const tiers = [{ r: 10, y0: 1, y1: 5, pipe: PK }, { r: 7, y0: 6, y1: 9, pipe: LV }, { r: 4, y0: 10, y1: 12, pipe: PK }];
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const d = Math.hypot(x, z); if (d <= 11) v.set(x, 0, z, d > 10.3 ? G : (d > 9.6 ? GD : '#e8e2d8')); }   // gold cake board
  for (const t of tiers) for (let x = -t.r; x <= t.r; x++) for (let z = -t.r; z <= t.r; z++) {
    const d = Math.hypot(x, z); if (d > t.r + 0.3) continue;
    for (let y = t.y0; y <= t.y1; y++) {
      let c = (hash3(x, y, z) < 0.25) ? ID : I;
      const rim = d > t.r - 0.9;
      if (rim && y === t.y0) c = t.pipe;                                                     // bottom bead border
      if (rim && y === t.y1 && (Math.round(Math.atan2(z, x) * t.r * 0.5) & 1)) c = t.pipe;   // top scallop
      if (rim && y === t.y1 - 1 && t.r === 7 && (Math.round(Math.atan2(z, x) * 6) % 3 === 0)) c = LVD;   // lavender sprig dots
      if (rim && y < t.y1 && y > t.y0 && t.pipe === PK && hash3(x, 9, z) < 0.3 && y === t.y1 - 1) c = I;  // icing drip
      v.set(x, y, z, c);
    }
  }
  return { vox: v, tiers: tiers.map((t) => ({ r: t.r, top: t.y1 })) };
}

/** Candle slots on the cake's tiers (rings near each rim). Returns [{ x, y, z, tier }] (y = candle base). */
export function candleSlots(tiers) {
  const out = []; const rings = [[0, 8.4, 20], [1, 5.4, 13], [2, 2.3, 6]];
  for (const [ti, rr, n] of rings) for (let i = 0; i < n; i++) { const a = (i + (ti === 1 ? 0.5 : 0)) / n * Math.PI * 2; out.push({ x: rr * Math.cos(a), y: tiers[ti].top + 1, z: rr * Math.sin(a), tier: ti }); }
  out.push({ x: 0, y: tiers[2].top + 1, z: 0, tier: 2 });
  return out;
}

/** Single candle body (1x3), wax drip on top. */
export function candle() { const v = new Vox(); v.set(0, 0, 0, '#ffffff'); v.set(0, 1, 0, '#f2f2f2'); v.set(0, 2, 0, '#ffffff'); return v; }

/** Café Terrace at Night (Arles) facade: yellow-lit wall, glowing awning, green door, lamp. Origin at floor, wall face z = 0. */
export function cafeTerrace(w = 34) {
  const v = new Vox(), Wl = '#e8a83a', WlD = '#cf8a2a', Aw = '#ffd447', AwD = '#f0961c', Gr = '#2f7a5a', GrD = '#1f5a44', Win = '#ffe9a0', Bl = '#2a3c86';
  for (let x = 0; x < w; x++) for (let y = 0; y <= 30; y++) { const upper = y > 17; v.set(x, y, -1, upper ? ((x + y) % 7 ? '#3e3c7e' : '#35336e') : (hash3(x, y, 1) < 0.2 ? WlD : Wl)); }
  for (let x = -1; x <= w; x++) v.set(x, 31, -1, '#2a2858');
  // upper windows (shuttered, a couple lit)
  for (const x0 of [3, 11, 19, 27]) { if (x0 + 3 >= w) continue; v.box(x0, 21, 0, x0 + 3, 26, 0, (x0 % 16 === 3) ? Win : Bl, x0 % 16 === 3); v.box(x0 - 1, 21, 0, x0 - 1, 26, 0, Gr); v.box(x0 + 4, 21, 0, x0 + 4, 26, 0, Gr); }
  // ground floor: green door + big lit window
  v.box(4, 0, 0, 8, 10, 0, Gr); v.box(5, 1, 0, 7, 9, 0, GrD); v.set(7, 5, 1, P.gold);
  v.box(12, 3, 0, 26, 11, 0, Win, true); for (let x = 12; x <= 26; x += 5) v.box(x, 3, 1, x, 11, 1, Gr); v.box(12, 2, 1, 26, 2, 1, Gr); v.box(12, 12, 1, 26, 12, 1, Gr);
  // the awning: slopes out from the wall (y 17 -> 13, z 0 -> 8), scalloped hem
  for (let x = -1; x <= w; x++) for (let k = 0; k <= 8; k++) { const y = 17 - Math.round(k * 0.5); v.set(x, y, k, (Math.floor((x + 40) / 3) & 1) ? Aw : AwD, k > 1); }
  for (let x = -1; x <= w; x++) { v.set(x, 12, 8, (x % 3 === 1) ? null : '#e89a18', true); if (x % 3 === 0) v.set(x, 11, 8, '#e89a18', true); }
  for (let x = -1; x <= w; x++) for (let k = 2; k <= 8; k++) v.set(x, 17 - Math.round(k * 0.5) - 1, k, '#b8741a');     // shaded underside
  // gas lamp hanging under the awning
  v.box(30, 13, 4, 30, 15, 4, P.ink); v.box(29, 10, 3, 31, 12, 5, '#fff2b0', true); v.box(29, 9, 3, 31, 9, 5, P.ink);
  // a French tricolore on a pole from the upper floor
  v.line([w - 4, 26, 0], [w - 4, 30, 6], '#c8c8d8');
  for (let k = 0; k < 9; k++) for (let y = 0; y < 5; y++) v.set(w - 4 - k, 30 - y - Math.round(k * 0.15), 6, k < 3 ? '#2a52c8' : k < 6 ? '#f4f4f4' : '#e0383a');
  // little café tables + chairs on the terrace
  for (const tx of [6, 17]) { v.box(tx, 0, 10, tx, 5, 10, '#3a3f5c'); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx * dx + dz * dz <= 5) v.set(tx + dx, 6, 10 + dz, '#f2eee4');
    for (const dx of [-4, 4]) { v.box(tx + dx, 0, 10, tx + dx, 3, 10, '#c9803a'); v.box(tx + dx - (dx > 0 ? 0 : 0), 4, 9, tx + dx, 4, 11, '#d89a3a'); v.box(tx + dx + (dx > 0 ? 1 : -1), 4, 9, tx + dx + (dx > 0 ? 1 : -1), 8, 11, '#c9803a'); } }

  return v;
}

/** Arles arena (Les Arènes) silhouette: two tiers of arches + a medieval tower. Origin floor-left, face +z. */
export function arena(w = 64) {
  const v = new Vox(), St = '#3a3f80', StD = '#2c3068', Ar = '#1c1f4c', Lit = '#ffcf6a';
  for (let x = 0; x < w; x++) for (let y = 0; y <= 15; y++) {
    const cx = (x % 6); const tier = y <= 7 ? 0 : 1; const yy = tier ? y - 8 : y;
    const arch = cx >= 1 && cx <= 4 && yy >= 1 && (yy <= 4 || (yy === 5 && cx >= 2 && cx <= 3));
    v.set(x, y, 0, arch ? ((hash3(x, y, 3) < 0.12 && tier === 0) ? Lit : Ar) : ((y === 7 || y === 15) ? StD : St), arch && hash3(x, y, 3) < 0.12 && tier === 0);
  }
  v.box(40, 16, 0, 46, 24, 0, St); for (let x = 40; x <= 46; x += 2) v.set(x, 25, 0, St); v.box(42, 19, 1, 43, 21, 1, Ar);   // tower
  return v;
}

/** Van Gogh vase of sunflowers. Origin floor centre. */
export function sunflowers() {
  const v = new Vox(), Vs = '#f0c040', VsD = '#d09a28', Pt = '#ffcc1a', PtD = '#f09a10', Cn = '#7a4a1a', Stm = '#5f9a3a';
  for (let y = 0; y <= 6; y++) { const r = y <= 1 ? 2 : (y <= 4 ? 3 : 2); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) v.set(x, y, z, y === 3 ? '#3a6ac0' : (x + z) & 1 ? Vs : VsD); }
  const heads = [[-4, 15, 1], [1, 18, 0], [5, 13, 2], [-1, 12, 3]];
  for (const [hx, hy, hz] of heads) { v.line([0, 6, 0], [hx, hy - 1, hz - 1], Stm);
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) { if (Math.abs(x) === 2 && Math.abs(y) === 2) continue; v.set(hx + x, hy + y, hz, Math.abs(x) <= 1 && Math.abs(y) <= 1 ? Cn : (hash3(x, y, hx) < 0.4 ? PtD : Pt)); }
    for (const [x, y] of [[0, 3], [0, -3], [3, 0], [-3, 0]]) v.set(hx + x, hy + y, hz, Pt); }
  v.box(-2, 8, 1, -1, 8, 2, Stm); v.box(2, 9, 1, 3, 9, 1, Stm);                                  // leaves
  return v;
}

/** Blue Van Gogh cobblestones (top y = 0), periodic in x. */
export function cobbles(x0, x1, z0, z1) {
  const v = new Vox(), cs = ['#33407c', '#3b4a8e', '#2c376e', '#4656a0'];
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const sx = Math.floor((x + (Math.floor((z + 60) / 2) & 1)) / 2), gap = (x + (Math.floor((z + 60) / 2) & 1)) % 2 === 0 && hash3(sx, 0, z) < 0.35;
    v.set(x, 0, z, gap ? '#232c5a' : cs[Math.floor(hash3(sx, 1, Math.floor(z / 2)) * cs.length)]); v.set(x, -1, z, '#1e2650'); }
  return v;
}
