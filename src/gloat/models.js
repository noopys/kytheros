// Voxel models for gloat scenes: rigged heroes (separate parts so arms/legs/head can move) and props.
// All sizes in voxels; a voxel at (x, y, z) is a unit cube centred there. Faces look +z.
import { Vox } from '../anim/voxel.js';

const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join(''); };
export { shade };
const INK = '#17122b', WHITE = '#f6f6f2', GOLD = '#ffc21a', GOLDD = '#c98a0e';

// ---------------------------------------------------------------- heroes
// A biped is { type: 'biped', legL, legR, torso, armL, armR, head, hipY, shoulderY, shoulderX, headY, handY, headTop }.
// Parts are built around their own pivot (hip, shoulder, neck) so the player can rotate them.
function limb(w, h, d, col, endCol, y0 = 0) { const v = new Vox(); v.box(0, y0 - h + 1, 0, w - 1, y0, d - 1, col); if (endCol) v.box(0, y0 - h + 1, 0, w - 1, y0 - h + 1, d - 1, endCol); return v; }
function centerX(v, w) { const o = new Vox(); for (const c of v.m.values()) o.set(c.x - (w - 1) / 2, c.y, c.z - 0.5, c.hex, c.glow); return o; }

const BIPED = {
  person: (c) => ({ skin: '#f0b98a', body: c || '#3b82f6', legs: '#3a3f6b', feet: '#2e211a', hair: '#3a2416', face: 'human' }),
  robot: (c) => ({ skin: '#b8bdcc', body: c || '#8a93ad', legs: '#6f7488', feet: '#4a4f66', hair: null, face: 'robot' }),
  alien: (c) => ({ skin: '#7dde5a', body: c || '#5fbf3a', legs: '#4a9a2c', feet: '#2e6a1c', hair: null, face: 'alien' }),
  skeleton: (c) => ({ skin: '#f2efe2', body: c || '#f2efe2', legs: '#e6e2d0', feet: '#d8d4c0', hair: null, face: 'skull' }),
  monkey: (c) => ({ skin: '#e8b88a', body: c || '#7a4a26', legs: '#7a4a26', feet: '#5a3218', hair: '#7a4a26', face: 'monkey' }),
  bear: (c) => ({ skin: '#a8703c', body: c || '#8a5a32', legs: '#8a5a32', feet: '#5a3218', hair: '#8a5a32', face: 'bear' }),
  frog: (c) => ({ skin: '#5cc23a', body: c || '#5cc23a', legs: '#3f9a2c', feet: '#2f7a1c', hair: null, face: 'frog' }),
  ghost: (c) => ({ skin: '#eef2ff', body: c || '#eef2ff', legs: null, feet: null, hair: null, face: 'ghost' }),
  chicken: (c) => ({ skin: '#ffffff', body: c || '#ffffff', legs: '#ffb020', feet: '#ffb020', hair: '#e8403a', face: 'chicken', bird: true }),
  penguin: (c) => ({ skin: '#2a2440', body: c || '#2a2440', legs: '#ffb020', feet: '#ffb020', hair: null, face: 'penguin', bird: true }),
  duck: (c) => ({ skin: '#ffd23f', body: c || '#ffd23f', legs: '#ff8a1f', feet: '#ff8a1f', hair: null, face: 'duck', bird: true }),
  // caricature of a famous US president: blond swoop, orange tan with pale goggle patches, navy suit, white shirt, long red tie
  // bunny: warm grey-brown fur, cream muzzle/belly/feet/tail, tall ears with pink insides (one flops), pink nose, buck teeth
  bunny: (c) => ({ skin: c || '#c9a47e', body: c || '#c9a47e', legs: c || '#c9a47e', feet: '#fff6ea', hair: null, face: 'bunny' }),
  // eggplant mascot: glossy deep-purple teardrop body (fat bottom), leafy green calyx cap + stem, big eyes, grin, white gloves/sneakers
  eggplant: (c) => ({ skin: c || '#5b2a86', body: c || '#5b2a86', legs: shade(c || '#5b2a86', 0.75), feet: '#f6f6f2', hand: '#f6f6f2', hair: null, face: 'eggplant', egg: true }),
  president: (c) => ({ skin: '#f39a4f', body: c || '#1d2a5e', legs: '#1a2552', feet: '#141018', hair: '#f7d56a', face: 'president' }),
};
export const isBiped = (k) => k in BIPED;

