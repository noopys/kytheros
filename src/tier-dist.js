// "HOW PLAYERS DID" on the answer card: what share of players landed in each tier on this question, the player's own tier boxed.
// Data is `dist = { n, pct: { diamond, platinum, gold, silver, bronze, bust } }` from /api/guess (whole percents summing to 100,
// absent when fewer than DIST_MIN players or anything failed: then the block is simply not drawn).
import './tier-dist.css';
import { TIERS, TIER_ORDER, DIST_MIN } from './core.js';
import { emblemHtml } from './tiers.js';

const valid = (d, preview) => d && Number.isFinite(d.n) && d.n >= (preview ? 1 : DIST_MIN) && d.pct && TIER_ORDER.every((k) => Number.isFinite(d.pct[k]) && d.pct[k] >= 0);

export function distHtml(dist, you, preview = false) {
  if (!valid(dist, preview)) return '';
  const p = dist.pct, max = Math.max(...TIER_ORDER.map((k) => p[k]));
  const label = 'How players did on this question: ' + TIER_ORDER.map((k) => `${TIERS[k].name} ${p[k]}%`).join(', ');
  return `<div class="td" role="img" aria-label="${label}">
    <div class="td-h"><span>HOW PLAYERS DID</span><span class="td-n">${Math.round(dist.n).toLocaleString('en-US')} ${preview ? (dist.n === 1 ? 'run' : 'runs') : 'players'}</span></div>
    <div class="td-cols">${TIER_ORDER.map((k) => `<div class="td-c td-${k}${k === you ? ' mine' : ''}"><b>${p[k]}%</b><span class="td-bar"><i style="height:${max ? Math.max((p[k] / max) * 100, p[k] ? 6 : 0) : 0}%"></i></span>${emblemHtml(k)}</div>`).join('')}</div>
  </div>`;
}
