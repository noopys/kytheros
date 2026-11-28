// Q4 (hot dog contest) voxel models. Imports the shared kit read-only.
import { Vox, rng, hash3 } from './voxel.js';
import { P } from './models.js';

export const HD = {
  bun: '#e8a95a', bunL: '#f4c47a', bunD: '#c07a34', crust: '#a8601f',
  dog: '#c8462c', dogL: '#e0603a', dogD: '#8f2e1c', mustard: '#ffd23f', ketchup: '#e8403a',
  steel: '#9aa0b4', steelL: '#c4c9d8', steelD: '#5f6478', belt: '#2a2540', beltL: '#3a3358', hazard: '#ffc21a',
  shirt: '#3b82f6', shirtD: '#2a64c8', bib: '#f6f6f2', band: '#e8403a', cheek: '#f08a7a', mouth: '#5a1020', tongue: '#d8506a',
};

/** Hot dog in a bun, long axis +x (x 0..9), width z 0..3, bottom y 0. Mustard zigzag on top. */
export function hotdog(seed = 1) {
  const v = new Vox();
  for (let x = 1; x <= 8; x++) for (let z = 0; z <= 3; z++) v.set(x, 0, z, (x === 1 || x === 8) ? HD.crust : HD.bunD);       // bun base
  for (let x = 1; x <= 8; x++) for (const z of [0, 3]) { v.set(x, 1, z, HD.bun); v.set(x, 2, z, (x + z) % 3 ? HD.bunL : HD.bun); }   // bun sides
  for (const z of [0, 3]) { v.set(1, 2, z, HD.bunD); v.set(8, 2, z, HD.bunD); }
  for (let x = 0; x <= 9; x++) for (let z = 1; z <= 2; z++) for (let y = 1; y <= 2; y++) {
    if ((x === 0 || x === 9) && y === 2) continue;                                                                       // rounded ends
    v.set(x, y, z, y === 2 ? (x % 3 === 1 ? HD.dogL : HD.dog) : HD.dogD); }
  for (let x = 2; x <= 7; x++) v.set(x, 3, 1 + (Math.floor((x + seed) / 1) % 2), HD.mustard);                            // zigzag
  return v;
}

/** Joey "Jaws" Chestnut, affectionate voxel caricature: short dark buzzed hair, thick brows, dark goatee + stubble, big jaw,
 * white contest tee with green/yellow trim and the yellow Mustard Belt slung across the chest. Faces -x.
 * Returns { head, jaw, body, arm }. Jaw hinge at (7, 3.5, 0) of head space. Body origin at seat. */