export function biped(kind, color) {
  const p = BIPED[kind](color); const bird = !!p.bird, egg = !!p.egg;
  const legH = bird ? 3 : egg ? 4 : 6, torsoH = bird ? 8 : 7, torsoW = bird ? 8 : 6, armH = bird ? 5 : 6, headS = bird ? 6 : 6;
  const hipY = legH, shoulderY = hipY + torsoH - 1;
  const legW = bird ? 1 : 2;
  const legL = p.legs ? centerX(limb(legW, legH, 2, p.legs, p.feet, -1), legW) : new Vox();
  const legR = p.legs ? centerX(limb(legW, legH, 2, p.legs, p.feet, -1), legW) : new Vox();
  const torso = new Vox();
  const tw = torsoW;
  torso.box(0, 0, 0, tw - 1, torsoH - 1, 3, p.body);
  if (kind === 'person') torso.box(0, 0, 0, tw - 1, 0, 3, '#2e211a');
  if (kind === 'skeleton') { torso.box(0, 0, 0, tw - 1, torsoH - 1, 3, null); torso.box(2, 0, 1, 3, torsoH - 1, 2, '#e6e2d0'); for (let y = 2; y < torsoH; y += 2) torso.box(0, y, 0, tw - 1, y, 3, '#f2efe2'); }
  if (kind === 'president') {
    torso.box(0, 0, 0, tw - 1, 0, 3, '#141a3e');                        // jacket hem
    torso.box(2, 3, 3, 3, torsoH - 1, 3, '#f6f6f2');                      // white shirt V (in the jacket front)
    torso.box(1, torsoH - 1, 3, 4, torsoH - 1, 3, '#f6f6f2'); torso.box(1, torsoH - 1, 4, 1, torsoH - 1, 4, '#f6f6f2'); torso.box(4, torsoH - 1, 4, 4, torsoH - 1, 4, '#f6f6f2'); // collar points
    torso.box(2, torsoH - 1, 4, 3, torsoH - 1, 4, '#ff2a34');             // knot
    torso.box(2, -2, 4, 3, torsoH - 2, 4, '#d81e28');                     // long tie, hanging past the belt
    torso.box(2, -2, 4, 2, -2, 4, '#a8121c'); torso.set(3, -2, 4, null);
    torso.set(1, 2, 4, '#c9cede'); torso.set(1, 4, 4, '#c9cede');         // buttons
    torso.set(4, 5, 4, '#ff2a34');                                        // lapel pin
  }
  if (kind === 'bunny') { torso.box(1, 0, 4, tw - 2, torsoH - 2, 4, '#fff6ea'); torso.box(2, 0, -1, 3, 2, -1, '#ffffff'); torso.box(2, 1, -2, 3, 2, -2, '#ffffff'); torso.set(2.5, 1.5, -3, '#ffffff'); }
  if (egg) {
    // the fat bottom of the eggplant: rings that bulge out past the shoulders, rounded at the base, with a glossy streak
    const PU = p.body, PD = shade(PU, 0.8), GL = shade(PU, 1.55), cx = (tw - 1) / 2, cz = 1.5;
    const ring = (y, rx, rz, col) => { for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) { const dx = (x - cx) / (rx + 0.5), dz = (z - cz) / (rz + 0.5); if (dx * dx + dz * dz <= 1.0) torso.set(x, y, z, col); } };
    ring(-2, 2, 1.2, PD); ring(-1, 3.4, 2.2, PU); ring(0, 4.2, 2.8, PU); ring(1, 4.6, 3.2, PU); ring(2, 4.6, 3.2, PU); ring(3, 4.2, 2.8, PU); ring(4, 3.6, 2.4, PU); ring(5, 3, 2, PU);
    for (let y = 0; y <= 4; y++) torso.set(cx - 2.5, y, cz + 3 - (y === 0 || y === 4 ? 0.5 : 0), GL);  // shine
    torso.set(cx - 1.5, 3, cz + 3, GL); torso.set(cx - 3.5, 2, cz + 2, GL);
  }
  if (kind === 'robot') { torso.box(1, 2, 4, tw - 2, 4, 4, '#4a4f66'); torso.set(2, 3, 4, '#5fd4f4', true); torso.set(3, 3, 4, '#ff5a5a', true); }
  if (kind === 'frog' || kind === 'bear' || kind === 'monkey' || kind === 'penguin') torso.box(1, 0, 4, tw - 2, torsoH - 2, 4, kind === 'penguin' ? '#ffffff' : kind === 'frog' ? '#c8ec8a' : '#c89a6a');
  if (kind === 'ghost') { for (let x = 0; x < tw; x++) for (let z = 0; z < 4; z++) torso.set(x, -1 - ((x + z) % 2), z, p.body); torso.box(0, -1, 0, tw - 1, -1, 3, p.body); }
  const T = new Vox(); for (const c of torso.m.values()) T.set(c.x - (tw - 1) / 2, c.y, c.z - 1.5, c.hex, c.glow);
  const armCol = bird ? p.body : p.body;
  const handCol = p.hand || (bird ? shade(p.body, 0.85) : p.skin);
  const armL = centerX(limb(2, egg ? 5 : armH, 2, armCol, handCol, 0), 2);
  const armR = centerX(limb(2, egg ? 5 : armH, 2, armCol, handCol, 0), 2);
  const head = new Vox(); const hs = headS, hx = (hs - 1) / 2;
  head.box(0, 0, 0, hs - 1, hs - 1, hs - 1, p.skin);
  const F = hs; // front z
  const eyeY = 3;
  switch (p.face) {
    case 'human': head.box(0, hs - 1, 0, hs - 1, hs - 1, hs - 1, p.hair); head.box(0, hs - 2, 0, hs - 1, hs - 2, 1, p.hair); head.box(0, 2, 0, 0, hs - 2, 2, p.hair); head.box(hs - 1, 2, 0, hs - 1, hs - 2, 2, p.hair); head.set(1, eyeY, F, INK); head.set(4, eyeY, F, INK); break;
    case 'robot': head.box(1, eyeY, F, 4, eyeY, F, '#2a2440'); head.set(1, eyeY, F, '#5fd4f4', true); head.set(4, eyeY, F, '#5fd4f4', true); head.box(2.5, hs, 2.5, 2.5, hs + 1, 2.5, '#6f7488'); head.set(2.5, hs + 2, 2.5, '#ff5a5a', true); break;
    case 'alien': head.box(0, eyeY - 1, F, 1, eyeY + 1, F, INK); head.box(4, eyeY - 1, F, 5, eyeY + 1, F, INK); head.set(0, eyeY + 1, F, '#ffffff', true); head.set(5, eyeY + 1, F, '#ffffff', true); head.box(1, hs, 2, 1, hs + 2, 2, '#5fbf3a'); head.box(4, hs, 2, 4, hs + 2, 2, '#5fbf3a'); head.set(1, hs + 3, 2, '#ffd23f', true); head.set(4, hs + 3, 2, '#ffd23f', true); break;
    case 'skull': head.box(1, eyeY - 1, F, 2, eyeY, F, INK); head.box(3, eyeY - 1, F, 4, eyeY, F, INK); head.set(2.5, 1, F, INK); break;
    case 'monkey': head.box(1, 0, F, 4, 3, F, '#e8b88a'); head.set(1, eyeY + 1, F, INK); head.set(4, eyeY + 1, F, INK); head.box(-1, 2, 2, -1, 4, 3, '#e8b88a'); head.box(hs, 2, 2, hs, 4, 3, '#e8b88a'); break;
    case 'bear': head.box(1, 0, F, 4, 2, F, '#c89a6a'); head.set(2.5, 2, F + 1, INK); head.set(1, eyeY + 1, F, INK); head.set(4, eyeY + 1, F, INK); head.box(0, hs, 2, 1, hs + 1, 3, p.skin); head.box(4, hs, 2, 5, hs + 1, 3, p.skin); break;
    case 'frog': head.box(0, hs, 2, 1, hs + 1, 3, p.skin); head.box(4, hs, 2, 5, hs + 1, 3, p.skin); head.set(0, hs + 1, 4, '#ffffff'); head.set(1, hs + 1, 4, INK); head.set(5, hs + 1, 4, '#ffffff'); head.set(4, hs + 1, 4, INK); head.box(0, 1, F, 5, 1, F, '#d8504a'); break;
    case 'ghost': head.box(1, eyeY, F, 1, eyeY + 1, F, INK); head.box(4, eyeY, F, 4, eyeY + 1, F, INK); head.box(2, 1, F, 3, 1, F, INK); break;
    case 'chicken': head.set(1, eyeY, F, INK); head.set(4, eyeY, F, INK); head.box(2, 1, F, 3, 2, F + 1, '#ffb020'); head.box(2, 0, F, 3, 0, F, '#e8403a'); head.box(2, hs, 1, 3, hs + 1, 4, p.hair); break;
    case 'penguin': head.box(1, 0, F, 4, 4, F, '#ffffff'); head.set(1, eyeY, F, INK); head.set(4, eyeY, F, INK); head.box(2, 1, F + 1, 3, 1, F + 1, '#ffb020'); break;
    case 'president': {
      const HL = shade(p.hair, 0.82), HB = shade(p.hair, 1.08);
      head.box(0, hs - 1, 0, hs - 1, hs - 1, hs - 1, p.hair);             // top
      head.box(0, hs, 0, hs - 1, hs, hs - 2, HB);                          // volume
      head.box(1, hs + 1, 1, hs - 2, hs + 1, hs - 3, p.hair);
      head.box(0, 2, 0, hs - 1, hs - 1, 0, HL);                            // back
      head.box(-1, 2, 0, -1, hs - 1, 3, HL); head.box(hs, 2, 0, hs, hs - 1, 3, HL); // swept sides
      head.box(0, hs - 1, F, hs - 1, hs - 1, F, p.hair); head.box(1, hs, F - 1, hs, hs, F, HB); // swoop over the forehead
      head.box(hs, hs - 2, F - 2, hs, hs, F, p.hair); head.set(hs, hs - 2, F, HL);         // swoop flips out to one side
      head.box(-1, hs - 1, 2, -1, hs, F - 1, p.hair);
      head.box(0, eyeY, F - 1, 2, eyeY, F - 1, '#fbe2bd'); head.box(3, eyeY, F - 1, 5, eyeY, F - 1, '#fbe2bd'); // pale goggle tan
      head.set(1, eyeY, F, INK); head.set(4, eyeY, F, INK); head.box(0, eyeY + 1, F - 1, 2, eyeY + 1, F - 1, HL); head.box(3, eyeY + 1, F - 1, 5, eyeY + 1, F - 1, HL); // squint + brows
      head.box(-1, 2, 3, -1, 3, 3, p.skin); head.box(hs, 2, 3, hs, 3, 3, p.skin); // ears
      break;
    }
    case 'bunny': {
      const IN = '#ff9cc0', FUR = p.skin, FD = shade(FUR, 0.86);
      head.box(0, hs, 2, 1, hs + 4, 3, FUR); head.box(0, hs + 1, 4, 1, hs + 3, 4, IN); head.box(0, hs, 1, 1, hs + 3, 1, FD);          // left ear, straight up
      head.box(4, hs, 2, 5, hs + 2, 3, FUR); head.box(4, hs + 1, 4, 5, hs + 2, 4, IN);                                                // right ear base
      head.box(5, hs + 3, 2, 6, hs + 3, 3, FUR); head.box(6, hs + 2, 2, 7, hs + 2, 3, FUR); head.set(5, hs + 3, 4, IN); head.set(6, hs + 2, 4, IN); // right ear flops out
      head.box(1, 0, F, 4, 2, F, '#fff6ea');                                                                                            // cream muzzle
      head.box(2, 2, F + 1, 3, 2, F + 1, '#ff6f9e');                                                                                   // pink nose
      head.box(2, 0, F + 1, 3, 0, F + 1, '#ffffff'); head.set(2, -1, F, '#ffffff'); head.set(3, -1, F, '#ffffff');                     // buck teeth
      head.set(1, eyeY + 1, F, INK); head.set(4, eyeY + 1, F, INK); head.set(1, eyeY + 2, F, INK); head.set(4, eyeY + 2, F, INK);      // big eyes
      head.set(0, eyeY - 1, F, '#ffb0c8'); head.set(5, eyeY - 1, F, '#ffb0c8');                                                       // blush
      head.box(-1, 1, 3, -1, 1, 4, '#fff6ea'); head.box(hs, 1, 3, hs, 1, 4, '#fff6ea');                                               // cheek fluff
      break;
    }
    case 'eggplant': {
      const PU = p.skin, GL = shade(PU, 1.55), G = '#3fae3a', GD = '#2a7f2a', GL2 = '#6fd04a', ST = '#5e8a2a';
      head.box(0, hs - 1, 0, 0, hs - 1, 0, null); head.box(hs - 1, hs - 1, 0, hs - 1, hs - 1, 0, null);           // round the top corners a bit
      head.box(0, hs - 1, hs - 1, 0, hs - 1, hs - 1, null); head.box(hs - 1, hs - 1, hs - 1, hs - 1, hs - 1, hs - 1, null);
      head.box(0, hs, 0, hs - 1, hs, hs - 1, G); head.box(1, hs + 1, 1, hs - 2, hs + 1, hs - 2, GD);                   // calyx cap
      for (const [x, z] of [[-1, 1], [-1, 4], [hs, 1], [hs, 4]]) head.box(x, hs - 2, z, x, hs, z, G);                // leaf points drooping down the sides
      for (const [x, z] of [[1, -1], [4, -1]]) head.box(x, hs - 2, z, x, hs, z, G);
      head.box(0, hs, F, 1, hs, F, G); head.box(4, hs, F, 5, hs, F, G); head.set(0, hs - 1, F, G); head.set(5, hs - 1, F, G); // front leaf tips frame the face
      head.set(-1, hs - 3, 1, GL2); head.set(hs, hs - 3, 4, GL2);
      head.box(2, hs + 2, 2, 3, hs + 3, 3, ST); head.box(3, hs + 4, 3, 3, hs + 4, 3, ST); head.set(4, hs + 5, 3, ST); // stem with a little curl
      head.box(1, eyeY, F, 2, eyeY + 1, F, '#ffffff'); head.box(3, eyeY, F, 4, eyeY + 1, F, '#ffffff');               // big googly eyes
      head.set(2, eyeY, F + 0.01, INK); head.set(3, eyeY, F + 0.01, INK); head.set(2, eyeY + 1, F, INK); head.set(3, eyeY + 1, F, INK);
      head.set(1, 1, F, '#3a0a14'); head.set(4, 1, F, '#3a0a14'); head.box(2, 1, F, 3, 1, F, '#ffffff'); head.box(2, 0, F, 3, 0, F, '#3a0a14'); // big grin with teeth
      head.set(0, 2, F, '#ff8ab8'); head.set(5, 2, F, '#ff8ab8');                                                      // blush
      head.box(0, 2, F, 0, 4, F, GL);                                                                                  // gloss
      break;
    }
    case 'duck': head.set(1, eyeY, F, INK); head.set(4, eyeY, F, INK); head.box(1, 1, F, 4, 1, F + 2, '#ff8a1f'); break;
  }
  const H = new Vox(); for (const c of head.m.values()) H.set(c.x - hx, c.y, c.z - hx, c.hex, c.glow);
  return { type: 'biped', kind, legL, legR, torso: T, armL, armR, head: H, hipY, shoulderY, shoulderX: tw / 2 + 0.5, legX: bird ? 1.5 : 1.5,
    headY: shoulderY + 1, headTop: hs + 0.5, headFront: hx + 1, armH: egg ? 5 : armH, mouth: p.face === 'human' || p.face === 'president' || p.face === 'monkey' || p.face === 'bear' || p.face === 'skull' || p.face === 'ghost' ? { y: 1, x: 0, z: hx + 1 } : null };
}

