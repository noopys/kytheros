// Nov 22 Q2 (Mayflower, 1620) voxel models: the Mayflower (English merchant galleon, high square stern, beakhead,
// spritsail, St George + 1606 Union flags), drop-able square sails, Pilgrims (capotain hats, white falling-band collars,
// coifs), the Plymouth quay, luggage and a muted Tudor waterfront. Builds on the shared kit (read-only).
// All sizes in voxels; x = bow direction (+x), y up, z toward the camera.
import { Vox, rng, hash3 } from './voxel.js';
import { P } from './models.js';

export const MF = {
  hull: '#5a3420', hullD: '#432614', hullL: '#71422a', wale: '#1e1712', ochre: '#e3aa3c', ochreD: '#b98226', ochreL: '#f2c860',
  red: '#c8352b', green: '#2f8a55', blue: '#2b4cae', white: '#fbfaf2', sail: '#f2e6c6', sailD: '#ddca9e', sailE: '#c9b281',
  rope: '#4e3a28', mast: '#9a6a38', mastD: '#6e4624', deck: '#c99a5e', deckD: '#b0844c', lamp: '#ffcf5a',
  black: '#211f2b', blackL: '#302d3c', band: '#4a4658', buckle: '#f2e3a0', skin: '#f0b98a', hair: '#5a3a22', hairL: '#8a5a2e',
  stone: '#8e93aa', stoneL: '#a9aec2', stoneD: '#6a6f86', mortar: '#5a5e74',
  town: '#3a4180', townD: '#2f3570', townL: '#4a52a0', roofT: '#2a2f66',
};

const L = 34, MID = 15;
/** deck surface (top voxel y) along the keel: poop / quarterdeck / waist / forecastle */
export const deckAt = (x) => x <= 4 ? 19 : x <= 10 ? 15 : x <= 25 ? 11 : 14;
/** half-beam at keel position x (square-ish transom at x = 0, fine bow) */
export const halfBeam = (x) => x < MID ? 5.7 * Math.sqrt(Math.max(0, 1 - ((MID - x) / (MID + 3)) ** 4)) : 5.7 * Math.sqrt(Math.max(0, 1 - ((x - MID) / (L - MID + 0.6)) ** 2));
const widthAt = (x, y) => { const hw = halfBeam(x); const f = y <= 9 ? 0.55 + 0.45 * Math.min(1, Math.max(0, (y - 1) / 8)) : 1 - (y - 9) * 0.03; return Math.round(hw * f); };

// mast layout (shared by the hull and the scene's sail rigs)
export const MASTS = {
  fore: { x: 27, foot: 14, top: 36, course: [17, 24, 6], topsail: [27, 32, 4], platform: 25 },
  main: { x: 16, foot: 11, top: 43, course: [15, 25, 7], topsail: [28, 35, 5], platform: 26 },
  mizzen: { x: 6, foot: 15, top: 31 },
};
export const SPRIT = { x: 39, yard: 19, sail: [14, 18, 4] };

