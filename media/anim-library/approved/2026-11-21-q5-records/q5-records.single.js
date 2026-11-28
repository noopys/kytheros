// Kytheros Daily #12 Q5 answer animation: "Hit Parade". The Beatles (1964 voxel caricatures: mop-tops, grey collarless suits) play on the open top deck of a
// tour bus cruising left->right through a night city (the city scrolls behind it). Every No. 1 is a gold record that
// flies in from ahead and lands on the trophy stack at the back of the bus; the count ticks up from 0 and the bus brakes
// to a stop exactly on the player's guess, the band jumps, the stack settles. Never shows or hints at the answer.
// createScene({ canvas, W, H, from, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
// lite: true (phones / low-end) drops GTAO + MSAA, halves the shadow map and runs bloom at a lower resolution.
// Self-contained: imports only three, three/examples, ./voxel.js and ./models.js (Q5 models are inlined below).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, mesh, hash3, rng } from './voxel.js';
import { P } from './models.js';

// ======== Q5 voxel models ========
// Kytheros Q5 (Beatles No. 1s) voxel models: tour bus, gold record, the Beatles as affectionate 1964 voxel caricatures
// (mop-tops, grey collarless suits, Beatle boots, violin bass, Rickenbacker, Gretsch, black-pearl kit), night city strip,
// street lamps, music notes. No real logos or text. Sizes in voxels, +x = forward.

const Q = {
  navy: '#0b1030', panel: '#1a1f45', edge: '#3a4378', gold: '#ffc21a', goldL: '#ffe07a', goldD: '#c98a0e', pink: '#ff5c8a', pinkD: '#c93a68',
  lav: '#a99bff', lavD: '#6f62c8', cyan: '#5fd4f4', green: '#4cd137', cream: '#fff1d0', ink: '#17122b', tire: '#1c1830', chrome: '#d8dcf0',
  asphalt: '#2b305c', asphaltL: '#343a6a', curb: '#9aa3d6', walk: '#4a5290', walkL: '#56609e', winWarm: '#ffcf6a', winCool: '#9fe6ff', winPink: '#ff8fb4',
};

/** Open-top double-decker tour bus (generic). Bow +x. Returns { vox, len, deckY, wheels:[[x,z]], stackX } */
function tourBus() {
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
function wheel() {
  const v = new Vox(); const R = 5.4;
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d > R) continue;
    const spoke = d > 1.2 && d < 3.4 && (Math.abs(x) <= 0 || Math.abs(y) <= 0);
    const c = d < 1.3 ? Q.chrome : d < 3.4 ? (spoke ? Q.chrome : '#555a86') : d < 3.9 ? '#9aa0c8' : Q.tire;
    v.set(x, y, 0, c); v.set(x, y, -1, d < 3.9 ? '#3a3e66' : Q.tire); v.set(x, y, -2, Q.tire); }
  return v;
}

/** Gold record (disc in the xz plane, 1 voxel thick, fine resolution: mesh it at scale ~0.5). Gold grooves + pink label. */
function goldRecord(R = 7.4) {
  const v = new Vox();
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z); if (d > R) continue;
    let c = d < 0.8 ? Q.ink : d < 2.6 ? (d < 1.8 ? Q.pink : Q.pinkD) : (Math.round(d * 1.3) % 2 ? '#f2a900' : '#c97f00'); if (d > R - 0.9) c = '#ffc21a'; v.set(x, 0, z, c); }
  return v;
}

/** A Beatle, 1964 (faces +z): mop-top that covers the brow and ears, grey collarless suit, white shirt, thin black tie,
 *  Cuban-heel Beatle boots. who: 'john' | 'paul' | 'george' | 'ringo' tweaks hair colour/shape, brows and nose. ~3x11 voxels. */