// Four-legged (or no-legged) animals: { type: 'quad', body, head, tail, legs:[4], bodyY, headPos, tailPos, headTop }
const QUAD = {
  cat: (c) => ({ fur: c || '#ff9a3a', belly: '#ffe0c0', ear: 'pointy', snout: '#ffe0c0', tail: 'long', len: 10, legH: 4 }),
  dog: (c) => ({ fur: c || '#c48a58', belly: '#f0d8b8', ear: 'floppy', snout: '#f0d8b8', tail: 'short', len: 11, legH: 4 }),
  pig: (c) => ({ fur: c || '#ff9ab8', belly: '#ffc0d4', ear: 'pointy', snout: '#ff7aa0', tail: 'curl', len: 10, legH: 3 }),
  goat: (c) => ({ fur: c || '#f0ece0', belly: '#ffffff', ear: 'horns', snout: '#d8d0c0', tail: 'short', len: 10, legH: 5, beard: true }),
  unicorn: (c) => ({ fur: c || '#ffffff', belly: '#f4f0ff', ear: 'horn', snout: '#f4e0f0', tail: 'mane', len: 12, legH: 6 }),
  dino: (c) => ({ fur: c || '#3fbf4a', belly: '#c8ec8a', ear: 'spikes', snout: '#3fbf4a', tail: 'long', len: 12, legH: 4, teeth: true }),
  shark: (c) => ({ fur: c || '#7a8aa8', belly: '#f0f2f8', ear: 'fin', snout: '#7a8aa8', tail: 'fin', len: 14, legH: 0, teeth: true }),
};
export function quad(kind, color) {
  const p = QUAD[kind](color); const L = p.len, W = 6, BH = 5;
  const body = new Vox(); body.box(-L / 2, 0, -W / 2, L / 2 - 1, BH - 1, W / 2 - 1, p.fur); body.box(-L / 2 + 1, 0, -W / 2 + 1, L / 2 - 2, 0, W / 2 - 2, p.belly);
  if (p.ear === 'spikes') for (let x = -L / 2 + 1; x < L / 2 - 1; x += 2) body.set(x, BH, 0, '#2f8a3a');
  if (p.ear === 'fin') { body.box(-1, BH, -0.5, 1, BH + 2, -0.5, p.fur); body.box(0, BH + 3, -0.5, 0, BH + 3, -0.5, p.fur); }
  if (p.tail === 'mane') body.box(L / 2 - 2, BH, -1, L / 2 - 1, BH + 1, 0, '#ff7ab8');
  const head = new Vox(); const hs = 6; head.box(0, 0, 0, hs - 1, hs - 1, hs - 1, p.fur); head.box(hs, 0, 1, hs + 1, 2, hs - 2, p.snout);
  head.set(hs + 2, 2, hs / 2 - 0.5, p.ear === 'fin' ? p.fur : INK); head.set(hs - 1, 4, 0, INK); head.set(hs - 1, 4, hs - 1, INK);
  if (p.ear === 'pointy') { head.box(0, hs, 0, 1, hs + 1, 1, p.fur); head.box(0, hs, hs - 2, 1, hs + 1, hs - 1, p.fur); }
  if (p.ear === 'floppy') { head.box(1, 2, -1, 2, hs - 1, -1, shade(p.fur, 0.7)); head.box(1, 2, hs, 2, hs - 1, hs, shade(p.fur, 0.7)); }
  if (p.ear === 'horns') { head.box(1, hs, 0, 1, hs + 2, 0, '#c8b890'); head.box(1, hs, hs - 1, 1, hs + 2, hs - 1, '#c8b890'); }
  if (p.ear === 'horn') { for (let i = 0; i < 4; i++) head.set(4 + i * 0.5, hs + i, hs / 2 - 0.5, i % 2 ? '#ffd23f' : '#ff7ab8', i === 3); head.box(0, hs - 1, 1, 1, hs, hs - 2, '#9b6cf0'); }
  if (p.beard) head.box(hs, -2, 2, hs, -1, 3, '#ffffff');
  if (p.teeth) for (let z = 1; z < hs - 1; z++) head.set(hs + 1, 0, z, '#ffffff');
  const H = new Vox(); for (const c of head.m.values()) H.set(c.x - 0, c.y, c.z - (hs - 1) / 2, c.hex, c.glow);
  const tail = new Vox();
  if (p.tail === 'long') for (let i = 0; i < 6; i++) tail.set(-i, i * 0.5, 0, p.fur);
  if (p.tail === 'short') tail.box(-1, 0, 0, 0, 1, 0, p.fur);
  if (p.tail === 'curl') { tail.set(0, 0, 0, p.fur); tail.set(-1, 1, 0, p.fur); tail.set(-1, 2, 0, p.fur); tail.set(0, 2, 0, p.fur); }
  if (p.tail === 'mane') for (let i = 0; i < 5; i++) tail.set(-i * 0.6, -i, 0, i % 2 ? '#9b6cf0' : '#ff7ab8');
  if (p.tail === 'fin') { tail.box(-1, -2, 0, 0, 3, 0, p.fur); tail.box(-2, -3, 0, -2, 4, 0, p.fur); }
  const legs = p.legH ? [0, 1, 2, 3].map(() => { const v = new Vox(); v.box(-0.5, -p.legH, -0.5, 0.5, -1, 0.5, p.fur); v.box(-0.5, -p.legH, -0.5, 0.5, -p.legH, 0.5, shade(p.fur, 0.6)); return v; }) : [];
  return { type: 'quad', kind, body, head: H, tail, legs, legH: p.legH, L, W, BH, headTop: hs + 0.5, legPos: [[L / 2 - 2, -W / 2 + 1], [L / 2 - 2, W / 2 - 1], [-L / 2 + 1.5, -W / 2 + 1], [-L / 2 + 1.5, W / 2 - 1]] };
}

