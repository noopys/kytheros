// Voxel models for the 2026-11-23 Q2 Isner-Mahut scene (q2-isner.js). Imports only the shared kit.
// Players face +x, width along z, y up. Every part is its own Vox with its pivot at the origin, so the scene can swing arms and legs.
import { Vox, rng, hash3 } from './voxel.js';

export const TC = {
  white: '#f4f4ee', whiteD: '#d9dad2', navy: '#1c2f6a', blue: '#2e5fd6', red: '#d8322c', ink: '#17122b', string: '#e9edd6', stringD: '#c9d0b4',
  grassA: '#3d9a35', grassB: '#46a83c', apron: '#2a7a30', apronB: '#2f8734', line: '#f6f6f0', wall: '#14452c', wallL: '#1b5a38', purple: '#5b2f8e', purpleL: '#7a45b4',
  stand: '#1a2152', standL: '#252e6b', ball: '#d4ee3a', ballSeam: '#f7fbe4', gold: '#ffc21a',
};

const ellipse = (v, cx, cy, rx, ry, frame, fill, fillB) => {
  for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    const r = Math.hypot((x - cx) / rx, (y - cy) / ry);
    if (r <= 1.0 && r > 0.72) v.set(x, y, 0, frame); else if (r <= 0.72) v.set(x, y, 0, (x + y) & 1 ? fill : fillB);
  }
};

// ---------- the two players ----------
export const ISNER = { name: 'isner', legH: 15, torsoH: 11, headH: 7, upL: 6, foL: 6, skin: '#dca078', skinD: '#c48560', hair: '#2a1b13', shirt: TC.white, trim: TC.navy, shorts: TC.white, frame: '#15151f', accent: '#ff7a1a' };
export const MAHUT = { name: 'mahut', legH: 10, torsoH: 8, headH: 6, upL: 4.5, foL: 4.5, skin: '#e6b08a', skinD: '#cf936c', hair: '#33201a', shirt: TC.white, trim: TC.red, shorts: TC.white, frame: '#2e5fd6', accent: '#ffffff' };

