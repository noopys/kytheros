// The range answer picker under the question (from #33 on, and /preview).
// Two ways to answer, picked with the switch at the top:
//   Range:           Min and Max boxes, the points that range would earn between them, and a track with two handles.
//                    The track zooms: squeezing the ends zooms in for finer numbers, pulling them out zooms out, and when
//                    you let go it glides so your range fills most of the track. Typing in Min or Max works too.
//   Go for diamond:  one box to type an exact number (the same box as the daily game), for 100 points.
// The scale is the same on every question: 1 to 10,000, logarithmic (1, 10, 100, 1k and 10k are evenly spread).
import { fmt, TIERS } from './core.js';
import { emblemHtml } from './tiers.js';
import { RANGE_MIN as MIN, RANGE_MAX as MAX, rangeTier } from './range-core.js';

const STOPS = [[0, 1], [.15, 10], [.47, 100], [.79, 1000], [1, 10000]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Where a number sits on the full scale, 0 to 1. */
export function pos(n) {
  n = clamp(n, MIN, MAX);
  for (let i = 1; i < STOPS.length; i++) { const [x0, n0] = STOPS[i - 1], [x1, n1] = STOPS[i]; if (n <= n1) return x0 + (x1 - x0) * Math.log(n / n0) / Math.log(n1 / n0); }
  return 1;
}
/** The number at a place on the full scale. */
export function val(p) {
  p = clamp(p, 0, 1);
  for (let i = 1; i < STOPS.length; i++) { const [x0, n0] = STOPS[i - 1], [x1, n1] = STOPS[i]; if (p <= x1) return n0 * Math.pow(n1 / n0, (p - x0) / (x1 - x0)); }
  return MAX;
}
const stepOf = (n) => n < 100 ? 1 : n < 1000 ? 10 : 100;
const nice = (v) => { v = clamp(v, MIN, MAX); const s = stepOf(v); return clamp(Math.round(v / s) * s, MIN, MAX); };
const nextNice = (n) => n >= MAX ? MAX : clamp(Math.floor(n / stepOf(n)) * stepOf(n) + stepOf(n), MIN, MAX);
const prevNice = (n) => n <= MIN ? MIN : Math.max(MIN, Math.ceil(n / stepOf(n - 1)) * stepOf(n - 1) - stepOf(n - 1));
const RANK = { diamond: 4, platinum: 3, gold: 2, silver: 1, bronze: 0 };
// Track colour for each tier (the same colours as the tier emblems).
const COLOR = { diamond: '#9cefff', platinum: '#8ff0e2', gold: '#ffd23f', silver: '#dfe6f2', bronze: '#f2ae7a' };

/** The widest round-numbered range around g that still earns tier t. */
function band(g, t) {
  let lo = g, hi = g;
  for (;;) {
    const c = [];
    if (lo > MIN) c.push([prevNice(lo), hi]);
    if (hi < MAX) c.push([lo, nextNice(hi)]);
    const ok = c.filter(([a, b]) => b > a && RANK[rangeTier(a, b)] >= RANK[t]);
    if (!ok.length) break;
    ok.sort((p, q) => Math.abs(Math.log(p[0] * p[1] / (g * g))) - Math.abs(Math.log(q[0] * q[1] / (g * g))));
    [lo, hi] = ok[0];
  }
  return lo === hi ? (hi < MAX ? [lo, hi + 1] : [lo - 1, hi]) : [lo, hi];
}

// ---- the zooming track ----
const FOLLOW = .35;  // how much the view's edge follows a dragged handle (squeeze zooms in, widen zooms out)
const FILL = .7;     // after you let go, the range glides to fill this much of the track
const ZOOM = .1;     // the most the track zooms in: a tenth of the full scale
const EDGE = 28;     // holding a handle this close to the track's edge keeps widening
const SNAPS = [1, 2, 5, 10, 20, 50, 100];
const ease = (k) => 1 - Math.pow(1 - k, 3);
function slopeAt(v) { // how fast the scale position changes per unit of value, at v
  v = clamp(v, MIN, MAX);
  for (let i = 1; i < STOPS.length; i++) { const [x0, n0] = STOPS[i - 1], [x1, n1] = STOPS[i]; if (v <= n1) return (x1 - x0) / (v * Math.log(n1 / n0)); }
  return 0;
}
// Dragging snaps to steps at least 5px apart on screen, so zooming in gives finer numbers.
function stepAt(v, s, W) { const pxu = slopeAt(v) / s * W, cap = stepOf(v); for (const st of SNAPS) if (st >= cap || st * pxu >= 5) return Math.min(st, cap); return cap; }
const snapV = (v, s, W) => { v = clamp(v, MIN, MAX); const st = stepAt(v, s, W); return clamp(Math.round(v / st) * st, MIN, MAX); };
const below = (n, s, W) => { const st = stepAt(n - .5, s, W); return Math.max(MIN, Math.ceil(n / st) * st - st); };
const above = (n, s, W) => { const st = stepAt(n + .5, s, W); return Math.min(MAX, Math.floor(n / st) * st + st); };
const kfmt = (n) => n >= 1000 ? (n / 1000) + 'k' : String(n);
function tickHtml(a, s, W) {
  const v0 = val(Math.max(0, a)), v1 = val(Math.min(1, a + s)), xOf = (n) => (pos(n) - a) / s * W;
  const placed = []; let out = '';
  const put = (n) => { const x = xOf(n); if (x < -1 || x > W + 1 || placed.some((px) => Math.abs(px - x) < 40)) return; placed.push(x); out += `<span class="tk" style="left:${x / W * 100}%">${kfmt(n)}</span>`; };
  [10000, 1000, 100, 10, 1].forEach((n) => n >= v0 - 1e-9 && n <= v1 + 1e-9 && put(n)); // powers of ten first
  for (const st of [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1]) {
    const first = Math.max(st, Math.ceil(v0 / st) * st); if ((v1 - first) / st > 80) continue;
    for (let n = first; n <= v1 + 1e-9; n += st) put(n);
  }
  // small marks between the labels, as fine as stays 9px apart
  const lows = [v1, ...STOPS.map((z) => z[1] - .01).filter((n) => n > v0 && n < v1)];
  const gap = (st) => Math.min(...lows.map((n) => st * slopeAt(n) / s * W));
  const mst = SNAPS.concat([200, 500, 1000]).find((st) => gap(st) >= 9);
  if (mst) {
    const first = Math.max(mst, Math.ceil(v0 / mst) * mst); let c = 0;
    for (let n = first; n <= v1 && c < 160; n += mst, c++) { const x = xOf(n); if (placed.some((px) => Math.abs(px - x) < 3)) continue; out += `<span class="mt" style="left:${x / W * 100}%"></span>`; }
  }
  return out;
}

let liveObserver = null; // one picker on screen at a time
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch {} };
const digits = (s) => s.replace(/[^0-9]/g, '');