/** The Mayflower hull + rig (no square sails: those come from squareSail / furledSail so they can drop). */
export function mayflower() {
  const v = new Vox();
  for (let x = 0; x <= L; x++) {
    const top = deckAt(x); if (halfBeam(x) < 0.6) continue;
    for (let y = 0; y <= top; y++) {
      const w = widthAt(x, y); if (w < 0) continue;
      for (let z = -w; z <= w; z++) {
        const edge = Math.abs(z) === w || x === 0; let c;
        if (y <= 3) c = MF.hullD; else if (y === 4 || y === 8) c = MF.wale; else if (y <= 10) c = (y % 2 ? MF.hull : MF.hullL);
        else if (y === 11 || y === 15 || y === 19) c = MF.ochre; else if (y === 12) c = MF.wale;
        else if (y === 13 || y === 17) { const k = (x + 64) % 4; c = k === 0 ? MF.ochreL : k === 2 ? MF.green : MF.red; }   // painted friezes
        else c = (y % 2 ? MF.hull : MF.hullL);
        if (!edge && y === top) c = (x % 2 ? MF.deck : MF.deckD);
        if (edge && y === top) c = MF.ochreD;
        v.set(x, y, z, c);
      }
    }
    // gunports (few: a merchantman) and lit stern-castle windows
    const w7 = widthAt(x, 9); if (x > 9 && x < 26 && x % 5 === 2) for (const s of [-1, 1]) { v.set(x, 9, s * w7, MF.wale); v.set(x, 10, s * w7, MF.red); }
    const w12 = widthAt(x, 14); if (x >= 1 && x <= 8 && x % 3 === 1) for (const s of [-1, 1]) { v.set(x, 14, s * w12, MF.lamp, true); }
    const w15 = widthAt(x, 18); if (x >= 1 && x <= 3 && x % 2 === 1) for (const s of [-1, 1]) v.set(x, 18, s * w15, MF.lamp, true);
  }
  // waist bulwark (1 high) with an ochre cap; castle balustrades
  for (let x = 11; x <= 25; x++) for (const s of [-1, 1]) { const w = widthAt(x, 12); v.set(x, 12, s * w, x % 3 === 0 ? MF.ochreD : MF.hull); }
  for (let x = 0; x <= 10; x++) for (const s of [-1, 1]) { const top = deckAt(x), w = widthAt(x, top); if (x % 2 === 0) v.set(x, top + 1, s * w, MF.ochreD); }
  for (let x = 26; x <= 31; x++) for (const s of [-1, 1]) { const w = widthAt(x, 14); if (w > 1 && x % 2 === 0) v.set(x, 15, s * w, MF.ochreD); }
  for (let z = -3; z <= 3; z++) { v.set(0, 20, z, z % 2 ? MF.ochreD : MF.ochre); }
  // bulkheads facing the waist: doors + lit windows
  for (const [bx, top] of [[10, 15], [26, 14]]) { const w = widthAt(bx, 12);
    for (let z = -w + 1; z <= w - 1; z++) for (let y = 12; y <= top - 1; y++) v.set(bx, y, z, y === top - 1 ? MF.ochre : MF.hullL);
    v.box(bx, 12, -1, bx, 13, -1, MF.wale); v.set(bx, 13, 2, MF.lamp, true); v.set(bx, 13, -3, MF.lamp, true); }
  // transom: lit gallery windows, the mayflower blossom, big stern lantern
  for (const z of [-2, 0, 2]) { v.set(0, 14, z, MF.lamp, true); v.set(0, 18, z, MF.lamp, true); }
  for (const [dy, dz, c] of [[0, 0, '#ffe066'], [1, 0, '#ffd0e4'], [-1, 0, '#ffd0e4'], [0, 1, '#ffffff'], [0, -1, '#ffffff'], [1, 1, '#ff9ec4'], [-1, -1, '#ff9ec4'], [1, -1, '#ff9ec4'], [-1, 1, '#ff9ec4']]) v.set(-1, 11 + dy, dz, c);
  v.set(-1, 11, 2, MF.green); v.set(-1, 11, -2, MF.green); v.set(-1, 9, 0, MF.green);
  v.box(0, 20, 0, 0, 21, 0, MF.wale); v.box(-1, 21, -1, -1, 23, 1, MF.wale); v.box(-1, 22, 0, -1, 22, 0, MF.lamp, true); v.set(-2, 22, 0, MF.lamp, true); v.set(-1, 24, 0, MF.ochre);
  // beakhead + bowsprit + spritsail yard
  for (let x = L + 1; x <= L + 4; x++) { v.set(x, 10, 0, MF.hull); v.set(x, 11, 0, MF.ochre); if (x < L + 3) v.set(x, 12, 0, MF.hullL); }
  v.set(L + 5, 11, 0, MF.red); v.set(L + 5, 12, 0, MF.ochreL);
  v.line([31, 15, 0], [43, 21, 0], MF.mast);
  // masts, fighting tops, yards
  for (const k of ['fore', 'main']) { const m = MASTS[k];
    v.box(m.x, m.foot, 0, m.x, m.top, 0, MF.mast);
    v.box(m.x - 2, m.platform, -2, m.x + 2, m.platform, 2, MF.mastD); for (let a = -2; a <= 2; a++) for (const s of [-2, 2]) { v.set(m.x + a, m.platform + 1, s, MF.mastD); v.set(m.x + s, m.platform + 1, a, MF.mastD); }
    // shrouds (both sides) to the top, and topmast shrouds
    const d = deckAt(m.x), w = widthAt(m.x, d);
    for (const dx of [-2, 1]) v.line([m.x + dx, d + 1, -w], [m.x, m.platform - 1, -2], MF.rope);   // far-side shrouds only (near ones clutter the deck)
    for (const s of [-1, 1]) v.line([m.x, m.platform + 1, s * 2], [m.x, m.topsail[1], s * 1], MF.rope);
  }
  const mz = MASTS.mizzen; v.box(mz.x, mz.foot, 0, mz.x, mz.top, 0, MF.mast);
  v.line([mz.x + 6, 18, 0], [mz.x - 6, 32, 0], MF.mastD);
  for (let y = 19; y <= 31; y++) { const span = Math.round((y - 19) / 12 * 10); for (let x = mz.x + 5 - span; x <= mz.x + 5 - Math.round((y - 19) / 12 * 1.5); x++) v.set(x, y, 1, (x + y) % 4 ? MF.sail : MF.sailD); }
  // stays: bowsprit -> fore top -> main top -> mizzen top
  v.line([43, 21, 0], [MASTS.fore.x, MASTS.fore.top - 2, 0], MF.rope); v.line([MASTS.fore.x, MASTS.fore.platform, 0], [MASTS.main.x, MASTS.main.top - 3, 0], MF.rope);
  v.line([MASTS.main.x, MASTS.main.platform, 0], [mz.x, mz.top - 1, 0], MF.rope);
  // ensign staff at the stern
  v.box(1, 21, 0, 1, 27, 0, MF.mastD);
  // deck clutter: hatch, capstan, barrels
  v.box(18, 12, -1, 21, 12, 1, MF.hullD); v.box(19, 12, 0, 20, 12, 0, MF.wale);
  v.box(23, 12, -3, 23, 13, -3, MF.mast); v.set(23, 13, -3, MF.mastD);
  return v;
}