export function eater() {
  const head = new Vox(), jaw = new Vox(), body = new Vox();
  const skin = '#eab48a', skinD = '#cf9670', stub = '#a8805e', hair = '#231812', hairL = '#3a281c', beard = '#231812';
  const TEE = '#f6f4ec', TEED = '#dedbd0', GRN = '#2f8a3a', YEL = '#ffd23f', BELT = '#e8b020', BELTD = '#b07a10';
  // ---- head (x 0..9 front->back, y 4..12, z -5..5): broad, squarish
  for (let x = 0; x <= 9; x++) for (let y = 4; y <= 12; y++) for (let z = -5; z <= 5; z++) {
    if ((Math.abs(z) === 5) && (x === 0 || x === 9 || y === 12)) continue; if (y === 12 && (x === 0 || x === 9)) continue;
    let c = (x + y + z) % 5 ? skin : skinD;
    const buzz = y >= 12 || (y >= 11 && x >= 2) || (x >= 8 && y >= 6) || (Math.abs(z) === 5 && y >= 9 && x >= 3);    // close buzz cut, receding front
    if (buzz) c = hash3(x, y, z) < 0.3 ? hairL : hair;
    if (x === 0 && y <= 10) c = (x + y + z) % 5 ? skin : skinD;
    head.set(x, y, z, c);
  }
  for (const z of [-6, 6]) { head.box(4, 6, z, 5, 8, z, skin); head.set(4, 7, z, skinD); }                                // ears
  head.box(-1, 6, -1, -1, 7, 0, skinD); head.set(-1, 7, 0, skin);                                                          // nose
  for (const z of [-3, 2]) head.box(0, 9, z, 0, 9, z + 1, hair);                                                         // dark brows
  for (const z of [-2, 2]) { head.set(0, 8, z, P.ink); head.set(0, 7, z, P.ink); head.set(0, 8, z + (z < 0 ? 1 : -1), '#ffffff'); }   // eyes
  head.box(0, 5, -2, 0, 5, 2, beard); head.set(0, 5, -3, stub); head.set(0, 5, 3, stub);                                  // moustache
  for (let x = 1; x <= 5; x++) for (const z of [-5, 5]) for (let y = 4; y <= 5; y++) head.set(x, y, z, stub);   // stubble shadow on the lower cheeks
  for (let x = 0; x <= 4; x++) for (let z = -3; z <= 3; z++) head.set(x, 4, z, x === 0 ? (Math.abs(z) <= 2 ? '#ffffff' : beard) : '#5a1020');   // top teeth + palate
  for (let x = 1; x <= 6; x++) for (let y = 0; y <= 3; y++) for (let z = -4; z <= 4; z++) head.set(x, y, z, y === 3 && x < 3 ? '#d8506a' : '#5a1020');   // throat (hidden by the jaw when closed)
  // ---- the jaw ("Jaws"): big, wide, square, with a dark goatee and stubble
  for (let x = 0; x <= 7; x++) for (let y = 0; y <= 3; y++) for (let z = -5; z <= 5; z++) {
    if (y === 0 && (x === 0 && Math.abs(z) >= 3 || Math.abs(z) === 5)) continue;
    let c = (x + z) % 4 ? skin : skinD;
    if (x <= 5 && Math.abs(z) >= 4) c = stub;                                                                              // stubble shadow
    if (x === 0 && (Math.abs(z) <= 2 || (Math.abs(z) === 3 && y >= 1))) c = beard;                                         // goatee ring down to the chin
    if (x === 1 && y === 0 && Math.abs(z) <= 2) c = beard;
    if (y === 3 && x <= 4 && Math.abs(z) <= 2) c = x === 0 ? '#ffffff' : (x <= 1 ? '#d8506a' : '#5a1020');                 // bottom teeth, tongue
    jaw.set(x, y, z, c);
  }
  jaw.box(-1, 0, -1, -1, 0, 1, beard);                                                          // goatee tuft
  jaw.box(2, -1, -3, 6, -1, 3, skinD);                                                                                     // jaw underside
  // ---- body: stocky rounded torso (x 0..10, y -14..3, z -8..8), white tee with green collar + yellow side stripe
  for (let x = 0; x <= 10; x++) for (let y = -14; y <= 3; y++) for (let z = -8; z <= 8; z++) {
    const sh = y > 0 ? 1 - (y / 4) * 0.3 : 1;
    const r = (Math.abs(z) / (8.2 * sh)) ** 2 + ((x - 5) / 5.6) ** 2; if (r > 1) continue;
    let c = (y + z) % 5 ? TEE : TEED; if (y >= 2 && Math.abs(z) <= 3) c = GRN; if (Math.abs(z) >= 7 && y <= 0) c = YEL;
    body.set(x, y, z, c);
  }
  body.box(3, 3, -3, 6, 4, 3, skinD);                                                                                       // neck
  // the Mustard Belt: yellow strap from the near shoulder across the chest to the far hip, big gold plate on the chest
  const front = (y, z) => { let x = 0; while (x < 7 && !body.has(x, y, z)) x++; return x; };
  for (let y = -12; y <= 2; y++) { const zc = Math.round(6 - (2 - y) * 0.9); for (const dz of [-1, 0, 1]) { const z = zc + dz; if (Math.abs(z) > 8) continue; const x = front(y, z); if (x < 7) body.set(x, y, z, dz === 0 ? BELT : BELTD); } }
  for (let y = -7; y <= -2; y++) for (let z = -3; z <= 3; z++) { if ((y === -7 || y === -2) && Math.abs(z) === 3) continue; const x = front(y, z) - 1;
    const rim = y === -7 || y === -2 || Math.abs(z) === 3; body.set(x, y, z, rim ? '#c98a0e' : (y === -4 || y === -5) && Math.abs(z) <= 1 ? '#ff9a3a' : '#ffc21a', !rim && y === -3 && z === -1); }
  const skinA = skin;
  // arms: upper arm down the side, forearm forward resting on the table, fist at the front.
  // The far arm (z-) is part of the body; the near arm (z+) is its own part so it can pump at the end (pivot = shoulder).
  const armAt = (v, s, ox, oy, oz) => {
    v.box(3 - ox, -1 - oy, s * 8 - oz, 7 - ox, 2 - oy, s * 9 - oz, TEE); v.box(3 - ox, -1 - oy, s * 8 - oz, 7 - ox, -1 - oy, s * 9 - oz, GRN);   // sleeve + green cuff
    v.box(4 - ox, -7 - oy, s * 8 - oz, 6 - ox, -2 - oy, s * 9 - oz, skinA);                                                   // upper arm
    v.box(-3 - ox, -8 - oy, s * 7 - oz, 5 - ox, -7 - oy, s * 9 - oz, skinA); v.box(-5 - ox, -8 - oy, s * 6 - oz, -3 - ox, -6 - oy, s * 9 - oz, skinD);   // forearm + fist
  };
  armAt(body, -1, 0, 0, 0); const arm = new Vox(); armAt(arm, 1, 5, 1, 0);                                                    // near arm relative to the shoulder (5, 1, 0)
  return { head, jaw, body, arm };
}