/**
 * Builds the picker inside `root` (the .range-entry box) and drives the form's submit button `go`.
 * Returns { value() }: { lo, hi } as numbers, or null in Go for diamond mode before a number is typed.
 */
export function mountRangePicker(root, go, { unit = '' } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const U = unit ? esc(unit) : '';
  let lo = MIN, hi = MAX, mode = 'range', lastRange = null, lastTier = null, typed = null;
  let a = 0, s = 1;                       // the part of the full scale that's on screen
  let drag = null, anim = null, disp = null, raf = 0, lastT = 0;
  root.innerHTML = `
    <div class="range-caption">
      <div class="rseg" role="group" aria-label="How to answer"><span class="rseg-thumb" aria-hidden="true"></span><button type="button" data-mode="range" aria-pressed="true">Range</button><button type="button" data-mode="exact" aria-pressed="false">Go for diamond</button></div>
    </div>
    <div class="range-bounds"></div>
    <div class="rzoom"><div class="rz-in"><span class="rz-rail"></span><div class="rz-ticks" aria-hidden="true"></div><span class="rz-band"></span>
      <span class="rz-h rz-lo" role="slider" tabindex="0" aria-label="Min" aria-valuemin="${MIN}" aria-valuemax="${MAX}"></span><span class="rz-h rz-hi" role="slider" tabindex="0" aria-label="Max" aria-valuemin="${MIN}" aria-valuemax="${MAX}"></span></div></div>`;
  const zq = root.querySelector('.rzoom'), inn = zq.querySelector('.rz-in'), rail = zq.querySelector('.rz-rail'), ticks = zq.querySelector('.rz-ticks'), bandEl = zq.querySelector('.rz-band');
  const h0 = zq.querySelector('.rz-lo'), h1 = zq.querySelector('.rz-hi');
  const bounds = root.querySelector('.range-bounds'), seg = root.querySelector('.rseg');
  const width = () => inn.getBoundingClientRect().width || 300;
  const tierNow = () => mode === 'exact' ? 'diamond' : rangeTier(lo, hi);
  const lockLabel = '<span aria-hidden="true">✦</span> LOCK IT IN <span aria-hidden="true">✦</span>';

  function paintView() {
    root.dataset.mode = mode; if (mode === 'exact') return;
    const W = width(), t = disp ? disp.t : tierNow();
    const pl = disp ? disp.pl : pos(lo), ph = disp ? disp.ph : pos(hi), q = (p) => (p - a) / s * 100;
    zq.style.setProperty('--tc', COLOR[t]);
    const r0 = Math.max(0, q(0)), r1 = Math.min(100, q(1));
    rail.style.left = r0 + '%'; rail.style.width = (r1 - r0) + '%';
    ticks.innerHTML = tickHtml(a, s, W);
    bandEl.style.left = q(pl) + '%'; bandEl.style.width = (q(ph) - q(pl)) + '%';
    h0.style.left = q(pl) + '%'; h1.style.left = q(ph) + '%';
  }
  function paintRead() {
    const exact = mode === 'exact';
    h0.setAttribute('aria-valuenow', lo); h0.setAttribute('aria-valuetext', fmt(lo));
    h1.setAttribute('aria-valuenow', hi); h1.setAttribute('aria-valuetext', fmt(hi));
    if (bounds.dataset.mode !== mode) {
      bounds.dataset.mode = mode;
      const box = (k, id, label) => `<label class="range-bound"><span class="range-label">${label}</span><span class="inbox"><input id="${id}" data-b="${k}" inputmode="numeric" enterkeyhint="done" autocomplete="off" maxlength="6" aria-label="${label}${U ? ' in ' + U : ''}"></span></label>`;
      bounds.innerHTML = exact
        ? `<label class="inbox"><span class="hash" aria-hidden="true">#</span><input id="gin" data-b="x" inputmode="numeric" enterkeyhint="go" placeholder="0" autocomplete="off" maxlength="6" aria-label="Your exact answer${U ? ' in ' + U : ''}">${U ? `<span class="unit">${U}</span>` : ''}</label>`
        : box('0', 'gin-lo', 'Min') + '<div class="rpts" role="img"></div>' + box('1', 'gin-hi', 'Max');
    }
    bounds.querySelectorAll('input').forEach((inp) => {
      if (document.activeElement === inp) return;
      if (inp.dataset.b === 'x') { inp.value = typed ? fmt(typed) : ''; return; }
      const v = inp.dataset.b === '1' ? hi : lo; inp.value = fmt(v); inp.toggleAttribute('data-wide', String(v).length > 4);
    });
    seg.dataset.mode = mode; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    if (go.innerHTML.trim() !== lockLabel) go.innerHTML = lockLabel;
    if (exact) { lastTier = null; go.disabled = !typed; return; }
    go.disabled = false;
    // Only the medal shows while picking (no points number). It is rebuilt only when the tier changes, so it never flickers.
    const t = tierNow(), rp = bounds.querySelector('.rpts');
    if (t !== lastTier || !rp.firstChild) {
      rp.className = 'rpts rp-' + t;
      rp.innerHTML = emblemHtml(t);
      rp.setAttribute('aria-label', TIERS[t].name);
      if (lastTier && drag) buzz();
    }
    lastTier = t;
  }
  const paint = () => { paintView(); paintRead(); };

  // Where the view should rest: the range fills about 70% of the track, centred.
  function fitTarget() {
    const pl = pos(lo), ph = pos(hi), ns = clamp((ph - pl) / FILL, ZOOM, 1);
    return { a: clamp((pl + ph) / 2 - ns / 2, 0, 1 - ns), s: ns };
  }
  function stopAnim(finish) { if (!anim) return; const A = anim; anim = null; cancelAnimationFrame(A.raf); if (finish) A.step(1); }
  // Glide the view to a new place. The span moves in log steps so the zoom feels even.
  function tween(to, dur = 320) {
    stopAnim(true);
    const s0 = s, c0 = a + s0 / 2, c1 = to.a + to.s / 2;
    const step = (k) => {
      const e = ease(k); s = s0 * Math.pow(to.s / s0, e); a = c0 + (c1 - c0) * e - s / 2;
      if (k >= 1) { a = to.a; s = to.s; disp = null; paint(); } else paintView();
    };
    if (reduce || mode === 'exact') { step(1); return; }
    const t0 = performance.now();
    anim = { step, raf: 0 };
    const frame = (now) => { if (!anim || anim.step !== step) return; const k = Math.min(1, (now - t0) / dur); step(k); if (k < 1) anim.raf = requestAnimationFrame(frame); else anim = null; };
    anim.raf = requestAnimationFrame(frame);
  }
  const settle = () => tween(fitTarget());

  // ---- dragging an end: worked out in a frame where the dragged end is on the left ----
  const toF = (i, p) => i ? 1 - p : p;
  const viewF = (i) => i ? 1 - (a + s) : a;
  function bump(on) {
    if (!on || !drag || drag.bumped) return;
    drag.bumped = true; // the ends can't meet: point at Go for diamond instead
    const b = seg.querySelector('[data-mode="exact"]'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); buzz();
  }
  function setFromF(i, aF, sF, pF, pushing) {
    s = sF; a = i ? 1 - aF - sF : aF;
    const W = width(), want = snapV(val(toF(i, pF)), s, W);
    if (i === 0) { lo = Math.min(want, below(hi, s, W)); bump(pushing || want >= hi); }
    else { hi = Math.max(want, above(lo, s, W)); bump(pushing || want <= lo); }
  }
  // The dragged end stays under your finger and the other end stays where it is on screen.
  // The view's edge on the dragged side follows the drag a little, so squeezing zooms in and widening zooms out.
  function solveF(b, xe, W) {
    const xS = (b.pS - b.a0) / b.s0 * W;
    if (xS < 24) return { aF: b.a0, sF: b.s0, pF: clamp(b.a0 + xe / W * b.s0, 0, 1) };
    xe = Math.min(xe, xS - 1);
    const r = xe / xS, solve = (lam) => ((b.a0 - lam * b.p0) * (1 - r) + r * b.pS) / (1 - lam * (1 - r));
    let lam = FOLLOW, pN = solve(lam);
    if (pN < b.p0) { lam = Math.min(.85, lam * 1.7); pN = solve(lam); }
    let aF = b.a0 + lam * (pN - b.p0), sF = (b.pS - aF) * W / xS;
    if (sF < ZOOM) { sF = ZOOM; aF = b.pS - xS / W * sF; }
    sF = Math.min(sF, 1); aF = clamp(aF, 0, 1 - sF);
    return { aF, sF, pF: clamp(aF + xe / W * sF, 0, 1) };
  }
  function moveHandle(d) {
    const W = d.W, xF = d.i ? W - d.x : d.x, xe = xF - d.offF, r = solveF(d.base, xe, W);
    const xS = (d.base.pS - d.base.a0) / d.base.s0 * W; // where the other end sits on screen
    d.pF = r.pF; setFromF(d.i, r.aF, r.sF, r.pF, xe >= xS - 6);
  }
  // Holding an end near the edge of the track keeps widening that side.
  function edgeHandle(d, dt) {
    const W = d.W, xF = d.i ? W - d.x : d.x, out = EDGE - xF; if (out <= 0) return;
    const depth = clamp(out / EDGE, 0, 1.4), pt = Math.max(0, d.pF - (.06 + .3 * depth * depth) * dt);
    if (pt === d.pF) return;
    const aF0 = viewF(d.i), pS = d.base.pS, xS = (pS - aF0) / s * W, xh = Math.max(0, xF - d.offF);
    if (xS - xh < 20) return;
    const sF = Math.min(1, (pS - pt) * W / (xS - xh)), aF = clamp(pt - xh / W * sF, 0, 1 - sF);
    d.offF = xF - (pt - aF) / sF * W; d.base = { a0: aF, s0: sF, p0: pt, pS }; d.pF = pt;
    setFromF(d.i, aF, sF, pt);
  }
  // Sliding the whole range: the scale stays put and pans when you reach an edge.
  function moveBand(d) {
    const W = d.W, p = a + (d.x - d.off) / W * s;
    let l = snapV(val(p), s, W), h = snapV(l * d.ratio, s, W);
    if (l * d.ratio > MAX) { h = MAX; l = snapV(MAX / d.ratio, s, W); }
    if (h <= l) { if (l >= MAX) { h = MAX; l = below(MAX, s, W); } else h = above(l, s, W); }
    lo = l; hi = h;
    const ph = pos(hi), pl = pos(lo);
    if (ph > a + s) a = Math.min(1 - s, ph - s); if (pl < a) a = Math.max(0, pl);
  }
  function edgeBand(d, dt) {
    const W = d.W, dir = d.x < EDGE ? -1 : d.x > W - EDGE ? 1 : 0; if (!dir) return;
    const depth = clamp((dir < 0 ? EDGE - d.x : d.x - (W - EDGE)) / EDGE, 0, 1.4);
    const na = clamp(a + dir * (.06 + .35 * depth * depth) * s * dt, 0, 1 - s); if (na === a) return;
    a = na; moveBand(d);
  }
  function loop(now) {
    if (!drag) { raf = 0; return; }
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (drag.moved) {
      const before = lo + ',' + hi + ',' + a + ',' + s;
      if (drag.mode === 'h') edgeHandle(drag, dt); else edgeBand(drag, dt);
      if (before !== lo + ',' + hi + ',' + a + ',' + s) paint();
    }
    raf = requestAnimationFrame(loop);
  }

  zq.addEventListener('pointerdown', (e) => {
    if (drag || !e.isPrimary || mode !== 'range' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    stopAnim(true);
    const rr = inn.getBoundingClientRect(), W = rr.width || 300, x = e.clientX - rr.left;
    const X = (p) => (p - a) / s * W, x0 = X(pos(lo)), x1 = X(pos(hi));
    const d = { id: e.pointerId, x, sx: e.clientX, W, moved: false, bumped: false };
    const c0 = x0 - 12, c1 = x1 + 12, d0 = Math.abs(x - c0), d1 = Math.abs(x - c1);
    let i = null;
    if (Math.min(d0, d1) <= 26) i = d0 < d1 ? 0 : d1 < d0 ? 1 : x < (x0 + x1) / 2 ? 0 : 1;
    else if (x > x0 && x < x1) { d.mode = 'band'; d.off = x - x0; d.ratio = hi / lo; }
    else { // a tap beside the range moves the nearer end there
      i = x < x0 ? 0 : 1; const v = snapV(val(a + x / W * s), s, W);
      if (i === 0) lo = Math.min(v, below(hi, s, W)); else hi = Math.max(v, above(lo, s, W));
      d.jumped = true;
    }
    if (i != null) {
      d.mode = 'h'; d.i = i;
      const p0 = pos(i ? hi : lo), xF = i ? W - x : x, xvF = i ? W - X(p0) : X(p0);
      d.offF = d.jumped ? 0 : xF - xvF;
      d.base = { a0: viewF(i), s0: s, p0: toF(i, p0), pS: toF(i, pos(i ? lo : hi)) }; d.pF = d.base.p0;
    }
    drag = d;
    try { zq.setPointerCapture(e.pointerId); } catch {}
    if (d.jumped) paint(); else paintView();
    lastT = performance.now(); if (!raf) raf = requestAnimationFrame(loop);
  });
  zq.addEventListener('pointermove', (e) => {
    const d = drag; if (!d || d.id !== e.pointerId) return;
    d.x = e.clientX - inn.getBoundingClientRect().left;
    if (!d.moved && Math.abs(e.clientX - d.sx) < 3) return;
    d.moved = true;
    if (d.mode === 'h') moveHandle(d); else moveBand(d);
    paint();
  });
  const end = (e) => {
    const d = drag; if (!d || d.id !== e.pointerId) return;
    drag = null; paintRead(); settle();
  };
  zq.addEventListener('pointerup', end); zq.addEventListener('pointercancel', end);
  zq.addEventListener('lostpointercapture', end);
  [h0, h1].forEach((h, i) => h.addEventListener('keydown', (e) => {
    const up = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!up) return;
    e.preventDefault(); const W = width();
    for (let k = 0; k < Math.abs(up); k++) {
      if (i === 0) lo = clamp(up > 0 ? above(lo, s, W) : below(lo, s, W), MIN, below(hi, s, W));
      else hi = clamp(up > 0 ? above(hi, s, W) : below(hi, s, W), above(lo, s, W), MAX);
    }
    paint(); settle();
  }));

  // ---- the switch: the only way to go between one number and a range ----
  function toExact() {
    if (mode === 'exact') return;
    stopAnim(true); lastRange = [lo, hi]; mode = 'exact'; typed = null; paint();
    bounds.querySelector('#gin')?.focus();
  }
  function toRange() {
    if (mode === 'range') return;
    mode = 'range';
    let [l, h] = typed ? (lastRange && lastRange[0] <= typed && typed <= lastRange[1] ? lastRange : band(typed, 'gold')) : lastRange || [MIN, MAX];
    lo = l; hi = h;
    const t = fitTarget(); a = t.a; s = t.s; paint();
  }
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]'); if (!b) return;
    if (b.dataset.mode === 'exact') toExact(); else toRange();
  });

  // ---- typing: Min and Max apply when you press done or leave the box; the exact box applies as you type ----
  function applyTyped(inp) {
    const k = inp.dataset.b, n = parseInt(digits(inp.value), 10);
    if (k === 'x') return;
    if (!n || n < MIN) { paintRead(); return; }
    const v = Math.min(n, MAX);
    if (k === '0') { lo = v; if (lo >= hi) { if (lo >= MAX) { lo = prevNice(MAX); hi = MAX; } else hi = Math.max(lo + 1, nextNice(lo)); } }
    else { hi = v; if (hi <= lo) { if (hi <= MIN) { lo = MIN; hi = MIN + 1; } else lo = Math.min(hi - 1, prevNice(hi)); } }
    paint(); settle();
  }
  bounds.addEventListener('focusin', (e) => { const t = e.target; if (t.matches('input') && t.dataset.b !== 'x') { t.value = digits(t.value); t.select(); } });
  bounds.addEventListener('input', (e) => {
    const t = e.target; if (!t.matches('input')) return;
    t.removeAttribute('aria-invalid');
    const c = digits(t.value).replace(/^0+/, '').slice(0, 5);
    if (t.dataset.b !== 'x') { if (c !== t.value) t.value = c; return; }
    const n = c ? Math.min(MAX, Number(c)) : NaN;
    t.value = c ? fmt(n) : '';
    typed = n >= MIN && n <= MAX ? n : null;
    go.disabled = !typed;
  });
  bounds.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches('input')) return;
    e.preventDefault();
    if (e.target.dataset.b === 'x') { if (typed) go.click(); else nudgeEmpty(); }
    else e.target.blur();
  });
  bounds.addEventListener('focusout', (e) => { if (e.target.matches('input')) applyTyped(e.target); });

  function nudgeEmpty() {
    const box = bounds.querySelector('#gin'); if (!box) return;
    box.setAttribute('aria-invalid', 'true'); box.focus();
    box.closest('.inbox').animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 });
  }

  liveObserver?.disconnect(); liveObserver = null;
  if (typeof ResizeObserver === 'function') {
    let lastW = 0;
    liveObserver = new ResizeObserver(() => { const W = width(); if (Math.abs(W - lastW) > .5) { lastW = W; if (!drag && !anim) paintView(); } });
    liveObserver.observe(inn);
  }
  const t0 = fitTarget(); a = t0.a; s = t0.s;
  paint();

  return {
    /** The answer to send, or null when Go for diamond has no number yet. A Min or Max still being typed counts. */
    value() {
      const ae = document.activeElement;
      if (mode === 'range' && ae && bounds.contains(ae) && ae.dataset.b) applyTyped(ae);
      stopAnim(true);
      if (mode === 'exact') return typed ? { lo: typed, hi: typed } : null;
      // Range mode never sends one number; that is what Go for diamond is for.
      return lo < hi ? { lo, hi } : lo >= MAX ? { lo: MAX - 1, hi: MAX } : { lo, hi: lo + 1 };
    },
    nudgeEmpty,
    get mode() { return mode; },
  };
}
