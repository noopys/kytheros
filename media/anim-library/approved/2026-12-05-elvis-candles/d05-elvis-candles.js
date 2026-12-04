// Dec 5 (Kytheros Day 26) Q1 answer animation: "Elvis' birthday candles" (A senator asked Jensen Huang if he thinks Elvis is alive. How many years did Elvis live?)
// A Vegas stage under an ELVIS marquee: Elvis (pompadour, sideburns, shades, white jumpsuit with gold belt and flared collar, mic) shakes it behind a
// birthday cake while Sen. Kennedy (white hair, glasses, navy suit, red tie) points and asks "?" and Jensen Huang (black leather jacket, glowing green GPU)
// beams beside him. One candle lights per count step (candle total = the guess, capped at 30; the gold number still runs to the real guess).
// At the guess every flame flares, Elvis strikes the arm-up pose and hearts + sparkles burst. Counts UP from 0; plays for any guess.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'YEARS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 88, NC_MAX = 30;

// ---------------- characters ----------------
// Shared 36-voxel rig. Local x -4..4 body, y 0 (feet) .. 35 (crown), face +z (z = 3 is the face plane). Arms are separate (shoulder pivot, elbow pivot).
function body(c) {
  const v = new Vox();
  for (const s of [-1, 1]) { const x0 = s < 0 ? -4 : 1, x1 = s < 0 ? -1 : 4;
    v.box(x0, 1, -1, x1, 12, 2, c.pants); v.box(x0, 0, -1, x1, 1, 4, c.shoe);
    if (c.flare) v.box(s < 0 ? -5 : 5, 0, -1, s < 0 ? -5 : 5, 4, 2, c.pants); }
  v.box(0, 9, -1, 0, 12, 2, c.pants);
  v.box(-4, 12, -2, 4, 25, 2, c.top);
  v.box(-1, 26, -1, 1, 26, 1, c.skin);
  for (let y = 27; y <= 35; y++) for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if ((y === 27 || y === 35) && (Math.abs(x) === 4 || Math.abs(z) === 3)) continue; if ((y === 28) && Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, y, z, c.skin); }
  v.box(-5, 30, 0, -5, 31, 1, c.skin); v.box(5, 30, 0, 5, 31, 1, c.skin);          // ears
  v.set(0, 30, 4, c.skinD); v.set(0, 31, 4, c.skinD); v.set(0, 29, 4, c.skinD);    // nose
  c.dress?.(v);
  return v;
}
function arm(c, sleeve, sleeve2, hand = true) {
  const up = new Vox(), lo = new Vox();
  up.box(-1, -5, -1, 1, 1, 1, sleeve); if (c.armTrim) up.box(-1, -5, 1, 1, 1, 1, c.armTrim);
  lo.box(-1, -4, -1, 1, 0, 1, sleeve2 || sleeve);
  if (hand) lo.box(-1, -7, -1, 1, -5, 1, c.skin);
  c.handDress?.(lo);
  return [up, lo];
}
const ELVIS = { skin: '#f0c49a', skinD: '#d9a67c', top: '#f1efe6', pants: '#f1efe6', shoe: '#d6d2c6', flare: true, armTrim: '#ffd23a',
  dress(v) { const H = '#17151c', HL = '#3a3646', GOLD = '#ffd23a', GD = '#d99a10', DK = '#0f0b12'; v.set(0, 31, 4, null); v.set(0, 29, 4, null);
    // pompadour: a big swept-up wave with a highlight, black back and sides, long sideburns
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, 35, z, H); v.set(x, 36, z, H); }
    v.box(-4, 36, -3, 4, 36, 3, H); v.box(-4, 37, -2, 4, 37, 3, H); v.box(-3, 37, 4, 3, 37, 4, H); v.box(-3, 38, 0, 3, 38, 5, H); v.box(-2, 39, 2, 2, 39, 6, H); v.box(-4, 36, 3, -4, 36, 4, H); v.box(4, 36, 3, 4, 36, 4, H); v.box(-2, 38, 5, 2, 38, 6, HL); v.box(-1, 39, 4, 1, 39, 6, HL); v.box(-3, 37, 4, -1, 37, 4, HL); v.box(1, 38, 3, 3, 38, 3, HL); v.set(-3, 35, 4, H); v.set(-2, 35, 4, H); v.set(3, 35, 4, H);
    v.box(-4, 28, -3, 4, 34, -3, H); v.box(-4, 32, -2, -4, 34, 2, H); v.box(4, 32, -2, 4, 34, 2, H);
    v.box(-4, 28, 0, -4, 31, 3, H); v.box(4, 28, 0, 4, 31, 3, H); v.box(-4, 28, -3, -4, 31, -1, H); v.box(4, 28, -3, 4, 31, -1, H);
    v.box(-4, 34, 0, 4, 34, 3, H);                                             // hairline over the forehead
    // aviator shades: amber lenses, gold bridge, glints
    for (const s of [-1, 1]) { v.box(s * 1, 31, 4, s * 3, 32, 4, DK); v.set(s * 3, 32, 4, '#5a4020'); v.set(s * 1, 31, 4, '#3a2a18'); v.set(s * 2, 32, 4, '#c8a050'); v.box(s * 4, 32, 2, s * 4, 32, 3, GD); }
    v.set(0, 32, 4, GOLD); v.set(0, 32, 3, GOLD);
    // lip curl: mouth with the famous raised corner
    v.box(-2, 28, 3, 1, 28, 3, '#c25a64'); v.set(2, 29, 3, '#c25a64'); v.set(-2, 29, 3, '#9a3f48'); v.set(1, 27, 3, '#d88a8a');
    // flared high collar (wings) with gold trim and a deep V showing a chain
    v.box(-6, 25, -2, -4, 29, 2, '#f8f8f4'); v.box(4, 25, -2, 6, 29, 2, '#f8f8f4'); v.box(-6, 29, -2, -6, 29, 2, GOLD); v.box(6, 29, -2, 6, 29, 2, GOLD);
    v.box(-4, 25, 2, -3, 27, 3, '#f8f8f4'); v.box(3, 25, 2, 4, 27, 3, '#f8f8f4'); v.box(-4, 27, 3, -3, 27, 3, GOLD); v.box(3, 27, 3, 4, 27, 3, GOLD);
    v.box(-2, 20, 3, 2, 25, 3, '#f0c49a'); v.box(-1, 19, 3, 1, 19, 3, '#f0c49a'); v.box(-1, 21, 3, 1, 21, 3, GOLD); v.set(0, 20, 3, GOLD); v.set(0, 20, 4, GOLD);
    // giant gold belt and buckle, studs, rhinestone stripes down the legs
    v.box(-4, 12, -2, 4, 13, 2, GD); v.box(-4, 14, 2, 4, 14, 3, GOLD); v.box(-3, 12, 3, 3, 14, 3, GOLD); v.box(-2, 12, 4, 2, 14, 4, GOLD); v.box(-1, 13, 4, 1, 13, 4, '#e8403a'); v.set(0, 12, 4, '#4a8aff');
    for (const y of [16, 18, 22]) { v.set(-3, y, 3, GOLD); v.set(3, y, 3, GOLD); }
    for (const s of [-1, 1]) for (let y = 2; y <= 11; y += 3) { v.set(s * 4, y, 1, y % 2 ? '#e8403a' : GOLD); v.set(s * 4 + (y <= 4 ? s : 0), y, 2, GOLD); v.set(s * 1, y, 2, y % 2 ? '#4a8aff' : '#ffd23a'); }
  } };
