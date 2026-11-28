// Kytheros Q5 (Beatles No. 1s) voxel models: tour bus, gold record, the Beatles as affectionate 1964 voxel caricatures
// (mop-tops, grey collarless suits, Beatle boots, violin bass, Rickenbacker, Gretsch, black-pearl kit), night city strip,
// street lamps, music notes. No real logos or text. Sizes in voxels, +x = forward.
import { Vox, rng, hash3 } from './voxel.js';
import { P } from './models.js';

export const Q = {
  navy: '#0b1030', panel: '#1a1f45', edge: '#3a4378', gold: '#ffc21a', goldL: '#ffe07a', goldD: '#c98a0e', pink: '#ff5c8a', pinkD: '#c93a68',
  lav: '#a99bff', lavD: '#6f62c8', cyan: '#5fd4f4', green: '#4cd137', cream: '#fff1d0', ink: '#17122b', tire: '#1c1830', chrome: '#d8dcf0',
  asphalt: '#2b305c', asphaltL: '#343a6a', curb: '#9aa3d6', walk: '#4a5290', walkL: '#56609e', winWarm: '#ffcf6a', winCool: '#9fe6ff', winPink: '#ff8fb4',
};

/** Open-top double-decker tour bus (generic). Bow +x. Returns { vox, len, deckY, wheels:[[x,z]], stackX } */
export function tourBus() {
  const v = new Vox(); const L = 34, Z0 = -4, Z1 = 4;
  const body = (x, y, z) => (y === 6 ? Q.gold : y === 7 ? Q.goldD : Q.pink);
  // chassis + lower deck shell (hollow-ish: walls only)
  v.box(0, 2, Z0, L - 1, 2, Z1, Q.ink);
  for (let x = 0; x < L; x++) for (let y = 3; y <= 10; y++) for (let z = Z0; z <= Z1; z++) {
    const wall = z === Z0 || z === Z1 || x === 0 || x === L - 1 || y === 3; if (!wall) continue;
    let c = body(x, y, z);
    if (y >= 8 && y <= 9 && (z === Z0 || z === Z1) && x > 1 && x < L - 6 && (x % 4) !== 1) c = null;   // window holes
    if (c) v.set(x, y, z, c);
  }
  // lower-deck windows: warm glow panes set back one voxel
  for (let x = 2; x < L - 6; x++) if (x % 4 !== 1) for (let y = 8; y <= 9; y++) for (const z of [Z0, Z1]) v.set(x, y, z + (z < 0 ? 1 : -1), hash3(x, y, z) < 0.15 ? Q.winPink : Q.winWarm, true);
  // cab: windscreen at the front, driver window
  v.box(L - 1, 7, Z0 + 1, L - 1, 9, Z1 - 1, '#7fd0ff', true); v.box(L - 5, 8, Z0, L - 2, 9, Z0, '#7fd0ff'); v.box(L - 5, 8, Z1, L - 2, 9, Z1, '#7fd0ff');
  // headlights + grille + bumper, tail lights
  v.set(L, 4, Z0 + 1, '#fff6c8', true); v.set(L, 4, Z1 - 1, '#fff6c8', true); v.box(L, 3, Z0, L, 3, Z1, Q.chrome); v.box(L - 1, 4, -1, L - 1, 5, 1, Q.chrome);
  v.set(-1, 4, Z0 + 1, '#ff3a3a', true); v.set(-1, 4, Z1 - 1, '#ff3a3a', true); v.box(-1, 3, Z0, -1, 3, Z1, Q.chrome);
  // destination sign (blank glowing strip, no text)
  v.box(L - 1, 10, -2, L - 1, 10, 2, Q.winWarm, true);
  // door
  v.box(L - 8, 4, Z1, L - 7, 9, Z1, Q.pinkD);
  // upper deck floor + low side panels with gold rail
  v.box(0, 11, Z0, L - 1, 11, Z1, '#c99a5e');
  for (let x = 0; x < L; x++) for (const z of [Z0, Z1]) { v.set(x, 12, z, Q.pink); if (x % 3 === 0) v.set(x, 13, z, Q.gold); v.set(x, 14, z, Q.gold); }
  for (let z = Z0; z <= Z1; z++) { v.set(0, 12, z, Q.pink); v.set(0, 14, z, Q.gold); v.set(L - 1, 12, z, Q.pink); v.set(L - 1, 14, z, Q.gold); if (z % 2 === 0) { v.set(0, 13, z, Q.gold); v.set(L - 1, 13, z, Q.gold); } }
  // marquee bulbs along the lower deck's top edge (glow, alternate colours)
  for (let x = 1; x < L - 1; x += 2) v.set(x, 11, Z1 + 1, x % 4 === 1 ? Q.winWarm : Q.winPink, true);
  // wheel arches (dark)
  for (const wx of [5, L - 6]) for (const z of [Z0, Z1]) v.box(wx - 2, 3, z, wx + 2, 4, z, Q.ink);
  // little round speaker cabinets on the front of the top deck
  return { vox: v, len: L, deckY: 12, wheels: [[5, Z1 + 0.6], [5, Z0 - 0.6], [L - 6, Z1 + 0.6], [L - 6, Z0 - 0.6]], stackX: 5 };
}

