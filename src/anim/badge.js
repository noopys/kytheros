// Result badge: one reusable chunky voxel badge that pops in next to the count when it settles on the guess.
//   red X       over (the block crumbles)
//   green check under and scored
//   gold star   Diamond or Platinum tier (exact, or within 20% under); green check = Gold / Silver; Bronze = no badge
// Used automatically by inline.js for every scene (zero per-scene work). The badge is extruded from a small pixel mask
// and baked once per kind with the voxel tower's shared offscreen renderer (same baked AO / soft shadows / site
// palette as the stacked pieces), so playing it costs only a CSS transform + a tiny 2D particle burst per frame.
// Scoring is untouched: the kind is read from the /api/guess result (res.over, res.points).
import { extrude, bake } from '../stack/voxstack.js';
import { tierFor } from '../core.js';

export const STAR_MIN = 80;   // fallback when only points are known (v2: Platinum = 80)
const OUTLINE = '#17122b';
// site palette (src/pixel.js C): r/R, g/G, y/Y plus a light highlight
export const PAL = {
  x: { hi: '#ff7d6e', body: '#e8403a', lo: '#a8231f', fx: ['#e8403a', '#ff7d6e', '#a8231f', '#ffd23f'] },
  check: { hi: '#7be07f', body: '#3fbf4a', lo: '#237a2c', fx: ['#3fbf4a', '#7be07f', '#237a2c', '#ffffff'] },
  star: { hi: '#fff1a0', body: '#ffd23f', lo: '#f2a900', fx: ['#ffd23f', '#fff1a0', '#f2a900', '#ffffff'] },
};

/** 'x' | 'check' | 'star' | null (no badge: guess 0 scores nothing but isn't over). */
export function outcome(res) {
  if (!res) return null;
  if (res.over === true) return 'x';
  // scoring v2 tiers (core.js): Diamond / Platinum -> star, Gold / Silver -> check, Bronze (0 points) -> no badge
  const tier = res.tier || (Number.isFinite(res.guess) && Number.isFinite(res.answer) ? tierFor(res.guess, res.answer) : null);
  if (tier) return tier === 'bust' ? 'x' : tier === 'diamond' || tier === 'platinum' ? 'star' : tier === 'gold' || tier === 'silver' ? 'check' : null;
  const p = Number(res.points) || 0;
  if (p >= STAR_MIN) return 'star';
  return p > 0 ? 'check' : null;
}

// ---------- pixel masks (17x17, y down) ----------
const N = 17;
const segD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay; const k = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - ax - k * vx, py - ay - k * vy); };
function inStar(px, py) {
  const cx = 8, cy = 8.9, R = 8.4, r = 3.9, pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside; }
  return inside;
}
const MASK = {
  x: (x, y) => x >= 1 && x <= 15 && y >= 1 && y <= 15 && Math.min(segD(x, y, 2, 2, 14, 14), segD(x, y, 14, 2, 2, 14)) <= 2.4,
  check: (x, y) => Math.min(segD(x, y, 2.2, 9, 6.6, 13.2), segD(x, y, 6.6, 13.2, 14.6, 3.4)) <= 2.4,
  star: (x, y) => inStar(x, y),
};
/** Pixel grid { W, H, px } (row 0 = top) with a 1 px dark outline, ready for voxstack's extrude(). */
export function badgePixels(kind) {
  const m = MASK[kind], c = PAL[kind], W = N + 2, H = N + 2;
  const on = (x, y) => x >= 1 && y >= 1 && x <= N && y <= N && m(x - 1 + 0.5 - 0.5, y - 1 + 0.5 - 0.5);
  const px = new Array(W * H).fill(null);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (on(x, y)) {
      const top = !on(x, y - 1) || !on(x - 1, y), bot = !on(x, y + 1) || !on(x + 1, y);
      px[y * W + x] = top && !bot ? c.hi : bot && !top ? c.lo : c.body;
    } else {
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (on(x + dx, y + dy)) { near = true; break; }
      if (near) px[y * W + x] = OUTLINE;
    }
  }
  return { W, H, px };
}

