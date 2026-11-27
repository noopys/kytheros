// Pixel-art block renderer. Every block is drawn on a tiny canvas (1 art pixel = PX css px) and scaled up crisply.
import { ART, drawIcon } from './art.js';
export const PX = 3;
const C = { k: '#17122b', w: '#ffffff', W: '#e9eef7', y: '#ffd23f', Y: '#f2a900', o: '#ff8a1f', r: '#e8403a', R: '#a8231f', g: '#3fbf4a', G: '#237a2c',
  b: '#3b82f6', B: '#1d4fa8', n: '#7a4a24', N: '#4a2a12', s: '#b8c0cc', S: '#6f7a89', p: '#9b6cf0', P: '#5b3aa8', c: '#5fd4f4', t: '#f5deb3', e: '#c9a46a', x: '#2b2b33' };

// Plane colours (every other category's palette lives with its drawing in art.js).
const THEME = { plane: ['#eef2f8', '#c9d1de', '#6f7a89'] };

function px(ctx, x, y, c, w = 1, h = 1) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function bevel(ctx, w, h, theme, top = 0) {
  px(ctx, 0, top, C.k, w, h - top);
  px(ctx, 1, top + 1, theme[1], w - 2, h - top - 2);
  px(ctx, 1, top + 1, theme[0], w - 2, 1); px(ctx, 1, top + 1, theme[0], 1, h - top - 2);
  px(ctx, 1, h - 3, theme[2], w - 2, 2); px(ctx, w - 2, top + 1, theme[2], 1, h - top - 2);
  // knock out corners for a chunky rounded look
  ctx.clearRect(0, top, 1, 1); ctx.clearRect(w - 1, top, 1, 1); ctx.clearRect(0, h - 1, 1, 1); ctx.clearRect(w - 1, h - 1, 1, 1);
}
function drawPlane(ctx, w, h, theme) {
  const O = C.k, L = theme[0], M = theme[1], D = theme[2];
  // slab it rests on
  const slabH = 3, sx = Math.round(w * 0.2), sw = Math.round(w * 0.6);
  px(ctx, sx, h - slabH, '#3a3f52', sw, slabH); px(ctx, sx, h - slabH, '#565c74', sw, 1);
  const fh = Math.max(8, Math.round(h * 0.36)), fy = Math.round(h * 0.34), fx = Math.round(w * 0.08), fw = Math.round(w * 0.8);
  // far wing (behind fuselage, pointing up-left)
  const fwx = Math.round(w * 0.5);
  for (let i = 0; i < Math.round(fh * 0.7); i++) { px(ctx, fwx - i * 2 - 1, fy - i, O, 12, 1); px(ctx, fwx - i * 2, fy - i, D, 10, 1); }
  // tail fin
  const tw = Math.max(6, Math.round(w * 0.11)), th = fy;
  for (let i = 0; i <= th; i++) { const k = i / th; const x0 = fx + Math.round((1 - k) * tw * 0.55); const ww = Math.round(4 + k * tw * 0.75);
    px(ctx, x0, i, O, ww + 2, 1); if (i > 0) px(ctx, x0 + 1, i, i < 3 ? C.r : M, ww, 1); }
  // fuselage
  px(ctx, fx, fy, O, fw, fh); px(ctx, fx + 1, fy + 1, L, fw - 2, fh - 2); px(ctx, fx + 1, fy + fh - 3, M, fw - 2, 2);
  // nose cone (rounded)
  const steps = Math.max(4, Math.round(fh * 0.55));
  for (let i = 0; i < steps; i++) { const cut = Math.round((i * i) / (steps * 0.9)); const top = fy + Math.min(cut, fh / 2 - 1), bot = fy + fh - 1 - Math.round(cut * 0.4);
    if (bot <= top) break; px(ctx, fx + fw + i, top, O, 1, bot - top + 1); if (bot - top > 1) px(ctx, fx + fw + i - 1, top + 1, i < steps - 1 ? L : O, 1, bot - top - 1); }
  px(ctx, fx + fw - 1, fy + 2, '#2b3a5c', 3, 2); px(ctx, fx + fw + 2, fy + 3, '#2b3a5c', 1, 1); // cockpit
  // cheatline stripe + windows
  const sy = fy + Math.round(fh * 0.62); px(ctx, fx + 1, sy, C.r, fw - 2, 1); px(ctx, fx + 1, sy + 1, C.y, fw - 2, 1);
  for (let x = fx + tw + 2; x < fx + fw - 4; x += 3) px(ctx, x, fy + Math.round(fh * 0.28), '#2b3a5c', 2, 2);
  px(ctx, fx + tw - 1, fy + 2, '#2b3a5c', 2, Math.round(fh * 0.45)); // door
  // horizontal stabilizer
  px(ctx, fx - 3, fy + fh - 5, O, tw + 3, 3); px(ctx, fx - 2, fy + fh - 4, M, tw + 1, 1);
  // near wing (sweeps down-left, in front of fuselage)
  const wx = Math.round(w * 0.56), wy = fy + Math.round(fh * 0.55), span = Math.min(h - slabH - 1 - wy, Math.round(h * 0.45)), root = Math.round(w * 0.2);
  for (let i = 0; i < span; i++) { const ww = Math.max(5, root - i); const x0 = wx - i * 2 - ww + root * 0.2; px(ctx, Math.round(x0) - 1, wy + i, O, ww + 2, 1); px(ctx, Math.round(x0), wy + i, i === 0 ? L : M, ww, 1); }
  // engine under the wing
  const ex = wx - Math.round(span * 1.1) - 2, ey = wy + Math.round(span * 0.5); px(ctx, ex, ey, O, 9, 5); px(ctx, ex + 1, ey + 1, C.s, 7, 3); px(ctx, ex + 7, ey + 1, '#3a3f52', 1, 3);
}