const HUANG = { skin: '#e2b08a', skinD: '#c99874', top: '#202025', pants: '#16161b', shoe: '#0b0b0d', armTrim: null,
  dress(v) { const H = '#141417'; const W = '#ffffff';
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, 35, z, H); v.set(x, 36, z, H); }
    v.box(-4, 28, -3, 4, 34, -3, H); v.box(-4, 32, -3, -4, 34, 2, H); v.box(4, 32, -3, 4, 34, 2, H); v.box(-4, 34, 0, 4, 34, 3, H); v.box(-4, 28, -3, 4, 31, -3, H); v.box(-3, 36, 1, 4, 37, 3, H); v.box(-2, 37, -1, 3, 37, 2, H); v.box(-4, 33, 1, -3, 34, 3, H); v.set(-3, 34, 3, H); v.set(3, 34, 3, H);
    v.box(-3, 31, 3, -2, 32, 3, '#111'); v.box(2, 31, 3, 3, 32, 3, '#111');           // eyes (a little narrowed by the grin)
    v.box(-3, 33, 4, -1, 33, 4, H); v.box(1, 33, 4, 3, 33, 4, H);                   // brows
    v.box(-2, 28, 3, 2, 29, 3, '#c25a64'); v.box(-2, 29, 3, 2, 29, 3, W); v.box(-3, 29, 3, -3, 29, 3, '#c25a64'); v.box(3, 29, 3, 3, 29, 3, '#c25a64'); v.set(-3, 30, 3, '#c25a64'); v.set(3, 30, 3, '#c25a64'); // big grin with teeth
    // leather jacket: lapels, zip, shoulder highlights, tee collar
    v.box(-4, 12, 3, 4, 13, 3, '#2c2c33'); v.box(-1, 23, 3, 1, 25, 3, '#e9e9ee'); v.box(-3, 18, 3, -2, 25, 3, '#101013'); v.box(2, 18, 3, 3, 25, 3, '#101013'); v.box(-1, 14, 3, -1, 22, 3, '#6b6b78'); v.box(1, 14, 3, 1, 22, 3, '#2a2a30'); v.box(0, 14, 3, 0, 22, 3, '#14141a');
    v.box(-4, 24, 3, -3, 24, 3, '#4a4a55'); v.box(3, 24, 3, 4, 24, 3, '#4a4a55'); v.box(-4, 25, -2, 4, 25, 2, '#33333b'); v.box(-4, 17, 3, -3, 17, 3, '#3b3b44'); v.box(3, 17, 3, 4, 17, 3, '#3b3b44');
  } };