/** Returns { legN, legF, torso, head, upN, foN, armF, racketMark: [x,y,z in the forearm frame], dims }. Near side = +z. */
export function tennisPlayer(c) {
  const { legH, torsoH, headH, skin, skinD, hair } = c; const isner = c.name === 'isner';
  // legs: pivot at the hip (y 0 = hip), voxels hang down to -legH. Shoe sticks out forward (+x).
  const leg = (z0, tone) => { const v = new Vox();
    for (let y = -1; y >= -legH; y--) for (let x = -1; x <= 0; x++) for (let z = z0; z <= z0 + 1; z++) {
      let col = skin; if (y >= -4) col = c.shorts; else if (y >= -legH + 1 && y <= -legH + 2) col = TC.white; else if (y === -legH) col = tone;
      if (y === -4 && x === -1) col = TC.whiteD; v.set(x, y, z, col);
    }
    v.box(1, -legH, z0, 2, -legH, z0 + 1, TC.white); v.set(2, -legH + 1, z0, TC.whiteD); v.set(2, -legH + 1, z0 + 1, TC.whiteD);
    v.set(-1, -legH, z0, tone); v.set(-1, -legH, z0 + 1, tone); return v; };
  const legN = leg(1, '#ece9e0'), legF = leg(-2, '#ece9e0');
  // torso: y 0..torsoH-1 (0 = waistband), neck voxel on top
  const torso = new Vox();
  for (let y = 0; y < torsoH; y++) for (let x = -1; x <= 1; x++) for (let z = -2; z <= 2; z++) {
    let col = y === 0 ? c.shorts : c.shirt;
    if (y === 0 && Math.abs(z) === 2) col = c.shorts;
    if (y >= 1 && y <= 2 && x === 1) col = TC.whiteD; torso.set(x, y, z, col);
  }
  // collar + trim stripe across the chest (front, near side)
  for (const z of [-2, -1, 0, 1, 2]) torso.set(1, torsoH - 1, z, c.trim);
  torso.set(-1, torsoH - 1, -2, c.trim); torso.set(-1, torsoH - 1, 2, c.trim);
  for (let y = 2; y < torsoH - 2; y++) torso.set(0, y, 2, y === (isner ? 5 : 4) ? c.trim : c.shirt);   // near-side stripe at chest
  torso.set(0, torsoH, 0, skinD); torso.set(1, torsoH, 0, skinD);   // neck
  // head: chin at y 0, face on +x. eyes on the front plane x=2, nose pokes out to x=3.
  const head = new Vox();
  for (let y = 0; y < headH; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
    if ((y === 0) && (Math.abs(x) === 2 && Math.abs(z) === 2)) continue; head.set(x, y, z, skin); }
  const eyeY = headH - 3, hairY = headH - 2;
  for (const z of [-1, 1]) { head.set(2, eyeY, z, '#1b1420'); head.set(2, eyeY + 1, z, hair); }   // eyes + brows
  head.set(2, eyeY + 1, 0, hair);
  head.set(3, eyeY - 1, 0, skinD); head.set(2, eyeY - 1, 0, skinD);                              // nose
  head.set(2, 1, 0, '#a0494a'); head.set(2, 1, -1, '#a0494a'); head.set(2, 1, 1, '#a0494a');    // mouth
  for (const z of [-3, 3]) { head.set(0, eyeY - 1, z, skinD); head.set(0, eyeY, z, skinD); }      // ears
  if (isner) {
    // crew cut: flat top, short sides, thick dark brows, stubbly jaw, long face
    for (let y = hairY; y < headH; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) head.set(x, y, z, hair);
    for (let x = -2; x <= -1; x++) for (let z = -2; z <= 2; z++) for (let y = hairY - 2; y < hairY; y++) head.set(x, y, z, hair);
    for (const z of [-2, 2]) { head.set(0, hairY - 1, z, hair); head.set(1, hairY - 1, z, hair); }
    head.set(2, hairY, 0, skin); head.set(2, hairY, 1, skin); head.set(2, hairY, -1, skin);
    for (const [x, y, z] of [[2, 0, -1], [2, 0, 0], [2, 0, 1], [1, 0, 2], [1, 0, -2], [2, 1, -2], [2, 1, 2], [0, 0, 2], [0, 0, -2]]) head.set(x, y, z, '#b88566');
  } else {
    // Mahut: dark curly mop, blue headband with a tricolour side, leaner face
    for (let y = hairY; y < headH; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) head.set(x, y, z, hair);
    for (let x = -2; x <= -1; x++) for (let z = -2; z <= 2; z++) for (let y = hairY - 2; y < hairY; y++) head.set(x, y, z, hair);
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (hash3(x, z, 5) > 0.45 && (Math.abs(x) === 2 || Math.abs(z) === 2 || hash3(z, x, 9) > 0.5)) head.set(x, headH, z, '#3d281f');
    head.set(0, headH + 1, 0, hair); head.set(-1, headH + 1, 1, hair); head.set(1, headH + 1, -1, hair);
    head.set(-2, hairY + 1, -3, hair); head.set(-2, hairY + 1, 3, hair);
    const band = hairY - 1;  // headband round the forehead
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === 2 || Math.abs(z) === 2) head.set(x, band, z, TC.blue);
    for (let x = -2; x <= 2; x++) head.set(x, band, 2, x < -0.5 ? TC.blue : x < 1 ? TC.white : TC.red);
    head.set(2, band, 0, TC.white); head.set(2, band, 1, TC.red); head.set(2, band, -1, TC.blue);
    head.set(2, eyeY - 1, 0, skinD);
  }
  // arms: pivot at the shoulder. upper arm: sleeve, trim, skin; forearm: skin, wristband, hand, racket.
  const upL = Math.round(c.upL), foL = Math.round(c.foL);
  const upper = () => { const v = new Vox(); for (let y = 0; y > -upL; y--) for (let x = -1; x <= 0; x++) v.set(x, y, 0, y > -3 ? c.shirt : y === -3 ? c.trim : skin); return v; };
  const upN = upper(), upF = upper();
  const fore = (racket) => { const v = new Vox(); for (let y = 0; y > -foL; y--) for (let x = -1; x <= 0; x++) v.set(x, y, 0, y === -foL + 2 ? TC.white : skin);
    v.set(-1, -foL, 0, skin); v.set(0, -foL, 0, skin);
    let rm = [-0.5, -foL - 5, 0];
    if (racket) {
      for (let y = -foL - 1; y >= -foL - 3; y--) { v.set(-1, y, 0, '#202028'); v.set(0, y, 0, y === -foL - 2 ? c.accent : '#202028'); }
      v.set(-1, -foL - 4, 0, c.frame); v.set(0, -foL - 4, 0, c.frame);
      ellipse(v, -0.5, -foL - 4 - 4, 3.0, 4.0, c.frame, TC.string, TC.stringD); v.set(-1, -foL - 4 - 8, 0, c.frame); v.set(0, -foL - 4 - 8, 0, c.frame);
      rm = [-0.5, -foL - 8, 0];
    }
    return { v, rm }; };
  const foN = fore(true), foF = fore(false);
  const armF = new Vox(); armF.add(upF); armF.add(foF.v, 0, -upL, 0);
  return { legN, legF, torso, head, upN, foN: foN.v, armF, racketMark: foN.rm, dims: { legH, torsoH, headH, upL, foL, shoulderY: torsoH - 2, total: legH + torsoH + headH + 1 } };
}

