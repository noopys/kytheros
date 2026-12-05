// Ranked tiers (scoring v2): the voxel emblem art, the small inline emblem, and the pop-up that plays over the stage after
// each answer (same place and feel as the OVER banner, which Bust keeps). Emblems are prerendered voxel sprites
// (scripts/tiers/gen-emblems.mjs), so nothing here needs WebGL. Scoring itself lives in core.js (tierFor / pointsFor).
import './tiers.css';
import { TIERS } from './core.js';
import diamondL from './tiers/diamond.png'; import platinumL from './tiers/platinum.png'; import goldL from './tiers/gold.png';
import silverL from './tiers/silver.png'; import bronzeL from './tiers/bronze.png'; import bustL from './tiers/bust.png';
import diamondS from './tiers/diamond-sm.png'; import platinumS from './tiers/platinum-sm.png'; import goldS from './tiers/gold-sm.png';
import silverS from './tiers/silver-sm.png'; import bronzeS from './tiers/bronze-sm.png'; import bustS from './tiers/bust-sm.png';

const ART = {
  lg: { diamond: diamondL, platinum: platinumL, gold: goldL, silver: silverL, bronze: bronzeL, bust: bustL },
  sm: { diamond: diamondS, platinum: platinumS, gold: goldS, silver: silverS, bronze: bronzeS, bust: bustS },
};
export const tierArt = (tier, size = 'sm') => ART[size][tier] || ART[size].bronze;
/** Inline emblem <img> (decorative: the tier name is always written next to it). */
export const emblemHtml = (tier, cls = '') => `<img class="tem ${cls}" src="${tierArt(tier, 'sm')}" alt="" aria-hidden="true" draggable="false" width="35" height="31">`;

let warmed = false;
/** Fetch + decode the pop-up art while the player reads the first question, so the first pop is instant. */
export function warmTierArt() {
  if (warmed) return; warmed = true;
  const go = () => Object.values(ART.lg).concat(Object.values(ART.sm)).forEach((src) => { const i = new Image(); i.decoding = 'async'; i.src = src; i.decode?.().catch(() => {}); });
  try { (window.requestIdleCallback || ((f) => setTimeout(f, 400)))(go, { timeout: 1500 }); } catch { go(); }
}

// voxel-cube burst colours per tier (front face; top/side faces are lightened/darkened like the result badge burst)
const FX = {
  diamond: ['#ffffff', '#d4f8ff', '#86e6fc', '#38bdf0', '#fff1a0'],
  platinum: ['#f6fffd', '#9adcd5', '#6ff5e2', '#22cbb8'],
  gold: ['#fff1a0', '#ffd23f', '#f2a900', '#ffffff'],
  silver: ['#ffffff', '#c8d1df', '#97a3ba'],
  bronze: ['#f7b682', '#d9864a', '#ac5d2c'],
};
const BURST = { diamond: 30, platinum: 22, gold: 18, silver: 12, bronze: 8 };
const DURATION = 1600, DURATION_RM = 1200;

/**
 * The tier pop-up for one answer (never for Bust: that keeps the OVER banner). Resolves when it has gone (≈1.6 s), or
 * sooner if the player taps. `off` is the plain distance line ("12 under", "Exact").
 */
export function playTierPop(container, { tier, pts, off }) {
  return new Promise((resolve) => {
    const t = TIERS[tier];
    if (!container || !t || tier === 'bust') { resolve(); return; }
    let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    const root = document.createElement('div');
    root.className = `tpop t-${tier}${reduce ? ' rm' : ''}`;
    root.setAttribute('role', 'status');
    root.setAttribute('aria-label', `${t.name}, ${pts} points`);
    // layers, back to front: tint flash, Diamond rays, voxel-cube burst, the band, the emblem
    root.innerHTML = `<div class="tpop-flash"></div>${tier === 'diamond' ? '<i class="tpop-rays"></i>' : ''}<canvas class="tpop-fx"></canvas>
      <div class="tpop-band"><b class="tpop-name">${t.name.toUpperCase()}</b><span class="tpop-line">${pts ? `<i>+${pts}</i>` : '<i>0 pts</i>'} · ${off === 'Exact' ? 'Exact!' : off}</span></div>
      <div class="tpop-em"><img src="${tierArt(tier, 'lg')}" alt="" draggable="false"><i class="tpop-shine" style="--m:url(${tierArt(tier, 'lg')})"></i>${tier === 'diamond' || tier === 'platinum' ? '<i class="sp s1"></i><i class="sp s2"></i><i class="sp s3"></i>' : ''}</div>`;
    container.append(root);
    let done = false;
    const end = () => { if (done) return; done = true; root.classList.add('out'); setTimeout(() => { root.remove(); resolve(); }, reduce ? 120 : 200); };
    const timer = setTimeout(end, reduce ? DURATION_RM : DURATION);
    const skip = (e) => { if (e.target.closest?.('#card, a, button, input')) return; clearTimeout(timer); end(); removeEventListener('pointerdown', skip, true); };
    addEventListener('pointerdown', skip, true);
    setTimeout(() => removeEventListener('pointerdown', skip, true), DURATION + 300);
    if (!reduce) burst(root, tier);
  });
}

/** Little voxel cubes from behind the emblem, under gravity (same look as the answer scene's result-badge burst). */
function burst(root, tier) {
  const fx = root.querySelector('.tpop-fx'), em = root.querySelector('.tpop-em');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
  fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
  const g = fx.getContext('2d'), rr = root.getBoundingClientRect(), er = em.getBoundingClientRect();
  const cx = er.left - rr.left + er.width / 2, cy = er.top - rr.top + er.height * 0.48;
  const cols = FX[tier], n = BURST[tier], parts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, sp = 150 + Math.random() * (tier === 'diamond' ? 260 : 180);
    parts.push({ x: Math.cos(a) * 18, y: Math.sin(a) * 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, s: 4 + Math.floor(Math.random() * 3) * 2, c: cols[i % cols.length], life: 0.55 + Math.random() * 0.35 });
  }
  let last = null; const t0 = performance.now() + 110;   // cubes leave as the emblem lands
  const step = (now) => {
    if (!root.isConnected) return;
    if (now < t0) { requestAnimationFrame(step); return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    let live = 0;
    for (const p of parts) {
      if ((p.life -= dt) <= 0) continue; live++;
      p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985;
      const x = Math.round(cx + p.x), y = Math.round(cy + p.y), z = p.s, d = Math.max(1, Math.round(z / 2));
      g.globalAlpha = Math.min(1, p.life / 0.22);
      g.fillStyle = p.c; g.fillRect(x, y, z, z);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + d, y - d, z, d); g.fillRect(x, y - d, d, d);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + z, y, d, z);
    }
    if (live) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(step);
}