const KENNEDY = { skin: '#f3d1b6', skinD: '#dcae92', top: '#243456', pants: '#1c2845', shoe: '#0e0e12', armTrim: null,
  dress(v) { const W = '#f4f4f2', WD = '#c9c9cc';
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, 35, z, W); v.set(x, 36, z, W); }
    v.box(-4, 28, -3, 4, 34, -3, W); v.box(-4, 31, -3, -4, 34, 2, W); v.box(4, 31, -3, 4, 34, 2, W); v.box(-4, 34, 0, 4, 34, 3, W); v.box(-3, 37, -2, 3, 37, 3, W); v.box(-3, 36, 3, 3, 36, 4, WD); v.box(-4, 33, 1, -4, 34, 3, W); v.box(4, 33, 1, 4, 34, 3, W);
    v.box(-3, 38, -1, 2, 38, 3, WD); v.box(-4, 28, -3, -4, 30, -1, W); v.box(4, 28, -3, 4, 30, -1, W);
    // round dark-rimmed glasses with a glint
    for (const s of [-1, 1]) { v.box(s * 1, 31, 4, s * 3, 31, 4, '#2a2a32'); v.box(s * 1, 33, 4, s * 3, 33, 4, '#2a2a32'); v.box(s * 1, 32, 4, s * 1, 32, 4, '#2a2a32'); v.box(s * 3, 32, 4, s * 3, 32, 4, '#2a2a32'); v.set(s * 2, 32, 4, '#cfe4ff'); v.set(s * 2, 32, 3, '#222'); }
    v.set(0, 32, 4, '#2a2a32'); v.box(-3, 29, 3, 3, 29, 3, WD);
    v.box(-2, 28, 3, 1, 28, 3, '#c9776f'); v.set(2, 28, 3, '#c9776f'); v.set(3, 29, 3, '#c9776f'); v.set(-3, 29, 3, '#c9776f'); // little smile
    // navy suit, white shirt V, red tie, lapels and a flag pin
    v.box(-2, 20, 3, 2, 25, 3, '#f4f4f2'); v.box(-4, 12, 3, 4, 13, 3, '#18233d'); v.box(-4, 15, 3, -3, 25, 3, '#1a2745'); v.box(3, 15, 3, 4, 25, 3, '#1a2745'); v.box(-3, 20, 3, -3, 25, 3, '#18233d'); v.box(3, 20, 3, 3, 25, 3, '#18233d');
    v.box(-1, 21, 4, 0, 25, 4, '#d1262d'); v.box(-1, 14, 4, 0, 20, 4, '#b81e24'); v.box(-1, 15, 4, 0, 16, 4, '#d1262d'); v.set(-1, 13, 4, '#b81e24'); v.set(-3, 22, 4, '#e8e8f4'); v.set(-3, 21, 4, '#d1262d');
    v.box(-1, 12, 3, 1, 14, 3, '#2f4673'); v.set(0, 18, 4, '#7a7a88');
  } };