// ---------------------------------------------------------------- hats (sit on top of the head; origin = top centre)
export function hat(kind) {
  const v = new Vox();
  switch (kind) {
    case 'crown': v.box(-3, 0, -3, 3, 1, 3, GOLD); for (const [x, z] of [[-3, -3], [0, -3], [3, -3], [-3, 0], [3, 0], [-3, 3], [0, 3], [3, 3]]) v.set(x, 2, z, GOLD); v.set(0, 1, 3.5, '#e8403a', true); v.set(-2, 1, 3.5, '#3b82f6', true); v.set(2, 1, 3.5, '#3fbf4a', true); break;
    case 'cap': v.box(-3, 0, -3, 3, 1, 3, '#e8403a'); v.box(-3, 0, 4, 3, 0, 6, '#c8302a'); break;
    case 'party': for (let y = 0; y < 6; y++) { const r = Math.floor((5 - y) / 2); v.box(-r, y, -r, r, y, r, y % 2 ? '#ff7ab8' : '#5fd4f4'); } v.set(0, 6, 0, '#ffd23f', true); break;
    case 'wizard': v.box(-4, 0, -4, 4, 0, 4, '#5a3ab0'); for (let y = 1; y < 8; y++) { const r = Math.max(0, Math.floor((7 - y) / 2)); v.box(-r - (y > 5 ? -1 : 0), y, -r, r, y, r, '#6a4ad0'); } v.set(0, 3, 3.5, '#ffd23f', true); break;
    case 'cowboy': v.box(-5, 0, -4, 5, 0, 4, '#8a5a32'); v.box(-3, 1, -3, 3, 3, 3, '#a8703c'); v.box(-3, 1, -3, 3, 1, 3, '#2e211a'); break;
    case 'tophat': v.box(-4, 0, -4, 4, 0, 4, INK); v.box(-3, 1, -3, 3, 6, 3, INK); v.box(-3, 1, -3, 3, 1, 3, '#e8403a'); break;
    case 'halo': for (let a = 0; a < 16; a++) v.set(Math.round(Math.cos(a / 16 * Math.PI * 2) * 3.5), 3, Math.round(Math.sin(a / 16 * Math.PI * 2) * 3.5), '#ffe680', true); break;
    case 'horns': v.box(-3, 0, 0, -3, 2, 0, '#d8322c'); v.set(-4, 3, 0, '#d8322c'); v.box(3, 0, 0, 3, 2, 0, '#d8322c'); v.set(4, 3, 0, '#d8322c'); break;
    case 'shades': break; // drawn on the face by the player
  }
  return v;
}
export function shades() { const v = new Vox(); v.box(-3, 0, 0, -1, 1, 0, INK); v.box(1, 0, 0, 3, 1, 0, INK); v.set(0, 1, 0, INK); v.set(-2, 1, 0.2, '#5fd4f4', true); v.set(2, 1, 0.2, '#5fd4f4', true); return v; }