/** Wheel at fine resolution (mesh at scale 0.5): disc in the xy plane, axle along z, centred at origin. */
export function wheel() {
  const v = new Vox(); const R = 5.4;
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d > R) continue;
    const spoke = d > 1.2 && d < 3.4 && (Math.abs(x) <= 0 || Math.abs(y) <= 0);
    const c = d < 1.3 ? Q.chrome : d < 3.4 ? (spoke ? Q.chrome : '#555a86') : d < 3.9 ? '#9aa0c8' : Q.tire;
    v.set(x, y, 0, c); v.set(x, y, -1, d < 3.9 ? '#3a3e66' : Q.tire); v.set(x, y, -2, Q.tire); }
  return v;
}

/** Gold record (disc in the xz plane, 1 voxel thick, fine resolution: mesh it at scale ~0.5). Gold grooves + pink label. */
export function goldRecord(R = 7.4) {
  const v = new Vox();
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z); if (d > R) continue;
    let c = d < 0.8 ? Q.ink : d < 2.6 ? (d < 1.8 ? Q.pink : Q.pinkD) : (Math.round(d * 1.3) % 2 ? '#f2a900' : '#c97f00'); if (d > R - 0.9) c = '#ffc21a'; v.set(x, 0, z, c); }
  return v;
}

/** A Beatle, 1964 (faces +z): mop-top that covers the brow and ears, grey collarless suit, white shirt, thin black tie,
 *  Cuban-heel Beatle boots. who: 'john' | 'paul' | 'george' | 'ringo' tweaks hair colour/shape, brows and nose. ~3x11 voxels. */
export function beatle(who = 'john') {
  const v = new Vox(); const skin = P.skin, suit = '#9aa0bc', suitD = '#6f7594', boot = '#17122b';
  const hair = { john: '#4a2c18', paul: '#2a1a10', george: '#2a1a10', ringo: '#2e2018' }[who];
  v.box(0, 0, 0, 0, 0, 2, boot); v.box(2, 0, 0, 2, 0, 2, boot);                                                            // boots
  v.box(0, 1, 0, 0, 2, 1, suitD); v.box(2, 1, 0, 2, 2, 1, suitD); v.box(1, 2, 0, 1, 2, 1, suitD);                           // trousers
  v.box(0, 3, 0, 2, 5, 1, suit); v.box(1, 3, 1, 1, 5, 1, '#f6f6f2'); v.box(1, 3, 1, 1, 4, 1, boot);                         // collarless jacket, shirt, thin tie
  v.set(0, 5, 1, suitD); v.set(2, 5, 1, suitD);                                                                             // round collarless neckline trim
  v.box(-1, 4, 0, -1, 5, 1, suit); v.box(3, 4, 0, 3, 5, 1, suit); v.set(-1, 3, 1, skin); v.set(3, 3, 1, skin);                // arms + hands
  if (who === 'ringo') { v.set(-1, 3, 2, P.gold); v.set(3, 3, 2, P.gold); }                                                // Ringo's rings
  // big caricature head (5w x 5h) so the face reads at phone size: eyes with skin between, smile, brows
  v.box(-1, 6, -1, 3, 10, 1, skin); v.set(1, 5, 0, skin);
  v.set(0, 8, 1, '#17122b'); v.set(2, 8, 1, '#17122b'); v.box(0, 6, 1, 2, 6, 1, '#c4705a'); v.set(1, 7, 1, '#e8a87c');      // eyes, smile, nose
  if (who === 'ringo') { v.set(1, 7, 2, '#e0a07a'); v.set(1, 8, 2, '#e0a07a'); }                                             // the famous nose
  if (who === 'paul') { v.set(0, 9, 1, '#3a2416'); v.set(2, 9, 1, '#3a2416'); }                                             // arched brows
  if (who === 'george') { v.set(-1, 9, 1, hair); v.set(3, 9, 1, hair); }                                                   // heavy brows
  // mop-top: dome over the head, heavy fringe down to the brows, over the ears, long at the back
  v.box(-2, 11, -2, 4, 11, 2, hair); v.box(-1, 12, -2, 3, 12, 1, hair);
  v.box(-2, 7, -2, -2, 11, 1, hair); v.box(4, 7, -2, 4, 11, 1, hair); v.box(-1, 6, -2, 3, 11, -2, hair);
  v.box(-1, 10, 2, 3, 10, 2, hair); v.set(-2, 10, 2, hair); v.set(4, 10, 2, hair);
  if (who === 'john') { v.set(3, 9, 2, hair); v.set(4, 9, 2, hair); }                                                     // fringe swept lower on one side
  if (who === 'george') { v.box(-2, 6, -1, -2, 6, 1, hair); v.box(4, 6, -1, 4, 6, 1, hair); }                              // fuller sides
  return v;
}
export const musician = beatle;