const GPU = () => { const v = new Vox(); v.box(-4, -1, 0, 4, 2, 1, '#2a2a30'); v.box(-4, -1, 2, 4, 2, 2, '#76b900'); v.box(-4, 2, 0, 4, 2, 2, '#76b900'); for (const x of [-2, 2]) { v.box(x - 1, 0, 2, x + 1, 1, 3, '#0f0f12'); v.set(x, 0, 3, '#76b900'); v.set(x, 1, 3, '#76b900'); } v.box(-4, -2, 0, 4, -2, 1, '#e8c04a'); return v; };
const MIC = () => { const v = new Vox(); v.box(0, -1, 0, 0, 5, 0, '#8a8e9a'); v.box(-1, 5, -1, 1, 7, 1, '#26262c'); v.set(0, 6, 1, '#6a6e7a'); return v; };
const BUBBLE = (glyph) => { const v = new Vox(); v.box(-7, 0, 0, 7, 11, 1, '#ffffff'); v.box(-8, 1, 0, -8, 10, 1, '#ffffff'); v.box(8, 1, 0, 8, 10, 1, '#ffffff'); v.box(-3, -1, 0, -1, -1, 1, '#ffffff'); v.box(-2, -2, 0, -2, -2, 1, '#ffffff'); v.box(-7, 0, 0, 7, 0, 0, '#d4d6e6');
  const G = { '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'], '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'] }[glyph];
  G.forEach((r, i) => [...r].forEach((b, x) => { if (b === '1') { v.box(-5 + x * 2 - 0, 10 - i, 2, -5 + x * 2 + 1 - 1, 10 - i, 2, '#d1262d'); v.box(-5 + x * 2, 10 - i, 2, -4 + x * 2, 10 - i, 2, '#d1262d'); } })); return v; };
const GLY = { E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'], I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'] };
function marquee() { const v = new Vox(); const W = 23, Hh = 10;
  v.box(-W, 0, 0, W, Hh, 0, '#5a0f1c'); v.box(-W, 0, 1, W, 0, 1, '#ffd23a'); v.box(-W, Hh, 1, W, Hh, 1, '#ffd23a'); v.box(-W, 0, 1, -W, Hh, 1, '#ffd23a'); v.box(W, 0, 1, W, Hh, 1, '#ffd23a');
  let x0 = -14; for (const ch of 'ELVIS') { GLY[ch].forEach((r, i) => [...r].forEach((b, x) => { if (b === '1') v.set(x0 + x, 9 - i, 1, '#ffe27a', true); })); x0 += 6; }
  return v; }
function curtain(h, flip) { const v = new Vox(); for (let x = 0; x < 9; x++) { const c = ['#9d1224', '#c01c30', '#7e0e1c', '#b4182b'][x % 4]; for (let y = 0; y < h; y++) v.box(flip ? -x : x, y, 0, flip ? -x : x, y, 2 + ((x % 2) ? 0 : 1) + (y < 4 ? 0 : 0), c); } for (let x = 0; x < 9; x++) v.box(flip ? -x : x, h - 1, 0, flip ? -x : x, h - 1, 3, '#ffd23a'); return v; }
function stageUnused() { const v = new Vox(); for (let x = -46; x <= 46; x++) for (let z = -16; z <= 22; z++) { const pl = Math.floor((x + 100) / 4) % 2; for (let y = -3; y <= 0; y++) v.set(x, y, z, y === 0 ? (pl ? '#b27a44' : '#a36d3a') : '#5a3a20'); } v.box(-46, -4, 22, 46, -3, 22, '#ffd23a'); return v; }
function cake() { const v = new Vox(); const disc = (r, y0, y1, col, col2) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z); if (d > r + 0.3) continue; for (let y = y0; y <= y1; y++) v.set(x, y, z, y === y1 && col2 ? col2 : col); } };
  disc(25, -9, -8, '#ffd23a'); disc(24, -7, -4, '#ff8fbf', '#ffffff'); disc(22, -3, 0, '#5a3220', '#7a4a2c');
  for (let a = 0; a < 90; a++) { const an = a / 90 * 6.283; const r = 24.2; v.set(Math.round(Math.cos(an) * r), -4 - (a % 3 === 0 ? 2 : a % 2 ? 1 : 0), Math.round(Math.sin(an) * r), '#ffffff'); }
  for (let a = 0; a < 120; a++) { const an = a / 120 * 6.283; v.set(Math.round(Math.cos(an) * 24.2), -6, Math.round(Math.sin(an) * 24.2), ['#ffd23a', '#58e0ff', '#a58bff', '#ffffff'][a % 4]); }
  for (let a = 0; a < 70; a++) { const an = a / 70 * 6.283; v.set(Math.round(Math.cos(an) * 22.2), -1 - (a % 2), Math.round(Math.sin(an) * 22.2), a % 2 ? '#ff9ec7' : '#ffffff'); }
  for (let a = 0; a < 40; a++) { const an = hash3(a, 1, 9) * 6.283, r = hash3(a, 2, 9) * 19; /* sprinkles */ v.set(Math.round(Math.cos(an) * r), 0, Math.round(Math.sin(an) * r), ['#ffd23a', '#ff5fa2', '#58e0ff'][a % 3]); }
  return v; }
