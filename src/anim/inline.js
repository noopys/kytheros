// Plays a scene in place inside the game's tower stage (#stage): transparent canvas over the site's starry sky,
// the count in the site's gold pixel numbers + unit. The tower fades out while the scene plays and comes back after.
// Tap/click (or any key) skips. Scene contract: see README.md. Any error -> cleans up and resolves, so the normal turn flow always continues.
import './inline.css';
import { createBadge, outcome, badgeSprite } from './badge.js';
import { playOverFlash } from './over-flash.js';
export { warmBadges } from './badge.js';
const fmt = (n) => { n = Number(n); return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '0'; };
// Build cap (registry `cap`, only for scenes that build one object per unit): the scene is built for min(guess, cap) so a huge guess
// can never freeze it; the on-screen counter is mapped back onto the REAL guess (the last tick is always the real number).
const visTo = (to, cap) => (cap != null && Number.isFinite(cap) && to > cap ? Math.max(0, Math.round(cap)) : to);
const realCount = (c, vto, to) => (vto >= to || !(vto > 0) ? c : c >= vto ? to : Math.min(to, Math.floor(c * to / vto)));
const easeIO = (k) => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const lowEnd = () => {
  try { return matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4; } catch { return true; }
};

const HOLD = 0.25;   // extra seconds of hold so the result badge reads (scene clock runs at half speed for 2*HOLD after it pops)

function holdVisibleFrame(sc, frame) {
  let best = 0;
  for (let x = 0; x <= sc.D + 1e-6; x += 0.04) {
    const s = sc.update(x);
    if ((s.fadeOut ?? 0) < 0.02) best = x;
  }
  frame(best);
  sc.render();
  const b = document.querySelector('.kyi-badge');
  if (b) b.style.opacity = '1';
}

// The Daily Dash sign sits fixed in the stage's top-left corner (it never moves). While a scene plays, keep the count,
// unit and result badge clear of it: centre the count in the space right of the sign (leaving room for the badge on the
// right) and shrink the digits only if the widest number + unit + badge won't fit. Layers (inline.css): scene canvas <
// sign < count/badge, so the sign is never painted over by a scene and the settle bounce never hides a digit. No sign (hidden/finished) -> unchanged.
const BADGE_ROOM = 66;   // 12 px gap + ~46 px badge + 8 px margin
function clearSign(stage, box, cnt, num, widestText, hasBadge) {
  const sign = stage.querySelector('.dashsign');
  const br = box.getBoundingClientRect(), sr = sign && !sign.hidden ? sign.getBoundingClientRect() : null;
  if (!sr || !sr.width || sr.top - br.top > 120) { fitOnly(cnt, num, widestText, br.width - 16 - (hasBadge ? 2 * BADGE_ROOM : 0)); return; }
  const L = Math.ceil(sr.right - br.left + 12), R = br.width - 4 - (hasBadge ? BADGE_ROOM : 8);
  if (R - L < 80) return;
  box.dataset.safeL = String(L);
  cnt.style.left = L + 'px'; cnt.style.right = (br.width - R) + 'px';
  fitOnly(cnt, num, widestText, R - L);
}
// shrink the digits (and unit) only if the widest label won't fit in `avail` px. Floor 0.3 so very long exact labels
// (e.g. '$3.791234567B') still fit a phone; typical labels never shrink.
function fitOnly(cnt, num, widestText, avail) {
  if (!(avail > 0)) return;
  const unit = cnt.querySelector('span'), shown = num.textContent;
  num.textContent = widestText;
  const rowW = num.offsetWidth + (unit.textContent ? 8 + unit.offsetWidth : 0);
  num.textContent = shown;
  if (rowW * 1.1 > avail) {   // 1.1: room for most of the settle bounce (scale up to 1.22 about the centre)
    const k = Math.max(0.3, avail / (rowW * 1.1));
    num.style.fontSize = (40 * k).toFixed(1) + 'px';
    unit.style.fontSize = Math.max(9, 14 * k).toFixed(1) + 'px'; unit.style.marginLeft = (8 * k).toFixed(1) + 'px';
  }
}