/** Guitars (xy plane, body at origin, neck toward +x; mirror with scale.x = -1 for a left-hander).
 *  kind: 'ricky' (black/white small-body), 'gretsch' (orange-brown hollow body), 'violin' (sunburst violin bass). */
export function guitar({ kind = 'ricky' } = {}) {
  const v = new Vox();
  if (kind === 'violin') {
    const sb = (x, y) => (Math.abs(x) + Math.abs(y) > 2 ? '#5a2a10' : '#c8782a');
    for (const [x, y] of [[-1, -2], [0, -2], [1, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]])
      v.set(y * 0.9, x, 0, sb(y, x));                                                         // violin outline lying along x (waist in the middle)
    v.set(0, 0, 1, '#17122b'); v.set(1, 0, 1, '#f6f6f2');
    for (let i = 3; i <= 9; i++) v.set(i, 0.25 * (i - 3), 0, '#3a2416'); v.set(10, 1.5, 0, '#5a2a10'); v.set(10, 2.5, 0, '#5a2a10');
    return v;
  }
  const body = kind === 'gretsch' ? '#b8541c' : '#1c1a28', guard = kind === 'gretsch' ? '#e8b060' : '#f6f6f2';
  v.box(-1, -1, 0, 1, 1, 0, body); v.set(-2, 0, 0, body); v.set(-2, -1, 0, body); v.set(2, -1, 0, body); v.set(0, -2, 0, body); v.set(-1, -2, 0, body);
  if (kind === 'gretsch') { v.box(-2, 1, 0, 0, 2, 0, body); v.set(-1, 0, 1, '#17122b'); }
  v.set(0, 0, 1, guard); v.set(1, -1, 1, guard); v.set(1, 0, 1, '#d8dcf0');
  for (let i = 2; i <= 7; i++) v.set(i, 0.6 + (i - 1) * 0.4, 0, kind === 'gretsch' ? '#3a2416' : '#c48a58'); v.set(8, 3.6, 0, '#17122b'); v.set(8, 4.6, 0, '#17122b');
  return v;
}

/** Drum kit seen side-on: kick drum (axis along z, faces camera), snare, tom, two cymbals, stool. Origin = floor centre. */
export function drumKit() {
  const v = new Vox();
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 6; y++) { const d = Math.hypot(x, y - 3); if (d > 3.2) continue;
    const pearl = ((x * 7 + y * 3) & 3) ? '#2a2838' : '#4a4860'; v.set(x, y, 2, d > 2.4 ? pearl : '#f6f6f2'); v.set(x, y, 1, d > 2.4 ? pearl : '#f6f6f2'); v.set(x, y, 0, pearl); }  // kick: black oyster pearl shell, plain white head (no logo)
  v.box(4, 0, 0, 4, 4, 0, Q.chrome); v.box(3, 5, -1, 5, 5, 1, Q.chrome); v.box(3, 6, -1, 5, 6, 1, '#f6f6f2');               // snare
  v.box(-2, 7, 0, 0, 8, 1, '#2a2838'); v.set(-1, 9, 0, Q.chrome);                                                          // rack tom
  v.box(6, 0, -1, 6, 8, -1, Q.chrome); v.box(4, 9, -2, 8, 9, 0, Q.gold); v.set(6, 10, -1, Q.goldD);                      // crash
  v.box(-5, 0, -1, -5, 7, -1, Q.chrome); v.box(-7, 8, -2, -3, 8, 0, Q.gold);                                             // ride
  return v;
}