function candleVox(c1, c2) { const v = new Vox(); for (let y = 0; y < 5; y++) v.set(0, y, 0, y % 2 ? c2 : c1); v.set(0, 5, 0, '#2a2a30'); return v; }
const flameVox = () => { const v = new Vox(); v.set(0, 0, 0, '#ff9a1f', true); v.set(0, 1, 0, '#ffd23a', true); v.set(0, 2, 0, '#fff3b0', true); return v; };
const heartVox = (c) => { const v = new Vox(); const r = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; r.forEach((row, i) => [...row].forEach((b, x) => { if (b === '1') v.set(x - 3, 5 - i, 0, c, true); })); return v; };
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };

const CAKE_S = 1.6, CAND_S = 1.5, CZ = 4, RING = 21;
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 42, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NC = Math.min(NC_MAX, Math.max(0, to));                // candles on the cake (one per year up to 30)
  const tIgn = (k) => { const lv = (k + 1) / Math.max(1, NC); return c0 + (c1 - c0) * (0.5 * lv + 0.5 * (1 - Math.pow(1 - lv, 1 / 3))) - 0.02; };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const stdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.04, envMapIntensity: 0.6 }); disposables.push(stdMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = stdMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  // warm glow + spotlight cones behind the stage
  const glowTex = gradTex([[0, 0.6], [0.5, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, col, x, y, z) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); scene.add(h); disposables.push(h.geometry, h.material); return h; };
  const halo = mkHalo(150, '#d02a4a', 0, 14, -30), halo2 = mkHalo(90, '#ffd88a', 0, 12, -25); halo2.material.opacity = 0.7;
  const cones = [-1, 1].map((s) => { const g = new THREE.CylinderGeometry(1.5, 15, 62, 16, 1, true); const m = new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const c = new THREE.Mesh(g, m); c.position.set(s * 20, 12, -8); c.rotation.z = -s * 0.2; scene.add(c); disposables.push(g, m); return c; });

  const world = new THREE.Group(); scene.add(world);
  for (const [s_, x] of [[0, -44], [1, 44]]) { const cu = objOf(geoOf(curtain(64, !!s_), { jitter: 0.03, scale: 1.1, center: [0, 0, 0] })); cu.position.set(x, -22, -14); world.add(cu); }
  const mq = objOf(geoOf(marquee(), { jitter: 0.02, scale: 1.9, center: [0, 0, 0] })); mq.position.set(0, 41, -15); world.add(mq);
  const bulbV = new Vox(); bulbV.set(0, 0, 0, '#fff4c0', true); const bulbG = geoOf(bulbV, { jitter: 0, scale: 1.0 });
  const bulbs = []; { const w = 23 * 1.9 + 2, h = 10 * 1.9; const pts = []; for (let x = -w; x <= w; x += 4.3) { pts.push([x, -1.5]); pts.push([x, h + 1.5]); } for (let y = 3; y < h; y += 4.3) { pts.push([-w, y]); pts.push([w, y]); }
    pts.forEach(([x, y]) => { const m = new THREE.Mesh(bulbG.solid || bulbG.glow, glowMat); m.position.set(x, 41 + y, -13.4); world.add(m); bulbs.push(m); }); }

  const build = (cfg, sc, x, z, extra = {}) => {
    const g = new THREE.Group(); g.position.set(x, GY, z); world.add(g);
    const bo = objOf(geoOf(body(cfg), { jitter: 0.02, scale: sc, center: [0, 0, 0] })); g.add(bo);
    const mk = (side, sleeve) => { const [up, lo] = arm(cfg, sleeve, cfg.sleeve2, true); const sh = new THREE.Group(); sh.position.set(side * 6 * sc, 24 * sc, 0); g.add(sh); sh.add(objOf(geoOf(up, { jitter: 0.02, scale: sc, center: [0, 0, 0] })));
      const el = new THREE.Group(); el.position.set(0, -5.5 * sc, 0); sh.add(el); el.add(objOf(geoOf(lo, { jitter: 0.02, scale: sc, center: [0, 0, 0] }))); return { sh, el }; };
    const aL = mk(-1, cfg.top), aR = mk(1, cfg.top);
    return { g, bo, aL, aR, sc };
  };
  const GY = 1.2; const elvis = build(ELVIS, 1.25, 0, -2);
  const huang = build(HUANG, 0.82, 26, 9), kennedy = build(KENNEDY, 0.82, -26, 9);
  { const mic = objOf(geoOf(MIC(), { jitter: 0.02, scale: 1, center: [0, 0, 0] })); mic.position.set(0, -6.2, 1.5); mic.rotation.x = 1.2; elvis.aR.el.add(mic); }
  const gpu = objOf(geoOf(GPU(), { jitter: 0.02, scale: 0.95, center: [0, 0, 0] }), stdMat, true, false); gpu.position.set(0, -6.5 * 0.7, 1.4); gpu.rotation.set(0.2, 0, 0.1); huang.aL.el.add(gpu);
  const gpuGlow = new THREE.PointLight('#76b900', 0, 40); gpuGlow.position.set(0, 3, 4); gpu.add(gpuGlow);
  const bubQ = objOf(geoOf(BUBBLE('?'), { jitter: 0.02, scale: 1.1, center: [0, 0, 0] }), glowMat, false, false); world.add(bubQ);
  const bubB = objOf(geoOf(BUBBLE('!'), { jitter: 0.02, scale: 1.1, center: [0, 0, 0] }), glowMat, false, false); world.add(bubB);

  // cake in front of Elvis
  const cakeG = objOf(geoOf(cake(), { jitter: 0.02, scale: CAKE_S, center: [0, 0, 0] })); cakeG.position.set(0, 0.8 - 0.0, CZ); world.add(cakeG);
  const CY = 0.8;
  const candGeo = [['#ff5fa2', '#ffffff'], ['#58e0ff', '#ffffff'], ['#ffd23a', '#ffffff'], ['#a58bff', '#ffffff']].map(([a, b]) => geoOf(candleVox(a, b), { jitter: 0.02, scale: CAND_S, center: [0, 0, 0] }));
  const flameG = geoOf(flameVox(), { jitter: 0, scale: 2.0, center: [0, 0, 0] });
  const pos = []; { const nOut = NC, nIn = 0; for (let i = 0; i < nOut; i++) { const a = i / nOut * 6.283 + 0.3; pos.push([Math.cos(a) * RING * CAKE_S, Math.sin(a) * RING * CAKE_S]); } for (let i = 0; i < nIn; i++) { const a = i / nIn * 6.283 + 0.9; pos.push([Math.cos(a) * 4.2 * CAKE_S, Math.sin(a) * 4.2 * CAKE_S]); } }
  // light the candles back-to-front around the ring so the lit ones build visibly
  const order = pos.map((p, i) => i).sort((a, b) => Math.atan2(pos[a][1], pos[a][0]) - Math.atan2(pos[b][1], pos[b][0]) || a - b);
  const candles = order.map((pi, k) => { const [px, pz] = pos[pi]; const c = new THREE.Mesh(candGeo[k % 4].solid, stdMat); c.castShadow = true; c.position.set(px, CY, CZ + pz); world.add(c);
    const f = new THREE.Mesh(flameG.glow || flameG.solid, glowMat); f.position.set(px, CY + 5.7 * CAND_S, CZ + pz); f.scale.setScalar(0.001); world.add(f); return { c, f, ti: tIgn(k), ph: hash3(k, 3, 7) * 6.28 }; });
  const flameLight = new THREE.PointLight('#ffb050', 0, 60); flameLight.position.set(0, CY + 12, 20); world.add(flameLight);
  const heartG = ['#ff4f8a', '#ff7aa8', '#ffd23a'].map((c) => geoOf(heartVox(c), { jitter: 0, scale: 0.7, center: [0, 0, 0] }));
  const NH = 12; const hearts = Array.from({ length: NH }, (_, i) => { const m = new THREE.Mesh(heartG[i % 3].glow || heartG[i % 3].solid, glowMat); m.visible = false; world.add(m); return { m, a: (hash3(i, 1, 5) - 0.5) * 1.6, sp: 26 + hash3(i, 2, 5) * 22, d: hash3(i, 3, 5) * 0.25, x0: (hash3(i, 4, 5) - 0.5) * 10 }; });

  // lights
  scene.add(new THREE.HemisphereLight('#ffd9c8', '#3a1a30', 0.95));
  const key = new THREE.DirectionalLight('#fff0dc', 2.8); key.position.set(-30, 60, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 10, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff6a90', 1.3); rim.position.set(50, 25, -35); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#7fa0ff', 0.6); rim2.position.set(-50, -10, 20); scene.add(rim2);

  // overlay sparkles
  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true);
  const COLS = ['#ffd23a', '#ff6fa8', '#58e0ff', '#ffffff'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 34, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.24, 1).normalize(); const target = new THREE.Vector3(0, 0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.38; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const burstO = new THREE.Vector3();

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1, kin = smooth(seg(t, 0, 0.3));
    const fin = to > from ? ts : -1; const fk = fin > 0 ? Math.min(1, fin / 0.7) : 0;
    const beat = Math.sin(t * 9.5);
    // Elvis: hip swivel and knee bob, mic hand up, free arm swinging; arm-up jump at the end
    const hop = fin > 0 && fin < 0.7 ? Math.sin(fk * Math.PI) * 6 * Math.exp(-0.8 * fin) : 0;
    const E = elvis; E.g.position.y = GY + Math.abs(Math.sin(t * 4.75)) * 0.9 * (fin > 0 ? 0 : 1) + hop; E.g.position.x = Math.sin(t * 4.75) * 0.9 * (1 - fk);
    E.bo.rotation.z = Math.sin(t * 4.75) * 0.07 * (1 - fk); E.g.rotation.y = Math.sin(t * 2.3) * 0.12 * (1 - fk);
    E.aR.sh.rotation.set(-0.9, 0, -0.18); E.aR.el.rotation.set(-1.7 - 0.12 * Math.sin(t * 9.5), 0, 0.2);
    const pose = fin > 0 ? smooth(seg(fin, 0, 0.25)) : 0;
    E.aL.sh.rotation.set(0, 0, lerp(-0.35 - 0.28 * Math.sin(t * 4.75 + 1), -2.6, pose)); E.aL.el.rotation.set(0, 0, lerp(0.1, 0, pose));
    E.aR.sh.rotation.z = lerp(-0.18, 2.3, pose); E.aR.sh.rotation.x = lerp(-0.9, 0, pose); E.aR.el.rotation.x = lerp(-1.7, 0, pose); E.aR.el.rotation.z = lerp(0.2, 0, pose);
    // Kennedy: bobs, points up asking; bubble "?" pops over his head, flips to the "!" bubble at the end over Huang
    const K = kennedy, Hn = huang;
    K.g.position.y = GY + Math.sin(t * 5.2) * 0.3 + (fin > 0 ? hop * 0.6 : 0); K.g.rotation.y = 0.35 + 0.05 * Math.sin(t * 2);
    K.aR.sh.rotation.set(0, 0, lerp(2.0 + 0.1 * Math.sin(t * 7), 2.7, pose)); K.aR.el.rotation.set(0, 0, -0.15);
    K.aL.sh.rotation.set(-0.5, 0, 0.1); K.aL.el.rotation.set(-1.1, 0, 0);
    Hn.g.position.y = GY + Math.sin(t * 5.2 + 1) * 0.3 + (fin > 0 ? hop * 0.6 : 0); Hn.g.rotation.y = -0.35 + 0.05 * Math.sin(t * 2.2);
    Hn.aL.sh.rotation.set(-0.35, 0, lerp(-0.45 - 0.05 * Math.sin(t * 3), -2.5, pose)); Hn.aL.el.rotation.set(-0.9, 0, lerp(0, 0.1, pose));
    Hn.aR.sh.rotation.set(0, 0, lerp(0.25 + 0.15 * Math.sin(t * 6), 1.4, pose)); Hn.aR.el.rotation.set(0, 0, 0);
    gpuGlow.intensity = 60 + 140 * pose; 
    // speech bubbles
    const qk = smooth(seg(t, 0.05, 0.35)) * (1 - smooth(seg(t, c1 - 0.05, c1 + 0.15)));
    bubQ.position.set(-26, 33 + Math.sin(t * 4) * 0.8, 10); bubQ.scale.setScalar(Math.max(0.001, qk) * (1 + 0.12 * Math.sin(t * 8))); bubQ.visible = qk > 0.01; bubQ.rotation.z = -0.08;
    const bk = smooth(seg(fin, 0.1, 0.4)) * (1 - smooth(seg(t, TL.outStart - 0.15, TL.outStart + 0.05)));
    bubB.position.set(26, 33 + Math.sin(t * 4) * 0.8, 10); bubB.scale.setScalar(Math.max(0.001, bk) * (1 + 0.1 * Math.sin(t * 10))); bubB.visible = fin > 0 && bk > 0.01; bubB.rotation.z = 0.08;
    // candles
    let lit = 0;
    candles.forEach((c, i) => { const u = (t - c.ti) / 0.16; if (u < 0 || to <= from) { c.f.scale.setScalar(0.001); return; } lit++; const pop = 1 + 0.45 * Math.exp(-5 * (t - c.ti)) * Math.sin(Math.min(1, u) * 3.14 + 0.2); const flare = fin > 0 ? 1 + 0.7 * Math.exp(-4 * fin) * Math.sin(Math.min(1, fin * 6) * 3.14) : 1;
      const fl = 1 + 0.12 * Math.sin(t * 22 + c.ph); c.f.scale.set(Math.min(1, u) * pop * fl * flare, Math.min(1, u) * pop * flare * (1 + 0.18 * Math.sin(t * 17 + c.ph * 2)), Math.min(1, u) * pop * fl * flare); });
    flameLight.intensity = (to > from ? (lit / Math.max(1, NC)) * 120 : 0) + 300 * (fin > 0 ? Math.exp(-5 * fin) : 0);
    bulbs.forEach((b, i) => { const on = fin > 0 && fin < 0.9 ? (Math.floor(t * 18) + i) % 2 === 0 : (Math.floor(t * 7) + i) % 3 !== 0; b.scale.setScalar(on ? 1 : 0.45); });
    hearts.forEach((h) => { const u = (fin - h.d) / 1.0; if (u < 0 || u > 1 || fin < 0) { h.m.visible = false; return; } h.m.visible = true; h.m.position.set(h.x0 + h.a * h.sp * u, 20 + 10 * u + h.sp * u * 0.8, 24); h.m.scale.setScalar(Math.sin(Math.min(1, u * 1.6) * 1.57) * (1 - u * 0.4)); });
    // finale burst around Elvis
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 - 0.02, c1 + 0.85); const rt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (4 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && to > from; const dx = Math.cos(p.a) * r, dy = Math.sin(p.a) * r * 0.9 - tt * tt * 6;
        a.setXYZ(i, vis ? burstO.x + rt.x * dx + up.x * dy : -999, vis ? burstO.y + rt.y * dx + up.y * dy : -999, vis ? burstO.z + rt.z * dx + up.z * dy : -999); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    halo2.material.opacity = 0.5 + 0.25 * lv + 0.3 * (fin > 0 ? Math.exp(-3 * fin) : 0); halo.material.opacity = 0.7 + 0.2 * lv;
    cones.forEach((c, i) => { c.material.opacity = 0.085 + 0.03 * Math.sin(t * 3 + i) + 0.1 * (fin > 0 ? Math.exp(-3 * fin) : 0); });
    world.position.y = lerp(-3, 0, kin) - 25; 
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // overlay burst origin: Elvis' chest in camera (ortho) units
    { const w = new THREE.Vector3(0, 27, 3); elvis.g.localToWorld(w); burstO.copy(w); }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createElvisCandles = createScene;