// ---------- the court ----------
/** Grass court, x along the baselines (court x -24..24, z -12..12), top surface at y=-1. Includes mowing stripes, white lines, apron. */
export function court() {
  const v = new Vox(); const X0 = -110, X1 = 110, Z0 = -26, Z1 = 90;
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const inCourt = x >= -24 && x <= 24 && z >= -12 && z <= 12;
    const stripe = Math.floor((x + 100) / 4) & 1;
    let c = inCourt ? (stripe ? TC.grassA : TC.grassB) : (stripe ? TC.apron : TC.apronB);
    if (hash3(x, 0, z) > 0.93) c = inCourt ? '#4cb040' : '#358c38';
    v.set(x, -1, z, c);
  }
  const L = TC.line;
  const hline = (x0, x1, z) => { for (let x = x0; x <= x1; x++) v.set(x, -1, z, L); };
  const vline = (x, z0, z1) => { for (let z = z0; z <= z1; z++) v.set(x, -1, z, L); };
  hline(-24, 24, -12); hline(-24, 24, 12); hline(-24, 24, -9); hline(-24, 24, 9);       // doubles + singles sidelines
  vline(-24, -12, 12); vline(24, -12, 12);                                                // baselines
  vline(-13, -9, 9); vline(13, -9, 9); hline(-13, 13, 0); vline(-24, -1, 1);              // service lines + centre line (x), centre mark
  for (let z = -1; z <= 1; z++) { v.set(-24, -1, z, L); v.set(24, -1, z, L); }
  // worn baseline patches
  for (let x = -26; x <= -20; x++) for (let z = -3; z <= 3; z++) if (hash3(x, 3, z) > 0.5) v.set(x, -1, z, '#6aa24a');
  for (let x = 20; x <= 26; x++) for (let z = -3; z <= 3; z++) if (hash3(x, 4, z) > 0.5) v.set(x, -1, z, '#6aa24a');
  return v;
}

export function net() {
  const v = new Vox();
  for (let z = -12; z <= 12; z++) { for (let y = 0; y <= 3; y++) { const mesh = ((z + y) & 1) === 0; if (y === 3) v.set(0, y, z, TC.white); else if (mesh) v.set(0, y, z, '#aeb8d0'); } }
  for (const z of [-13, 13]) for (let y = 0; y <= 4; y++) v.set(0, y, z, '#0f2b1c');
  v.set(0, 2, 0, TC.white); v.set(0, 1, 0, TC.white);   // centre strap
  return v;
}

export function umpireChair() {
  const v = new Vox(); const W = '#e8e8de', G = '#1d5a35';
  for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = 0; y <= 13; y++) v.set(x, y, z, G);
  for (let y = 3; y <= 13; y += 5) { v.box(-2, y, -2, 2, y, -2, G); v.box(-2, y, 2, 2, y, 2, G); }
  v.box(-3, 14, -3, 3, 14, 3, '#2a6d42'); v.box(-3, 15, -3, -3, 19, 3, '#2a6d42'); v.box(-3, 15, -3, 3, 15, -3, '#2a6d42');
  v.box(-2, 15, -2, 2, 15, 2, '#3a3a48');
  // umpire (white shirt, navy blazer, hat), facing +z (toward the camera)
  v.box(-1, 16, -1, 1, 19, 1, TC.navy); v.box(0, 17, 1, 0, 19, 1, TC.white);
  v.box(-1, 20, -1, 1, 22, 1, '#e8b88e'); v.set(-1, 21, 2, '#1b1420'); v.set(1, 21, 2, '#1b1420'); v.set(0, 20, 2, '#a0494a'); v.set(-1, 21, 1, '#1b1420'); v.set(1, 21, 1, '#1b1420');
  v.box(-2, 23, -2, 2, 23, 2, '#f1efe6'); v.box(-1, 24, -1, 1, 24, 1, '#f1efe6'); v.box(-2, 23, 2, 2, 23, 2, '#3a2f55');
  return v;
}

/** Wimbledon green back wall with purple band, hedge tops and sponsor-less dark panels. */
export function backWall(x0, x1, h = 12) {
  const v = new Vox();
  for (let x = x0; x <= x1; x++) for (let y = 0; y < h; y++) {
    let c = hash3(x, y, 2) > 0.8 ? TC.wallL : TC.wall;
    if (y === h - 3) c = TC.purple; if (y === h - 2) c = TC.white; if (y === h - 1) c = TC.purpleL;
    if (y < 2) c = '#0f3a24'; v.set(x, y, 0, c); v.set(x, y, -1, c); }
  return v;
}