// ---- instant start ----------------------------------------------------------------------------------------------
// Building a scene (voxel meshing, renderer, first shader compile) takes a few hundred ms, which used to happen only
// after "Stack It" AND after the /api/guess round trip. Now (the scene itself is unchanged):
//  - playInline starts the scene at once and lets the result badge join when /api/guess answers (see main.js).
//  - prepareScene: once the player has typed a number and paused, the real scene for that exact guess is built on a
//    detached canvas (then firstFrame() renders it once, in a separate task, to compile the shaders); playInline adopts
//    it if the guess is unchanged at submit, otherwise it is disposed.
const loseGL = (cv) => { try { (cv.getContext('webgl2') || cv.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} };
function stageSize() {
  const stage = document.getElementById('stage'); if (!stage) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const h0 = stage.clientHeight, maxH = parseFloat(getComputedStyle(stage).maxHeight) || 420, H1 = Math.max(h0, maxH);
  return { stage, h0, H1, W: Math.round(stage.clientWidth * dpr), H: Math.round(H1 * dpr), dpr };
}
export function prepareScene(mod, { from = 0, to, cap = null }) {
  const create = mod.createScene || mod.default; const z = stageSize();
  if (!z || typeof create !== 'function' || !z.W) return null;
  const cv = document.createElement('canvas'); cv.width = z.W; cv.height = z.H; cv.className = 'kyi-cv'; let sc = null;
  try { performance.mark('ky:prep0'); sc = create({ canvas: cv, W: z.W, H: z.H, from, to: visTo(to, cap), lite: lowEnd() }); performance.mark('ky:prep1'); }
  catch { try { sc?.dispose(); } catch {} loseGL(cv); return null; }
  return { sc, cv, W: z.W, H: z.H, from, to, firstFrame() { sc.update(0); sc.render(); }, dispose() { try { sc.dispose(); } catch {} loseGL(cv); } };
}
let activeSkip = null;
/** Ends the animation that is playing right now (used when the guess request fails mid-scene). */
export function skipActive() { try { activeSkip?.(); } catch {} }

// keep: true -> the scene stays on its last fully visible frame after it plays (no fade back) and playInline resolves with a
// release() function that clears it (main.js calls it when the next question opens). No result badge in that mode:
// main.js shows the x/100 score box instead.
export async function playInline(mod, { q, from, to, cap = null, res: resIn, prep = null, keep = false }) {
  let held = null;
  to = Math.max(0, Math.round(Number(to) || 0)); const vto = visTo(to, cap);
  performance.mark('ky:play');
  // res may still be in flight (the scene starts the instant the player submits); resv holds it once it is here
  let resv = null, resFail = false, resDone = false;
  const resP = Promise.resolve(resIn).then((r) => { resv = r; resDone = true; return r; }, () => { resFail = true; resDone = true; return null; });
  const stage = document.getElementById('stage'), tw = document.getElementById('towerwrap');
  const create = mod.createScene || mod.default;
  if (!stage || !tw || typeof create !== 'function') { prep?.dispose(); return; }
  // later questions: the page is scrolled down to the card, so bring the stage (and the count on top of it) into view first
  const top = stage.getBoundingClientRect().top;
  if (top < 0 || top > window.innerHeight * 0.4) {
    let smooth = true; try { smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    window.scrollTo({ top: Math.max(0, window.scrollY + top - 8), behavior: smooth ? 'smooth' : 'auto' });
  }
  const h0 = stage.clientHeight; const maxH = parseFloat(getComputedStyle(stage).maxHeight) || 420;
  const H1 = Math.max(h0, maxH);
  const box = document.createElement('div'); box.className = 'kyi'; box.style.height = H1 + 'px'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<canvas class="kyi-cv"></canvas><div class="kyi-count"><b></b><span></span></div>`;
  const F = typeof mod.FORMAT === 'function' ? mod.FORMAT : fmt;   // a scene may export FORMAT(n) (e.g. n -> '$14.5B') for big counts
  box.querySelector('.kyi-count b').textContent = F(from);
  const unit = typeof mod.UNIT === 'string' ? mod.UNIT : q.unit;   // a scene may export UNIT (e.g. 'NO.1 HITS') to override the question's unit
  box.querySelector('.kyi-count span').textContent = unit ? String(unit).toUpperCase() : '';
  const unit1 = typeof mod.UNIT1 === 'string' ? mod.UNIT1 : null;   // optional singular label shown while the count reads exactly 1 (e.g. '1 STATE')
  const prevTrans = stage.style.transition, prevOv = stage.style.overflow;
  let sc = null, skip = null, badge = null;
  const onSkip = (e) => { if (e.type === 'keydown' && e.key === 'Tab') return; skip?.(); };
  try {
    stage.style.transition = 'none'; stage.style.overflow = 'hidden'; stage.classList.add('kyi-on'); stage.appendChild(box);
    let cv = box.querySelector('canvas'); const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(box.clientWidth * dpr), H = Math.round(H1 * dpr);
    if (prep && prep.W === W && prep.H === H && prep.from === from && prep.to === to) { cv.replaceWith(prep.cv); cv = prep.cv; sc = prep.sc; prep = null; }   // adopt the scene built while the player was typing
    else { prep?.dispose(); prep = null; cv.width = W; cv.height = H; performance.mark('ky:create0'); sc = create({ canvas: cv, W, H, from, to: vto, lite: lowEnd() }); performance.mark('ky:create1'); }
    const num = box.querySelector('.kyi-count b'), cnt = box.querySelector('.kyi-count');
    let kind0 = null; try { kind0 = resDone ? outcome(resv) : 'pending'; } catch {}   // badge unknown yet: reserve its room (it shows for almost every guess)
    const widest = Math.max(Number(from) || 0, Number(to) || 0);
    clearSign(stage, box, cnt, num, typeof mod.WIDEST === 'function' ? mod.WIDEST(widest) : F(widest), !!kind0);   // WIDEST: a scene's longest label (e.g. mid-count '$8.99B')
    const frame = (t) => {
      const s = sc.update(t);
      const dc = realCount(s.count, vto, to);   // what the player sees (the real guess when it lands)
      if (num.dataset.v !== String(dc)) { num.dataset.v = dc; num.textContent = F(dc); if (unit1 && unit) cnt.querySelector('span').textContent = String(dc === 1 ? unit1 : unit).toUpperCase(); }
      const grow = easeIO(s.fadeIn ?? 1) * (1 - easeIO(s.fadeOut ?? 0));
      stage.style.height = (h0 + (H1 - h0) * grow) + 'px';
      cv.style.opacity = grow; cnt.style.opacity = grow; tw.style.opacity = 1 - grow;
      const cs = 1 + 0.22 * Math.max(0, s.settle || 0); cnt.style.transform = `scale(${cs})`; cnt.dataset.sc = cs;
      return { s, grow, cs };
    };
    // result badge (badge.js): pops when the count lands on the guess; skipped (never shown) on tap-skip / errors.
    // Created as soon as the result is known (usually before the first frame is out).
    const makeBadge = () => { if (keep) return; try { const kind = outcome(resv); if (kind && !badge) { badgeSprite(kind); badge = createBadge(box, kind); } } catch { badge = null; } };
    if (resDone) makeBadge(); else resP.then(() => { if (resFail) skip?.(); else makeBadge(); });
    frame(0); sc.render(); performance.mark('ky:render0');
    await new Promise((resolve) => {
      let firstOut = false, hold = 0, holdFrom = null, hardT = null, t0 = null, last = null, slow = 0, done = false, st = 0, popAt = null, popSt = 0;
      const end = () => { if (!done) { done = true; resolve(); } };
      skip = end; activeSkip = end;
      stage.addEventListener('pointerdown', onSkip); window.addEventListener('keydown', onSkip);
      const loop = (ts) => {
        if (done) return;
        const now = performance.now();   // wall clock (rAF timestamps can run ahead of it in throttled/headless frames)
        try {
          if (t0 === null) t0 = now;
          if (last !== null && now - last > 45) { if (++slow === 3) sc.degrade?.(); } else slow = 0;   // 3 slow frames in a row -> drop the AO pass
          last = now;
          // scene clock = wall clock, except a half-speed beat for 2*HOLD s once the badge pops (adds HOLD s in total)
          // result not here yet when the scene reaches its middle (very slow network): wait for it (max 4 s) so the badge can still pop
          if (popAt === null && !resDone && st >= sc.D * 0.45) {
            if (holdFrom === null) { holdFrom = now; clearTimeout(hardT); hardT = setTimeout(end, 4000 + (sc.D - st) * 1000 + (HOLD * 1000) + 1500); }
            if (now - holdFrom < 4000) { last = now; sc.render(); requestAnimationFrame(loop); return; }
          }
          if (holdFrom !== null && hold === 0) hold = now - holdFrom;
          const el = (now - t0 - hold) / 1000;
          if (popAt === null) st = Math.min(sc.D, el);
          else { const k = (now - popAt) / 1000; st = Math.min(sc.D, popSt + (k < 2 * HOLD ? k / 2 : k - HOLD)); }
          const f = frame(st);
          if (badge && popAt === null && st > sc.D * 0.5 && (f.s.settle || (f.s.count === vto && f.s.fadeOut > 0))) { popAt = now; popSt = st; badge.pop(now); }
          badge?.frame(now, f.grow, f.cs);
          sc.render();
          if (!firstOut) { firstOut = true; performance.mark('ky:first'); requestAnimationFrame(() => performance.mark('ky:paint')); }
          if (keep && st > sc.D * 0.5 && (f.s.fadeOut ?? 0) > 0.02) return end();   // hold before the fade back
          if (st >= sc.D) return end();
        } catch (e) { console.warn('answer anim frame failed', e); return end(); }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      hardT = setTimeout(end, (sc.D + HOLD) * 1000 + 800);   // hard stop (slow device, or rAF throttled in a background tab)
    });
    await resP;   // a very late result: the player's turn can't continue without it
    if (resv?.over || keep) {
      try { holdVisibleFrame(sc, frame); } catch {}
      stage.removeEventListener('pointerdown', onSkip); window.removeEventListener('keydown', onSkip);
      if (resv?.over) try { await playOverFlash(box); } catch {}
    }
    if (keep && !resFail) {
      stage.classList.remove('kyi-on'); stage.classList.add('kyi-held');
      held = () => cleanup();
      return held;
    }
  } finally {
    if (!held) cleanup();
  }
  function cleanup() {
    stage.removeEventListener('pointerdown', onSkip); window.removeEventListener('keydown', onSkip);
    try { sc?.dispose(); } catch {}
    prep?.dispose(); if (activeSkip === skip) activeSkip = null;
    try { const c = box.querySelector('canvas'); if (c) loseGL(c); } catch {}
    box.remove(); stage.classList.remove('kyi-on'); tw.style.opacity = '';
    stage.style.height = h0 + 'px'; stage.style.overflow = prevOv;
    stage.offsetHeight; stage.style.transition = prevTrans; stage.classList.remove('kyi-held');
  }
}