/** Yard (spar) along z at the origin, half-length zw + 1. */
export function yard(zw) { const v = new Vox(); for (let z = -zw - 1; z <= zw + 1; z++) v.set(0, 0, z, Math.abs(z) > zw ? MF.mast : MF.mastD); return v; }
/** Square sail hanging from a yard at the origin (rows go down to y = -(rows)), bellied toward +x. */
export function squareSail(rows, zw, seed = 1) {
  const v = new Vox();
  for (let r = 1; r <= rows; r++) for (let z = -zw; z <= zw; z++) {
    const bil = Math.round(1.45 * (1 - (z / (zw + 1)) ** 2) * Math.sin(Math.PI * (r - 0.5) / rows));
    let c = (z + 99) % 3 === 0 ? MF.sailD : MF.sail; if (r === rows) c = MF.sailE; if (r === 2 && Math.abs(z) % 2 === 1) c = MF.sailD;   // seams, reef points, foot
    v.set(bil, -r, z, c);
  }
  return v;
}
/** Sail furled along its yard (a lumpy roll just below it). */
export function furledSail(zw) {
  const v = new Vox(); for (let z = -zw; z <= zw; z++) { v.set(1, -1, z, (z & 1) ? MF.sail : MF.sailD); v.set(0, -1, z, MF.sailD); if (Math.abs(z) % 3 === 1) v.set(1, -1, z, MF.rope); if (Math.abs(z) < zw - 1) v.set(1, -2, z, MF.sailD); } return v;
}

/** Flags, hoist at x = 0, flying toward +x, top row at y = h - 1. kind: 'george' (St George) | 'union' (1606 King's Colours) */
export function flag(kind = 'george') {
  const v = new Vox(); const w = kind === 'union' ? 9 : 8, h = 5;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    let c = MF.white;
    if (kind === 'george') { if (x === 3 || y === 2) c = MF.red; }
    else { const u = x / (w - 1), t = y / (h - 1); c = MF.blue; if (Math.abs(u - t) < 0.14 || Math.abs(u - (1 - t)) < 0.14) c = MF.white;
      if ((x >= 3 && x <= 5 && (y === 1 || y === 3)) || ((x === 2 || x === 6) && y === 2)) c = MF.white; if ((x === 4) || (y === 2 && x >= 0)) c = MF.red; }
    v.set(x, y, 0, c);
  }
  return v;
}

