// Articulated voxel dancers for Day 18 Q4 (DWTS finale): Connor Wood and Rylee Arnold in their matching black
// "Singin' in the Rain" suits. Each body part is its own voxel mesh on a pivot, so choreography can bend knees, elbows,
// lean the torso and spin. Faces +z. Units: voxels (scale S applied by the caller via geoOf).
import { Vox, hash3 } from './voxel.js';

const SUIT = '#17161c', SUIT_L = '#2a2834', SHIRT = '#f4f4f0', TIE = '#0c0c10';
export const CONNOR = { skin: '#efc3a0', skinD: '#d9a684', hair: '#4b3020', hairL: '#6b4630', hairD: '#33200f', eye: '#2a1a10', brow: '#3a2414', lip: '#b8645a', h: 1.0 };
export const RYLEE = { skin: '#f6d2b8', skinD: '#e2b498', hair: '#ead592', hairL: '#fff0c2', hairD: '#c9a865', eye: '#3a2a20', brow: '#b89060', lip: '#e0707a', h: 0.93 };

/** Torso: pivot at the hips (y = 0). Jacket, white shirt V + tie, buttons, pocket square. Shoulders at y = 18, x = +-7. */
export function torsoVox(p, girl = false) {
  const v = new Vox();
  for (let y = 0; y <= 18; y++) {
    const waist = girl ? (y >= 5 && y <= 10 ? 5 : y < 5 ? 6 : 6) : 6;
    const w = y >= 15 ? 7 : waist;
    for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) {
      if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 18) continue;   // hollow
      let c = y <= 2 ? '#0e0d12' : SUIT;
      if (z === 3 && y >= 9) { const vw = Math.max(0, Math.round((y - 9) * 0.45)); if (Math.abs(x) <= vw) c = SHIRT; if (Math.abs(x) === vw + 1 && y > 10) c = SUIT_L; if (x === 0 && y <= 16 && y >= 9) c = TIE; if (x === 0 && y === 17) c = TIE; }
      if (z === 3 && y < 9 && y > 2 && x === -1) c = '#0b0b0e';
      if (z === 3 && x === 0 && (y === 5 || y === 7)) c = '#3a3846';
      if (z === 3 && y === 2 && x === 0) c = '#8a8aa0';       // belt buckle glint
      if (!girl && z === 3 && y === 14 && (x === 4 || x === 5)) c = SHIRT;   // pocket square
      v.set(x, y, z, c);
    }
  }
  // collar points
  v.set(-2, 18, 3, SHIRT); v.set(2, 18, 3, SHIRT); v.set(-1, 18, 4, SHIRT); v.set(1, 18, 4, SHIRT);
  return v;
}
/** Head: pivot at the neck base (y = 0). */
export function headVox(p, who) {
  const v = new Vox(); const girl = who === 'rylee';
  v.box(-2, 0, -2, 2, 2, 2, p.skinD);                                   // neck
  v.box(-1, 0, 3, 1, 1, 3, SHIRT);
  const hw = girl ? 5 : 6;
  for (let y = 3; y <= 15; y++) for (let x = -hw; x <= hw; x++) for (let z = -5; z <= 5; z++) {
    const jaw = y < 6 ? (6 - y) : 0; if (Math.abs(x) > hw - jaw * (girl ? 1.2 : 0.8)) continue; if (z === 5 && y < 5 && Math.abs(x) > 2) continue;
    v.set(x, y, z, p.skin);
  }
  // face (z = 5 plane + 6 for relief)
  const ey = girl ? 9 : 9;
  if (girl) { for (const s of [-1, 1]) { v.set(s * 2, ey, 6, p.eye); v.set(s * 3, ey, 6, p.eye); v.set(s * 2, ey + 1, 6, '#3a5a8a'); v.set(s * 3, ey + 1, 6, '#3a5a8a'); v.set(s * 4, ey + 1, 6, '#1a1010'); v.set(s * 4, ey + 2, 6, '#1a1010');
    v.set(s * 2, ey + 3, 6, p.brow); v.set(s * 3, ey + 3, 6, p.brow); v.set(s * 4, 6, 6, '#f29a9a'); v.set(s * 3, 6, 6, '#f6b0a8'); } }
  else { for (const s of [-1, 1]) { v.set(s * 2, ey, 6, p.eye); v.set(s * 2, ey + 1, 6, p.eye); v.set(s * 3, ey, 6, '#ffffff'); v.set(s * 3, ey + 1, 6, '#5a3a24');
    v.set(s * 1, ey + 3, 6, p.brow); v.set(s * 2, ey + 3, 6, p.brow); v.set(s * 3, ey + 3, 6, p.brow); v.set(s * 4, ey + 2, 6, p.brow); v.set(s * 4, 6, 6, '#eaa58a'); v.set(s * 5, 6, 6, '#e8a080'); } }
  v.set(0, 7, 6, p.skinD); v.set(0, 8, 6, p.skin); v.set(0, 7, 7, p.skinD);                                     // nose
  // the big grin: dark mouth, white teeth row, lips
  const mw = girl ? 3 : 4;
  for (let x = -mw; x <= mw; x++) { v.set(x, 5, 6, '#ffffff'); v.set(x, 4, 6, Math.abs(x) === mw ? p.lip : '#5a1a1c'); if (!girl && Math.abs(x) < mw) v.set(x, 6, 6, x === 0 ? p.skin : '#ffffff'); }
  v.set(-mw - 1, 5, 6, p.lip); v.set(mw + 1, 5, 6, p.lip); v.set(-mw - 1, 6, 6, p.skinD); v.set(mw + 1, 6, 6, p.skinD);
  for (let x = -mw + 1; x <= mw - 1; x++) v.set(x, 3, 6, p.lip);
  // ears
  if (!girl) for (const s of [-1, 1]) { v.set(s * 7, 8, 0, p.skinD); v.set(s * 7, 9, 0, p.skinD); }
  // hair
  if (!girl) {   // Connor: thick tousled dark-brown mop with a fringe falling over the forehead, volume on top
    for (let x = -7; x <= 7; x++) for (let z = -6; z <= 6; z++) for (let y = 11; y <= 19; y++) {
      const r = Math.hypot(x / 7.4, (y - 13) / 6.2, z / 6.8); if (r > 1) continue;
      if (z >= 5 && y < 13) continue;
      const tuft = hash3(x, y, z); if (r > 0.86 && tuft < 0.35) continue;
      v.set(x, y, z, tuft > 0.8 ? p.hairL : tuft < 0.18 ? p.hairD : p.hair);
    }
    for (let x = -7; x <= 6; x++) { const len = 2 + Math.round(hash3(x, 3, 9) * 1.6) + (x < 1 ? 1 : 0); for (let k = 0; k < len; k++) { v.set(x + (k > 1 ? -1 : 0), 14 - k, 6, (x + k) % 3 === 0 ? p.hairL : p.hair); v.set(x, 15 - k, 7, k < 2 ? p.hair : null); } }
    for (let x = -7; x <= 7; x++) for (let z = -5; z <= 6; z++) if (hash3(x, 21, z) > 0.55 && Math.hypot(x / 7, z / 6.5) < 0.95) v.set(x, 20, z, hash3(x, 22, z) > 0.6 ? p.hairL : p.hair);   // fringe (swept to his right)
    for (const s of [-1, 1]) for (let y = 7; y <= 12; y++) v.set(s * 7, y, -1 + (y % 2), p.hair);    // sideburns / sides over ears
    for (let x = -6; x <= 6; x++) for (let y = 6; y <= 11; y++) v.set(x, y, -6, (x + y) % 4 === 0 ? p.hairD : p.hair);   // back
    for (const [x, y, z] of [[-3, 20, 0], [1, 20, 1], [4, 19, -1], [-5, 19, 2], [2, 19, 4], [-1, 20, -3]]) v.set(x, y, z, p.hairL);   // flyaways
  } else {      // Rylee: long, voluminous wavy platinum hair, middle part, falling past the shoulders front and back
    for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 10; y <= 18; y++) {
      const r = Math.hypot(x / 7.2, (y - 12.5) / 5.8, z / 6.8); if (r > 1) continue; if (z >= 5 && y < 14) continue;
      v.set(x, y, z, x === 0 && z > 2 && y > 15 ? p.hairD : hash3(x, y, z) > 0.75 ? p.hairL : p.hair);
    }
    for (let y = -16; y <= 12; y++) {            // long waves: back curtain + two side curtains
      const wave = Math.round(Math.sin(y * 0.55) * 1.2); const flare = y < 2 ? Math.round((2 - y) * 0.18) : 0;
      for (let x = -7 - flare; x <= 7 + flare; x++) for (let z = -8 - flare; z <= -5; z++) { const st = (x * 7 + Math.floor((y + 40) / 6) * 3 + 99) % 5; v.set(x + (z === -8 - flare ? wave : 0), y, z, st === 0 ? p.hairL : st === 3 ? p.hairD : p.hair); }
      if (y <= 11 && y >= -10) for (const s of [-1, 1]) for (let k = 0; k <= 1 + flare; k++) for (let z = -5; z <= (y > 5 ? 1 : y > -3 ? 3 : 1); z++) v.set(s * (6 + k) + (k === 2 + flare ? s * Math.max(0, wave) : 0), y, z, (y + z) % 5 === 0 ? p.hairL : p.hair);
    }
    for (let y = 8; y <= 14; y++) { v.set(-6, y, 5, p.hair); v.set(6, y, 5, p.hair); v.set(-5, y, 6, y > 11 ? p.hair : null); v.set(5, y, 6, y > 11 ? p.hair : null); }   // face-framing strands
  }
  return v;
}
/** Upper arm: pivot at the shoulder (y = 0), hangs to y = -10. */
export function upperArmVox() { const v = new Vox(); v.box(-2, -10, -2, 2, 0, 2, SUIT); v.box(-2, 1, -2, 2, 1, 2, SUIT_L); return v; }
/** Forearm: pivot at the elbow, sleeve, white cuff, hand. */
export function foreArmVox(p) { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, SUIT); v.box(-2, -9, -2, 2, -9, 2, SHIRT); v.box(-1, -13, -2, 1, -10, 2, p.skin); v.box(-2, -12, -1, -2, -11, 0, p.skin); return v; }
/** Thigh: pivot at the hip joint, to y = -13. */
export function thighVox() { const v = new Vox(); v.box(-3, -13, -3, 3, 0, 3, SUIT); for (let y = -13; y <= 0; y++) v.set(0, y, 3, '#121116'); return v; }
/** Shin + polished shoe: pivot at the knee. */
export function shinVox(girl = false) { const v = new Vox(); v.box(-3, -11, -3, 3, 0, 3, SUIT); for (let y = -11; y <= 0; y++) v.set(0, y, 3, '#121116');
  v.box(-3, -14, -3, 3, -12, 5, '#0a0a0c'); v.box(-2, -13, 6, 2, -13, 6, '#0a0a0c'); v.set(-1, -12, 4, '#5a5a66'); v.set(1, -12, 4, '#5a5a66');
  if (girl) v.box(-1, -14, -3, 1, -14, -3, '#0a0a0c'); return v; }