const cache = new Map();
/** Baked sprite { canvas, cssW, cssH } for a kind (cached), or null if WebGL is unavailable. */
export function badgeSprite(kind) {
  if (!PAL[kind]) return null;
  if (!cache.has(kind)) {
    let s = null;
    try { const pix = badgePixels(kind); const m = extrude(pix, { slabRows: 0, slabDepth: 8, objDepth: 8 }); s = bake(m.vox, pix.W, pix.H, m.depth); } catch { s = null; }
    cache.set(kind, s);
  }
  return cache.get(kind);
}
/** Bake all three in idle time (called while the player reads a question with a scene). */
export function warmBadges() {
  const run = () => { for (const k of Object.keys(PAL)) badgeSprite(k); };
  try { (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(run, { timeout: 1200 }); } catch {}
}

// ---------- playback inside the .kyi box ----------
const BADGE_H = 54;   // css px, a bit taller than the 40 px count digits
/**
 * Creates the (hidden) badge for one play. Returns null when there is no badge for this result.
 * pop() starts it (squash/stretch + voxel burst); frame(grow, countScale) each rAF; it fades with the scene via grow.
 */
export function createBadge(box, kind) {
  const spr = badgeSprite(kind); if (!spr) return null;
  const ratio = spr.cssW / spr.cssH; let h = BADGE_H, w = h * ratio;
  const el = document.createElement('div'); el.className = 'kyi-badge'; el.dataset.kind = kind;
  const cv = document.createElement('canvas'); cv.width = spr.canvas.width; cv.height = spr.canvas.height; cv.getContext('2d').drawImage(spr.canvas, 0, 0);
  el.style.width = w + 'px'; el.style.height = h + 'px'; el.appendChild(cv);
  const fx = document.createElement('canvas'); fx.className = 'kyi-fx';
  box.appendChild(fx); box.appendChild(el);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  fx.width = Math.round(box.clientWidth * dpr); fx.height = Math.round(box.clientHeight * dpr);
  const g = fx.getContext('2d');
  // anchor (measured at pop time, when the count shows the guess): beside the count, right if there's room, else left,
  // else under it; kept relative to the count's centre so it rides the count's settle bounce
  const cnt = box.querySelector('.kyi-count'), num = cnt.querySelector('b'), unit = cnt.querySelector('span');
  let bx = 0, by = 0, ax = 0, ay = 0;   // .kyi-count scales about its own centre (bx, by); (ax, ay) = unscaled anchor
  const place = () => {
    const br = box.getBoundingClientRect(), cr = cnt.getBoundingClientRect(), sc = Number(cnt.dataset.sc || 1);
    bx = cr.left - br.left + cr.width / 2; by = cr.top - br.top + cr.height / 2;
    const un = (X, c) => c + (X - c) / sc;
    const nr = num.getBoundingClientRect(), ur = unit.textContent ? unit.getBoundingClientRect() : nr;
    const left = un(Math.min(nr.left, ur.left) - br.left, bx), right = un(Math.max(nr.right, ur.right) - br.left, bx);
    const cy = un(nr.top - br.top + nr.height / 2, by), nh = nr.height / sc, gap = 12;
    ay = cy;
    // beside the count on the roomier side, shrunk to fit (down to 36 px tall); else under the count
    const roomR = br.width - right - gap - 12, roomL = left - gap - Math.max(12, Number(box.dataset.safeL) || 0), room = Math.max(roomR, roomL);
    const fitH = Math.min(BADGE_H, (roomR / ratio >= BADGE_H ? roomR : room) / ratio);
    if (fitH >= 36) { h = fitH; w = h * ratio; ax = (roomR / ratio >= BADGE_H || roomR >= roomL) ? right + gap + w / 2 : left - gap - w / 2; }
    else { ax = br.width / 2; ay = cy + nh / 2 + 6 + h / 2; }
    ay = Math.max(ay, h / 2 + 4);   // never clipped by the stage top
    el.style.width = w + 'px'; el.style.height = h + 'px';
  };
  let t0 = null, parts = [];
  const rot0 = kind === 'star' ? -40 : kind === 'x' ? 25 : -20;
  const api = {
    kind, el,
    get popped() { return t0 !== null; },
    pop(now) {
      if (t0 !== null) return; t0 = now; place();
      const n = 18, col = PAL[kind].fx;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.3, sp = 120 + Math.random() * 170;
        parts.push({ x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, s: 3 + Math.floor(Math.random() * 3) * 1.5, c: col[i % col.length], life: 0.45 + Math.random() * 0.3 }); }
    },
    frame(now, grow = 1, countScale = 1) {
      const x = bx + (ax - bx) * countScale, y = by + (ay - by) * countScale;
      if (t0 === null) { el.style.opacity = 0; return; }
      const s = (now - t0) / 1000;
      const base = 1 - (1 - Math.min(1, s / 0.16)) ** 3;                      // ease-out scale in
      const sq = s > 0.1 ? Math.exp(-8 * (s - 0.1)) * Math.sin((s - 0.1) * 24) : 0;   // squash/stretch wobble on landing
      const sx = base * (1 + 0.28 * sq) * (s < 0.1 ? 0.85 : 1), sy = base * (1 - 0.28 * sq) * (s < 0.1 ? 1.2 : 1);
      const rot = rot0 * (1 - base) * (1 - base) + (kind === 'star' ? 4 * Math.sin(s * 5) * Math.exp(-2 * s) : 0);
      el.style.opacity = grow;
      el.style.transform = `translate(${x - w / 2}px, ${y - h / 2 - 8 * (1 - base)}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
      // voxel burst: little cubes (front + top + side faces) under gravity
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, fx.width, fx.height);
      const dt = Math.min(0.05, api._last ? (now - api._last) / 1000 : 0); api._last = now;
      g.globalAlpha = grow;
      parts = parts.filter((p) => (p.life -= dt) > 0);
      for (const p of parts) {
        p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985;
        const px = Math.round(x + p.x), py = Math.round(y + p.y), z = p.s, d = Math.max(1, Math.round(z / 2));
        g.globalAlpha = grow * Math.min(1, p.life / 0.2);
        g.fillStyle = p.c; g.fillRect(px, py, z, z);
        g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(px + d, py - d, z, d); g.fillRect(px, py - d, d, d);
        g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(px + z, py - d + d, d, z);
      }
    },
  };
  api.frame(performance.now(), 0, 1);
  return api;
}