/**
 * A Pilgrim, front facing +z. Returns { body, hat, legs: [Vox, Vox], legH }: legs swing, the hat can be raised in a cheer.
 * kind: 'man' (capotain hat with buckle, falling-band collar) | 'woman' (white coif, collar, apron, long dress)
 */
export function pilgrim({ kind = 'man', coat = MF.black, legC = '#5a5c6a', hat = MF.black, beard = false, hair = MF.hair } = {}) {
  const b = new Vox(); const woman = kind === 'woman';
  if (woman) { b.box(0, 1, 0, 2, 4, 1, coat); b.box(-1, 1, 0, 3, 1, 1, coat); b.box(0, 1, 2, 2, 2, 2, MF.white); b.set(1, 3, 2, MF.white); }
  else { b.box(0, 2, 0, 2, 2, 1, coat === MF.black ? MF.blackL : coat); b.box(0, 3, 0, 2, 4, 1, coat); b.set(1, 3, 1, MF.band); }
  // arms + hands
  b.box(-1, 3, 0, -1, 4, 1, coat); b.box(3, 3, 0, 3, 4, 1, coat); b.set(-1, 2, 1, MF.skin); b.set(3, 2, 1, MF.skin); b.set(-1, 3, 1, MF.white); b.set(3, 3, 1, MF.white);   // white cuffs
  // the iconic wide white falling-band collar over the shoulders + a bib on the chest
  b.box(-1, 5, 0, 3, 5, 1, MF.white); b.box(0, 5, 2, 2, 5, 2, MF.white); b.box(0, 4, 2, 2, 4, 2, MF.white);
  // head (3x3x2), eyes on the face plane, hair at the back
  b.box(0, 6, 0, 2, 8, 1, MF.skin); b.box(0, 6, 0, 2, 8, 0, hair); b.set(0, 7, 1, '#3a2620'); b.set(2, 7, 1, '#3a2620');
  if (beard) { b.box(0, 6, 1, 2, 6, 1, hair); b.set(1, 6, 2, hair); }
  if (woman) { b.box(0, 9, 0, 2, 9, 1, MF.white); b.box(0, 6, -1, 2, 9, -1, MF.white); b.set(0, 8, 1, MF.white); b.set(2, 8, 1, MF.white); b.box(-1, 6, 0, -1, 8, 0, MF.white); b.box(3, 6, 0, 3, 8, 0, MF.white); }
  let h = null; if (!woman) { h = new Vox(); h.box(-1, 9, -1, 3, 9, 2, hat); h.box(0, 10, 0, 2, 12, 1, hat); h.box(0, 10, 0, 2, 10, 1, MF.band); h.set(1, 10, 2, MF.buckle); b.box(0, 9, 0, 2, 9, 1, hair); }
  const legs = woman ? [new Vox().set(0, 0, 0, MF.wale).set(0, 0, 1, MF.wale), new Vox().set(0, 0, 0, MF.wale).set(0, 0, 1, MF.wale)]
    : [0, 1].map(() => { const l = new Vox(); l.set(0, 0, 0, MF.wale); l.set(0, 0, 1, MF.wale); l.set(0, 1, 0, legC); l.set(0, 1, 1, legC); return l; });
  return { body: b, hat: h, legs, legH: woman ? 1 : 2 };
}

