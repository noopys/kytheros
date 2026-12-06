// "How players did": each daily guess records its tier (question_tiers, first guess per player wins) and the answer response
// carries the share of players in each tier for that question. Aggregates only; never throws (any failure just means no breakdown).
import { tierPcts, TIER_ORDER, DIST_MIN } from '../src/core.js';

const TTL = 60;            // seconds the per-(day, question) counts are cached at the edge
const BUDGET_MS = 1500;    // never hold up the answer longer than this
const keyFor = (day, q) => new Request(`https://kytheros.app/__internal/question-tiers/${day}/${q}`);

async function loadCounts(env, day, q) {
  const rows = await env.DB.prepare('SELECT tier, COUNT(*) AS n FROM question_tiers WHERE day = ?1 AND q = ?2 GROUP BY tier').bind(day, q).all();
  const c = Object.fromEntries(TIER_ORDER.map((k) => [k, 0]));
  for (const r of rows.results || []) if (r.tier in c) c[r.tier] = r.n;
  return c;
}

/** Record this player's tier for the question (first guess wins). Resolves true when a new row was written, false for a repeat, null on failure. */
export async function recordTier(env, { day, q, playerId, tier, now = Date.now() }) {
  try {
    const r = await env.DB.prepare('INSERT OR IGNORE INTO question_tiers (day, q, player_id, tier, created_at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(day, q, playerId, tier, now).run();
    return (r?.meta?.changes || 0) > 0;
  } catch { return null; }
}

async function distInner(env, ctx, { day, q, playerId, tier }) {
  const inserted = playerId ? await recordTier(env, { day, q, playerId, tier }) : false;
  let counts = null;
  try { const hit = await caches.default.match(keyFor(day, q)); if (hit) counts = await hit.json(); } catch { counts = null; }
  if (counts) { if (inserted) counts[tier] = (counts[tier] || 0) + 1; }   // a cached copy predates this guess: add the player's own tier
  else {
    counts = await loadCounts(env, day, q);
    // Only cache once the breakdown is shown: a small, fast-growing sample is cheap to count and must stay fresh.
    if (TIER_ORDER.reduce((a, k) => a + counts[k], 0) >= DIST_MIN) try { ctx?.waitUntil?.(caches.default.put(keyFor(day, q), new Response(JSON.stringify(counts), { headers: { 'cache-control': `public, max-age=${TTL}` } }))); } catch {}
  }
  const n = TIER_ORDER.reduce((a, k) => a + (counts[k] || 0), 0);
  return n >= DIST_MIN ? { n, pct: tierPcts(counts) } : null;
}

/** { n, pct: {tier: whole percent, summing to 100} } for the question, or null when there are fewer than DIST_MIN players or anything fails. */
export async function distFor(env, ctx, args) {
  if (!env?.DB) return null;
  try {
    return await Promise.race([distInner(env, ctx, args), new Promise((res) => setTimeout(() => res(null), BUDGET_MS))]);
  } catch { return null; }
}