/** Mic on a stand, origin = floor. */
export function micStand() { const v = new Vox(); v.box(-1, 0, 0, 1, 0, 0, Q.ink); v.box(0, 1, 0, 0, 6, 0, Q.chrome); v.set(1, 7, 0, Q.chrome); v.set(2, 7, 0, Q.ink); v.set(2, 8, 0, '#5b5f86'); return v; }

/** Amp cabinet. */
export function amp() { const v = new Vox(); v.box(0, 0, 0, 3, 3, 2, Q.ink); v.box(1, 1, 3, 2, 2, 3, '#3a3a5a'); v.box(0, 3, 0, 3, 3, 2, '#2a2648'); v.set(3, 3, 3, Q.gold, true); return v; }

/** Eighth note (glowing). */
export function note(color = Q.lav) { const v = new Vox(); v.box(0, 0, 0, 1, 1, 0, color, true); v.box(2, 1, 0, 2, 5, 0, color, true); v.set(3, 5, 0, color, true); v.set(4, 4, 0, color, true); return v; }

/** Street lamp. */
export function streetLamp() { const v = new Vox(); v.box(0, 0, 0, 0, 15, 0, '#2a2f55'); v.box(0, 15, 0, 3, 15, 0, '#2a2f55'); v.box(2, 14, -1, 4, 14, 1, '#2a2f55'); v.box(2, 13, -1, 4, 13, 1, '#ffe7a8', true); return v; }

/**
 * Periodic night-city strip: x in [x0, x1), period P (so it can wrap while scrolling). Buildings with lit windows
 * (glow), rooftop water towers and antennae, a few neon signs (abstract shapes only). depth = voxels.
 */
export function cityStrip({ x0, x1, period, seed = 1, hMin = 10, hMax = 26, depth = 3, wall = ['#262c5e', '#2d3468', '#1f2552', '#33306a'], lit = 0.45, far = false }) {
  const v = new Vox(); const md = (x) => ((x % period) + period) % period;
  // building layout in one period
  const r = rng(seed); const bs = []; let x = 0; while (x < period) { const w = 6 + Math.floor(r() * 7); bs.push({ s: x, w: Math.min(w, period - x), h: hMin + Math.floor(r() * (hMax - hMin)), c: wall[Math.floor(r() * wall.length)], k: Math.floor(r() * 100) }); x += w + (r() < 0.3 ? 1 : 0); }
  for (let X = x0; X < x1; X++) { const m = md(X); const b = bs.find(b => m >= b.s && m < b.s + b.w); if (!b) continue; const lx = m - b.s;
    for (let y = 0; y <= b.h; y++) for (let z = -depth + 1; z <= 0; z++) {
      let c = b.c, glow = false;
      if (y === b.h) c = far ? b.c : '#3d4690';
      if (z === 0 && !far && lx > 0 && lx < b.w - 1 && y > 1 && y < b.h - 1 && (y % 3) !== 0 && (lx % 2) === 1) {
        const hh = hash3(m, y, b.k); if (hh < lit) { c = hh < lit * 0.12 ? Q.winCool : hh < lit * 0.2 ? Q.winPink : Q.winWarm; glow = true; } else c = '#161a3e'; }
      if (z === 0 && far && (y % 2) === 0 && (lx % 2) === 0 && y > 1 && y < b.h - 1 && hash3(m, y, b.k) < lit * 0.6) { c = '#7a78c8'; glow = true; }
      v.set(X, y, z, c, glow);
    }
    if (!far && b.k % 3 === 0 && lx === 2) { v.box(X, b.h + 1, -1, X, b.h + 4, -1, '#3d4690'); }                                         // antenna
    if (!far && b.k % 3 === 0 && lx === 2) v.set(X, b.h + 5, -1, '#ff4a6a', true);
    if (!far && b.k % 4 === 1 && lx >= 2 && lx <= 4) { v.box(X, b.h + 1, -2, X, b.h + 4, -1, '#6a4a3a'); if (lx === 3) v.set(X, b.h + 5, -1, '#6a4a3a'); }   // water tower
    if (!far && b.k % 5 === 2 && b.w >= 8 && lx >= 1 && lx <= 7) for (let y = 3; y <= 9; y++) { const d = Math.hypot(lx - 4, y - 6); if (d > 2.4 && d < 3.5) v.set(X, y, 1, b.k & 1 ? Q.pink : Q.cyan, true); else if (d < 0.8) v.set(X, y, 1, Q.gold, true); }   // neon record sign (ring + dot)
  }
  return v;
}