/** Plymouth quay: stone wall + flagstone top from x0..x1, z0..z1, top voxel at y = top. Bollards, lantern, luggage. */
export function quay({ x0 = -70, x1 = -4, z0 = 5, z1 = 13, top = 7, bottom = 1 } = {}) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = bottom; y <= top; y++) {
    const face = z === z1 || x === x1 || z === z0; if (!face && y !== top) continue;
    let c = ((x + (y % 2) * 2 + 400) % 4 === 0) ? MF.mortar : (hash3(x, y, z) < 0.3 ? MF.stoneD : MF.stone);
    if (y === top) c = (z === z1 || x === x1) ? MF.stoneL : ((x + z * 3 + 400) % 5 === 0 ? MF.stoneD : (hash3(x, 3, z) < 0.35 ? MF.stoneL : MF.stone));
    if (y <= bottom + 1 && face) c = '#4c5a78';                      // wet, weedy foot
    v.set(x, y, z, c);
  }
  return v;
}
export function bollard() { const v = new Vox(); v.box(0, 0, 0, 1, 2, 1, MF.wale); v.box(-1, 2, -1, 2, 2, 2, '#2a2430'); return v; }
export function chest(c = MF.hullL) { const v = new Vox(); v.box(0, 0, 0, 3, 1, 2, c); v.box(0, 2, 0, 3, 2, 2, MF.hull); v.set(1, 1, 3, MF.ochreL); v.box(0, 1, 0, 0, 1, 2, MF.ochreD); v.box(3, 1, 0, 3, 1, 2, MF.ochreD); return v; }
export function crate() { const v = new Vox(); v.box(0, 0, 0, 2, 2, 2, P.woodL); v.box(0, 1, 0, 2, 1, 2, P.woodD); v.box(1, 0, 0, 1, 2, 2, P.wood); return v; }
export function sack() { const v = new Vox(); v.box(0, 0, 0, 1, 1, 1, '#d8c79a'); v.set(0, 2, 0, '#c4b080'); v.set(1, 2, 1, '#c4b080'); return v; }

/** Muted Tudor waterfront of old Plymouth: jettied half-timbered houses with gables, lit windows, a church tower. Faces +z. */
export function waterfront(seed = 4, n = 9) {
  const v = new Vox(), r = rng(seed); let x = 0;
  for (let i = 0; i < n; i++) {
    if (i === 3) {                                                       // church tower with battlements + spire
      for (let y = 0; y < 24; y++) for (let a = 0; a < 6; a++) for (let z = 0; z < 4; z++) { if (a > 0 && a < 5 && z > 0) continue; v.set(x + a, y, z, (y % 5 === 0) ? MF.townL : MF.town); }
      for (let a = 0; a < 6; a += 2) v.set(x + a, 24, 0, MF.townL);
      for (let k = 0; k < 9; k++) { const s = Math.max(0, 2 - Math.floor(k / 3)); v.box(x + 3 - s - (s ? 0 : 0), 24 + k, 0, x + 2 + s, 24 + k, 1, MF.townD); }
      v.set(x + 2, 15, 0, MF.lamp, true); v.set(x + 3, 15, 0, MF.lamp, true); v.set(x + 2, 8, 0, MF.lamp, true); x += 7; continue;
    }
    const w = 5 + Math.floor(r() * 3), h = 6 + Math.floor(r() * 4), jet = 1;
    for (let a = 0; a < w; a++) for (let y = 0; y < h; y++) { const up = y >= Math.floor(h / 2); const zz = up ? jet : 0;
      const beam = a === 0 || a === w - 1 || y === Math.floor(h / 2) || (up && (a + y) % 3 === 0 && a > 0 && a < w - 1 && r() < 0.5);
      v.set(x + a, y, zz, beam ? MF.townD : MF.town); }
    for (let k = 0; k <= Math.ceil(w / 2); k++) for (let a = k; a < w - k; a++) v.set(x + a, h + k, jet, a === k || a === w - 1 - k ? MF.roofT : MF.townD);   // gable
    for (const [a, y] of [[1, 1], [w - 2, 1], [1, Math.floor(h / 2) + 1], [w - 2, Math.floor(h / 2) + 1], [Math.floor(w / 2), h + 1]]) if (r() < 0.7 && y < h + 2) v.set(x + a, y, (y >= Math.floor(h / 2) ? jet : 0) + 1, MF.lamp, true);
    if (r() < 0.6) v.box(x + w - 2, h + 1, jet, x + w - 2, h + Math.ceil(w / 2) + 1, jet, MF.townD);   // chimney
    x += w;
  }
  return { vox: v, width: x };
}

/** Crescent moon. */
export function moon(r = 5) { const v = new Vox(); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d1 = x * x + y * y, d2 = (x - 2.2) ** 2 + (y - 1.2) ** 2; if (d1 <= r * r && d2 > (r - 0.6) ** 2) v.set(x, y, 0, d1 > (r - 1.2) ** 2 ? '#fff4c8' : '#ffe9a0', true); } return v; }