/** Conveyor belt: x0..x1, top surface at y=0, z -3..3. Returns { frame, slats(period) } where slats is periodic in x (period 4). */
export function conveyor(x0, x1, legY = -14) {
  const frame = new Vox(), slats = new Vox();
  for (let x = x0; x <= x1; x++) {
    for (const z of [-4, 4]) { frame.set(x, 0, z, HD.steelL); frame.set(x, -1, z, (Math.floor(x / 2) % 2) ? HD.hazard : P.ink); frame.set(x, -2, z, HD.steelD); }
    for (let z = -3; z <= 3; z++) frame.set(x, -2, z, HD.steelD);
    if (x % 14 === 0 && x < x1 - 3) for (const z of [-4, 4]) frame.box(x, legY, z, x, -3, z, HD.steel);
  }
  for (let y = -2; y <= 0; y++) for (let z = -4; z <= 4; z++) { frame.set(x1 + 1, y, z, HD.steelL); }
  for (let z = -3; z <= 3; z++) frame.set(x1 + 1, 1, z, HD.steelD);
  for (let x = x0 - 8; x <= x1 + 8; x++) for (let z = -3; z <= 3; z++) slats.set(x, 0, z, (((x % 4) + 4) % 4) < 2 ? HD.belt : HD.beltL);
  return { frame, slats };
}

/** Contest table: top at y=0 (x x0..x1, z z0..z1), skirt hanging in front with mustard/ketchup stripes. */
export function table(x0, x1, z0, z1, drop = 13) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const a = Math.floor(x / 2) % 2, b2 = Math.floor(z / 2) % 2; v.set(x, 0, z, a && b2 ? '#f2b81a' : (a || b2) ? '#ffe28a' : '#fff8e6'); }
  for (let x = x0; x <= x1; x++) for (let y = -drop; y <= -1; y++) {
    const band = Math.floor((x - x0) / 3) % 2; const scallop = y === -1;
    v.set(x, y, z1, scallop ? P.ink : (band ? HD.mustard : '#2f8a3a'));
    if (x === x0 || x === x1) for (let z = z0; z < z1; z++) v.set(x, y, z, band ? HD.mustard : '#2f8a3a');
  }
  for (let x = x0; x <= x1; x += 2) v.set(x, -2, z1 + 1, '#ffffff');                                                       // fringe
  return v;
}

/** Ferris wheel (in the xy plane, centred at 0): rim + spokes + glowing bulbs. Returns { wheel, base } Vox. */
export function ferrisWheel(R = 15) {
  const wheel = new Vox(), base = new Vox();
  for (let a = 0; a < 360; a += 1.2) { const t = a * Math.PI / 180; const x = R * Math.cos(t), y = R * Math.sin(t);
    wheel.set(x, y, 0, '#6f68a8'); wheel.set(0.82 * x, 0.82 * y, 0, '#b0508a'); }
  for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2; if (k % 2 === 0) wheel.line([0, 0, 0], [Math.round(R * Math.cos(t)), Math.round(R * Math.sin(t)), 0], '#6f68a8');
    wheel.set(Math.round((R + 1) * Math.cos(t)), Math.round((R + 1) * Math.sin(t)), 0, k % 2 ? '#ffcf5a' : '#ff7aa8', true); }
  for (let a = 0; a < 360; a += 15) { const t = a * Math.PI / 180; wheel.set(0.82 * R * Math.cos(t), 0.82 * R * Math.sin(t), 1, '#ffe9a0', true); }
  wheel.box(-1, -1, -1, 1, 1, 1, '#ffcf5a', true);
  for (const s of [-1, 1]) base.line([0, 0, s * 2], [s * 9, -R - 6, s * 2], '#5a5490'), base.line([0, 0, -s * 2], [s * 9, -R - 6, -s * 2], '#5a5490');
  return { wheel, base };
}

/** Wonder-wheel style gondola. */
export function gondola(color) { const v = new Vox(); v.box(-1, -3, -1, 1, -2, 1, color); v.box(-1, -1, -1, 1, -1, 1, '#2a2540'); v.set(0, 0, 0, '#6f68a8'); v.set(0, -2, 1, '#ffe9a0', true); return v; }

/** Boardwalk deck: planks across x (periodic texture), top at y=0. */
export function boardwalk(x0, x1, z0, z1) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const plank = Math.floor((z - z0) / 2);
    const c = (x + plank * 7) % 11 === 0 ? '#5a3a2a' : (plank % 2 ? '#8a5a3a' : '#9a6a44'); v.set(x, 0, z, hash3(x, 0, z) < 0.08 ? '#7a4e32' : c); v.set(x, -1, z, '#4a2e22'); }
  return v;
}

/** String-light bulb strand from a to b with sag; bulbs glow. */
export function stringLights(v, a, b, sag = 3, colors = ['#ffcf5a', '#ff7aa8', '#5fd4f4', '#9cf07a']) {
  const n = Math.max(Math.abs(b[0] - a[0]), 1);
  for (let i = 0; i <= n; i++) { const k = i / n; const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), z = a[2] + (b[2] - a[2]) * k;
    v.set(x, y, z, '#2a2540'); if (i % 3 === 1) v.set(x, y - 1, z, colors[(i / 3 | 0) % colors.length], true); }
  return v;
}