function beatle(who = 'john') {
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
const musician = beatle;

/** Guitars (xy plane, body at origin, neck toward +x; mirror with scale.x = -1 for a left-hander).
 *  kind: 'ricky' (black/white small-body), 'gretsch' (orange-brown hollow body), 'violin' (sunburst violin bass). */
function guitar({ kind = 'ricky' } = {}) {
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
function drumKit() {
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
function micStand() { const v = new Vox(); v.box(-1, 0, 0, 1, 0, 0, Q.ink); v.box(0, 1, 0, 0, 6, 0, Q.chrome); v.set(1, 7, 0, Q.chrome); v.set(2, 7, 0, Q.ink); v.set(2, 8, 0, '#5b5f86'); return v; }

/** Amp cabinet. */
function amp() { const v = new Vox(); v.box(0, 0, 0, 3, 3, 2, Q.ink); v.box(1, 1, 3, 2, 2, 3, '#3a3a5a'); v.box(0, 3, 0, 3, 3, 2, '#2a2648'); v.set(3, 3, 3, Q.gold, true); return v; }

/** Eighth note (glowing). */
function note(color = Q.lav) { const v = new Vox(); v.box(0, 0, 0, 1, 1, 0, color, true); v.box(2, 1, 0, 2, 5, 0, color, true); v.set(3, 5, 0, color, true); v.set(4, 4, 0, color, true); return v; }

/** Street lamp. */
function streetLamp() { const v = new Vox(); v.box(0, 0, 0, 0, 15, 0, '#2a2f55'); v.box(0, 15, 0, 3, 15, 0, '#2a2f55'); v.box(2, 14, -1, 4, 14, 1, '#2a2f55'); v.box(2, 13, -1, 4, 13, 1, '#ffe7a8', true); return v; }

/**
 * Periodic night-city strip: x in [x0, x1), period P (so it can wrap while scrolling). Buildings with lit windows
 * (glow), rooftop water towers and antennae, a few neon signs (abstract shapes only). depth = voxels.
 */
function cityStrip({ x0, x1, period, seed = 1, hMin = 10, hMax = 26, depth = 3, wall = ['#262c5e', '#2d3468', '#1f2552', '#33306a'], lit = 0.45, far = false }) {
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

// ======== scene ========
const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'NO.1 HITS';                                       // count label (the question's unit "No. 1s")
const PCOUNT = 3.0; const ease = (k) => 1 - (1 - k) ** PCOUNT; const easeInv = (e) => 1 - (1 - e) ** (1 / PCOUNT);
const prog = (t) => ease(seg(t, TL.c0, TL.c1));
const speedN = (t) => (t < TL.c0 || t > TL.c1) ? 0 : (1 - seg(t, TL.c0, TL.c1)) ** (PCOUNT - 1);
const md = (x, p) => ((x % p) + p) % p;

export function createRecordsScene({ canvas, W, H, from = 0, to = 9, lite = false, ao = !lite }) {
  to = Math.max(0, Math.round(to));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const SCROLL = 96; const scroll = (t) => SCROLL * prog(t);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1.7, 1.7, 1.7) });   // HDR > 1 so only glow voxels bloom
  const solidMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const obj = (v, o = {}) => toObject(v, o, { glow: glowMat, solid: solidMat() });

  // ---------- street: periodic road slab ----------
  const PR = 40, RX0 = -64, RX1 = 64;
  const R = new Vox();
  for (let x = RX0; x <= RX1; x++) { const m = md(x, PR);
    for (let z = -10; z <= 10; z++) {
      if (z >= -5 && z <= 6) { R.set(x, -1, z, (z === 0 || z === 1) && (m % 8) < 4 ? Q.gold : hash3(m, 1, z) < 0.12 ? Q.asphaltL : Q.asphalt); R.set(x, -2, z, '#232850'); }
      else { const top = (z === -6 || z === 7) ? Q.curb : ((m % 4 === 0) ? '#424a86' : (z + m) % 2 ? Q.walk : Q.walkL); R.set(x, 0, z, top); R.set(x, -1, z, '#3a4378'); R.set(x, -2, z, '#2a3160'); }
    }
  }
  const street = new THREE.Group(); scene.add(street); street.add(obj(R, { jitter: 0.04 }));
  // street lamps on the back pavement (scroll with the street)
  const lampV = streetLamp(); for (let x = -60; x <= 64; x += 20) { const l = obj(lampV, { jitter: 0.03 }); l.position.set(x, 1, -8.5); street.add(l); }

  // ---------- night city, two parallax layers ----------
  const nearP = 72, farP = 90;
  const near = obj(cityStrip({ x0: -80, x1: 110, period: nearP, seed: 7, hMin: 6, hMax: 14, depth: 3 }), { jitter: 0.05 }); near.position.set(0, 1, -15); scene.add(near);
  const far = obj(cityStrip({ x0: -100, x1: 130, period: farP, seed: 3, hMin: 9, hMax: 19, depth: 2, wall: ['#1b2050', '#20265a', '#191d48'], lit: 0.5, far: true }), { jitter: 0.03 }); far.position.set(0, 1, -26); scene.add(far);
  [near, far].forEach(g => g.children.forEach(m => { m.castShadow = false; }));

  // ---------- the bus + band ----------
  const SC = 0.8, BUS = tourBus(); const busG = new THREE.Group(); scene.add(busG);
  busG.add(obj(BUS.vox, { jitter: 0.04 }));
  busG.scale.setScalar(SC); busG.rotation.order = 'YXZ'; const ROT = -0.2; busG.rotation.y = ROT;
  const BX = -1.5 - 17 * SC * Math.cos(ROT), BY = -0.1;
  const wheels = BUS.wheels.map(([x, z]) => { const w = obj(wheel(), { jitter: 0.03, scale: 0.5 }); if (z < 0) w.rotation.y = Math.PI; w.position.set(x, 2.7, z); busG.add(w); return w; });
  const DECK = 12;
  // trophy plinth at the back of the top deck
  const plinth = new Vox(); plinth.box(1, 0, -3, 8, 1, 3, Q.ink); plinth.box(2, 2, -2, 7, 2, 2, Q.gold);
  for (let x = 1; x <= 8; x += 2) plinth.set(x, 1, 4, Q.winWarm, true);
  const plG = obj(plinth, { jitter: 0.03 }); plG.position.set(0, DECK, 0); busG.add(plG);
  const STACK = new THREE.Vector3(4.6, DECK + 3.3, 0);                     // local base of the record stack
  const band = [];
  const addM = (v, x, y, z, ry = 0) => { const g = obj(v, { jitter: 0.04 }); g.position.set(x, y, z); g.rotation.y = ry; busG.add(g); return g; };
    const MS = 1.2;                                                       // musicians a touch larger than life so they read on a phone
  const player = (who, x, y, z, ry, inst, lefty = false) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(MS); busG.add(g);
    const body = obj(beatle(who), { jitter: 0.04 }); body.position.set(-1, 0, -0.5); g.add(body);
    let ins = null; if (inst) { ins = obj(inst, { jitter: 0.03 }); ins.position.set(lefty ? -0.3 : 0.3, 2.6, 1.6); if (lefty) ins.scale.x = -1; g.add(ins); }
    return { g, ins }; };
  const kit = addM(drumKit(), 13, DECK, -0.8);
  const dr = player('ringo', 12.5, DECK + 1, -3.3, 0); band.push({ g: dr.g, y0: DECK + 1, ph: 0.0, kind: 'drums' });
  const riser = new Vox(); riser.box(-3, 0, -2, 3, 0, 1, Q.edge); addM(riser, 12.5, DECK, -3.3);
  const stageV = new Vox(); stageV.box(16, 0, -3, 33, 1, 3, Q.edge); for (let x = 16; x <= 33; x++) stageV.set(x, 1, 3, x % 2 ? Q.gold : Q.goldD); addM(stageV, 0, DECK, 0);   // low stage so the suits show over the rail
  const SY = DECK + 2;
  const ba = player('paul', 19, SY, 0.8, -0.12, guitar({ kind: 'violin' }), true); band.push({ g: ba.g, y0: SY, ph: 0.5, kind: 'bass' });
  const gt = player('george', 25, SY, 0.8, 0.1, guitar({ kind: 'gretsch' })); band.push({ g: gt.g, y0: SY, ph: 0.25, kind: 'gtr' });
  const si = player('john', 30.8, SY, 0.6, 0.2, guitar({ kind: 'ricky' })); band.push({ g: si.g, y0: SY, ph: 0.75, kind: 'vox' });
  addM(micStand(), 33.2, SY, 2.2);
  const gtrG = gt.ins, bassG = ba.ins;
  const crash = kit; // whole kit shimmies on the beat

  // ---------- gold records ----------
  const pmrem = new THREE.PMREMGenerator(renderer); const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const recGeo = mesh(goldRecord(7.4), { jitter: 0.03, scale: 0.5 }).solid;
  const recMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.38, envMap: env, envMapIntensity: 0.7 });
  const NMAX = 22; const N = Math.min(to, NMAX);
  const THK = 0.62;
  const recs = []; const RR = rng(5);
  for (let i = 0; i < N; i++) {
    const e = (i + 1) / N; const tl = TL.c0 + easeInv(e) * (TL.c1 - TL.c0) - 0.004;   // lands as the count reaches its value
    const fd = 0.38 + RR() * 0.08;
    const m = new THREE.Mesh(recGeo, recMat); m.castShadow = true; m.receiveShadow = true; m.visible = false; busG.add(m);
    recs.push({ i, tl, ts: tl - fd, m, p0: new THREE.Vector3(44 + RR() * 10, 30 + RR() * 10, -2 + RR() * 4), arc: 3 + RR() * 5, spin: 8 + RR() * 8, wob: RR() * 6, jx: (RR() - 0.5) * 0.5, jz: (RR() - 0.5) * 0.5, ry: RR() * 6 });
  }
  // ---------- notes, sparkles, exhaust ----------
  const noteGeos = [Q.lav, Q.pink, Q.cyan, Q.gold].map(c => mesh(note(c), { center: [2, 2.5, 0] }).glow);
  const notes = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(noteGeos[i % 4], glowMat); m.visible = false; scene.add(m); return m; });
  const MAXI = 900; const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.6), toneMapped: false });
  const spark = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), sparkMat, MAXI); spark.frustumCulled = false; scene.add(spark);
  const puffMat = new THREE.MeshStandardMaterial({ color: '#8f97c8', roughness: 1, transparent: true, opacity: 0.7 });
  const puff = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), puffMat, 60); puff.frustumCulled = false; scene.add(puff);
  const dummy = new THREE.Object3D(); let ni = 0;
  const put = (x, y, z, s) => { if (ni >= MAXI || s <= 0.04) return; dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); spark.setMatrixAt(ni++, dummy.matrix); };
  // headlight beam: additive quad on the road ahead
  const beamG = new THREE.BufferGeometry(); beamG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1.5, 0, 0, 1.5, 16, 0, -5, 16, 0, 5], 3)); beamG.setIndex([0, 1, 2, 1, 3, 2]);
  const beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(beam);

  // ---------- lights + camera ----------
  scene.add(new THREE.HemisphereLight('#c9c4ff', '#2a2050', 1.35));
  const key = new THREE.DirectionalLight('#fff0d8', 2.7); key.position.set(-25, 60, 55); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 240 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.05; key.shadow.radius = 3; scene.add(key);
  const rim = new THREE.DirectionalLight('#ff8fb4', 0.9); rim.position.set(50, 25, -30); scene.add(rim);
  const fill = new THREE.DirectionalLight('#a99bff', 0.6); fill.position.set(60, 20, 40); scene.add(fill);
  const half = 22.5, aspect = W / H; const cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 1, 800);
  const target = new THREE.Vector3(1.0, 11.2, 0); cam.position.copy(target).addScaledVector(new THREE.Vector3(0, 0.3, 1).normalize(), 300); cam.lookAt(target); cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gtao = null; if (ao) { gtao = new GTAOPass(scene, cam, W, H); gtao.updateGtaoMaterial({ radius: 2.0, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 }); gtao.blendIntensity = 0.65; composer.addPass(gtao); }
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / (lite ? 4 : 2), H / (lite ? 4 : 2)), 0.55, 0.45, 1.0); composer.addPass(bloom);
  // keep the canvas transparent: bloom adds light (rgb) but never alpha, so glows spill additively over the site's sky
  Object.assign(bloom.blendMaterial, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  composer.addPass(new OutputPass());

  const BEAT = 0.42; const v3 = new THREE.Vector3();
  function update(t) {
    const sc = scroll(t), sp = speedN(t);
    street.position.x = -md(sc, PR);
    near.position.x = -md(sc * 0.45, nearP); far.position.x = -md(sc * 0.2, farP);
    // bus: road rumble while moving, brake dip + damped settle on the stop
    const ts = t - TL.c1; const settle = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 12) : 0;
    const brake = Math.exp(-(((t - TL.c1 + 0.12) / 0.16) ** 2));                // nose dips just as it stops
    busG.position.set(BX + 0.5 * settle, BY + 0.12 * Math.abs(Math.sin(t * 19)) * sp, 0);
    busG.rotation.z = -0.045 * brake - 0.03 * settle + 0.008 * Math.sin(t * 13) * sp;
    wheels.forEach(w => { w.rotation.z = -sc / (2.8 * SC); });
    beam.position.set(BX + 34.5 * SC * Math.cos(ROT), 0.0, -34.5 * SC * Math.sin(ROT)); beam.rotation.y = ROT;
    // band: groove on the beat while moving, one big jump when the bus stops
    const play = t < TL.c1 + 0.05 ? 1 : Math.max(0, 1 - (t - TL.c1) * 3);
    const jt = t - (TL.c1 + 0.04); const jump = jt > 0 && jt < 0.42 ? 4.5 * (jt / 0.42) * (1 - jt / 0.42) * 4 * 0.55 : 0;
    for (const b of band) { const ph = ((t / BEAT + b.ph) % 1); const bob = Math.abs(Math.sin(Math.PI * ph)) * 0.6 * play;
      b.g.position.y = b.y0 + bob + (b.kind === 'drums' ? jump * 0.4 : jump); b.g.rotation.z = (b.kind === 'vox' ? 0.06 * Math.sin(t * 7.3) : 0) * play; }
    gtrG.rotation.z = -0.1 + 0.12 * Math.sin(t * 15) * play + (jt > 0 ? 0.5 * Math.min(1, jt * 5) * Math.exp(-Math.max(0, jt - 0.4) * 2) : 0);
    bassG.rotation.z = 0.1 + 0.08 * Math.sin(t * 11) * play;
    crash.rotation.z = 0.02 * Math.sin(t * 30) * play;
    busG.updateMatrixWorld(true);
    // records
    ni = 0; let landed = 0, lastLand = -9;
    for (const r of recs) { const { m } = r;
      if (t < r.ts) { m.visible = false; continue; }
      const top = STACK.y + r.i * THK; const tx = STACK.x + r.jx, tz = STACK.z + r.jz;
      if (t < r.tl) { const k = (t - r.ts) / (r.tl - r.ts); const ke = 1 - (1 - k) ** 2;
        m.visible = true; m.position.set(r.p0.x + (tx - r.p0.x) * ke, r.p0.y + (top - r.p0.y) * k * k + r.arc * Math.sin(Math.PI * k) * 0.0, r.p0.z + (tz - r.p0.z) * ke);
        const wob = (1 - k) * 0.9; m.rotation.set(wob * Math.sin(r.wob + k * 9), (1 - k) * r.spin, wob * Math.cos(r.wob + k * 7)); m.scale.set(1, 1, 1);
        v3.copy(m.position).applyMatrix4(busG.matrixWorld);
        for (let j = 1; j <= 5; j++) { const kk = Math.max(0, k - j * 0.05); const px = r.p0.x + (tx - r.p0.x) * (1 - (1 - kk) ** 2), py = r.p0.y + (top - r.p0.y) * kk * kk, pz = r.p0.z + (tz - r.p0.z) * (1 - (1 - kk) ** 2);
          const w = new THREE.Vector3(px, py, pz).applyMatrix4(busG.matrixWorld); put(w.x + (hash3(r.i, j, 1) - 0.5), w.y + (hash3(r.i, j, 2) - 0.5), w.z, 0.7 * (1 - j / 6)); }
        continue; }
      landed++; lastLand = Math.max(lastLand, r.tl);
      const a = t - r.tl; const sq = a < 0.25 ? 1 - 0.35 * Math.exp(-a * 14) * Math.cos(a * 30) : 1;
      m.visible = true; m.position.set(tx, top, tz); m.rotation.set(0, 0, 0); m.scale.set(1 + (1 - sq) * 0.3, sq, 1 + (1 - sq) * 0.3);
      if (a < 0.45) { const c = new THREE.Vector3(tx, top + 0.5, tz).applyMatrix4(busG.matrixWorld);       // sparkle burst on landing
        for (let j = 0; j < 12; j++) { const th = j / 12 * Math.PI * 2 + r.i, rr = 2.6 + a * 13, up = 6 * a - 14 * a * a; put(c.x + Math.cos(th) * rr, c.y + up + hash3(r.i, j, 4) * 1.5, c.z + Math.sin(th) * rr * 0.6, 0.9 * (1 - a / 0.45)); } }
    }
    // notes rising from the band, swept back by the wind of travel
    notes.forEach((m, i) => { const per = 0.9, off = i * per / notes.length; const a = md(t - off, per) / per; const born = t - a * per;
      if (born < 0.05 || born > TL.c1 + 0.2) { m.visible = false; return; }
      const src = band[i % 4]; v3.set(src.g.position.x, src.y0 + 11, 1).applyMatrix4(busG.matrixWorld);
      const vsp = speedN(born); m.visible = true; m.position.set(v3.x - a * (4 + 10 * vsp) + Math.sin(a * 9 + i) * 0.6, v3.y + a * 7, v3.z + 1);
      m.scale.setScalar(0.42 * Math.sin(Math.PI * Math.min(1, a * 1.25))); m.rotation.z = 0.25 * Math.sin(a * 6 + i); });
    for (let i = ni; i < MAXI; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); spark.setMatrixAt(i, dummy.matrix); }
    spark.instanceMatrix.needsUpdate = true;
    // exhaust puffs out of the back while moving
    const ex = new THREE.Vector3(-1.2, 3.2, -3).applyMatrix4(busG.matrixWorld); let pi = 0;
    for (let k = 0; k < 60; k++) { const s0 = t - k * 0.03; const age = k * 0.03; if (s0 < 0) break; const v0 = speedN(s0) * (s0 < TL.c1 ? 1 : 0); const life = 0.7;
      if (age > life || v0 < 0.05 || hash3(k + Math.floor(t / 0.03), 3, 1) < 0.4) continue; const drift = sc - scroll(s0);
      dummy.position.set(ex.x - drift - age * 2, ex.y + age * 3, ex.z + Math.sin(k) * 0.5); dummy.scale.setScalar((0.5 + age * 2.2) * (1 - age / life) * (0.6 + 0.4 * v0)); dummy.updateMatrix(); puff.setMatrixAt(pi++, dummy.matrix); }
    for (let i = pi; i < 60; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); puff.setMatrixAt(i, dummy.matrix); } puff.instanceMatrix.needsUpdate = true;
    const count = Math.round(from + (to - from) * prog(t));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D), landed };
  }
  let deg = 0;
  return { D: TL.D, update, render: () => composer.render(),
    degrade: () => { deg++; if (gtao && gtao.enabled) gtao.enabled = false; else if (deg > 1) bloom.enabled = false; },   // 1st call drops AO, next drops bloom
    dispose: () => { scene.traverse(o => { o.geometry?.dispose?.(); }); env.dispose(); pmrem.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createScene = createRecordsScene;   // generic scene contract used by inline.js