/** Returns a canvas (css size w×h) for a themed block: a hand-drawn object resting on a small slab. */
export function blockCanvas(icon, w, h, seed = 1) {
  const cw = Math.max(12, Math.round(w / PX)), ch = Math.max(8, Math.round(h / PX));
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  cv.style.width = cw * PX + 'px'; cv.style.height = ch * PX + 'px';
  const ctx = cv.getContext('2d');
  if (icon === 'plane') { drawPlane(ctx, cw, ch, THEME.plane); return cv; }
  const b = drawIcon(ctx, icon, cw, ch, seed);
  cv.dataset.objLeft = b.x * PX; cv.dataset.objRight = (b.x + b.w) * PX; // css px, so the label can sit beside the object
  return cv;
}

/** The floating purple "?" block. */
export function questionBlock(size = 54) {
  const n = Math.round(size / PX); const cv = document.createElement('canvas'); cv.width = n; cv.height = n;
  cv.style.width = n * PX + 'px'; cv.style.height = n * PX + 'px';
  const ctx = cv.getContext('2d'); bevel(ctx, n, n, ['#b79bff', '#8a63f0', '#4f2fa8']);
  const q = ['.wwww.', 'ww..ww', '....ww', '...ww.', '..ww..', '......', '..ww..'];
  const ox = Math.floor((n - 6) / 2), oy = Math.floor((n - 8) / 2);
  q.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'w') { px(ctx, ox + x + 1, oy + y + 1, '#3a2380'); px(ctx, ox + x, oy + y, '#ffffff'); } }));
  return cv;
}

/** Stone plinth the tower stands on. */
export function plinth(w = 240, h = 27) {
  const cw = Math.round(w / PX), ch = Math.round(h / PX); const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  cv.style.width = cw * PX + 'px'; cv.style.height = ch * PX + 'px';
  const ctx = cv.getContext('2d'); bevel(ctx, cw, ch, ['#8d93a8', '#62687d', '#3a3f52']);
  for (let y = 3; y < ch - 2; y += 3) { px(ctx, 1, y, '#3a3f52', cw - 2, 1); for (let x = (y % 2 ? 3 : 7); x < cw - 2; x += 8) px(ctx, x, y - 2, '#3a3f52', 1, 2); }
  return cv;
}

/** Sample colors for crumble fragments. */
export function themeColors(icon) { const t = icon === 'plane' ? THEME.plane : (ART[icon] || ART.castle).t; return [t[0], t[1], t[2], t[1]]; }

/** Css size for a block that earned `points`. */
export function blockSize(points, icon) {
  const p = Math.max(0, Math.min(150, points));
  const w = Math.round(132 + p * 1.05), h = Math.round(30 + p * 0.33);
  if (icon === 'plane') return { w: w + 30, h: h + 34 };
  // Every drawn object gets a little headroom; compact/tall ones (rocket, balloon, globe…) a bit more so they read.
  const a = (ART[icon] || ART.castle).a;
  return { w, h: a < 1.2 ? Math.max(66, h + 36) : a < 1.8 ? Math.max(60, h + 24) : Math.max(54, h + 16) };
}