// ---------------------------------------------------------------- props (origin = bottom centre)
export function prop(kind, color) {
  const v = new Vox(); const c = color;
  switch (kind) {
    case 'trophy': v.box(-2, 0, -2, 2, 0, 2, '#6b4300'); v.box(-1, 1, -1, 1, 1, 1, '#6b4300'); v.box(0, 2, 0, 0, 3, 0, GOLDD); v.box(-3, 4, -3, 3, 9, 3, c || GOLD); v.box(-2, 5, -2, 2, 9, 2, null); v.box(-2, 4, -2, 2, 4, 2, c || GOLD); v.box(-5, 6, 0, -4, 8, 0, c || GOLD); v.box(4, 6, 0, 5, 8, 0, c || GOLD); v.set(0, 6, 3, '#fff6c0', true); break;
    case 'crown': return hat('crown');
    case 'medal': v.box(-2, 0, 0, 2, 4, 0, c || GOLD); v.box(-1, -1, 0, 1, 5, 0, c || GOLD); v.set(0, 2, 0.6, '#fff6c0', true); v.box(-1, 6, 0, -1, 9, 0, '#3b82f6'); v.box(1, 6, 0, 1, 9, 0, '#e8403a'); break;
    case 'money': for (let i = 0; i < 4; i++) { v.box(-3, i, -2, 3, i, 2, i % 2 ? '#3fbf4a' : '#5ad45a'); } v.box(-1, 0, -2.5, 1, 3, -2.5, '#f6f6f2'); v.set(0, 2, 2.5, '#2f8a3a'); break;
    case 'coin': for (let a = 0; a < 3; a++) v.box(-2 + a % 2 * 0, 0, 0, 2, 4, 0, c || GOLD); v.box(-1, -1, 0, 1, 5, 0, c || GOLD); v.box(-3, 1, 0, 3, 3, 0, c || GOLD); v.box(0, 1, 0.6, 0, 3, 0.6, GOLDD); break;
    case 'poop': v.box(-3, 0, -3, 3, 1, 3, '#7a4726'); v.box(-2, 2, -2, 2, 3, 2, '#8a5530'); v.box(-1, 4, -1, 1, 5, 1, '#7a4726'); v.set(0, 6, 0, '#8a5530'); v.set(-1, 3, 2.5, WHITE); v.set(1, 3, 2.5, WHITE); v.set(-1, 3, 3, INK); v.set(1, 3, 3, INK); break;
    case 'heart': { const H = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']; H.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { v.set(x - 3, 5 - y, 0, c || '#ff4a6a'); v.set(x - 3, 5 - y, 1, c || '#ff4a6a'); } })); v.set(-2, 4, 1.6, '#ffd0d8', true); break; }
    case 'star': { const S = ['...#...', '..###..', '#######', '.#####.', '.##.##.', '#.....#']; S.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { v.set(x - 3, 5 - y, 0, c || '#ffd23f', true); } })); break; }
    case 'skull': v.box(-3, 2, -3, 3, 7, 3, c || '#f2efe2'); v.box(-2, 0, -2, 2, 1, 2, c || '#f2efe2'); v.box(-2, 4, 3, -1, 5, 3, INK); v.box(1, 4, 3, 2, 5, 3, INK); v.set(0, 3, 3, INK); for (let x = -2; x <= 2; x += 2) v.set(x, 1, 2.5, INK); break;
    case 'fire': for (let y = 0; y < 9; y++) { const r = Math.round(3 * Math.sin((y + 1) / 10 * Math.PI) + (y < 3 ? 0.5 : 0)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) v.set(x, y, z, y < 3 ? '#ff5a1f' : y < 6 ? '#ff8a1f' : '#ffd23f', true); } break;
    case 'rocket': v.box(-2, 3, -2, 2, 13, 2, c || '#f6f6f2'); v.box(-1, 14, -1, 1, 15, 1, '#e8403a'); v.set(0, 16, 0, '#e8403a'); v.box(-1, 9, 2.5, 1, 11, 2.5, '#5fd4f4'); for (const [x, z] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) v.box(x, 3, z, x, 6, z, '#e8403a'); v.box(-1, 1, -1, 1, 2, 1, '#ff8a1f', true); v.set(0, 0, 0, '#ffd23f', true); break;
    case 'car': v.box(-6, 2, -3, 6, 4, 3, c || '#e8403a'); v.box(-3, 5, -3, 3, 7, 3, c || '#e8403a'); v.box(-2, 5, -3.5, 2, 6, 3.5, '#5fd4f4'); for (const x of [-4, 4]) for (const z of [-3, 3]) v.box(x - 1, 0, z, x + 1, 2, z, INK); v.set(6.5, 3, -2, '#fff6c0', true); v.set(6.5, 3, 2, '#fff6c0', true); break;
    case 'pizza': v.box(-4, 0, -4, 4, 0, 4, '#f2c46b'); v.box(-3, 1, -3, 3, 1, 3, '#e8403a'); for (const [x, z] of [[-2, -1], [1, 2], [2, -2], [-1, 2]]) v.set(x, 2, z, '#c8302a'); v.box(-4, 1, -4, 4, 1, -4, '#d8a050'); break;
    case 'burger': v.box(-3, 0, -3, 3, 1, 3, '#e0a050'); v.box(-3, 2, -3, 3, 2, 3, '#6a3a1a'); v.box(-4, 3, -4, 4, 3, 4, '#5ad45a'); v.box(-3, 4, -3, 3, 4, 3, '#ffd23f'); v.box(-3, 5, -3, 3, 7, 3, '#e0a050'); v.box(-2, 8, -2, 2, 8, 2, '#e0a050'); break;
    case 'taco': for (let y = 0; y < 6; y++) { const w = Math.round(Math.sqrt(Math.max(0, 9 - (y - 3) ** 2)) + 1); v.box(-4, 0, 0, 4, y < 1 ? 1 : 0, 0, '#f2c46b'); v.box(-4, y, -w + 2, 4, y, -w + 2, '#f2c46b'); v.box(-4, y, w - 2, 4, y, w - 2, '#f2c46b'); } v.box(-3, 4, -1, 3, 5, 1, '#5ad45a'); v.box(-3, 3, 0, 3, 4, 0, '#8a4a26'); v.set(-1, 6, 0, '#e8403a'); v.set(2, 6, 0, '#ffd23f'); break;
    case 'beer': v.box(-2, 0, -2, 2, 6, 2, '#ffb020'); v.box(-2, 7, -2, 2, 8, 2, '#ffffff'); v.box(3, 2, 0, 3, 5, 0, '#e0e8f0'); v.box(-2, 0, -2, 2, 0, 2, '#e0e8f0'); break;
    case 'cake': v.box(-4, 0, -4, 4, 3, 4, '#f4e0c0'); v.box(-4, 4, -4, 4, 4, 4, '#ff7ab8'); v.box(-3, 5, -3, 3, 6, 3, '#f4e0c0'); v.box(-3, 7, -3, 3, 7, 3, '#ff7ab8'); v.box(0, 8, 0, 0, 9, 0, '#5fd4f4'); v.set(0, 10, 0, '#ffd23f', true); break;
    case 'guitar': v.box(-3, 0, 0, 3, 4, 1, c || '#e8403a'); v.box(-2, 5, 0, 2, 7, 1, c || '#e8403a'); v.box(-0.5, 8, 0, 0.5, 15, 0, '#5a3218'); v.box(-1, 16, 0, 1, 17, 0, '#2a2440'); v.box(-1, 3, 1.5, 1, 3, 1.5, INK); break;
    case 'mic': v.box(0, 0, 0, 0, 5, 0, '#2a2440'); v.box(-1, 6, -1, 1, 8, 1, '#c8cede'); break;
    case 'grave': v.box(-4, 0, -1, 4, 9, 1, '#9aa0b4'); v.box(-3, 10, -1, 3, 10, 1, '#9aa0b4'); v.box(-1, 5, 1.5, 1, 5, 1.5, '#6f7488'); v.box(0, 3, 1.5, 0, 7, 1.5, '#6f7488'); v.box(-5, 0, -1, 5, 0, 4, '#5a3218'); break;
    case 'flag': v.box(0, 0, 0, 0, 14, 0, '#c8cede'); v.box(1, 9, 0, 7, 13, 0, c || '#e8403a'); break;
    case 'balloon': v.box(-2, 6, -2, 2, 11, 2, c || '#ff4a6a'); v.box(-1, 12, -1, 1, 12, 1, c || '#ff4a6a'); v.set(-1, 10, 2.5, '#ffd0d8', true); v.box(0, 0, 0, 0, 5, 0, '#f6f6f2'); break;
    case 'banana': for (let i = 0; i < 9; i++) v.box(i - 4, Math.round(((i - 4) / 2.2) ** 2), -1, i - 4, Math.round(((i - 4) / 2.2) ** 2) + 1, 1, '#ffd23f'); v.set(-4, 5, 0, '#5a3218'); break;
    case 'eggplant': {
      // glossy teardrop: fat rounded bottom, narrowing neck that leans, leafy calyx + stem
      const PU = c || '#6a2c9a', GL = shade(PU, 1.6), PD = shade(PU, 0.8);
      const R = [1.6, 2.9, 3.5, 3.6, 3.4, 3.0, 2.5, 2.1, 1.9, 1.7, 1.5];
      R.forEach((r, y) => { const ox = Math.round(y > 5 ? (y - 5) * 0.4 : 0); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= r * r) v.set(x + ox, y, z, y === 0 ? PD : PU); });
      for (let y = 2; y <= 6; y++) v.set(-1 + Math.round(y > 5 ? 0.4 : 0), y, Math.floor(R[y]) , GL); v.set(-2, 3, 2, GL);
      const tx = 2, ty = R.length;
      v.box(tx - 1, ty, -1, tx + 1, ty, 1, '#3fae3a');                                                    // small calyx cap hugging the neck
      for (const [x, z] of [[tx - 2, 0], [tx + 2, 0], [tx, -2], [tx, 2]]) v.box(x, ty - 2, z, x, ty - 1, z, '#2f9a2f'); // leaf points down the neck
      v.box(tx, ty + 1, 0, tx, ty + 2, 0, '#5e8a2a'); v.set(tx + 1, ty + 3, 0, '#5e8a2a');
      break;
    }
    case 'peach': for (let y = 0; y < 7; y++) { const r = Math.round(Math.sqrt(Math.max(0, 12 - (y - 3) ** 2))); v.box(-r, y, -r, r, y, r, c || '#ff9a6a'); } v.box(0, 0, 0, 0, 6, 3.5, '#e86a5a'); v.box(1, 7, 0, 3, 7, 0, '#3fbf4a'); break;
    case 'diamond': for (let y = 0; y < 8; y++) { const r = y < 5 ? y : 7 - y + 2; v.box(-r / 2, y, -r / 2, r / 2, y, r / 2, c || '#7fe8ff', y > 3); } break;
    case 'bomb': for (let y = 0; y < 7; y++) { const r = Math.round(Math.sqrt(Math.max(0, 10 - (y - 3) ** 2))); v.box(-r, y, -r, r, y, r, '#2a2440'); } v.box(0, 7, 0, 0, 8, 0, '#9aa0b4'); v.set(1, 9, 0, '#ffd23f', true); v.set(1, 10, 0, '#ff8a1f', true); v.set(-2, 5, 2.5, '#6f7488'); break;
    case 'sword': v.box(0, 5, 0, 0, 16, 0, '#dfe6ff'); v.set(0, 17, 0, '#dfe6ff'); v.box(-3, 4, 0, 3, 4, 0, GOLD); v.box(0, 0, 0, 0, 3, 0, '#5a3218'); v.set(0, -1, 0, GOLD); break;
    case 'toilet': v.box(-3, 0, -3, 3, 4, 3, '#f6f6f2'); v.box(-4, 5, -4, 4, 5, 4, '#f6f6f2'); v.box(-3, 5, -3, 3, 5, 3, '#5fb8ff'); v.box(-4, 5, -5, 4, 11, -4, '#f6f6f2'); v.box(-3, 12, -5, 3, 12, -4, '#dfe2ea'); break;
    case 'donut': for (let a = 0; a < 20; a++) { const x = Math.round(Math.cos(a / 20 * Math.PI * 2) * 3), z = Math.round(Math.sin(a / 20 * Math.PI * 2) * 3); v.box(x, 0, z, x, 1, z, '#e0a050'); v.set(x, 2, z, a % 3 ? '#ff7ab8' : '#5fd4f4'); } break;
    case 'chair': v.box(-4, 0, -4, -4, 4, -4, GOLDD); v.box(4, 0, -4, 4, 4, -4, GOLDD); v.box(-4, 0, 4, -4, 4, 4, GOLDD); v.box(4, 0, 4, 4, 4, 4, GOLDD); v.box(-4, 5, -4, 4, 5, 4, '#c8302a'); v.box(-4, 6, -5, 4, 15, -5, GOLD); v.box(-3, 7, -4.5, 3, 14, -4.5, '#c8302a'); v.set(0, 16, -5, '#e8403a', true); break;
    case 'boat': v.box(-7, 0, -3, 7, 3, 3, c || '#f6f6f2'); v.box(-6, 0, -2, 6, 0, 2, '#3b82f6'); v.box(-3, 4, -2, 3, 6, 2, '#f6f6f2'); v.box(-2, 5, -2.5, 2, 5, 2.5, '#5fd4f4'); v.box(8, 2, -1, 8, 3, 1, c || '#f6f6f2'); break;
    case 'tree': v.box(-1, 0, -1, 1, 6, 1, '#7a4726'); for (let y = 6; y < 14; y++) { const r = Math.max(1, Math.round((14 - y) / 2)); v.box(-r, y, -r, r, y, r, y % 2 ? '#3fbf4a' : '#2f8a3a'); } break;
    case 'cactus': v.box(-1, 0, -1, 1, 12, 1, '#3fbf4a'); v.box(-4, 5, -1, -2, 5, 1, '#3fbf4a'); v.box(-4, 6, -1, -4, 9, 1, '#3fbf4a'); v.box(2, 7, -1, 4, 7, 1, '#3fbf4a'); v.box(4, 8, -1, 4, 10, 1, '#3fbf4a'); v.set(0, 13, 0, '#ff7ab8'); break;
    case 'speaker': v.box(-3, 0, -3, 3, 11, 3, '#2a2440'); v.box(-2, 1, 3.5, 2, 5, 3.5, '#4a4f66'); v.box(-1, 2, 4, 1, 4, 4, '#9aa0b4'); v.box(-1, 7, 3.5, 1, 9, 3.5, '#4a4f66'); v.set(0, 8, 4, '#5fd4f4', true); break;
    case 'number1': { const N = ['..##', '.###', '####', '..##', '..##', '..##', '..##', '######']; N.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') v.box(x - 3, 7 - y, -1, x - 3, 7 - y, 1, c || GOLD); })); v.box(-3, 0, 1.6, 2, 0, 1.6, GOLDD); break; }
    case 'goat': { const q = quad('goat'); v.add(q.body, 0, 4, 0); v.add(q.head, q.L / 2 - 1, 7, 0); for (const [i, [x, z]] of q.legPos.entries()) v.add(q.legs[i], x, 4, z); break; }
    case 'bed': v.box(-6, 0, -4, 6, 3, 4, '#8a5a32'); v.box(-6, 4, -4, 6, 4, 4, '#f6f6f2'); v.box(-6, 5, -4, 2, 5, 4, c || '#3b82f6'); v.box(3, 5, -3, 5, 6, 3, '#ffffff'); v.box(-7, 0, -4, -7, 8, 4, '#7a4726'); break;
    case 'book': v.box(-3, 0, -2, 3, 1, 2, c || '#3b82f6'); v.box(-3, 0.6, -1.5, 3, 0.6, 1.5, '#f6f6f2'); v.box(-3, 2, -2, 3, 3, 2, '#e8403a'); v.box(-3, 2.6, -1.5, 3, 2.6, 1.5, '#f6f6f2'); break;
  }
  return v;
}