/** Rows of cheering spectators; pose raises arms with the phase (wave). Origin = bottom-left of the row. */
export function crowdRow(x0, x1, seed = 1, raised = false) {
  const v = new Vox(), r = rng(seed); const shirts = ['#f4f4ee', '#d9d4ff', '#ffd6e0', '#c8f0d0', '#ffe9a8', '#bcd8ff', '#ff9aa8', '#9ad8a8', '#e8e0d0', '#8a6cd8'];
  const skins = ['#f0c4a0', '#d99a72', '#a86a48', '#f6d4b6', '#7a4a30', '#e8b088']; const hairs = ['#2a1b13', '#5a3a22', '#c8a060', '#9a9a9a', '#1a1a22', '#e8d8a0'];
  for (let x = x0; x <= x1; x += 3) {
    if (r() < 0.08) continue; const s = shirts[Math.floor(r() * shirts.length)], k = skins[Math.floor(r() * skins.length)], h = hairs[Math.floor(r() * hairs.length)]; const hat = r() < 0.22;
    v.box(x, 0, 0, x + 1, 2, 1, s); v.box(x, 3, 0, x + 1, 4, 1, k); v.box(x, 5, 0, x + 1, 5, 1, hat ? (r() < 0.5 ? '#f1efe6' : '#e8c46a') : h);
    if (hat) { v.set(x - 1, 5, 0, '#f1efe6'); v.set(x + 2, 5, 0, '#f1efe6'); }
    if (raised && r() < 0.5) { v.set(x - 1, 3, 0, k); v.set(x - 1, 4, 0, k); v.set(x + 2, 3, 0, k); v.set(x + 2, 4, 0, k); }
    v.set(x, 4, 2, null);
  }
  return v;
}
export function terrace(x0, x1, depth, h, c1 = TC.stand, c2 = TC.standL) {
  const v = new Vox(); for (let x = x0; x <= x1; x++) for (let y = 0; y < h; y++) for (let z = 0; z < depth; z++) v.set(x, y, z, hash3(x, y, z) > 0.85 ? c2 : c1); return v;
}

export function flagUS() {
  const v = new Vox(); const W = 20, H = 13;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { const stripe = (H - 1 - y) % 2 === 0 ? '#d8322c' : '#f6f6f2'; let c = stripe;
    if (x < 8 && y >= H - 7) c = (x + y) % 2 === 0 && x > 0 && x < 7 && y > H - 7 ? '#f6f6f2' : '#26408b'; v.set(x, y, 0, c); }
  for (let y = -5; y < H + 2; y++) v.set(-1, y, 0, '#cfcfd8'); v.set(-1, H + 2, 0, TC.gold);
  return v;
}
export function flagFR() {
  const v = new Vox(); const W = 20, H = 13;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) v.set(x, y, 0, x < 7 ? '#2146b8' : x < 13 ? '#f6f6f2' : '#d8322c');
  for (let y = -5; y < H + 2; y++) v.set(-1, y, 0, '#cfcfd8'); v.set(-1, H + 2, 0, TC.gold);
  return v;
}

/** Floodlight tower: pole + lamp bank (glow voxels). */
export function floodlight(h = 40) {
  const v = new Vox(); for (let y = 0; y < h; y++) { v.box(0, y, 0, 1, y, 1, '#3a4058'); }
  v.box(-5, h, 0, 6, h + 1, 1, '#2a2f44');
  for (let x = -4; x <= 5; x += 2) for (let y = h + 2; y <= h + 4; y += 2) { v.set(x, y, 1, '#fff6d0', true); v.set(x + 1, y, 1, '#fff6d0', true); v.set(x, y, 0, '#4a5070'); v.set(x + 1, y, 0, '#4a5070'); }
  return v;
}
export function scoreboardClock() {
  const v = new Vox(); const R = 8;
  for (let x = -R - 2; x <= R + 2; x++) for (let y = -R - 2; y <= R + 2; y++) { const r = Math.hypot(x, y);
    if (r <= R + 1.6 && r > R - 0.2) v.set(x, y, 0, '#0f2b1c'); else if (r <= R - 0.2) v.set(x, y, 0, '#f6f2e0'); }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const x = Math.round(Math.sin(a) * (R - 1.5)), y = Math.round(Math.cos(a) * (R - 1.5)); v.set(x, y, 1, '#1b1420'); if (i % 3 === 0) { v.set(x + Math.sign(x) * 0, y, 1, '#c8322c'); } }
  v.set(0, 0, 1, '#1b1420'); return v;
}
export const clockHand = (len, col) => { const v = new Vox(); for (let y = 0; y < len; y++) v.set(0, y, 0, col); return v; };
